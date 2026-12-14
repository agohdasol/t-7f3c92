const fs=require('fs'),{run}=require('./native-r5-check.cjs'),assert=require('assert/strict');
const games=require('./native-r5-source/games.json');
if(!process.argv[2])process.argv.push(...Object.keys(games));
const out=process.env.CAPTURE_R52?'docs/native-r52':process.env.CAPTURE_R51?'docs/native-r51':'work/r5/review';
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
  await page.touchscreen.tap(...pt);await wait(id==='shackleton'?385:240);return true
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
 if(id==='shackleton'){
   row.crater=await f.evaluate(()=>{
     const svg=document.querySelector('.crater-svg'),get=el=>el.getBoundingClientRect();
     const pieces=[...svg.querySelectorAll('[data-sector] polygon,[data-sector] text,[data-row] circle:not(.hit),[data-row] .row-number,[data-token],.building-size,[data-sector] rect')];
     const collisions=[],buttons=['moon-gateway','moon-key','moon-actions'];
     for(const id of buttons){
       const b=get(document.getElementById(id));if(Math.min(b.width,b.height)<44)throw Error(id+' small');
       for(const p of pieces){const r=get(p);
         if(r.width&&r.height&&b.left<r.right&&r.left<b.right&&r.top<b.bottom&&b.top<r.bottom)collisions.push([id,p.outerHTML.slice(0,65)]);
       }
     }
     return {collisions,scale:+svg.dataset.unit,buttons:[...document.querySelectorAll('#views button')].map(b=>b.textContent)};
   });
   assert.deepEqual(row.crater.buttons,['행동','기업','프로젝트']);
   assert.deepEqual(row.crater.collisions,[]);
   // R5.1 fit: the 18px note reduced the visible area to 392px / 277px.
   assert(row.crater.scale>=(phase==='first'?392:277)/492);
   assert.equal(await f.locator('#moon-fit,#views [data-view=base]').count(),0);
 }
 if(id==='seti'){
   row.solar=await f.evaluate(()=>{
     const all=q=>[...document.querySelectorAll('#v-solar '+q)];
     const font=n=>parseFloat(getComputedStyle(n).fontSize)*n.getScreenCTM().d;
     const glyphs=all('.terrain-glyph'),labels=all('[data-v-planet] text:first-of-type');
     const minFont=Math.min(...labels.map(font));
     return {planets:labels.length,icons:glyphs.length,minIcon:Math.min(...glyphs.map(font)),
       discs:all('.physical-disc-cell').length,maxPlanet:Math.max(...all('.disc-planet').map(n=>n.getBoundingClientRect().width/minFont)),
       probes:all('.v-probe').length,numbered:all('.v-probe text').filter(n=>n.getBoundingClientRect().height&&n.textContent).length,
       sectors:all('.v-star').filter(n=>{
         const state=ChoiceOverviewScope.read(),star=state.stars[n.dataset.vStar],slots=[...n.querySelectorAll('circle.v-signal')];
         return n.querySelector('.v-star-name')&&!/구역|남은 신호/.test(n.textContent)&&
           slots.length===Math.max(star.capacity,star.markers.length)&&slots.every((c,i)=>i<star.markers.length
             ?c.getAttribute('fill')===state.players[star.markers[i]].color
             :c.getAttribute('fill')==='none'&&c.getAttribute('stroke')!=='none');
       }).length,legend:document.querySelector('#v-disc-key').textContent};
   });
   const t=row.solar;assert(t.planets>=8&&t.minIcon>=12&&t.maxPlanet<=1.5&&t.discs===32&&t.probes===t.numbered&&t.sectors===8&&t.legend.includes('고정'),JSON.stringify(t));
 }

 if(id==='andromedasedge'&&phase==='late')assert(await f.locator('#notice-dialog[open]').count()&&await f.locator('#board .battle-site').count(),'battle location');
 if(id==='gaia')assert(await f.locator('[data-r51-symbol]>circle:first-child').evaluateAll(nodes=>nodes.length>0&&nodes.every(n=>n.getBoundingClientRect().width>=14)),'planet width');
 if(id==='johncompany')assert(await f.locator('[data-sea] .sea-power').evaluateAll(nodes=>nodes.length===3&&nodes.every(n=>getComputedStyle(n).visibility==='visible')),'naval strength');
 await dismiss();
 const getDock=async(category=false)=>f.evaluate(category=>{
    const bar=document.querySelector(category?'#panel.compact-category header':'.compact-bar,#v-sheet-handle');
    const panel=bar.closest('.compact-dock,dialog');
    const area=panel.getBoundingClientRect();
    const cards=[...panel.querySelectorAll(category?'.choices-list button':'.compact-card')].filter(n=>n.offsetHeight);
    const rects=cards.map(n=>n.getBoundingClientRect());
    const shown=cards.filter((n,i)=>{
      const r=rects[i];
      return r.top>=area.top-.1&&r.bottom<=Math.min(area.bottom,innerHeight)+.1&&r.left>=0&&r.right<=innerWidth&&[r.top+2,r.bottom-2].every(y=>n.contains(document.elementFromPoint(r.x+r.width/2,y)));
    });
    return {header:bar.offsetHeight,gap:rects.length?Math.round((rects[0].top-area.top)*10)/10:0,card:Math.max(0,...cards.map(n=>n.offsetHeight)),total:cards.length,shown:shown.length,legal:ChoiceOverviewScope.all().length};
 },category);
 row.dock=await getDock();
 if(['johncompany','andromedasedge'].includes(id)){
    if(id==='andromedasedge'&&phase==='late')await snap('actions');
    if(await hit('[data-compact-group]')){
      await snap('category');row.inner=await getDock(id==='andromedasedge');
      if(!await hit(id==='andromedasedge'?'#panel header .category-back':'.compact-back'))row.backMiss=true;
      await fresh();await dismiss();
    }else row.categoryMiss=true;
 }
 if(!await hit(cfg.personal))row.personalMiss=cfg.personal;
 await snap('personal');
 if(id==='shackleton')assert.equal(await f.locator('#panel-content .gateway-status').count(),0);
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
   await snap(id==='seti'?'executed':'preview');
   if(id==='seti'){
     if(before===await f.evaluate(()=>JSON.stringify(ChoiceOverviewScope.read()))||await f.locator('#choice-overview[open],[data-v-confirm]').count())row.executeMiss=true;
     if(!await hit('#undo')||before!==await f.evaluate(()=>JSON.stringify(ChoiceOverviewScope.read())))row.undoMiss=true;
   }else if(before!==await f.evaluate(()=>JSON.stringify(ChoiceOverviewScope.read())))row.mutated=true;
   row.highlight=await f.locator('.r51-location').count();
   if(['andromedasedge','whitecastle','gaia','barcelona','nusfjord','northamericanrailways'].includes(id)&&!row.highlight)row.highlightMiss=true;
 }
 row.dialogs=entry.dialogs.length-startDialogs;
 }
},4).then(results=>{
 for(const [id,report]of Object.entries(results))for(const phase of phases){
 const r=report[phase];if(!r)continue;
 for(const [scene,m]of Object.entries(r)){
  if(scene==='dock'||scene==='inner'){
    if(m.header>44||m.gap>48||m.card>64||m.shown<Math.min(4,m.total)||!m.total&&m.legal){
      console.log(id,phase,scene,JSON.stringify(m));process.exitCode=1;
    }
  }
  if(m?.texts&&(m.small.length||m.tiny.length||m.overlaps.length))console.log(id,phase,scene,m.small.length,m.tiny.length,m.overlaps.length);
  if(!process.env.PROBE&&(scene.endsWith('Miss')||scene==='mutated'||(m?.texts!=null&&(!m.texts||m.small.length||m.tiny.length||m.overlaps.length))))process.exitCode=1;
 }
 if(!r.list?.open||Math.abs(r.list.top-333)>3||r.list.rows>12&&!r.list.groups)process.exitCode=1;
 }
});
