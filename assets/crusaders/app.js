(function(){
'use strict';
const E=window.Crusaders,G=window.CrusadersGuide,ai=window.CrusadersAI,$=id=>document.getElementById(id),root=$('app'),dlg=$('detail');
const storage=window.SoloStorage||localStorage,key='crusaders-save-v1',guideKey='crusaders-lesson-v1';
const colors=['#50eed5','#ff967a','#cbb0ff','#ffdf72'],roman=E.levels,B=E.buildings,A=E.actions;
const modes={standard:'표준 게임',first:'첫 번째 표준 게임',learn:'게임 배우기',random:'예측 불가',custom:'기사의 마상시합'};
const art='<svg viewBox="0 0 320 214" aria-hidden="true" class="crest"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#112438"/><stop offset="1" stop-color="#277286"/></linearGradient><linearGradient id="sun" x2="0" y2="1"><stop stop-color="#ffefac"/><stop offset="1" stop-color="#d47839"/></linearGradient><linearGradient id="gold"><stop stop-color="#a96a31"/><stop offset=".38" stop-color="#ffe7a3"/><stop offset="1" stop-color="#c48342"/></linearGradient></defs><g transform="translate(160 103)" fill="none" stroke="#ddae62"><circle r="98" opacity=".5"/><circle r="94" opacity=".75" stroke-dasharray="1 6" stroke-width="4"/><circle r="87" fill="url(#sky)"/><circle r="69" fill="url(#sun)"/><path transform="rotate(0)" d="M-2 -72L0 -84 2 -72" fill="#f8c879" stroke="none"/><path transform="rotate(15)" d="M-2 -72L0 -84 2 -72" fill="#f8c879" stroke="none"/><path transform="rotate(30)" d="M-2 -72L0 -84 2 -72" fill="#f8c879" stroke="none"/><path transform="rotate(45)" d="M-2 -72L0 -84 2 -72" fill="#f8c879" stroke="none"/><path transform="rotate(60)" d="M-2 -72L0 -84 2 -72" fill="#f8c879" stroke="none"/><path transform="rotate(75)" d="M-2 -72L0 -84 2 -72" fill="#f8c879" stroke="none"/><path transform="rotate(90)" d="M-2 -72L0 -84 2 -72" fill="#f8c879" stroke="none"/><path transform="rotate(105)" d="M-2 -72L0 -84 2 -72" fill="#f8c879" stroke="none"/><path transform="rotate(120)" d="M-2 -72L0 -84 2 -72" fill="#f8c879" stroke="none"/><path transform="rotate(135)" d="M-2 -72L0 -84 2 -72" fill="#f8c879" stroke="none"/><path transform="rotate(150)" d="M-2 -72L0 -84 2 -72" fill="#f8c879" stroke="none"/><path transform="rotate(165)" d="M-2 -72L0 -84 2 -72" fill="#f8c879" stroke="none"/><path transform="rotate(180)" d="M-2 -72L0 -84 2 -72" fill="#f8c879" stroke="none"/><path transform="rotate(195)" d="M-2 -72L0 -84 2 -72" fill="#f8c879" stroke="none"/><path transform="rotate(210)" d="M-2 -72L0 -84 2 -72" fill="#f8c879" stroke="none"/><path transform="rotate(225)" d="M-2 -72L0 -84 2 -72" fill="#f8c879" stroke="none"/><path transform="rotate(240)" d="M-2 -72L0 -84 2 -72" fill="#f8c879" stroke="none"/><path transform="rotate(255)" d="M-2 -72L0 -84 2 -72" fill="#f8c879" stroke="none"/><path transform="rotate(270)" d="M-2 -72L0 -84 2 -72" fill="#f8c879" stroke="none"/><path transform="rotate(285)" d="M-2 -72L0 -84 2 -72" fill="#f8c879" stroke="none"/><path transform="rotate(300)" d="M-2 -72L0 -84 2 -72" fill="#f8c879" stroke="none"/><path transform="rotate(315)" d="M-2 -72L0 -84 2 -72" fill="#f8c879" stroke="none"/><path transform="rotate(330)" d="M-2 -72L0 -84 2 -72" fill="#f8c879" stroke="none"/><path transform="rotate(345)" d="M-2 -72L0 -84 2 -72" fill="#f8c879" stroke="none"/></g><path fill="#3b6573" d="M2 155L64 108L99 128L120 101L209 145L261 103L320 155V167H0Z"/><path fill="#142a39" d="M0 156L32 140V109L24 108L39 83L54 108H47V131L56 133V123H62V129H71V120L84 95L96 120V141L230 136V111L240 92L250 111V124H257V130H266V117H272V89L281 69L292 89V146L320 156V169L160 186L0 169Z"/><path stroke="#e5a957" fill="none" d="M39 88V61L59 66L39 73M281 78V47L302 54L281 61M3 164L160 184L317 164"/><path d="M98 65Q132 62 160 38Q188 62 222 65V110Q222 166 160 202Q98 166 98 110Z" fill="#102338" stroke="url(#gold)" stroke-width="6"/><path d="M106 72Q131 70 160 49Q189 70 214 72V110Q214 160 160 192Q106 160 106 110Z" fill="#963c38"/><path d="M160 49Q189 70 214 72V110Q214 160 160 192Z" fill="#672b39"/><path fill="url(#gold)" stroke="#432f29" stroke-width="2" d="M129 154Q128 134 150 122L155 108L132 122L119 111L141 85L141 69L154 79Q199 73 195 139L200 154Z"/><path fill="#492f27" d="M143 94L152 92L146 98ZM161 84Q190 89 186 133Q184 99 161 84M127 109L132 107L129 112Z"/><path d="M129 160H193L184 166H138Z" fill="#f5ca81"/></svg>';
const join=a=>a.join(''),button=(doit,label,cls='',attr='')=>'<button data-do="'+doit+'" class="'+cls+'" '+attr+'>'+label+'</button>';
const line=(k,v)=>'<div class="line"><span>'+k+'</span><b>'+v+'</b></div>';
const dot=i=>'<i class="dot" style="background:'+colors[i]+'"></i>';
const row=(h,c)=>'<section><h3>'+h+'</h3>'+c+'</section>';
const options=(arr,sel)=>join(arr.map(([id,k])=>'<option value="'+id+'" '+(sel===id?'selected':'')+'>'+k+'</option>'));
const select=(id,label,arr,sel)=>'<label>'+label+'<select id="'+id+'">'+options(arr,sel)+'</select></label>';
let game=null,undo=[],s,page=null,pages,idx=-1,timer,paused=false,fast=false,list=[],recommend=-1,upgrade=false,error='',loadFailed=false;
const human=()=>!s.result&&!E.cur(s).isAI;
function save(){
 if(page)return;
 try{storage.setItem(key,JSON.stringify({format:key,state:game,history:undo,fast}));error=''}
 catch{error='저장 공간을 확인하세요. 이번 진행 상황을 저장하지 못했습니다.'}
}
function load(){
 try{
  const d=JSON.parse(storage.getItem(key));
  if(d){
   if(d.format!==key||!E.validate(d.state))throw Error();
   game=d.state;undo=(d.history||[]).slice(-10);fast=!!d.fast
  }
 }catch{loadFailed=true;error='저장된 판을 읽을 수 없습니다. 새 게임을 시작하면 기존 저장을 덮어씁니다.'}
 try{const st=JSON.parse(storage.getItem(guideKey));if(st?.active)idx=st.idx}catch{}
}
function setup(restart=false){
 return '<div class="welcome">'+(restart?'':art+'<div class="kicker">뜻 대 로　이 루 소 서</div><h1>크루세이더</h1><p>기사단을 이끌고 유럽에 영향력을 펼치세요.</p>')+
 '<div class="form"><div class="toggle"><input type="radio" name="edition" id="base" '+(!game?.exp?'checked':'')+'><label for="base">본판</label><input type="radio" name="edition" id="exp" '+(game?.exp?'checked':'')+'><label for="exp">신의 영향력 포함</label></div>'+
 select('count','인원',[2,3,4].map(n=>[n,'나 + 컴퓨터 '+(n-1)+'명']),game?.players.length||3)+
 select('difficulty','난이도',[['easy','쉬움'],['normal','보통'],['hard','어려움']],game?.difficulty||'normal')+
 select('mode','시작 방식',Object.entries(modes),game?.mode||'standard')+
 '<small id="modeNote"></small><label class="check"><input type="checkbox" id="noOrder" '+(game?.noOrder?'checked':'')+'>기사단 능력 없이 시작</label>'+
 (restart||loadFailed?'<p>기존 대전 저장이 새 판으로 교체됩니다.</p>':'')+button('start',restart?'새 게임 시작':'게임 시작','primary')+
 (!restart?'<div class="startlinks">'+button('tutorial','처음이라면 · 튜토리얼')+button('rules','게임 방법')+'</div>':'')+'</div></div>'
}
function modeNote(){
 const m=$('mode').value;$('noOrder').parentElement.hidden=['standard','custom'].includes(m);
 $('modeNote').textContent=({standard:'모두 같은 무작위 원판을 씁니다. 기사단 2장 중 1장을 고릅니다.',learn:'두 여행 쐐기가 향상된 고정 원판입니다. 차례 중 향상 행동을 쓰지 않습니다.',first:'여행부터 시작하는 고정 배열입니다. 향상은 직접 합니다.',random:'각자 다른 무작위 배열로 시작합니다.',custom:'원하는 기사단과 원판 순서를 직접 고릅니다.'})[m]
}
function popup(h,body,panel='info'){
 clearTimeout(timer);dlg.dataset.panel=panel;dlg.innerHTML='<header><h2>'+h+'</h2>'+button('close','닫기')+'</header><div class="content">'+body+'</div>';
 if(!dlg.open)dlg.showModal();dlg.querySelector('.content').scrollTop=0
}
function guide(n){
 pages??=G.lessons();idx=n>=0&&n<pages.length?n:-1;page=pages[idx]||null;upgrade=page?.h.startsWith('지금 행동')||false;recommend=-1;
 try{storage.setItem(guideKey,JSON.stringify({idx,active:!!page}))}catch{}
 render()
}
function guideBar(){
 return '<div class="guide"><div><b>'+ (idx+1)+' / '+pages.length+'</b>'+button('lessons','목차')+button('prev','이전','',''+(!idx?'disabled':''))+button('exit','나가기')+button('next',idx===pages.length-1?'완료':'다음','primary',page.idx>=0?'disabled':'')+'</div><article><strong>'+page.h+'</strong> '+page.body+(page.idx>=0?' <b>금색 선택지를 눌러 보세요.</b>':'')+'</article></div>'
}
function status(){
 return '<div class="status"><header><b>'+ (s.exp?'신의 영향력':'크루세이더')+'</b><span>'+s.round+'라운드</span><strong>'+(s.supply?'공급처 ◆ '+s.supply:'마지막 라운드')+'</strong>'+(!page?button('menu','메뉴'):'')+'</header><div class="players">'+join(s.players.map(p=>button('player:'+p.id,dot(p.id)+p.name+' <strong>'+p.vp+'</strong>'+(s.first===p.id?'<sup>선</sup>':''),p.id===s.current?'active':'')))+'</div></div>'
}
const foe=r=>['프','슬','사'][r.enemy.f]+E.strength(s,r.enemy.f);
const symbol=t=>({up:'↑',sow:'↻',end:'★'})[t.a]||A[t.a][0];
function hint(r){
 const abr=['성','교','농','은'];
 return r.bonus.map(t=>t.split(' ').map(c=>Array.from(c.slice(0,-2),x=>abr[x]).join('')+c.slice(-2)).join(' ')).join(' ')
}
function map(large=false){
 const p=s.players[0],width=s.board.length===36?552:618;
 const targets=list.filter(a=>a.id!==undefined&&human()&&(page?.idx==null||page.idx<0||a===list[page.idx])).map(a=>a.id);
 let txt='<svg class="map" preserveAspectRatio="none" viewBox="0 0 '+width+' 432" role="group" aria-label="유럽 지도">';
 txt+='<defs><linearGradient id="land" x2="0" y2="1"><stop stop-color="#305360"/><stop offset="1" stop-color="#1a3846"/></linearGradient><pattern id="ocean" width="34" height="17" patternUnits="userSpaceOnUse"><path d="M0 9Q8 3 17 9T34 9" fill="none" stroke="#2c5964" opacity=".33"/></pattern></defs><rect width="100%" height="100%" fill="url(#ocean)"/>';
 txt+='<g transform="translate(44 177)" stroke="#ad9967" fill="none"><circle r="29"/><circle r="25" stroke-dasharray="1 5"/><path d="M0-36L6-6L32 0L6 6L0 36L-6 6L-32 0L-6-6Z"/><path fill="#d5b371" d="M0-36V0L-6-6ZM0 36V0L6 6Z"/></g>';
 for(const r of s.board){
  const x=45+r.x*66,y=39+r.y*35,humanHere=p.knights.includes(r.id),on=targets.includes(r.id),knights=s.players.flatMap(q=>q.knights.filter(n=>n===r.id).map(()=>q.id));
  const color=on?'#ffcf6d':humanHere?colors[0]:r.enemy?'#9b665d':'#64828b';
  const bg=on?'#674426':humanHere?'#114c4b':r.enemy?'#462f35':r.houses.length?'#263955':'url(#land)';
  const text=(v,y,c='#fbefd1',size=18)=>'<text y="'+y+'" font-size="'+size+'" fill="'+c+'">'+v+'</text>';
  txt+='<g role="button" tabindex="0" aria-label="'+r.name+(r.enemy?' '+E.enemies[r.enemy.f]:'')+'" data-do="region:'+r.id+'" transform="translate('+x+' '+y+')"><path d="M-42 0L-21 -33H21L42 0L21 33H-21Z" stroke="'+color+'" stroke-width="'+(on||humanHere?3:1.3)+'" fill="'+bg+'"/>';
  let mid=r.enemy?foe(r):hint(r).split(' ')[0]||'';
  if(r.enemy&&r.enemy.f===2)mid+=' '+(r.enemy.reward===4?'부':B[r.enemy.reward][0]);
  const full=large||humanHere||on||!r.enemy||E.starts.includes(r.id);
  const name=r.name.length<=4?r.name:r.name.slice(0,3)+'…';
  const hasBottom=r.tile||r.coat>=0||knights.length,topY=hasBottom?-12:-5,midY=hasBottom?7:17;
  if(full||!r.bonus.length)txt+=text(name,topY,'#f5f2d9',name.length>3?14:18);
  else txt+=text(hint(r).split(' ')[0]+(hint(r).includes(' ')?'⁺':''),topY,'#ffd58f',16);
  if(r.houses.length){
   for(const [i,h] of r.houses.entries())txt+='<g transform="translate('+(r.houses.length>1?(i?16:-16):0)+' 0)">'+text(B[h.b][0]+(h.l+1),midY,colors[h.player],18)+'</g>'
  }else if(mid)txt+=text(mid+(!r.enemy&&hint(r).includes(' ')?'⁺':''),midY,r.enemy?'#ffb396':'#ffe098',mid.length>=4?16:20);
  if(r.tile)txt+=text(symbol(r.tile)+r.tile.cost,26,'#d8caff',18);
  if(r.coat>=0)txt+=text('⚑',25,colors[r.coat],19);
  if(knights.length){
   const yy=r.tile||r.coat>=0?-29:20;
   knights.forEach((k,i)=>{txt+='<circle cx="'+((i-(knights.length-1)/2)*Math.min(10,38/knights.length))+'" cy="'+yy+'" r="'+Math.min(6,22/knights.length)+'" fill="'+colors[k]+'" stroke="#071b28" stroke-width="1.5"/>'})
  }
  txt+='</g>'
 }
 return txt+'</svg>'
}
function board(){
 return '<div class="board"><div class="maptools">'+button('zoom','지도 확대')+button('legend','표식')+'<span>프 '+E.strength(s,0)+'　슬 '+E.strength(s,1)+'　사 6</span></div><div class="atlas">'+map()+'</div></div>'
}
function tokenPreview(p,tokens,i){
 return '<div class="preview">'+join(tokens.map((v,j)=>'<span class="'+(j===i?'spent':p.tokens[j]!==v?'plus':'')+'">'+(j+1)+'번<b>'+p.tokens[j]+(v===p.tokens[j]?'':'→'+v)+'</b></span>'))+'</div>'
}
function wheel(){
 const p=s.players[0],turn=human()&&s.phase==='main';
 let radial='<svg viewBox="0 0 200 200" aria-hidden="true">';
 for(const i of E.range(6)){
  const ok=turn&&list.some(a=>a.type===(upgrade?'up':'pick')&&a.i===i),active=(s.chosen===i&&human()||page&&page.idx>=0&&list[page.idx].i===i);
  const angle=i*Math.PI/3,deg=i*60;
  radial+='<g transform="rotate('+deg+' 100 100)"><path d="M51 15.13A98 98 0 0 1 149 15.13L111 81A22 22 0 0 0 89 81Z" stroke="'+(active?'#ffcf6d':'#977949')+'" stroke-width="'+(active?3:1.3)+'" fill="'+(active?'#835020':ok?'#185564':'#192f40')+'"/></g>'
 }
 radial+='<circle cx="100" cy="100" r="20" fill="#0d1f31" stroke="#e1b66b"/><text x="100" y="108" fill="#ffd88d" text-anchor="middle" font-size="25">↻</text></svg>';
 return '<div class="wheel">'+radial+join(E.range(6).map(i=>{
  const angle=i*Math.PI/3,xy='style="left:'+(50+31*Math.sin(angle))+'%;top:'+(50-31*Math.cos(angle))+'%"';
  if(p.wheel[i]===undefined)return '';const names=E.available(p,i),x=E.power(p,i),v=names.map(a=>x?x+E.bonus(p,a):0),a=names[0];
  const main=turn?list.findIndex(t=>t.type===(upgrade?'up':'pick')&&t.i===i):-1;
  const secondary=p.up[i]?'<small>'+A[names[1]]+' '+v[1]+'</small>':upgrade?'<small>＋'+A[E.wedge(p,i)[1]]+'</small>':'';
  return button('wedge:'+i,'<b><em>'+(i+1)+'</em>'+A[a]+'</b><span>'+(p.giant===i?'◆':'')+p.tokens[i]+(p.tokens[i]===v[0]?'':'→'+v[0])+'</span>'+secondary,'slice '+(turn&&main===-1?'dim':'')+(page&&main>=0&&page.idx===main?' target':''),xy+' aria-label="'+(i+1)+'번 '+A[a]+' 토큰 '+p.tokens[i]+'"')
 }))+'</div>'
}
function table(){
 const p=s.players[0];
 return '<div class="builds"><div class="ranks"><span>건물</span>'+join(roman.slice(0,4).map(k=>'<b>'+k+'</b>'))+'</div>'+join(E.range(s.exp?8:4).map(b=>button('house:'+b,'<span>'+B[b]+'</span>'+join(p.built[b].map((v,l)=>'<b class="'+(v?'built':l===E.next(p,b)?'due':'')+'">'+(v===2?'−':v?'✓':E.cost(b,l))+'</b>')),'ranks')))+button('player:0','부대 '+p.troops+' / '+E.troopMax(s)+(p.troops<E.troopMax(s)?'　다음 비용 '+(p.troops+3):'　완료'),'unit')+'</div>'
}
function house(b,p){
 return row(B[b]+(b>3?'　짝 건물 '+B[b-4]:''),join(p.built[b].map((v,l)=>line(roman[l]+' '+(v===1?'건설함':v===2?'제거함':'비용 '+E.cost(b,l)+(b>=4?' / 짝 '+(3+l):'')),E.effects[b][l]))))
}
function person(p){
 const f=p.order<0?'모든 기사단이 기본 능력으로 진행합니다.':E.orders[p.order][1];
 return row(E.orderName(p),f+line('영향력',p.vp+'점')+line('기사 위치',p.knights.map(k=>s.board[k].name).join(', ')||'준비 중')+line('모집한 부대',p.troops+'개')+line('퇴치',E.enemies.map((k,i)=>k+' '+p.enemies[i]).join(' / ')))+
 row('행동 원판',join(p.wheel.map((w,i)=>line(i+1+'번 '+E.available(p,i).map(a=>A[a]).join(' + '),'토큰 '+p.tokens[i]+'개'+(i===p.giant?' (거대 포함)':''))))+line('행동 보너스',A.map((n,a)=>n+' '+(E.bonus(p,a)>0?'+':'')+E.bonus(p,a)).join(', ')))+
 (s.exp?row('영향력 타일 '+p.tiles.length+'장',p.tiles.map(E.tileText).join('<br>')||'모은 타일이 없습니다.'):'')+
 join(E.range(s.exp?8:4).map(b=>house(b,p)))
}
function info(a){
 const p=E.cur(s),i=a.i,r=s.board[a.id];
 if(a.type==='order')return E.orders[i][1];
 if(a.type==='place')return E.bonusText(r)+(r.tile?' / '+E.tileText(r.tile)+' 비용 '+r.tile.cost:'');
 if(a.type==='plan')return a.parts.map(([k,x])=>A[k]+'값 '+(x+E.bonus(p,k))).join(' → ');
 if(a.type==='pick'){
  const x=E.power(p,i),v=E.available(p,i).map(k=>x+E.bonus(p,k));
  return '토큰 '+p.tokens[i]+'개 → 행동값 '+v.join(' / ')
 }
 if(a.type==='up'||a.type==='flip')return A[E.wedge(p,i)[0]]+'에 '+A[E.wedge(p,i)[1]]+' 추가';
 if(a.type==='sow')return '받는 칸 '+a.path.map(j=>j+1).join(' → ')+(E.distributions(p,i).length>1?' / 분배 후 '+a.tokens.join(' '):'');
 if(a.type==='move')return '이동값 '+a.need+' 사용'+(r.enemy?' / '+E.enemies[r.enemy.f]+' '+E.strength(s,r.enemy.f):'');
 if(a.type==='travel')return '이동값 '+(s.parts[0][1]+E.bonus(p,0))+'을 나눠 씁니다';
 if(a.gain!==undefined)return (a.type==='influence'&&!s.exp?'':(a.type==='battle'?'적 세력 ':'비용 ')+(a.cut?a.base+'−'+a.cut+'=':'')+a.need+' / ')+(a.use?'1회 타일 '+a.use+'장 사용 / ':'')+'영향력 +'+a.gain+(a.type==='build'?'<br>'+E.effects[a.b][a.l]:'');
 if(a.type==='removeHouse')return E.effects[a.b][a.l];
 if(a.type==='stop')return '남은 이동값 '+s.left+' 포기';
 return ''
}
function choice(a,i){
 const subtitle=info(a);
 let label=E.label(s,a);
 if(a.type==='up'||a.type==='flip')label=(a.i+1)+'번 쐐기 향상';
 if(a.type==='pick')label=(a.i+1)+'번 '+E.available(E.cur(s),a.i).map(k=>A[k]).join(' / ');
 if(a.type==='skip'&&s.phase==='optional')label='분배 없이 마치기';
 return button('act:'+i,'<b>'+label+'</b>'+(subtitle?'<small>'+subtitle+'</small>':''),'choice '+(page?.idx===i||recommend===i?'target':''),page&&page.idx!==i?'disabled':'')
}
function detail(r){
 const k=s.players.flatMap(p=>p.knights.includes(r.id)?[dot(p.id)+p.name+' '+p.knights.filter(n=>n===r.id).length+'명']:[]);
 return line('기사',k.join(' ')||'없음')+line('떠날 때 이동값',1+Number(!!r.enemy)-Number(r.coat===0))+
 (r.enemy?line('적과 세력',E.enemies[r.enemy.f]+' '+E.strength(s,r.enemy.f))+(r.enemy.f===2?line('퇴치 보상',(r.enemy.reward===4?'부대 모집':B[r.enemy.reward]+' 건설')+' 또는 영향력 3'):''):'')+
 line('건물',r.houses.map(h=>dot(h.player)+s.players[h.player].name+' '+B[h.b]+roman[h.l]).join(', ')||'없음')+line('건설 보너스',E.bonusText(r))+
 (r.tile?line('영향력 비용 '+r.tile.cost,E.tileText(r.tile)+' / 즉시 '+r.tile.l+'점'):r.coat>=0?line('문장',s.players[r.coat].name):'')+
 line('이웃 지역',r.near.map(j=>s.board[j].name).join(', '))+
 (human()?join(list.map((a,i)=>a.id===r.id?choice(a,i):'')):'')
}
function scores(){
 const result=s.result||E.score(s);
 return '<p>'+(s.result?'승리한 기사단장　'+result.winners.map(i=>s.players[i].name).join(', '):'지금 끝난다고 가정한 점수입니다. 위쪽 이름 옆에는 지금까지 모은 영향력만 표시됩니다.')+'</p>'+
 join(result.rows.slice().sort((a,b)=>b.total-a.total).map(({id,total,breakdown})=>row(dot(id)+s.players[id].name+'　'+total+'점',join(Object.entries(breakdown).map(([k,v])=>line(k,v))))))+
 row('순위와 동률',G.sections.at(-1)[1])+(s.result?button('new','새 게임','primary'):'')
}
function rules(){
 return row('지도 읽는 법','청록색 점이 내 기사이고 다른 색은 상대 기사입니다. 프·슬·사는 프로이센, 슬라브, 사라센이며 옆 숫자는 적 세력입니다. 성·교·농·은은 성, 교회, 농장, 은행입니다. −는 비용 할인, +는 추가 점수입니다. 작은 ⁺ 표시는 더 볼 보너스가 있다는 뜻입니다. 보라색 기호와 숫자는 영향력 타일의 효과와 비용입니다. ↑는 향상, ↻는 분배, ★는 종료 점수입니다. 지역을 누르면 상세 설명이 열립니다.')+
 join(G.sections.map(([k,v])=>row(k,v)))+row('기사단 도감',join(E.orders.map(([n,v],i)=>'<p><b>'+n+' 기사단'+(i>=10?' (확장)':'')+'</b><br>'+v+'</p>')))
}
function prompt(){
 const p=E.cur(s);
 if(s.result)return '게임 종료　'+s.result.winners.map(i=>s.players[i].name).join(', ')+' 승리';
 if(p.isAI)return p.name+'의 차례'+(paused?' · 일시 정지':'');
 switch(s.phase){
 case 'setup':return ({order:'기사단을 선택하세요',wheel:'원판 '+(p.wheel.length+1)+'번에 놓을 쐐기',add:'토큰 1개를 더 놓을 쐐기',remove:'토큰 1개를 뺄 쐐기',flip:'향상할 쐐기',giant:'거대 토큰을 놓을 쐐기'})[s.setup[0]];
 case 'setupPlace':return '첫 기사 배치 · 시작 지역 선택';
 case 'main':return upgrade?'향상할 쐐기 선택':'행동 쐐기 선택';
 case 'plan':return '토큰 '+E.power(p,s.chosen)+'개 사용 · 분배 미리보기';
 case 'action':{const [a,x]=s.parts[0],n=E.bonus(p,a);
 return A[a]+'값 '+(x+n)+'　토큰 '+x+(n?' / 보너스 '+n:'')+(E.boosts(p,a).length?' / 1회 +'+E.boosts(p,a).length+' 가능':'')}
 case 'move':return '남은 이동값 '+s.left+' · 목적지 선택';
 case 'flip':return '보너스로 쐐기 향상';
 case 'mill':return '방앗간 · 제거할 건물 선택';
 case 'sow':return '토큰 분배 후 차례 종료';
 case 'extra':return '추가 분배 선택';
 case 'optional':return '향상 완료 · 분배 선택';
 case 'pass':return '행동 없이 분배'
 }
}
function actions(){
 let body='',extra='',opts=list.map((a,i)=>[a,i]);
 const p=E.cur(s);
 if(s.result)body=button('scores','최종 점수표','primary')+button('new','새 게임');
 else if(p.isAI)body=button('pause',paused?'계속하기':'잠시 멈춤');
 else{
  if(s.phase==='main'){
   if(!page&&list.some(a=>a.type==='up'))extra=button('toggle',upgrade?'행동으로':'쐐기 향상','mini');
   opts=opts.filter(([a])=>upgrade?a.type==='up':a.type!=='up')
  }
  if(page)opts=opts.filter(([,i])=>page.idx===i);
  if(['plan','sow'].includes(s.phase)&&(!page||opts.length))
   body+=tokenPreview(p,E.distributions(p,s.chosen)[0].tokens,s.chosen);
  if(s.phase==='setup'&&s.setup[0]==='order'&&p.offer.length>2)body+='<small>아래 목록에서 원하는 기사단을 한 곳 선택하세요.</small>';
  if(s.phase==='setupPlace')body+='<small>시작 플레이어의 역순으로 놓습니다. 밝은 지역을 누르면 자세히 볼 수 있습니다.</small>';
  if(page&&page.idx<0)body='<small>지도와 개인판을 자유롭게 확인한 뒤 위쪽 다음을 누르세요.</small>';
  else body+='<div class="opts '+(opts.length===1?'single':'')+'">'+join(opts.map(([a,i])=>choice(a,i)))+'</div>'
 }
 return '<div class="action"><header><b>'+prompt()+'</b>'+extra+(!page&&!s.result?button('undo','이전','mini',undo.length?'':'disabled'):'')+'</header><div class="scroll">'+body+'</div></div>'
}
function render(){
 clearTimeout(timer);s=page?.state||game;
 const alert=error?'<div class="error">'+error+'</div>':'';
 if(!s){root.innerHTML=alert+setup();modeNote();return}
 list=E.choices(s);
 root.innerHTML=alert+'<div class="game '+(s.phase==='setup'?'setting ':'')+(s.exp?'exp ':'')+(page?'practice '+page.focus+'Focus':'')+'">'+(page?guideBar():'')+status()+board()+'<div class="desk">'+wheel()+table()+'</div>'+actions()+
 '<nav>'+button('player:0','내 판')+button('scores','점수')+button('log','기록')+button('rules','규칙')+(!page?button('ai','추천','',human()?'':'disabled'):'')+'</nav></div>';
 if(recommend>=0)root.querySelector('.choice.target')?.scrollIntoView({block:'nearest'});
 schedule()
}
function schedule(){
 clearTimeout(timer);
 if(page||!game||game.result||!E.cur(game).isAI||paused||dlg.open)return;
 timer=setTimeout(()=>{
  const who=game.current,step=game.phase;
  for(let i=0;i<32&&!game.result&&game.current===who;i++){
   const opts=E.choices(game);game=E.act(game,ai(game,opts,game.difficulty));
   if(step==='setup'&&game.phase!=='setup')break
  }
  save();render()
 },fast?70:stepDelay())
}
function stepDelay(){return game.phase.startsWith('setup')?350:850}
function choose(i){
 if(!human()||!list[i])return;
 if(page){if(i===page.idx)guide(idx+1);return}
 undo.push(game);if(undo.length>10)undo.shift();
 game=E.act(game,i);recommend=-1;upgrade=false;save();render()
}
function showWedge(i){
 const p=s.players[0];if(i>=p.wheel.length)return;
 const a=E.available(p,i),x=E.power(p,i),v=E.distributions(p,i)[0];
 const b=E.wedge(p,i)[1],opts=list.map((o,j)=>[o,j]).filter(([o])=>o.i===i);
 popup((i+1)+'번 행동 쐐기',line('토큰',p.tokens[i]+'개'+(i===p.giant?' (거대 포함)':''))+
 join(a.map(k=>line(A[k],x?'행동값 '+(x+E.bonus(p,k))+' / 보너스 '+E.bonus(p,k):'토큰 없음')))+
 (!p.up[i]?line('향상하면 추가',A[b]):'')+
 (v?row('기본 분배 미리보기',tokenPreview(p,v.tokens,i)):'')+
 (human()&&s.phase==='main'&&!opts.some(([o])=>o.type==='pick')?'<p>지금은 이 쐐기를 해결할 수 없습니다. 토큰 수, 기사 위치와 필요한 비용을 확인하세요.</p>':'')+
 (human()&&!s.phase.startsWith('setup')?join(opts.map(([o,j])=>choice(o,j))):'')+join(a.map(k=>row(A[k],G.sections[[3,5,6,4,5][k]][1]))))
}
function handle(cmd){
 const [key,n]=cmd.split(':'),i=Number(n);
 if(dlg.open)dlg.close();
 switch(key){
 case 'start':game=E.create({count:+$('count').value,mode:$('mode').value,difficulty:$('difficulty').value,exp:$('exp').checked,noOrder:$('noOrder').checked});undo=[];paused=false;loadFailed=false;recommend=-1;upgrade=false;save();render();break;
 case 'new':popup('새 게임 설정',setup(true),'settings');modeNote();break;
 case 'tutorial':guide(0);break;
 case 'exit':guide(-1);break;
 case 'lessons':popup('연습 목차',join(pages.map((t,j)=>button('go:'+j,(j+1)+'　'+t.h,j===idx?'active':''))),'tutorial');break;
 case 'go':guide(i);break;
 case 'prev':if(idx>0)guide(idx-1);break;
 case 'next':if(page.idx<0)guide(idx+1);break;
 case 'close':schedule();break;
 case 'act':choose(i);break;
 case 'wedge':showWedge(i);break;
 case 'zoom':popup('유럽 지도','<div class="zoom">'+map(true)+'</div><p>좌우로 움직여 지역을 확인하세요.</p>');break;
 case 'region':popup((s.board[i].name===i+'번'?'지역 ':i+'번　')+s.board[i].name,detail(s.board[i]));break;
 case 'house':popup('건설 비용과 효과',house(i,s.players[0])+'<p>✓는 지은 건물, −는 제거한 건물, 금색 칸은 다음에 지을 레벨입니다. 비용은 지역 할인을 받기 전입니다.</p>');break;
 case 'player':popup(dot(i)+s.players[i].name+'의 플레이어판',person(s.players[i]));break;
 case 'legend':case 'rules':popup('게임 방법',rules(),'rules');break;
 case 'scores':popup(s.result?'최종 점수':'예상 점수',scores());break;
 case 'log':popup('차례 기록',join(s.log.map(l=>line(l.round+'라운드 '+s.players[l.player].name,l.message)))||'아직 행동 기록이 없습니다.','log');break;
 case 'toggle':upgrade=!upgrade;recommend=-1;render();break;
 case 'ai':if(human()){recommend=ai(s,list);upgrade=list[recommend].type==='up';render();popup('추천 선택',choice(list[recommend],recommend)+'<p>현재 얻는 영향력과 다음 행동에 쓸 보너스, 기사 위치를 고려한 추천입니다.</p>')}break;
 case 'undo':if(undo.length&&!page){game=undo.pop();paused=false;recommend=-1;upgrade=false;save();render()}break;
 case 'pause':paused=!paused;render();break;
 case 'speed':fast=!fast;save();render();break;
 case 'menu':popup('크루세이더',line('게임 구성',s.exp?'신의 영향력 포함':'본판')+line('시작 방식',modes[s.mode])+line('난이도',({easy:'쉬움',normal:'보통',hard:'어려움'})[s.difficulty])+button('speed','컴퓨터 진행 속도　'+(fast?'빠르게':'보통'))+button('tutorial','튜토리얼 · 현재 대전 유지')+button('rules','게임 방법과 기사단')+button('new','새 게임 설정'),'menu');break
 }
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-do]');if(b&&!b.disabled)handle(b.dataset.do)});
document.addEventListener('keydown',e=>{const b=e.target.closest('g[data-do]');if(b&&['Enter',' '].includes(e.key)){e.preventDefault();handle(b.dataset.do)}});
document.addEventListener('change',e=>{if(e.target.id==='mode')modeNote()});
dlg.addEventListener('close',schedule);
window.CrusadersApp={state:()=>s,lesson:()=>idx};
load();if(idx>=0)guide(idx);else render()
})();
