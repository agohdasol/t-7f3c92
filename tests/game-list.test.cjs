const fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert/strict');let pw;for(const p of [process.env.PLAYWRIGHT_MODULE,'playwright','playwright-core'].filter(Boolean))try{pw=require(p);break}catch{}if(!pw)throw Error('Playwright 또는 PLAYWRIGHT_MODULE 필요');const root=path.resolve(process.env.AUDIT_ROOT||(fs.existsSync('publish/index.html')?'publish':'.'));
const server=http.createServer((req,res)=>{const p=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname.replace(/^\/$/,'/index.html'));if(!p.startsWith(root+path.sep)||!fs.existsSync(p)){res.writeHead(404);return res.end()}res.setHeader('content-type',p.endsWith('.js')?'application/javascript':p.endsWith('.css')?'text/css':p.endsWith('.svg')?'image/svg+xml':'text/html; charset=utf-8');res.end(fs.readFileSync(p));});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const b=await pw.chromium.launch({headless:true,executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe'}),results=[];for(const [width,height]of [[1440,900],[375,812]]){const ctx=await b.newContext({viewport:{width,height}}),page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(process.env.AUDIT_URL||'http://127.0.0.1:'+server.address().port+'/');await page.waitForFunction(()=>!!window.SoloShelf?.gameList);await page.evaluate(()=>document.getElementById('game-picker-open').click());const inventory=await page.evaluate(()=>{const cards=[...document.querySelectorAll('#library .game-cover')],ids=cards.map(c=>c.querySelector('.enter-game').dataset.game),visible=cards.filter(c=>!c.hidden).map(c=>c.querySelector('.enter-game').dataset.game),picker=[...document.querySelectorAll('#game-picker-list [data-game]')].map(b=>b.dataset.game),legacy=[...document.querySelectorAll('.shelf-nav [data-game]')].filter(b=>!b.hidden).map(b=>b.dataset.game),catalog=Object.keys(SoloShelf.catalog),missingBundle=catalog.filter(id=>!SOLO_GAMES?.[id]&&!SOLO_NATIVE_GAMES?.[id]),names=SoloShelf.gameList().filter(x=>!x.hidden).map(x=>x.name),pickerNames=[...document.querySelectorAll('.game-picker-name')].map(b=>b.textContent);return{ids,visible,picker,legacy,catalog,missingBundle,names,pickerNames}});assert.deepEqual(inventory.picker,inventory.visible);assert.deepEqual(inventory.legacy,inventory.visible);assert.deepEqual(inventory.pickerNames,inventory.names);assert.equal(new Set(inventory.ids).size,inventory.ids.length);assert.deepEqual(inventory.ids.slice().sort(),inventory.catalog.slice().sort());assert.deepEqual(inventory.missingBundle,[]);assert.equal(inventory.picker.filter(x=>x==='johncompany').length,1);assert.equal(inventory.picker.some(id=>['hanami','greatlibrary','bloodhunt','gangster','marvelchampions','crusaders','arkham'].includes(id)),false);assert.ok(inventory.catalog.includes('crusaders'));assert.ok(!inventory.catalog.includes('arkham'));assert.equal(await page.locator('[data-game=arkham]').count(),0);
await page.locator('#game-picker-search').fill('존컴퍼니');assert.equal(await page.locator('#game-picker-list button:visible').count(),1);await page.locator('#game-picker-list [data-game=johncompany]').click();await page.waitForFunction(()=>SoloShelf.getActive()==='johncompany'&&document.getElementById('game-frame').contentWindow.JohnCompanyApp);await page.evaluate(()=>document.getElementById('game-picker-open').click());assert.equal(await page.locator('#game-picker-list [data-game=johncompany][aria-pressed=true]').count(),1);await page.evaluate(()=>document.getElementById('game-picker-close').click());await page.evaluate(()=>SoloShelf.home());
const first=inventory.visible[0];await page.evaluate(id=>document.querySelector('.enter-game[data-game="'+id+'"]').closest('.game-cover').hidden=true,first);await page.evaluate(()=>document.getElementById('game-picker-open').click());assert.equal(await page.locator('#game-picker-list [data-game="'+first+'"]').count(),0);await page.locator('#game-picker-close').click();await page.evaluate(id=>document.querySelector('.enter-game[data-game="'+id+'"]').closest('.game-cover').hidden=false,first);await page.evaluate(()=>document.getElementById('game-picker-open').click());assert.equal(await page.locator('#game-picker-list [data-game="'+first+'"]').count(),1);

if(width===375){
 // Only this disposable browser context receives the simulated previous release.
 const seed=await page.evaluate(async()=>{
  const record=(game,id)=>({version:1,id,game,gameName:game,recordedAt:new Date().toISOString(),startedAt:null,endedAt:null,durationMs:null,turns:null,turnUnit:'턴',scoreLabel:'점',settings:[],players:[{name:'나',isAI:false,score:1,winner:true,turns:1}]});
  const keep=record('crusaders','kept'),gone=record('arkham','gone');
  const store=SoloShelf.store;
  await store.ready;
  const save=JSON.stringify({format:'crusaders-save-v1',state:{version:1,round:5}});
  store.setItem('crusaders-save-v1',save);
  store.setItem(GameHistory.KEY,JSON.stringify({format:GameHistory.KEY,version:1,records:[keep,gone],deleted:[]}));
  await store.flush();
  localStorage.setItem('arkham-setup-v2','setup');
  await new Promise((ok,fail)=>{
   const req=indexedDB.open('board-table-history-v1');
   req.onsuccess=()=>{const db=req.result,tx=db.transaction('records','readwrite'),s=tx.objectStore('records');
    for(const key of ['arkham-save-v1','arkham-decks-v1','save-meta:arkham-save-v1','legacy:2:arkham-save-v1'])s.put('old',key);
    tx.oncomplete=()=>{db.close();ok()};tx.onabort=()=>fail(tx.error)
   };req.onerror=()=>fail(req.error)
  });
  return {save,keep,gone};
 });
 await page.reload();await page.waitForFunction(()=>!!window.SoloShelf?.gameList);
 const check=await page.evaluate(async({save,keep,gone})=>{
  await SoloShelf.ready;const store=SoloShelf.store;
  const keys=await new Promise((ok,fail)=>{
   const req=indexedDB.open('board-table-history-v1');
   req.onsuccess=()=>{const db=req.result,r=db.transaction('records').objectStore('records').getAllKeys();r.onsuccess=()=>{db.close();ok(r.result)};r.onerror=()=>fail(r.error)};req.onerror=()=>fail(req.error)
  });
  const result={save:store.getItem('crusaders-save-v1')===save,history:GameHistory.read(store).map(x=>x.id),
   stale:keys.filter(x=>x.includes('arkham')),setup:localStorage.getItem('arkham-setup-v2')};
  await SoloShelf.open('arkham');result.active=SoloShelf.getActive();
  const sent=[],cloud=HistoryCloud.create({storage:store,auto:false,sendFactory:()=>({request:async ops=>{
   sent.push(...ops);
   return {version:1,items:[keep,gone].map(record=>({record,id:record.id,revision:1,operationId:record.id+'-op',deleted:false})),accepted:ops.map(o=>o.operationId),conflicts:[]}
  }})});
  await cloud.connect({format:'board-table-history-connection-v1',endpoint:'https://script.google.com/macros/s/mock/exec',key:'x'.repeat(35)});
  await cloud.sync();result.sent=sent.map(op=>op.id);result.synced=GameHistory.read(store).map(r=>r.id);
  return result
 },seed);
 assert.deepEqual(check,{save:true,history:['kept'],stale:[],setup:null,active:null,sent:['kept'],synced:['kept']});
 console.log('기기 진행, 완료 기록, 게임 선택, 모의 동기화 검사 통과');
}

assert.deepEqual(errors,[]);results.push({width,height,catalog:inventory.catalog.length,visible:inventory.visible.length,hidden:inventory.ids.length-inventory.visible.length,orderAndNamesMatch:true,johnCompanySearchAndLaunch:true,hiddenUpdatesMatch:true,errors});await ctx.close();}await b.close();server.close();console.log(JSON.stringify(results));if(process.env.TEST_OUTPUT)fs.writeFileSync(process.env.TEST_OUTPUT,JSON.stringify(results,null,2));})().catch(e=>{console.error(e);server.close();process.exitCode=1});
