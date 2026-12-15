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
 // The visible third card now belongs to the 28-card stock, not the display.
 assert.equal(s.stocks.flat().length,84);
 assert.equal(s.market.flat().length,6);
 assert.equal(s.market.flatMap((_,i)=>E.marketRow(s,i)).length,9);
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
 p.flowers[0]=0;p.res=[2,0,0];s=E.act(s,0);
 // p. 13 allows declining the messenger's resource before it is collected.
 assert.equal(s.q[0].type,'order');s=E.act(s,0);assert.deepEqual(s.players[0].res,[0,1,0]);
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
// Silver bishops are numbered 43,44,47,45,46,48 on the sheet.
for(const [i,x] of ['g1','g0','g1','g0','g2','g2'].entries())assert.equal(E.card(43+i).discard,x+' p2');
for(const id of [8,9,10,11,12,13])assert.equal(E.markCost(id),'001');
for(const id of [23,24])assert(E.markText(id).endsWith('시간 +2'));
assert.equal(E.desc('O o',0),'흰 발자국 3');
assert.equal(E.desc('O O',1),'빨강 발자국 4');

// Train ids, times and effects checked independently against the TTS deck.
const trainIDs=[44400,44401,46600,46700,44404,44405,44406,44407,44408,46100,44410,44411,46200,46300,46400,46500];
assert.deepEqual(E.trainDeck.map(a=>a.tts),trainIDs);
for(const n of [2,3,4])for(const c of [0,1])for(let i=0;i<16;i++){
 const s=make(n),p=s.players[0],time=[3,3,3,3,3,3,3,3,4,0,4,2,3,4,6,5][i];
 p.trains=[i,(i+1)%16];
 const o=E.legal(s)[c];assert.equal(o.i,i);assert.equal(o.c,c);
 assert(o.info.includes('시간 '+time+' · '+E.goods[1-c]+' 1'));
 const a=E.act(s,c),v=a.players[0];
 assert.equal(v.time,time);assert.equal(v.res[1-c],i===12?2:1);
 assert.equal(v.res[c],0);assert.equal(v.earnedBooks,0);
 if(i<4){
   assert.equal(v.tree[c],1);assert.deepEqual(v.marks,[21+i]);assert.equal(E.wishCount(a,v,10),0)
 }else if(i<8){
   const f=[2,1,0,3][i-4],j=[[0,3,1,2],[3,2,0,1]][c][i-4];
   assert.equal(v.heart[c],1);assert.equal(v.flowers[f],1);
   assert(s.garden[c][j].includes(f));assert(!a.garden[c][j].includes(f))
 }else if(i<12){
   assert.equal(v.msg[c],[2,1,3,2][i-8]);
   if(i===10)assert.equal(a.q[0].type,'invite');
   else assert.deepEqual(v.got,[s.market[[0,2,-1,1][i-8]][0]])
 }else{
   const [column,floor,brick]=[[4,2,0],[2,2,1],[1,1,3],[3,1,2]][i-12];
   assert.equal(a.wall[c][floor-1][column-1],0);assert.deepEqual(v.bricks[c],[brick]);
   assert.equal(v.cat[1-c],Number(i===15));assert.equal(v.black,Number(i===12));
   if(i===13)assert.deepEqual(v.got,[s.market[0][1]])
 }
 assert(E.validate(a).ok)
}
for(const [pos,crowns] of [[10,1],[0,0]]){
 const s=make(3);s.alice[0]=pos;s.crowns=crowns;s.phase='turn';
 s.q=[{type:'order',c:0,items:['C','t1']},{type:'rest'}];
 const a=E.act(s,0),p=a.players[0];
 assert.equal(p.vp,10);assert.equal(a.crowns,0);assert.deepEqual(p.crowns,[0,0]);
 assert.equal(E.score(a,p).crown,0);assert.deepEqual(a.crownOwners,[{},{}])
}
for(const c of [0,1]){
 let s=make(1,1);s.q=[{type:'dinah'}];s.current=1;s.phase='turn';s.botSide=c;s.dinahDeck=[4,5];
 assert.deepEqual(E.act(s,0).players[1].cat,c?[0,2]:[2,0]);
 s=make(3);s.alice[c]=3;s.phase='turn';
 s.q=[{type:'order',c,items:['C','t1']},{type:'rest'}];
 const a=E.act(s,0);
 assert.equal(a.crownOwners[c][6],0);assert.equal(a.players[0].crowns[c],1);
 assert.deepEqual(a.blocked[c],[5,9,6]);assert.equal(a.players[0].vp,14);
 assert(E.isCover(a,5)&&E.isCover(a,9)&&!E.isCover(a,6))
}
{
 const s=make();s.phase='turn';s.players[0].books=[2,0,0];s.q=[{type:'mark',c:1},{type:'rest'}];
 assert(!E.legal(s).some(o=>o.id>=8&&o.id<14));
 s.players[0].books[1]=1;
 assert.deepEqual(E.legal(s).filter(o=>o.id>=8&&o.id<14).map(o=>o.id),[8,11]);
 const a=E.act(s,E.legal(s).findIndex(o=>o.id===8));
 assert.deepEqual(a.players[0].books,[0,0,0]);assert.equal(a.q[0].type,'mini');
 assert.equal(a.q[0].suit,3)
}
for(let i=0;i<3;i++){
 let s=make();s.phase='turn';s.players[0].res=[2,0,0];
 const [left,mid]=s.market[i],[top,second,third]=s.stocks[i];
 s.q=[1,2,3].map(()=>({type:'buy',level:i+1})).concat({type:'rest'});
 const buy=k=>{s=E.act(s,E.legal(s).findIndex(o=>o.k===k))};
 buy(2);assert.deepEqual(E.marketRow(s,i),[left,mid,second]);assert.equal(s.stocks[i][0],second);
 buy(0);assert.deepEqual(E.marketRow(s,i),[null,mid,second]);
 const old=JSON.parse(JSON.stringify(s));delete old.crownOwners;
 old.market.forEach((r,k)=>r.push(k===i?null:old.stocks[k].shift()));
 assert.deepEqual(E.upgrade(old),s);assert.deepEqual(E.upgrade(old),s);
 buy(2);assert.deepEqual(s.players[0].got,[top,left,second]);
 assert.deepEqual(E.marketRow(s,i),[null,mid,third]);
 while(s.q[0].type==='trim')s=E.act(s,0);
 assert.deepEqual(s.market[i],[mid,third]);assert(E.validate(s).ok)
}
// Final rulebook, p. 7. Only removing from the hand reduces the count.
{
 const s=make(),p=s.players[0];s.phase='turn';s.q=[{type:'invite'},{type:'play'}];
 p.hand=[0,-1];p.deck=[-2];p.discard=[-3,-4,-5,-6,-7];
 assert.deepEqual(E.legal(s).filter(o=>!o.skip).map(o=>o.id),p.discard);
 const a=E.act(s,0);assert.deepEqual(a.players[0].invited,[-3]);assert.equal(a.q[0].type,'play');
 p.deck=[];assert.equal(E.legal(s)[0].label,'초대 불가 · 손패+덱 3장 유지');
 p.hand=[0];p.deck=[-1,-2,-8];assert(!E.legal(s).some(o=>o.id===0));
 s.q.pop();assert(E.legal(s).some(o=>o.id===0))
}
// p. 13. Declining an optional reward must not swallow neighbouring effects.
{
 const s=make();s.phase='turn';s.players[0].res=[3,0,0];
 s.q=[{type:'replace',g:1},{type:'action',suit:0,c:0},{type:'rest'}];
 const no=E.legal(s).findIndex(o=>o.skip&&o.label.includes('받지 않기'));assert(no>=0);
 assert.deepEqual(E.act(s,no).players[0].res,[3,0,0]);
 for(const x of ['o','O','f1','h2','bw','ba','b2','m0','g2']){
   s.q=[{type:'order',items:['A','C',x],c:0},{type:'rest'}];
   const opts=E.legal(s),decline=opts.findIndex(o=>o.decline);
   assert.deepEqual(opts.filter(o=>o.decline).map(o=>o.x),[x]);
   const next=E.act(s,decline);
   assert.deepEqual(E.legal(next).map(o=>o.x),['A','C']);
   const a=E.act(next,0),p=a.players[0];assert.equal(a.alice[0],1);assert.equal(p.crowns[0],1);
   assert.equal(p.black+p.earnedBooks+p.flowers[2]+p.cat[1],0);
   assert.deepEqual(p.res,[3,0,0])
 }
}
// An additional paw on the personal board doesn't change the wall's offer.
{
 const s=make(4);s.phase='turn';s.q=[{type:'brick',c:0,rewards:[E.wallReward(0,4,3)]},{type:'rest'}];
 const choices=E.act(s,E.legal(s).findIndex(o=>o.x==='o'));
 const opts=E.legal(choices);
 assert.deepEqual(opts.filter(o=>!o.decline).map(o=>o.label),['흰 발자국 1','흰 발자국 4']);
 for(const o of opts.filter(o=>o.decline)){
   const next=E.act(choices,opts.indexOf(o));
   assert.equal(E.act(next,0).players[0].cat[1],o.x==='o'?4:1)
 }
}
// p. 24. Capturing and freeing grant +2 from their bookmarks, once per turn.
{
 let s=make();s.phase='turn';s.players[0].marks=[23,24];
 s.q=[{type:'queen',tier:1,c:0},{type:'queen',tier:1,c:0},{type:'move',kind:'P',c:1},{type:'rest'}];
 s=E.act(s,0);assert.equal(s.players[0].time,3); // 1 for the pawn, 2 for the bookmark
 s=E.act(s,0);assert.equal(s.players[0].time,4);
 s=E.act(s,E.legal(s).findIndex(o=>o.from<0));assert.equal(s.players[0].time,7); // jail owner +1 and rescue +2
 assert.deepEqual(s.flags,[23,24])
}
// p. 21. Preserve Dinah's own turn boundary when testing automatic actions.
function dinah(){
 const s=make(1,1);s.current=1;s.phase='turn';s.botCard=7;
 s.q=[{type:'order',items:['t1'],c:0},{type:'rest'}];return s
}
{
 let s=dinah();const p=s.players[1];
 for(const id of [65,61,9]){
   const i=E.card(id).tier-1;
   const pile=s.market[i].includes(id)?s.market[i]:s.stocks[i];
   if(pile===s.market[i])pile[pile.indexOf(id)]=s.stocks[i].shift();else pile.splice(pile.indexOf(id),1);
   p.hand.push(id);p.got.push(id)
 }
 s.q.splice(1,0,{type:'botAct',i:2,c:0,depth:0});s=E.act(s,0);
 assert.deepEqual(s.players[1].invited,[61]);assert.equal(s.players[1].msg[0],2);
 s=dinah();const left=s.market[0][0];s.q.splice(1,0,{type:'botAct',i:2,c:0,depth:0});
 s=E.act(s,0);assert.equal(s.players[1].msg[0],3);assert(s.players[1].got.includes(left))
}
{
 for(const n of [1,2,3,6,7,8]){
   const s=dinah();s.q[0].items=Array(n).fill('bw');const a=E.act(s,0),p=a.players[1];
   assert.equal(p.earnedBooks,n);assert.equal(E.wishCount(a,p,10),n);
   assert.equal(p.books[0],n%2);assert.equal(p.marks.length,Math.floor(n/2));
   if(n>=2)assert([1,2,5,6].includes(p.marks[0]));
   if(n>=6)assert.deepEqual(p.marks.slice(0,3).map(id=>id<20?0:id<32?1:2),[0,2,1]);
   if(n>=8)assert.equal(E.markCost(p.marks[3]).length,3)
 }
 const s=dinah();s.q.splice(1,0,{type:'botAct',c:0,i:7,depth:0});
 const a=E.act(s,0);assert.equal(a.players[1].earnedBooks,2);assert.equal(a.players[1].marks.length,1);
 const b=dinah();b.botCard=8;b.q[0].items=['bg','bw'];const first=E.act(b,0).players[1].marks[0];assert(first>=20&&first<26)
}
{
 const s=make(),p=s.players[0];p.marks=Array.from({length:12},(_,i)=>i).concat(35);
 p.earnedBooks=25;assert.equal(E.wishPoints(s,p,11),36);assert.equal(E.wishPoints(s,p,11,true),60);
 assert.equal(E.wishPoints(s,p,10),20)
}
// Train 12 starts on floor 2 even if the lower space remains buildable.
{
 const s=make(4);s.players[0].trains=[12,14];const a=E.act(s,0);
 a.phase='turn';a.current=1;a.players[1].res=[1,0,1];a.q=[{type:'action',suit:3,c:0},{type:'rest'}];
 assert.equal(a.wall[0][1][3],0);assert(E.legal(a).some(o=>o.k===3&&o.r===0))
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
