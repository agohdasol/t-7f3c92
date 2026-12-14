// Use disposable R4 saves. Check the native game handlers with touch input and actual drags.
const {run}=require('./native-r5-check.cjs'),games=require('./native-r5-source/games.json'),assert=require('node:assert/strict');
if(!process.argv[2])process.argv.push(...Object.keys(games).filter(id=>!['shackleton','seti'].includes(id)));
process.env.REPORT=process.env.REPORT||'gestures';
run(async({id,entry,page,open,save,ready})=>{
  const cfg=games[id];await save('first');
  const f=await open('?debug=viewport');await ready(f);
  assert((await f.locator('output').allTextContents()).some(t=>t.includes('412×740')&&t.includes('DPR')));
  const key=f.locator('.native-key,.compact-help').filter({visible:true}).first();
  await key.tap({timeout:3000});await page.waitForTimeout(120);
  assert(await f.locator('.board-key[open]').isVisible(),'no legend');
  await f.evaluate(()=>document.querySelector('dialog.board-key button').click());await page.waitForTimeout(160);
  entry.legend=true;
  if(['greenwood','johncompany','marcopolo','barrage','northamericanrailways','undaunted'].includes(id))return;
  await f.locator(cfg.personal).filter({visible:true}).first().tap({timeout:3200});await page.waitForTimeout(180);
  if(['deckers','nusfjord'].includes(id)){
    const sheet=f.locator(id==='deckers'?'#drawer':'#nf-personal');
    assert(Math.abs((await sheet.boundingBox()).height-407)<3,'personal sheet height');
    return;
  }
  const panel=f.locator('dialog.native-sheet[open]'),grip=panel.locator(':scope > header');
  const bounds=await panel.boundingBox({timeout:1500});
  assert(bounds&&Math.abs(bounds.height/740-.55)<.015,'sheet height');
  assert(!await panel.evaluate(el=>el.matches(':modal')),'blocked board');
  const drag=async d=>{
    const b=await grip.boundingBox();
    await page.mouse.move(105,b.y+12);await page.mouse.down();
    await page.mouse.move(105,b.y+12+d,{steps:6});await page.mouse.up();await page.waitForTimeout(120);
    return (await panel.boundingBox()).height;
  };
  entry.drag=[await drag(-130),await drag(150)];
  assert(entry.drag[0]>=725&&Math.abs(entry.drag[1]-407)<4,'expand and restore');
  const pt=await f.evaluate(({layer,board})=>{
    const el=document.querySelector(layer||board||'#board'),r=el.getBoundingClientRect();
    const x=r.x+r.width/2,y=Math.min(280,r.y+r.height/2);
    return [x,y,el.contains(document.elementFromPoint(x,y))];
  },cfg);
  assert(pt[2],'board is not reachable');
  if(cfg.layer){
    await page.touchscreen.tap(pt[0],pt[1]);await page.waitForTimeout(120);
    assert(await f.locator('.native-detail').count()&&await panel.isVisible(),'zoom alongside sheet');
    entry.zoom=true;
  }
},3);
