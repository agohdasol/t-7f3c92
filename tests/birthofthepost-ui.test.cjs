const assert=require('node:assert/strict'),http=require('http');
const fs=require('fs'),path=require('path'),repo=path.resolve(__dirname,'..');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const dir=process.env.POST_OUT;
const server=http.createServer((req,res)=>{let file=path.resolve(repo,'.'+new URL(req.url,'http://localhost').pathname.replace(/^\/$/,'/index.html'));if(!file.startsWith(repo+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end()}res.setHeader('content-type',file.endsWith('.js')?'application/javascript':file.endsWith('.css')?'text/css':'text/html; charset=utf-8');res.end(fs.readFileSync(file));});
(async()=>{if(!process.env.AUDIT_URL)await new Promise(r=>server.listen(0,'127.0.0.1',r));
const b=await chromium.launch({headless:true,executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{for(const [width,height] of [[360,740],[412,740],[1440,900]]){

 const page=await b.newPage({viewport:{width,height}}),errors=[];
 page.setDefaultTimeout(8000);
 page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
 await page.addInitScript(()=>{
   if(parent===window)return;
   const timer=window.setTimeout;
   window.setTimeout=(fn,t,...args)=>timer(fn,t===800?14:t,...args);
   Date.now=()=>20261216
 });
 await page.goto(process.env.AUDIT_URL||'http://127.0.0.1:'+server.address().port,{timeout:30000});
 const frame=page.frameLocator('#game-frame');
 const state=()=>page.evaluate(()=>document.querySelector('#game-frame').contentWindow.BirthOfThePostApp.state());
 const click=k=>frame.locator('button[data-do="'+k+'"]:visible').last().click();
 const open=async()=>{await page.locator('.enter-game[data-game=birthofthepost]').click();await frame.locator('#app button:visible').first().waitFor()};
 const snap=async name=>dir&&page.screenshot({path:path.join(dir,name+width+'.png')});
 await page.locator('#game-picker-open').click();
 await page.locator('#game-picker-search').fill('우편의탄생');
 assert.equal(await page.locator('#game-picker-list [data-game=birthofthepost]:visible').count(),1);
 await page.locator('#game-picker-close').click();
 await open();await snap('setup');
 await frame.locator('#count').selectOption('4');
 await click('start');
 await frame.locator('.map').waitFor();await snap('board');
 const geometry=()=>frame.locator('.map').evaluate(el=>{
    const r=el.getBoundingClientRect(),d=el.ownerDocument,z=el.ownerDocument.defaultView;
    const labels=[...el.querySelectorAll('.town span,.town b')].map(x=>[x.parentNode.innerText,x.getBoundingClientRect()]);
    const outside=labels.filter(([,a])=>a.left<r.left||a.right>r.right||a.top<r.top||a.bottom>r.bottom).map(([v])=>v);
    const overlap=labels.flatMap(([v,a],i)=>labels.slice(i+1).filter(([w,b])=>w!==v&&Math.min(a.right,b.right)>Math.max(a.left,b.left)&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)).map(([w])=>v+' / '+w));
    return {outside,overlap,height:r.height,scroll:d.documentElement.scrollWidth>z.innerWidth||d.documentElement.scrollHeight>z.innerHeight,clipped:[...d.querySelectorAll('.market .postal small,.market .postal b,.seat,.top')].filter(e=>e.scrollWidth>e.clientWidth+1).map(x=>x.innerText)}
 });
 const assertMap=async()=>{const g=await geometry();assert.deepEqual(g.outside,[]);assert.deepEqual(g.overlap,[]);assert.deepEqual(g.clipped,[]);assert.ok(!g.scroll);assert.ok(g.height>=245);return g.height};
 console.log(width,'board',await assertMap());
 assert.equal(await frame.locator('.town').count(),22);
 assert.equal(await frame.locator('.market button').count(),6);
 const initial=await state();assert.equal(initial.helper,'master');
 await click('help');await page.locator('#table-popup-close').click();
 await click('move:0');const drawn=await state();assert.equal(drawn.drawn,1);
 await click('undo');assert.deepEqual(await state(),initial);
 await click('move:0');
 await page.evaluate(()=>SoloShelf.home());await open();await frame.locator('.map').waitFor();
 assert.deepEqual(await state(),drawn);
 await click('move:1');assert.equal((await state()).phase,'play');
 await click('all');await frame.locator('#detail[open]').waitFor();
 const close=()=>page.locator('#table-popup-close').click();
 await close();
 await click('bonus');await snap('bonus');await close();
 await click('city:4');await close();
 await frame.locator('.rail .postal').first().click();
 const waitHuman=()=>page.waitForFunction(()=>{const s=document.querySelector('#game-frame').contentWindow.BirthOfThePostApp.state();return s.result||s.current===0});
 await waitHuman();
 let mid=false,count=0;
 while(count++<180){
   const st=await state();if(st.result)break;
   if(!mid&&st.round>=11&&st.phase==='place'){
     await snap('mid');console.log('mid',width,await assertMap());mid=true;
   }
   await frame.locator('button[data-do=hint]').evaluate(el=>el.click());
   await frame.locator('#detail .move').evaluate(el=>el.click());
   if(await frame.locator('#detail[open] [data-do^="take:"]').count())await frame.locator('#detail [data-do^="take:"]').evaluate(el=>el.click());
   await waitHuman()
 }
 const done=await state();assert.ok(done.result);assert.ok(mid);
 assert.equal(done.result.rows.length,4);
 const record=await page.evaluate(()=>GameHistory.read(localStorage).find(r=>r.game==='birthofthepost'));
 assert.equal(record.turns,done.turn);assert.equal(record.players.find(p=>p.winner).name,done.players[done.result.winners[0]].name);
 assert.deepEqual(errors,[]);await snap('final');
 await close();
 await page.locator('#table-tools-open').click();
 await page.locator('[data-game-utility=settings]').click();
 await frame.locator('#count').selectOption('2');await click('start');
 assert.equal((await state()).players.length,2);
 assert.equal(await page.evaluate(()=>GameHistory.read(localStorage).filter(r=>r.game==='birthofthepost').length),1);
 if(width===412){
   // Force a dense renderer-only fixture with four office markers and the longest labels.
   for(const [w,h] of [[320,700],[344,690],[360,690],[360,740],[375,812],[393,780],[412,740],[430,932],[768,920],[1050,710],[1200,720],[1280,800],[1366,768],[1440,900],[1920,820],[1920,1080]]){
     await page.setViewportSize({width:w,height:h});
     await frame.locator('.map').evaluate(el=>{
       const win=el.ownerDocument.defaultView,app=win.BirthOfThePostApp,s=app.state(),e=win.BirthOfThePost;
       Object.assign(s,e.newGame({count:4,seed:14}),{market:Array(6).fill(4),phase:'place',helper:null});
       s.players.forEach((p,i)=>p.offices=e.names.map((_,id)=>id).filter(n=>n!==10+i&&n!==19-i));
       s.players[0].route=[4,8,19,18,20,10];s.players[0].hand=[4,3,2];app.render()
     });
     await assertMap()
   }
   console.log('dense office layouts 16 passed')
 }
 assert.deepEqual(errors,[]);
 console.log(width,'finished',done.round,done.result.winners);
 await page.close()
}}finally{await b.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
