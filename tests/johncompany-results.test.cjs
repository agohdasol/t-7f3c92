const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const repo=path.resolve(__dirname,'..'),dir=process.env.JO_OUT;
const server=require('node:http').createServer((req,res)=>{
 const file=path.resolve(repo,'.'+new URL(req.url,'http://localhost').pathname.replace(/^\/$/,'/index.html'));
 if(!file.startsWith(repo+path.sep)||!fs.existsSync(file)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html; charset=utf-8');
 fs.createReadStream(file).pipe(res)
});
(async()=>{
 await new Promise(callback=>server.listen(0,'127.0.0.1',callback));
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||(process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':undefined)});
 try{
 const page=await browser.newPage({viewport:{width:412,height:740}}),errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack.slice(0,350))});
 await page.goto(process.env.AUDIT_URL||'http://127.0.0.1:'+server.address().port);
 await page.locator('.enter-game[data-game=johncompany]').click();
 const frame=page.frameLocator('#game-frame'),body=frame.locator('body');
 await frame.locator('#setup-dialog[open]').waitFor();
 await body.evaluate(()=>{
  const app=window.JohnCompanyApp,E=window.JohnCompany,AI=window.JohnCompanyAI;
  const $=x=>document.querySelector(x),all=x=>[...document.querySelectorAll(x)];
  const check=(ok,text)=>{if(!ok)throw Error(text+' @'+app.getState().step+' '+$('#status').textContent)};
  const click=sel=>{check($(sel),'missing '+sel);$(sel).click()};
  const load=async (state,undo=[])=>{
   const data=new DataTransfer(),format='johncompany-save-v1';
   data.items.add(new File([JSON.stringify({format,state,undo,settings:{paused:true,quick:false,confirmAll:false}})],'save.json'));
   const input=$('#import-file');input.files=data.files;$('#status').textContent='';input.dispatchEvent(new Event('change'));
   for(let i=0;i<200&&input.files.length;i++)await new Promise(r=>setTimeout(r,5));
   check(app.getState().seed===state.seed&&app.getState().step===state.step,'import '+[app.getState().seed,state.seed,state.step,input.files.length,document.querySelector('dialog[open]')?.id]);$('#status').textContent='';
   if($('#handoff-dialog[open]'))click('#handoff-ready');
  };
  const shots={};
  const capture=(key,s,force=false)=>{if(force||!shots[key])shots[key]={s,undo:app.getUndo().slice(-1)}};
  const run=async(seed,scenario='1710')=>{
   await load(E.newGame({players:3,humans:1,seed,scenario}));
   let count=0,decisions=0,confirms=0,rolls=0,reports=0,ai=0,big=0,full=false,recorded=false;
   while(!app.getState().result){
    const s=app.getState(),p=s.current,t=s.q[0],a=AI.choose(s).action;
    check(++count<2000,'loop');
    if(p!==0){if(decisions)ai++;app.commit(a,true)}
    else{
     decisions++;
     if($('#jc-election')&&$('#jc-election').children.length>1)capture('election',s);
     const cash=s.players[p].cash;
     let cost=0;
     if(['retire','familyAct'].includes(a.type))cost=a.cost||0;
     if(a.type==='castVote')cost=a.cashVotes*(E.hasLaw(s,'franchise')?2:1);
     if(a.type==='upkeep')cost=E.D.prizes[E.member(s,a.piece).prize].upkeep;
     if(a.type==='taxPay')cost=t.remaining.find(x=>x.kind===a.kind&&x.id===a.id).cost;
     const expected=cost>0&&cost<=cash&&cost*2>=cash;
     if(t.op==='chair'){
      capture('funds',s);
      if(a.type==='borrow')click('#jc-funds [data-action]');
      else{
       let tmp=s;
       for(let k=0;k<100;k++){
        const next=AI.choose(tmp).action;
        if(next.type==='done'||next.type==='borrow')break;
        if(next.type==='allocate')for(let j=0;j<next.amount;j++)click('[data-fund="'+next.office+'"][data-step-by="1"]');
        tmp=E.act(tmp,next);
       }
       check(!$('[data-allocate]').disabled,'fully allocated');
       click('[data-allocate]');
      }
     }else{
      const idx=E.legalActions(s).findIndex(x=>x.key===a.key);
      const sel='[data-action="'+idx+'"]';
      if(!$('#choices '+sel))app.showPanel('choices');
      click(($('#panel').open?'#panel ':'#choices ')+sel);
     }
     const confirmation=!!$('#panel[open] [data-confirm]');
     check(confirmation===expected,'confirmation '+a.type+' '+cost+'/'+cash+' '+confirmation);
     if(confirmation){confirms++;click('[data-confirm]')}
    }
    const after=app.getState();
    check(after.step>s.step,'no progress '+a.type);
    const rows=after.log.filter(r=>r.seq===after.actionSeq),head=rows[0];
    check(head?.kind==='choice'&&head.text&&rows.every(x=>x.actor===p)&&rows.length===after.log.length-after.log.indexOf(head),'sequence');
    check(head.turn===s.turn&&head.phase===s.phase,'wrong round');
    check(after.log.length<=450&&after.log.every((x,i,xs)=>!i||x.turn>=xs[i-1].turn),'round order');
    full||=after.log.length===450;
    for(const [title,prev,next,id=null] of [['회사 자금',s.balance,after.balance],['회사 부채',s.debt,after.debt],['회사 평판',s.standing,after.standing],...s.players.map(x=>['가문 금고',x.cash,after.players[x.id].cash,x.id])]){
     const value=head.changes.find(r=>r.title===title&&r.player===id);
     check(prev===next?!value:value?.from===prev&&value.to===next,'diff '+title)
    }
    for(const x of rows.filter(x=>x.kind==='roll')){
     const low=Math.min(...x.roll.rolls);rolls++;
     check(low===x.roll.low&&x.roll.result===(low<=2?'success':low<=4?'failure':'catastrophe'),'roll');
    }
    if(a.type==='firmStrategy')check(head.text==='상회 전략 선택 · 비공개','strategy leak');
    if(after.result)break;
    if(!p)check(!after.markedOrders?.[0],'stale map events');
    const popup=$('#panel[open] #jc-recap'),report=popup?.dataset.ai==='true';
    check(report===(after.current===0&&ai>0),'AI report missing or duplicate '+ai);
    if(popup){
     if(report){
      reports++;
      const actions=all('.jc-family[data-ai=true] .jc-action').reduce((n,e)=>n+Number(e.dataset.count),0);
      check(actions===ai,'AI count '+actions+'/'+ai);
      const n=all('.jc-major li').length;
      if(!shots.ai||n>shots.ai.n&&popup.textContent.includes('폭풍')&&count>20){capture('ai',after,true);shots.ai.n=n}
      ai=0;
     }else big++;
     if(rows.some(x=>x.roll?.reason==='관구 무역'&&x.roll.result==='failure')&&!report)capture('failure',after);
     check(!popup.textContent.match(/undefined|NaN/),'unrendered');
     if(!recorded&&report&&count>15){
      click('[data-recap-log]');check($('.jc-unread'),'log range');click('#panel [data-close]');recorded=true;
     }else click('[data-ack]');
     app.render();check(!$('#panel[open] #jc-recap'),'already seen');
     const marks=app.getState().markedOrders?.[after.current]||{};
     for(const [key,no] of Object.entries(marks))check($('[data-order="'+key+'"],[data-region="'+key+'"]')?.dataset.recent===String(no||'✓'),'map event '+key);
    }else if(!after.current&&!p&&$('.jc-strip'))capture('strip',after,head.type==='fillOrder'&&head.changes.length>0);
    if(count%15===0)await new Promise(r=>setTimeout(r,0));
   }
   return {seed,count,decisions,confirms,rolls,reports,big,full,screens:Object.keys(shots)};
  };
  window.jcTest={E,app,AI,load,run,check,click,$,all,shots,capture};
 });
 for(const phase of ['first','late']){
  const saved=JSON.parse(fs.readFileSync(path.join(repo,'tools/table-r3-fixtures/johncompany-'+phase+'.json')));
  await body.evaluate(async(_,s)=>{
   const {app,load,check,click,$}=jcTest;
   await load(s);check(!$('#jc-recap'),'old summary');app.showPanel('records');
   check($('#jc-log').querySelectorAll('article').length===s.log.length,'old records');
   click('#panel [data-close]');
  },saved);
 }
 for(const seed of (process.env.SEEDS||'a1,a2,a3,long').split(',')){
  const res=await body.evaluate((_,seed)=>jcTest.run(seed,seed==='long'?'long1710':'1710'),seed,{timeout:180000});
  if(seed==='long')assert(res.full);
  console.log(res);
 }
 const extra=await body.evaluate(async()=>{
  const {E,AI,app,load,click,$,check,all,shots,capture}=jcTest;
  const T=window.JohnCompanyTutorial;
  const read=()=>app.getState(),choose=(s,type)=>E.legalActions(s).find(a=>a.type===type);
  // The real chair task restored from a practice scenario in normal play.
  let chair;
  for(let n=0;n<40;n++){
   chair=E.newGame({players:3,humans:1,seed:'finance'+n,scenario:'1710'});
   while(chair.q[0].op!=='chair')chair=E.act(chair,AI.choose(chair).action);
   if(!chair.current)break;
  }
  check(!chair.current,'human chair');
  chair.debt=0;chair.balance=10;
  await load(chair);
  click('[data-fund=director][data-step-by="1"]');click('[data-fund=shipping][data-step-by="1"]');click('[data-fund=shipping][data-step-by="1"]');
  capture('funds',read(),true);
  check($('[data-allocate]').disabled,'requires all funds');
  click('[data-fund=pres0]:last-child');click('[data-allocate]');
  check(read().treasuries.pres0===chair.treasuries.pres0+7&&app.getUndo().length===1,'atomic allocation '+JSON.stringify([read().balance,read().treasuries,chair.treasuries,app.getUndo().length]));
  if($('#panel[open] #jc-recap'))click('[data-ack]');
  click('#undo');
  check(read().balance===10&&read().treasuries.director===chair.treasuries.director,'undo allocation');
  await load(chair);
  click('[data-fund=shipping][data-step-by="1"]');
  for(let n=0;n<3;n++){
   click('#jc-funds [data-action]');check(read().debt===chair.debt+n+1,'debt increase')
  }
  check($('#jc-funds').textContent.includes('주주 과반 동의 필요'),'consent warning');
  click('#jc-funds [data-action]');
  check(read().q[0].op==='loanVote','fourth advance');
  while(read().q[0].op==='loanVote'){
   const s=read();
   app.commit(E.legalActions(s).find(a=>a.yes),s.players[s.current].isAI);
   if($('#panel[open] #jc-recap'))click('[data-ack]');
  }
  check(read().funding.amounts.shipping===1&&$('#jc-funds'),'keep inputs');
  const trade=T.setup(9);let roll=E.act(trade,choose(trade,'startTrade'));
  roll=E.act(roll,E.legalActions(roll).find(a=>a.type==='declare'&&a.regions.length===2));
  const action=E.legalActions(roll).find(a=>a.type==='tradeRoll'&&a.amount===3);
  for(let rng=1;rng<=10000;rng+=31){
   roll.rng=rng;
   if(E.act(roll,action).lastRoll.result==='failure')break;
  }
  await load(roll);
  app.commit(action);
  const original=read().lastRoll;
  check(original.result==='failure'&&$('.jc-major .jc-low')?.textContent===String(original.low),'trade failure');
  capture('failure',read(),true);
  click('#jc-recap + .jc-decide [data-rewind]');
  app.commit(action);check(JSON.stringify(read().lastRoll)===JSON.stringify(original),'repeat dice');
  click('[data-ack]');
  const vote=T.setup(14);vote.players[0].cash=8;
  check(!app.needsConfirm(vote,{type:'castVote',cashVotes:2}),'normal price');
  vote.laws.push('franchise');
  check(app.needsConfirm(vote,{type:'castVote',cashVotes:2}),'franchise price');
  // A real offer must be confirmed and the next user must unlock the seat first.
  const hot=E.newGame({players:3,humans:2,seed:'hotseat',scenario:'1710'});
  let h=hot;
  while(h.players[h.current].isAI)h=E.act(h,AI.choose(h).action);
  const from=h.current,to=1-from;
  await load(h);app.showPanel('deal');
  $('#deal-to').value=String(to);$('#deal-to').dispatchEvent(new Event('change',{bubbles:true}));
  $('[name=giveCash]').value='1';click('#deal-form [type=submit]');
  check($('[data-confirm]')&&$('#panel-content').textContent.includes('받을 것'),'offer confirmation');
  click('[data-confirm]');
  check($('#handoff-dialog[open]')&&!$('#panel[open]')&&!app.getUndo().length,'handoff');
  click('#handoff-ready');
  check(!$('#jc-recap')&&read().current===to,'first seat');
  click('#choices [data-action]');
  check($('[data-confirm]')&&$('#panel-content').textContent.includes('다음 사람'),'transfer confirmation');
  click('[data-confirm]');check($('#handoff-dialog[open]'),'return seat');click('#handoff-ready');
  check(!$('#panel[open] #jc-recap')&&!app.getUndo().length,'no AI, no report');
  // Use the real strategy selector, including a distinctive private bid label.
  let secretGame=E.newGame({players:3,humans:1,scenario:'1813',seed:'secrecy'});
  for(let i=0;i<1100&&!secretGame.result&&secretGame.q[0].op!=='firmStrategy';i++)
   secretGame=E.act(secretGame,AI.choose(secretGame).action);
  check(secretGame.q[0]?.op==='firmStrategy','strategy phase');
  await load(secretGame);
  const bid=E.legalActions(secretGame)[0];
  app.commit({...bid,title:'감춘입찰',detail:'감춘금액'},!!secretGame.current);
  app.showPanel('records');
  check(!$('#jc-log').textContent.match(/감춘입찰|감춘금액/)&&$('#jc-log').textContent.includes('상회 전략 선택'),'private strategy');
  click('#panel [data-close]');
  const privateState=E.copy(shots.ai.s);
  const human=privateState.current;
  const aiHead=privateState.log.findLast(x=>x.kind==='choice'&&x.ai);
  privateState.players[aiHead.actor===1?2:1].isAI=false;
  privateState.players[human].isAI=false;
  const secret='비공개내용검사문자열';
  const card=privateState.cards.find(c=>E.D.cards[c.id].type==='blackmail');
  card.owner=aiHead.actor;card.faceup=false;
  const d=E.D.cards[card.id],oldName=d.name;d.name=secret;
  privateState.firms.forEach(f=>{f.strategy=secret;f.revealed=false});
  await load(privateState);
  check($('#panel[open] #jc-recap')&&!$('#jc-recap').textContent.includes(secret),'private cards');
  click('[data-recap-log]');check(!$('#jc-log').textContent.includes(secret),'private log');click('#panel [data-close]');d.name=oldName;
  await load(read());check(!$('#panel[open] #jc-recap'),'read saved');
  return {allocation:true,fourthLoan:true,trade:original,hotseat:true,offer:true,seen:true};
 });
 console.log(extra);
 if(dir)fs.mkdirSync(dir,{recursive:true});
 for(const key of ['strip','failure','ai','election','funds','records']){
  const issues=await body.evaluate(async(_,key)=>{
   const {load,app,shots,$,all,check}=jcTest;
   const item=shots[key==='records'?'ai':key];
   check(item,'missing '+key);await load(item.s,item.undo);
   if(key==='records')clickLog();
   function clickLog(){$('[data-recap-log]').click()}
   const sel={strip:'.jc-strip',failure:'.jc-major .jc-low',ai:'#jc-recap[data-ai=true]',election:'#jc-election',funds:'#jc-funds',records:'#jc-log .jc-unread'}[key];
   check($(sel),'render '+key);
   await new Promise(r=>setTimeout(r,160));
   const issues=[],rect=e=>e.getBoundingClientRect();
   const scope=$('#panel[open]')||$('#app');
   for(const e of scope.querySelectorAll('*')){
    if(!e.getClientRects().length||!e.textContent.trim())continue;
    if(parseFloat(getComputedStyle(e).fontSize)<11)issues.push('font '+e.tagName+' '+e.className);
   }
   for(const e of [scope,...all('#choices,#dock,#panel-content,#jc-log,#jc-funds,#jc-recap,.jc-family,.jc-action,.jc-fund-row,.jc-major,.jc-decide,#jc-election')]){
    if(e.scrollWidth>e.clientWidth+2&&e.clientWidth)issues.push('width '+(e.id||e.className)+' '+e.scrollWidth+'/'+e.clientWidth);
   }
   if(rect($('#dock')).bottom>rect($('#mobile-nav')).top+1)issues.push('navigation');
   if(key==='strip'&&!$('.jc-recent').offsetWidth)issues.push('hidden result');
   if(key==='funds'&&rect($('[data-allocate]')).bottom>rect($('#dock')).bottom)issues.push('funds clipped');
   if(key==='election'&&rect($('#choices')).height<40)issues.push('choices clipped');
   return [...new Set(issues)];
  },key);
  if(dir)await page.screenshot({path:path.join(dir,key+'.png')});
  console.log(key,issues);
  if(issues.length)errors.push([key,...issues]);
 }
 assert.deepEqual(errors,[]);
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
