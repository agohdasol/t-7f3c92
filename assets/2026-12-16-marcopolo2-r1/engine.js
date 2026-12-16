(function(root){
'use strict';
const D=root.MP2Data;
const {cities,roads,seals,markets,goods,chars,goals,fmt,contracts}=D;
const seq=n=>Array.from({length:n},(_,i)=>i);
const uniq=a=>[...new Set(a)];
const sum=a=>a.reduce((x,y)=>x+y,0);
function random(s,n){
 s.seed=(Math.imul(1664525,s.seed)+1013904223)>>>0;
 return Math.floor(s.seed/4294967296*n);
}
function shuffle(s,a){
 a=a.slice();
 for(let i=a.length-1;i;i--){const j=random(s,i+1);[a[i],a[j]]=[a[j],a[i]]}
 return a;
}
function add(a,b,n=1){
 const r={...a};
 for(const k of Object.keys(b||{}))if(k!=='extra'&&b[k])r[k]=(r[k]||0)+b[k]*n;
 return r;
}
const times=(b,n)=>add({},b,n);
const log=(s,text)=>{s.log.unshift(s.round+'R · '+text);s.log.length=Math.min(s.log.length,50)};
const player=s=>s.players[s.current];
const name=id=>cities[id].name;
const at=(s,k)=>s.slots[k]||[];
const marker=(s,i)=>D.markers[s.markers[i]];
const postBonus=(s,i)=>D.outposts[s.outposts[i]];
const hand=p=>p.dice.slice().sort((a,b)=>Math.abs(a)-Math.abs(b)||b-a);
const dieLabel=d=>(d<0?'검은 ':'')+Math.abs(d);
const duo=goods.map(k=>Object.fromEntries(goods.filter(x=>x!==k).map(x=>[x,1])));
const graph=cities.map(c=>roads.filter(e=>e.a===c.id||e.b===c.id).map(e=>({...e,to:e.a===c.id?e.b:e.a})));
function setup({count=3,first=0,seed=Date.now(),variant=false}={}){
 if(![2,3,4].includes(count)||!seq(count).includes(first))throw Error('인원과 선 플레이어를 확인하세요.');
 const s={version:1,initialFirst:first,phase:"setup",seed:seed>>>0,variant,first,current:first,round:1,turn:1,next:first,highest:0,
   players:[],slots:{},queue:[],cards:[],offer:[],markers:{},outposts:{},market:{},black:[],log:[],result:null};
 const init=shuffle(s,seq(7)),objectives=shuffle(s,seq(14));
 s.deck=shuffle(s,seq(42).map(i=>i+1));
 s.characters=shuffle(s,seq(7)).slice(0,count+1);
 s.offer=seq(3).map(()=>shuffle(s,seq(6)).slice(0,5));
 s.cityDeck=shuffle(s,seq(25).map(i=>i+1));
 s.cards=D.cardTowns.map(city=>({city,id:s.cityDeck.pop()}));
 for(const city of markets)s.market[city]=s.deck.splice(0,2);
 const markers=shuffle(s,seq(7)),outposts=shuffle(s,seq(10));
 for(const i of D.bonusTowns)s.markers[i]=markers.pop();
 for(const i of uniq([...D.cardTowns,...markets]))s.outposts[i]=outposts.pop();
 for(const id of seq(count)){
   s.players.push({id,name:id?'AI '+id:'나',isAI:id!==0,score:50,goods:{coins:8,camel:3,pepper:0,silk:0,gold:0,jade:0},
    posts:[],pos:[0],dice:[],seals:[0,0,0,0],active:[init.pop()+43],completed:[],tiles:[],
    character:null,goals:objectives.splice(0,3),goal:null,shields:0});
 }
 for(const i of seq(count))s.queue.push({kind:'character',who:(first+count-1-i)%count});
 for(const i of seq(count))s.queue.push({kind:'goal',who:(first+i)%count});
 s.queue.push({kind:'start'});
 auto(s);return s;
}
function resetTurn(s,id){
 s.current=id;s.used=false;s.bought=false;s.newPosts=[];s.last='';s.turnStart=true;
}
function start(s){
 s.first=s.next;s.highest=0;s.slots={};s.cards.length=6;
 for(let i=0;i<2;i++)s.cards.push({city:0,id:s.cityDeck.pop()});
 const n=s.players.length;
 s.black=seq(n+2).map(()=>s.variant?random(s,6)+1:0);
 const neutral=(k,d)=>(s.slots[k]??=[]).push({id:-1,dice:[d]});
 for(let i=n;i<4;i++)neutral('khan',1);
 if(n===2){for(const i in D.special)neutral('special'+i,1);neutral('book3',5)}
 log(s,'선 플레이어 · '+s.players[s.first].name);
 for(let i=0;i<n;i++){
   const who=(i+s.first)%n,p=s.players[who];
   const income=p.posts.filter(c=>marker(s,c)).map(c=>({label:name(c),gift:marker(s,c)}));
   for(const g of seals)if(p.seals[g.id]===2)income.push({label:g.name,gift:g.gain});
   if(p.character===1)income.push({label:'아바 바수',gift:{coins:2}});
   if(p.character===3&&income.length)s.queue.push({kind:'double',who,income});
   for(const x of income)s.queue.push({kind:'gain',who,...x});
 }
 s.queue.push({kind:'roll'});
}
const isa=d=>[null,{coins:2},{points:1},{camel:1},{camel:1},{points:1},{coins:2}][Math.abs(d)];
function gain(s,p,gift){
 if(!gift)return;
 if(typeof gift==='string'){
   if(gift==='shield+1')p.shields++;
   else if(gift==='contract'){
     if(s.deck.length)s.queue.unshift({kind:'take',ids:[s.deck.shift()],canDrop:true});
   }else if(gift==='blackdie'){
     if(s.black.length)s.queue.unshift({kind:'black'});
   }else if(gift.startsWith('move'))s.queue.unshift({kind:'move',max:gift==='move1'?1:2});
   else s.queue.unshift({kind:gift});
   return;
 }
 p.score+=(gift.points||0)+(p.character===1?gift.jade||0:0);
 for(const k of D.resources)p.goods[k]+=gift[k]||0;
 for(const extra of (gift.extra||[]).slice().reverse())s.queue.unshift({kind:'gain',gift:extra});
}
function auto(s){
 while(s.queue.length){
   const q=s.queue[0];
   if(q.who!=null)s.current=q.who;
   const p=player(s);
   switch(q.kind){
   case 'start':s.queue.shift();start(s);break;
   case 'roll':
     s.queue.shift();
     for(let i=0;i<s.players.length;i++){
       const who=(s.first+i)%s.players.length,h=s.players[who];
       h.dice=seq(5).map(()=>random(s,6)+1);
       if(h.character===5)for(const d of uniq(h.dice)){
         const n=h.dice.filter(v=>v===d).length;
         if(n%2)gain(s,h,isa(d));
         for(let j=0;j<Math.floor(n/2);j++)s.queue.push({kind:'pair',d,who});
       }
       if(sum(h.dice)<15)s.queue.push({kind:'comp',n:15-sum(h.dice),who});
     }
     s.queue.push({kind:'ready'});break;
   case 'ready':s.phase='play';s.queue.shift();resetTurn(s,s.first);break;
   case 'gain':s.queue.shift();gain(s,p,q.gift);if(q.label)log(s,p.name+' · '+q.label+' → '+fmt(q.gift));break;
   case 'post':
     if(!p.posts.includes(q.city)&&p.posts.length===11)return;
     s.queue.shift();if(!p.posts.includes(q.city))place(s,p,q.city);break;
   case 'take':
     if(p.active.length+q.ids.length>2)return;
     s.queue.shift();p.active.push(...q.ids);break;
   case 'black':
     if(s.variant&&uniq(s.black).length>1)return;
     s.queue.shift();takeBlack(s,p,s.black[0]);break;
   default:return;
   }
 }
}
function takeBlack(s,p,v){
 if(!s.black.length)return;
 s.black.splice(s.black.indexOf(v),1);
 const d=v||random(s,6)+1;p.dice.push(-d);
 if(p.character===5)gain(s,p,isa(d));
 log(s,p.name+' · 검은 주사위 '+d);
}
function place(s,p,c,replace){
 if(replace!=null)p.posts.splice(p.posts.indexOf(replace),1);
 p.posts.push(c);s.newPosts.push(c);
 if(replace==null&&p.posts.length>=9)p.score+=p.posts.length===11?10:5;
 log(s,p.name+' · '+name(c)+' 교역소 설치');
 const events=[];
 if(marker(s,c))events.push({kind:'gain',gift:marker(s,c),label:name(c)});
 if(s.market[c]?.length)events.push({kind:'freeContract',city:c});
 if(postBonus(s,c)){
   const f=s.players.find(h=>h.character===4);
   if(f)f.tiles.push(s.outposts[c]);
   events.push({kind:'gain',gift:postBonus(s,c),label:'전초 기지'});
   delete s.outposts[c];
 }
 s.queue.unshift(...events);
}
function end(s){
 for(const c of markets)while(s.deck.length&&s.market[c].length<2)s.market[c].push(s.deck.shift());
 s.turn++;
 for(let i=1;i<=s.players.length;i++){
   const id=(s.current+i)%s.players.length;
   if(s.players[id].dice.length){resetTurn(s,id);return}
 }
 if(s.round===5){s.result=finalScore(s);log(s,'여정 종료');return}
 s.round++;s.phase='opening';start(s);
}
function score(s,p){
 const shields=uniq(p.posts.map(c=>cities[c].shield)),goal=goals[p.goal]||{shields:[],pts:[]};
 const count=shields.length+goal.shields.filter(x=>shields.includes(x)).length+p.shields+
  Number(p.character===2)+Number(p.seals[0]===2);
 const rank=s.players.filter(h=>h.completed.length>p.completed.length).length;
 const breakdown={'여정':p.score,'방패':D.shieldPoints[Math.min(13,count)],'목표 인장':sum(goal.pts.map((v,i)=>p.seals[i]===2?v:0)),
   '상품':Math.floor(sum([...goods,'jade'].map(k=>p.goods[k]))/2),'동전':Math.floor(p.goods.coins/10),
   '계약 순위':!rank?8:rank===1&&s.players.length>2?4:0};
 return {id:p.id,name:p.name,count,breakdown,total:sum(Object.values(breakdown)),camel:p.goods.camel};
}
function finalScore(s){
 const scores=s.players.map(p=>score(s,p)).sort((a,b)=>b.total-a.total||b.camel-a.camel);
 return {scores,winners:scores.filter(h=>h.total===scores[0].total&&h.camel===scores[0].camel).map(h=>h.id)};
}
// Keep all legal substitutions. Coins and camels can both be paid with jade.
function payments(p,cost){
 const g=p.goods,out=[];
 if(goods.some(k=>g[k]<(cost[k]||0)))return out;
 const {coins=0,camel=0,jade=0}=cost;
 for(let a=Math.max(0,coins-g.coins);a<=Math.min(coins,g.jade-jade);a++){
   for(let b=Math.max(0,camel-g.camel);b<=Math.min(camel,g.jade-jade-a);b++){
     out.push({...cost,coins:coins-a,camel:camel-b,jade:jade+a+b});
   }
 }
 return out.sort((a,b)=>a.jade-b.jade);
}
const affordable=(p,c)=>goods.every(k=>p.goods[k]>=(c[k]||0))&&p.goods.jade>=(c.jade||0)+
 Math.max(0,(c.coins||0)-p.goods.coins)+Math.max(0,(c.camel||0)-p.goods.camel);
function diceSets(p,n){
 const out=new Map(),list=hand(p);
 function pick(i,ds){
   if(ds.length===n){out.set(ds.join(','),ds);return}
   for(let j=i;j<=list.length-n+ds.length;j++)pick(j+1,[...ds,list[j]]);
 }
 pick(0,[]);return [...out.values()];
}
function combos(list,n){
 if(!n)return [[]];
 return list.flatMap((x,i)=>combos(list.slice(i+1),n-1).map(t=>[x,...t]));
}
function goodsCosts(n,p){
 const result=[];
 for(let pepper=0;pepper<=Math.min(p.goods.pepper,n);pepper++){
   for(let silk=0;silk<=Math.min(p.goods.silk,n-pepper);silk++){
     const gold=n-silk-pepper;if(gold<=p.goods.gold)result.push({pepper,silk,gold});
   }
 }
 return result;
}
function contractCosts(p,id){
 const {anyGood,...c}=contracts[id].cost;
 return anyGood?goodsCosts(anyGood,p).map(v=>add(c,v)):[c];
}
// Walking via an oasis can be free in steps but never waives route requirements.
function routes(p,max,base={}){
 const out=[];
 function walk(index,left,cost,paths){
   const path=paths[index],here=path.at(-1);
   for(const e of graph[here]){
     if(e.seal&&!p.seals[e.seal])continue;
     const next=add(cost,p.character===6?{jade:e.cost.jade}:e.cost);
     if(!affordable(p,next))continue;
     const free=p.character===0&&e.to>=16;
     const rest=left-Number(!free);
     const extended=paths.map((a,i)=>i===index?[...a,e.to]:a);
     out.push({paths:extended,cost:next});
     if(rest>0)walk(index,rest,next,extended);
     if(index===0&&paths.length>1&&rest>0)walk(1,rest,next,extended);
   }
 }
 for(let i=0;i<p.pos.length;i++)walk(i,max,base,p.pos.map(c=>[c]));
 return out;
}
function travelDetail(paths){
 return paths.map((a,i)=>a.length>1?(paths.length>1?(i+1)+'번 말 ':'')+a.map(name).join(' → '):'').filter(Boolean).join(' / ');
}
const destinations=paths=>uniq(paths.filter(a=>a.length>1).map(a=>a.at(-1)));
function arrive(s,p,a){
 const {paths}=a;
 p.pos=paths.map(path=>path.at(-1));
 if(a.level&&s.highest<=a.level){s.highest=a.level;s.next=p.id}
 const places=destinations(paths).filter(c=>cities[c].shield&&!p.posts.includes(c));
 const via=uniq(paths.flatMap(path=>path.slice(1,-1))).filter(c=>cities[c].shield&&!p.posts.includes(c)&&!places.includes(c));
 const queue=places.map(city=>({kind:'post',city}));
 if(a.level===3&&via.length)queue.unshift({kind:'extraPost',via});
 if(p.character===0){
   const n=uniq(paths.flatMap(a=>a.slice(1))).filter(i=>i>=16).length;
   if(n)queue.unshift({kind:'oasis',n});
 }
 s.queue.unshift(...queue);
}
function offers(s,i,r=s.round){
 i=Math.min(i,2);
 return [...D.fixed[i],...D.tiles[i][s.offer[i][r-1]]];
}
const slots={book0:'책 Ⅰ',book1:'책 Ⅱ',book2:'책 Ⅲ 위',book3:'책 Ⅲ 아래',khan:'칸의 호의',guild:'길드 인장',
 contracts:'계약',trip1:'아래칸',trip2:'가운데칸',trip3:'위칸',bag:'돈주머니',reroll:'다시 굴리기',change:'눈 바꾸기',
 buy:'검은 주사위',improve:'인장 개량',complete:'계약 완료',tile:'전초 기지'};
const slotName=(k,s)=>slots[k]||(k.startsWith('special')?name(+k.slice(7)):
 k.startsWith('card')?(s.cards[+k.slice(4)].city?name(s.cards[+k.slice(4)].city):'공용')+' #'+s.cards[+k.slice(4)].id:k);
const goalText=g=>g.shields.join(' · ')+' / '+(g.pts.map((n,i)=>n?seals[i].name+' '+n+'점':'').filter(Boolean).join(' · ')||'방패 집중');
const contractName=id=>id>42?'시작 계약 '+(id-42):'계약 '+id;
const pendingTitles={goal:'비공개 목표 1장 선택',character:'인물 선택 · 역순',comp:'낮은 주사위 합 보상',oasis:'오아시스 보너스',
 double:'한 번 더 받을 보너스',pair:'이사벨라 · 같은 눈 한 쌍',take:'교체할 계약 선택',freeContract:'교역소 · 계약 받기',
 post:'옮겨 올 교역소 선택',extraPost:'경유지에 추가 교역소',pay:'지불할 자원 선택',move:'보너스 이동',copy:'도시 보너스 복사',
 black:'검은 주사위 선택',good1:'상품 1개 선택',good2diff:'서로 다른 상품 2개 선택'};
function pending(s,q,p){
 const out=[],push=(title,data={})=>out.push({title,group:pendingTitles[q.kind],kind:q.kind,...data});
 switch(q.kind){
 case 'character':for(const v of s.characters)push(chars[v].name,{v,desc:chars[v].text});break;
 case 'goal':for(const v of p.goals)push('목표 '+(v+1),{v,desc:goalText(goals[v])});break;
 case 'comp':case 'oasis':
   for(let camel=0;camel<=q.n;camel++){
     const gift={camel,coins:(q.n-camel)*(q.kind==='oasis'?2:1),points:q.kind==='oasis'?q.n*3:0};
     push(fmt(gift),{gift});
   }break;
 case 'pair':for(const gift of [times(isa(q.d),2),{[['','jade','silk','gold','gold','silk','jade'][q.d]]:1}])push(q.d+' 한 쌍 · '+fmt(gift),{gift});break;
 case 'double':for(const x of q.income)push(x.label,{gift:x.gift});break;
 case 'copy':for(const c of D.bonusTowns)if(marker(s,c)!=='copy')push(name(c),{gift:marker(s,c)});break;
 case 'black':for(const v of uniq(s.black))push('검은 주사위 '+v,{v});break;
 case 'good1':case 'good2diff':for(const gift of q.kind==='good1'?goods.map(k=>({[k]:1})):duo)push(fmt(gift),{gift});break;
 case 'post':for(const v of p.posts)push(name(v)+' → '+name(q.city),{v});break;
 case 'extraPost':for(const v of q.via)push(name(v),{v,desc:cities[v].shield+' 방패'});push('건너뛰기',{skip:true});break;
 case 'take':for(const v of [...p.active,...(q.canDrop?q.ids:[])])push(contractName(v)+' 버리기',{v,desc:fmt(contracts[v].cost)+' → '+fmt(contracts[v].reward)});break;
 case 'freeContract':for(const v of s.market[q.city])push(contractName(v),{v,desc:fmt(contracts[v].cost)+' → '+fmt(contracts[v].reward)});push('받지 않기',{skip:true});break;
 case 'pay':for(const payment of payments(p,q.action.cost))push(fmt(payment),{payment,desc:q.action.title});break;
 case 'move':for(const r of routes(p,q.max))push(destinations(r.paths).map(name).join(' · '),{...r,desc:travelDetail(r.paths)});push('이동하지 않기',{skip:true});break;
 default:throw Error('알 수 없는 선택 '+q.kind);
 }
 return out;
}
function cityChoices(s,p,id,d,emit){
 const give=(gift,cost={},title=fmt(gift),extra={})=>{if(title)emit({title,cost,gift,...extra})};
 const guild=()=>{for(const seal of seals)if(!p.seals[seal.id]&&d>seal.id)give({jade:seal.id},{camel:1},seal.name,{seal:seal.id})};
 if(id===1)return give({jade:d>=4?3:2});
 if(id===3)return guild();
 if(id===8)return give({silk:d>=4?2:1});
 if(id===11)return give({coins:Math.min(d,p.posts.length)*2});
 if(id===13)return give({points:Math.min(d,p.completed.length)});
 if(id===21)return give({coins:2*d});
 if(id===22)return give({points:Math.min(d,p.posts.length)});
 if(id===23)return give({gold:d===6?2:1});
 if(id===7||id===12){
   const list=p.posts.filter(c=>marker(s,c)),n=Math.min(list.length,id===7?d:d>=5?2:1);
   for(let k=id===7?1:Math.max(1,n);k<=n;k++)for(const cs of combos(list,k)){
     give({},id===7?{coins:k}:{},cs.map(name).join(' · '),{gifts:cs.map(c=>marker(s,c)),desc:cs.map(c=>fmt(marker(s,c))).join(' / ')});
   }
   return;
 }
 for(let k=1;k<=d;k++){
   if(id===9){
     // Each pair must contain two different goods.
     for(const cost of goodsCosts(k*2,p))if(Math.max(...Object.values(cost))<=k)give({},cost,k+'칸 이동',{move:k});
   }else{
     const [cost,gift]=D.exchanges[id];
     if(id===16||id===25)give({},times(cost,k),k+'칸 이동',{move:k});
     else if(id===17)give({},times(cost,k),'상품 '+k+'개',{gifts:Array(k).fill('good1')});
     else give(times(gift,k),times(cost,k));
     if(id===14)give({camel:k},{coins:k});
     if(id===15)give({points:k},{coins:k*3});
   }
 }
}
function legal(s){
 if(s.result)return [];
 const p=player(s),q=s.queue[0];
 if(q)return pending(s,q,p);
 const out=[],sets=[[],diceSets(p,1),diceSets(p,2),diceSets(p,3)];
 function space(group,slot,n,min,limit,each){
   const taken=at(s,slot);
   if(limit&&taken.length>=limit)return;
   const used=taken.some(a=>a.id===p.id&&a.dice.some(d=>d>0));
   for(const dice of sets[n]){
     const d=Math.abs(dice[0]);
     if(d<min||used&&dice.some(x=>x>0))continue;
     const fee=!limit&&taken.length?d:0;
     if(fee>p.goods.coins+p.goods.jade)continue;
     each(d,a=>{
       const cost=add(a.cost,{coins:fee});
       if(affordable(p,cost))out.push({kind:'main',group,slot,dice,fee,...a,cost});
     },fee);
   }
 }
 if(!s.used){
   for(let i=0;i<4;i++)space('책','book'+i,1,[1,3,5,5][i],0,(d,emit)=>{
     offers(s,i).forEach((gift,j)=>emit({title:fmt(gift),gift,cost:{jade:Math.max(0,j-1)}}));
   });
   space('칸의 호의','khan',1,Math.abs(at(s,'khan').at(-1)?.dice[0]||1),4,(d,emit)=>emit({title:'동전 4 · 낙타 2',gift:{coins:4,camel:2}}));
   space('길드 인장','guild',p.character===2?1:2,1,0,(d,emit)=>{
     for(const g of seals)if(!p.seals[g.id]&&d>g.id)emit({title:g.name,seal:g.id,gift:{jade:g.id}});
   });
   const cache=new Map();
   for(const level of p.character===6?[1]:[1,2,3])space('여행','trip'+level,level,1,0,(d,emit,fee)=>{
     const max=level===1?1:level===2?Math.min(3,d):d,extra=level===1?2:0;
     const key=max+'/'+(extra+fee);
     if(!cache.has(key))cache.set(key,routes(p,max,{coins:fee+extra}));
     for(const {paths,cost} of cache.get(key)){
       emit({title:destinations(paths).map(name).join(' · '),paths,level,cost:add(cost,{coins:-fee}),desc:travelDetail(paths)});
     }
   });
   const ids=p.posts.flatMap(c=>s.market[c]||[]);
   if(ids.length)space('계약','contracts',1,1,0,(d,emit)=>{
     for(const take of [...combos(ids,1),...combos(ids,2)])emit({title:take.map(contractName).join(' + '),take,gift:{coins:3},
       desc:take.map(i=>fmt(contracts[i].cost)+' → '+fmt(contracts[i].reward)).join(' / ')});
   });
   for(const c of p.posts){
     const t=D.special[c];
     if(!t||s.newPosts.includes(c))continue;
     space('특수 도시','special'+c,1,1,2,(d,emit)=>{
       const gift=add(t.gain,seals[t.seal].gain,p.seals[t.seal]===2?(d>=t.min?2:1):0);
       emit({title:fmt(gift),gift});
     });
   }
   s.cards.forEach(({city,id},i)=>{
     if(!city||p.posts.includes(city)&&!s.newPosts.includes(city))
       space('도시 카드','card'+i,1,1,1,(d,emit)=>cityChoices(s,p,id,d,emit));
   });
 }
 function bonus(group,slot,title,cost,data={}){
   if(affordable(p,cost))out.push({kind:'bonus',group,slot,title,cost,...data});
 }
 for(const id of p.active)for(const cost of contractCosts(p,id))
   bonus('계약 완료','complete',contractName(id),cost,{id,gift:contracts[id].reward});
 for(const g of seals)if(p.seals[g.id]===1)bonus('인장 개량','improve',g.name,g.cost,{seal:g.id,gift:g.gain});
 for(const v of p.tiles)bonus('전초 기지','tile',fmt(D.outposts[v]),{},{v,gift:D.outposts[v]});
 for(const dice of sets[1]){
   for(const gift of [{coins:3},{camel:2},{jade:1}])bonus('돈주머니','bag',fmt(gift),{},{dice,gift});
   const v=dice[0];
   bonus('주사위 조정','reroll',dieLabel(v)+' 다시 굴리기',{camel:1},{v});
   for(const d of [Math.abs(v)+1,Math.abs(v)-1])if(d>=1&&d<=6)bonus('주사위 조정','change',dieLabel(v)+' → '+d,{camel:2},{v,to:d*Math.sign(v)});
 }
 if(!s.bought&&s.black.length)bonus('검은 주사위','buy','검은 주사위 받기',{camel:3});
 if(s.used||!p.dice.length)out.unshift({group:'차례 종료',kind:'end',title:'차례 종료'});
 return out;
}
function execute(s,p,a,payment){
 for(const [k,v] of Object.entries(payment||{}))if(k==='points')p.score-=v;else p.goods[k]-=v;
 log(s,p.name+' · '+(a.slot?slotName(a.slot,s)+' · ':'')+a.title+(fmt(payment)?' (지불 '+fmt(payment)+')':''));
 if(a.kind==='move'){arrive(s,p,a);return}
 if(a.kind==='main')s.used=true;
 if(a.dice){
   for(const d of a.dice)p.dice.splice(p.dice.indexOf(d),1);
   (s.slots[a.slot]??=[]).push({id:p.id,dice:a.dice});
 }
 if(a.paths)arrive(s,p,a);
 if(a.seal!=null){
   p.seals[a.seal]++;
   if(a.slot==='improve'&&p.character===2)gain(s,p,{jade:1});
 }
 if(a.take){
   for(const c of markets)s.market[c]=s.market[c].filter(id=>!a.take.includes(id));
   s.queue.unshift({kind:'take',ids:a.take});
 }
 if(a.slot==='complete'){
   p.completed.push(a.id);p.active.splice(p.active.indexOf(a.id),1);
   if(p.character===1)gain(s,p,{jade:1});
 }
 if(a.slot==='tile')p.tiles.splice(p.tiles.indexOf(a.v),1);
 if(a.slot==='buy'){s.bought=true;gain(s,p,'blackdie')}
 if(a.slot==='reroll'||a.slot==='change'){
   const d=a.to||Math.sign(a.v)*(1+random(s,6));
   p.dice[p.dice.indexOf(a.v)]=d;
   if(!a.to){if(p.character===5)gain(s,p,isa(d));log(s,p.name+' · 새 눈 '+Math.abs(d))}
 }
 if(a.move)s.queue.unshift({kind:'move',max:a.move});
 for(const gift of (a.gifts||[]).slice().reverse())s.queue.unshift({kind:'gain',gift});
 gain(s,p,a.gift);
 s.last=a.title;
}
function choose(s,p,q,a){
 if(a.skip){log(s,p.name+' · '+a.title);return}
 if(q.kind==='pay'){execute(s,p,q.action,a.payment);return}
 log(s,p.name+' · '+(q.kind==='goal'?'비공개 목표 선택 완료':a.title));
 const v=a.v;
 switch(q.kind){
 case 'character':
   p.character=v;s.characters.splice(s.characters.indexOf(v),1);
   if(v===3){p.pos.push(0);p.goods.coins+=3}break;
 case 'goal':p.goal=v;p.goals=[];break;
 case 'black':takeBlack(s,p,v);break;
 case 'post':place(s,p,q.city,v);break;
 case 'extraPost':s.queue.push({kind:'post',city:v});break;
 case 'take':
   if(p.active.includes(v))p.active.splice(p.active.indexOf(v),1);
   else q.ids.splice(q.ids.indexOf(v),1);
   if(v<=42)s.deck.push(v);
   s.queue.unshift(q);break;
 case 'freeContract':s.market[q.city].splice(s.market[q.city].indexOf(v),1);s.queue.unshift({kind:'take',ids:[v]});break;
 default:gain(s,p,a.gift);
 }
}
function act(state,index,options=legal(state)){
 const a=options[index];
 if(!a||state.result)throw Error('선택할 수 없는 행동입니다.');
 const s=JSON.parse(JSON.stringify(state)),p=player(s),q=s.queue.shift();
 if(a.kind==='end')end(s);
 else if(q&&q.kind!=='move'||a.skip)choose(s,p,q,a);
 else{
   s.turnStart=false;
   const pays=payments(p,a.cost||{});
   if(!pays.length)throw Error('지불할 자원이 부족합니다.');
   if(pays.length>1)s.queue.unshift({kind:'pay',action:a});
   else execute(s,p,a,pays[0]);
 }
 auto(s);
 const check=validate(s);
 if(!check.ok)throw Error(check.errors.join(' · '));
 return s;
}
function validate(s){
 const errors=[];
 if(!s||s.version!==1||!Array.isArray(s.players)||!s.players[s.current])return {ok:false,errors:['저장 형식']};
 if(s.round<1||s.round>5||s.players.length<2||s.players.length>4)errors.push('라운드 또는 인원');
 for(const p of s.players){
   if(!Number.isInteger(p.score)||D.resources.some(k=>!Number.isInteger(p.goods[k])||p.goods[k]<0))errors.push('보유 자원');
   if(p.active.length>2||p.posts.length>11||uniq(p.posts).length!==p.posts.length||p.posts.some(i=>!cities[i]?.shield))errors.push('교역소 또는 계약');
   if(p.dice.some(d=>!Number.isInteger(d)||!d||Math.abs(d)>6)||p.seals.some(v=>![0,1,2].includes(v)))errors.push('주사위 또는 인장');
 }
 for(const [k,arr] of Object.entries(s.slots)){
   const ids=arr.filter(a=>a.id>=0&&a.dice.some(d=>d>0)).map(a=>a.id);
   if(k!=='bag'&&uniq(ids).length!==ids.length)errors.push('중복 배치');
   if(arr.length>(k==='khan'?4:k.startsWith('card')?1:k.startsWith('special')?2:Infinity))errors.push('행동 칸 용량');
 }
 return {ok:!errors.length,errors};
}
root.MarcoPolo2={setup,act,legal,validate,score,finalScore,payments,contractCosts,offers,at,marker,postBonus,slots,slotName,
 goalText,contractName,travelDetail,dieLabel,destinations,pendingTitles,hand,graph,routes};
})(globalThis);
