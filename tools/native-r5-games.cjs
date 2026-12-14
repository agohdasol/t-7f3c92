const fs=require('fs'),{run}=require('./native-r5-check.cjs'),assert=require('assert/strict');
const games=require('./native-r5-source/games.json');
if(!process.argv[2])process.argv.push(...Object.keys(games));
const out=process.env.CAPTURE_R51?'docs/native-r51':'work/r5/review';
process.env.REPORT=process.env.REPORT||'review';
function measure(){
  const cuts=new WeakMap(),root={left:0,top:0,right:innerWidth,bottom:innerHeight};
  function intersect(a,b){return {left:Math.max(a.left,b.left),top:Math.max(a.top,b.top),right:Math.min(a.right,b.right),bottom:Math.min(a.bottom,b.bottom)}}
  function clip(e){
    if(!e)return root;
    if(cuts.has(e))return cuts.get(e);
    const css=getComputedStyle(e);
    let rect=clip(e.parentElement);
    if(css.position==='fixed'||e.matches('dialog:modal'))rect=root;
    if(/auto|hidden|scroll|clip/.test(css.overflow))rect=intersect(rect,e.getBoundingClientRect());
    cuts.set(e,rect);return rect;
  }
  function visible(e,r){
    if(!e||!r.width||!r.height||getComputedStyle(e).visibility!=='visible')return;
    const a=intersect(r,clip(e));
    if(a.right-a.left<1||a.bottom-a.top<1)return;
    const top=document.elementFromPoint((a.left+a.right)/2,(a.top+a.bottom)/2);
    if(!top)return;
    if(!e.contains(top)&&!top.contains(e)&&!(e.ownerSVGElement&&e.ownerSVGElement===top.ownerSVGElement)){
      if(!top.matches('.board-lens,.mat-open,.tower-hit'))return;
    }
    return a;
  }
  const walk=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),lines=[],small=[],svg=[],targets=[],tiny=[],overlaps=[],edge=[];
  let n=0;
  while(walk.nextNode()){
    const node=walk.currentNode,el=node.parentElement,label=node.textContent.trim();
    if(!label||!el||!el.getClientRects().length)continue;
    const range=document.createRange();range.selectNodeContents(node);
    const matrix=el.getScreenCTM?.();let scale=1;if(!matrix)for(let n=el;n;n=n.parentElement){const t=getComputedStyle(n).transform;if(t!=='none'){const m=new DOMMatrix(t);scale*=Math.hypot(m.c,m.d)}}
    const px=parseFloat(getComputedStyle(el).fontSize)*(matrix?Math.hypot(matrix.c,matrix.d):scale);
    let found=false;
    for(const r of range.getClientRects()){
      const a=visible(el,r);if(!a)continue;
      for(const b of lines){
        if(b.node===node)continue;
        const i=intersect(a,b),min=Math.min(px,b.px);
        if(i.right-i.left>min*.16&&i.bottom-i.top>min*.24)overlaps.push([label.slice(0,22),b.label.slice(0,22)]);
      }
      if((r.x < -1.5 || r.right > innerWidth+1.5)&&!el.closest('.native-detail'))edge.push(label.slice(0,20));
      found=true;lines.push({...a,label,node,px});
    }
    if(found){n++;if(px<11.99){small.push(label.slice(0,20));if(matrix)svg.push(label.slice(0,20))}}
  }
  for(const e of document.querySelectorAll('button,[role=button],a,summary,input,select')){
    const r=e.getBoundingClientRect();if(!visible(e,r))continue;
    targets.push(e);
    if(Math.min(r.width,r.height)<43.99)tiny.push([e.getAttribute('aria-label')||e.textContent.trim().slice(0,16),Math.round(r.width),Math.round(r.height)]);
  }
  return {texts:n,small,svg,targets:targets.length,tiny,overlaps,edge};
}
const phases=(process.env.PHASES||'first late').split(' ');
run(async({id,entry,page,save,open,ready,site})=>{
 const cfg=games[id],dir=out+'/'+id;
 fs.mkdirSync(dir,{recursive:true});
 for(const phase of phases){
 const startDialogs=entry.dialogs.length;
 const row=entry[phase]={};
 const source='work/r5/'+id+'-'+phase+'.save';
 if(!process.env.REUSE||!fs.existsSync(source))await save(phase);
 const raw=fs.readFileSync(source,'utf8');
 if(page.url()==='about:blank')await page.goto(site);
 let f;
 const wait=(n=170)=>page.waitForTimeout(n);
 async function hit(sel){
  const pt=await f.evaluate(sel=>{
   for(const el of document.querySelectorAll(sel)){
    const r=el.getBoundingClientRect();if(!r.width||!r.height)continue;
    for(const [u,v] of [[.5,.5],[.25,.25],[.7,.75],[.8,.5],[.25,.5],[.5,.8],[.5,.1]]){
     const x=r.x+r.width*u,y=r.y+r.height*v;
     if(x<0||x>=innerWidth||y<0||y>=innerHeight)continue;
     const h=document.elementFromPoint(x,y);
     if(el.contains(h)||el.closest('svg')&&h===el.closest('svg'))return [x,y]
    }
   }
  },sel);
  if(!pt)return false;
  await page.touchscreen.tap(...pt);await wait(240);return true
 }
 const fresh=async()=>{
   await page.evaluate(async([id,raw])=>{const a=SoloShelf;await a.store.flush();a.storage.setItem(a.catalog[id].key,raw);await a.store.flush()},[id,raw]);
   f=await open();await ready(f);if(process.env.LARGE){await f.addStyleTag({content:'html,body,body *{-webkit-text-size-adjust:130%!important}'});await f.evaluate(()=>dispatchEvent(new Event('resize')))}
   await wait();
 };
 const snap=async scene=>{
   await wait(105);
   if(!process.env.NO_SHOTS)await page.screenshot({path:dir+'/'+phase+'-'+scene+'.png',scale:'css'});
   row[scene]=await f.evaluate(measure);
   if(process.env.DUMP)fs.writeFileSync('work/r5/'+id+'-'+phase+'-'+scene+'.dom',await f.evaluate(()=>document.body.outerHTML.replace(/<script[^>]*>[\s\S]*?<\/script>/g,'')));
 };
 const dismiss=async()=>{
   for(let i=0;i<10;i++){
     if(!await f.locator('#notice-dialog[open]').count())break;
     await f.locator('#notice-dialog [data-notice-confirm]').last().tap({timeout:1800});await wait();
   }
 };
 await fresh();await snap('board');
 if(id==='andromedasedge'&&phase==='late')assert(await f.locator('#notice-dialog[open]').count()&&await f.locator('#board .battle-site').count(),'battle location');
 if(id==='gaia')assert(await f.locator('[data-r51-symbol]>circle:first-child').evaluateAll(nodes=>nodes.length>0&&nodes.every(n=>n.getBoundingClientRect().width>=14)),'planet width');
 if(id==='johncompany')assert(await f.locator('[data-sea] .sea-power').evaluateAll(nodes=>nodes.length===3&&nodes.every(n=>getComputedStyle(n).visibility==='visible')),'naval strength');
 await dismiss();
 if(!await hit(cfg.personal))row.personalMiss=cfg.personal;
 await snap('personal');
 await fresh();await dismiss();
 const sel=cfg.inspect;
 if(!await hit(sel)){
    const loc=f.locator(sel).first();if(await loc.count())await loc.scrollIntoViewIfNeeded({timeout:1000}).catch(()=>{});
    if(!await hit(sel))row.targetMiss=sel;
 }
 if(await f.locator('.native-detail,#v-solar:not([role=button]),.crater-svg[data-detail=true]').count()){
    await snap('zoom');
    if(!await hit(sel))row.detailMiss=sel;
 }
 await snap('target');
 if(id==='redcathedral')assert(await f.locator('#table[data-view=cathedral] .tower button[data-card]').count(),'cathedral lens');
 await fresh();await dismiss();
 if(!await hit('[data-overview-open]')){
   await f.locator('[data-overview-open]').first().scrollIntoViewIfNeeded({timeout:700}).catch(()=>{});
   if(!await hit('[data-overview-open]'))row.overviewMiss=true;
 }
 await snap('choices');
 const list=await f.evaluate(()=>{
   const d=document.querySelector('#choice-overview'),b=d?.getBoundingClientRect();
   return {open:!!d?.open,top:b?.y,rows:d?.querySelectorAll('[data-overview-row]').length,groups:d?.querySelectorAll('details').length}
 });
 row.list=list;
 if(list.open&&list.rows){
   const before=await f.evaluate(()=>JSON.stringify(ChoiceOverviewScope.read()));
   const input=f.locator('#choice-overview input');
   const title=await f.locator('[data-overview-row] b').first().textContent();
   await input.fill(title.slice(0,4));await wait(75);
   if(!await hit('#choice-overview [data-overview-row]'))row.searchMiss=true;
   await snap('preview');
   if(before!==await f.evaluate(()=>JSON.stringify(ChoiceOverviewScope.read())))row.mutated=true;
   row.highlight=await f.locator('.r51-location').count();
   if(['andromedasedge','whitecastle','gaia','barcelona','nusfjord','northamericanrailways'].includes(id)&&!row.highlight)row.highlightMiss=true;
 }
 row.dialogs=entry.dialogs.length-startDialogs;
 }
},4).then(results=>{
 for(const [id,report]of Object.entries(results))for(const phase of phases){
 const r=report[phase];if(!r)continue;
 for(const [scene,m]of Object.entries(r)){
  if(m?.texts&&(m.small.length||m.tiny.length||m.overlaps.length))console.log(id,phase,scene,m.small.length,m.tiny.length,m.overlaps.length);
  if(!process.env.PROBE&&(scene.endsWith('Miss')||scene==='mutated'||(m?.texts!=null&&(!m.texts||m.small.length||m.tiny.length||m.overlaps.length))))process.exitCode=1;
 }
 if(!r.list?.open||Math.abs(r.list.top-333)>3||r.list.rows>12&&!r.list.groups)process.exitCode=1;
 }
});
