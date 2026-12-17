const assert=require('node:assert/strict'),http=require('http');
const fs=require('fs'),path=require('path'),repo=path.resolve(__dirname,'..');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const dir=process.env.POST_OUT;
const server=http.createServer((req,res)=>{let file=path.resolve(repo,'.'+new URL(req.url,'http://localhost').pathname.replace(/^\/$/,'/index.html'));if(!file.startsWith(repo+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end()}res.setHeader('content-type',file.endsWith('.js')?'application/javascript':file.endsWith('.css')?'text/css':'text/html; charset=utf-8');res.end(fs.readFileSync(file));});
(async()=>{if(!process.env.AUDIT_URL)await new Promise(r=>server.listen(0,'127.0.0.1',r));
const b=await chromium.launch({headless:true,executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{for(const [width,height] of [[360,740],[412,740],[1440,900]]){

 const page=await b.newPage({viewport:{width,height},deviceScaleFactor:width<1050?2:1}),errors=[];
 page.setDefaultTimeout(8000);
 page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
 await page.addInitScript(()=>{
   if(parent===window)return;
   const timer=window.setTimeout;
   window.setTimeout=(fn,t,...args)=>timer(fn,t===800?14:t===2000?40:t,...args);
   Date.now=()=>20261216
 });
 await page.goto(process.env.AUDIT_URL||'http://127.0.0.1:'+server.address().port,{timeout:30000});
 const frame=page.frameLocator('#game-frame');
 const state=()=>page.evaluate(()=>document.querySelector('#game-frame').contentWindow.BirthOfThePostApp.state());
 const click=k=>frame.locator('button[data-do="'+k+'"]:visible').last().click();
 const open=async()=>{await page.locator('.enter-game[data-game=birthofthepost]').click();await frame.locator('#app button:visible').first().waitFor()};
 const korean=async()=>{
   const labels=await frame.locator('body').evaluate(el=>[el.innerText,...Array.from(el.querySelectorAll('[aria-label]'),e=>e.getAttribute('aria-label'))]);
   assert.doesNotMatch(labels.join(' '),/[a-zA-Z]/)
 };
 const snap=async name=>{await korean();if(dir)await page.screenshot({scale:"css",path:path.join(dir,name+width+'.png')})};
 assert.doesNotMatch(await page.locator('.game-cover.birthofthepost').innerText(),/[a-zA-Z]/);
 await page.locator('#game-picker-open').click();
 await page.locator('#game-picker-search').fill('우편의탄생');
 assert.equal(await page.locator('#game-picker-list [data-game=birthofthepost]:visible').count(),1);
 await page.locator('#game-picker-search').fill('The Birth of the Post');
 assert.equal(await page.locator('#game-picker-list [data-game=birthofthepost]:visible').count(),1);
 await page.locator('#game-picker-close').click();
 await open();await snap('setup');
 await click('rules');
 const chapters=frame.locator('.handbook details');
 assert.equal(await chapters.count(),8);
 for(let i=1;i<8;i++)await chapters.nth(i).locator('summary').click();
 assert.match(await frame.locator('.handbook').innerText(),/−13점[\s\S]*이대로 마감[\s\S]*필요 장수[\s\S]*동점자/);
 await korean();await page.locator('#table-popup-close').click();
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
 assert.equal(await frame.locator('.town').filter({hasText:'뮌헨'}).count(),1);
 const stored=()=>page.evaluate(()=>SoloShelf.storage.getItem('birthofthepost-save-v1'));
 const historyCount=()=>page.evaluate(()=>GameHistory.read(localStorage).length);
 const normal=await stored(),total=await historyCount();
 const menu=async k=>{await page.locator('#table-tools-open').click();await page.locator('[data-game-utility="'+k+'"]').click()};
 await menu('tutorial');
 const see=async key=>frame.locator('#detail[open] [data-do="learn:'+key+'"]').click();
 for(let i=1;i<=6;i++){
   assert.match(await frame.locator('#detail h2').innerText(),new RegExp(i+' / 6'));
   await korean();
   if(i===2){await see('tour-0');await see('tour-1')}
   await see(i===6?'cancel':'tour-'+i)
 }
 const tap=async sel=>frame.locator(sel).first().evaluate(el=>el.click());
 const advance=()=>tap('[data-do="learn:next"]');
 const getStep=()=>frame.locator('.lesson').evaluate(el=>[el.dataset.step,el.dataset.stage]);
 let slot;
 const border=async()=>{
   const widths=await frame.locator('.town span').evaluateAll(nodes=>nodes.map(el=>{
     const rim=el.querySelector('.town-rim rect'),css=el.ownerDocument.defaultView.getComputedStyle(rim||el);
     return rim?css.stroke==='none'?0:parseFloat(css.strokeWidth):parseFloat(css.borderLeftWidth)
   }));
   assert.equal(widths.length,22);
   assert.ok(widths.every(n=>width<1050?n>=2.5&&n<=2.55:n===3),width+' border '+widths)
 };
 await border();
 const checkBubble=async id=>{
  const nav=frame.locator('.lesson-nav button').last();
  const pos=await nav.boundingBox();
  if(!slot)slot=pos;
  for(const k of ['x','y','width','height'])assert.ok(Math.abs(slot[k]-pos[k])<.55,id+' slot '+JSON.stringify([slot,pos]));
  assert.match(await nav.innerText(),/^(다음|다음 과|연습 게임 시작|지금 보기|위 안내대로 해 보세요)$/);
  if(await nav.innerText()==='위 안내대로 해 보세요')assert.ok(await nav.isDisabled());
  const g=await geometry();
  assert.deepEqual(g.overlap,[],id+' overlap '+width+' '+g.overlap);
  assert.deepEqual(g.outside,[],id+' outside '+width+' '+g.outside);
  const err=await frame.locator('.lesson').evaluate(el=>{
    const d=el.ownerDocument,w=d.defaultView,rect=b=>b.getBoundingClientRect(),r=rect(el),fail=[];
    const overlap=(a,b)=>a.top<b.bottom-.1&&a.bottom>b.top+.1&&a.left<b.right-.1&&a.right>b.left+.1;
    const outside=a=>a.left<-.1||a.right>w.innerWidth+.1||a.top<-.1||a.bottom>w.innerHeight+.1;
    if(r.height>w.innerHeight*.35+.1||outside(r))fail.push('guide size');
    if(d.documentElement.scrollWidth>w.innerWidth||d.documentElement.scrollHeight>w.innerHeight)fail.push('scroll');
    for(const b of d.querySelectorAll('.map,.public,.personal'))if(b.offsetWidth&&overlap(rect(b),r))fail.push('overlap '+b.className);
    const bubble=d.querySelector('.bubble'),target=d.querySelector('.pulse');
    if(!el.querySelector('.lesson-title .exit')||el.querySelector('.lesson-nav .exit'))fail.push('exit');
    for(const b of d.querySelectorAll('.summary,.situation,.term-box,.lesson,.lesson-title,.lesson-nav,.recap')){
      if(b.scrollHeight>b.clientHeight+2||b.scrollWidth>b.clientWidth+2)fail.push(b.className+' overflow '+(b.scrollHeight-b.clientHeight))
    }
    if(bubble){
      for(const f of d.querySelectorAll('.pulse,.lesson-title .exit,.lesson-nav'))if(overlap(rect(bubble),rect(f)))fail.push('obscured '+f.className);
      const why=bubble.querySelector('p'),lh=parseFloat(w.getComputedStyle(why).lineHeight);
      if(w.innerWidth===412&&rect(why).height>6*lh+1)fail.push('lines');
      if(outside(rect(bubble)))fail.push('bubble outside');
      if(target&&(overlap(rect(target),rect(bubble))||!target.offsetWidth))fail.push('bubble overlap '+target.className);
      if(/[{}a-zA-Z]/.test(bubble.innerText))fail.push('translation')
    }
    return fail
  });
  assert.deepEqual(err,[],id+' '+width+' '+err)
 };
 const capture=async (n,type)=>{if(dir&&width===412)await page.screenshot({scale:"css",path:path.join(dir,'lessons',String(n).padStart(2,'0')+'-'+type+'.png')})};
 const shot=async key=>{if(dir&&width===412)await page.screenshot({scale:'css',path:path.join(dir,'r2',key+'.png')})};
 await click('learn:list');await click('learn:terms');assert.match(await frame.locator('.definitions').innerText(),/마차 단계/);
 await click('learn:list');await click('learn:go-1');
 for(let n=1;n<=12;n++){
   assert.equal((await getStep())[1],'intro');
   assert.match(await frame.locator('.situation').innerText(),/이번 과의 상황[\s\S]+경로[\s\S]+마차[\s\S]+우체국[\s\S]+손패/);
   await checkBubble(n+' intro');await border();
   const board=await state();
   await click('learn:about');assert.match(await frame.locator('#detail').innerText(),/선택을 비교하는 방법[\s\S]*내 손패/);await korean();await see('cancel');
   assert.deepEqual(await state(),board);
   if(n===2){await click('learn:prev');assert.deepEqual(await getStep(),['1-7','end']);await advance();assert.deepEqual(await state(),board)}
   if(n===8)await shot('08-intro');
   await advance();
   for(let j=1;j<=10;j++){
     const id=n+'-'+j;
     const [step,stage]=await getStep();
     if(stage==='end')break;
     assert.equal(step,id);assert.equal(stage,'before');
     await checkBubble(id);
     if(n===2||n===7&&j>=2&&j<=5||n===5&&j===3)await shot('0'+n+'-'+j);
     if(id==='2-2')assert.match(await frame.locator('.carriage-table').innerText(),/필요 장수[\s\S]*10점/);
     if(id==='2-5')assert.match(await frame.locator('.stack-points').innerText(),/3 · 2 · 1/);
     if(id==='7-5')assert.match(await frame.locator('.bubble').innerText(),/우체국 3 \+ 마차 2 \+ 타일 2 = 7점/);
     const target=await frame.locator('body').evaluate(el=>{
       const w=el.ownerDocument.defaultView,t=w.PostTutorial.current(w.BirthOfThePostApp.state());
       return t.auto?'auto':t.expect.length?t.target:'read'
     });
     if(target==='read'){await advance();continue}
     if(id==='1-2'||id==='7-5'){
       const board=await state();
       await click('learn:about');assert.match(await frame.locator('#detail').innerText(),/지금 안내[\s\S]*직전 안내/);await see('cancel');
       await click('seat:0');assert.match(await frame.locator('#detail').innerText(),/합계/);await tap('#detail [data-do=close]');
       await tap('.map .town');assert.equal(await frame.locator('#detail[open] .move').count(),0);await tap('#detail [data-do=close]');
       await click('carriage');assert.match(await frame.locator('#detail').innerText(),/필요 장수/);await tap('#detail [data-do=close]');
       assert.deepEqual(await state(),board);
     }
     if(id==='4-2'){
       const board=await state();
       await click('learn:prev');assert.deepEqual(await getStep(),['4-1','after']);await advance();assert.deepEqual(await state(),board);
       const old=await state();await tap('[data-do="hand:2"]');
       assert.match(await frame.locator('.mistake').innerText(),/바젤.*도로/);assert.deepEqual(await state(),old);
       await checkBubble(id);
       await tap('[data-do="hand:7"]');
       assert.match(await frame.locator('.mistake').innerText(),/가능한 다른 선택/);assert.deepEqual(await state(),old)
     }
     if(target==='auto'){
       if(id==='3-5'){
         await click('learn:about');await page.waitForTimeout(2300);await see('cancel');
         assert.deepEqual(await getStep(),[id,'before']);
       }
       await click('learn:auto')
     }else if(target==='place'){
       await tap('.compare.pulse [data-plan],.compare [data-plan].pulse');
       assert.ok(await frame.locator('.preview').count());await checkBubble(id+' confirm');
       await tap('[data-do=confirm]')
     }else await tap(target==='market'?'.market.pulse .postal,.market .pulse':'.pulse');
     assert.deepEqual(await getStep(),[id,'after'],id);
     assert.equal(await frame.locator('.summary').count(),1);
     await checkBubble(id+' after');
     if(id==='7-6'){
       await click('learn:review');assert.match(await frame.locator('#detail').innerText(),/현재 점수.*-20점.*-13점.*\+7점/);
       await see('cancel');
       const deltas=await frame.locator('.seat:first-child .delta').evaluateAll(nodes=>nodes.map(n=>{
         const r=n.getBoundingClientRect();
         return {value:n.innerText,left:r.left,right:r.right}
       }));
       assert.deepEqual(deltas.map(d=>d.value),['+7','-3','+3']);
       assert.ok(deltas[1].right<=deltas[2].left,'office and carriage changes must be distinct');
       const after=await state();
       // A pre-update save at lesson 6, step 2 must replay the actual placement after migration.
       if(width===412)await frame.locator('.lesson').evaluate(el=>{
         const w=el.ownerDocument.defaultView,store=w.SoloStorage||w.localStorage,k='birthofthepost-tutorial-v1';
         const p=JSON.parse(store.getItem(k));
         store.setItem(k,JSON.stringify({lesson:6,step:2,stage:'after',active:true,completed:[1,2,3,4,5],answers:[p.answers[0],p.answers[5]]}))
       });
       await page.reload();await open();assert.deepEqual(await state(),after);
       assert.deepEqual(await getStep(),[id,'after']);
       assert.equal(await stored(),normal)
     }
     if(n===2)await shot('02-'+j+'-after');
     if(id==='2-4')assert.equal(await frame.locator('.town.need').count(),3);
     if(id==='9-4')assert.match(await frame.locator('[data-kind="Schweiz/Tyrol"]').innerText(),/받음 ✓/);
     await advance();
   }
   assert.equal((await getStep())[1],'end');
   await checkBubble(n+' recap');
   await click('learn:quiz');await frame.locator('#detail details summary').click();
   assert.ok((await frame.locator('#detail details p').innerText()).length>12);await korean();await see('cancel');
   if(n===12)await capture(n,'recap');
   else await advance()
 }
 assert.equal(await stored(),normal);
 assert.equal(await historyCount(),total);
 await advance();assert.match(await frame.locator('dialog .warning').innerText(),/덮어/);await click('learn:cancel');
 await click('learn:exit');assert.equal(await frame.locator('.exit-actions .primary:focus').count(),1);
 await click('learn:cancel');assert.equal((await getStep())[1],'end');
 await click('learn:exit');await click('learn:leave');assert.equal(await stored(),normal);
 assert.deepEqual(await state(),initial);console.log(width,'all 12 lessons passed');
 await menu('helpers');await korean();await page.locator('#table-popup-close').click();
 await click('move:0');const drawn=await state();assert.equal(drawn.drawn,1);
 await click('undo');assert.deepEqual(await state(),initial);
 await click('move:0');
 await page.evaluate(()=>SoloShelf.home());await open();await frame.locator('.map').waitFor();
 assert.deepEqual(await state(),drawn);
 await click('move:1');assert.equal((await state()).phase,'play');
 await click('all');await frame.locator('#detail[open]').waitFor();
 const close=()=>page.locator('#table-popup-close').click();
 await korean();await close();
 await menu('bonus');await snap('bonus');await close();
 await click('city:4');await korean();assert.match(await frame.locator('#detail').innerText(),/지크마링겐/);await close();
 await click('seat:1');await korean();await close();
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
   if(width===412)await korean();
   await frame.locator('#detail .move').evaluate(el=>el.click());
   if(st.phase==='place'){assert.equal(await frame.locator('#detail[open]').count(),0);await tap('[data-do=confirm]')}
   if(await frame.locator('#detail[open] [data-do^="take:"]').count()){
     await korean();await frame.locator('#detail [data-do^="take:"]').evaluate(el=>el.click())
   }
   await waitHuman()
 }
 const done=await state();assert.ok(done.result);assert.ok(mid);
 assert.equal(done.result.rows.length,4);
 const record=await page.evaluate(()=>GameHistory.read(localStorage).find(r=>r.game==='birthofthepost'));
 assert.equal(record.turns,done.turn);assert.equal(record.players.find(p=>p.winner).name,done.players[done.result.winners[0]].name);
 assert.deepEqual(errors,[]);await snap('final');
 await close();
 await click('log');await korean();await snap('log');await close();
 await page.locator('#table-tools-open').click();
 await page.locator('[data-game-utility=settings]').click();
 await korean();
 await frame.locator('#count').selectOption('2');await click('start');
 assert.equal((await state()).players.length,2);
 assert.equal(await page.evaluate(()=>GameHistory.read(localStorage).filter(r=>r.game==='birthofthepost').length),1);
 // Reproduce decision screens without modifying the stored match.
 if(width<=412){
   const setScene=async(n,types=[])=>frame.locator('#app').evaluate((el,{n,types})=>{
     const win=el.ownerDocument.defaultView,app=win.BirthOfThePostApp,E=win.BirthOfThePost;
     let s=win.PostTutorial.setup(n+1);delete s.tutorial;
     for(const type of types)s=E.act(s,E.legal(s).find(a=>a.type===type&&(a.type!=='place'||a.mode==='Baiern')));
     if(n===6&&types.length===0)s.players[1].route=[2,1];
     Object.assign(app.state(),s);app.render()
   },{n,types});
   const desk=async (name)=>{
     const bad=await frame.locator('#app').evaluate(el=>{
       const d=el.ownerDocument,w=d.defaultView,r=e=>e.getBoundingClientRect(),fail=[];
       for(const e of el.querySelectorAll('.rail button,.market .postal,.status button,.seat,.seat small,.seat strong,.extras button,.top,.town span')){
         if(!e.offsetWidth)continue;
         const box=r(e);
         if(box.top<0||box.left<0||box.right>w.innerWidth+.1||box.bottom>w.innerHeight+.1||e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+3)fail.push(e.className+' '+e.innerText)
       }
       if(el.scrollWidth>w.innerWidth||d.documentElement.scrollHeight>w.innerHeight)fail.push('scroll');
       const p=w.BirthOfThePostApp.state().players[0];
       if(p.route.length&&w.BirthOfThePostApp.state().phase!=='trim')
        for(const e of el.querySelectorAll('.postal'))if(e.offsetWidth&&!/[←→↔×]/.test(e.innerText))fail.push('연결 표시 '+e.innerText);
       return fail
     });
     assert.deepEqual(bad,[],name+' '+width+' '+bad)
   };
   await setScene(6);await snap('close');await desk('close');
   assert.match(await frame.locator('.extras .close').innerText(),/긴 경로.*최대 \+7점/);
   assert.equal(await frame.locator('.hand button').count(),4);
   assert.equal(await frame.locator('.chip').count(),11);
   assert.ok(await frame.locator('.opp-route').count());
   assert.match(await frame.locator('.seat').last().innerText(),/점수[\s\S]*경로.*손패/);
   await click('carriage');assert.match(await frame.locator('.carriage-table').innerText(),/다음 마차 3번/);await click('carriage');
   await click('group:2');assert.equal(await frame.locator('.map .need').count(),3);await click('group:2');
   await setScene(6,['close']);await desk('place');
   assert.match(await frame.locator('.compare .place').first().innerText(),/바이에른 전체[\s\S]*우체국 3[\s\S]*마차[\s\S]*긴 경로[\s\S]*\+7점/);
   await frame.locator('.compare .place').first().click();assert.equal(await frame.locator('.preview').count(),3);
   assert.match(await frame.locator('.trail').innerText(),/우체국 3 \+ 마차 2 \+ 타일 2 = 7점/);
   await snap('compare');assert.equal(await frame.locator('[data-do=expand]').count(),0);
   assert.equal(await frame.locator('.compare .place').count(),8);
   const compareBefore=await state();
   await frame.locator('.compare .place').nth(3).click();
   assert.equal(await frame.locator('.preview').count(),2);
   assert.match(await frame.locator('.trail').innerText(),/우체국 2 .* = 6점/);
   assert.deepEqual(await state(),compareBefore);
   await setScene(6,['close','place']);await desk('trim');assert.match(await frame.locator('.personal').innerText(),/한도 3/);assert.equal(await frame.locator('.trim').count(),4);
   await setScene(7);await desk('maker');assert.match(await frame.locator('.maker.move').innerText(),/4번 → 5번 마차\(\+2점\)/);
   await setScene(8,['close']);await frame.locator('.compare .place').first().click();assert.equal(await frame.locator('.town.star').count(),1);
   await setScene(10,['draw','play']);await desk('seven');await snap('seven');
   assert.equal(await frame.locator('.route button').count(),7);
   await setScene(9,['draw']);await desk('restart');await click('hand:16');
   assert.equal(await frame.locator('#detail[open]').count(),0);assert.match(await frame.locator('.trail').innerText(),/도로/);
   await click('hand:16');
   assert.match(await frame.locator('#detail[open]').innerText(),/기존 경로 2장.*버립니다/);
   await close();
   await setScene(4,['draw','play']);await desk('carrier');await click('hand:7');
   assert.equal((await state()).players[0].route[0],7);assert.equal(await frame.locator('#detail[open]').count(),0);
 }
 if(width===412){
   // A saved log predating localization must render in Korean without rewriting history.
   await frame.locator('.map').evaluate(el=>{
     const win=el.ownerDocument.defaultView,app=win.BirthOfThePostApp;
     app.state().log=['7R · AI 2 · 우체국 Innsbruck · Basel / Schweiz/Tyrol +3'];app.render()
   });
   await click('log');await korean();
   assert.match(await frame.locator('#detail').innerText(),/7라운드 · 컴퓨터 2 · 우체국 인스브루크 · 바젤/);
   await close();
   // Force a dense renderer-only fixture with four office markers and the longest labels.
   for(const [w,h] of [[320,700],[344,690],[360,690],[360,740],[375,812],[393,780],[412,740],[430,932],[768,920],[1050,710],[1200,720],[1280,800],[1366,768],[1440,900],[1920,820],[1920,1080]]){
     await page.setViewportSize({width:w,height:h});
     await frame.locator('.map').evaluate(el=>{
       const win=el.ownerDocument.defaultView,app=win.BirthOfThePostApp,s=app.state(),e=win.BirthOfThePost;
       Object.assign(s,e.newGame({count:4,seed:14}),{market:Array(6).fill(10),phase:'place',helper:null});
       s.players.forEach((p,i)=>p.offices=e.names.map((_,id)=>id).filter(n=>n!==10+i&&n!==19-i));
       s.players[0].route=[4,8,19,18,20,10];s.players[0].hand=[4,3,2];app.render()
     });
     await frame.locator('#app.placing').waitFor();
     await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
     try{await assertMap()}catch(error){console.log(w,h,await geometry());await snap('fail-'+w+'-');throw error}
   }
   console.log('dense office layouts 16 passed')
 }
 assert.deepEqual(errors,[]);
 await page.evaluate(()=>SoloShelf.home());
 await page.locator('#history-open').click();
 await page.locator('.history-match').first().click();
 const completed=await page.locator('#history-content').innerText();
 assert.match(completed,/컴퓨터 2/);
 assert.doesNotMatch(completed,/[a-zA-Z]/);
 assert.deepEqual(errors,[]);
 console.log(width,'finished',done.round,done.result.winners);
 await page.close()
}}finally{await b.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
