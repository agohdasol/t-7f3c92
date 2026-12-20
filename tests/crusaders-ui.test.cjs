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
 const checkBoard=async(selector,n)=>{
   const measured=await f.locator(selector).evaluate(el=>{
    const v=el.getBoundingClientRect(),tiles=[...el.querySelectorAll('g[data-do^="region:"] .land')];
    const horizontal=tiles[0].getBoundingClientRect().left===tiles[1].getBoundingClientRect().left;
    return [horizontal=== (innerWidth>innerHeight),tiles.length,el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight,tiles.every(t=>{
     const b=t.getBoundingClientRect();
     return b.left>=v.left&&b.right<=v.right&&b.top>=v.top&&b.bottom<=v.bottom&&b.width>0&&b.height>0
    })]
   });
   assert.deepEqual(measured,[true,n,0,0,true],selector+' whole board');
 };
 const state=()=>page.evaluate(()=>document.querySelector('#game-frame').contentWindow.CrusadersApp.state());
 const snap=async n=>{if(dir)await page.screenshot({path:path.join(dir,n+width+'.png')})};
 await open();await snap('welcome');
 await click('tutorial');await snap('learn');
 const guide=require('../assets/crusaders/guide').lessons();
 const readStep=()=>page.evaluate(()=>document.querySelector('#game-frame').contentWindow.CrusadersApp.lesson());
 const close=()=>page.locator('#table-popup-close').click();
 const overflow=[];
 for(const [j,t] of guide.entries()){
   await fit();await checkBoard('.atlas',t.state.board.length);
   assert.equal(await readStep(),j);
   assert.deepEqual(await state(),t.state,'Practice state '+j);
   const issues=await f.locator('.practice').evaluate(g=>[g,...g.querySelectorAll('.guide,.guide article,.guide>div,.maptools,.training,.training button,.action header,.slice,.ranks,.unit,nav')].filter(e=>e.scrollWidth>e.clientWidth+2||e.scrollHeight>e.clientHeight+2).map(e=>e.className+' '+(e.scrollWidth-e.clientWidth)+'x'+(e.scrollHeight-e.clientHeight)));
   if(issues.length)overflow.push([j,issues]);
   if([3,10,20,25,33,46,52,59,67,75,88,97,100].includes(j))await snap('step'+j+'-');
   if(j===3){
    await click('dict');await close();await click('explain');await close();
    await click('lessons');await f.locator('details[open] [data-do="go:2"]').click();
    assert.equal(await readStep(),2);await click('next');
    await page.evaluate(()=>SoloShelf.home());await open();assert.equal(await readStep(),3)
   }
   if(j===8){
     if(width<860)await click('desk');
     await click('wedge:5');
     assert.match(await f.locator('dialog .content').innerText(),/필요한 값 3에 현재 2/);await close()
   }
   if(t.route)assert.equal(await f.locator('.atlas .crossing').count(),t.route.length-1);
   const route=t.route||(t.spot.startsWith('region:')?[Number(t.spot.slice(7))]:[]);
   if(route.length){
    const clipped=await f.locator('.atlas').evaluate((el,ids)=>{
     const v=el.getBoundingClientRect();
     return ids.filter(id=>Array.from(el.querySelectorAll('g[data-do="region:'+id+'"] text,g[data-do="region:'+id+'"] circle')).some(t=>{
      const r=t.getBoundingClientRect();
      return r.left<v.left-1||r.right>v.right+1||r.top<v.top-1||r.bottom>v.bottom+1
     }))
    },route);
    if(clipped.length)overflow.push([j,'map',clipped])
   }
   if(j===25){
    await checkBoard('.atlas',t.state.board.length);
    await f.locator('.atlas g[data-do="region:11"]').click();await close();
    await click('zoom');await snap('zoom');await checkBoard('.zoom',t.state.board.length);
    await close();assert.deepEqual(await state(),t.state);
    if(width===360){
     await page.setViewportSize({width:height,height:width});
     await f.locator('.atlas svg').evaluate(el=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
     await checkBoard('.atlas',t.state.board.length);await snap('landscape');
     await page.setViewportSize({width,height});
     await f.locator('.atlas svg').evaluate(el=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
     await checkBoard('.atlas',t.state.board.length)
    }
    await click('knight');assert.equal(await f.locator('.atlas .pinned').count(),1);await click('knight');await click('legend');await close()
   }
   if(j===10){
    await click('compare');await snap('compare');
    await f.locator('dialog .choice:not(.target)').first().click();
    await f.locator('dialog h2').filter({hasText:'실전에서 가능한 선택'}).waitFor();
    await close();assert.deepEqual(await state(),t.state);
    await click('exit');await click('tutorial');assert.equal(await readStep(),j)
   }
   if(j===11){
    await click('recent');await snap('changes');await close();
    await click('prev');assert.equal((await state()).players[0].vp,0);
    await f.locator('.training .choice').click();assert.deepEqual(await state(),t.state)
   }
   if(j===14){await click('prev');await click('next')}
   if(j===52){await click('montage');await close();await click('recent');await close()}
   if(j===67){await click('scores');await snap('totals');await close()}
   if(j===88){
    await click('player:0');await close();await click('rules');await close();
    await click('log');await close();await f.locator('g[data-do="region:5"]').click();assert.equal(await f.locator('dialog .choice').count(),0);await close()
   }
   if(t.quiz){
    await click('quiz');await click('answer:'+(j===6?1-t.quiz.correct:t.quiz.correct));
    const answer=await f.locator('dialog .content').innerText();assert.ok(answer.includes(t.quiz.explain));await close()
   }
   if(t.blind){
    if(j===59){await click('hint');await close();await f.locator('.training .choice').click()}
    else{await click('compare');await f.locator('dialog [data-do="act:'+t.idx+'"]').click()}
   }else if(t.idx>=0)await f.locator('.training .choice.target').click();
   else await click('next')
 }
 console.log(width,'guide',guide.length,'overflow',JSON.stringify(overflow.slice(0,6)));assert.equal(overflow.length,0);
 if(width===412){
   await page.evaluate(()=>{
    const w=document.querySelector('#game-frame').contentWindow;
    (w.SoloStorage||w.localStorage).setItem('crusaders-lesson-v1',JSON.stringify({idx:14,active:true}));
    SoloShelf.home()
   });
   await open();assert.equal(await readStep(),32);await click('exit');
   await click('tutorial');assert.equal(await readStep(),32);await click('lessons');
   await f.locator('dialog .content > [data-do="go:0"]').click();await click('exit')
 }
 if(width!==360)await f.locator('label[for=exp]').click();
 await f.locator('#count').selectOption(width===360?'2':'4');
 await f.locator('#mode').selectOption('first');
 await f.locator('#noOrder').check();await click('start');
 await f.locator('.choice').first().waitFor();await snap('place');
 if(width<860){await click('desk');await f.locator('dialog .desk').waitFor();await snap('desk');await close()}
 await checkBoard('.atlas',(await state()).board.length);
 await f.locator('.choice').first().click();
 await f.locator('[data-do=toggle]').waitFor();await fit();await checkBoard('.atlas',(await state()).board.length);await snap('game');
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
