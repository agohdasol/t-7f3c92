'use strict';
const assert=require('node:assert/strict');
for(const f of ['components','data','engine','ai'])require('../assets/2026-12-16-marcopolo2-r1/'+f+'.js');
const G=global.MarcoPolo2,D=global.MP2Data,A=global.MarcoPolo2AI;
assert.equal(D.contracts.length,50);assert.equal(D.contracts[26].cost.pepper,3);
assert.deepEqual([D.tiles.flat().length,D.goals.length,D.cardText.length-1,D.chars.length],[18,14,25,7]);
const find=(s,pred)=>{const l=G.legal(s),i=l.findIndex(pred);assert(i>=0,'선택 없음 '+pred);return G.act(s,i,l)};
function ready(count,character=0){
 let s=G.setup({count,seed:2410,first:1});s.characters=[character,...[0,1,2,3,4,5,6].filter(i=>i!==character).slice(0,count)];
 s=find(s,a=>a.v===character);
 while(s.queue.length)s=G.act(s,0);
 return {...s,current:0};
}
{
 const s=ready(2),p=s.players[0];
 assert.equal(s.black.length,4);assert.equal(s.slots.khan.length,2);assert.equal(s.slots.book3[0].dice[0],5);
 p.dice=[4,4,1];p.goods.jade=1;p.goods.coins=8;p.goods.camel=3;delete s.outposts[5];
 assert(!G.legal(s).some(a=>a.slot==='book2'));
 const r=find(s,a=>a.slot==='trip1'&&a.title==='시안');
 assert.equal(r.queue[0].kind,'pay');
 const v=find(r,a=>a.payment.jade===1&&a.payment.camel===1);
 assert.equal(v.players[0].goods.coins,3);assert.equal(v.players[0].goods.camel,2);
 assert.deepEqual(v.players[0].posts,[5]);assert.deepEqual(p.posts,[]);
 assert(G.routes(p,1).some(r=>r.paths[0].join()==='0,17,4'));
}
{
 const s=ready(4,6),p=s.players[0];p.dice=[6,5,4];p.goods.coins=2;p.goods.jade=0;p.goods.camel=0;
 assert(G.legal(s).some(a=>a.slot==='trip1'&&a.title==='시안'));
 assert(!G.legal(s).some(a=>a.level>1));
 s.slots.khan=[{id:2,dice:[6]}];assert(G.legal(s).filter(a=>a.slot==='khan').every(a=>a.dice[0]===6));
 s.slots.book0=[{id:0,dice:[1]}];p.dice.push(-1);
 assert(G.legal(s).filter(a=>a.slot==='book0').every(a=>a.dice[0]===-1));
 assert.equal(find(s,a=>a.slot==='book0'&&a.gift.coins===3).players[0].goods.coins,4);
}
{
 const s=ready(3,3),p=s.players[0];p.dice=[3,4];p.goods.coins=10;
 assert(G.legal(s).some(a=>a.paths&&a.paths.every(r=>r.length===2)));
 p.posts=[1,2,3,5,6,8,9,10,11,13,12];p.shields=5;
 assert.equal(G.score(s,p).breakdown['방패'],43);
}
{
 const s=ready(3,1),p=s.players[0];p.dice=[6];p.goods={coins:15,camel:6,silk:3,gold:3,pepper:3,jade:2};
 p.posts=[8,12];p.completed=[1,2];
 for(let id=1;id<=25;id++){
   s.cards[6].id=id;
   const acts=G.legal(s);assert(acts.some(a=>a.slot==='card6'),'도시 카드 '+id);
   const v=find(s,a=>a.slot==='card6');assert(G.validate(v).ok);
 }
 for(let id=1;id<=49;id++){
   p.active=[id];p.goods={coins:20,camel:10,silk:6,gold:6,pepper:6,jade:D.contracts[id].cost.jade||0};
   const v=find(s,a=>a.slot==='complete');assert(v.players[0].completed.includes(id));assert(v.players[0].goods.jade>=1);
 }
}
let games=0,actions=0,seed=51571;
const characters=new Set(),kinds=new Set();
for(const count of [2,3,4])for(const variant of [true,false])for(const ai of [true,false])for(let j=0;j<20;j++){
 let s=G.setup({count,first:j%count,variant,seed:++seed});let t=0;
 while(!s.result){
   const choices=G.legal(s);
   assert(choices.length&&++t<1500,JSON.stringify([s.queue,s.round,s.current,s.turn]));
   seed=(Math.imul(seed,1103515245)+12345)>>>0;
   const idx=ai?A.recommend(s,choices):seed%choices.length;
   assert(choices[idx],JSON.stringify(choices.slice(0,2)));
   kinds.add(choices[idx].slot||choices[idx].kind);
   if(t===20)assert.deepEqual(G.legal(JSON.parse(JSON.stringify(s))),choices);
   s=G.act(s,idx,choices);actions++;
   assert(G.validate(s).ok);
   const ids=[...s.deck,...Object.values(s.market).flat(),...s.players.flatMap(p=>[...p.completed,...p.active]),...s.queue.flatMap(q=>q.ids||[])].filter(i=>i<=42);
   assert.equal(new Set(ids).size,42);assert.equal(ids.length,42);
 }
 s.players.forEach(p=>characters.add(p.character));
 assert.equal(s.round,5);assert.equal(s.result.scores.length,count);assert(s.result.winners.length>0);games++;
}
assert.equal(characters.size,7);
console.log({games,actions,characters:characters.size,kinds:[...kinds]});
