const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const repo=path.resolve(__dirname,'..'),box={window:{SOLO_GAMES:{}}};
const file=fs.readFileSync(path.join(repo,'index.html'),'utf8').match(/src="([^"?]*\/johncompany\.js)/)[1];
vm.runInNewContext(fs.readFileSync(path.join(repo,file),'utf8'),box);
const scripts=[...box.window.SOLO_GAMES.johncompany.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const g={};g.window=g;
for(const c of scripts.slice(0,3))vm.runInNewContext(c,g);
const E=g.JohnCompany,D=E.D,AI=g.JohnCompanyAI;
// Instrument only the test copy. Card effects and scoring run with the shipped data.
const test=require('node:test');
vm.runInNewContext(scripts[1].replace('const API={','root.refs={proposeLaw,resolveVote,voteSources,finalScore,beginLondon,specialRetirement,takeCard,discountSets,familyActions,familyCost,retirementActions,blackmailChoices,applyBlackmail,lawEffect,finishTrade};const API={'),g);
const h=g.refs;
vm.runInNewContext(fs.readFileSync(path.join(repo,'assets/2026-12-16-johncompany-tutorial-r1/tutorial.js'),'utf8'),g);
const T=g.JohnCompanyTutorial;
function fresh(){
  const s=E.newGame({players:4,humans:4,scenario:'1710',seed:'proof'});
  s.laws=[];
  for(const c of s.cards)Object.assign(c,{owner:null,used:false,faceup:false});
  s.q=[{op:'family',actor:0,left:1,taken:[]}];
  E.advance(s);
  return s;
}
function pick(s,type,fields={}){
  const list=E.legalActions(s),a=list.find(x=>x.type===type&&Object.keys(fields).every(k=>x[k]===fields[k]));
  assert(a,[type,s.prompt.op,JSON.stringify(list.slice(0,4))].join(' '));
  return E.act(s,a);
}
function parliament(s){
  s.phase='parliament';
  h.proposeLaw(s,'calico',['calico']);
  E.advance(s);
  return pick(s,'choosePolicy');
}
test('Printed values on cards 1–55',()=>{
  const cards=Object.values(D.cards).sort((a,b)=>a.number-b.number),laws=Object.values(D.laws).sort((a,b)=>a.number-b.number);
  assert.deepEqual([...cards,...laws].map(c=>c.number),Array.from({length:55},(_,i)=>i+1));
  assert.deepEqual(cards.map(c=>c.power),[2,0,1,2,2,1,0,1,2,1,0,0,0,0,0,2,0,0,0,0,0,0,0,0,0,0,3,0,0,0]);
  assert.deepEqual(cards.slice(10,20).map(c=>c.vp),[2,2,2,3,2,0,2,2,3,3]);
  assert.deepEqual(cards.slice(10,20).map(c=>c.discount),[2,1,2,1,1,0,1,2,2,2]);
  assert.deepEqual(laws.map(c=>c.votes),[1,-3,-4,0,-3,-4,0,-3,-3,-1,-2,-3,1,-3,-3,-5,5,0,1,-3,1,0,1,1,1]);
  assert.equal(laws.map(c=>c.icon??'-').join(' '),'manufacturing shipping tax power tax bonus power bonus tax shipping share share shipping tax manufacturing social share power power social power - tax social tax');
});
test('Becky and castle add power only, including the social enterprise contribution',()=>{
  const s=fresh(),vp=E.points(s,0),p=E.power(s,0),w=E.windows(s,0);
  h.takeCard(s,0,'becky');
  assert.equal(E.power(s,0),p+2);
  h.takeCard(s,0,'castle');
  assert.equal(E.power(s,0),p+5+D.powerValues[s.power.indexOf('social')]);
  assert.equal(E.windows(s,0),w+2);
  assert.equal(E.points(s,0),vp);
});
test('Letters allow multiple unused discounts but do not reuse a spouse',()=>{
  const s=fresh();
  h.takeCard(s,1,'rochester');h.takeCard(s,2,'highgate');
  assert.equal(h.discountSets(s,0,false).length,1);
  assert.equal(h.discountSets(s,0,true).length,4);
  s.players[0].discountUsed.push('highgate');
  assert.equal(h.discountSets(s,0,true).length,2);
});
test('Sedley also relinquishes the chair share',()=>{
  const s=fresh(),p=s.chair,chair=E.office(s,'chair').member;
  h.takeCard(s,p,'sedley');
  assert.equal(E.office(s,'chair').member,null);
  assert.equal(E.member(s,chair).loc,'share');
  E.advance(s);
  assert(E.legalActions(s).some(a=>a.type==='restrictedDiscard'&&a.id===chair));
});
test('Esther includes face-down intrigue and disallows further acquisitions',()=>{
  let s=fresh();h.takeCard(s,0,'fraud');h.takeCard(s,0,'esther');E.advance(s);
  s=pick(s,'restrictedDiscard',{id:'fraud'});
  assert.notEqual(s.cards.find(c=>c.id==='fraud').owner,0);
  assert.equal(h.takeCard(s,0,'ear'),false);
});
test('Newly taken scandal offers one immediate decision and can be skipped',()=>{
  let s=fresh();s.display=['scandalIndia',null,null];
  s.q.unshift({op:'prestige',actor:0});E.advance(s);
  s=pick(s,'prestige',{slot:0,discard:false});
  assert.equal(s.prompt.op,'blackmailWindow');
  s=pick(s,'done');
  assert.equal(s.prompt.op,'family');
});
test('A cash claim keeps the current decision open',()=>{
  let s=fresh();
  const before=s.players[0].cash,task=s.q[0].id;
  s.promises.find(c=>c.kind==='cash'&&c.guarantor===1).owner=0;
  s=pick(s,'redeemPromise',{amount:1});
  assert.equal(s.players[0].cash,before+1);
  assert.equal(s.q[0].id,task);
});
test('Nepotism consent applies to this hire without skipping it',()=>{
  let s=T.setup(5);
  const task=s.q[0].id;
  s.promises.find(c=>c.kind==='nepotism'&&c.guarantor===1).owner=0;
  s=pick(s,'redeemPromise');
  assert.equal(s.q[0].id,task);
  assert(s.q[0].promiseConsents.includes(1));
  assert.equal(s.prompt.op,'hire');
});
test('Governor bonus contract is offered to the holder when the office finishes',()=>{
  let s=T.setup(11);
  // The lesson ends at the bonus. Keep a subsequent decision for the extra contract action.
  s.q.push({op:'family',actor:0,left:1,taken:[]});
  const c=s.promises.find(c=>c.kind==='bonus'&&c.guarantor===0);
  c.owner=1;
  const start=s.players[1].cash;
  s=pick(s,'administer');s=pick(s,'governorTax',{to:'balance'});s=pick(s,'done');
  assert.equal(s.prompt.op,'bonusClaim');assert.equal(s.current,1);
  const amount=s.q[0].amount;
  s=pick(s,'redeemPromise');
  assert.equal(s.prompt.op,'family');assert(amount>0);assert.equal(s.players[1].cash,start+amount);
  assert.equal(s.promises.find(x=>x.id===c.id).owner,0);
});
test('Enterprise votes are claimed before voting and return the promise',()=>{
  let s=fresh();const c=s.promises.find(c=>c.kind==='votes'&&c.guarantor===1);
  c.owner=0;
  s=parliament(s);assert.equal(s.prompt.op,'voteClaim');
  s=pick(s,'redeemPromise');
  assert.equal(s.prompt.op,'voteRound');assert.equal(s.voteControl[1],0);
  assert.equal(s.promises.find(x=>x.id===c.id).owner,1);
  assert.equal(h.voteSources(s,1).length,0);
  assert(h.voteSources(s,0).some(x=>x.id==='yard0'));
});
test('Coalition consent, credited votes, opposition leader and no subsequent support',()=>{
  let s=parliament(fresh());
  const yes=a=>a.type==='castVote'&&a.support,against=a=>a.type==='castVote'&&!a.support;
  assert(!E.legalActions(s).some(against));
  s=pick(s,'votePass');s=pick(s,'coalitionRequest',{beneficiary:2});
  s=pick(s,'coalitionReply',{yes:true});
  s=pick(s,'castVote',{support:false,cashVotes:1,beneficiary:2});
  assert.equal(s.vote.support,0);assert.equal(s.vote.opposed[2],1);assert.equal(s.opposition,2);
  assert.equal(s.current,2);assert(!E.legalActions(s).some(yes));
  assert(s.vote.committed.includes(1));
});
test('Special vote includes both the crisis modifier and writer privileges',()=>{
  const s=fresh();s.debt=8;s.laws.push('writerPrivileges');
  h.proposeLaw(s,'deregulation',[],true);E.advance(s);
  assert.equal(s.vote.support,11);assert(E.legalActions(s).some(a=>a.type==='castVote'&&!a.support));
  s.vote.support=0;h.resolveVote(s);assert.equal(s.debt,4);assert(s.deregulated);
});
test('Special retirement is offered both in the social season and at scoring, subject to supply',()=>{
  const s=fresh();s.deregulated=true;
  s.firms=[{id:'test',dividend:6}];
  const supply=s.members.filter(m=>m.owner===0&&m.loc==='supply');
  E.moveMember(s,supply.shift(),'firm',{firm:'test'});
  s.q=[];h.beginLondon(s);
  const special=t=>t.actor===0&&t.op==='retire'&&t.special&&t.limit===6;
  assert.equal(s.q.filter(special).length,1);
  E.beginFinal(s);
  assert.equal(s.q.filter(special).length,1);
  for(const m of supply)E.moveMember(s,m,'share');
  assert.equal(h.specialRetirement(s,0,true),null);
});
test('Six bankruptcy outcomes modify the appropriate score lines',()=>{
  assert.equal(D.failures.length,6);
  for(let i=0;i<6;i++){
    const s=fresh();s.failed=true;s.failureCard=i;s.finalAwards=[0,0,0,0];
    s.players[0].lawsPassed=2;s.players[0].trophies=4;
    s.regionLosses.push({owner:0,turn:s.turn});
    s.assets.find(x=>x.type==='shipyard').owner=0;
    s.assets.find(x=>x.type==='workshop').owner=0;
    h.finalScore(s);
    const r=s.result.rows.find(x=>!x.player);
    assert.equal(r.companyShares,E.shares(s,0).length*s.shareVP*(i===0?1:-1));
    assert.equal(r.workshops,i===2?0:E.assets(s,0,'workshop').length);
    const officers=s.members.filter(m=>!m.owner&&['officer','commander'].includes(m.loc)).length;
    assert.equal(r.penalty,[0,-E.assets(s,0,'shipyard').length,0,-4,-Math.floor((officers+4)/2),-2][i]);
  }
});
test('Prestige choice promise transfers one selection to the holder',()=>{
  let s=fresh();
  const c=s.promises.find(c=>c.kind==='prestige'&&c.guarantor===0);c.owner=1;
  s.display=['castle',null,null];s.q.unshift({op:'prestige',actor:0});E.advance(s);
  assert.equal(s.prompt.op,'prestigeClaim');s=pick(s,'claimPrestige');
  assert.equal(s.current,1);s=pick(s,'prestige',{slot:0,discard:false});
  assert(E.hasCard(s,1,'castle'));assert.equal(s.promises.find(x=>x.id===c.id).owner,0);
  assert.equal(s.prompt.op,'family');
});
test('Family actions, extra actions, opportunity and retirement restrictions',()=>{
  for(const [id,kind] of Object.entries({rochester:'writer',collins:'officer',thorpe:'workshop',violet:'shipyard',sedley:'share'})){
    const s=fresh(),check=extra=>h.familyActions(s,{actor:0,action:kind,taken:[],extra}).some(a=>a.kind===kind);
    assert(check(false),id);h.takeCard(s,0,id);
    assert(!check(false),id);assert.equal(check(true),['writer','officer'].includes(kind),id);
  }
  const s=fresh();
  h.takeCard(s,0,'glencora');assert.equal(s.players[0].opportunity,'removed');
  h.takeCard(s,0,'highgate');s.players[0].cash=30;
  E.moveMember(s,s.members.find(m=>m.owner===0&&m.loc==='supply'),'pensioner');
  const actions=h.retirementActions(s,{actor:0}).filter(a=>a.type==='retire');
  assert.deepEqual([...new Set(actions.map(a=>D.prizes[a.prize].vp))],[8,12]);
});
test('Newcome removes enterprise votes and the corresponding promise',()=>{
  const s=fresh();s.vote={policy:2};
  h.takeCard(s,1,'newspaper');
  assert(h.voteSources(s,1).length);
  h.takeCard(s,1,'newcome');assert.equal(h.voteSources(s,1).length,0);
  assert(s.promises.find(c=>c.kind==='votes'&&c.guarantor===1).removed);
});
test('Shipbuilders and foundry payments, broker and subsidy prices',()=>{
  let s=T.setup(8);
  h.takeCard(s,1,'shipbuilders');const old=s.players[1].cash;
  s.laws.push('shipSubsidy');
  assert(E.legalActions(s).some(a=>a.type==='fitShip'&&a.cost===2));
  s=pick(s,'leaseShip');assert.equal(s.players[1].cash,old+1);
  s=fresh();h.takeCard(s,0,'foundry');const initial=s.players[0].cash;
  E.takeAsset(s,1,'workshop');assert.equal(s.players[0].cash,initial+1);
  const before=s.regiments.length;h.lawEffect(s,'armySpending',true);
  assert.equal(s.regiments.length,before+6);assert.equal(s.players[0].cash,initial+7);
  h.takeCard(s,0,'broker');
  const quotes=E.legalActions(s).filter(a=>a.kind==='share');
  assert(quotes.length&&quotes.every(a=>a.cost===1));
  s.laws.push('industrySubsidy');
  assert.equal(h.familyCost(s,0,'workshop',{}),3);
  assert.equal(h.familyCost(s,0,'workshop',{extra:true}),5);
  s.players[0].opportunity='workshop';assert.equal(h.familyCost(s,0,'workshop',{}),5);
});
test('Publication votes follow policy type. Franchise lowers all boroughs and doubles cash price',()=>{
  let s=fresh();const boroughs=['borough0','borough1','borough2'];
  for(const id of ['newspaper','magazine',...boroughs])h.takeCard(s,0,id);
  s.vote={};const votes=id=>h.voteSources(s,0).find(v=>v.id===id)?.votes||0;
  for(const pol of D.policies){
    s.vote.policy=pol.id;
    const trade=['manufacturing','shipping'].includes(pol.target);
    assert.equal(votes('newspaper'),trade?4:0);assert.equal(votes('magazine'),trade?0:4);
  }
  for(const id of boroughs)assert.equal(votes(id),3);
  s.laws.push('franchise');for(const id of boroughs)assert.equal(votes(id),1);
  s=parliament(s);const cash=s.players[0].cash;
  s=pick(s,'castVote',{support:true,cashVotes:1});assert.equal(s.players[0].cash,cash-2);
});
test('Tax collectors require prime minister consent and can override the repeal',()=>{
  let s=fresh();s.laws.push('windowRepeal');h.takeCard(s,1,'taxcollectors');
  s=parliament(s);assert.equal(s.prompt.op,'taxCollectorOffer');assert.equal(s.current,1);
  s=pick(s,'extraWindowTax');assert.equal(s.prompt.op,'taxCollectorConsent');assert.equal(s.current,s.pm);
  s=pick(s,'extraWindowConsent',{yes:true});
  assert.equal(s.prompt.op,'voteRound');assert(s.vote.extraWindow);
});
test('Scandals target disjoint offices. No pensioner is created',()=>{
  for(const id of ['scandalLondon','scandalIndia']){
    const s=fresh();h.takeCard(s,0,id);const t={timing:'afterRevenue',actor:0};
    const actions=h.blackmailChoices(s,t);assert(actions.length);
    for(const a of actions)assert.equal(/^(pres|gov-|general)/.test(a.office),id==='scandalIndia');
    const a=actions[0],member=E.office(s,a.office).member;
    h.applyBlackmail(s,{...a,actor:0,context:t});
    assert.equal(E.office(s,a.office).member,null);assert.equal(E.member(s,member).loc,'supply');
  }
});
test('Ear exchanges the selected markers. Mughal pays the best open order',()=>{
  const s=fresh();
  for(const [id,timing] of [['ear','familyBefore'],['mughal','eventsBefore']]){
    h.takeCard(s,0,id);const context={timing,actor:0},old=s.players[0].cash;
    const a=h.blackmailChoices(s,context).find(x=>x.card===id&&(!x.from||x.from==='bombay'));
    const i=s.power.indexOf(a.a),j=s.power.indexOf(a.b);
    h.applyBlackmail(s,{...a,context,actor:0});
    if(id==='ear'){assert.equal(s.power[i],a.b);assert.equal(s.power[j],a.a)}
    else{
      assert.equal(s.elephant.from,a.from);assert.equal(s.elephant.to,a.to);
      const open=D.orders.filter(o=>o.region===a.from&&!s.orders.find(q=>q.id===o.id).closed);
      assert.equal(s.players[0].cash,old+Math.max(0,...open.map(o=>o.value)));
    }
  }
});
test('Preference places the selected candidate without a further consent round',()=>{
  const s=T.setup(5),parent=s.q[0],context={actor:0,parent:parent.id,timing:'hire',office:'director'};
  h.takeCard(s,0,'preference');
  const a=h.blackmailChoices(s,context).find(a=>a.card==='preference');
  h.applyBlackmail(s,{...a,actor:0,context});
  assert.equal(E.office(s,'director').member,a.piece);assert.equal(s.q[0].op,'family');
});
test('Trade and deployment rerolls use half the dice and zero is a failure',()=>{
  for(const card of ['mercantile','diplomatic'])for(const pool of [1,2,5]){
    const s=fresh(),outcome={id:'result',pool};s.q.unshift(outcome);
    h.applyBlackmail(s,{card,actor:0,context:{pool,parentOutcome:outcome.id}});
    assert.equal(outcome.roll.rolls.length,Math.floor(pool/2));
    if(pool===1)assert.equal(outcome.roll.result,'failure');
  }
});
test('Trade regulations, writer privileges and graft redirect the correct amounts',()=>{
  const s=fresh(),writer=s.members.find(m=>m.owner===1&&m.loc==='writer')||s.members.find(m=>m.owner===1);
  const trade={actor:0,pres:0,company:true,filled:['B0','B1'],writers:[writer.id],generated:8};
  const old=s.players[1].cash,balance=s.balance;
  s.laws=['writerPrivileges','tradeRegulations'];h.finishTrade(s,trade);
  assert.equal(s.players[1].cash,old+2);assert.equal(s.balance,balance+2);
  s.laws.push('writerGraft');h.lawEffect(s,'writerGraft',true);
  assert(!s.laws.includes('writerPrivileges'));h.finishTrade(s,trade);
  assert.equal(s.players[1].cash,old+2);assert.equal(s.balance,balance+5);
  s.laws.push('writerPrivileges');h.lawEffect(s,'writerPrivileges',true);
  assert(!s.laws.includes('writerGraft'));
});
test('Expenses, company debt, promotion and law payments',()=>{
  const s=fresh();s.debt=3;const old=E.companyExpenses(s);
  s.laws.push('sepoy','governmentAid');assert.equal(E.companyExpenses(s),old+3-s.regiments.length);
  h.lawEffect(s,'governmentAid',true);h.lawEffect(s,'governmentAid',true);h.lawEffect(s,'governmentAid',true);
  assert.equal(s.shareVP,3);h.lawEffect(s,'debtRestructure',true);assert.equal(s.debt,0);
  const director=E.office(s,'director').member;h.lawEffect(s,'governorGeneral',true);
  assert.equal(E.office(s,'general').member,director);assert(!E.office(s,'director').active);
  h.lawEffect(s,'envoyChina',true);assert(E.office(s,'china').active);
  h.takeCard(s,0,'foundry');const before=s.players[0].cash;
  h.lawEffect(s,'calico',true);assert.equal(s.players[0].cash,before+2*E.enterpriseCount(s,0,'manufacturing'));
});
