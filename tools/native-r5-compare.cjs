// Preserve the R4 / R5 comparison workflow separately from the two-state mobile review.
const fs=require('fs'),{run}=require('./native-r5-check.cjs'),assert=require('assert/strict');
const targets={
  "andromedasedge": {
    "personal": "[data-panel=personal]",
    "target": "[data-region=\"2:1\"]"
  },
  "nippon": {
    "personal": "[data-panel=personal]",
    "target": "[data-region-panel]"
  },
  "stupormundi": {
    "personal": "[data-panel=personal]",
    "target": "[data-city=\"0\"]"
  },
  "galacticcruise": {
    "personal": "[data-panel=personal]",
    "target": "[data-location=\"1\"]"
  },
  "redcathedral": {
    "personal": "[data-panel=personal]",
    "target": "[data-view=cathedral]"
  },
  "ostia": {
    "personal": "[data-panel=personal]",
    "target": "[data-sector=\"1\"]"
  },
  "gaia": {
    "personal": "[data-panel=personal]",
    "target": "[data-hex]"
  },
  "hellas": {
    "personal": "[data-panel=personal]",
    "target": "[data-cell]"
  },
  "barcelona": {
    "personal": "[data-panel=personal]",
    "target": "[data-target-kind]"
  },
  "worldorder": {
    "personal": "[data-panel=personal]",
    "target": "[data-region=europe]"
  },
  "northamericanrailways": {
    "personal": "[data-view=score]",
    "target": "[data-view=companies]"
  },
  "whitecastle": {
    "personal": "[data-panel=personal]",
    "target": "[data-location]"
  },
  "teotihuacan": {
    "personal": "[data-panel=personal]",
    "target": "[data-board=\"0\"]"
  },
  "container": {
    "personal": "[data-mobile-open=personal]",
    "target": "[data-mobile-destination=\"1\"]"
  },
  "cm": {
    "personal": "[data-mobile-open=personal]",
    "target": "[data-territory=t03]"
  },
  "tkid": {
    "personal": "[data-mobile-open=personal]",
    "target": "[data-region=moray]"
  },
  "sweetlands": {
    "personal": "[data-panel=personal]",
    "target": "[data-hex=\"20\"]"
  },
  "greenwood": {
    "personal": "[data-seat=\"0\"]",
    "target": "[data-panel=hand]"
  },
  "johncompany": {
    "personal": "[data-view=personal]",
    "target": "[data-region=delhi]"
  },
  "kanban": {
    "personal": "[data-panel=personal]",
    "target": "[data-department]"
  },
  "marcopolo": {
    "personal": "[data-view=own]",
    "target": "[data-city=moscow]"
  },
  "barrage": {
    "personal": "[data-view=company]",
    "target": "[data-basin=M2]"
  },
  "manila": {
    "personal": "[data-panel=personal]",
    "target": "[data-slot=\"port:0\"]"
  },
  "undaunted": {
    "personal": "[data-view=hand]",
    "target": "[data-map-label-unit]"
  }
};
if(!process.argv[2])process.argv.push(...Object.keys(targets));
const modes=(process.env.MODES||'before after large').split(' ');
process.env.REPORT=process.env.REPORT||'audit';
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
    if(!top||!e.contains(top)&&!top.contains(e)&&!(e.ownerSVGElement&&e.ownerSVGElement===top.ownerSVGElement))return;
    return a;
  }
  const walk=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),lines=[],small=[],svg=[],targets=[],tiny=[],overlaps=[];
  let n=0;
  while(walk.nextNode()){
    const node=walk.currentNode,el=node.parentElement,label=node.textContent.trim();
    if(!label||!el||!el.getClientRects().length)continue;
    const range=document.createRange();range.selectNodeContents(node);
    const matrix=el.getScreenCTM?.(),base=el.closest('.native-detail'),scale=base&&!matrix?base.getBoundingClientRect().width/base.offsetWidth:1;
    const px=parseFloat(getComputedStyle(el).fontSize)*(matrix?Math.hypot(matrix.c,matrix.d):scale);
    let found=false;
    for(const r of range.getClientRects()){
      const a=visible(el,r);if(!a)continue;
      for(const b of lines){
        if(b.node===node)continue;
        const i=intersect(a,b),min=Math.min(px,b.px);
        if(i.right-i.left>min*.16&&i.bottom-i.top>min*.24)overlaps.push([label.slice(0,22),b.label.slice(0,22)]);
      }
      found=true;lines.push({...a,label,node,px});
    }
    if(found){n++;if(px<11.99){small.push(label.slice(0,20));if(matrix)svg.push(label.slice(0,20))}}
  }
  for(const e of document.querySelectorAll('button,[role=button],a,summary,input,select')){
    const r=e.getBoundingClientRect();if(!visible(e,r))continue;
    targets.push(e);
    if(Math.min(r.width,r.height)<43.99)tiny.push([e.getAttribute('aria-label')||e.textContent.trim().slice(0,16),Math.round(r.width),Math.round(r.height)]);
  }
  return {texts:n,small,svg,targets:targets.length,tiny,overlaps};
}
function layout(){
 const dims=e=>{let b=e.getBoundingClientRect();return [b.x,b.y,b.width,b.height].map(Math.round)};
 const brief=e=>e.id?'#'+e.id:e.tagName.toLowerCase()+'.'+[...e.classList].join('.');
 const arr=[...document.querySelectorAll('dialog[open],[role=dialog],.sheet-scrim,.r5-drawer')].filter(n=>n.getClientRects().length);
 return arr.map(e=>[brief(e),...dims(e),e.innerText.trim().slice(0,40),[...e.children].slice(0,5).map(x=>brief(x)),e.matches(':modal')]);
}
run(async({id,entry,page,save,open,ready})=>{
 const dir='docs/native-r5/'+id;
 if(process.env.CAPTURE_R5)fs.mkdirSync(dir,{recursive:true});
 const cfg=targets[id],phase=process.env.LATE?'late':'first';await save(phase);
 const initial=fs.readFileSync('work/r5/'+id+'-'+phase+'.save','utf8');
 for(const m of modes){
   const fresh=async()=>{
     await page.evaluate(async ([id,initial])=>{const a=SoloShelf;await a.store.flush();a.storage.setItem(a.catalog[id].key,initial);await a.store.flush()},[id,initial]);
     const f=await open(m==='before'?'?ui=before':'');await ready(f);
     if(m==='large'){await f.addStyleTag({content:'html,body,body *{-webkit-text-size-adjust:130%!important}'});await f.evaluate(()=>window.dispatchEvent(new Event('resize')))}
     await page.waitForTimeout(200);return f};
   let f=await fresh();
   const snap=async scene=>{
     const k=m+'-'+scene;
     if(!process.env.NO_SHOTS)await page.screenshot({path:(process.env.CAPTURE_R5&&m!=='large'?dir+'/':'work/r5/'+id+'-')+k+'.png',scale:'css'});
     entry[k]={...await f.evaluate(measure),panels:await f.evaluate(layout)};
   };
   await snap('first');
   for(const key of ['personal','target']){
     if(key==='target')f=await fresh();
     const selector=cfg[key];
     const hit=async()=>f.evaluate(sel=>{
       const els=[...document.querySelectorAll(sel)].reverse();
       if(sel.includes('data-basin')||sel.includes('data-map-label-unit'))for(const el of els){
         const r=el.getBoundingClientRect();for(let j=1;j<=9;j++)for(let i=1;i<=9;i++){
           const x=r.x+r.width*i/10,y=r.y+r.height*j/10;
           if(el.contains(document.elementFromPoint(x,y)))return [x,y];
         }
       }
       for(let el of els){const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;if(r.width&&r.height&&el.contains(document.elementFromPoint(x,y)))return [x,y]}
     },selector);
     const pt=await hit();
     if(pt){
       await page.touchscreen.tap(...pt);await page.waitForTimeout(260);
       if(key==='target'&&m!=='before'&&await f.locator('.native-detail').count()){
          const second=await hit();
          if(second){await page.touchscreen.tap(...second);await page.waitForTimeout(275);entry[m+'Refined']=true}
          else assert.fail('second tap unavailable: '+selector);
       }
     }
     else{entry[m+key+'Miss']=selector;assert.fail('touch target unavailable: '+m+' '+selector)}
     await snap(key);
   }
   if(m!=='before')for(const scene of ['first','personal','target']){
     const metrics=entry[m+'-'+scene],label=[id,m,scene].join(' ');
     assert(metrics.texts>0,label+' is blank');
     assert(metrics.small.length<=metrics.texts*.05&&!metrics.svg.length,label+' small labels');
     assert(metrics.tiny.length<=metrics.targets*.10,label+' small controls');
     assert(!metrics.overlaps.length,label+' overlapping text '+JSON.stringify(metrics.overlaps.slice(0,3)));
   }
 }
},4);
