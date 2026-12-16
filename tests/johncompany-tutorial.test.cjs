const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const repo=path.resolve(__dirname,'..'),box={window:{SOLO_GAMES:{}}};
const file=fs.readFileSync(path.join(repo,'index.html'),'utf8').match(/src="([^"?]*\/johncompany\.js)/)[1];
vm.runInNewContext(fs.readFileSync(path.join(repo,file),'utf8'),box);
const scripts=[...box.window.SOLO_GAMES.johncompany.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const g={};g.window=g;
for(const c of scripts.slice(0,3))vm.runInNewContext(c,g);
const E=g.JohnCompany,D=E.D,AI=g.JohnCompanyAI;
const src=fs.readFileSync(path.join(repo,'assets/2026-12-16-johncompany-tutorial-r1/tutorial.js'),'utf8');
assert(scripts[7].includes(src.trim()));
vm.runInNewContext(src,g);
const T=g.JohnCompanyTutorial,expected={};
assert.equal(T.lessons.length,17);
for(const c of T.lessons){
 let s=T.setup(c.n);
 assert(E.validate(s).ok);assert.equal(s.players.length,4);
 assert(c.refs&&c.terms.length>0);
 for(const word of c.terms)assert.equal(T.book[word].n,c.n,word);
 for(const [i,st] of c.steps.entries()){
   if(st.type){
     const a=T.choice(s,st);assert(a&&E.legalActions(s).some(x=>x.key===a.key),c.n+'과 '+st.type);
     assert.equal(!!st.ai,!!s.current);
   }
   for(const [w,v] of Object.entries(T.book))if(v.n>c.n)assert(!st.text.includes(w),c.n+'과 '+w);
   assert.doesNotMatch(st.text,/함선|전리품|협박 카드|이사회 의장|해운 책임자|야당|민간 회사|주식 매입 신청|저택|특별 사절|출병|불안|전시대|가문원|정책 바퀴|상여|표결|\{[^}]*\}/);
   const prev=s;s=T.play(s,st);
   assert(E.validate(s).ok,c.n+'과 '+i);
   if(st.roll)assert.equal(s.lastRoll.result,st.roll);
   const rows=Array.from(st.summary?st.summary(s):T.diff(prev,s));
   assert(rows.length&&!/undefined|NaN/.test(rows.join(' ')));
   if(prev.players[0].cash!==s.players[0].cash)assert(rows.includes('가문 금고 £'+prev.players[0].cash+' → £'+s.players[0].cash));
   expected[c.n+'-'+i]=rows;
 }
 if(c.n===17)assert(s.result);
}
console.log('Lessons',T.lessons.length,'steps',Object.keys(expected).length);
const http=require('node:http');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const dir=process.env.JO_OUT;if(dir)fs.mkdirSync(dir,{recursive:true});
const server=http.createServer((req,res)=>{let file=path.resolve(repo,'.'+new URL(req.url,'http://localhost').pathname.replace(/^\/$/,'/index.html'));if(!file.startsWith(repo+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end()}res.setHeader('content-type',file.endsWith('.js')?'application/javascript':file.endsWith('.css')?'text/css':'text/html; charset=utf-8');res.end(fs.readFileSync(file));});
(async()=>{if(!process.env.AUDIT_URL)await new Promise(r=>server.listen(0,'127.0.0.1',r));
const b=await chromium.launch({headless:true,executablePath:process.env.CHROME||(process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':undefined)});
try{
const page=await b.newPage({viewport:{width:Number(process.env.JC_WIDTH||412),height:740}});page.setDefaultTimeout(process.env.AUDIT_URL?15000:3500);page.setDefaultNavigationTimeout(60000);
const errors=[];page.on('pageerror',e=>{errors.push(e.message); console.log('error',e.message)});
await page.goto(process.env.AUDIT_URL||'http://127.0.0.1:'+server.address().port);
const frame=page.frameLocator('#game-frame'),snap=async name=>{if(dir)await page.screenshot({scale:'css',path:path.join(dir,name+'.png')})};
const click=async sel=>frame.locator(sel+':visible').first().click(),wait=async sel=>frame.locator(sel).first().waitFor();
await page.locator('.enter-game[data-game=johncompany]').click();
await wait('#setup-dialog[open]');
 const framebody=frame.locator('body'),read=fn=>framebody.evaluate(fn);
 const tab=name=>click('#mobile-nav [data-view='+name+']');
 const checkBrowse=async()=>{
   const snapshot=()=>read(()=>[localStorage.getItem('johncompany-tutorial-v1'),JSON.stringify(window.JohnCompanyApp.getState())]);
   const prior=await snapshot();
   for(const [name,id] of [['personal','personal'],['public','public'],['board','mainboard']]){
     await tab(name);
     await wait('#'+id+':visible');
     assert.equal(await read(()=>document.body.dataset.view),name);
     assert.deepEqual(await snapshot(),prior);
   }
 };
 const normal=JSON.stringify({format:'johncompany-save-v1',state:E.newGame({players:4,humans:1,seed:'normal'}),undo:[],settings:{paused:true}});
 await framebody.evaluate((_,save)=>localStorage.setItem('johncompany-save-v1',save),normal);
 await click('[data-tutorial]');await click('[data-unit="1"]');
 let walked=0,marks=0;
 for(let k=0;k<180;k++){
   const info=await read(()=>{
     const find=s=>document.querySelector(s);
     const mark=find('.jc-mark'),next=find('#coach [data-coach=next]');
     const visible=el=>{
       if(!el)return;
       const r=el.getBoundingClientRect(),center=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
       return {ok:r.width>0&&r.height>0&&r.top>=0&&r.bottom<=innerHeight&&el.contains(center),rect:[r.x,r.y,r.width,r.height],covered:center?.outerHTML.slice(0,95)};
     };
     return {info:find('#coach header b').textContent,word:mark?.innerText,mark:visible(mark),proof:visible(find('.jc-proof')),next:!next.disabled,done:next.textContent==='마치기',nextR:visible(next),mode:JSON.parse(localStorage.getItem('johncompany-tutorial-v1')).mode};
   });
   if(info.info.startsWith('7과')&&info.mode==='before'&&info.mark)await checkBrowse();
   if(info.info.startsWith('2과')&&['situation','before'].includes(info.mode)){
     await checkBrowse();
     if(info.mode==='before'){
       await click('#choices button:not(.jc-mark)');
       assert.equal(await read(()=>JSON.parse(localStorage.getItem('johncompany-tutorial-v1')).mode),'before');
     }
   }
   if(info.mode==='after'){
     const state=await read(()=>JSON.parse(localStorage.getItem('johncompany-tutorial-v1')));
     assert.deepEqual(await frame.locator('.jc-changes span').allTextContents(),expected[state.n+'-'+state.i]);
     if(state.n<=2){
       const st=T.lessons[state.n-1].steps[state.i],sel=st.afterFocus;
       assert(info.proof?.ok,'missing visible evidence for '+state.n+'.'+state.i);
       assert.equal(await read(()=>document.body.dataset.view),st.view||st.afterView);
       const proof=await frame.locator(sel+'.jc-proof').innerText();
       const coachText=await frame.locator('#coach section').innerText();
       if(state.n===1){
         assert.match(proof,[/가문 금고 £9/,/무역 이사[\s\S]*£3/,/회사 자금 £5/][state.i]);
         if(state.i===2){assert.match(coachText,/내 판 · 가문 금고 £9/);assert.match(coachText,/보드 · 회사 자금 £5/);
           await tab('personal');await wait('#personal .money.jc-proof:visible');
           await tab('board');await wait('#company-strip.jc-proof:visible');
         }
       }else{
         assert.match(proof,/기회 마커 · 조선소 구매/);assert.match(proof,/미편성/);
         await tab('board');await tab('personal');await wait(sel+'.jc-proof:visible');
         await page.reload({waitUntil:'load',timeout:45000});
         if(await page.locator('.enter-game[data-game=johncompany]').isVisible())await page.locator('.enter-game[data-game=johncompany]').click();
         await wait(sel+'.jc-proof:visible');
         assert.deepEqual(await read(()=>JSON.parse(localStorage.getItem('johncompany-tutorial-v1'))),state);
       }
       await snap('lesson-'+state.n+'-after-'+state.i);
     }
   }
   if(info.done)break;
   if(!info.nextR?.ok||info.mark&&!info.mark.ok||info.proof&&!info.proof.ok){console.log('bad',info);await snap('jc-bad');throw Error('highlight')}
   if(info.next){await click('#coach [data-coach=next]');walked++;continue}
   if(!info.mark){await page.waitForTimeout(780);continue}
   marks++;
   if(dir&&[1,2,5,9,10,14,15,16,17].includes(parseInt(info.info)))await snap('lesson'+parseInt(info.info)+'-'+marks);
   await click('.jc-mark');
   if(await frame.locator('#jc-practice-deal').isVisible())await click('#jc-practice-deal button[type=submit]');
   if(await frame.locator('[data-coach=read]').isVisible())await click('[data-coach=read]');
 }
 console.log({marks,walked});
 const saved=await read(()=>JSON.parse(localStorage.getItem('johncompany-tutorial-v1')));
 assert.equal(saved.done.length,17);assert.equal(await read(()=>localStorage.getItem('johncompany-save-v1')),normal);
 assert.deepEqual(errors,[]);
 await click('#coach [data-coach=list]');await click('[data-unit="7"]');
 await click('#coach [data-coach=next]');await click('.jc-mark');
 const key=()=>read(()=>JSON.parse(localStorage.getItem('johncompany-tutorial-v1')));
 const prior=await key();assert.equal(prior.mode,'after');
 await page.reload({waitUntil:'load',timeout:45000});
 if(await page.locator('.enter-game[data-game=johncompany]').isVisible())await page.locator('.enter-game[data-game=johncompany]').click();
 await wait('#coach [data-coach=next]');
 assert.deepEqual(await key(),prior);
 await click('#coach [data-coach=exit]');await click('[data-coach=exitYes]');
 assert.equal((await key()).active,false);
 assert.equal(await read(()=>window.JohnCompanyApp.getState().seed),'normal');
 assert.deepEqual(errors,[]);
}finally{await b.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
