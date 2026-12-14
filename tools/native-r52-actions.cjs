// Browser integration checks against disposable local saves, never the user's live profile.
const {run}=require('./native-r5-check.cjs'),fs=require('node:fs'),assert=require('node:assert/strict');
if(!process.argv[2])process.argv.push('seti','galacticcruise','nippon','shackleton','johncompany','whitecastle','andromedasedge','container','hellas','manila','cm','tkid');
process.env.REPORT='actions52';
run(async({id,entry,open,page,save,ready,site})=>{
 const get=phase=>JSON.parse(fs.readFileSync('work/r5/'+id+'-'+phase+'.save','utf8'));
 let f;
 const wait=ms=>page.waitForTimeout(ms||180);
 const start=async snapshot=>{
   await page.goto(site);
   await page.evaluate(async([id,s])=>{const a=SoloShelf;await a.store.flush();a.storage.setItem(a.catalog[id].key,JSON.stringify(s));await a.store.flush()},[id,snapshot]);
   f=await open();await ready(f);await wait();
 };
 const tap=async q=>{await f.locator(q).filter({visible:true}).first().tap({timeout:2300});await wait()};
 const read=()=>f.evaluate(()=>ChoiceOverviewScope.read());
 if(!fs.existsSync('work/r5/'+id+'-late.save'))await save('late');
 await start(get(id==='seti'?'late':'first'));
 const initial=await read();
 if(id==='seti'){
   const discard='.compact-card[data-compact-type=corner]';
   assert.match(await f.locator(discard).first().innerText(),/카드 버리기.*→/);
   await tap(discard);
   const before=initial.players[initial.current],after=(await read()).players[initial.current];
   assert.equal(after.hand.length,before.hand.length-1);
   assert.equal(after.publicity,before.publicity+1);
   await tap('#undo');assert.deepEqual(await read(),initial);
   entry.discardAndUndo=true;await ready(f);
   await tap('[data-v-tab=cards]');
   await tap('#v-sheet-content [data-v-card]');
   assert(await f.locator('#v-sheet-content .discard-label').count());
   for(const pay of ['only','energy','card']){
     const snapshot=get('late'),s=snapshot.state,p=s.players[s.current];
     if(pay!=='only'){
       const index=s.deck.indexOf('64');assert(index>=0);
       [s.deck[index],p.hand[0]]=[p.hand[0],s.deck[index]];
     }
     await start(snapshot);
     const old=await read();
     await tap('[data-v-tab=actions]');
     await tap('#v-sheet-content [data-v-cat=move]');
     await tap('#v-sheet-content [data-v-probe]');
     assert(await f.locator('#v-solar:not([role=button])').count());
     await f.evaluate(()=>document.querySelector('path[data-v-cell="2:1"]').dispatchEvent(new MouseEvent('click',{bubbles:true})));
     await wait();
     if(pay!=='only'){
       assert.deepEqual(await read(),old);
       assert(await f.locator('#v-sheet-content [data-v-payment]').count()>=2);
       await tap(pay==='card'?'#v-sheet-content [data-v-payment^="corner"]':'#v-sheet-content [data-v-payment^="energy-move"]');
     }
     await wait(280);
     const next=(await read()).players[s.current];
     assert.equal(next.probes[0].ring,2);
     assert.equal(next.energy,p.energy-Number(pay!=='card'));
     assert.equal(next.hand.length,p.hand.length-Number(pay==='card'));
     await tap('#undo');assert.deepEqual(await read(),old);entry[pay]=true;
   }
 }else if(['nippon','galacticcruise'].includes(id)){
   const box=await f.locator('.compact-card').first().boundingBox();
   await page.mouse.move(box.x+20,box.y+25);await page.mouse.down();await wait(560);await page.mouse.up();await wait();
   assert(await f.locator('dialog[open]').count());assert.deepEqual(await read(),initial);entry.longPress=true;
 }else if(id==='shackleton'){
   await tap('#moon-gateway');assert(await f.locator('#moon-body .gateway-status').isVisible());
   await tap('#moon-drawer header button');
   await tap('#moon-actions');assert(await f.locator('#moon-body .command-area').isVisible());
   await tap('#moon-drawer header button');await tap('#moon-key');
   assert(await f.locator('#moon-body .company-legend').isVisible());
   entry.cornerControls=true;
 }else if(id==='johncompany'||id==='andromedasedge'){
   await tap('[data-compact-group]');
   if(id==='johncompany'){
     assert.match(await f.locator('.compact-title').innerText(),/가문 행동 › 인력/);
     await tap('.compact-back');assert(await f.locator('[data-compact-group]').count());
   }else{
     await tap('#panel .action-category-link');assert.equal(await f.locator('#panel .category-back').count(),1);
     await tap('#panel .category-back');assert.equal(await f.locator('#panel .category-back').count(),1);
     await tap('#panel .category-back');assert.equal(await f.locator('#panel .category-back').count(),0);
   }
   assert.deepEqual(initial,await read());entry.back=true;
 }else if(id==='tkid'){
   await tap('.compact-card');
   assert(await f.locator('#mobile-panel[open]').count());entry.native=true;
 }else{
   await tap('.compact-card[data-compact-type]');
   assert(await f.locator('#choice-overview[open] .overview-selected').count());
   assert.deepEqual(initial,await read());entry.preview=true;
 }
},3);
