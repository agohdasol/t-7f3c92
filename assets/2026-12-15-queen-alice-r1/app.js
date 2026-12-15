(function(){
'use strict';
const E=window.QueenAlice,root=document.getElementById('app'),dialog=document.getElementById('detail'),storage=window.SoloStorage||localStorage,format='queenalice-save-v1';
const {side,names,grades,goods,card,desc,suits,flowers,coord}=E;
let s=null,history=[],options=[],hint=null,paused=false,timer=0,source=null,err='',wait=450,expanded=false;
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const button=(k,text,cls='',att='')=>'<button type="button" data-do="'+k+'" class="'+cls+'" '+att+'>'+text+'</button>';
const row=(a,b)=>'<div class="row"><span>'+a+'</span><strong>'+b+'</strong></div>',panel=(head,body)=>'<section><h3>'+head+'</h3>'+body+'</section>';
const two=f=>[0,1].map(f).join(''),user=()=>s.players[0],turn=()=>s.players[s.current],q=()=>s.q[0]||{};
const color=(c,txt=side[c])=>'<b class="side c'+c+'">'+txt+'</b>';
const resource=(p,short=false)=>p.res.map((x,i)=>'<span class="good g'+i+'">'+(short?['케이크','토스트','차'][i]:goods[i])+' <b>'+x+'</b></span>').join('')+'<span>시간 <b>'+p.time+'</b></span>';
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
 let h='<span class="corner">행 ↓</span>'+['♥','♠','★','♣','♦'].map((v,i)=>'<b class="col h'+i+'"><span>'+v+'</span>'+['정원','전령','자유','나무','벽'][i]+'</b>').join('');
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
function milestones(p,i,c){
 const v=[p.heart[c],p.msg[c],E.heights[p.tree[c]],p.bricks[c].length][i],stops=[[3,4,5],[4,8,12],[3,4],[3,4,5]][i];
 return color(c,(c?'흰 ':'빨 ')+v+'/'+stops.at(-1))
}
function actions(p){
 return suits.map((v,i)=>button('area:'+i,'<b>'+v+'</b> '+two(c=>milestones(p,i,c))+'<span>›</span>','area')).join('')
}
function area(i){
 const p=user();
 let subtitle=['정원사는 첫 배치가 무료입니다. 이후 한 구역 이동마다 차 1개를 냅니다. 같은 꽃은 두 개까지 효과가 커집니다.',
 '1·2칸은 해당 색 자원 1·2개, 3칸은 해당 색 자원 2개와 차 1개입니다. 4·8·12번에 들어갈 때 봉인 보상을 받습니다.',
 '화살표 하나를 따라 이동합니다. 첫 방문 때 흰 책이 있는 칸은 가려진 보상을 흰 책으로 바꿔 받습니다. 이동 후 책갈피 1개를 살 수 있습니다.',
 '달걀 쪽이 1열입니다. 열에서 가장 낮은 빈칸에 놓으며 3·4열은 차 1개가 더 필요합니다. 달걀과 같은 층은 2점, 완성하면 4점입니다.'][i];
 let body=two(c=>{
   let data='';
   if(i===0){
     data=row('다음 하트',p.heart[c]===5?'완료':goods[c]+' '+E.heartCost[p.heart[c]]+' → '+desc(E.heartReward(c)[p.heart[c]]));
     s.garden[c].forEach((a,j)=>data+=row((s.gardener[c]===j?'♟ ':'')+E.gardenNames[c][j],a.filter(v=>v!==null).map(v=>typeof v==='number'?flowers[v]+' 꽃':desc(v,c)).join(' / ')||'가득 참'))
   }else if(i===1){
     data=E.messenger.slice(1).map((a,j)=>row((p.msg[c]===j+1?'▶ ':'')+(j+1)+' · '+grades[E.level(j+1)]+(s.seals[c].includes(j+1)?' ✓':''),a.map((v,k)=>desc(E.msgReward(c,j+1,k),c)).join(' / '))).join('')
   }else if(i===2){
     data=row('내 쌍둥이',p.tree[c]+'번 · '+E.heights[p.tree[c]]+'층')+s.players.map(v=>row(v.name,v.tree[c]+'번')).join('')
   }else{
     data='<div class="wall">'+s.wall[c].map((a,r)=>'<small>'+(E.egg(s,c)===r?'◆ ':'')+goods[c].replace('체리 ','').replace('버터 ','')+' '+E.wallCost[r]+'</small>'+a.map((v,k)=>'<span class="'+(v===null?'':'built')+'">'+(v===null?desc(E.wallReward(c,r,k),c):v===-1?'—':esc(s.players[v].name))+'</span>').join('')).reverse().join('')+'</div>'+row('남은 다이아몬드',E.brickReward(c).filter((x,j)=>!p.bricks[c].includes(j)).map(x=>desc(x,c)).join(' / ')||'없음')
   }
   return panel(side[c]+' · '+milestones(p,i,c),data)
 });
 if(i===2)body+=panel('나무 칸',E.treeRewards.slice(1).map((x,k)=>row(k+1+'번 · '+E.heights[k+1]+'층',desc(x)+(s.whiteBooks.includes(k+1)?' · 첫 방문 흰 책':''))).join(''))+panel('남은 책갈피',[...new Set(s.marks.map(j=>E.markCost(j).split('').map(x=>['흰','초록','파랑'][x]||'임의').join('+')+' → '+E.markText(j)))].map(x=>'<p>'+x+'</p>').join(''));
 if(i===0)body+=panel('살아 있는 꽃',flowerText(p));
 return '<p>'+subtitle+'</p>'+body
}
function flowerText(p){
 return ['자유 열 비용 면제 / 중앙 네 줄 시간 1·2·2·1','반복 시간 5 / 반복 자원 1 할인','손패 5장 / 시장 등급 차이만큼 시간 지불·획득','시간 2로 자원 대납 / 차 1을 시간 2로 교환'].map((v,i)=>row(flowers[i]+' '+p.flowers[i],v)).join('')
}
function miniCard(id,info=true){
 const a=card(id);
 return '<div class="card">'+icon(a.color+a.kind)+'<div><b>'+a.name+'</b><div>내기 '+desc(a.play)+' · 버리기 '+desc(a.discard)+'</div>'+(info?'<small>초대 '+a.invite+'</small>':'')+'</div></div>'
}
function personal(p){
 return panel(p.name+' · 궁정', '<div class="res">'+resource(p,true)+'</div>'+row('저장 공간',p.res.reduce((a,b)=>a+b)+' / '+(p.black+3))+row('책',p.dinah?'보유 '+p.books[0]+'권 · 누적 '+p.earnedBooks+'권':p.books.map((n,i)=>E.bookNames[i]+' '+n).join(' · '))+row('발자국',two(c=>color(c,side[c]+' '+p.cat[c])))+row('왕관',two(c=>color(c,side[c]+' '+p.crowns[c])))+
 row('감옥',Object.entries(s.jail||{}).map(([v,ids])=>ids.filter(i=>i===p.id).map(()=>side[+v[0]]+' '+names[v[1]]).join(' ')).filter(Boolean).join(' · ')||'비어 있음'))+
 panel('손패 '+p.hand.length+' · 덱 '+p.deck.length+' · 버림 '+p.discard.length,p.id===0?p.hand.map(id=>miniCard(id)).join(''):'상대의 손패는 공개되지 않습니다.')+
 (p.id===0?panel('버린 카드',p.discard.map(id=>miniCard(id)).join('')||'없음'):'')+
 panel('초대 '+p.invited.length,p.invited.map(id=>row(card(id).name,E.invitation(p,id)+'점')).join('')||'없음')+
 panel('보유 책갈피',p.marks.map(i=>'<p>'+E.markText(i)+(s.current===p.id&&s.flags.includes(i)?' · 사용함':'')+'</p>').join('')||'없음')+panel('살아 있는 꽃',flowerText(p))
}
function market(full){
 return s.market.map((_,i)=>panel(grades[i+1]+' · 더미 '+s.stocks[i].length+'장',E.marketRow(s,i).map((v,k)=>'<div class="offer"><small>'+['무료','시간 1','자원 1'][k]+'</small>'+(v?miniCard(v,full):k===2||!s.stocks[i].length?'소진':'휴식 때 보충')+'</div>').join(''))).join('')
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
   if(data?.format===format&&E.validate(E.upgrade(data.state)).ok){s=data.state;history=(data.history||[]).map(E.upgrade)}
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
 const detail=has&&full?miniCard(o.id):'';
 return button('take:'+i,(has&&!full?icon((o.c??card(o.id).color)+card(o.id).kind):'')+'<span><b>'+(hint===i?'✦ ':'')+esc(o.label)+'</b>'+(o.info?'<small>'+esc(o.info)+'</small>':'')+detail+'</span>','option'+(hint===i?' advised':'')+(o.skip||o.decline?' skip':''))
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
     for(let i=0;i<120&&before===s.current&&turn().isAI&&!s.result;i++)s=E.act(s,E.suggest(s));
     save();render()
   }catch(e){paused=true;err='AI 진행 중 오류 · '+e.message;render()}
 },wait)
}
function render(){
 clearTimeout(timer);
 const meta='<div class="tools"><button data-panel="rules" data-do="rules">게임 방법</button><button data-panel="settings" data-do="settings">설정</button><button data-panel="history" data-do="log">진행 기록</button></div>';
 if(!s){root.innerHTML='<div class="welcome">'+opening(!!err)+(err?'<p>'+esc(err)+'</p>':'')+'</div>'+meta;return}
 const p=user(),acting=turn(),auto=acting.isAI&&!s.result;
 options=s.result?[]:E.legal(s);
 const top='<div class="top"><div><b>'+(s.result?'게임 종료':s.phase==='setup'?'연회 준비':s.round+'R · '+acting.name)+'</b><small>'+crowns+' '+s.crowns+' 남음</small></div>'+
 button('undo','↶','plain','aria-label="직전 선택 취소" '+(history.length&&!s.result?'':'disabled'))+
 button('pause',paused?'▷':'Ⅱ','plain','aria-label="AI 일시정지 또는 재개"')+
 button('hint','✦ 추천','plain',auto||s.result?'disabled':'')+'</div>';
 let text=title(),isMove=['move','spawn'].includes(q().type),list=choices(false,o=>source===null||o.from===source);
 let feed=err|| (hint!==null?('추천 · '+options[hint].label+'　'+options[hint].info):source!==null?coord(source)+' 출발 · 원을 눌러 도착지 선택':isMove?'청록색 원을 눌러 이동하세요. 점선은 출발할 말입니다.':s.log[0]||'기차 카드를 한 장 고르고 진영을 정하세요.');
 const dock='<div class="qa-decisions'+(expanded?' expanded':'')+'"><div class="bar"><b>'+text+'</b>'+
 (source!==null?button('clear','전체 말'):'')+
 (auto?button('pause',paused?'계속':'일시정지'):s.result?button('results','점수표'):(options.length>2?button('expand',expanded?'접기':'펼치기'):'')+button('all','전체보기 '+options.length,'all'))+
 '</div>'+(s.result?button('results','대관식 점수와 승자 보기','primary'):auto?'<p>'+esc(s.log[0]||'기차 카드 선택 중')+'</p>':'<div class="choices count'+options.length+'">'+list+'</div>')+'</div>';
 root.innerHTML=top+'<div class="res">'+resource(p,true)+button('personal:0','★ '+p.vp,'vp')+
 (p.flowers[3]>=2&&p.res[2]&&!auto&&!s.result&&q().type!=='pay'?button('tea','차→시간','tea'):'')+'</div>'+
 '<div class="stage"><aside>'+overview(p)+'</aside><div class="center">'+tracks()+'<div class="pad">'+board()+'</div>'+button(hint!==null?'why':'log',esc(feed),'feed'+(err?' bad':''))+'</div>'+
 '<aside>'+panel('플레이어','<div class="roster">'+s.players.map(v=>button('personal:'+v.id,v.name+'<br>'+v.vp+'점 · ♛'+(v.crowns[0]+v.crowns[1]),'player owner'+v.id)).join('')+'</div>')+market(false)+'</aside></div>'+dock+
 '<nav>'+['내 판','행동판','시장','소원','상대'].map((v,i)=>button(['personal:0','actions','market','wishes','others'][i],v)).join('')+'</nav>'+meta;
 if(hint!==null)root.querySelector('.advised')?.scrollIntoView({block:'nearest'});
 schedule()
}
function take(idx){
 if(s.result||turn().isAI)return;
 const before=s;
 try{
   s=E.act(s,idx);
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
   close();s=E.newGame({players:n,first,difficulty});history=[];paused=false;expanded=false;source=null;hint=null;save();render();break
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
 case 'area':show(suits[i],area(i));break;
 case 'actions':show('행동판',actions(user())+'<p>각 행동을 눌러 칸별 비용과 보상을 확인하세요.</p>'+button('rules','게임 방법'));break;
 case 'market':show('카드 시장',market(true));break;
 case 'wishes':show('앨리스의 소원',wishes()+'<p>진행 중 두루마리 칸에서 모두 정산합니다. 종료 때에는 고양이 진척에 따라 다시 점수를 받습니다.</p>');break;
 case 'others':show('상대',s.players.slice(1).map(v=>panel(button('personal:'+v.id,v.name+' · '+v.vp+'점 · 개인판','player owner'+v.id),(v.dinah?row('디나 자원',side[s.botSide]+' '+(s.botRow+1)+'행'):'<div class="res">'+resource(v,true)+'</div>')+actions(v))).join(''));break;
 case 'personal':show(s.players[i].name+' · 개인판',personal(s.players[i]));break;
 case 'rules':show('게임 방법',rules.map(r=>panel(r[0],r[1])).join(''));break;
 case 'results':show('대관식',results());break
 }
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-do]');if(b&&!b.disabled)run(b.dataset.do)});
document.addEventListener('change',e=>{if(e.target.id==='people'){document.getElementById('diff').hidden=e.target.value!=='1';document.getElementById('lead').hidden=e.target.value==='1'}});
dialog.addEventListener('close',schedule);
window.QueenAliceApp={state:()=>s,render};
load();render()
})();
