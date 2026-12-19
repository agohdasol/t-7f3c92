const assert=require('node:assert/strict'),http=require('http');
const fs=require('fs'),path=require('path'),repo=path.resolve(__dirname,'..');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const dir=process.env.CR_OUT;
const server=http.createServer((req,res)=>{let file=path.resolve(repo,'.'+new URL(req.url,'http://localhost').pathname.replace(/^\/$/,'/index.html'));if(!file.startsWith(repo+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end()}res.setHeader('content-type',file.endsWith('.js')?'application/javascript':file.endsWith('.css')?'text/css':'text/html; charset=utf-8');res.end(fs.readFileSync(file));});
(async()=>{if(!process.env.AUDIT_URL)await new Promise(r=>server.listen(0,'127.0.0.1',r));
const b=await chromium.launch({headless:true,executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{for(const [width,height] of [[412,740],[360,740],[1440,900]]){
 const page=await b.newPage({viewport:{width,height},deviceScaleFactor:1}),errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 page.setDefaultTimeout(6500);
 await page.goto(process.env.AUDIT_URL||'http://127.0.0.1:'+server.address().port,{timeout:40000});
 const f=page.frameLocator('#game-frame');
 const click=k=>f.locator('button[data-do="'+k+'"]:visible').last().click();
 const open=async()=>{await page.locator('.enter-game[data-game=crusaders]').click();await f.locator('#app button:visible').first().waitFor()};
 const fit=async()=>{const bad=await f.locator('.game').evaluate(g=>{
   const boxes=[g,...g.querySelectorAll('nav,.slice,.action,.guide,.ranks')];return boxes.filter(el=>{const r=el.getBoundingClientRect();return r.right>innerWidth+1||r.left< -1||r.bottom>innerHeight+1||r.top< -1}).map(el=>el.className)
 });assert.deepEqual(bad,[])};
 const state=()=>page.evaluate(()=>document.querySelector('#game-frame').contentWindow.CrusadersApp.state());
 const snap=async n=>{if(dir)await page.screenshot({path:path.join(dir,n+width+'.png')})};
 await open();await snap('welcome');
 await click('tutorial');await snap('learn');
 for(let j=0;j<23;j++){
   await fit();const step=await f.locator('.guide b').first().innerText();
   assert.equal(step,(j+1)+' / 23');
   if(j===3){await page.evaluate(()=>SoloShelf.home());await open();assert.equal(await f.locator('.guide b').first().innerText(),'4 / 23')}
   if(j===4){await snap('tutorial');await click('prev');await click('next')}
   if(j===6){await snap('practice');assert.equal((await state()).players[0].vp,0)}
   if(j===7)assert.equal((await state()).players[0].vp,1);
   if(await f.locator('.choice.target').count())await f.locator('.choice.target').click();
   else await click('next')
 }
 if(width!==360)await f.locator('label[for=exp]').click();
 await f.locator('#count').selectOption(width===360?'2':'4');
 await f.locator('#mode').selectOption('first');
 await f.locator('#noOrder').check();await click('start');
 await f.locator('.choice').first().waitFor();await snap('place');
 await f.locator('.choice').first().click();
 await f.locator('[data-do=toggle]').waitFor();await fit();await snap('game');
 const st=await state();assert.equal(st.exp,width!==360);assert.equal(st.board.length,width===360?36:43);
 await f.locator('[data-do="region:5"]').click();await snap('region');await page.locator('#table-popup-close').click();
 await click('wedge:4');await snap('wheel');await page.locator('#table-popup-close').click();
 await click('toggle');await f.locator('.choice').first().click();assert.equal((await state()).phase,'optional');
 await click('undo');assert.equal((await state()).phase,'main');
 await click('player:0');await page.locator('#table-popup-close').click();await click('scores');await page.locator('#table-popup-close').click();await click('ai');await page.locator('#table-popup-close').click();
 await click('menu');await click('tutorial');await click('next');await click('exit');assert.deepEqual(await state(),st);
 await page.evaluate(()=>SoloShelf.home());await open();assert.deepEqual(await state(),st);
 if(!process.env.AUDIT_URL&&width!==1440){
  await click('menu');await click('speed');
  const end=await page.evaluate(async()=>{
   const w=document.querySelector('#game-frame').contentWindow,app=w.CrusadersApp,E=w.Crusaders;let n=0;
   while(!app.state().result&&++n<1400){
    const s=app.state();if(E.cur(s).isAI){await new Promise(r=>setTimeout(r,85));continue}
    const list=E.choices(s),j=w.CrusadersAI(s,list);
    let el=w.document.querySelector('.opts [data-do="act:'+j+'"]');
    if(!el){w.document.querySelector('[data-do="toggle"]').click();el=w.document.querySelector('.opts [data-do="act:'+j+'"]')}
    el.click()
   }
   const record=w.GameHistory.read(w.SoloStorage).find(x=>x.game==='crusaders');
   return [!!app.state().result,record?.turns,app.state().turn,record?.players?.map(p=>p.score),app.state().result?.rows.map(p=>p.total)]
  });
  console.log('complete',end);assert.ok(end[0]);assert.equal(end[1],end[2]);assert.deepEqual(end[3],end[4]);await click('scores');await snap('end');await page.locator('#table-popup-close').click()
 }
 if(!process.env.AUDIT_URL){
  await click('menu');await click('new');
  await f.locator('dialog #mode').selectOption('custom');await click('start');
  await f.locator('.choice').first().click();
  for(let i=0;i<6;i++)await f.locator('.choice').first().click();
  assert.equal((await state()).players[0].wheel.length,6);
  await click('menu');await click('new');await f.locator('dialog #mode').selectOption('standard');await click('start');
  await snap('order');assert.equal(await f.locator('.choice').count(),2);
 }
 assert.deepEqual(errors,[]);console.log(width,'pass');await page.close()
}}finally{await b.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
