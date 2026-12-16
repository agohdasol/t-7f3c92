'use strict';
const assert=require('node:assert/strict');
const E=require('../assets/2026-12-16-birth-of-the-post-r1/engine.js');
const A=require('../assets/2026-12-16-birth-of-the-post-r1/ai.js');
const {names,roads,legal,newGame,act,who,preview,plans,score,D}=E;
const id=n=>names.indexOf(n),ids=text=>text.split(' ').map(id);
const choose=(s,type,where=()=>true)=>{
  const i=legal(s).findIndex(a=>a.type===type&&where(a));
  assert.ok(i!==-1,type+' at '+s.phase);return act(s,i)
};
const check=s=>assert.deepEqual(E.validate(s),{ok:true});
assert.equal(names.length,22);
assert.equal(new Set(E.cityNames).size,22);
for(const [i,n] of names.entries()){
  assert.match(E.cityNames[i],/^[가-힣]+$/);
  assert.match(E.regionName(i),/^[가-힣]+$/);
  assert.equal(E.localizeRecord(n),E.cityNames[i])
}
for(const k of Object.keys(D.bonus))assert.match(E.bonusNames[k],/^[가-힣 ·+\d]+$/);
assert.equal(E.localizeRecord('12R · AI 3 · 우체국 München · Zürich / Schweiz/Tyrol +3'),
 '12라운드 · 컴퓨터 3 · 우체국 뮌헨 · 취리히 / 스위스 · 티롤 +3');
