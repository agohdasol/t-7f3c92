const assert=require('node:assert/strict'),http=require('http');
const fs=require('fs'),path=require('path'),repo=path.resolve(__dirname,'..');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const dir=process.env.QA_SCREENSHOTS;
const server=http.createServer((req,res)=>{let file=path.resolve(repo,'.'+new URL(req.url,'http://localhost').pathname.replace(/^\/$/,'/index.html'));if(!file.startsWith(repo+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end()}res.setHeader('content-type',file.endsWith('.js')?'application/javascript':file.endsWith('.css')?'text/css':'text/html; charset=utf-8');res.end(fs.readFileSync(file));});
(async()=>{if(!process.env.AUDIT_URL)await new Promise(r=>server.listen(0,'127.0.0.1',r));
const b=await chromium.launch({headless:true,executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{for(const [width,height] of [[360,740],[412,740],[1440,900]]){
const page=await b.newPage({viewport:{width,height}});page.setDefaultTimeout(15000);
const errors=[];page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});await page.addInitScript(()=>{if(window.parent!==window){const timer=setTimeout;window.setTimeout=(f,t,...a)=>timer(f,t===450?5:t,...a)}});await page.goto(process.env.AUDIT_URL||'http://127.0.0.1:'+server.address().port,{waitUntil:'domcontentloaded',timeout:30000});
assert.equal(await page.locator('.enter-game[data-game=queenalice]').count(),1);
await page.locator('#game-picker-open').click();
await page.locator('#game-picker-search').fill('퀸 앨리스');
assert.equal(await page.locator('#game-picker-list [data-game=queenalice]:visible').count(),1);
await page.locator('#game-picker-close').click();
const frame=page.frameLocator('#game-frame'),click=k=>frame.locator('button[data-do="'+k+'"]').first().click();
const open=()=>page.locator('.enter-game[data-game=queenalice]').click();
const snap=async x=>dir&&page.screenshot({path:path.join(dir,x+width+'.jpg'),quality:90});
const state=()=>page.evaluate(()=>document.getElementById('game-frame').contentWindow.QueenAliceApp.state());
await open();await frame.locator('#people').waitFor();await snap('start');
await frame.locator('#people').selectOption(width===360?'1':width===412?'4':'3');await click('start');await snap('train');
for(let i=0;i<16;i++){
 await frame.locator('button[data-do="take:0"]').first().waitFor();
 await click('take:0');
 if(i===0&&width!==360){await frame.locator('button[data-do="take:0"]').first().waitFor()}
 if((await state()).q[0].type==='move')break;
}
await snap('main');console.log(width,(await state()).q[0].type,await frame.locator('#app').evaluate(el=>[el.scrollWidth,el.scrollHeight,el.querySelector('.square').getBoundingClientRect().height]));
await click('all');await snap('all');await page.locator('#table-popup-close').click();await frame.locator('#detail').waitFor({state:'hidden'});
for(const k of ['personal:0','market','actions','wishes','others']){await frame.locator('nav [data-do="'+k+'"]').click();await page.locator('#table-popup-close').click();await frame.locator('#detail').waitFor({state:'hidden'})}
const moved=await state();assert.equal(moved.q[0].type,'move');await click('undo');let before=await state();assert.notDeepEqual(moved,before);
// Show a reproducible midgame without writing it to the player's save.
await page.evaluate(()=>{
 const f=document.getElementById('game-frame').contentWindow,E=f.QueenAlice;
 let x=E.newGame({players:3,seed:4});
 for(let j=0;j<1000&&!x.result;j++){
   const p=x.players[0];
   if(!x.current&&x.q[0].type==='move'&&p.crowns.some(Boolean)&&x.alice.every(Boolean)&&p.cat.some(n=>n>=5&&n<10)&&x.wall[0][4][3]===null&&x.garden[0].some(a=>a.includes('O o'))&&new Set(x.crownOwners.flatMap(o=>Object.values(o))).size>1)break;
   x=E.act(x,E.suggest(x))
 }
 if(x.result||x.current)throw Error('3인 중간 상태를 찾지 못했습니다.');
 Object.assign(f.QueenAliceApp.state(),x);f.QueenAliceApp.render()
});
assert.equal(await frame.locator('.path .now').count(),2);
assert.equal(await frame.locator('.path .cover').count(),4);
assert.equal(await frame.locator('.path .throne').count(),2);
assert((await frame.locator('.path .placed .crown').count())>=2);
assert.equal(await frame.locator('.score-strip .wish-value').count(),4);
const strip=await frame.locator('.score-strip').evaluate(el=>[el.offsetWidth,el.offsetHeight,el.scrollWidth-el.clientWidth]);
console.log('score strip',strip);assert(strip[1]<=44&&strip[2]===0);await snap('track');
for(const [i,name] of [[0,'garden'],[3,'wall']]){
 await frame.locator('nav [data-do="actions"]').click();
 await frame.locator('#detail button[data-do="area:'+i+'"]').click();
 const txt=await frame.locator('#detail').innerText();
 assert(!txt.includes('반대색'));assert(txt.includes(i?'흰 발자국 4':'흰 발자국 3'),txt);await snap(name);
 await page.locator('#table-popup-close').click();await frame.locator('#detail').waitFor({state:'hidden'});
}
// Reload the pre-revision save shape, including undo history, in this isolated page.
const previous=await page.evaluate(()=>{
 const f=document.getElementById('game-frame').contentWindow,storage=f.SoloStorage||f.localStorage,key='queenalice-save-v1';
 const raw=JSON.parse(storage.getItem(key)),prev=structuredClone(raw.history.at(-1));
 for(const x of [raw.state,...raw.history]){
   delete x.crownOwners;x.market.forEach((row,i)=>row.push(x.stocks[i].shift()??null))
 }
 storage.setItem(key,JSON.stringify(raw));return prev
});
await page.evaluate(()=>SoloShelf.home());await open();await frame.locator('.square').first().waitFor();assert.deepEqual(await state(),before);
if(previous){await click('undo');assert.deepEqual(await state(),previous)}
const play=await page.evaluate(async()=>{
 let f=document.getElementById('game-frame').contentWindow,doc=f.document;
 const state=()=>f.QueenAliceApp.state();
 for(let i=0;i<2000&&!state().result;i++){
    const x=state();
    if(x.players[x.current].isAI){await new Promise(r=>setTimeout(r,24));continue}
    const option=f.QueenAlice.suggest(x),el=doc.querySelector('.choices [data-do="take:'+option+'"]');
    if(!el)throw Error('옵션 없음 '+JSON.stringify(x.q[0]));
    el.click();
    if(state()===x)throw Error('상태 유지 '+doc.querySelector('.feed').textContent);
 }
 if(!state().result)throw Error('game stalled');
 let rec=GameHistory.read(SoloShelf.store).filter(r=>r.game==='queenalice');
 return [state().turn,rec.length,rec[0]?.turns,state().result.rows.map(r=>r.total),rec[0]?.players.map(p=>p.score)]
});
console.log(JSON.stringify(play));assert.equal(play[0],play[2]);assert.equal(play[1],1);assert.deepEqual(play[3],play[4]);await snap('end');assert.deepEqual(errors,[]);await page.close();console.log('pass',width)
}}finally{await b.close();if(server.listening)server.close()}
})().catch(e=>{console.error(e);if(server.listening)server.close();process.exitCode=1})
