// Execute the released scripts, without test hooks into private engine functions.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ctx=vm.createContext({window:{}});
vm.runInContext(fs.readFileSync('assets/2026-12-14-native-r52/andromedasedge.js','utf8'),ctx);
for(const [,script] of ctx.window.SOLO_GAMES.andromedasedge.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)){
  if(!script.includes('root.AE')&&!script.includes('root.AndromedasEdge'))continue;
  vm.runInContext(script,ctx);
  if(ctx.window.AndromedasEdgeAI)break;
}
const {AndromedasEdge:E,AndromedasEdgeAI:AI}=ctx.window,{D}=E;
const step=(s,op,pred=()=>true)=>{
  const opts=E.legal(s),a=opts.find(a=>a.type===op&&pred(a));
  assert(a,op+' / '+s.prompt?.op+' / '+JSON.stringify(opts.slice(0,3)));
  return E.act(s,a);
};
function game(prefix,n=2,seed='abilities'){
  let s=E.setup({players:n,firstPlayer:0,seed,length:50});
  const id=Object.keys(D.factions).find(k=>k.startsWith(prefix));
  assert(id);s.players[0].offered=[id];
  s=step(s,'faction',a=>a.id===id);
  while(s.phase==='setup')s=E.act(s,E.legal(s).find(a=>a.id!==id));
  return s;
}
function choice(s,op,args={},pick=a=>!a.skip,player=0){
  s.current=player;s.prompt={op,player,...args};
  return step(s,'resolve',pick);
}
// Empty the front of the queue through an optional action, just as the
// game does after a player choice. No private functions are exported.
function queued(s,...tasks){
 s.queue=tasks.map(q=>({player:0,...q}));
 return choice(s,'repair',{optional:true},a=>a.skip);
}
const go=(s,fn=a=>!a.skip)=>step(s,'resolve',fn),player=s=>s.players[0];
function repair(s,id,count=1){
 const p=player(s),m=p.modules.find(m=>m.uid===id)||p.ships.find(h=>h.id===id);
 m.damage=count;return choice(s,'repair',{},a=>a.mod===id||a.ship===id);
}
function add(p,id){
 const m={uid:id,id,damage:0,jammed:false};p.modules.push(m);return m;
}
const checks=[];
function test(name,fn){
 try{fn();checks.push(name);console.log('ok',name)}
 catch(e){console.error('FAIL',name,e.stack.slice(0,400));process.exitCode=1}
}
test('용접 대상과 효과, 두 번째 수리와 다음 턴',()=>{
 let s=game('welden');
 s=repair(s,'shipwright');assert.equal(s.prompt.op,'weld');
 assert.equal(E.legal(s).length,2);
 assert(E.legal(s).some(a=>a.mod==='shipwright'&&a.title.includes('조선공 활성화')));
 s=go(s,a=>a.skip);assert.equal(player(s).counters.weldStatus,'skipped');
 s=repair(s,'treasury');assert.notEqual(s.prompt?.op,'weld');
 s=queued(s,{op:'nextTurn'},{op:'nextTurn'});
 if(s.prompt?.op==='clockExtra')s=go(s,a=>a.skip);
 assert.equal(s.active,0);
 const before=player(s).resources.credit;
 s=go(repair(s,'treasury'));assert.equal(player(s).resources.credit,before+1);
 assert.equal(player(s).counters.weldStatus,'used');
});
test('연속 수리 중 첫 수리 직후 용접',()=>{
 let s=game('welden');for(const m of player(s).modules.slice(1,3))m.damage=1;
 s=choice(s,'repair',{count:2},a=>a.mod==='treasury');
 assert.equal(s.prompt.op,'weld');s=go(s);assert.equal(s.prompt.op,'repair');
 s=go(s,a=>a.mod==='shipwright');assert.notEqual(s.prompt?.op,'weld');
});
test('이벤트와 상대 턴 제외',()=>{
 for(const event of [true,false]){
  let s=game('welden');s.resolvingEvent=event;s.active=event?0:1;
  s=repair(s,'treasury');assert.notEqual(s.prompt?.op,'weld');assert(!player(s).counters.weld);
 }
});
test('주요 반응로와 함선은 제외하고 첫 일반 모듈에 적용',()=>{
 for(const id of ['reactor','transport-0']){
  let s=repair(game('welden'),id);
  assert(!player(s).counters.weld);assert.notEqual(s.prompt?.op,'weld');
  assert.equal(repair(s,'treasury').prompt.op,'weld');
 }
});
test('용접 불가 사유와 기회 소모',()=>{
 for(const [id,n,reason] of [['shipwright',2,'손상'],['MD95_MayoralConference',1,'종료 점수'],['MD30_SyndicateInterface',1,'위성']]){
  let s=game('welden');if(n===1)add(player(s),id);
  s=repair(s,id,n);assert.notEqual(s.prompt?.op,'weld');
  assert.equal(player(s).counters.weldStatus,'blocked');
  assert(s.log.some(e=>e.title.includes('용접')&&e.detail.includes(reason)));
  assert.notEqual(repair(s,'treasury').prompt?.op,'weld');
 }
});
test('격자망',()=>{
 let s=game('welden'),p=player(s);
 for(const row of ['science','industry','civilization'])add(p,s.moduleDecks[row].shift());
 const count=p.modules.length,stock=p=>Object.values(p.resources).reduce((a,b)=>a+b,0),before=stock(p);
 s=choice(s,'gainModule',{category:'commerce'});assert.equal(s.prompt.op,'pay');s=go(s);
 assert.equal(s.prompt.op,'gridironDraw');assert.equal(stock(player(s)),before-2);
 s=go(s,a=>a.row==='science');assert.equal(player(s).modules.length,count+2);
});
test('파멸의 시계',()=>{
 let s=game('plutonian');assert.equal(player(s).clock,1);assert.equal(s.prompt.op,'clockExtra');
 s=go(s);assert.equal(player(s).clock,2);
});
test('파괴 공작',()=>{
 let s=go(game('plutonian'),a=>a.skip);player(s).resources.credit=1;
 s=step(step(s,'return'),'finishReturn');assert.equal(s.prompt.op,'pay');
 s=go(s);assert.equal(player(s).resources.credit,0);
 s=go(s,a=>a.mod==='shipwright');assert.equal(s.players[1].modules[1].damage,1);
});
test('물자 수송',()=>{
 let s=game('tolzeed');player(s).resources.credit=1;const before=player(s).tracks.commerce;
 s=step(s,'launch',a=>E.region(s,a.tile).kind==='base');assert.equal(s.prompt.op,'tradeTrack');
 s=go(s,a=>a.payment?.credit===1);assert.equal(player(s).tracks.commerce,before+1);assert.equal(player(s).resources.credit,0);
});
test('승선',()=>{
 for(const barge of [false,true]){
  let s=choice(game('arkanoan'),'buildShip',{free:true},a=>a.ship==='transport-3');
  assert.equal(s.prompt.op,'embark');s=go(s,a=>a.barge===barge);
  assert.equal(player(s).ships.find(h=>h.id==='transport-3').status,barge?'barge':'ready');
 }
});
test('우주 항해 문화',()=>{
 let s=choice(game('arkanoan'),'upgrade');assert.equal(s.prompt.category,'civilization');
 assert.equal(s.prompt.op,'gainModule');s=go(s);assert.equal(E.moduleDef(player(s).modules.at(-1).id).row,'civilization');
});
test('유목민',()=>{
 let s=game('allied');const a=E.legal(s).find(x=>x.type==='nomads'),n=E.region(s,a.tile).leaders[0];
 s=E.act(s,a);assert.equal(E.region(s,a.tile).leaders[0],n+1);assert(!E.legal(s).some(a=>a.type==='nomads'));
});
test('합성',()=>{
 const s=game('mecharon'),a=E.legal(s).find(a=>a.type==='synthesize'),q=player(E.act(s,a));
 assert.equal(q.resources[a.to],player(s).resources[a.to]+1);assert.equal(q.resources[a.from],player(s).resources[a.from]-1);
});
test('무자비',()=>{
 let s=game('zodian');const p=player(s);p.hand[0].id='T1_AbandonPost';
 s=step(s,'noQuarter',a=>a.uid===p.hand[0].uid);assert.equal(player(s).hand.length,p.hand.length+1);
 assert(!E.legal(s).some(a=>a.type==='noQuarter'));
});
for(const [id,name]of [['funginar','분해'],['pulsewar','절박함']])test(name,()=>{
 let s=game(id);s.active=s.players.length-1;const p=player(s);p.hand=[];p.resources.nanocarbon=0;s.players[1].ships[0].status='scrap';
 s=queued(s,{op:'nextTurn'});assert.equal(id==='funginar'?player(s).resources.nanocarbon:player(s).hand.length,1);
});
test('예언',()=>{
 let s=game('elders');const p=player(s),tile=s.board.find(t=>t.kind==='planet'),ship=p.ships[0];
 p.leaders=6;Object.assign(ship,{at:tile.id,status:'region'});assert.equal(p.prophecy.length,3);
 s=queued(s,{op:'addDevelopment',tile:tile.id,ship:ship.id});assert.equal(s.prompt.op,'prophecy');
 s=go(s);assert.equal(player(s).prophecy.length,2);assert.equal(player(s).modules.at(-1).id,p.prophecy[0]);
});
test('수리광',()=>{
 const s=game('jelluloid'),m=Object.values(D.modules).find(m=>m.damage>0);
 s.market[m.row][0]=m.id;
 const next=choice(s,'gainModule',{category:m.row},a=>a.index===0);
 assert.equal(player(next).hand.length,player(s).hand.length+1);
});

