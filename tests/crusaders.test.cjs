const assert=require('node:assert/strict'),E=require('../assets/crusaders/engine'),ai=require('../assets/crusaders/ai'),G=require('../assets/crusaders/guide');
function pick(s,fn){const a=E.choices(s).find(fn);assert.ok(a,s.phase+' '+fn);return E.act(s,a)}
function setup(exp=true,count=2){
 let s=E.create({seed:44,count,exp,noOrder:true,mode:'first',first:0});
 while(s.phase!=='main')s=E.act(s,0);
 return s
}
function start(s,i,x){
 s.players[0].tokens[i]=x;
 s=pick(s,a=>a.type==='pick'&&a.i===i);
 return pick(s,a=>a.parts.length===1&&a.parts[0][0]===E.wedge(s.players[0],i)[0])
}
for(const count of [2,3,4])for(const exp of [false,true]){
 const s=setup(exp,count);
 assert.equal(s.board.length,count===2?36:43);
 assert.equal(s.supply,20+60*count);
 assert.equal(s.board.filter(r=>r.enemy).length,count===2?24:25);
 assert.equal(s.board.flatMap(r=>r.bonus).length,35);
 assert.deepEqual([0,1,2,3].map(b=>E.discounts(s.board[9],b).cut),[1,1,1,1]);
 if(count>2){
  assert.deepEqual(s.board[16].near,[15]);assert.deepEqual(s.board[29].near,[23,24,28,30,34,35]);
  assert.deepEqual(s.board.filter(r=>r.bonus.length===2).map(r=>r.id),[38,39,40,41,42])
 }
 assert.equal(s.board.filter(r=>r.tile).length,exp?s.board.length:0);
 for(const r of s.board){assert.ok(r.near.length);for(const i of r.near)assert.ok(s.board[i].near.includes(r.id))}
 assert.equal(E.routes(s,s.players[0],0,80).size,s.board.length-1);
 assert.equal(new Set(s.players.flatMap(p=>p.knights)).size,count);
 assert.throws(()=>E.act(s,{type:'muster',gain:20}))
}
assert.deepEqual([3,4,5,6,7].map(c=>E.influenceDeck().filter(t=>t.cost===c).length),[12,12,12,5,2]);
for(let order=0;order<14;order++){
 let s=E.create({exp:true,mode:'custom',first:0,count:2,seed:42});
 s=E.act(s,order);
 while(s.phase!=='main')s=E.act(s,0);
 const p=s.players[0];assert.equal(p.order,order);
 assert.equal(p.tokens.reduce((a,b)=>a+b),[13,13,6,14,11,12,12,11,10,12,11,12,12,12][order]);
 assert.equal(p.up.filter(Boolean).length,[0,6].includes(order)?1:order===7?3:0);
 assert.equal(p.knights.length,order===5?2:1);
 if(order===10)assert.equal(E.power(p,0),2);
 for(let i=0;i<6;i++){
  const ds=E.distributions(p,i);
  for(const d of ds)assert.equal(d.tokens.reduce((a,b)=>a+b),p.tokens.reduce((a,b)=>a+b));
  if([1,4,6,9].includes(order))assert.ok(ds.length>1)
 }
}
{
 let s=setup(false),p=E.cur(s);p.up[0]=true;p.tokens[0]=4;
 const a=E.plans(s,0).find(t=>t.parts[0][0]===0&&t.parts[0][1]===1);
 assert.deepEqual(a.parts,[[0,1],[3,3]]);
 p.knights=[5];s=pick(s,t=>t.type==='pick'&&t.i===0);s=E.act(s,a);s=E.act(s,0);s=pick(s,t=>t.id===8);
 s=pick(s,t=>t.b===0);assert.deepEqual(E.cur(s).knights,[8,8]);assert.equal(E.cur(s).vp,1);
 assert.deepEqual(E.choices(s)[0].tokens,[0,3,3,3,3,2])
}
{
 let s=setup(),p=E.cur(s);p.knights=[5];s.board[5].coat=0;s.board[5].enemy=null;
 assert.equal(E.routes(s,p,5,0).get(8),0);
 s.board[5].enemy={f:2,reward:3};
 assert.equal(E.routes(s,p,5,1).get(8),1);
 s=start(s,1,6);assert.deepEqual(E.choices(s).map(a=>a.gain),[3,1]);
 const b=E.act(s,1);assert.equal(E.cur(b).built[3][0],1);assert.equal(E.cur(b).vp,1);
 assert.equal(E.cur(E.act(s,0)).built[3][0],0)
}
{
 let s=setup();E.cur(s).knights=[5];E.cur(s).order=13;
 s=start(s,4,5);s=pick(s,a=>a.b===4);s=E.act(s,0);
 assert.equal(s.phase,'extra');s=pick(s,t=>t.type==='skip');assert.equal(s.turn,2)
}
for(let b=4;b<8;b++){
 let s=setup();E.cur(s).knights=[5];s.board[5].houses=[{b:b-4,l:0,player:1}];
 s=start(s,4,3);s=pick(s,t=>t.b===b);
 assert.equal(E.cur(s).vp,1);assert.equal(s.board[5].houses.length,2);
 if(b===4)assert.equal(E.cur(s).troops,1);
 if(b===5)assert.equal(E.act(s,0).players[0].tokens[4],1);
 if(b===6){s=pick(s,t=>t.b===2);assert.equal(E.cur(s).built[2][0],2);assert.equal(E.bonus(E.cur(s),4),1)}
 if(b===7){s=E.act(s,0);assert.equal(s.phase,'sow');assert.equal(E.score(s).rows[0].total,2)}
}
{
 let s=setup();const p=E.cur(s);p.knights=[5];p.tiles=[{a:2,l:1,cost:3}];s.board[5].tile={a:'sow',l:1,cost:3};
 s=start(s,2,2);s=E.act(s,0);assert.ok(E.cur(s).tiles[0].used);assert.equal(s.board[5].coat,0);
 s=E.act(s,0);assert.equal(s.phase,'extra');s=E.act(s,0);assert.equal(s.turn,2)
}
{
 const s=setup(true,4);s.players.forEach((p,i)=>{p.enemies=[i<2?2:1,i===0?2:1,0]});
 assert.deepEqual(E.score(s).rows.map(r=>r.total),[8,4,1,1]);
 E.cur(s).built[5][3]=1;assert.equal(E.score(s).rows[0].total,20);
 const t=setup(false);assert.deepEqual(E.score(t).winners,[0,1]);t.exp=true;t.first=1;assert.deepEqual(E.score(t).winners,[1])
}
{
 let s=setup(false);s.supply=1;s=start(s,2,4);s=E.act(E.act(s,0),0);
 assert.equal(s.supply,0);assert.equal(s.result,null);assert.equal(s.players[0].vp,4);
 s=pick(s,t=>t.type==='up');s=pick(s,t=>t.type==='skip');assert.ok(s.result)
}
{
 const pages=G.lessons(),units=pages.filter((t,i)=>t.unit.start===i);
 assert.equal(units.length,12);
 const history=units.find(t=>t.unit.history).unit.history;
 assert.equal(history[0].round,7);assert.equal(history.at(-1).round,28);
 assert.ok(history.every((t,j)=>!j||t.turn===history[j-1].turn+1));
 assert.equal(pages.filter(p=>p.quiz).length,units.length);
 assert.ok(pages.filter(p=>p.blind).length>=3);
 for(const {unit} of units){
  assert.ok(unit.rule&&unit.ref&&unit.goal&&unit.link);
  const q=pages[unit.end].quiz;
  assert.ok(q.q&&q.answers[q.correct]&&q.explain)
 }
 for(const [i,t] of pages.entries()){
  const s=t.state;
  assert.ok(t.body&&t.spot&&s.tutorial&&E.validate(s),t.h);
  if(t.route){
   const a=E.choices(s)[t.idx];let cost=0;
   assert.equal(t.route[0],a.from);assert.equal(t.route.at(-1),a.id);
   for(let j=1;j<t.route.length;j++){
    const r=s.board[t.route[j-1]];assert.ok(r.near.includes(t.route[j]));
    cost+=1+Number(!!r.enemy)-Number(r.coat===s.current)
   }
   assert.equal(cost,a.need)
  }
  if(t.idx>=0){
   assert.ok(t.why&&s.current===0);
   assert.equal(pages[i+1].moves[0],t.idx,t.h);
   if(pages[i+1].moves.length>1){
    const next=E.act(s,t.idx);
    assert.equal(next.current,1,'only the opponent can follow a practice choice');
    assert.ok(['sow','skip'].includes(E.choices(s)[t.idx].type))
   }
  }
  let prior=t.reset?{...E.create({count:2,mode:'first',exp:s.exp,first:0,seed:s.exp?9:3,noOrder:s.noOrder}),tutorial:true}:pages[i-1].state;
  for(const j of t.moves)prior=E.act(prior,j);
  assert.deepEqual(prior,s,'replay '+i);
 }
 const final=pages.find(p=>p.state.result).state;
 assert.deepEqual(final.result,E.score(final));
 assert.deepEqual(final.result.rows.map(r=>r.total),[95,75]);
 assert.equal(final.round,30);
 assert.equal(final.supply,0);
 const expansion=pages.at(-1).state;
 assert.ok(expansion.exp&&expansion.players[0].tiles[0].used);
 assert.equal(expansion.players[0].vp,3);
 assert.equal(expansion.players[0].troops,1);
 assert.deepEqual(expansion.board[5].houses.map(h=>h.b),[0,4]);
 console.log('Replayed '+pages.length+' pages in '+units.length+' chapters, '+pages.filter(t=>t.idx>=0).length+' guided actions.')
}
let games=0,max=0;
for(const count of [2,3,4])for(const exp of [false,true])for(const mode of ['standard','first','learn','random','custom'])for(const seed of [5,37,138]){
 let s=E.create({count,exp,mode,seed}),n=0;
 while(!s.result&&n++<2600){
  const l=E.choices(s);assert.ok(l.length);const a=ai(s,l,['normal','hard','easy'][s.current%3]);
  if(n===62){const r=JSON.parse(JSON.stringify(s));assert.ok(E.validate(r));assert.deepEqual(E.act(r,a),E.act(s,a))}
  s=E.act(s,a)
 }
 assert.ok(s.result,[count,exp,mode,seed,s.supply].join());assert.equal(s.turn%count,0);
 assert.ok(s.players.every(p=>p.knights.length>0&&p.tiles.length<=16));
 assert.equal(s.supply,0);max=Math.max(max,s.turn);games++
}
console.log('Rules, scenarios, 14 orders and '+games+' complete games passed. Longest game '+max+' turns.');
