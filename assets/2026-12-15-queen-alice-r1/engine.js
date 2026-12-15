/* Queen Alice · Korean table. Values transcribed from the supplied TTS edition (May 2026).
   Numeric card ids follow the printed numbers, not the order of images on the sheets. */
(function(root) {
'use strict';
const side=['빨강','흰색','양색'],goods=['체리 케이크','버터 토스트','차'],suits=['♥ 정원','♠ 전령','♣ 쌍둥이','♦ 벽'],
  names={P:'폰',N:'나이트',B:'비숍',R:'룩',K:'킹',Q:'퀸'},grades=['기본','동','은','금'],
  flowers=['분홍','주황','노랑','파랑'],bookNames=['흰 책','초록 책','파랑 책'],pieces='PNBRKQ',
  range=n=>Array.from({length:n},(_,i)=>i), sum=a=>a.reduce((n,v)=>n+v,0), count=(a,v)=>a.filter(x=>x===v).length,
  remove=(a,v)=>{let i=a.indexOf(v);if(i<0)throw Error('대상 없음 '+v);a.splice(i,1);},
  next=(s,...tasks)=>s.q.unshift(...tasks.filter(Boolean)),task=(type,extra)=>({type,...extra}),
  log=(s,msg)=>{s.log.unshift(s.turn+' · '+s.players[s.current].name+'　'+msg);s.log.length=Math.min(100,s.log.length)},
  pick=(label,info,score,props)=>({label,info,score,...props}),skip=(label='건너뛰기')=>pick(label,'',-1,{skip:true}),
  clone=o=>JSON.parse(JSON.stringify(o)), coord=i=>'ABCDE'[i%5]+(1+Math.floor(i/5));
function rand(s){s.rng=(Math.imul(1664525,s.rng)+1013904223)>>>0;return s.rng/4294967296}
function shuffle(s,a){for(let i=a.length-1;i>0;i--){const j=Math.floor(rand(s)*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const setups=[
  'QK.NP/P.R../.P.P./..B..','Q..R./PPK.P/..B../..NP.',
  'Q..RB/PNK.P/.P.../...P.','KQNBR/.P.P./P..../....P'
];
const rowGood=[0,2,1,-1,-1,0,2,1],colSuit=[0,1,-1,2,3];
const wishes=[
 ['꺼낸 하트',2,4],['빨강·흰색 하트 쌍',5,9],['같은 꽃 한 쌍',7,12],['서로 다른 꽃 세 종류 한 벌',11,16],
 ['두 전령의 이동 칸',1,2],['두 전령이 함께 간 칸',2,4],['동·금 구간 이동 칸',2,3],['통과한 봉인',5,8],
 ['두 쌍둥이 높이 합',3,6],['두 쌍둥이 중 낮은 높이',7,12],['얻은 책 (최대 20)',1,2],['즉시·턴당 책갈피 (최대 10)',3,5],
 ['꺼낸 다이아몬드',2,4],['빨강·흰색 다이아몬드 쌍',5,9],['달걀 이하의 내 벽돌',3,5],['내 벽돌이 있는 열',3,5]
];
const effects={
 '':'없음',X:'초대 1',XX:'초대 2',a:'자원 1',k:'검은 큐브 1',f:'발자국 1',A:'앨리스 전진',C:'왕관',M:'시장 카드 또는 초대',
 g0:'케이크 1',g1:'토스트 1',g2:'차 1',b0:'검은 큐브에 케이크',b1:'검은 큐브에 토스트',b2:'검은 큐브에 차',
 m0:'미니 정원',m1:'미니 전령',m2:'미니 쌍둥이',m3:'미니 벽',d0:'케이크 1 할인',d1:'토스트 1 할인',d2:'차 1 할인',
 D1:'자원 1 할인',D2:'자원 2 할인',l1:'동 카드',l2:'은 카드',l3:'금 카드',x1:'기본·동 추가 버리기',x2:'은 이하 추가 버리기',x3:'추가 버리기',
 q1:'상대색 폰 잡기',q2:'상대색 일반 말 잡기',q3:'상대색 일반 말 잡기 · 발자국 2',
 f0:'빨강 발자국',f1:'흰 발자국',F0:'빨강 발자국 2',F1:'흰 발자국 2',F:'발자국 2',o:'반대색 발자국',O:'반대색 발자국 2',
 bw:'흰 책',bg:'초록 책',bb:'파랑 책',ba:'책 선택',bwg:'흰색/초록 책',bgb:'초록/파랑 책'
};
function desc(x){if(!x)return '없음';return x.split(' ').map(v=>effects[v]??(v[0]==='t'?'시간 '+v.slice(1):v[0]==='p'?v.slice(1)+'점':v)).join(' · ')}
function card(id){
 const tier=id>0?Math.ceil(id/30):0,i=tier?(id-1)%30:-id,j=i%6;
 const kind=tier?pieces[Math.floor(i/6)+(i>=27?1:0)]:'PPNNQBBRRK'[i];
 const color=!tier?[1,0,1,0,2,1,0,1,0,2][i]:i>=24?[1,0,2][i%3]:j<(4-tier)?1:j<2*(4-tier)?0:2;
 let play='',discard='t1',bonus=kind==='K'||kind==='Q'?2:1;
 if(!tier){if(kind==='K')discard='l1';if(kind==='Q')discard='X'}
 else {
   const resource='g'+[1,0,2][i%3],r=color===2?'2':String(color);
   const pattern=tier===1?resource:color===2?'g2':'g'+(1-color);
   bonus=i>=24?(color===2?2*tier+2:tier===3?(kind==='K'?'acquired':'invited'):2*tier+1):tier===1?2:color===2?2*tier:'match';
   switch(kind){
     case 'P':play=['','X','g'+r+' X','a X'][tier];discard=['',resource,color===2?'f':'f'+(1-color),color===2?'F':'F'+(1-color)][tier];break;
     case 'N':play='t'+tier;discard=tier===1?resource:'t'+(tier+1);break;
     case 'B':play='p'+2*tier;discard=tier===1?resource:pattern+' p'+(2*tier-2);break;
     case 'R':play=tier===1?'d'+(j%3===2?2:color):'D'+(tier-1);discard=['',resource,'a','b'+(color===2?2:1-color)][tier];break;
     case 'K':play='x'+tier;discard=['','l1','l1 t1','l2 t1'][tier];break;
     case 'Q':play='q'+tier;discard=['','X','X t1','XX'][tier];break;
   }
 }
 const invite=typeof bonus==='number'?bonus+'점':bonus==='match'?(tier===3?'같은 종류':'같은 색·종류')+'당 2점':bonus==='acquired'?'얻은 시장 카드당 1점':'초대당 1점';
 return {id,tier,color,kind,play,discard,bonus,invite,name:grades[tier]+(tier?' '+id:'')+' '+side[color]+' '+names[kind]};
}
const trainTimes=[3,3,3,3,3,3,3,3,4,1,4,2,2,3,5,4],trainRewards=['카드 획득','초대','잡기','구출','노랑 꽃','주황 꽃','분홍 꽃','파랑 꽃','동 카드','금 카드','초대','은 카드','검은 큐브','동 카드','시간','발자국'];
function trainText(i,c){
 return [i<4?'쌍둥이 1층 · '+trainRewards[i]+' 책갈피':i<8?'정원 · '+trainRewards[i]:i<12?'전령 '+[2,1,3,2][i-8]+'칸 · '+trainRewards[i]:'벽 '+[3,2,1,4][i-12]+'열 · '+trainRewards[i],
 '시간 '+trainTimes[i]+(i===9?'':' · '+goods[1-c]+' 1')+(i===12?' · '+goods[1-c]+' 1 추가':i===14?' · 시간 2 추가':i===15?' · '+side[1-c]+' 발자국 1 추가':'')];
}
const markNames=['빨강 발자국 3','빨강 발자국 2','빨강 발자국 2','빨강 발자국 1','흰 발자국 3','흰 발자국 2','흰 발자국 2','흰 발자국 1',
 ...Array(3).fill('미니 벽'),...Array(3).fill('미니 정원'),...Array(6).fill('시간 2'),
 '검은 큐브 획득','시장 카드 획득','카드 초대','말 잡기','말 구출','앨리스 전진',
 '♠ 케이크/토스트','♦ 케이크/토스트','♥ 케이크/토스트','♠ 차','♦ 차','♥ 차',
 '빨강 발자국당 2점','흰색 발자국당 2점','흰 초대당 2점','빨강 초대당 2점','동·은 카드당 2점','금 카드당 4점',
 '흰 앨리스 전진당 8점','빨강 앨리스 전진당 8점','검은 큐브당 6점','남은 시간당 3점'];
function markCost(id){return id<8?'00':id<14?'001':id<20?'**':id<26?'01':id<32?'011':id<38?'02':'022'}
function markText(i){return markNames[i]+(i<20?' · 즉시':i<26?' 시 시간 +'+[2,2,2,1,1,3][i-20]:i<32?' 1 할인':' · 종료')}
const marksSuit=[1,3,0,1,3,0];
// Garden zones clockwise. Each side has its own gardener. The inner flowers are absent at two players.
const gardenBonus=[['XX o','O o','b1 o','t2 o'],['b0 o','t2 o','XX o','O o']];
const gardenFlowers=[[[1,2,3,0],[2,0,1,3],[0,3,2,1],[3,1,0,2]],[[0,3,2,1],[3,1,0,2],[1,2,3,0],[2,0,1,3]]];
const heartCost=[1,2,2,2,3],heartReward=c=>['g'+(1-c),'l2','A',c?'m1':'m2','C'];
const brickReward=c=>['b'+(1-c),'l1','o','t2','XX'];
// Wall columns are counted from the egg outward, rows bottom to top.
const wallRewards=[['g@','l1','b@','O'],['b2','O','X','b@ g2'],['O','b2','t3','l2'],['g@ g2','l3','O o','b@ t2'],['p8','O o','p10','O O']];
const wallCost=[1,2,2,3,4];
function wallReward(c,r,k){return wallRewards[r][k].replace('@',1-c)}
const heights=[0,1,1,2,2,2,2,2,3,3,3,3,3,3,4];
const treeRewards=['','bw bw','ba','ba','bg t2','bwg bw','bb g2','ba','bgb XX','bwg b2','bgb t3','bwg l2','ba f','ba f','ba p6 ba'];
// Edges [destination, matching resource, tea, black arrow].
const paths=[
 [[1,1,0,1]],[[2,0,1,1],[4,2,0],[6,2,0]],[[5,0,1,1]],
 [[8,0,1,1]],[[3,0,1,1],[8,3,0],[9,3,0]],[[4,0,1,1],[6,0,1,1],[9,3,0],[10,3,0]],
 [[7,0,1,1],[10,3,0],[11,3,0]],[[11,0,1,1]],
 [[9,0,2,1],[12,0,1,1],[14,4,0]],[[12,0,1,1],[14,4,0]],[[13,0,1,1],[14,4,0]],[[10,0,2,1],[13,0,1,1],[14,4,0]],[[14,0,2,1]],[[14,0,2,1]],[]];
function edges(c,x){return x?paths[x]:[...paths[0],[c?6:4,3,0]]}
const messenger=[[],['g@'],['p3','o'],['o','l1'],['t2'],['p5','b@'],['O'],['l2'],['b2'],['t3','l3'],['l3','t3'],['b2'],['C']];
function level(i){return i<4?1:i<8?2:3}
function msgReward(c,i,k){return messenger[i][k].replace('@',1-c)}
function wishCount(s,p,id){
 let h=p.heart,d=p.bricks.map(x=>x.length),m=p.msg,t=p.tree.map(i=>heights[i]);
 let mine=s.wall.flatMap((rows,c)=>rows.map((a,r)=>a.map((v,k)=>v===p.id?{c,r,k}:null))).flat().filter(Boolean);
 switch(id){
 case 0:return sum(h);case 1:return Math.min(...h);case 2:return sum(p.flowers.map(n=>n>>1));case 3:{let a=p.flowers.slice(),n=0;while(a.filter(v=>v).length>=3){a.sort((a,b)=>b-a);for(let j=0;j<3;j++)a[j]--;n++}return n}
 case 4:return sum(m);case 5:return Math.min(...m);case 6:return sum(m.map(n=>Math.min(n,3)+Math.max(0,n-7)));case 7:return sum(m.map(n=>[4,8,12].filter(i=>n>=i).length));
 case 8:return sum(t);case 9:return Math.min(...t);case 10:return Math.min(20,p.earnedBooks);case 11:return Math.min(10,p.marks.filter(i=>i<32).length);
 case 12:return sum(d);case 13:return Math.min(...d);case 14:return mine.filter(o=>o.r<=egg(s,o.c)).length;case 15:return new Set(mine.map(o=>o.c*4+o.k)).size;
 }}
function wishPoints(s,p,id,platinum=false){return wishCount(s,p,id)*wishes[id][platinum?2:1]}
const egg=(s,c)=>{const row=s.wall[c].findIndex(r=>r.includes(null));return row<0?5:row};
function invitation(p,id){
 const a=card(id),b=a.bonus;if(typeof b==='number')return b;
 if(b==='acquired')return p.got.length;if(b==='invited')return p.invited.length;
 return 2*p.invited.map(card).filter(x=>x.kind===a.kind&&(a.tier===3||x.color===2||x.color===a.color)).length
}
function score(s,p){
 const leading=s.alice[0]===s.alice[1]?-1:s.alice[0]>s.alice[1]?0:1;
 const crown=(leading<0?sum(p.crowns):p.crowns[leading])*8;
 const wish=sum(p.cat.map((v,c)=>s.wishes.slice(2*c,2*c+2).map(id=>wishPoints(s,p,id,c===leading)).sort((a,b)=>b-a).slice(0,v>=10?2:v>=6?1:0).reduce((a,b)=>a+b,0)));
 const invited=sum(p.invited.map(id=>invitation(p,id)));
 let marks=0,solo=0;
 if(p.dinah){
   const [perm,end,fl,b,si,g]=[[3,5,3,0,1,2],[4,8,4,1,2,4],[5,9,5,1,3,5],[6,10,6,1,3,5]][s.difficulty];
   marks=sum(p.marks.map(i=>i<20?0:markCost(i).length===3?end:perm));solo=sum(p.flowers)*fl+sum(p.hand.map(id=>[0,b,si,g][card(id).tier]));
 } else for(let i of p.marks){
   if(i<32)continue;
   const ac=t=>p.got.filter(id=>card(id).tier===t).length;
   const n=[p.cat[0],p.cat[1],... [1,0].map(c=>p.invited.filter(id=>card(id).color!==1-c).length),ac(1)+ac(2),ac(3),p.advance[1],p.advance[0],p.black,p.time][i-32];
   marks+=Math.min(n,[10,10,10,10,10,5,4,4,5,10][i-32])*[2,2,2,2,2,4,8,8,6,3][i-32]
 }
 return {id:p.id,base:p.vp,crown,wish,invited,marks,solo,total:p.vp+crown+wish+invited+marks+solo}
}

function player(id,ai,dinah){
 return {id,name:dinah?'디나':id?'AI '+id:'나',isAI:ai,dinah,vp:0,time:0,res:[0,0,0],black:0,hand:[],deck:[],discard:[],invited:[],got:[],
  cat:[0,0],crowns:[0,0],advance:[0,0],flowers:[0,0,0,0],marks:[],books:[0,0,0],earnedBooks:0,heart:[0,0],bricks:[[],[]],tree:[0,0],msg:[0,0],turns:0}
}
function newGame({players=3,seed=Date.now(),difficulty=1,first=0}={}){
 const solo=players===1,n=Math.max(2,players);
 const s={version:1,seed,rng:seed>>>0,solo,difficulty,round:1,turn:1,current:solo?0:first,first:solo?0:first,phase:'setup',q:[],log:[],
 players:range(n).map(i=>player(i,i>0,solo&&i===1)),crowns:n+4,alice:[0,0],path:n===2?[0,8,8,8,7,7,6,6]:[0,8,8,8,8,7,7,7,7,6,6,6],
 blocked:[[],[]],wishAt:n===2?[3,5]:[4,8],seals:[[],[]],board:[],wall:[],garden:[],gardener:[-1,-1],whiteBooks:[4,5,6,8,9,10,11,14],
 marks:range(42).filter(i=>n>2||![0,4].includes(i)),flowerStock:[8,8,8,8],
 market:[],stocks:[],dinahDeck:[],dinahUsed:[],botRow:0,botSide:0,botBlack:0,flags:[],result:null};
 const trains=shuffle(s,range(16));
 s.wishes=shuffle(s,range(4).map(i=>4*i+Math.floor(rand(s)*4)));
 s.layout=Math.floor(rand(s)*4);
 let initial=setups[s.layout].replaceAll('/','');
 s.board=[...initial,...[...initial].reverse()].map((ch,i)=>ch==='.'?null:(i<20?'1':'0')+ch);
 for(const p of s.players){
   if(!p.dinah){p.deck=shuffle(s,range(10).map(i=>-i));p.hand=p.deck.splice(0,3)}
   p.trains=trains.splice(0,2);
 }
 for(let i=0;i<3;i++){
   const deck=shuffle(s,range(30).map(n=>30*i+n+1));s.market.push(deck.splice(0,3));s.stocks.push(deck)
 }
 for(let c=0;c<2;c++){
   if(n===3)s.blocked[c].push(5,9);
   s.garden.push(gardenFlowers[c].map((zone,i)=>[...zone.slice(0,n===2?2:4).map((v,k)=>n===3&&k===2?null:v),n===2&&gardenBonus[c][i]==='O o'?'O':gardenBonus[c][i]]));
   s.wall.push(range(5).map(r=>range(4).map(k=>{
     const mask=n===2?['1010','1101','0010','0110','1001']:n===3?['1010','1111','1010','1111','1101']:null;
     return mask&&mask[r][k]==='0'?-1:null
   })));
 }
 s.q=[task('train')];return s
}
const enemy=(b,c)=>b&&+b[0]!==c;
function destinations(board,from){
 const b=board[from],kind=b[1],c=+b[0],x=from%5,y=Math.floor(from/5),out=[];
 for(let dx=-2;dx<=2;dx++)for(let dy=-2;dy<=2;dy++){
   const d=Math.abs(dx)+Math.abs(dy);
   if(!d)continue;
   if(kind==='N'){if(Math.abs(dx*dy)!==2)continue}
   else if(Math.max(Math.abs(dx),Math.abs(dy))!==1||kind==='P'&&dy!==(c?1:-1)||kind==='B'&&d!==2||kind==='R'&&d!==1)continue;
   for(let k=1;k<8;k++){
     const a=x+k*dx,r=y+k*dy,i=r*5+a;if(a<0||a>4||r<0||r>7)break;
     const o=board[i];if(kind==='P'&&!!dx!==!!o)break;
     if(!o||enemy(o,c))out.push(i);
     if(o||'PNK'.includes(kind))break
   }
 }
 return out.length?out:[from]
}
function moves(s,c,kind,spawn=false){
 const code=c+kind,out=[],free=range(40).filter(i=>!s.board[i]),zone=free.filter(i=>c?i<15:i>=25);
 function add(from,to){
   let target=from===to?null:s.board[to],k=target?.[1],col=colSuit[to%5],row=rowGood[Math.floor(to/5)],p=s.players[s.current];
   const a=col<0||s.king?'자유':suits[col],promo=kind==='P'&&Math.floor(to/5)===(c?7:0);
   let value=(k?('KQ'.includes(k)?8:k==='P'?3:5):0)+(promo?5:0)+(col===1?1:0)+(row===c||row<0?1:0);
   if(col===0&&p.heart[c]===5||col===2&&p.tree[c]===14||col===3&&p.bricks[c].length===5||col===1&&p.msg[c]===12)value-=6;
   out.push(pick(side[c]+' '+names[kind]+' '+(spawn?'재배치':from<0?'구출':from===to?'제자리':coord(from))+' → '+coord(to),
     (k?names[k]+' 잡기 · ':'')+(promo?'발자국 +1 · 재배치':(row<0?'자원 선택':goods[row])+' → '+a+(col<0&&!s.king&&!p.flowers[0]?' (자원 1)':'')),value,{c,kind,from,to,promo}))
 }
 if(!spawn)s.board.forEach((v,i)=>{if(v===code)destinations(s.board,i).forEach(j=>add(i,j))});
 if(spawn||s.jail?.[code]?.length)(zone.length?zone:free).forEach(j=>add(-1,j));
 return out
}
function gainTime(s,p,n){if(p.dinah){p.vp+=n*[1,2,2,3][s.difficulty];return}p.vp+=Math.max(0,p.time+n-10);p.time=Math.min(10,p.time+n)}
function trigger(s,p,id){
 if(p.dinah||!p.marks.includes(id)||s.flags.includes(id))return;
 s.flags.push(id);gainTime(s,p,[2,2,2,1,1,3][id-20])
}
function botResource(s,p,g){
 if(g!==2&&g!==s.botSide){s.botSide=g;return}
 if(s.botRow===4){p.vp+=4;return}
 s.botRow++;
 if(s.difficulty>=2&&s.botRow>=2)cat(s,p,s.botSide,1)
}
function putGood(s,p,g){
 if(p.dinah){botResource(s,p,g);return}
 if(sum(p.res)>=3+p.black)next(s,task('replace',{g}));else p.res[g]++
}
function cube(s,p,g){
 trigger(s,p,20);
 if(p.dinah){
   if(++s.botBlack>6){s.botBlack=0;p.vp+=6}
   if([2,4,6].includes(s.botBlack)){botResource(s,p,2);next(s,task('buy',{level:s.botBlack/2}))}
 }else if(p.black<5)p.black++;
 putGood(s,p,g)
}
function cat(s,p,c,n){
 for(let i=0;i<n;i++){
   if(p.cat[c]>=12){p.vp+=3;continue}
   const k=++p.cat[c];
   if(k===1||k===5||k===11)gainTime(s,p,k===1?1:k===5?2:3);
   if(k===3)putGood(s,p,1-c);
   if(k===7)putGood(s,p,2);
   if(k===9)cube(s,p,2);
   if(k===12)p.vp+=3
 }
}
function advance(s,p,c,crown=false){
 const end=s.path.length-1,occupied=s.blocked[c];let pos=s.alice[c]+1;
 while(pos<end&&(occupied.includes(pos)||crown&&s.wishAt.includes(pos)))pos++;
 if(crown){
   p.crowns[c]++;
   if(s.crowns&&pos<end){occupied.push(pos);p.vp+=s.path[pos]*2}else p.vp+=10;
   s.crowns=Math.max(0,s.crowns-1)
 }else {
   p.advance[c]++;trigger(s,p,25);
   if(pos>=end&&s.alice.includes(end)){p.vp+=5;s.crowns=Math.max(0,s.crowns-1);return}
   s.alice[c]=pos;p.vp+=s.path[pos];
   const i=s.wishAt.indexOf(pos);
   if(i>=0||pos===end)s.crowns=Math.max(0,s.crowns-1);
   if(i>=0)(s.pending??=[]).push(s.wishes[c*2+i])
 }
 log(s,side[c]+(crown?' 왕관 획득':' 앨리스 '+pos+'칸')+' · 남은 왕관 '+s.crowns)
}
function capture(s,p,i){
 let code=s.board[i],c=+code[0],kind=code[1];s.board[i]=null;s.jail??={};(s.jail[code]??=[]).push(p.id);
 gainTime(s,p,1);trigger(s,p,23);
 if(kind!=='P')putGood(s,p,1-c);
 if('KQ'.includes(kind))cat(s,p,c,1)
}
function fillMarket(s){s.market.forEach((a,i)=>{const list=a.filter(Boolean);while(list.length<3)list.push(s.stocks[i].shift()||null);s.market[i]=list})}
function acquire(s,p,i,k){
 let id=s.market[i][k];if(!id)return;
 s.market[i][k]=null;p.hand.push(id);p.got.push(id);trigger(s,p,21);
 log(s,card(id).name+' 획득')
}
function train(s,p,i,c){
 const r=1-c;
 gainTime(s,p,trainTimes[i]);if(p.dinah)s.botSide=r;else if(i!==9)p.res[r]++;
 const take=lv=>{let k=s.market[lv].findIndex(Boolean);if(k>=0)acquire(s,p,lv,k)};
 if(i<4){p.tree[c]=1;p.marks.push(i+21);remove(s.marks,i+21);p.earnedBooks+=2}
 else if(i<8){
   const f=[2,1,0,3][i-4];p.heart[c]=1;p.flowers[f]++;s.flowerStock[f]--;
   const j=s.garden[c].findIndex(a=>a.includes(f));s.garden[c][j][s.garden[c][j].indexOf(f)]=null
 }else if(i<12){
   p.msg[c]=[2,1,3,2][i-8];if(i===10)next(s,task('invite'));else take([0,2,-1,1][i-8])
 }else{
   const k=[2,1,0,3][i-12],row=s.wall[c].find(a=>a[k]===null);
   if(row)row[k]=p.id;
   p.bricks[c].push([0,1,3,2][i-12]);
   if(i===12)cube(s,p,r);if(i===13)take(0);if(i===14)gainTime(s,p,2);if(i===15)p.cat[r]++
 }
}
function rest(s,p){
 if(!p.dinah){
   const max=p.flowers[2]?5:3;
   if(p.hand.length>max){next(s,task('trim'),task('rest'));return}
   while(p.hand.length<max){
     if(!p.deck.length){p.deck=shuffle(s,p.discard);p.discard=[]}
     if(!p.deck.length)break;
     p.hand.push(p.deck.shift())
   }
 }
 fillMarket(s);
 for(const id of s.pending||[]){
   const awards=s.players.map(v=>wishPoints(s,v,id));awards.forEach((n,i)=>s.players[i].vp+=n);
   log(s,'소원 · '+wishes[id][0]+' · '+awards.map((v,i)=>s.players[i].name+' +'+v).join(' / '))
 }
 p.turns++;s.pending=[];s.flags=[];s.discount=null;s.king=false;s.active=null;s.q=[];
 const turn=(s.current+1)%s.players.length;
 if(turn===s.first&&!s.crowns){
   const rows=s.players.map(x=>score(s,x)),best=Math.max(...rows.map(x=>x.total));
   s.result={rows,winners:rows.filter(x=>x.total===best).map(x=>x.id)};s.phase='finished';return
 }
 s.current=turn;s.turn++;if(turn===s.first)s.round++;
 next(s,task(s.players[turn].dinah?'dinah':'discard'))
}
// Payment plans account for time, unassigned black cubes and single-use discounts.
function payment(p,s,c,v,t,wild,action,repeat){
 if(p.dinah)return [{res:[0,0,0],time:0,black:0,used:[],cost:0}];
 let d=[0,0,0];d[c]=v;d[2]=t;
 const used=[];
 p.marks.forEach(id=>{if(id>=26&&id<32&&!s.flags.includes(id)&&marksSuit[id-26]===action){
   const i=id>=29?2:c;if(d[i]){d[i]--;used.push(id)}
 }});
 const dis=repeat?null:s.discount;
 if(dis&&dis[0]==='d'){let j=+dis[1];if(d[j])d[j]--}
 const free=repeat?(p.flowers[1]>=2?1:0):dis?.startsWith('D')?+dis[1]:0;
 const plans=[],seen=new Set(),time=p.flowers[3]?2:3;
 // The TTS draft (p. 10) permits time even with goods on hand. Only cubes
 // already free before this payment can be returned to the locked stock.
 const available=Math.min(p.black,3+p.black-sum(p.res));
 const repeatTime=repeat?(p.flowers[1]?5:6):0;
 for(let n=0;n<=Math.min(free,d[c]);n++){
   const a=d.slice();a[c]-=n;a[2]=Math.max(0,a[2]-free+n);
   if(sum(a)!==Math.max(0,sum(d)-free))continue;
   for(const g of wild?[0,1,2]:[-1]){
     let r=a.slice();if(g>=0)r[g]++;
     const max=r.map((v,i)=>Math.min(v,p.res[i])),total=sum(r);
     for(let cake=max[0];cake>=0;cake--)for(let toast=max[1];toast>=0;toast--)for(let tea=max[2];tea>=0;tea--){
       const need=total-cake-toast-tea;
       for(let black=0;black<=Math.min(need,available);black++){
         const costTime=(need-black)*time+repeatTime;
         if(costTime>p.time)continue;
         const key=[cake,toast,tea,black,costTime].join(',');
         if(seen.has(key))continue;
         seen.add(key);
         plans.push({res:[cake,toast,tea],time:costTime,black,used,cost:total+black*.25+repeatTime/time})
       }
     }
   }
 }
 return plans.sort((a,b)=>a.cost-b.cost||a.time-b.time)
}
function costText(z){return [...z.res.map((v,i)=>v?goods[i]+' '+v:''),z.black?'검은 큐브 '+z.black:'',z.time?'시간 '+z.time:''].filter(Boolean).join(' · ')||'무료'}
function pay(s,p,z){p.res=p.res.map((v,i)=>v-z.res[i]);p.time-=z.time;p.black-=z.black;s.flags.push(...z.used)}
function actionList(s,p,q){
 const {c,mini,repeat}=q,out=[];
 const add=(a,v,t,label,info,rank,extra)=>{
   const plans=payment(p,s,c,mini?0:v,mini?0:t,q.wild&&!p.flowers[0],a,repeat);
   if(!plans.length)return;
   out.push(pick((q.suit<0?suits[a]+' · ':'')+label, (p.dinah?'':costText(plans[0])+' → ')+info,rank-plans[0].cost*.6,{a,c,plans,...extra}))
 };
 const has=a=>q.suit===a||q.suit<0;
 if(has(0)&&p.heart[c]<5){
   let h=p.heart[c],bonus=heartReward(c)[h];
   if(mini)add(0,0,0,'하트 제거',desc(bonus),5+h,{zone:-1});
   else s.garden[c].forEach((zone,j)=>zone.forEach((f,k)=>{
     if(f===null||typeof f==='number'&&!s.flowerStock[f])return;
     const g=s.gardener[c],dist=Math.abs(g-j);
     add(0,heartCost[h],g===-1?0:Math.min(dist,4-dist),['북','동','남','서'][j]+' · '+(typeof f==='number'?flowers[f]+' 꽃':desc(f)),
       '하트 '+(h+1)+' · '+desc(bonus),[6,8,16,11,25][h]+(typeof f==='number'&&p.flowers[f]<2?3:0),{zone:j,slot:k,f})
   }))
 }
 if(has(1)){
   const pos=p.msg[c];
   for(let i=pos+1;i<=Math.min(12,pos+(mini?1:3));i++){
     const n=i-pos;
     messenger[i].forEach((_,k)=>{
       if((i===3||i===10)&&i===pos+1&&p.branch?.[c]!=null&&p.branch[c]!==k)return;
       const gains=[msgReward(c,i,k)];
       const seal=[4,8,12].find(l=>l>pos&&l<=i);
       if(seal)gains.push(seal===4?s.seals[c].includes(4)?'p3':'p6':seal===8?s.seals[c].includes(8)?'A':'A p4':s.seals[c].includes(12)?'O':'O o');
       if(pos<10&&i>=10)gains.push(pos===9?(p.branch?.[c]?'m2':'m3'):k?'m2':'m3');
       add(1,Math.min(n,2),n===3?1:0,n+'칸 → '+i+'번 · '+grades[level(i)],desc(gains.join(' '))+' · 획득/초대',5+n*2+level(i)+(seal?6:0)+(i===12?10:0),{dest:i,k,seal,gains})
     })
   }
 }
 if(has(2)){
   const x=p.tree[c];
   for(const [dest,v,t,black] of edges(c,x)){
     if(mini&&!black)continue;
     const h=heights[dest],first=s.whiteBooks.includes(dest),reward=treeRewards[dest].split(' ');
     if(first)reward[1]='bw';
     if(h>=3&&heights[x]<3)reward.push('A');if(h===4)reward.push('C');
     add(2,v,t,h+'층 · '+dest+'번',desc(reward.join(' ')),6+(first?2:0)+(h-heights[x])*5+(h===4?9:0),{dest,reward,first,black})
   }
 }
 if(has(3)&&p.bricks[c].length<5){
   const h=p.bricks[c].length;
   if(mini)add(3,0,0,'다이아몬드 제거','개인판 보상 선택',6+h,{k:-1});
   else for(let k=0;k<4;k++){
     const r=s.wall[c].findIndex(a=>a[k]===null);if(r<0)continue;
     const pts=r===egg(s,c)?(s.wall[c][r].filter(x=>x===null).length===1?4:2):0;
     const rew=wallReward(c,r,k);
     add(3,wallCost[r],k>1?1:0,(k+1)+'열 '+(r+1)+'층',desc(rew)+(pts?' · +'+pts+'점':'')+' · 개인판 보상'+(h>=2?' · '+desc(['A',c?'m0':'m1','C'][h-2]):''),
       [7,8,17,11,25][h]+pts+(rew[0]==='p'?+rew.slice(1):0),{k,r,pts,rew})
   }
 }
 return out
}

function effect(s,c,str){
 const items=str.split(' ').filter(Boolean);
 if(items.length)next(s,items.length===1?task('gain',{c,x:items[0]}):task('order',{c,items}))
}
function gain(s,p,c,x){
 const v=+x.slice(1);
 if(x[0]==='t')gainTime(s,p,v);
 else if(x[0]==='p')p.vp+=v;
 else if(x[0]==='g')putGood(s,p,v);
 else if(/^b\d/.test(x))cube(s,p,v);
 else if(x[0]==='b'){
   if(!p.dinah){const list=({ba:'012',bwg:'01',bgb:'12',bg:'1',bw:'0',bb:'2'})[x];
     if(list.length===1){p.books[+list]++;p.earnedBooks++}else next(s,task('book',{list}))}
 }
 else if(x==='a')next(s,task('resource'));
 else if(x==='X'||x==='XX')next(s,...range(x.length).map(()=>task('invite')));
 else if(x==='A')advance(s,p,c);
 else if(x==='C')advance(s,p,c,true);
 else if(x[0]==='l')next(s,task('buy',{level:v}));
 else if(x[0]==='m')next(s,task('mini',{suit:v,preferred:1-c}));
 else if('oO'.includes(x))cat(s,p,1-c,x==='o'?1:2);
 else if('fF'.includes(x[0])){
   const n=x[0]==='F'?2:1;
   if(x.length===1)next(s,task('paw',{n}));else cat(s,p,v,n)
 }else if(x[0]==='x'){s.king=true;next(s,task('extra',{tier:v}))}
 else if(x[0]==='q')next(s,task('queen',{c,tier:v}));
 else if('dD'.includes(x[0]))s.discount=x;
 else throw Error('효과 '+x)
}
function canInvite(p){return p.deck.length+p.hand.length+p.discard.length>3}
function invite(s,p,id){
 remove(p.hand.includes(id)?p.hand:p.discard,id);p.invited.push(id);trigger(s,p,22);
 log(s,card(id).name+' 초대')
}
function chooseMark(p,s){
 const out=[],seen=new Set();
 for(const id of s.marks){
   const cost=markCost(id),n=markText(id);if(seen.has(n)||p.dinah&&id<20&&id>=14&&s.marks.some(x=>x<14))continue;
   seen.add(n);
   const patterns=cost==='**'?['00','01','02','11','12','22']:[cost];
   for(const a of patterns){
     const units=range(3).map(i=>count([...a],String(i)));
     if(p.dinah&&a!==patterns[0])continue;
     if(!p.dinah&&units.some((u,i)=>u>p.books[i]))continue;
     const info=units.map((u,i)=>u?bookNames[i]+' '+u:'').filter(Boolean).join(' · ');
     out.push(pick(n,info,id>=32?13+cost.length:id<8?8-(id%4):id<14?8:id<20?1:5,{id,units}))
   }
 }
 return out
}
function mark(s,p,id,units,c){
 remove(s.marks,id);p.marks.push(id);
 if(!p.dinah)p.books=p.books.map((v,i)=>v-units[i]);
 if(id<8)cat(s,p,id<4?0:1,[3,2,2,1][id%4]);
 else if(id<14)gain(s,p,c,id<11?'m3':'m0');
 else if(id<20)gainTime(s,p,2)
}
function perform(s,p,o,q){
 const {c,a}=o;
 if(!q.mini&&!q.repeat&&!p.dinah)next(s,task('action',{c,suit:a,repeat:true}));
 const rewards=[];
 if(a===0){
   const h=p.heart[c]++;
   if(o.zone>=0){
     const arr=s.garden[c][o.zone];arr[o.slot]=null;
     s.gardener[c]=arr.some(v=>v!==null)?o.zone:-1;
     if(typeof o.f==='number'){p.flowers[o.f]++;s.flowerStock[o.f]--}else rewards.push(o.f)
   }
   rewards.push(p.dinah&&h<2?(h?'o':'g'+(1-c)):heartReward(c)[h])
 }else if(a===1){
   p.msg[c]=o.dest;p.branch??=[null,null];p.branch[c]=o.k;
   if(o.seal&&!s.seals[c].includes(o.seal))s.seals[c].push(o.seal);
   rewards.push(...o.gains);
   if(p.dinah){
     if(!q.mini&&q.botInvite&&p.hand.length)invite(s,p,p.hand[p.hand.length-1]);
     else next(s,task('buy',{level:level(o.dest)}))
   }else next(s,task('buy',{level:level(o.dest),orInvite:true}))
 }else if(a===2){
   p.tree[c]=o.dest;if(o.first)remove(s.whiteBooks,o.dest);
   rewards.push(...o.reward);next(s,task('mark',{c}))
 }else{
   if(o.k>=0){s.wall[c][o.r][o.k]=p.id;p.vp+=o.pts;rewards.push(o.rew)}
   const h=p.bricks[c].length;
   if(h>=2)rewards.push(['A',c?'m0':'m1','C'][h-2]);
   next(s,task('brick',{c,rewards}));return
 }
 effect(s,c,rewards.join(' '))
}
function buyChoices(s,p,q){
 const out=[];
 for(let i=0;i<3;i++){
   let shift=q.level-1-i;
   if(shift&&p.flowers[2]<2||p.time+shift<0)continue;
   s.market[i].forEach((id,k)=>{
     if(!id||p.dinah&&k!==s.market[i].findIndex(Boolean))return;
     const a=card(id),available=Math.min(10,p.time+shift);
     if(p.dinah){out.push(pick(a.name,'',5,{i,k}));return}
     if(k===1&&!available)return;
     let plans=k===2?payment({...p,time:available}, {...s,discount:null},0,0,0,true,-1,false):[{time:k,res:[0,0,0],black:0,used:[],cost:k}];
     if(!plans.length)return;
     out.push(pick(a.name,(shift?'등급 변경 시간 '+(shift>0?'+':'')+shift+' · ':'')+costText(plans[0])+' · 내기 '+desc(a.play)+' / 버리기 '+desc(a.discard)+' / 초대 '+a.invite,
        5+a.tier*1.6-plans[0].cost+(a.kind==='N'?1:0)+shift*.3,{i,k,id,shift,plans}))
   })
 }
 if(q.orInvite&&canInvite(p))out.push(pick('대신 초대','손패나 버린 카드에서 선택',p.got.length>5?7:3,{invite:true}));
 return out
}
function legal(s){
 const q=s.q[0],p=s.players[s.current];if(!q)return [];
 let out=[];
 switch(q.type){
 case 'train':return p.trains.flatMap(i=>[0,1].map(c=>{
   const [label,info]=trainText(i,c);return pick(side[c]+' · '+label,info,[5,6,7,4,8,7,7,7,6,6,4,6,7,6,6,5][i],{i,c})
 }));
 case 'play':case 'discard':case 'extra':case 'trim':{
   for(const id of p.hand){
     const a=card(id);if(q.type==='extra'&&a.tier>q.tier)continue;
     const play=q.type==='play';
     let rank=a.tier*2+(a.kind==='K'?2:0)+(a.kind==='Q'?1:0);
     if(play){
       for(let c of a.color===2?[0,1]:[a.color]){
         const opts=moves(s,c,a.kind);
         if(opts.length)out.push(pick(a.name+(a.color===2?' → '+side[c]:''),'내기 '+desc(a.play)+' · 이동 '+opts.length+'가지',rank+Math.max(...opts.map(v=>v.score)),{id,c}))
       }
     }else out.push(pick(a.name,q.type==='trim'?'보상 없이 버리기':'버리기 '+desc(a.discard)+' · 내기 '+desc(a.play),q.type==='trim'?-rank: (a.kind==='N'&&a.tier?5:2)+a.tier*.3-(a.kind==='K'?1:0),{id}))
   }
   if(q.type==='extra')out.push(skip());
   return out
 }
 case 'move':case 'spawn':return moves(s,q.c,q.kind,q.type==='spawn');
 case 'resource':return goods.map((g,i)=>pick(g+' +1','',3-p.res[i]+(q.c===i?1:0),{i}));
 case 'replace':return p.res.flatMap((n,i)=>n&&q.g!==i?[pick(goods[i]+' → '+goods[q.g],'저장 공간 교체',n-p.res[q.g],{i})]:[]).concat(skip('기존 자원 유지'));
 case 'paw':return side.slice(0,2).map((v,i)=>pick(v+' 발자국 +'+q.n,'현재 '+p.cat[i]+'칸',p.cat[i]===5||p.cat[i]===9?8:4-p.cat[i]*.2,{i}));
 case 'order':return [...new Set(q.items)].map(x=>pick(desc(x),'먼저 받기',x[0]==='m'?1:x==='A'?2:3,{x}));
 case 'queen':{
   s.board.forEach((v,i)=>{if(enemy(v,q.c)&&(q.tier===1?v[1]==='P':!'KQ'.includes(v[1])))out.push(pick(coord(i)+' '+names[v[1]]+' 잡기','카드 보너스',v[1]==='P'?1:3,{i}))});
   return out.concat(skip())
 }
 case 'action':return actionList(s,p,q).concat(skip(q.repeat?'반복하지 않고 휴식':'행동 생략 · 시간 +2'));
 case 'mini':return [0,1].flatMap(c=>actionList(s,p,{...q,c,mini:true}).map(o=>({...o,label:side[c]+' · '+o.label}))).concat(skip());
 case 'pay':return q.o.plans.map((z,i)=>pick(costText(z),q.o.label,5-z.cost,{i}));
 case 'brick':return brickReward(q.c).flatMap((x,i)=>p.bricks[q.c].includes(i)?[]:[pick(desc(x),'개인판 '+(i+1)+'번 보상',[5,6,4,4,3][i],{i,x})]);
 case 'book':return [...q.list].map(k=>pick(bookNames[k]+' +1','보유 '+p.books[k],+k===0&&p.books[0]===0?6:+k===2?5:3,{i:+k}));
 case 'mark':return chooseMark(p,s).concat(skip('책 보관'));
 case 'buy':return buyChoices(s,p,q).concat(skip('카드 받지 않기'));
 case 'invite':
   if(p.dinah)return p.hand.length?p.hand.map(id=>pick(card(id).name,'',1,{id})):[skip()];
   if(!canInvite(p))return [skip('초대 불가 · 카드 3장 유지')];
   return [...p.hand,...p.discard].filter(id=>!p.hand.includes(id)||p.hand.length>1||!s.q.some(t=>t.type==='play')).map(id=>{
     const a=card(id);return pick(a.name,(p.hand.includes(id)?'손패':'버린 카드')+' · '+a.invite,3-a.tier+(p.hand.includes(id)?0:1)+(a.kind==='P'?1:0),{id})
   }).concat(skip('초대하지 않기'));
 case 'jailer':return [...new Set(s.jail[q.code])].map(i=>pick(s.players[i].name+'의 감옥','시간 +1',i===p.id?2:1,{i}));
 case 'dinah':return [pick('디나 차례','카드를 공개합니다',1)];
 default:throw Error('선택 단계 '+q.type)
 }
}
function resolve(s,p,q,o){
 if(o.skip){if(q.type==='queen'&&q.tier===3)cat(s,p,1-q.c,2);if(p.dinah&&q.type==='invite')next(s,task('buy',{level:1}));if(q.type==='action'&&!q.repeat)gainTime(s,p,2);return}
 switch(q.type){
 case 'train':
   if(s.solo){let bot=s.players[1];bot.trains=[p.trains.find(i=>i!==o.i)];s.botTrain={i:bot.trains[0],c:1-o.c}}
   next(s,task('trainDone'));train(s,p,o.i,o.c);p.trains=[];break;
 case 'discard':case 'extra':case 'trim':case 'play':{
   const a=card(o.id);remove(p.hand,o.id);p.discard.push(o.id);
   if(q.type==='trim')break;
   if(q.type==='discard')next(s,task('play'));
   if(q.type==='play'){
     s.active={id:o.id,c:o.c};
     next(s,task('move',{kind:a.kind,c:o.c}),task('rest'))
   }
   effect(s,o.c??a.color,q.type==='play'?a.play:a.discard);break
 }
 case 'move':case 'spawn':{
   const {c,kind,from,to,promo}=o,code=c+kind;
   if(from>=0)s.board[from]=null;
   const row=Math.floor(to/5),g=rowGood[row];
   if(promo)next(s,task('spawn',{kind,c}));
   else if(!p.dinah)next(s,task('land',{c,row,g,to}));
   if(s.board[to])capture(s,p,to);
   if(promo)cat(s,p,c,1);else s.board[to]=code;
   if(from<0&&q.type!=='spawn'){
     trigger(s,p,24);next(s,task('jailer',{code}))
   }
   break
 }
 case 'jailer':remove(s.jail[q.code],o.i);gainTime(s,s.players[o.i],1);break;
 case 'resource':putGood(s,p,o.i);break;
 case 'replace':p.res[o.i]--;p.res[q.g]++;break;
 case 'paw':cat(s,p,o.i,q.n);break;
 case 'order':{let a=[...q.items];remove(a,o.x);effect(s,q.c,a.join(' '));gain(s,p,q.c,o.x);break}
 case 'queen':capture(s,p,o.i);if(q.tier===3)cat(s,p,1-q.c,2);break;
 case 'pay':{
   let z=q.o.plans[o.i];pay(s,p,z);
   if(q.source.type==='buy')acquire(s,p,q.o.i,q.o.k);else perform(s,p,q.o,q.source);
   break
 }
 case 'action':case 'mini':{
   if(o.plans.length>1&&!p.dinah)next(s,task('pay',{source:q,o}));
   else {pay(s,p,o.plans[0]);perform(s,p,o,{...q,mini:q.type==='mini'||q.mini})}
   break
 }
 case 'brick':p.bricks[q.c].push(o.i);effect(s,q.c,[o.x,...q.rewards].join(' '));break;
 case 'book':p.books[o.i]++;p.earnedBooks++;break;
 case 'mark':mark(s,p,o.id,o.units,q.c);break;
 case 'buy':
   if(o.invite){next(s,task('invite'));break}
   if(p.dinah){acquire(s,p,o.i,o.k);break}
   gainTime(s,p,o.shift);
   if(o.plans.length>1)next(s,task('pay',{source:q,o}));
   else {pay(s,p,o.plans[0]);acquire(s,p,o.i,o.k)}
   break;
 case 'invite':invite(s,p,o.id);break;
 case 'dinah':botStart(s,p);break;
 default:throw Error('처리 '+q.type)
 }
}

const dinahPieces='PPBBKRRNNQ';
function botCard(s){
 if(!s.dinahDeck.length)s.dinahDeck=shuffle(s,range(10));
 const i=s.dinahDeck.shift();s.dinahUsed.push(i);return i
}
function botStart(s,p){
 const i=botCard(s),c=s.botSide,kind=dinahPieces[i];s.active={c,kind};s.botCard=i;
 let list=moves(s,c,kind);
 function priority(o){
   const {from,to}=o,v=s.board[to];
   if(v&&from!==to)return 1000+('KQ'.includes(v[1])?100:v[1]==='P'?1:10);
   if(from<0)return 500+(c?to:40-to);
   const dx=to%5-from%5,dy=(Math.floor(to/5)-Math.floor(from/5))*(c?1:-1);
   if(kind==='P')return from===to?-1:50-(i?'04312':'21340').indexOf(String(to%5))*5+(c?to:40-to)/10;
   const left=(c?1:-1)*Math.sign(dx),pref=[3,6,8].includes(i)?-1:1;
   return (dy>0?100:dy===0?20:0)+(left===pref?8:0)+Math.abs(dx)+Math.abs(dy)
 }
 let o=list.sort((a,b)=>priority(b)-priority(a))[0];
 if(!o)throw Error('디나 이동 없음');
 log(s,'디나 카드 '+(i+1)+' · '+o.label);
 next(s,task('botAct',{c,i,depth:0}),task('botEnd',{c,i}),task('rest'));
 if(o.from>=0)s.board[o.from]=null;else gainTime(s,s.players[s.jail[c+kind].shift()],1);
 if(s.board[o.to])capture(s,p,o.to);
 if(o.promo){cat(s,p,c,1);o.to=moves(s,c,kind,true)[0].to}
 s.board[o.to]=c+kind;
 const g=rowGood[Math.floor(o.to/5)];botResource(s,p,g<0?2:g)
}
function botAction(s,p,q){
 const {c,i,depth}=q,kind=dinahPieces[i],a='PBNR'.indexOf(kind);
 if(depth>14)return;
 const draw=()=>next(s,task('botAct',{c,i:botCard(s),depth:depth+1}));
 if(a<0){
   draw();
   if(kind==='K')cat(s,p,c,2);else next(s,task('invite'),task('invite'));return
 }
 const opts=actionList(s,p,{suit:a,c});
 if(!opts.length){draw();return}
 const sign=[3,6,8].includes(i)?1:-1;
 function priority(o){
   if(a===0){
     const f=o.f,g=s.gardener[c],z=(o.zone-(g<0?0:g)+4)%4;
     const idx=(i?'13x20':'02x31').indexOf(typeof f==='string'?'x':String(f));
     return (typeof f==='number'&&p.flowers[f]>=2?-200:0)-20*z-idx
   }
   if(a===1)return -20*Math.abs(o.dest-p.msg[c]-(p.hand.length?2:3))+sign*o.k;
   if(a===2)return (o.black?-500:0)+heights[o.dest]*100+sign*o.dest;
   return -o.r*10+sign*o.k
 }
 const best=opts.sort((a,b)=>priority(b)-priority(a))[0];
 log(s,side[c]+' '+suits[a]+' · '+best.label);
 perform(s,p,best,{botInvite:p.hand.length>0})
}
function suggest(s,opts=legal(s)){
 const q=s.q[0],p=s.players[s.current];
 function weight(o){
   let n=o.score;
   if(p.dinah){
     if(q.type==='mini'&&o.c===q.preferred)n+=100;
     if(q.type==='invite'&&o.id)n+=card(o.id).tier*10;
     if(q.type==='brick')n-=o.i*20;
     if(q.type==='mark'&&!o.skip){
       const k=o.id>=32?2:o.id>=20?1:0;
       const have=[0,1,2].map(v=>p.marks.filter(i=>(i>=32?2:i>=20?1:0)===v).length);
       n+=(Math.max(...have)-have[k])*100+(markCost(o.id).length===2?30:0)+([7,8].includes(s.botCard)&&s.botCard===8?[2,3,1]:[3,1,2])[k]*5
     }
   }
   if(q.type==='move'||q.type==='spawn'){
     const c=o.c,a=colSuit[o.to%5],g=rowGood[Math.floor(o.to/5)];
     const r=p.res[c]+(g<0||g===c?1:0)+Math.floor(p.time/(p.flowers[3]?2:3));
     if(r>=1||s.discount){n+=a<0?2:1;if(a===0&&r>=heartCost[p.heart[c]])n+=p.heart[c]>=2?8:3;
       if(a===1&&p.msg[c]<12)n+=p.msg[c]>=6?5:1;
       if(a===2&&p.tree[c]!==14)n+=r>=3?5:0;
       if(a===3&&p.bricks[c].length<5)n+=p.bricks[c].length>=2?7:2
     }
     if(g<0)n+=1;
   }
   if(q.type==='action'||q.type==='mini'){
     if(o.a===1&&s.wishes.some(i=>i>=4&&i<=7))n+=1;
     if(o.a===2&&o.dest===14)n+=5;
   }
   return n
 }
 let best=0,value=-Infinity;
 opts.forEach((o,i)=>{let v=weight(o);if(v>value){best=i;value=v}});
 return best
}
function settle(s){
 for(let guard=0;guard<400&&!s.result;guard++){
   const q=s.q[0],p=s.players[s.current];
   if(!q)throw Error('빈 처리 목록');
   switch(q.type){
   case 'gain':s.q.shift();gain(s,p,q.c,q.x);break;
   case 'land':{
     s.q.shift();
     if(p.flowers[0]>=2)gainTime(s,p,[0,0,1,2,2,1,0,0][q.row]);
     const a=colSuit[q.to%5];
     next(s,task('action',{c:q.c,suit:s.king?-1:a,wild:a<0&&!s.king}));
     if(q.g<0)next(s,task('resource',{c:q.c}));else putGood(s,p,q.g);break
   }
   case 'rest':s.q.shift();if(p.dinah&&s.dinahUsed.length>=6){s.dinahDeck=[];s.dinahUsed=[]}rest(s,p);break;
   case 'trainDone':{
     s.q.shift();fillMarket(s);
     const i=(s.current+1)%s.players.length;
     if(i===s.first){s.phase='turn';s.current=i;next(s,task('discard'))}
     else {s.current=i;if(s.solo){s.players[i].trains=[];next(s,task('trainDone'));train(s,s.players[i],s.botTrain.i,s.botTrain.c)}else next(s,task('train'))}
     break
   }
   case 'botAct':s.q.shift();botAction(s,p,q);break;
   case 'botEnd':s.q.shift();if(s.botRow>=[4,3,3,2][s.difficulty]){s.botRow=0;next(s,task('botAct',{c:q.c,i:q.i,depth:0}))}break;
   default:{
     const list=legal(s);
     if(!list.length)throw Error('선택지 없음 '+q.type);
     if(p.dinah&&q.type!=='dinah'){
       let selected=list[suggest(s,list)];s.q.shift();resolve(s,p,q,selected);break
     }
     if(list.length===1&&(q.type==='jailer'||q.type==='order'||list[0].skip)){
       s.q.shift();if(q.type==='action'&&!q.repeat)log(s,'지불 가능한 행동 없음 · 시간 +2');
       resolve(s,p,q,list[0]);break
     }
     return s
   }
   }
 }
 if(!s.result)throw Error('효과 처리 한도');return s
}
function act(before,choice){
 if(before.result)throw Error('게임 종료');
 const idx=typeof choice==='number'?choice:choice.index,s=clone(before),q=s.q[0],p=s.players[s.current];
 if(idx===-1&&p.flowers[3]>=2&&p.res[2]>0&&!p.dinah&&q.type!=='pay'){
   p.res[2]--;gainTime(s,p,2);log(s,'파랑 꽃 · 차 1 → 시간 2');return settle(s)
 }
 const o=legal(s)[idx];if(!o)throw Error('유효하지 않은 선택');
 if(['train','discard','play','move','spawn','action','mini','mark','pay','brick'].includes(q.type)&&!o.skip)
   log(s,(q.type==='play'?'내기 · ':q.type==='discard'?'버리기 · ':q.repeat?'반복 · ':'')+o.label);
 s.q.shift();resolve(s,p,q,o);return settle(s)
}
function validate(s){
 const errors=[],n=s.players.length,check=(ok,k)=>{if(!ok)errors.push(k)};
 check(s.version===1&&n>=2&&n<=4&&s.current<n,'구성');
 check(s.crowns>=0&&s.crowns<=n+4,'왕관');
 check(s.board.filter(Boolean).length+sum(Object.values(s.jail||{}).map(a=>a.length))+(s.q.some(q=>q.type==='spawn')?1:0)-(s.q.some(q=>q.type==='jailer')?1:0)===18,'말');
 for(const p of s.players){
   check([p.vp,p.black,p.time,...p.res,...p.books,...p.cat].every(v=>Number.isInteger(v)&&v>=0)&&sum(p.res)<=3+p.black&&p.time<=10&&p.black<=5,'자원');
   check(p.heart.every(v=>v>=0&&v<=5)&&p.bricks.every(a=>a.length<=5&&a.length===new Set(a).size),'개인판');
   check(p.hand.length+p.deck.length+p.discard.length+p.invited.length===(p.dinah?0:10)+p.got.length,'개인 카드')
 }
 const stock=[...s.market.flat().filter(Boolean),...s.stocks.flat(),...s.players.flatMap(p=>p.got)];
 check(stock.length===90&&new Set(stock).size===90,'시장');
 check(s.result||s.q.length&&legal(s).length,'선택');
 return {ok:!errors.length,errors}
}
const api={newGame,act,legal,suggest,validate,score,card,desc,coord,trainText,markText,markCost,side,suits,goods,flowers,wishes,wishPoints,wishCount,names,grades,heights,bookNames,wallReward,wallCost,heartReward,heartCost,brickReward,colSuit,rowGood,egg,invitation,treeRewards,msgReward,messenger,level,destinations};
if(typeof module==='object'&&module.exports)module.exports=api;else root.QueenAlice=api
})(globalThis);