function battle(id,rolls=[[6],[2]]){
 const s=game(id),tile=s.board.find(t=>t.kind==='planet');
 s.activeTile=tile.id;s.raiders=[];
 for(const p of s.players){p.hand=[];Object.assign(p.ships[0],{status:'region',at:tile.id})}
 s.battle={region:tile.id,spent:{},diceBonus:{},aimBonus:{},rolls:{0:rolls[0],1:rolls[1]},winner:null};
 return s;
}
function settle(s){
 s=queued(s,{op:'battleOutcome'});
 while(s.prompt?.op==='tacticalOps')s=go(s,a=>a.reward==='draw');
 return s;
}
test('수렴',()=>{
 let rejectedOne=false;
 for(let seed=1;seed<=24;seed++){
   const s=battle('mecharon');s.rng=seed;player(s).resources.energy=3;
   const spent=choice(s,'battlePrep',{},a=>a.energy===1);
   const rolls=queued(spent,{op:'battleRoll'}).battle.rolls[0];
   const control=queued(s,{op:'battleRoll'}).battle.rolls[0];
   assert(rolls.length===control.length+1&&rolls.every(x=>x>=2));
   if(control.includes(1))rejectedOne=true;
 }
 assert(rejectedOne);
});
test('불굴 · 패배와 최종 동률 모두 적용',()=>{
 for(const rolls of [[[1],[2]],[[4],[4]]]){
   const s=battle('pulsewar',rolls),next=settle(s);
   assert.equal(player(next).tracks.supremacy,player(s).tracks.supremacy+1);
   if(rolls[0][0]===4)assert(next.log.some(e=>e.title==='전투 동률'));
 }
});
test('죽음의 깃발',()=>{
 let s=settle(battle('space-pirates'));assert.equal(s.prompt?.op,'pay');
 const n=player(s).tracks.commerce;assert.equal(player(go(s)).tracks.commerce,n+1);
});
test('전투 격노',()=>{
 let s=battle('zodian');player(s).resources.energy=1;
 s=queued(s,{op:'battlePrep'});assert.equal(player(s).resources.energy,3);
 s=go(s,a=>a.energy===1);assert.equal(player(s).resources.energy,2);
 s=settle(s);assert.equal(player(s).resources.energy,1);
});
console.log('Faction checks passed:',checks.length);
function simulate(i){
 let s=game('welden',4,'weld-ai-'+i),used=0,steps=0;
 for(const p of s.players)p.human=false;
 while(!s.result && steps++<3000){
   const a=AI.pick(s,'normal')?.action;
   assert(a,'no AI choice at '+s.turn);
   const turn=s.turn,invoking=s.prompt?.op==='weld'&&!a.skip;
   s=E.act(s,a);
   if(invoking){
     const entry=s.log.find(l=>l.turn===turn&&l.title==='용접 · 사용'&&l.who===0);
     assert(entry,'missing weld log');
     if(!used) console.log(s.seed,entry);
     used++;
   }
 }
 assert(s.result,'unfinished '+i);
 console.log(s.seed,s.turn,steps,used);return used;
}
if(!process.argv.includes('--unit')){
 let total=0;
 for(let i=1;i<=10;i++)total+=simulate(i);
 assert(total>0,'no Weld activation in 10 games');
 console.log('AI games passed: 10, Weld activations:',total);
}
