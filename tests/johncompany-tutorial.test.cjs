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
assert.equal(Object.keys(T.walkthrough).length,17);
assert.equal(E.owner(T.setup(10),'pres0'),3);
assert.match(T.describeLog('장교 손실 판정 · 1'),/주사위 눈 1.*살아남았습니다/);
assert.match(T.describeLog('장교 손실 판정 · 6'),/주사위 눈 6.*1명을 공급처/);
assert.deepEqual(Array.from(E.policyChoices(T.setup(14),D.laws.calico.icon)),[2,8]);
for(const index of [2,8]){
 assert.equal(D.policies[index].effect,'bonus');assert.equal(D.policies[index].target,'manufacturing');
}
assert.match(T.walkthrough[4].rows.flat().join(' '),/5번이 먼저.*두 칸 이상.*부채가 없으면/);
// The rightmost order has priority. Check lesson 4's alternatives against actual issuance.
for(const debt of [0,1,2,3]){
 const s=T.setup(4),other=s.members.find(x=>x.owner===1&&x.loc==='supply');
 s.debt=debt;
 E.moveMember(s,other,'exchange',{slot:4});s.exchange[4]=other.id;
 const next=T.play(s,T.lessons[3].steps[0]);
 assert.equal(E.shares(next,1).length-E.shares(s,1).length,Number(debt>=1));
 assert.equal(E.shares(next,0).length-E.shares(s,0).length,Number(debt>=2));
 assert.equal(next.debt,Math.max(0,debt-2));
 assert.deepEqual(Array.from(next.exchange,id=>id&&E.member(next,id).owner),
   debt===0?[null,null,null,0,1]:debt===1?[null,null,null,null,0]:[null,null,null,null,null]);
}
const writers=T.setup(3);
assert.deepEqual(Array.from(writers.offices.filter(o=>o.active&&!o.member),o=>o.id),['director','shipping','military','pres1']);
const counts=s=>[0,1,2].map(p=>s.members.filter(m=>m.loc==='writer'&&m.pres===p&&m.owner===0).length);
assert.deepEqual(counts(writers),[1,0,0]);
const first=T.play(writers,T.lessons[2].steps[0]),second=T.play(first,T.lessons[2].steps[1]);
assert.deepEqual(counts(first),[2,0,0]);
assert.deepEqual(counts(second),[2,1,0]);
assert.equal(second.offices.filter(o=>o.active&&!o.member).length,4);
assert.doesNotMatch(scripts[7],/기본 1명 \+ 공석 직책/);
for(const c of T.lessons){
 let s=T.setup(c.n);
 assert(E.validate(s).ok);assert.equal(s.players.length,4);
 const example=T.walkthrough[c.n];
 assert(example.title.endsWith('?')&&example.lead&&example.tip&&example.rows.length>=3);
 assert(example.rows.every(([q,a])=>q&&a.length>=25));
 assert(c.refs&&c.terms.length>0&&T.route[c.n-1][1]&&T.route[c.n-1][2]);
 if(c.n===7){
   const prior=T.lessons[5].steps.reduce(T.play,T.setup(6));
   assert.deepEqual(s.treasuries,prior.treasuries);
   assert.equal(s.treasuries.director,8);
   assert.equal(s.players[0].cash,prior.players[0].cash);
   assert.equal(E.owner(s,'director'),0);
 }
 if(c.n===5){
   const prior=T.play(T.setup(4),T.lessons[3].steps[0]);
   assert.equal(s.players[0].cash,prior.players[0].cash);
   assert.equal(s.players[0].opportunity,prior.players[0].opportunity);
   assert.deepEqual(E.shares(s,0).map(m=>m.id),E.shares(prior,0).map(m=>m.id));
 }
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
 await click('[data-tutorial]');
 const intro=frame.locator('.jc-intro');
 const untouched=await read(()=>[localStorage.getItem('johncompany-tutorial-v1'),JSON.stringify(window.JohnCompanyApp.getState())]);
 for(let i=0;i<T.introduction.length;i++){
   assert.equal(await intro.getAttribute('data-page'),String(i));
   assert.equal(await intro.locator('h3').textContent(),T.introduction[i].title);
   assert.equal(await intro.locator('dt').count(),T.introduction[i].rows.length);
   assert(await frame.locator('#jc-guide-dialog').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
   const canRead=await intro.evaluate(el=>{
     el.scrollTop=el.scrollHeight;
     const tip=el.querySelector('aside'),rect=tip.getBoundingClientRect();
     const ok=tip.contains(document.elementFromPoint(rect.x+rect.width/2,rect.bottom-4));
     el.scrollTop=0;return ok;
   });
   assert(canRead,'안내문 마지막 줄이 가려짐 '+i);
   await snap('intro-'+(i+1));
   if(i===2){
     await click('.jc-read-nav [data-page="1"]');await click('.jc-read-nav [data-page="2"]');
     assert.match(await intro.locator('figure').textContent(),/봄베이.*B1.*×/);
   }
   if(i<T.introduction.length-1)await click('.jc-read-nav [data-page="'+(i+1)+'"]');
 }
 assert.deepEqual(await read(()=>[localStorage.getItem('johncompany-tutorial-v1'),JSON.stringify(window.JohnCompanyApp.getState())]),untouched);
 await click('.jc-read-nav [data-unit="1"]');
 const article=frame.locator('#jc-guide-dialog[open] [data-example]');
 const seeBoard=async()=>{await click('#jc-guide-dialog .jc-read-nav [data-coach=close]')};
 await seeBoard();
 // Rewind also crosses lesson boundaries. Only the host's session metadata may differ.
 const prev=()=>click('#coach [data-coach=prev]'),next=async()=>{await click('#coach [data-coach=next]');if(await article.isVisible())await seeBoard()};
 const unit=async n=>{await click('#coach [data-coach=list]');await click('[data-unit="'+n+'"]');await seeBoard()};
 const act=()=>click('.jc-mark');
 const mode=()=>read(()=>JSON.parse(localStorage.getItem('johncompany-tutorial-v1')).mode);
 const game=()=>read(()=>{const {matchRecord,...game}=window.JohnCompanyApp.getState();return JSON.stringify(game)});
 assert(await frame.locator('[data-coach=prev]').isDisabled());
 await next();await prev();assert.equal(await mode(),'situation');
 await next();await act();await next();await act();await next();await act();
 await next();assert.equal(await mode(),'done');
 await prev();assert.equal(await mode(),'after');await wait('#company-strip #jc-note');
 await next();await next();await prev();assert.equal(await mode(),'done');await wait('#company-strip #jc-note');
 await next();await next();const before=await game();
 await act();const after=await game();assert.notEqual(before,after);
 assert.match(await frame.locator('#jc-note').textContent(),/운송 관리관.*보너스 단계.*£0.*£1/);
 await prev();assert((await game())===before,'before');await act();assert((await game())===after,'after');
 await next();await next();await snap('three-start');
 assert.equal(await frame.locator('#armies .jc-presidency.jc-proof').count(),3);
 assert.match(await frame.locator('[data-info=vacancies].jc-proof').textContent(),/공석 직책 4개/);
 await tab('public');assert.equal(await frame.locator('#company [data-office].jc-proof').count(),4);
 await snap('three-market');await tab('board');
 await next();await snap('three-pick');await act();await snap('three-first');
 assert.match(await frame.locator('#armies .jc-writer-target').textContent(),/서기 2명 \(나 2명\)/);
 assert.match(await frame.locator('.jc-writer-change').textContent(),/공석 직책은 여전히 4개.*한 명을 더 보낼 수 있습니다/);
 await next();await act();await snap('three-final');
 assert.match(await frame.locator('#armies .jc-writer-target').textContent(),/서기 2명 \(나 1명\)/);
 assert.match(await frame.locator('.jc-writer-change').textContent(),/공석 직책은 여전히 4개.*내 서기는 모두 3명/);
 await unit(5);
 assert.match(await frame.locator('.jc-candidate').textContent(),/현재 직책벵골 관구장.*피로 1.*벤연 가문.*대기.*라킨스 가문.*대기/);
 await snap('candidate');
 await next();await act();await next();await wait('#coach .jc-feedback');
 assert.equal(await frame.locator('.jc-agreed').count(),1);
 const consented=await game();await prev();await page.waitForTimeout(800);
 assert.equal(await mode(),'before');await next();assert((await game())===consented,'consent');
 await next();await wait('#coach .jc-feedback');
 assert.equal(await frame.locator('.jc-agreed').count(),2);
 assert.match(await frame.locator('.jc-candidate').textContent(),/벵골 관구장내 가문 .피로 1.공석 .피로 0.무역 이사공석 .피로 0.내 가문 .피로 1/);
 await snap('promotion');
 await click('#coach [data-coach=list]');await click('[data-unit="1"]');
 let walked=0,marks=0,examples=0,reviews=0;
 for(let k=0;k<180;k++){
   if(await article.isVisible()){
     const n=++examples,c=T.walkthrough[n],saved=await game();
     assert.equal(await article.getAttribute('data-example'),String(n));
     assert.equal(await mode(),'situation');
     assert.equal(await article.locator('h3').innerText(),c.title);
     assert.deepEqual(await article.locator('dd').allTextContents(),Array.from(c.rows,r=>r[1]));
     if(n===3)assert.match(await article.textContent(),/무역 이사.*마드라스 관구장.*4개 이상.*새로 보낼.*모두 세 명.*4개 그대로/);
     assert(await article.evaluate(el=>{
       const d=el.closest('dialog'),start=d.querySelector('[data-coach=start]'),r=start.getBoundingClientRect();
       if(d.scrollWidth>d.clientWidth+1||el.scrollWidth>el.clientWidth+1||r.bottom>innerHeight||r.height<44)return false;
       el.scrollTop=el.scrollHeight;
       const tip=el.querySelector('aside'),b=tip.getBoundingClientRect();
       const readable=tip.contains(document.elementFromPoint(b.x+b.width/2,b.bottom-3));
       el.scrollTop=0;return readable;
     }),n+'과 설명 마지막 문장과 실습 시작 버튼');
     if([1,3,5,6,7,9,12,15,17].includes(n))await snap('example-'+n);
     await seeBoard();assert.equal(await game(),saved);
   }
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
   if(info.mode!=='situation'){
     const {n,i}=await read(()=>JSON.parse(localStorage.getItem('johncompany-tutorial-v1')));
     const steps=T.lessons[n-1].steps;
     assert.equal(await frame.locator('#coach .jc-instruction').textContent(),steps[i].text);
     if(info.mode==='before'&&i>0){
       assert.equal(await frame.locator('#coach .jc-previous').textContent(),'직전 안내 '+steps[i-1].text);
     }
     if(n===8&&i===1&&info.mode==='before'){
       assert.match(await frame.locator('#jc-decision').textContent(),/£2 이하.*£5.*£3.*임대 여부/);
       await snap('lease-optional');
     }
     if(n===9&&i===1&&info.mode==='before'){
       assert.deepEqual(await frame.locator('#map .jc-ports .jc-proof b').allTextContents(),['B2','Y0']);
       assert.equal(await frame.locator('#map line.jc-trade-route').count(),1);
       assert.match(await frame.locator('.jc-mark').textContent(),/주사위 −1개.*B2 £4.*Y0 £3.*회사 £7/);
       await snap('trade-route');
     }
     if(n===10&&i===0&&info.mode==='before'){
       const saved=await game();
       assert.match(await frame.locator('#armies [data-sea="0"]').textContent(),/관구장 AI 3.*사령관 나/);
       for(const [selector,expected,name] of [
         ['[data-sea="0"]',/관구장 AI 3.*시크 연맹.*비용 £3.*전력 2.*라지푸트/,'alliance'],
         ['[data-region="maratha"]',/델리 제국 방어력 3.*펀자브 0층.*델리 1층.*마라타 2층/,'empire'],
         ['[data-region="bombay"]',/자주권 지역 방어력 1.*트로피 1개.*권력 점수 1점/,'tower']
       ]){
         await click('#mainboard '+selector);await wait('#jc-guide-dialog[open]');
         assert.match(await frame.locator('#jc-guide-dialog').textContent(),expected);
         await snap(name);
         // The shelf moves the close control above the game frame for ordinary detail dialogs.
         await page.locator('#table-popup-close').click();
         await frame.locator('#jc-guide-dialog').waitFor({state:'hidden'});
         assert.equal(await game(),saved);assert.equal(await mode(),'before');
       }
     }
     if(n===10&&i===5&&info.mode==='after'){
       assert.match(await frame.locator('.jc-feedback .jc-recap').first().textContent(),/주사위 눈 1.*살아남았습니다/);
       assert.match(await frame.locator('.jc-changes').textContent(),/트로피 0개 → 1개.*주사위 눈 1.*살아남았습니다/);
       await snap('officer-safe');
     }
     if(n===14&&i===2&&info.mode==='before'){
       const dial=frame.locator('#jc-policy-board');
       assert.equal(await dial.locator('.here').textContent(),'12');
       assert.deepEqual(await dial.locator('.stop').allTextContents(),['3','9']);
       assert.match(await dial.textContent(),/시계 방향.*3번.*제조.*반시계 방향.*9번.*제조.*효과는 같고.*출발점/);
       assert.match(await dial.textContent(),/독립 상회.*£15.*£13/);
       await snap('policy');
     }
     if(n===6&&info.mode==='before'&&i===3){
       const rows=await frame.locator('#jc-decision tbody tr').evaluateAll(els=>els.map(el=>Array.from(el.cells,c=>c.textContent)));
       assert.deepEqual(rows,[['회사 자금','£10','£5'],['무역 이사','£3','£8'],['운송 관리관','£3','£3'],['내 가문 금고','£7','£7']]);
       await snap('director-funds');
     }
     if(n===12){
       const row=await frame.locator('#jc-decision tbody tr:nth-child(2)').allTextContents();
       assert.deepEqual(row,['1회£12£2']);
       if(i===1&&info.mode==='before')await snap('dividends');
     }
     if(n===8&&i===0&&info.mode==='before'){
       assert.match(await frame.locator('#jc-decision').textContent(),/조선소 보유자 내 가문.*Diligence.*운송 관리관 금고 → 은행 £3/);
       const rows=await frame.locator('#jc-decision tbody tr').evaluateAll(els=>els.map(el=>Array.from(el.cells,c=>c.textContent)));
       assert.deepEqual(rows,[['운송 관리관 금고','£5','£2'],['내 가문 금고','£9','£9'],['서쪽 선박','1척','2척']]);
       await snap('fit-ship');
     }
     if(n===7){
       const label=await frame.locator('#map [data-order=B1]').textContent();
       if(i<=1){
         assert(info.proof?.ok,'보드에서 봄베이 B1 확인');
         assert.equal(label,i===1&&info.mode==='after'?'B1£3':'B1×');
       }
       if(info.mode==='after'){
         const result=await frame.locator('.jc-feedback').textContent();
         if(i===0){
           assert.match(result,/주사위 2개.*나온 눈 1 3.*가장 작은 눈은 1.*성공.*£8 → £6/);
           assert.doesNotMatch(result,/2\s*[−-]\s*0|1\s*\/\s*3/);
           await snap('envoy-dice');
         }
         if(i===1)assert.match(result,/나중에.*봄베이 무역 거점 B1 폐쇄 → 개방/);
         if(i===2)assert.match(result,/아직 옮긴 서기나 선박은 없습니다.*최대 두 번/);
       }
       if(i===3&&info.mode==='before'){
         const options=await frame.locator('#choices').textContent();
         assert.match(options,/내 서기 → 마드라스/);
         assert.match(options,/AI 2의 서기/);
         assert.doesNotMatch(options,/나 서기/);
         await snap('my-writer');
       }
     }
     if(n===4&&info.mode==='after'){
       const feedback=await frame.locator('.jc-changes').textContent();
       assert.match(feedback,/기회 마커를 ‘주식 주문’ 칸에 놓아 이번에 고른 행동을 표시했습니다/);
       assert.match(feedback,/내 회사 주식 1주 → 2주/);
       assert.match(feedback,/회사 부채 1칸 → 0칸/);
       assert.equal(await frame.locator('#personal .jc-proof').count(),2);
       assert.equal(await frame.locator('#choices').isVisible(),false);
       await snap('share-issued');
     }
     if(['done','after'].includes(info.mode)&&steps[i].note){
       assert.equal(await frame.locator('#jc-note').textContent(),steps[i].note);
       assert(await read(()=>{
         const el=document.getElementById('jc-note'),r=el.getBoundingClientRect();
         return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
       }),n+'과 '+i+' 설명 가려짐');
       if(n===1&&i===2&&info.mode==='done')await snap('board-next');
     }
   }
   if(info.mode==='situation'){
     const n=parseInt(info.info),s=T.setup(n),box=frame.locator('.jc-situation');
     if(n<=6)await wait('#jc-decision[data-lesson="'+n+'"]:visible');
     if(n===1){
       const saved=await game();
       await click('[data-coach=showMap]');await wait('#map-viewport:visible');
       await click('#jc-board-back');await wait('#jc-decision:visible');
       assert((await game())===saved,'지도 보기 전후 동일한 상태');
     }
     const offices=[...D.offices.filter(o=>E.owner(s,o.id)===0).map(o=>o.name),
       ...D.presidencies.filter(d=>E.commander(s,d.id)?.owner===0).map(d=>d.name+' 사령관'),...(s.pm===0?['총리']:[])].join(', ')||'없음';
     assert.deepEqual(await box.locator('.jc-fact').evaluateAll(els=>els.map(el=>[el.firstElementChild.textContent,el.lastElementChild.textContent])),
       [['라운드',s.turn+'라운드'],['진행 단계',D.phaseNames[s.phase]],['내 직책',offices],['회사 자금','£'+s.balance],['회사 부채',String(s.debt)],['회사 평판',String(s.standing)]]);
     assert.equal(await box.locator('p').textContent(),T.lessons[n-1].focus);
     assert(await box.evaluate(el=>[el,el.parentElement,...el.querySelectorAll('.jc-fact')].every(x=>x.scrollWidth<=x.clientWidth+1&&x.scrollHeight<=x.clientHeight+1)),n+'과 상황 표시');
     if([1,2,5,17].includes(n))await snap('situation'+n);
   }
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
     if(state.i===0){
       const prior=await game();
       await click('#coach [data-coach=explain]');await wait('.jc-intro[data-example="'+state.n+'"]');
       assert.equal(await frame.locator('#jc-guide-dialog [data-coach=start]').count(),0);
       await seeBoard();
       assert.deepEqual(await read(()=>JSON.parse(localStorage.getItem('johncompany-tutorial-v1'))),state);
       assert.equal(await game(),prior);reviews++;
     }
     if(state.n===5&&state.i===2)assert.equal(await frame.locator('.jc-candidate tbody tr').count(),2);
     else assert.deepEqual(await frame.locator('.jc-changes span').allTextContents(),expected[state.n+'-'+state.i]);
     if(state.n===12&&state.i===0){
       const detail=frame.locator('.jc-feedback details');
       assert(await detail.isVisible());
       await click('.jc-feedback summary');
       assert(await detail.locator('.jc-changes').isVisible());
     }
     if(state.n<=2){
       const st=T.lessons[state.n-1].steps[state.i],sel=st.afterFocus;
       assert(info.proof?.ok,'missing visible evidence for '+state.n+'.'+state.i);
       assert.equal(await read(()=>document.body.dataset.view),st.view||st.afterView);
       const proof=await frame.locator(sel+'.jc-proof').innerText();
       const coachText=await frame.locator('#coach section').innerText();
       if(state.n===1){
         assert.match(proof,[/가문 금고 £9/,/무역 이사[\s\S]*£3/,/회사 자금 £5/][state.i]);
         if(state.i===0){
           const sizes=await frame.locator('#personal .stats .jc-fact').evaluateAll(nodes=>nodes.map(e=>
             [e.querySelector('.jc-key'),e.querySelector('strong')].map(x=>getComputedStyle(x).fontSize).join('/')));
           assert.equal(sizes.length,4);
           assert.equal(new Set(sizes).size,1,'가문 금고와 나머지 항목 글자 크기');
         }
         if(state.i===2){assert.match(coachText,/‘내 판’의 가문 금고 £9/);assert.match(coachText,/‘보드’의 회사 자금 £5/);
           await tab('personal');await wait('#personal .money.jc-proof:visible');
           await tab('board');await wait('#company-strip.jc-proof:visible');
         }
       }else{
         assert.match(proof,/기회 마커로 표시한 행동\s+조선소 구매/);assert.match(proof,/미편성/);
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
   if(info.info.startsWith('7과')&&await frame.locator('#map [data-order=B1].jc-order-pick').count()){
     await snap('open-bombay');
     await click('#map [data-order=B1]');
   }else await click('.jc-mark');
   if(await frame.locator('#jc-practice-deal').isVisible())await click('#jc-practice-deal button[type=submit]');
   if(await frame.locator('[data-coach=read]').isVisible())await click('[data-coach=read]');
 }
 assert.equal(examples,17);assert.equal(reviews,17);
 console.log({marks,walked,examples,reviews});
 const saved=await read(()=>JSON.parse(localStorage.getItem('johncompany-tutorial-v1')));
 assert.equal(saved.done.length,17);assert.equal(await read(()=>localStorage.getItem('johncompany-save-v1')),normal);
 assert.deepEqual(errors,[]);
 await click('#coach [data-coach=list]');await click('[data-unit="7"]');
 await click('#jc-guide-dialog [data-coach=start]');await click('.jc-mark');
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
 // A phone with an active pre-introduction tutorial must see the new guide once,
 // without rewinding practice, advancing AI behind the dialog or rewriting its normal game.
 const reopen=async seed=>{
   if(seed)await framebody.evaluate((_,data)=>localStorage.setItem('johncompany-tutorial-v1',JSON.stringify(data)),seed);
   await page.reload({waitUntil:'load',timeout:45000});
   if(await page.locator('.enter-game[data-game=johncompany]').isVisible())await page.locator('.enter-game[data-game=johncompany]').click();
   await wait('#coach .jc-instruction');
 };
 const legacy={n:8,i:0,mode:'before',done:[1,2,3,4,5,6,7],active:true};
 await reopen(legacy);
 await wait('#jc-guide-dialog[open] .jc-updated');
 const upgraded=await key();
 assert.deepEqual(upgraded,{...legacy,introRevision:3});
 assert.match(await frame.locator('.jc-updated').textContent(),/8과.*운송 관리관/);
 assert.match(await frame.locator('#coach .jc-instruction').textContent(),/내 조선소.*회사를 대표해/);
 const here=await game();
 const goBack='#jc-guide-dialog header [data-coach=close]';
 assert.equal(await frame.locator(goBack).innerText(),'8과 이어하기');
 assert(await frame.locator(goBack).evaluate(el=>{
   const r=el.getBoundingClientRect(),s=getComputedStyle(el);
   return s.color==='rgb(22, 60, 64)'&&s.backgroundColor==='rgb(246, 233, 195)'&&
     el.scrollWidth<=el.clientWidth+1&&window.parent.document.elementFromPoint(r.right-3,r.top+4)===window.frameElement;
 }),'이어하기 버튼 색상 및 메뉴 겹침');
 await snap('resume-intro');
 await click('.jc-read-nav [data-page="1"]');await click(goBack);
 assert.equal(await intro.isVisible(),false);assert((await game())===here);
 assert.deepEqual(await key(),upgraded);
 await reopen();
 assert.equal(await intro.isVisible(),false);assert.deepEqual(await key(),upgraded);
 await click('#coach [data-coach=list]');await click('[data-coach=checkVersion]');
 await frame.locator('.jc-update-check [role=status]').filter({hasText:'최신 버전입니다.'}).waitFor();
 if(!process.env.AUDIT_URL){
   const query=/\/\?v=\d+$/;
   await page.route(query,route=>route.fulfill({contentType:'text/html',body:'<script src="assets/example/johncompany.js?v=abc123"></script>'}));
   await click('[data-coach=checkVersion]');await wait('.jc-update-check a');
   assert.equal(new URL(await frame.locator('.jc-update-check a').evaluate(e=>e.href)).origin,new URL(page.url()).origin);
   await page.unroute(query);
   await page.route(query,route=>route.abort());
   await click('[data-coach=checkVersion]');
   await frame.locator('.jc-update-check [role=status]').filter({hasText:'확인할 수 없습니다'}).waitFor();
   assert.equal(await frame.locator('.jc-update-check a').count(),0);
   await page.unroute(query);
 }
 await click('[data-coach=intro]');await click(goBack);
 assert.deepEqual(await key(),upgraded);
 // Existing readers get the new explanation for their current step only once.
 const oldThree={n:3,i:1,mode:'before',introRevision:1,done:[1,2],active:true};
 await reopen(oldThree);
 await wait('.jc-intro[data-example="3"]');
 assert.deepEqual(await key(),{...oldThree,introRevision:3});
 await seeBoard();assert.equal(await mode(),'before');
 await reopen();assert.equal(await article.isVisible(),false);
 assert.match(await frame.locator('#coach .jc-instruction').textContent(),/마드라스 서기 선발/);
 const savedTen={n:10,i:2,mode:'before',introRevision:2,done:[1,2,3],active:true};
 await reopen(savedTen);await wait('.jc-intro[data-example="10"]');
 assert.deepEqual(await key(),{...savedTen,introRevision:3});
 await seeBoard();await reopen();assert.equal(await article.isVisible(),false);
 assert.match(await frame.locator('#coach .jc-instruction').textContent(),/자주권/);
 await reopen({n:5,i:1,mode:'before',done:[1,2,3,4],active:true});
 await wait('.jc-updated');await page.waitForTimeout(850);
 assert.equal((await key()).mode,'before');
 await click(goBack);await wait('#coach .jc-feedback');assert.equal((await key()).mode,'after');
 assert.equal(await read(()=>localStorage.getItem('johncompany-save-v1')),normal);
 assert.deepEqual(errors,[]);
 console.log('PASS previous mobile tutorial, version check and normal save');
}finally{await b.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
