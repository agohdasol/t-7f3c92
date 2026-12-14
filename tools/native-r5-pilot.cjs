// Run from checkout: node tools/native-r5-pilot.cjs seti shackleton
// Set CAPTURE_R5=1 to update only the six published captures per selected game.
const {run}=require('./native-r5-check.cjs'),fs=require('fs'),assert=require('node:assert/strict');
if(!process.argv[2])process.argv.push('seti','shackleton');
process.env.REPORT='pilot';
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
    const matrix=el.getScreenCTM?.(),px=parseFloat(getComputedStyle(el).fontSize)*(matrix?Math.hypot(matrix.c,matrix.d):1);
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
run(async({entry,id,page,save,open,ready})=>{
  const dir='docs/native-r5/'+id;fs.mkdirSync(dir,{recursive:true});
  const seti=id==='seti',state=await save('first');
  for(const mode of ['before','after','large']){
    const f=await open(mode==='before'?'?ui=before':'');await ready(f);
    if(mode==='large')await f.addStyleTag({content:'html,body,body *{-webkit-text-size-adjust:130%!important}'});
    assert.deepEqual(await f.evaluate(()=>ChoiceOverviewScope.read().round),state.round);
    const snap=async scene=>{
      await page.waitForTimeout(280);
      const key=mode+'-'+scene;
      const dest=!process.env.CAPTURE_R5||mode==='large'||!['first','personal','target'].includes(scene)?'work/r5/'+id+'-'+key:dir+'/'+key;
      await page.screenshot({path:dest+'.png',scale:'css'});
      const a=entry[key]=await f.evaluate(measure);
      console.log(key,a.small.length+'/'+a.texts,a.svg.length,a.tiny.length+'/'+a.targets,a.overlaps.length);
    };
    const tap=async sel=>{await f.locator(sel).first().tap({timeout:2300});await page.waitForTimeout(150)};
    await snap('first');
    if(!seti&&mode!=='before'){
      const area=await f.locator('#board .crater-svg').boundingBox();assert(area.width>=410);
      const clipped=await f.locator('#board [data-row] .row-number').evaluateAll(nodes=>nodes.some(n=>{const r=n.getBoundingClientRect(),b=n.ownerSVGElement.getBoundingClientRect();return r.y<b.y-1||r.bottom>b.bottom+1}));assert(!clipped,'clipped row');
    }
    if(seti&&mode!=='before'){
      for(const expected of ['half','collapsed','half','collapsed']){
        await tap('#v-sheet-handle');
        assert.equal(await f.locator('#v-sheet').getAttribute('data-state'),expected);
        assert.equal(await f.locator('#v-sheet-handle').getAttribute('aria-expanded'),String(expected==='half'));
      }
    }
    await f.locator(seti?'[data-v-tab=personal]':'[data-panel=personal]').filter({visible:true}).first().tap();
    await snap('personal');
    if(mode!=='before'){
      const grip=f.locator(seti?'#v-sheet-handle':'#panel > header');const b=await grip.boundingBox();
      const drag=async (y,d)=>{await page.mouse.move(120,y);await page.mouse.down();await page.mouse.move(120,y+d,{steps:4});await page.mouse.up();await page.waitForTimeout(150)};
      if(!seti){await tap('#panel [data-select-person="1"]');assert(await f.locator('#panel [data-select-person="1"][aria-pressed=true]').isVisible());await tap('#panel [data-select-person="0"]')}
      assert(Math.abs(b.y/740-.45)<.02,'sheet should use 55% of screen');await drag(b.y+20,-130);let top=(await grip.boundingBox()).y;assert(top<15,'drag to full');await drag(top+20,180);assert(Math.abs(b.y-(await grip.boundingBox()).y)<5,'drag to half');
    }
    if(mode==='before'){
      if(seti)await f.locator('#v-sheet-handle').tap().then(()=>tap('#v-sheet-handle'));
      else await page.locator('#table-popup-close').tap();
      await page.waitForTimeout(260);
    }
    if(seti){
      if(mode!=='before'){
        const box=await f.locator('[data-v-planet=mars] .v-planet').boundingBox();
        await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
        await page.waitForTimeout(330);
        await snap('zoom');
      }
      await tap('[data-v-planet=mars] .v-planet');
    }else{
      await tap('#board [data-sector="0,-1"] polygon');
    }
    if(!seti&&mode!=='before')assert.equal(await f.locator('.crater-svg').getAttribute('data-detail'),'false','single tap must not zoom');
    await snap('target');
    if(mode!=='before'){
      assert(await f.locator(seti?'#v-sheet-content .v-planet-info':'#panel[open] #panel-content').first().isVisible(),'board detail did not open');
      if(seti){
        await tap('#v-help');assert(await f.locator('#v-key[open]').isVisible());await page.locator('#table-popup-close').tap();assert(!await f.locator('#v-key[open]').isVisible());
      }else{
        await page.locator('#table-popup-close').tap();
        // The dialog's close event restores the full board asynchronously.
        const fitted=f.locator('body:not(.moon-open) .crater-svg[data-detail="false"]');
        await fitted.tap({trial:true,timeout:2400});
        const center=await fitted.boundingBox(),x=center.x+center.width/2,y=center.y+center.height/2;
        const touch=await page.context().newCDPSession(page);
        const pinch=(type,d)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:d?[{x:x-d,y,id:1},{x:x+d,y,id:2}]:[]});
        await pinch('touchStart',42);
        for(const gap of [54,68,84,102])await pinch('touchMove',gap);
        await pinch('touchEnd');await touch.detach();
        await page.waitForTimeout(370);
        assert.equal(await f.locator('.crater-svg').getAttribute('data-detail'),'true','manual pinch zoom');
        await snap('zoom');
        for(let k=0;k<2;k++)await page.touchscreen.tap(x,y);
        await page.waitForTimeout(380);
        assert.equal(await f.locator('.crater-svg').getAttribute('data-detail'),'false','double-tap fit');
        for(const tab of ['corporations','projects','crater','key','gateway','actions']){
          await tap(['key','gateway','actions'].includes(tab)?'#moon-'+tab:'#views [data-view='+tab+']');
          assert(await f.locator('#moon-body').isVisible());await snap(tab);
          if(tab==='corporations'||tab==='projects'){
            assert.equal(await f.locator('#moon-drawer [data-board-page]').count(),0);
            assert.equal(await f.locator(tab==='projects'?'.project-pair':'.corporation-stream .corporation-board').count(),3);
          }
          if(tab==='gateway')assert(await f.locator('#moon-body .gateway-status').isVisible());
          await tap('#moon-drawer header button');
        }
        assert(await f.locator('#board .crater-svg').isVisible());
      }
    }
  }
  const debug=await open('?debug=viewport');await ready(debug);
  assert((await debug.locator('output').allTextContents()).some(t=>t.includes('412×740')&&t.includes('DPR')));
  for(const [k,v]of Object.entries(entry))if(/^(large|after)-/.test(k)){
    assert(v.small.length<=v.texts*.05&&!v.svg.length&&v.tiny.length<=v.targets*.10&&!v.overlaps.length,'layout regression '+k);
  }
});
