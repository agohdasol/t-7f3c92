'use strict';
const E=require('../assets/2026-12-15-queen-alice-r1/engine.js');
const assert=require('node:assert/strict');
const make=(players=2,seed=24)=>E.newGame({players,seed,difficulty:seed%4,first:seed%players});
for(let t=0;t<=3;t++){
 const cards=Array.from({length:t?30:10},(_,i)=>E.card(t?30*(t-1)+i+1:-i));
 for(const a of cards){
  assert.equal(a.tier,t);
  assert(E.names[a.kind]&&E.side[a.color]&&a.invite);
  for(const x of [a.discard,a.play])assert(!/undefined|NaN/.test(E.desc(x)));
 }
 for(const k of 'PNBRKQ')assert.equal(cards.filter(a=>a.kind===k).length,'KQ'.includes(k)?(t?3:1):t?6:2)
}
assert.equal(E.card(31).play,'g1 X');
assert.equal(E.card(55).discard,'l1 t1');
assert.equal(E.card(88).bonus,'invited');
assert.equal(E.card(90).bonus,8);
assert.equal(E.card(65).color,2);
assert.equal(E.card(84).discard,'b2');
for(let n=1;n<=4;n++){
 const s=make(n);
 assert.equal(s.crowns,Math.max(2,n)+4);
 assert.equal(new Set(s.wishes.map(i=>i>>2)).size,4);
 assert(s.wall.every(rows=>rows.flat().filter(v=>v===null).length===Math.max(2,n)*5));
 for(let c=0;c<2;c++)assert.equal(s.board.filter(v=>v&&+v[0]===c).length,9);
 assert.equal(s.stocks.flat().length,81);
 assert.equal(s.market.flat().length,9);
 assert.equal(s.marks.length,n<=2?40:42)
}
{
 const b=Array(40).fill(null);b[21]='0P';b[16]='1P';b[15]='1N';
 assert.deepEqual(E.destinations(b,21),[15]);b[15]=null;assert.deepEqual(E.destinations(b,21),[21]);
 b[21]='0R';assert(E.destinations(b,21).includes(16)&&!E.destinations(b,21).includes(11))
}
{
 let s=make();let p=s.players[0];
 s.q=[{type:'action',suit:1,c:0,wild:true},{type:'rest'}];s.phase='turn';p.res=[1,0,0];
 assert(E.legal(s).every(o=>o.skip));p.flowers[0]=1;assert(E.legal(s).some(o=>!o.skip));
 p.flowers[0]=0;p.res=[2,0,0];s=E.act(s,0);assert.deepEqual(s.players[0].res,[0,1,0]);
}
{
 let s=make();const p=s.players[0];p.res=[1,1,2];p.black=1;p.time=3;
 s.phase='turn';s.q=[{type:'action',suit:1,c:0},{type:'rest'}];
 const a=E.legal(s).findIndex(o=>o.dest===1);
 const pending=E.act(s,a);assert.equal(pending.q[0].type,'pay');
 const plans=pending.q[0].o.plans;
 assert(plans.every(z=>!z.black)); // The only black cube is in use.
 assert(plans.some(z=>z.res[0]===1&&!z.time));
 const time=plans.findIndex(z=>z.time===3&&!z.res[0]);assert(time>=0);
 const after=E.act(pending,time);assert.equal(after.players[0].time,0);
 assert.equal(after.players[0].res[0],1);
 p.res[2]--;assert(E.legal(s)[a].plans.some(z=>z.black===1));
}
{
 let s=make();const p=s.players[0];p.crowns=[1,2];p.cat=[6,10];p.heart=[3,2];p.bricks=[[1],[2]];s.wishes=[0,1,12,13];
 assert.equal(E.score(s,p).crown,24);assert.equal(E.score(s,p).wish,19);
 s.alice=[3,1];assert.equal(E.score(s,p).crown,8);assert.equal(E.score(s,p).wish,29);
 p.invited=[31,0,35,61,63];assert.equal(E.invitation(p,31),10);assert.equal(E.invitation(p,61),10);
}
{
 let s=make();s.phase='turn';s.crowns=1;s.q=[{type:'order',c:0,items:['C','t1']},{type:'rest'}];
 s=E.act(s,0);assert.equal(s.crowns,0);assert.equal(s.result,null);assert.equal(s.players[0].vp,16);
 s.q=[{type:'action',suit:0,c:0},{type:'rest'}];s=E.act(s,E.legal(s).length-1);
 assert(s.result);assert.equal(s.players[0].turns,s.players[1].turns)
}
let games=0,steps=0,longest=0,rand=98263;
const seen=new Set();
for(let n=1;n<=4;n++)for(let seed=1;seed<=100;seed++){
 let s=make(n,seed);
 for(let i=0;!s.result&&i<2600;i++){
   const check=E.validate(s);assert(check.ok,JSON.stringify({n,seed,i,q:s.q,errors:check.errors}));
   const opts=E.legal(s);seen.add(s.q[0].type);
   rand=(Math.imul(rand,1664525)+1013904223)>>>0;
   const choice=seed<=50?E.suggest(s,opts):rand%opts.length;
   if(i===5)assert.deepEqual(E.legal(JSON.parse(JSON.stringify(s))),opts);
   s=E.act(s,choice);steps++
 }
 assert(s.result&&s.result.winners.length,{n,seed});assert.equal(s.crowns,0);assert(E.validate(s).ok);
 assert(s.players.every(p=>p.turns===s.round));
 for(const r of s.result.rows)assert(Number.isInteger(r.total)&&r.total>=0);
 longest=Math.max(longest,s.turn);games++
}
console.log({games,steps,longest,phases:[...seen]});