assert.equal(E.localizeRecord('AI 2 · 7번 마차 획득'),'컴퓨터 2 · 7번 마차 획득');
assert.equal(new Set(E.edges.map(pair=>pair.slice().sort().join())).size,45);
assert.equal(Object.keys(D.regions).length,9);
assert.equal(Object.values(D.bonus).flat().length,30);
for(const [r,arr] of Object.entries(D.regions))for(const n of arr)assert.equal(E.region(id(n)),r);
for(const [n,d] of Object.entries({Stuttgart:7,Lodz:1,Basel:2,München:6,Ingolstadt:6}))assert.equal(roads[id(n)].length,d);
assert.equal(roads.flat().length,90);
assert.ok(!roads[id('Innsbruck')].includes(id('Regensburg')));
const sample=ids('Sigmaringen Stuttgart Nürnberg Regensburg Ingolstadt Augsburg');
assert.ok(sample.slice(1).every((v,i)=>roads[sample[i]].includes(v)));
assert.deepEqual(E.sides(ids('Stuttgart Nürnberg'),id('Würzburg')),['left','right']);
assert.deepEqual(E.sides(sample,id('Stuttgart')),[]);
assert.deepEqual(E.sides(sample,id('Würzburg')),[]);
function seedState(route,hand,phase='play'){
  const s=newGame({count:2,seed:279});
  s.helper=null;s.drawn=1;s.phase=phase;
  const p=who(s);p.hand=hand;p.route=route;
  const pool=s.deck.concat(s.market);
  for(const v of route.concat(hand)){const i=pool.indexOf(v);assert.ok(i>=0);pool.splice(i,1)}
  s.market=pool.splice(0,6);s.deck=pool;
  return s
}
{
 const s=newGame({count:4,seed:17,first:2});assert.equal(s.current,2);
 assert.deepEqual(s,newGame({count:4,seed:17,first:2}));
 assert.equal(s.deck.length,60);assert.equal(s.helper,'master');
 assert.ok(!legal(s).some(a=>a.type==='admin'));
 let t=choose(s,'draw',a=>a.slot===0);
 assert.equal(t.market[0],s.deck.at(-1));assert.equal(t.phase,'draw');assert.equal(t.drawn,1);
 t=choose(t,'blind');assert.equal(t.phase,'play');assert.equal(who(t).hand.length,2);
 const u=choose(t,'play');assert.equal(u.current,3);assert.equal(u.helper,'master');check(u);
 const v=seedState([],ids('Linz'),'draw');v.drawn=0;
 const after=choose(v,'admin');assert.deepEqual(after.discard,v.market);assert.equal(after.helper,'admin');
 assert.ok(!legal(choose(after,'draw')).some(a=>a.type==='master'));
 const m=choose(choose(v,'blind'),'master');assert.equal(m.phase,'draw');assert.equal(choose(m,'blind').phase,'play');
 const stock=newGame({count:3,seed:321});stock.discard.push(...stock.deck.splice(0));
 check(choose(stock,'blind'));assert.equal(choose(stock,'draw').deck.length,59)
}
{
 const s=seedState(ids('Stuttgart Nürnberg'),ids('Würzburg Stuttgart Regensburg'));
 const a=choose(s,'play',x=>x.side==='left'&&x.id===id('Würzburg'));
 assert.deepEqual(who(a).route,ids('Würzburg Stuttgart Nürnberg'));
 const b=choose(a,'carrier');assert.equal(who(b).route.length,4);assert.equal(b.helper,'carrier');
 assert.ok(!legal(b).some(x=>['maker','carrier'].includes(x.type)));check(b);
 const c=choose(s,'restart',x=>x.id===id('Stuttgart'));
 assert.deepEqual(c.discard,s.players[0].route);assert.deepEqual(c.players[0].route,[id('Stuttgart')]);check(c);
 assert.throws(()=>act(s,{type:'play',id:id('Stuttgart'),side:'left'}))
}
{
 const s=seedState(sample,ids('Basel Ulm Ulm Linz Pilsen'),'close'),p=who(s);
 const all=plans(p),cross=all.filter(x=>x.mode==='each');
 assert.equal(cross.length,4);assert.ok(cross.every(x=>x.ids.length===3));
 assert.equal(all.find(x=>x.mode==='Baiern').ids.length,4);
 p.offices=ids('Ulm');s.players[1].offices=ids('Stuttgart');
 const v=preview(s,p,cross[0].ids);
 assert.equal(v.carriage,3);assert.equal(v.gain,3+3+3+2);
 assert.deepEqual(v.tiles.map(t=>t.value),[3,3]);
 let t=choose(choose(s,'close'),'place',a=>a.mode==='each');
 assert.equal(t.phase,'trim');assert.equal(t.stacks.route6[0],2);
 t=choose(choose(t,'discard'),'discard');
 assert.equal(t.players[0].hand.length,3);assert.equal(t.players[0].offices.length,4);
 assert.equal(t.current,1);assert.equal(t.players[0].route.length,0);check(t);
 const old=t.players[0];old.route=sample;
 assert.ok(!plans(old).some(x=>x.ids.some(c=>old.offices.includes(c))));
 assert.deepEqual(preview(t,old,[]).tiles.map(t=>t.key),['route6']);
 old.route=[...sample,id('München')];t.stacks.route7=[];t.stacks.route6=[];
 assert.equal(preview(t,old,[]).tiles[0].key,'route5');
 t.stacks.route5=[];assert.equal(preview(t,old,[]).tiles.length,0)
}
{
 const s=seedState(ids('Würzburg Stuttgart Ulm'),[],'close');
 who(s).carriage=4;
 let t=choose(choose(s,'maker'),'place');assert.equal(t.players[0].carriage,5);check(t);
 who(s).carriage=5;assert.ok(!legal(s).some(a=>a.type==='maker'));
 who(s).carriage=4;s.helper='admin';assert.ok(!legal(s).some(a=>a.type==='maker'));
 const offices=Object.values(D.regions).map(list=>id(list[0])).filter(v=>v!==id('Lodz'));
 const p=who(s);p.offices=offices;
 assert.ok(!preview(s,p,[]).tiles.length);
 assert.equal(preview(s,p,[id('Lodz')]).tiles[0].key,'allProvinces');
 const stock=seedState(sample,[],'place'),q=who(stock);q.offices=names.map((_,i)=>i).filter(i=>!sample.slice(0,3).includes(i));
 const choices=plans(q);assert.ok(choices.every(x=>x.ids.length===1));assert.equal(choices.length,3);
 const v=choose(stock,'place');assert.equal(v.trigger,0);assert.equal(v.result,null);assert.equal(v.players[0].offices.length,20);check(v);
 assert.equal(v.players[0].tiles.filter(t=>t.key==='gameEnd').length,1)
}
{
 const s=seedState(sample,[],'close');who(s).carriage=6;s.first=1;s.turn=2;s.players[1].turns=1;
 const end=choose(choose(s,'maker'),'place');
 assert.equal(end.result.winners[0],0);assert.equal(end.players[0].carriage,7);assert.equal(score(end.players[0]).carriage,10);check(end);
 const t=newGame({count:4});t.trigger=2;
 assert.equal(E.results(t).winners[0],2);
 t.players[0].carriage=3;t.players[3].carriage=3;
 assert.equal(E.results(t).winners[0],3);
 const hidden=newGame({count:4,seed:42}),i=A.suggest(hidden);
 hidden.deck.reverse();hidden.players[2].hand=sample;
 assert.equal(A.suggest(hidden),i)
}
let steps=0,games=0,max=0,seed=42;
const seen=new Set();
function random(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed*n/4294967296)}
for(const count of [2,3,4])for(const mode of ['AI','random'])for(let j=0;j<25;j++){
 let s=newGame({count,seed:90+j,first:j%count,difficulty:['normal','hard','easy'][j%3]});check(s);
 while(!s.result){
   assert.ok(s.turn<=3000,'game stalled '+count+' '+mode+' '+j);
   const list=legal(s);
   // Sample move types first so that many equivalent restarts do not swamp extensions.
   const kinds=[...new Set(list.map(a=>a.type))];
   const k=kinds[random(kinds.length)],variants=list.filter(a=>a.type===k);
   const a=mode==='AI'?list[A.suggest(s)]:variants[random(variants.length)];
   seen.add(a.type);
   const next=act(s,a);check(next);assert.doesNotMatch(next.log[0]||'',/[a-zA-Z]/);steps++;s=next
 }
 assert.equal(s.players.reduce((n,p)=>n+p.turns,0),s.turn);
 assert.equal(s.players.flatMap(p=>p.tiles.filter(t=>t.key==='gameEnd')).length,1);
 assert.ok(s.players[s.trigger].carriage===7||E.left(s.players[s.trigger])===0);
 max=Math.max(max,s.turn);games++
}
assert.equal(seen.size,12);
console.log({games,steps,max,seen:[...seen]});
