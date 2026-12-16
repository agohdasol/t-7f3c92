const assert=require('node:assert/strict'),http=require('http');
const fs=require('fs'),path=require('path'),repo=path.resolve(__dirname,'..');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const dir=process.env.MP2_OUT;if(dir)fs.mkdirSync(dir,{recursive:true});
const server=http.createServer((req,res)=>{let file=path.resolve(repo,'.'+new URL(req.url,'http://localhost').pathname.replace(/^\/$/,'/index.html'));if(!file.startsWith(repo+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end()}res.setHeader('content-type',file.endsWith('.js')?'application/javascript':file.endsWith('.css')?'text/css':'text/html; charset=utf-8');res.end(fs.readFileSync(file));});
(async()=>{if(!process.env.AUDIT_URL)await new Promise(r=>server.listen(0,'127.0.0.1',r));
const b=await chromium.launch({headless:true,executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{for(const [width,height] of [[360,740],[412,740],[1440,900]]){

 const page=await b.newPage({viewport:{width,height},deviceScaleFactor:width<1050?2:1}),errors=[];
 page.setDefaultTimeout(8000);
 page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});

 await page.goto(process.env.AUDIT_URL||'http://127.0.0.1:'+server.address().port,{timeout:45000});
 await page.locator('.enter-game[data-game=marcopolo2]').click();
 const frame=page.frameLocator('#game-frame');
 const click=sel=>frame.locator(sel+':visible').first().click();
 const snap=async name=>{if(dir)await page.screenshot({scale:'css',path:path.join(dir,name+'.png')})};

 const el=frame.locator('#app'),inspect=fn=>el.evaluate(fn);
 await frame.locator('#mp-setup').waitFor();
 await snap('intro'+width);
 await frame.locator('select[name=speed]').selectOption('100');
 if(width===412)await frame.locator('label:has(input[value="4"])').click();
 await click('[data-op=start]');
 const turn=async()=>{await el.evaluate(async()=>{
  for(let i=0;i<180;i++){
    const s=window.MarcoPolo2UI.state();
    if(s.current===0||s.result)return;
    await new Promise(r=>setTimeout(r,100));
  }
  throw Error('AI 시간 초과');
 })};
 await turn();await snap('draft'+width);
 const op=k=>click('[data-op='+k+']');
 await click('[data-pick]');await turn();
 await op('all');
 await snap('all'+width);
 await click('dialog [data-pick]');await turn();
 for(let i=0;i<6&&await inspect(()=>MarcoPolo2UI.state().queue.length);i++){
    await op('hint');await click('.chosen');await turn();
 }
 await snap('map'+width);
 const check=async()=>inspect(()=>{
   const r=document.querySelector('.silk-map').getBoundingClientRect();
   const v=document.querySelector('.workspace').getBoundingClientRect();
   return {w:r.width,h:r.height,overflow:document.documentElement.scrollWidth-innerWidth,
    below:r.bottom>v.bottom+1,clipped:[...document.querySelectorAll('[data-city] text')].filter(x=>{const t=x.getBoundingClientRect();return t.left<r.left||t.top<r.top||t.bottom>r.bottom||t.right>r.right}).length};
 });
 const result=await check();console.log(width,result);
 assert.equal(result.overflow+result.clipped,0);assert(!result.below);
 await click('[data-city="0"]');await frame.locator('dialog[open]').waitFor();
 await snap('city'+width);await page.keyboard.press('Escape');
 await click('[data-value="여행"]');await snap('trip'+width);
 await click('[data-city="5"]');await snap('destination'+width);
 await click('.choices [data-pick]');
 await op('undo');
 assert.equal(await inspect(()=>MarcoPolo2UI.state().players[0].pos[0]),0);
 const old=await inspect(()=>JSON.stringify(MarcoPolo2UI.state()));
 await page.waitForTimeout(550);
 await page.reload({waitUntil:'load',timeout:45000});
 await page.locator('.enter-game[data-game=marcopolo2]').click();
 await frame.locator('.silk-map').waitFor();
 assert.equal(await inspect(()=>JSON.stringify(MarcoPolo2UI.state())),old);
 if(width<1050){
  for(const t of ['board','personal','others','map']){await click('nav [data-value="'+t+'"]');await snap(t+'-tab'+width)}
 }
 if(width===412){
  const game=await inspect(async()=>{
   const ui=window.MarcoPolo2UI;
   let i=0;
   while(!ui.state().result&&i++<1600){
    if(ui.state().current===0){
     document.querySelector('[data-op=hint]').click();
     document.querySelector('button.chosen').click();
    }else await new Promise(r=>setTimeout(r,60));
   }
   const s=ui.state();
   const saved=JSON.parse(window.SoloStorage.getItem('marcopolo2-save-v1'));
   return {round:s.round,turn:s.turn,winners:s.result?.winners,saved:saved.state.result?.scores.length};
  });
  console.log('complete',game);
  assert.equal(game.round,5);assert(game.winners.length);assert.equal(game.saved,4);
  await snap('result'+width);
 }
 assert.deepEqual(errors,[]);
await page.close();}}finally{await b.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});