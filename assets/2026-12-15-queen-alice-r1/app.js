(function(){
'use strict';
const E=window.QueenAlice,root=document.getElementById('app'),dialog=document.getElementById('detail'),storage=window.SoloStorage||localStorage,format='queenalice-save-v1';
const {side,names,grades,goods,card,desc,flowers,coord}=E;
const suits=['♥ 정원','♠ 전령','♣ 나무','♦ 벽'];
let view='chess',lastArea=0,decisionKey='',bookScroll=0,chessFeed='';
let s=null,history=[],options=[],hint=null,paused=false,timer=0,source=null,err='',wait=450,expanded=false;
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const button=(k,text,cls='',att='')=>'<button type="button" data-do="'+k+'" class="'+cls+'" '+att+'>'+text+'</button>';
const row=(a,b)=>'<div class="row"><span>'+a+'</span><strong>'+b+'</strong></div>',panel=(head,body)=>'<section><h3>'+head+'</h3>'+body+'</section>';
const two=f=>[0,1].map(f).join(''),user=()=>s.players[0],turn=()=>s.players[s.current],q=()=>s.q[0]||{};
const color=(c,txt=side[c])=>'<b class="side c'+c+'">'+txt+'</b>';
function resource(p,limits=false,tea=false){
 const used=p.res.reduce((a,b)=>a+b),cap=3+p.black,free=cap-used;
 return p.res.map((x,i)=>'<span class="good g'+i+'">'+['케이크','토스트','차'][i]+' <b>'+x+'</b></span>').join('')+
 (limits?'<span class="capacity'+(free===0?' full':free===1?' near':'')+'" aria-label="저장 공간 '+used+' / '+cap+'">'+used+'/'+cap+'</span>':'')+
 (tea?button('tea','차→시간 <b>'+p.time+'/10</b>','tea','title="차 1개를 시간 2로 교환합니다. 시간 10 초과분은 점수로 바뀝니다."'):'<span title="시간 10을 넘으면 초과분만큼 점수를 받습니다">시간 <b>'+p.time+(limits?'/10':'')+'</b></span>')+
 (limits?'<span class="cube-stat">검은 큐브 <b>'+p.black+'/5</b></span>':'')
}
const crowns='<svg viewBox="0 0 56 36" class="crown" aria-hidden="true"><path fill="currentColor" d="M6 9l12 10L28 4l10 15L50 9l-4 18H10zm4 20h36v4H10Z"/><circle cx="5" cy="7" r="3"/><circle cx="28" cy="4" r="3"/><circle cx="51" cy="7" r="3"/></svg>';
// Original silhouettes with consistent shape, stroke and contrast across system fonts.
const glyphs={
 P:'M15 34 Q21 31 21 20 A9 9 0 1 1 29 20 Q29 31 35 34 L35 37 H15Z',
 R:'M15 36L17 20 12 16V6H19V12H23V6H27V12H31V6H38V16L33 20 35 36Z M17 20H33',
 B:'M13 36Q22 31 18 26 Q9 20 25 5Q41 20 32 26Q28 31 37 36Z M31 12L23 22M18 27H32',
 N:'M11 36Q21 31 24 19L15 24 9 20 18 9 18 4 24 8Q38 7 38 36Z M18 15L20 14',
 K:'M25 3V15 M20 8H30 M15 36L11 22Q8 11 25 17Q42 11 39 22L35 36ZM25 17V29M14 30H36',
 Q:'M14 36L7 10 18 21 25 5 32 21 43 10 36 36Z M14 29H36'
};
function icon(code){
 if(!code)return '';
 const c=+code[0],k=code[1];
 return '<svg viewBox="0 0 50 48" aria-hidden="true" class="piece pc'+c+'"><path d="'+glyphs[k]+'"/><path d="M13 36H37L40 43H10Z"/></svg>'
}
function title(){
 const t=q(),a=turn();
 if(s.result)return '대관식 · 최종 점수';
 if(a.isAI)return a.name+' 차례';
 return ({train:'기차 카드와 진영 선택',discard:'버릴 카드 선택',play:'낼 카드와 말 선택',move:side[t.c]+' '+names[t.kind]+' · 이동 또는 구출',spawn:'폰 재배치',resource:'받을 자원 선택',replace:goods[t.g]+' · 저장 공간 부족',
 paw:'고양이 색 선택',order:t.items?.length===1?'보상 받기':'먼저 받을 보상',queen:'퀸 · 먼저 잡을 말',action:(t.repeat?'시간을 써서 반복':'행동 선택')+' · '+side[t.c]+' '+(t.suit<0?'자유':suits[t.suit]),
 mini:'미니 행동 · '+suits[t.suit],pay:'지불 방법 선택',brick:'꺼낼 다이아몬드 선택',book:'받을 책 선택',mark:'책갈피 구매',buy:grades[t.level]+' 카드 획득'+(t.orInvite?' 또는 초대':''),invite:'연회에 초대할 카드',extra:'킹 · 추가로 버릴 카드',trim:'휴식 · 손패 정리',jailer:'구출할 감옥 선택'})[t.type]||'선택'
}
function board(){
 const moving=!turn().isAI&&['move','spawn'].includes(q().type);
 const targets=moving?options.filter(o=>source===null||o.from===source):[],from=moving?options.map(o=>o.from):[];
 const target=hint!==null?options[hint]:null;
 let h='<span class="corner">행 ↓</span>'+E.colSuit.map((a,i)=>{
   if(a<0)return '<b class="col h2"><span>★</span>자유</b>';
   const [sym,name]=suits[a].split(' ');
   return button('area:'+a,'<span>'+sym+'</span>'+name,'col h'+i)
 }).join('');
 s.board.forEach((v,i)=>{
   const y=Math.floor(i/5),x=i%5,g=E.rowGood[y],z=targets.filter(o=>o.to===i),available=z.length>0;
   const reward=(g<0?'자유':goods[g]),unit=v?side[+v[0]]+' '+names[v[1]]:'빈칸';
   if(!x)h+='<div class="rail g'+g+'"><small>'+(y+1)+'</small>'+['케이크','차','토스트','자유','자유','케이크','차','토스트'][y]+'</div>';
   const status=(available?' target':'')+(from.includes(i)?' origin':'')+(source===i?' selected':'')+(moving&&target?.to===i?' best':'');
   const info=esc(coord(i)+' '+unit+' · '+reward+' · '+(suits[E.colSuit[x]]||'자유 행동')+(available?' · 선택 가능':''));
   h+=button('cell:'+i,icon(v)+(available?'<i></i>':'')+'<em>'+coord(i)+'</em>','square tile'+((x+y)%2)+status,'aria-label="'+info+'" title="'+info+'"')
 });
 return '<div class="chess">'+h+'</div>'
}
const paw='<svg class="paw" aria-hidden="true" viewBox="0 0 24 22" fill="currentColor"><ellipse cx="3" cy="8" rx="2.5" ry="3.5"/><ellipse cx="9" cy="4" rx="2.5" ry="3.5"/><ellipse cx="15" cy="4" rx="2.5" ry="3.5"/><ellipse cx="21" cy="8" rx="2.5" ry="3.5"/><path d="M4 16Q12 1 20 16Q23 23 14 20Q12 19 10 20Q1 23 4 16Z"/></svg>';
const shortWish=['하트','하트 쌍','꽃 쌍','세 꽃','전령','동행','동·금','봉인','높이','낮은 쪽','책','책갈피','다이아','다이아 쌍','달걀 아래','벽 열'];
function scoreStrip(){
 const p=user();
 return button('wishes',two(c=>{
   const n=p.cat[c],goal=n>=10?'×2':n+'/'+(n<6?6:10);
   const values=s.wishes.slice(c*2,c*2+2).map(id=>{
     const v=E.wishPoints(s,p,id);
     return '<span class="wish-value" title="'+E.wishes[id][0]+'">'+shortWish[id]+' <b>'+v+'점</b></span>'
   }).join('');
   return '<span class="score-lane lane'+c+'"><b>'+side[c]+'</b>'+
     '<span class="cat-count" aria-label="고양이 '+n+'칸">'+paw+goal+'</span>'+
     '<span class="my-crowns" aria-label="왕관 '+p.crowns[c]+'개">'+crowns+p.crowns[c]+'</span>'+values+'</span>'
 }),'score-strip')
}
function trackSpace(c,x,v){
 const pos=s.alice[c],wish=s.wishAt.includes(x),throne=x===s.path.length-1;
 const cover=E.isCover(s,x),placed=!cover&&s.blocked[c].includes(x);
 const owner=s.crownOwners[c][x];
 const cls=['step',x===pos?'now':'',x<pos?'past':'',wish?'wish':'',throne?'throne':'',cover?'cover':'',placed?'placed owner'+(owner??'Unknown'):''].filter(Boolean).join(' ');
 const name=[side[c],x+'칸',v+'점',wish?'소원':'',throne?'왕좌':'',cover?'3인 덮개':'',placed?(s.players[owner]?.name||'')+' 왕관':'',x===pos?'앨리스':''].filter(Boolean).join(' ');
 return '<span title="'+esc(name)+'" aria-label="'+esc(name)+'" class="'+cls+'">'+(x===pos?'A':placed?crowns:cover?'':throne?'왕좌':v)+'</span>'
}
function tracks(){
 return '<div class="tracks">'+two(c=>{
   const pos=s.alice[c],w=s.wishAt.find(v=>v>pos),left=w?Array.from({length:w-pos},(_,k)=>k+1+pos).filter(v=>!s.blocked[c].includes(v)).length:null;
   return button('wishes',color(c)+'<span class="start-space'+(pos?'':' now')+'">'+(pos?'':'A')+'</span><span class="path">'+
     s.path.slice(1).map((v,i)=>trackSpace(c,i+1,v)).join('')+'</span><small>'+(w?'소원 '+left+'칸':pos===s.path.length-1?'즉위':s.alice.includes(s.path.length-1)?'전진 +5':'왕좌로')+'</small>','track')
 })+scoreStrip()+'</div>'
}
function wishes(){
 const legend=s.players.map(p=>'<span class="key owner'+p.id+'">'+crowns+esc(p.name)+'</span>').join('');
 return panel('앨리스의 길', '<div class="owner-keys">'+legend+'</div><p>A는 앨리스, 금색 테두리는 소원 칸입니다. 왕좌는 6점입니다.'+(s.players.length===3?' 빗금은 3인용 덮개입니다.':'')+
   (s.blocked.some((row,c)=>row.some(x=>!E.isCover(s,x)&&s.crownOwners[c][x]==null))?' 회색 테두리는 기존 저장에서 주인을 확인할 수 없는 왕관입니다.':'')+'</p><p>고양이 발자국 6칸에서 소원 하나, 10칸에서 둘을 정산합니다. 요약은 현재 기본 점수입니다. 대관식에서는 우세한 색에 백금 점수를 적용합니다.</p>')+two(c=>panel(color(c)+' 앨리스 · '+s.alice[c]+'칸',s.wishes.slice(c*2,c*2+2).map((id,i)=>{
   const w=E.wishes[id];return '<div class="rule"><b>'+w[0]+'</b> · '+w[1]+'점 / 백금 '+w[2]+'점'+row(s.alice[c]>=s.wishAt[i]?'정산됨':s.wishAt[i]+'칸에서 정산','현재 '+E.wishPoints(s,user(),id)+'점')+'</div>'
 }).join('')+row('내 고양이 '+user().cat[c]+'칸',user().cat[c]>=10?'소원 모두':user().cat[c]>=6?'소원 한 개':'6칸부터 정산')))
}
function progress(p,i,c){return [p.heart[c],p.msg[c],E.heights[p.tree[c]],p.bricks[c].length][i]}
function milestones(p,i,c){
 return color(c,(c?'흰 ':'빨 ')+progress(p,i,c)+'/'+[5,12,4,5][i])
}
function actions(p){
 return suits.map((v,i)=>button('area:'+i,'<b>'+v+'</b> '+two(c=>milestones(p,i,c))+'<span>›</span>','area')).join('')
}
// Inspection is independent of both the move queue and the persisted game.
const face=c=>c?'흰':'빨',ink=(c,str)=>'<span class="ink'+c+'">'+str+'</span>';
const inspect=(info,html,cls='',atts='')=>button('inspect',html,cls,'aria-label="'+esc(info)+'" title="'+esc(info)+'" '+atts);
const symbol=path=>'<svg class="reward-icon" aria-hidden="true" viewBox="0 0 20 20">'+path+'</svg>';
const timeIcon=symbol('<circle cx="10" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M7 1h6M10 6v5l4 2" fill="none" stroke="currentColor" stroke-width="2"/>');
const food=[
 symbol('<path fill="#f9a4aa" d="M1 9l18-4v12H1z"/><path fill="#fff4db" d="M1 11l18-3v2L1 13zm0 4 18-3v2L1 17z"/><circle cx="10" cy="4" r="3" fill="#ff6474"/>'),
 symbol('<path fill="#ffcb80" d="M3 17V9Q-2 2 10 2T17 9V17Z"/><path fill="#fff2c0" d="M5 15V7Q2 4 10 4T15 7V15Z"/><path fill="#efb447" d="M7 7h6v5H7z"/>'),
 symbol('<path fill="#9ce9cf" d="M1 6h14v4q0 6-7 6t-7-6zM0 17h17v1H0z"/><path stroke="#9ce9cf" fill="none" stroke-width="1.5" d="M13 8q9-2 3 4h-3M5 5l1-4m3 4 1-4"/>')
];
const cubeIcon=symbol('<path fill="#081015" stroke="#aababd" d="M1 5l9-4 9 4v10l-9 4-9-4zM1 5l9 4 9-4M10 9v10"/>');
const suitMini=['♥','♠','♣','♦'];
function reward(str,c){
 const bits=str==='O o'?['o3']:str==='O O'?['o4']:str.split(' ');
 const small={X:'초대',XX:'초대2',A:'A↑',C:crowns,l1:'동',l2:'은',l3:'금',f:paw+'1',ba:'책 선택'};
 return bits.map(x=>{
   let v=small[x],n=+x.slice(1);
   if(x[0]==='g')v=food[n]+'1';
   if(x[0]==='m')v='미니'+suitMini[n];
   if(x[0]==='t')v=timeIcon+n;
   if(x[0]==='p')v=n+'점';
   if(/^b[012]$/.test(x))v=cubeIcon+food[n];
   if(x[0]==='o'||x==='O')v=ink(1-c,paw+(x==='O'?2:n||1));
   return '<span class="reward">'+(v||desc(x,c))+'</span>'
 }).join('')
}
function token(p,label=''){
 return '<i class="token owner'+p.id+'" data-player="'+p.id+'" aria-label="'+esc(p.name)+'">'+label+'</i>'
}
const playerKey=()=>s.players.map(p=>'<span>'+token(p)+esc(p.name)+'</span>').join('');
const who=list=>list.length?' · '+list.map(p=>p.name).join('·'):'';
function area(i){
 const header=[
   '첫 배치 무료 · 구역당 차 1',
   '1칸 자원1 · 2칸 자원2 · 3칸 자원2+차1',
   '<b class="cost-gold">노랑</b> '+ink(0,'빨')+food[0]+' / '+ink(1,'흰')+food[1]+' · <b class="cost-dark">검정</b> '+food[2]+' · 미니는 검정만',
   '최하단 빈칸 · 바깥 열 차 1'
 ][i];
 const milestone=i===0||i===3?'<span class="milestone">3 앨리스 · 4 미니 · 5 왕관</span>':'';
 const tabs=suits.map((v,k)=>button('area:'+k,'<b>'+v+'</b><span>'+two(c=>ink(c,face(c)+progress(user(),k,c)))+'</span>','board-tab','aria-pressed="'+(i===k)+'"')).join('');
 return '<div class="atlas" data-area="'+i+'"><div class="board-tabs">'+tabs+'</div><div class="board-head"><b>'+suits[i].split(' ')[1]+'</b><span>'+header+'</span>'+milestone+'</div>'+[gardenBoard,messengerBoard,treeBoard,wallBoard][i]()+'</div>'
}
// Only the emptied slot survives in older saves. Derive ownership from
// unambiguous heart changes and keep that evidence outside the game state.
const planters=new WeakMap(),slotKey=(c,j,k)=>[c,j,k].join(',');
function rememberGarden(before,after){
 let owners=planters.get(before)||{};
 for(let c=0;c<2;c++){
   const players=after.players.filter(p=>p.heart[c]>before.players[p.id].heart[c]);
   if(!players.length)continue;
   after.garden[c].forEach((zone,j)=>zone.forEach((v,k)=>{
     const old=before.garden[c][j][k];
     if(v!==null||old===null)return;
     let candidates=players;
     // A single undo snapshot can include the other players' train choices.
     if(players.length>1&&before.phase==='setup'&&after.players.every(p=>!p.turns)){
       candidates=players.filter(p=>{
         const prior=before.players[p.id];
         return p.flowers[old]>prior.flowers[old]&&prior.trains.some(id=>{
           const a=E.trainDeck[id];return a.flower===old&&a.zone[c]===j
         })
       })
     }
     if(candidates.length===1)owners={...owners,[slotKey(c,j,k)]:candidates[0].id}
   }))
 }
 planters.set(after,owners);return after
}
function gardenBoard(){
 const p=user(),owners=planters.get(s)||{},positions=[[2,6,8,4],[3,9,7,1]];
 const gardener=c=>ink(c,'<span class="gardener" aria-label="'+side[c]+' 정원사">♟</span>');
 const zones=two(c=>s.garden[c].map((zone,j)=>{
   const printed=E.gardenPrint(s,c,j),where=side[c]+' '+E.gardenNames[c][j],full=zone.every(x=>x===null);
   const name=ink(c,face(c)+' '+E.gardenNames[c][j]),loc=s.gardener[c]===j?gardener(c):'';
   let cover='';
   const cells=zone.map((v,k)=>{
     const x=printed[k],empty=v===null,isFlower=typeof x==='number',id=owners[slotKey(c,j,k)];
     const symbol=isFlower?blossom(x):reward(x,c);
     const masked=s.players.length===3&&k===2;
     const title=where+(masked?' · 3인 덮개':empty?' · 심음'+(id==null?'':' · '+s.players[id].name):'')+' · '+(isFlower?flowerInfo(x):desc(x,c));
     const cell=inspect(title,'<span>'+symbol+'</span>'+(id!=null?token(s.players[id]):''),'garden-slot'+(empty?' planted':'')+(masked?' blocked':'')+(id!=null?' claimed owner'+id:'')+(isFlower?'':' special'),'data-slot="'+[c,j,k]+'"');
     if(masked){cover=cell;return ''}
     return cell
   }).join('');
   const pos=positions[c][j];
   return '<div class="zone sideboard'+c+'" style="grid-area:'+Math.ceil(pos/3)+'/'+((pos-1)%3+1)+'"><div class="zone-head">'+name+loc+(full?'<b>가득</b>':'')+cover+'</div><div class="beds beds'+(s.players.length===4?5:s.players.length+1)+'">'+cells+'</div></div>'
 }).join(''));
 const center=inspect('정원사 · 첫 배치는 무료입니다. 한 구역 이동에 차 1개를 냅니다.','<b>정원사</b><span>구역 이동 '+food[2]+'1</span><span>'+two(c=>s.gardener[c]===-1?gardener(c):'')+'</span>','garden-center');
 const next=two(c=>{
   const h=p.heart[c],x=E.heartReward(c)[h],cost=E.heartCost[h];
   return inspect(side[c]+' 다음 하트 · '+(x?goods[c]+' '+cost+' → '+desc(x,c):'완료'),ink(c,face(c)+' ♥')+(x?food[c]+cost+' → '+reward(x,c):'완료'),'next-heart')
 });
 return '<div class="garden-board"><div class="zones">'+zones+center+'</div><div class="heart-line">'+next+'</div>'+flowerText(p,true)+'</div>'
}
function messengerBoard(){
 function path(c){
   const row=(i,k)=>{
     const list=s.players.filter(p=>p.msg[c]===i&&(E.messenger[i].length<2||(p.branch?.[c]??0)===k));
     const x=i?E.msgReward(c,i,k):'';
     const label=side[c]+' 전령 '+(i?i+'번 · '+grades[E.level(i)]+' · '+desc(x,c):'출발')+who(list);
     return inspect(label,(i?reward(x,c):'출발')+'<span class="tokens">'+list.map(p=>token(p)).join('')+'</span>','msg-slot','data-msg="'+[c,i,k]+'"')
   };
   const rows=Array.from({length:12},(_,n)=>{
     const i=12-n,tier=E.level(i),seal=s.seals[c].includes(i);
     const stripe='<div class="msg-row tier'+tier+'"><b>'+i+'</b>'+E.messenger[i].map((_,k)=>row(i,k)).join('')+'<span>'+grades[tier]+'</span></div>';
     if(i===10)return stripe+inspect('9→10 미니 행동 · 왼쪽은 벽, 오른쪽은 나무. 9번에서 출발하면 현재 갈래를 따릅니다.','<span>↖ 미니 벽</span><span>미니 나무 ↗</span>','fork');
     if(i%4)return stripe;
     const [first,later]=i===12?['O o','O']:i===8?['A p4','A']:['p6','p3'];
     const title=side[c]+' '+i+'번 봉인 · 첫 통과 '+desc(first,c)+' / 이후 '+desc(later,c)+(seal?' · 이미 통과':'');
     return stripe+inspect(title,'<span>첫 '+reward(first,c)+'</span><span>이후 '+reward(later,c)+'</span>','seal'+(seal?' broken':''))
   }).join('');
   return '<div class="route sideboard'+c+'">'+ink(c,c?'흰 전령 · 3월 토끼':'빨강 전령 · 모자 장수')+rows+row(0,0)+'</div>'
 }
 return '<div class="messenger-board">'+two(path)+'</div>'
}
function wallBoard(){
 const p=user(),eggs=two(c=>ink(c,face(c)+' '+(E.egg(s,c)===5?'완성':(E.egg(s,c)+1)+'층')));
 const headers=c=>Array.from({length:4},(_,idx)=>{
   const k=c?idx:3-idx;
   return '<span>'+(k+1)+(k>1?' +'+food[2]+'1':'열')+'</span>'
 }).join('');
 const rows=[4,3,2,1,0].map(r=>{
   function half(c){
     const costs='<span class="wall-cost">'+food[c]+E.wallCost[r]+'</span>';
     const cells=Array.from({length:4},(_,idx)=>{
       const k=c?idx:3-idx,val=s.wall[c][r][k],x=E.wallReward(c,r,k);
       const next=val===null&&s.wall[c].findIndex(a=>a[k]===null)===r;
       const info=side[c]+' '+(r+1)+'층 '+(k+1)+'열 · '+(val===-1?'사용 불가':goods[c]+' '+E.wallCost[r]+(k>1?' + 차 1':'')+' → '+desc(x,c)+(val!==null?' · '+s.players[val].name:next?' · 다음 칸':''));
       const cls=val===-1?' blocked':val!==null?' claimed owner'+val:next?' next':'';
       return inspect(info,val===-1?'—':'<span>'+reward(x,c)+'</span>'+(val!==null?token(s.players[val]):''),'brick sideboard'+c+cls,'data-brick="'+[c,r,k]+'" data-owner="'+(val??'')+'"')
     }).join('');
     return c?cells+costs:costs+cells
   }
   const egg=two(c=>'<i class="half half'+c+(E.egg(s,c)===r?' here':'')+'"></i>');
   return half(0)+inspect('험프티 덤프티 · '+(r+1)+'층 · '+[0,1].map(c=>side[c]+' '+(E.egg(s,c)===5?'완성':(E.egg(s,c)+1)+'층')).join(' / '),'<b>'+(r+1)+'층</b><span>'+egg+'</span>','egg')+half(1)
 }).join('');
 const rest=two(c=>{
   const a=E.brickReward(c).filter((_,k)=>!p.bricks[c].includes(k));
   return inspect(side[c]+' 남은 다이아몬드 · '+(a.map(x=>desc(x,c)).join(' / ')||'없음'),ink(c,face(c)+' ♦')+(a.map(x=>reward(x,c)).join('')||'완료'),'brick-stock')
 });
 return '<div class="wall-board"><div class="masonry">'+ink(0,'빨')+headers(0)+'<b>달걀</b>'+headers(1)+ink(1,'흰')+rows+'</div><div class="egg-key"><b>험프티 덤프티</b>'+eggs+'<span>같은 층 +2 · 줄 완성 +4</span></div><div class="brick-line">'+rest+'</div></div>'
}
// The tree uses the printed horizontal order. Coordinates are shared by
// the SVG routes and the HTML targets, in a 360 by 252 diagram.
const treePos={
 r:[39,231,73,34],w:[321,231,73,34],
 1:[180,235,73,30],2:[180,194,60,27],
 3:[23,142,44,35],4:[100,142,51,35],5:[180,142,52,35],6:[260,142,51,35],7:[337,142,44,35],
 8:[36,82,56,34],9:[122,82,57,34],10:[238,82,57,34],11:[324,82,56,34],
 12:[74,31,54,32],13:[286,31,54,32],14:[180,25,76,36]
};
// Each route ends on a node edge. Extra bends keep the long paths to
// the crown outside the third floor and clear of the two horizontal routes.
const routes={
 'r-1':[[76,234],[142,234]],'w-1':[[284,234],[218,234]],
 'r-4':[[39,214],[74,160]],'w-6':[[321,214],[286,160]],
 '1-2':[[180,220],[180,208]],'1-4':[[144,224],[111,160]],'1-6':[[216,224],[249,160]],'2-5':[[180,180],[180,160]],
 '3-8':[[23,124],[23,100]],'4-3':[[74,142],[46,142]],'4-8':[[87,124],[56,100]],'4-9':[[108,124],[120,100]],
 '5-9':[[155,124],[133,100]],'5-10':[[205,124],[227,100]],
 '5-4':[[154,142],[126,142]],'5-6':[[206,142],[234,142]],'6-7':[[286,142],[314,142]],
 '6-10':[[252,124],[240,100]],'6-11':[[273,124],[304,100]],'7-11':[[337,124],[337,100]],
 '8-9':[[64,82],[93,82]],'8-12':[[49,65],[64,48]],'8-14':[[18,65],[18,5],[136,5],[146,7]],
 '9-12':[[112,65],[89,48]],'9-14':[[140,65],[165,44]],
 '10-13':[[248,65],[271,48]],'10-14':[[220,65],[195,44]],
 '11-10':[[296,82],[267,82]],'11-13':[[311,65],[296,48]],'11-14':[[342,65],[342,5],[224,5],[214,7]],
 '12-14':[[101,31],[141,31]],'13-14':[[259,31],[219,31]]
};
function treeLines(){
 const markers=['#ffcf69','#061013'].map((fill,i)=>'<marker id="end'+i+'" markerUnits="userSpaceOnUse" markerWidth="6" markerHeight="7" refX="5.5" refY="3.5" orient="auto"><path d="M0 0L6 3.5L0 7Z" fill="'+fill+'" stroke="'+(i?'#9cb5ae':fill)+'" stroke-width=".6"/></marker>').join('');
 const links=E.treeLinks().flatMap(e=>e.side===2?[{...e,side:0},{...e,side:1}]:e);
 return '<svg class="tree-lines" aria-hidden="true" viewBox="0 0 360 252" preserveAspectRatio="none"><defs>'+markers+'</defs>'+links.map(e=>{
   const id=(e.from||(e.side?'w':'r'))+'-'+e.to,pts=routes[id],a=pts[0],b=pts.at(-1);
   let x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;
   if(pts.length>2){x=a[0];y=33}
   // The shortest hop has its label beside the shaft.
   if(id==='1-2')x+=12;
   if(id==='2-5')x+=11;
   if(a[1]===b[1]&&Math.abs(b[0]-a[0])<36)x-=Math.sign(b[0]-a[0])*2;
   const value=e.tea||e.resource,kind=e.tea?'tea-edge':'resource-edge';
   return '<g class="'+kind+'" data-link="'+id+'" data-mini="'+e.black+'" data-cost="'+value+'"><polyline class="edge-halo" points="'+pts.join(' ')+'"/><polyline points="'+pts.join(' ')+'" marker-end="url(#end'+(+!!e.tea)+')"/><circle cx="'+x+'" cy="'+y+'" r="6.3"/><text x="'+x+'" y="'+(y+3.7)+'">'+value+'</text>'+(e.black&&!e.tea?'<text class="mini-start" x="'+x+'" y="'+(y-10)+'">미니 가능</text>':'')+'</g>'
 }).join('')+'</svg>'
}
const bookDot=n=>'<i class="book book'+n+'"></i>';
function bookLine(p){
 const supply=new Map();
 for(const id of s.marks){
   const cost=E.markCost(id),text=E.markText(id),key=cost+' '+text;
   const group=supply.get(key)||{cost,text,n:0};
   group.n++;supply.set(key,group)
 }
 const books=p.books.map((n,k)=>['흰','초록','파랑'][k]+n).join(' ');
 const rail=[...supply.values()].map(({cost,text,n})=>{
   const words=[...cost].map(k=>E.bookNames[k]||'아무 책').join(' + ');
   const price=[...cost].map(k=>k==='*'?'?':bookDot(k)).join('');
   return inspect(words+' → '+text+' · 남은 '+n+'장',price+' → '+text+' <b>×'+n+'</b>','bookmark')
 }).join('');
 return '<div class="book-line">'+inspect('내 책 · '+p.books.map((n,i)=>E.bookNames[i]+' '+n).join(' / '),'<span>내 책</span><span>'+books+'</span>','book-stock')+'<div class="bookmarks">'+(rail||'남은 책갈피 없음')+'</div></div>'
}
function treeBoard(){
 const books={ba:[0,1,2],bw:[0],bb:[2],bg:[1],bwg:[0,1],bgb:[1,2]};
 const nodes=Object.keys(treePos).map(key=>{
   const [x,y,w,h]=treePos[key],id=+key||0,first=s.whiteBooks.includes(id),start=key==='w'?1:0;
   const list=s.players.flatMap(p=>[0,1].filter(c=>p.tree[c]===id&&(id||c===start)).map(c=>({p,c})));
   const tokens=list.map(({p,c})=>token(p,face(c))).join('');
   const parts=E.treeRewards[id].split(' ');
   const symbols=parts.map(v=>books[v]?'<span class="book-choice">'+books[v].map(bookDot).join('')+'</span>':reward(v)).join('');
   const head=id?(id===14?crowns:'')+symbols:ink(start,face(start)+' 출발');
   if(first)parts[1]='bw';
   const title=(id?E.heights[id]+'층 '+id+'번 · '+desc(parts.join(' '))+(first?' · 첫 방문 흰 책 적용':'')+(id===14?' · 왕관':''):side[start]+' 쌍둥이 출발')+
     (list.length?' · '+list.map(({p,c})=>p.name+face(c)).join(' '):'');
   const style='left:'+x/3.6+'%;top:'+y/2.52+'%;width:'+w/3.6+'%;height:'+h/2.52+'%';
   return inspect(title,'<span class="node-prize">'+head+'</span>'+(first?'<i class="first-book">'+bookDot(0)+'</i>':'')+
     (tokens?'<span class="twins">'+tokens+'</span>':''),'tree-node'+(list.length>4?' crowded':'')+(id?'':' tree-start'),'data-node="'+id+'" style="'+style+'"')
 }).join('');
 return '<div class="tree-board"><div class="branches">'+treeLines()+nodes+
   '<b class="rise">앨리스 +1</b><span class="tree-key">'+bookDot(0)+' 첫 방문</span><span class="tree-key choice-key">'+[0,1,2].map(bookDot).join('')+' 중 선택</span></div>'+bookLine(user())+'</div>'
}
function changeView(next){
 close();
 if(next!=='chess')lastArea=next;
 const rail=root.querySelector('.bookmarks');
 if(rail)bookScroll=rail.scrollLeft;
 view=next;
 const chess=view==='chess';
 root.querySelector('.pad').innerHTML=chess?board():area(view);
 root.querySelector('nav [data-do="actions"]').textContent=chess?'행동판':'체스판';
 root.querySelector('.feed').outerHTML=feedLine();
 if(view===2)root.querySelector('.bookmarks').scrollLeft=bookScroll
}
function feedLine(){
 return view!=='chess'&&!err?'<div role="status" class="feed inspection">'+playerKey()+'<span>칸을 눌러 보상 확인</span></div>':chessFeed
}
function inspectSpace(el){
 const feed=root.querySelector('.feed');
 root.querySelector('.inspected')?.classList.remove('inspected');
 el.classList.add('inspected');
 feed.textContent=el.getAttribute('aria-label');feed.classList.add('note')
}
const flowerEffects=[
 ['★ 자유 열을 추가 자원 없이 사용','체스판 3~6행 도착 시 시간 1·2·2·1 추가'],
 ['반복 비용이 시간 6에서 5로 감소','반복할 때 행동 비용에서 자원 1개 할인'],
 ['손패 한도 5장','시장 등급을 높이면 단계마다 시간 1 지불, 낮추면 1 획득'],
 ['자원 1개 대신 내는 시간이 3에서 2로 감소','횟수 제한 없이 차 1개를 시간 2로 교환']
];
const flowerInfo=i=>flowers[i]+' 꽃 · 1개 '+flowerEffects[i][0]+' · 2개 '+flowerEffects[i][1];
const blossom=i=>'<i class="blossom flower'+i+'"></i>';
function flowerText(p,compact=false){
 return '<div class="'+(compact?'flower-line':'flowers')+'">'+flowers.map((name,i)=>{
   const n=p.flowers[i],text=blossom(i)+name;
   if(compact)return inspect(flowerInfo(i),text+' <b>'+n+'</b>','flower-summary'+(n?' enabled':''));
   return '<div class="flower-card"><b>'+text+' <span>'+('●'.repeat(Math.min(n,2))+'○'.repeat(Math.max(0,2-n)))+' '+Math.min(n,2)+'/2</span>'+(n>2?' · 보유 '+n+'개':'')+'</b>'+
     flowerEffects[i].map((words,j)=>'<div class="flower-effect'+(n>j?' enabled':'')+'"><b>'+(j+1)+'개</b><span>'+words+'</span>'+(n>j?'<em>적용 중</em>':'')+'</div>').join('')+'</div>'
 }).join('')+'</div>'
}
function miniCard(id,phase='',name=''){
 const a=card(id),active=({discard:1,extra:1,play:0,invite:2})[phase];
 return '<span class="card">'+icon(a.color+a.kind)+'<span class="card-body"><b>'+esc(name||a.name)+'</b>'+
   [desc(a.play),desc(a.discard),a.invite].map((text,k)=>'<span class="card-line effect'+k+(active===k?' focus-effect':'')+'"><b>'+['내기','버리기','초대'][k]+'</b><span>'+esc(text)+'</span></span>').join('')+'</span></span>'
}
function personal(p){
 return panel(p.name+' · 궁정', '<div class="res">'+resource(p)+'</div>'+row('저장 공간',p.res.reduce((a,b)=>a+b)+' / '+(p.black+3))+row('책',p.dinah?'보유 '+p.books[0]+'권 · 누적 '+p.earnedBooks+'권':p.books.map((n,i)=>E.bookNames[i]+' '+n).join(' · '))+row('발자국',two(c=>color(c,side[c]+' '+p.cat[c])))+row('왕관',two(c=>color(c,side[c]+' '+p.crowns[c])))+
 row('감옥',Object.entries(s.jail||{}).map(([v,ids])=>ids.filter(i=>i===p.id).map(()=>side[+v[0]]+' '+names[v[1]]).join(' ')).filter(Boolean).join(' · ')||'비어 있음'))+
 panel('손패 '+p.hand.length+' · 덱 '+p.deck.length+' · 버림 '+p.discard.length,p.id===0?p.hand.map(id=>miniCard(id)).join(''):'상대의 손패는 공개되지 않습니다.')+
 (p.id===0?panel('버린 카드',p.discard.map(id=>miniCard(id)).join('')||'없음'):'')+
 panel('초대 '+p.invited.length,p.invited.map(id=>row(card(id).name,E.invitation(p,id)+'점')).join('')||'없음')+
 panel('보유 책갈피',p.marks.map(i=>'<p>'+E.markText(i)+(s.current===p.id&&s.flags.includes(i)?' · 사용함':'')+'</p>').join('')||'없음')+panel('살아 있는 꽃',flowerText(p))
}
function market(){
 return s.market.map((_,i)=>panel(grades[i+1]+' · 더미 '+s.stocks[i].length+'장',E.marketRow(s,i).map((v,k)=>'<div class="offer"><small>'+['무료','시간 1','자원 1'][k]+'</small>'+(v?miniCard(v):k===2||!s.stocks[i].length?'소진':'휴식 때 보충')+'</div>').join(''))).join('')
}
function summaryWishes(p){
 return two(c=>panel(color(c)+' 고양이 '+p.cat[c]+'칸 · '+(p.cat[c]>=10?'두 소원':p.cat[c]>=6?'한 소원':'6칸부터 정산'),
 s.wishes.slice(c*2,c*2+2).map(id=>row(E.wishes[id][0],E.wishes[id][1]+'/'+E.wishes[id][2]+'점 · 현재 '+E.wishPoints(s,p,id))).join('')))
}
function overview(p){
 return panel('내 손패 · '+p.hand.length,p.hand.map(id=>miniCard(id)).join('')+row('덱 '+p.deck.length+' · 버림 '+p.discard.length,'초대 '+p.invited.length))+panel('행동판',actions(p))+summaryWishes(p)
}

const rules=[
 ['한 차례','손에서 한 장을 버려 버리기 보상을 받고 다른 한 장을 내세요. 말의 색·종류가 맞는 말을 움직이거나 감옥에서 구출합니다. 양색은 두 진영 중 하나를 고릅니다.'],
 ['체스판','가능한 목적지는 청록색 원입니다. 폰은 앞으로 한 칸, 잡을 때만 대각선으로 움직입니다. 막힌 말은 제자리에서 발동합니다. 구출한 말은 자기 색 세 줄에 놓고, 감옥 주인은 시간 1을 받습니다. 폰이 끝줄에 닿으면 발자국을 받고 다시 놓습니다.'],
 ['자원과 행동','도착한 가로줄의 자원을 먼저 받고 세로줄의 행동을 합니다. 빨강은 케이크, 흰색은 토스트를 사용하며 차는 공용입니다. ★ 열은 원하는 자원 1개를 더 냅니다. 행동을 포기하면 시간 2를 받습니다. 앨리스 전진과 왕관은 반드시 받습니다. 시간과 점수는 자동으로 더하고, 다른 보상은 개별로 거절할 수 있습니다.'],
 ['시간과 반복','시간 3 또는 빈 검은 큐브 하나로 자원 하나를 대신 낼 수 있습니다. 시간은 10까지 보관하며 초과분은 영향력 점수로 바뀝니다. 시간 6을 내면 같은 색의 같은 행동을 한 번 더 할 수 있습니다. 반복할 때 행동 비용은 새로 냅니다.'],
 ['연회와 휴식','초대한 카드는 덱에서 빠져 종료 때 점수를 줍니다. 초대한 뒤에도 손패와 덱의 카드가 합쳐서 3장 이상이어야 합니다. 버린 카드는 이 수에 포함되지 않습니다. 카드를 내기 전에 손패가 비는 초대도 할 수 없습니다. 휴식 때 손패를 3장으로 맞추고, 시장의 진열 두 칸을 왼쪽부터 채우며, 도달한 소원을 모두가 정산합니다. 오른쪽 더미 맨 위 카드는 가져가면 곧바로 다음 카드가 보입니다.'],
 ['앨리스와 왕관','하트와 다이아몬드의 3·4·5번째 보상은 앨리스 전진, 미니 행동, 왕관입니다. 왕관은 소원 칸을 건너뛰어 앞 칸 점수의 두 배를 줍니다. 놓을 곳이나 남은 왕관이 없으면 왕관 없이 10점만 받습니다. 마지막 왕관을 쓰면 그 라운드를 마칩니다.'],
 ['대관식','더 전진한 색의 왕관마다 8점, 그 색의 소원은 백금 점수입니다. 동률이면 모든 왕관이 8점이며 백금은 없습니다. 고양이 6칸은 소원 하나, 10칸은 둘을 더합니다. 초대와 책갈피까지 합쳐 가장 높은 사람이 승리합니다.'],
 ['디나','기차 카드 두 장 중 남긴 카드로 반대 진영에서 시작합니다. 전용 카드에 맞춰 잡기와 구출을 우선하며 자원 위치로 색과 반복을 정합니다. 킹은 활성 색 발자국 2개를 받습니다. 비숍은 가장 높은 등급에서 마지막으로 얻은 카드를 초대합니다. 책 2권마다 책갈피 1장을 받습니다. 동률 선택은 자동으로 결정합니다.']
];
function opening(confirmNew=false){
 return '<div class="start"><div class="royal">'+crowns+'</div><div class="kicker">THROUGH THE LOOKING GLASS</div><h1>Queen Alice</h1><h2>퀸 앨리스</h2><p>체스 말을 움직여 연회를 준비하세요.<br>어느 쪽 앨리스가 왕관을 차지할까요?</p>'+
 '<div class="settings"><label>게임 구성<select id="people">'+['1인 · 디나와 대결','2인 · 나와 AI 1명','3인 · 나와 AI 2명','4인 · 나와 AI 3명'].map((v,i)=>'<option value="'+(i+1)+'" '+(i===1?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'+
 '<label id="diff" hidden>디나 난이도<select id="difficulty"><option>쉬움 · 초록</option><option selected>보통 · 보라</option><option>어려움 · 주황</option><option>매우 어려움 · 파랑</option></select></label>'+
 '<label id="lead">선 플레이어<select id="first"><option>나</option><option>무작위</option><option>AI</option></select></label>'+
 (confirmNew?'<p>새 게임을 시작하면 현재 진행을 덮어씁니다.</p>':'')+button('start',confirmNew?'새 게임 시작':'게임 시작','primary')+button('rules','게임 방법')+'</div><small>TTS 구성 · 2026년 10월 영문 규칙 반영</small></div>'
}
function show(name,content){
 dialog.innerHTML='<div class="bar"><h2>'+name+'</h2>'+button('close','닫기','','data-close')+'</div><div class="sheet">'+content+'</div>';
 if(!dialog.open)dialog.showModal();dialog.querySelector('.sheet').scrollTop=0;clearTimeout(timer)
}
function close(){if(dialog.open)dialog.close()}
function save(){
 try{storage.setItem(format,JSON.stringify({format,state:s,history:history.slice(-12)}));err=''}
 catch(e){err='저장 실패 · 저장 공간을 확인해 주세요.'}
}
function load(){
 try{
   const data=JSON.parse(storage.getItem(format));
   if(data?.format===format&&E.validate(E.upgrade(data.state)).ok){s=data.state;history=(data.history||[]).map(E.upgrade);[...history,s].reduce(rememberGarden)}
   else if(data)err='저장본을 확인할 수 없습니다. 새 게임을 시작하면 기존 저장을 덮어씁니다.'
 }catch{err='저장본을 열 수 없습니다. 새 게임을 시작하면 기존 저장을 덮어씁니다.'}
}
function results(){
 const t=s.result;
 return '<h2>'+t.winners.map(i=>s.players[i].name).join(' · ')+' '+(t.winners.length===1?'승리':'공동 승리')+'</h2>'+t.rows.map(r=>panel(s.players[r.id].name+' · '+r.total+'점',
   row('게임 중 획득',r.base)+row('왕관',r.crown)+row('앨리스의 소원',r.wish)+row('초대',r.invited)+row('책갈피',r.marks)+(r.solo?row('디나 추가점',r.solo):''))).join('')+button('settings','새 게임','primary')
}
function choice(o,i,full){
 const type=q().type,has=['discard','play','extra','trim','buy','invite'].includes(type)&&o.id!==undefined;
 const flag=hint===i?'✦ ':'',cls='option'+(hint===i?' advised':'')+(o.skip||o.decline?' skip':'');
 if(has&&full){
   const extra=type==='buy'?o.info.split(' · 내기 ')[0]:type==='play'?o.info.split(' · ').at(-1):type==='invite'?o.info.split(' · ')[0]:type==='trim'?'보상 없이 버리기':'';
   return button('take:'+i,miniCard(o.id,type,flag+o.label)+(extra?'<small>'+esc(extra)+'</small>':''),cls+' full-card')
 }
 // The compact row should only describe what the current choice will do.
 const info=has&&['discard','extra','buy'].includes(type)?o.info.split(' · 내기 ')[0]:o.info;
 return button('take:'+i,(has?icon((o.c??card(o.id).color)+card(o.id).kind):'')+'<span><b>'+flag+esc(o.label)+'</b>'+(info?'<small>'+esc(info)+'</small>':'')+'</span>',cls)
}
function choices(full=false,filter=()=>true){
 return options.map((o,i)=>filter(o)?choice(o,i,full):'').join('')
}
function schedule(){
 clearTimeout(timer);
 if(!s||paused||s.result||!turn().isAI||dialog.open)return;
 timer=setTimeout(()=>{
   if(paused||dialog.open||!turn().isAI)return;
   const before=s.current;
   try{
     for(let i=0;i<120&&before===s.current&&turn().isAI&&!s.result;i++)s=rememberGarden(s,E.act(s,E.suggest(s)));
     save();render()
   }catch(e){paused=true;err='AI 진행 중 오류 · '+e.message;render()}
 },wait)
}
function render(){
 clearTimeout(timer);
 const meta='<div class="tools"><button data-panel="rules" data-do="rules">게임 방법</button><button data-panel="settings" data-do="settings">설정</button><button data-panel="history" data-do="log">진행 기록</button></div>';
 if(!s){root.innerHTML='<div class="welcome">'+opening(!!err)+(err?'<p>'+esc(err)+'</p>':'')+'</div>'+meta;return}
 const p=user(),acting=turn(),auto=acting.isAI&&!s.result;
 const key=[s.turn,s.current,q().type].join('/');
 if(key!==decisionKey&&!auto&&['play','move','spawn'].includes(q().type))view='chess';
 decisionKey=key;
 const inspecting=view!=='chess';
 const rail=root.querySelector('.bookmarks');if(rail)bookScroll=rail.scrollLeft;
 const scrolls=[...root.querySelectorAll('aside')].map(a=>a.scrollTop);
 options=s.result?[]:E.legal(s);
 const top='<div class="top"><div><b>'+(s.result?'게임 종료':s.phase==='setup'?'연회 준비':s.round+'R · '+acting.name)+'</b><small>'+crowns+' '+s.crowns+' 남음</small></div>'+
 button('undo','↶','plain','aria-label="직전 선택 취소" '+(history.length&&!s.result?'':'disabled'))+
 button('pause',paused?'▷':'Ⅱ','plain','aria-label="AI 일시정지 또는 재개"')+
 button('hint','✦ 추천','plain',auto||s.result?'disabled':'')+'</div>';
 let text=title(),isMove=['move','spawn'].includes(q().type),list=choices(false,o=>source===null||o.from===source);
 let feed=err|| (hint!==null?('추천 · '+options[hint].label+'　'+options[hint].info):source!==null?coord(source)+' 출발 · 원을 눌러 도착지 선택':isMove?'청록색 원을 눌러 이동하세요. 점선은 출발할 말입니다.':s.log[0]||'기차 카드를 한 장 고르고 진영을 정하세요.');
 chessFeed=button(hint!==null?'why':'log',esc(feed),'feed'+(err?' bad':''));
 const dock='<div class="qa-decisions'+(expanded?' expanded':'')+'"><div class="bar"><b>'+text+'</b>'+
 (source!==null?button('clear','전체 말'):'')+
 (auto?button('pause',paused?'계속':'일시정지'):s.result?button('results','점수표'):(options.length>2?button('expand',expanded?'접기':'펼치기'):'')+button('all','전체보기 '+options.length,'all'))+
 '</div>'+(s.result?button('results','대관식 점수와 승자 보기','primary'):auto?'<p>'+esc(s.log[0]||'기차 카드 선택 중')+'</p>':'<div class="choices count'+options.length+'">'+list+'</div>')+'</div>';
 root.innerHTML=top+'<div class="res">'+resource(p,true,p.flowers[3]>=2&&p.res[2]&&!auto&&!s.result&&q().type!=='pay')+button('personal:0','★ '+p.vp,'vp')+'</div>'+
 '<div class="stage"><aside>'+overview(p)+'</aside><div class="center">'+tracks()+'<div class="pad">'+(inspecting?area(view):board())+'</div>'+feedLine()+'</div>'+
 '<aside>'+panel('플레이어','<div class="roster">'+s.players.map(v=>button('personal:'+v.id,v.name+'<br>'+v.vp+'점 · ♛'+(v.crowns[0]+v.crowns[1]),'player owner'+v.id)).join('')+'</div>')+market()+'</aside></div>'+dock+
 '<nav>'+['내 판',inspecting?'체스판':'행동판','시장','소원','상대'].map((v,i)=>button(['personal:0','actions','market','wishes','others'][i],v)).join('')+'</nav>'+meta;
 root.querySelectorAll('aside').forEach((a,i)=>a.scrollTop=scrolls[i]||0);
 if(view===2)root.querySelector('.bookmarks').scrollLeft=bookScroll;
 if(hint!==null)root.querySelector('.advised')?.scrollIntoView({block:'nearest'});
 schedule()
}
function take(idx){
 if(s.result||turn().isAI)return;
 const before=s;
 try{
   s=rememberGarden(s,E.act(s,idx));
   history.push(before);if(history.length>24)history.shift();
   close();source=null;hint=null;expanded=false;save();render();
   if(s.result)show('대관식',results())
 }catch(e){err='선택 처리 오류 · '+e.message;render();throw e}
}
function cell(i){
 let v=s.board[i],unit=v?side[+v[0]]+' '+names[v[1]]:'빈칸',g=E.rowGood[Math.floor(i/5)],a=E.colSuit[i%5];
 if(!s.result&&!turn().isAI&&['move','spawn'].includes(q().type)){
   const list=options.filter(o=>o.to===i&&(source===null||o.from===source));
   if(list.length===1){take(options.indexOf(list[0]));return}
   if(list.length){show(coord(i)+' 도착','<div class="options">'+choices(true,o=>list.includes(o))+'</div>');return}
   if(options.some(o=>o.from===i)){source=source===i?null:i;render();return}
 }
 show(coord(i)+' · '+unit,panel('칸 효과',row('자원',goods[g]||'원하는 자원 1개')+row('행동',suits[a]||'자유 · 자원 1개 추가'))+
 (v?panel('현재 이동 가능 칸',E.destinations(s.board,i).map(coord).join(' · ')):'')+button(a>=0?'area:'+a:'actions','행동판 확인'))
}
function run(key){
 const [k,val]=key.split(':'),i=Number(val);
 switch(k){
 case 'start':{
   const n=+document.getElementById('people').value,mode=document.getElementById('first').selectedIndex;
   const first=n===1||!mode?0:mode===1?Math.floor(Math.random()*n):1+Math.floor(Math.random()*(n-1));
   const difficulty=document.getElementById('difficulty').selectedIndex;
   close();view='chess';lastArea=0;bookScroll=0;s=E.newGame({players:n,first,difficulty});history=[];paused=false;expanded=false;source=null;hint=null;save();render();break
 }
 case 'settings':if(s)show('게임 설정',opening(true));break;
 case 'close':close();break;
 case 'undo':if(history.length&&!s.result){s=history.pop();source=null;hint=null;expanded=false;save();render()}break;
 case 'pause':paused=!paused;render();break;
 case 'hint':hint=hint===null?E.suggest(s):null;source=null;render();break;
 case 'take':take(i);break;
 case 'tea':take(-1);break;
 case 'expand':expanded=!expanded;render();break;
 case 'clear':source=null;render();break;
 case 'all':show(title(),'<div class="options">'+choices(true)+'</div>');break;
 case 'why':if(hint!==null)show('추천 선택',choice(options[hint],hint,true));break;
 case 'log':show('진행 기록',s?.log.map(t=>'<p>'+esc(t)+'</p>').join('')||'아직 진행 기록이 없습니다.');break;
 case 'cell':cell(i);break;
 case 'area':changeView(i);break;
 case 'actions':changeView(view==='chess'?lastArea:'chess');break;
  case 'market':show('카드 시장',market());break;
 case 'wishes':show('앨리스의 소원',wishes()+'<p>진행 중 두루마리 칸에서 모두 정산합니다. 종료 때에는 고양이 진척에 따라 다시 점수를 받습니다.</p>');break;
 case 'others':show('상대',s.players.slice(1).map(v=>panel(button('personal:'+v.id,v.name+' · '+v.vp+'점 · 개인판','player owner'+v.id),(v.dinah?row('디나 자원',side[s.botSide]+' '+(s.botRow+1)+'행'):'<div class="res">'+resource(v)+'</div>')+actions(v))).join(''));break;
 case 'personal':show(s.players[i].name+' · 개인판',personal(s.players[i]));break;
 case 'rules':show('게임 방법',rules.map(r=>panel(r[0],r[1])).join(''));break;
 case 'results':show('대관식',results());break
 }
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-do]');if(b&&!b.disabled){if(b.dataset.do==='inspect')inspectSpace(b);else run(b.dataset.do)}});
document.addEventListener('change',e=>{if(e.target.id==='people'){document.getElementById('diff').hidden=e.target.value!=='1';document.getElementById('lead').hidden=e.target.value==='1'}});
dialog.addEventListener('close',schedule);
window.QueenAliceApp={state:()=>s,render};
load();render()
})();
