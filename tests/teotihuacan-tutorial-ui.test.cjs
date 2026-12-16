const assert=require('node:assert/strict'),http=require('http');
const fs=require('fs'),path=require('path'),repo=path.resolve(__dirname,'..');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const dir=process.env.TEO_OUT;if(dir)fs.mkdirSync(dir,{recursive:true});
const server=http.createServer((req,res)=>{let file=path.resolve(repo,'.'+new URL(req.url,'http://localhost').pathname.replace(/^\/$/,'/index.html'));if(!file.startsWith(repo+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end()}res.setHeader('content-type',file.endsWith('.js')?'application/javascript':file.endsWith('.css')?'text/css':'text/html; charset=utf-8');res.end(fs.readFileSync(file));});
(async()=>{if(!process.env.AUDIT_URL)await new Promise(r=>server.listen(0,'127.0.0.1',r));
const b=await chromium.launch({headless:true,executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{for(const [width,height] of [[412,740],[360,740],[1440,900]]){

 const page=await b.newPage({viewport:{width,height},deviceScaleFactor:width<1050?2:1}),errors=[];
 page.setDefaultTimeout(8000);
 page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});

 await page.goto(process.env.AUDIT_URL||'http://127.0.0.1:'+server.address().port,{timeout:45000});
 await page.locator('.enter-game[data-game=teotihuacan]').click();
 const frame=page.frameLocator('#game-frame');
 const click=sel=>frame.locator(sel+':visible').first().click();
 const snap=async name=>{if(dir)await page.screenshot({scale:'css',path:path.join(dir,name+'.png')})};
 const el=frame.locator('#study');
 const inspect=fn=>el.evaluate(fn);
 await frame.locator('#setup-dialog[open]').waitFor();
 await click('[data-tutorial-open]');
 await click('[data-tutorial-quick]');
 await el.waitFor();

 const step=k=>click('[data-study="'+k+'"]');
 const current=()=>inspect(()=>{const s=TeotihuacanUI.getState(),q=TeotihuacanTutorial.scene(s);return [q.n,q.stage,q.action?.type||q.tag,q.target,q.step]});
 const snapshot=()=>inspect(()=>TeotihuacanUI.getState());
 await step('legend');await page.locator('#table-popup-close').click();
 await step('next');
 const first=await snapshot();
 await step('detail');
 await frame.locator('#panel[open] .tutorial-explanation').waitFor();
 await page.locator('#table-popup-close').click();
 await step('exit');await click('#study-dialog [data-study=close]');
 assert.deepEqual(await snapshot(),first);
 await click('[data-worker="2"]');
 assert.deepEqual(await snapshot(),first);
 assert.ok(await frame.locator('#study-tip.shake').count());
 await click('.study-current');
 const selected=await snapshot();
 await step('exit');await click('[data-study=leave]');
 await click('[data-tutorial-open]');await click('[data-tutorial-resume]');
 assert.deepEqual(await snapshot(),selected);
 await step('prev');await step('prev');
 await step('list');await click('#study-dialog [data-go="5"]');
 assert.equal((await current())[0],5);
 await step('list');await click('#study-dialog [data-go="1"]');
 let location,previous,decisions=0,after=0,ai=0,turns=0,highlighted=0;
 const misses=[],shots=new Set(),errorsAt=[];
 for(let i=0;i<205;i++){
  const report=await inspect(root=>{
   const s=TeotihuacanUI.getState(),q=TeotihuacanTutorial.scene(s),a=q.action;
   const el=sel=>root.querySelector(sel),rect=e=>e.getBoundingClientRect();
   const visible=e=>{
    if(!e)return false;
    const r=rect(e);
    if(!r.width||!r.height||r.left<-.2||r.top<-.2||r.right>innerWidth+.2||r.bottom>innerHeight+.2)return false;
    return getComputedStyle(e).visibility==='visible'&&(e.closest('[inert]')||e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))?true:false;
   };
   const target=el('.study-current'),next=el('.study-nav button:last-child'),feedback=el('.study-feedback');
   const tip=el('#study-tip'),any=el('.tutorial-target'),problems=[];
   const check=(ok,txt)=>{if(!ok)problems.push(txt)};
   check(visible(next),'next hidden');
   check(rect(el('.study-dock')).height<=innerHeight*.35+.2,'dock height');
   check(!el('.compact-bar'),'overlapping header');
   for(const b of root.querySelectorAll('.compact-card'))check(b.scrollHeight<=b.clientHeight+1&&b.scrollWidth<=b.clientWidth+1,'truncated compact card');
   check(visible(el('[data-study=legend]')),'legend hidden');
   for(const item of root.querySelectorAll('.study-stats>div,.study-actions button,.study-nav button,.study-feedback,.study-title,.study-paper,.study-ring button')){
    check(item.scrollHeight<=item.clientHeight+1&&item.scrollWidth<=item.clientWidth+1,'clipping '+item.className+' '+item.textContent.slice(0,13));
   }
   const labels=[...root.querySelectorAll('.compact-card')].map(b=>b.innerText).join(' ');
   if(q.n===1&&q.action?.type==='move')check(!/색 수|[0-9]색/.test(labels),'early colors');
   for(const [start,pattern] of [[2,/생산|성장|보상 표/],[3,/힘 구간/],[4,/기술|연구/],[5,/타일|문양|신전|회전/],[6,/조각상|뒤집기/],[7,/건물|죽은 자의 거리|배율/],[8,/숭배|발견/],[9,/잠금 해제|승천/],[10,/일식|임금/]]){
    if(q.n<start)check(!pattern.test(labels),'early term '+labels);
   }
   if(tip){
    check(visible(tip),'hidden tip');
    const lines=[...tip.children].filter(c=>c.tagName!=='BUTTON').reduce((n,c)=>n+Math.round(rect(c).height/parseFloat(getComputedStyle(c).lineHeight)),0);
    check(lines<=4,'lines '+lines+' '+q.title);
    check(q.why&&q.rule&&tip.innerText.includes(q.why)&&tip.innerText.includes(q.rule),'missing reason');
    if(target){
     const r=rect(target),p=rect(tip);
     check(r.bottom<=p.top||r.top>=p.bottom||r.right<=p.left||r.left>=p.right,'tip overlaps target');
    }
   }
   if(q.stage==='before'&&q.target!=='read'){
    check(visible(target),'no clickable target');
    check(next.disabled&&next.textContent==='안내대로 해 보세요','next should be disabled');
    check([...root.querySelectorAll('.tutorial-target')].every(visible),'hidden highlight');
    if(a.type==='move')check(visible(el('[data-worker].tutorial-target'))&&visible(el('[data-board].tutorial-target')),'move pair');
    if(a.type==='construction'||a.type==='decoration'){
     const market=a.type==='construction'?s.pyramidMarket:s.decorationMarket;
     const tile=el('[data-tile="'+a.tile+'"]');
     check(visible(tile)&&tile.textContent.includes('타일 '+(market.indexOf(a.tile)+1)),'tile number');
     if(a.type==='construction')check(visible(el('[data-rotate]')),'rotation');
     if(q.target==='cell')check(visible(el('.tutorial-target[data-cell],.tutorial-target[data-side]')),'placement');
    }
   }
   if(q.stage==='ai'){
    check(!target&&next.textContent==='지금 보기','AI control');
    if(a.type==='move')check(visible(el('[data-board].tutorial-target')),'AI board');
   }
   if(q.stage==='after')check(visible(feedback)&&feedback.innerText.includes(q.meaning),'missing feedback');
   const r=rect(next);
   return {stage:q.stage,n:q.n,type:a?.type||q.tag,step:q.step,target:q.target,found:visible(target),pos:[r.x,r.y,r.width,r.height],problems,final:q.g&&q.step===q.g.cues.length-1};
  });
  const {stage,n,type,target,step:sub}=report;
  const key=[n,type,stage,target,sub].join('-');
  if(!location)location=report.pos;
  assert.deepEqual(report.pos,location);
  if(report.problems.length){errorsAt.push([key,report.problems]);if(width===412||width===360)await snap('issue-'+width+'-'+key)}
  if(stage==='intro')turns++;
  if(stage==='done')break;
  const pick={1:'move',2:'perform',5:'construction',8:'perform',10:'construction'}[n];
  if(width===412&&type===pick&&['before','after'].includes(stage)&&(stage==='after'||(n===1?sub===0:report.final))){
   const name='turn-'+n+'-'+stage;
   await snap(name);shots.add(name);
  }
  if(stage==='before'&&target!=='read'){
   if(report.final){decisions++;if(!report.found)misses.push(key)}
   if(report.found)highlighted++;
   await click('.study-current');
  }else{
   if(stage==='after'){
    if(type!=='ai')after++;
    const held=await snapshot();
    if(n===1&&type==='move'){
     await step('exit');await click('[data-study=leave]');await click('[data-tutorial-open]');await click('[data-tutorial-resume]');
     await page.waitForTimeout(320);
    }
    assert.deepEqual(await snapshot(),held);
    assert.ok(previous==='before'||previous==='ai');
   }
   if(stage==='ai')ai++;
   await step('next');
  }
  previous=stage;
 }
 console.log(width,JSON.stringify({turns,decisions,highlighted,after,ai,misses,issues:errorsAt.length}),JSON.stringify(errorsAt.slice(0,12)));
 assert.equal(turns,10);assert.equal(decisions,56);assert.equal(after,56);assert.equal(ai,11);
 assert.equal((await current())[1],'done');
 if(width===412)assert.equal(shots.size,10);
 assert.deepEqual(misses,[]);
 assert.deepEqual(errors,[]);
 await step('prev');assert.equal((await current())[1],'after');
 await step('next');await step('play');
 await el.waitFor({state:'hidden'});
 assert.equal((await snapshot()).tutorial.status,'continued');
 // Re-open every old save at its raw engine decision, independent of the walkthrough.
 const legacy=await inspect(root=>{
  const T=TeotihuacanTutorial,ui=TeotihuacanUI;
  let s=T.setup(),count=0;const missing=[];
  while(T.active(s)){
   delete s.tutorial.ui;
   if(!s.players[s.current].isAI){
    count++;
    ui.loadForTest(JSON.parse(JSON.stringify(s)));
    const target=root.querySelector('.tutorial-target'),r=target?.getBoundingClientRect();
    if(!r?.width||!r.height||r.left<0||r.top<0||r.right>innerWidth||r.bottom>innerHeight||!target.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))missing.push(count);
   }
   s=T.act(s,T.recommend(s));
  }
  return {count,missing};
 });
 console.log('version 1',width,legacy);
 assert.deepEqual(legacy,{count:56,missing:[]});
 if(errorsAt.length)process.exitCode=1;
await page.close();}}finally{await b.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});