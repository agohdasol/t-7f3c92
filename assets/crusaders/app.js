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
 try{const st=JSON.parse(storage.getItem(guideKey));if(Number.isInteger(st?.idx)&&st.idx>=0){resume=st.v===2?st.idx:legacy[st.idx]||0;if(st.active)idx=resume}}catch{}
}
function setup(restart=false){
 return '<div class="welcome">'+(restart?'':art+'<div class="kicker">뜻 대 로　이 루 소 서</div><h1>크루세이더</h1><p>기사단을 이끌고 유럽에 영향력을 펼치세요.</p>')+
 '<div class="form"><div class="toggle"><input type="radio" name="edition" id="base" '+(!game?.exp?'checked':'')+'><label for="base">본판</label><input type="radio" name="edition" id="exp" '+(game?.exp?'checked':'')+'><label for="exp">신의 영향력 포함</label></div>'+
 select('count','인원',[2,3,4].map(n=>[n,'나 + 컴퓨터 '+(n-1)+'명']),game?.players.length||3)+
 select('difficulty','난이도',[['easy','쉬움'],['normal','보통'],['hard','어려움']],game?.difficulty||'normal')+
 select('mode','시작 방식',Object.entries(modes),game?.mode||'standard')+
 '<small id="modeNote"></small><label class="check"><input type="checkbox" id="noOrder" '+(game?.noOrder?'checked':'')+'>기사단 능력 없이 시작</label>'+
 (restart||loadFailed?'<p>기존 대전 저장이 새 판으로 교체됩니다.</p>':'')+button('start',restart?'새 게임 시작':'게임 시작','primary')+
 (!restart?'<div class="startlinks">'+button('tutorial',resume?'튜토리얼 이어하기':'처음이라면 · 튜토리얼')+button('rules','게임 방법')+'</div>':'')+'</div></div>'
}
function modeNote(){
 const m=$('mode').value;$('noOrder').parentElement.hidden=['standard','custom'].includes(m);
 $('modeNote').textContent=({standard:'모두 같은 무작위 원판을 씁니다. 기사단 2장 중 1장을 고릅니다.',learn:'두 여행 쐐기가 향상된 고정 원판입니다. 차례 중 향상 행동을 쓰지 않습니다.',first:'여행부터 시작하는 고정 배열입니다. 향상은 직접 합니다.',random:'각자 다른 무작위 배열로 시작합니다.',custom:'원하는 기사단과 원판 순서를 직접 고릅니다.'})[m]
}
function popup(h,body,panel='info'){
 clearTimeout(timer);dlg.dataset.panel=panel;dlg.innerHTML='<header><h2>'+h+'</h2>'+button('close','닫기')+'</header><div class="content">'+body+'</div>';
 if(!dlg.open)dlg.showModal();dlg.querySelector('.content').scrollTop=0
}
// The first guide saved a flat 23-step index. Keep its subject on upgrade.
const legacy=[0,2,4,3,8,9,10,11,13,14,16,21,24,27,32,33,42,43,38,88,89,97,100];
let resume=0,hinted=false;
function guide(n){
 pages??=G.lessons();
 idx=Number.isInteger(n)&&pages[n]?n:-1;
 page=pages[idx]||null;
 if(page)resume=idx;else if(n===pages.length)resume=0;
 hinted=false;upgrade=page?.idx>=0&&E.choices(page.state)[page.idx]?.type==='up';recommend=-1;
 try{storage.setItem(guideKey,JSON.stringify({v:2,idx:resume,active:!!page}))}
 catch{error='연습 진도를 저장하지 못했습니다. 저장 공간을 확인하세요.'}
 render()
}
function guideBar(){
 const u=page.unit;
 return '<div class="guide"><div>'+button('lessons','과 목록')+button('explain','과 설명')+button('dict','사전')+button('prev','이전','',idx?'':'disabled')+button('exit','나가기')+'</div>'+
 '<article aria-live="polite"><header><strong>'+u.n+'과　'+page.h+'</strong><span>'+(idx-u.start+1)+' / '+(u.end-u.start+1)+'</span></header>'+page.body+'</article></div>'
}
function lessonList(){
 const units=pages.filter((t,j)=>t.unit.start===j);
 popup('연습할 과 선택',button('go:0','처음부터 연습')+join(units.map(({unit:u})=>
  '<details '+(u===page.unit?'open':'')+'><summary>'+u.n+'과　'+u.title+'</summary>'+
  '<p>'+u.goal+'</p>'+button('go:'+u.start,'이 과 처음부터')+
  join(pages.slice(u.start,u.end+1).map((t,j)=>button('go:'+(u.start+j),(j+1)+'. '+t.h,t===page?'active':'')))+'</details>')),'tutorial')
}
function lessonInfo(){
 const u=page.unit,p=s.players[0];
 popup(u.n+'과　'+u.title,row('앞에서 이어지는 점',u.link)+row('이번 목표',u.goal)+
 row('지금 판 상황',line('게임',s.exp?'신의 영향력':'본판')+line('진행',s.result?'게임 종료':s.phase.startsWith('setup')?'준비 중':s.round+'라운드')+
 line('결정할 사람',s.result?'종료 점수 계산':E.cur(s).name)+line('내 역할','기사단장')+line('내 기사',p.knights.map(k=>s.board[k].name).join(', ')||'배치 전')+line('내 부대',p.troops+'개')+line('내 영향력',p.vp+'점')+line('공동 공급처',s.supply+'점'))+
 row('적용 규칙',u.rule+'<p>규칙서 '+u.ref+'</p>')+row(page.h,page.body)+(page.why?row('판단 기준',page.why):'')+
 (u.history?button('montage','중간 기록'):'')+button('dict','용어 사전')+
 '<p>금색은 실습할 대상입니다. 지도와 내 판은 자유롭게 열어도 됩니다. 아래에서 실제 행동을 확정하거나, 읽기 단계에서는 다음을 누르세요. 이전을 누르면 판도 한 단계 돌아갑니다. 나가기를 눌러도 진도는 저장됩니다.</p>')
}
function changes(before,after){
 const rows=[];
 function diff(label,x,y,unit=''){
  if(x===y)return;
  const delta=typeof x==='number'?' ('+(y>x?'+':'')+(y-x)+unit+')':'';
  rows.push(line(label,x+unit+' → '+y+unit+delta))
 }
 for(const p of after.players){
  const b=before.players[p.id],name=p.id?p.name+' ':'내 ';
  diff(name+'영향력',b.vp,p.vp,'점');
  diff(name+'기사단',E.orderName(b),E.orderName(p));
  const loc=q=>Array.from(new Set(q.knights),k=>s.board[k].name+' '+q.knights.filter(n=>n===k).length+'명').join(', ')||'배치 전';
  diff(name+'기사',loc(b),loc(p));
  diff(name+'부대',b.troops,p.troops,'개');
  p.enemies.forEach((v,i)=>diff(name+E.enemies[i]+' 퇴치',b.enemies[i],v,'개'));
  p.built.forEach((r,i)=>diff(name+B[i],b.built[i].filter(Boolean).length,r.filter(Boolean).length,'개'));
  p.tokens.forEach((v,j)=>{
   diff(name+(j+1)+'번 토큰',b.tokens[j],v,'개');
   if(p.up[j]&&!b.up[j])rows.push(line(name+(j+1)+'번 향상',A[E.wedge(p,j)[1]]+' 추가'))
  });
  diff(name+'타일',b.tiles.map(E.tileText).join(', ')||'없음',p.tiles.map(E.tileText).join(', ')||'없음');
  A.forEach((a,i)=>diff(name+a+' 보너스',E.bonus(b,i),E.bonus(p,i)))
 }
 for(const f of [0,1])diff(E.enemies[f]+' 세력',E.strength(before,f),E.strength(after,f));
 for(const r of after.board)if(r.coat!==before.board[r.id].coat)rows.push(line(r.name+' 문장',s.players[r.coat].name+' 배치'));
 diff('공동 공급처',before.supply,after.supply,'점');
 if(before.phase==='move'||after.phase==='move')diff('남은 이동값',before.phase==='move'?before.left:0,after.phase==='move'?after.left:0);
 return join(rows)||'아직 점수와 토큰 수는 그대로입니다. 선택한 내용을 다음 단계에서 실행합니다.'
}
function infoForResult(a,after){
 const next=after.players[0];
 switch(a.type){
 case 'place':return '기사 한 명을 배치했습니다. 이제 시작 플레이어인 내 차례입니다.';
 case 'pick':return (a.i+1)+'번을 골랐습니다. 토큰 '+next.tokens[a.i]+'개를 어떻게 쓸지 정합니다.';
 case 'plan':return a.parts.map(([k,x])=>A[k]+'에 '+x+'개').join(', ')+'를 배정했습니다. 실제 효과는 다음 선택부터 적용합니다.';
 case 'sow':return (a.i+1)+'번에서 '+a.path.map(n=>n+1+'번').join(' → ')+' 순서로 한 개씩 옮겼습니다.';
 case 'move':return '이동값 '+a.need+'을 썼습니다. 여행만으로 점수는 오르지 않습니다.';
 case 'battle':return '적을 퇴치해 '+a.gain+'점을 받았습니다. 순위 보너스는 종료 때 정합니다.';
 case 'muster':return '부대를 모집해 이후 성전값이 1 늘었습니다. 기사 수는 그대로입니다.';
 case 'build':return B[a.b]+' '+roman[a.l]+' 건설로 '+a.gain+'점을 받았습니다. 건물 효과는 ‘'+E.effects[a.b][a.l]+'’입니다.';
 case 'influence':return (after.exp?'가져온 타일 레벨':'영향력 행동값')+'만큼 '+a.gain+'점을 받았습니다.';
 case 'up':case 'flip':return '쐐기에 두 번째 행동이 열렸습니다. 토큰은 아직 옮기지 않았습니다.';
 case 'skip':return '분배 없이 마쳐 내 원판의 토큰은 그대로입니다.';
 default:return ''
 }
}
function recent(){
 const prev=pages[idx-1];
 let body=prev?row('직전 안내　'+prev.h,prev.body):'';
 let j=idx;
 while(j>0&&!pages[j].reset&&!pages[j].moves.length)j--;
 const event=pages[j],old=pages[j-1]?.state;
 if(!old||event.reset)body+=row('연습 시작',page.unit.link);
 else{
  const action=E.choices(old)[event.moves[0]];
  const own=pages[j-1].idx>=0;
  if(own){
   const after=event.moves.length===1?event.state:E.act(old,event.moves[0]);
   body+=row('내 선택　'+choiceLabel(action,old),infoForResult(action,after)+changes(old,after));
   if(event.moves.length>1)body+=row('상대가 마친 일',event.body+changes(after,event.state));
   if(pages[j-1].why)body+=row('선택한 이유',pages[j-1].why)
  }else body+=row('자동 진행',event.body+changes(old,event.state))+button('montage','중간 기록')
 }
 popup('직전 안내와 변화',body+row('지금 할 일',page.body))
}
function compare(){
 const target=list[page.idx],multiple=list.length>1;
 const choices=join(list.map((a,j)=>choice(a,j)));
 popup(page.blind&&!hinted?'직접 선택':'선택 비교',row(page.h,page.body)+
 (page.blind&&!hinted?button('hint','힌트 보기'):row('이번 선택의 이유',page.why||page.unit.rule))+
 (['sow','plan'].includes(target.type)?row('분배 후 토큰 수',tokenPreview(s.players[0],(target.tokens||E.distributions(s.players[0],target.i)[0].tokens),target.i)):'')+
 '<p>'+(multiple?'아래는 실전에서 고를 수 있는 수입니다. 다른 수를 누르면 설명만 열리며 판은 그대로입니다.':'지금은 아래 한 가지 선택만 가능합니다.')+'</p>'+choices)
}
function alternative(i){
 const a=list[i],after=E.act(s,i),me=after.players[0];
 const action=a.type==='pick'?'이 칸을 고르면 다음에 배정할 수 있는 행동은 '+E.available(me,a.i).map(k=>A[k]).join(', ')+'입니다. 아직 토큰을 옮기지 않습니다.':
  a.type==='plan'?'이렇게 배정하면 '+info(a)+' 순서로 진행합니다. 이동 후 대상이 없으면 다음 행동이 생략될 수 있습니다.':
  a.type==='skip'?'이번에는 토큰을 옮기지 않고 상대에게 차례를 넘깁니다.':changes(s,after);
 popup('실전에서 가능한 선택',row(choiceLabel(a),action)+row('연습에서는 판을 유지했습니다',page.why||page.unit.rule)+
 row('다시 시도하기',page.body)+button('compare','다시 선택','primary'))
}
function practiceActions(){
 const a=list[page.idx],blind=page.blind&&!hinted;
 const spot=page.spot,open=spot==='unit'?'player:0':spot==='status'?'scores':spot;
 const link=({region:'지역 정보',player:spot==='player:1'?'상대 판':'내 판',scores:s.result?'최종 점수':'예상 점수',wedge:'쐐기 정보',house:'건물 정보'})[open.split(':')[0]];
 const history=page.unit.history?button('montage','중간 기록','mini'):'';
 const header='<header><b>'+(a?(blind?'어느 수를 고를까요?':s.phase==='plan'?'배정할 토큰 '+E.power(s.players[0],s.chosen)+'개':prompt()):page.quiz?'복습':s.result?'게임 종료':'읽기')+'</b>'+history+
  (idx?button('recent','직전 안내·변화','mini'):'')+(a?button(blind?'hint':'compare',blind?'힌트':'선택 비교','mini'):'')+'</header>';
 const body=a?(blind?button('compare','직접 선택','primary'):choice(a,page.idx)):
  '<div class="readlinks">'+(page.quiz?button('quiz','복습 문제'):idx===0?button('explain','연습 방법'):button(open,link))+
  button('next',idx===pages.length-1?'연습 마치기':page.quiz?'다음 과':'다음','primary')+'</div>';
 return '<div class="action">'+header+'<div class="training">'+body+'</div></div>'
}
function status(){
 return '<div class="status"><header><b>'+ (s.exp?'신의 영향력':'크루세이더')+'</b>'+(page?'<span>'+(s.result?'정산':s.phase.startsWith('setup')?'게임 준비':E.cur(s).id?'상대 차례':'내 차례')+'</span>':'')+'<span>'+s.round+'라운드</span><strong>'+(s.result?'게임 종료':s.supply?'공급처 ◆ '+s.supply:'마지막 라운드')+'</strong>'+(!page?button('menu','메뉴'):'')+'</header><div class="players">'+join(s.players.map(p=>button('player:'+p.id,dot(p.id)+p.name+' <strong>'+p.vp+'</strong>'+(s.first===p.id?'<sup>선</sup>':''),p.id===s.current?'active':'')))+'</div></div>'
}
const foe=r=>['프','슬','사'][r.enemy.f]+E.strength(s,r.enemy.f);
const symbol=t=>({up:'↑',sow:'↻',end:'★'})[t.a]||A[t.a][0];
function hint(r){
 const abr=['성','교','농','은'];
 return r.bonus.map(t=>t.split(' ').map(c=>Array.from(c.slice(0,-2),x=>abr[x]).join('')+c.slice(-2)).join(' ')).join(' ')
}
const regionLabel=r=>r.name===r.id+'번'?'지역 '+r.name:r.name;
const knightsHere=r=>s.players.flatMap(p=>{
 const count=p.knights.filter(n=>n===r.id).length;
 return count?[{id:p.id,count}]:[]
});
function mapTargets(){
 if(page)return page.spot.startsWith('region:')&&(!page.blind||hinted)?[Number(page.spot.split(':')[1])]:[];
 return human()?[...new Set(list.filter(a=>a.id!=null).map(a=>a.id))]:[]
}
function tileLabel(r,knights){
 const fields=[regionLabel(r)];
 if(r.enemy)fields.push(E.enemies[r.enemy.f]+' 세력 '+E.strength(s,r.enemy.f));
 for(const h of r.houses)fields.push(s.players[h.player].name+' '+B[h.b]+' '+(h.l+1));
 if(r.tile)fields.push(E.tileText(r.tile)+' 비용 '+r.tile.cost);
 if(r.coat>=0)fields.push(s.players[r.coat].name+' 문장');
 for(const k of knights)fields.push(s.players[k.id].name+' 기사 '+k.count+'명');
 return fields.join(', ')
}
// Lay out the board in screen pixels. Rotate the coordinates, not the text,
// when six staggered columns fit better than eight or nine across.
function mapCell(r,width,pitch){
 const knights=knightsHere(r),count=knights.reduce((n,k)=>n+k.count,0);
 const long=r.name.length>Math.max(5,Math.floor(width/11.5));
 const names=long?[r.name.slice(0,4),r.name.slice(4)]:[r.name];
 const bonus=hint(r),info=[];
 if(r.houses.length){
  for(const h of r.houses)info.push([B[h.b][0]+(h.l+1),colors[h.player],'structure'])
 }else if(r.enemy){
  const reward=r.enemy.f===2?(r.enemy.reward===4?'부':B[r.enemy.reward][0]):'';
  info.push([foe(r)+(reward?' '+reward:''),'#ffb59b','enemy'])
 }else if(bonus){
  info.push([bonus.split(' ')[0].replace('-','−')+(bonus.includes(' ')?'⁺':''),'#ffdc8d','bonus'])
 }
 // At low heights put the enemy and the tile side by side, keeping
 // the separate colour and icon for each. Keep long discounts on their own.
 const pair=(pitch<43||(long&&pitch<56))&&info.length===1&&!!r.tile&&!count&&
  (r.enemy||info[0][0].length<=2||width>=70);
 const stamp=r.tile?pair?26:32:r.coat>=0?15:0;
 const grouped=count*13+stamp>width&&knights.length<count;
 const dots=knights.flatMap(k=>grouped?[k]:E.range(k.count).map(()=>({id:k.id,count:1})));
 const split=!!stamp&&stamp+dots.length*13>width;
 const lines=names.length+Number(!!info.length)+Number(!pair&&(!!stamp||!!count))+Number(split);
 return {r,knights,names,info,stamp,dots,split,lines,pair}
}
function mapLayout(w,h){
 const n=1+Math.max(...s.board.map(r=>r.x));
 // Varying instructions and option counts must not turn the map mid-game.
 const wide=innerWidth>innerHeight&&w>=n*48+10;
 const cols=wide?n:6,rows=wide?6:n;
 // Two neighbouring rows share the pointed ends of their hexagons.
 const tip=wide?Math.min(15,Math.max(3,w/cols*.23-9)):Math.min(12,Math.max(2.5,h/rows*.21-7));
 const cw=Math.min((w-(wide?tip:0))/cols,Math.max(65,h/rows*1.85));
 const width=cw-(wide?tip:0)-5;
 const compact=h/rows<43;
 const cells=s.board.map(r=>mapCell(r,width,h/rows));
 const extra=Array(rows).fill(compact&&!wide?-1:0);
 if(!wide)for(const {r,lines} of cells)extra[r.x]=Math.max(extra[r.x],lines-3);
 const usable=h-(wide?0:tip),sum=extra.reduce((a,b)=>a+b,0);
 const step=Math.min(20,(usable-5.5*rows)/(3*rows+sum));
 const base=Math.min((usable-sum*step)/rows,cw*1.5);
 const offsets=[0];
 for(const v of extra)offsets.push(offsets.at(-1)+base+v*step);
 const totalW=cw*cols+(wide?tip:0),totalH=offsets.at(-1)+(wide?0:tip);
 for(const cell of cells){
  const {x,y}=cell.r,dy=wide?base:offsets[x+1]-offsets[x];
  const a=(cw-1.6)/2,b=(dy-1.6)/2,t=tip/2;
  cell.x=wide?(x+.5)*cw+t:(11-y)*cw/2;
  cell.y=wide?(y+1)*base/2:offsets[x]+dy/2+t;
  cell.shape=wide?
   'M-'+(a+t)+' 0L-'+(a-t)+' -'+b+'H'+(a-t)+'L'+(a+t)+' 0L'+(a-t)+' '+b+'H-'+(a-t)+'Z':
   'M0 -'+(b+t)+'L'+a+' -'+(b-t)+'V'+(b-t)+'L0 '+(b+t)+'L-'+a+' '+(b-t)+'V-'+(b-t)+'Z';
  cell.pitch=dy
 }
 return {cells,width,totalW,totalH,wide}
}
function regionContent(cell,width){
 const {r,names,info,dots,split,stamp,lines,pitch,pair}=cell;
 const line=Math.min((pitch-5.5)/lines,Math.max(17,width*.32),24);
 const size=Math.min(20,Math.max(11,Math.floor(line)),Math.max(14,Math.floor(width/3.5)));
 let y=.15-(lines-1)*line/2,body='';
 // Constrain long names and multi-part discounts horizontally only.
 function label(value,x,color,cls,limit=width,px=size){
  const units=Array.from(value).reduce((n,c)=>n+(/[가-힣]/.test(c)?1:/\d/.test(c)?0.62:c===' '?0.32:0.93),0);
  const length=units*px>limit?' textLength="'+limit+'" lengthAdjust="spacingAndGlyphs"':'';
  return '<text class="'+cls+'" x="'+x+'" y="'+y+'" font-size="'+px+'" fill="'+color+'"'+length+'>'+value+'</text>'
 }
 for(const name of names){
  body+=label(name,0,'#fff8e7','placeName',width-1);
  y+=line
 }
 for(const [j,[value,color,cls]] of info.entries()){
  const slot=(width-(pair?stamp:0))/info.length;
  body+=label(pair?value.replace(" ",""):value,pair?-stamp/2:(j-(info.length-1)/2)*slot,color,cls,slot-1,pair?Math.min(size,14):size)
 }
 if(info.length&&!pair)y+=line;
 const space=split?width:width-stamp;
 const d=Math.min(19,Math.max(13,line),space/Math.max(dots.length,1));
 const dx=pair?space/2:split?0:-dots.length*d/2;
 if(r.tile){
  const gem=dx-stamp/2+(pair?4:5),dy=Math.min(6,line*.43);
  body+='<path transform="translate('+gem+' '+y+')" d="M-4 0L0 -'+dy+'L4 0L0 '+dy+'Z" fill="#cfb3ff"/>'+
   label(symbol(r.tile)+r.tile.cost,dx+(pair?4:5),'#efe1ff','tileValue',stamp-10,Math.min(size,pair?14:16))
 }else if(r.coat>=0){
  body+='<path transform="translate('+dx+' '+y+')" d="M-5 6V-6M-5 -5H6L3 -1L6 2H-5Z" stroke="'+colors[r.coat]+'" fill="'+colors[r.coat]+'" stroke-width="1.6"/>'
 }
 if(split)y+=line;
 for(const [i,k] of dots.entries()){
  const x=(split?0:stamp/2)+(i-(dots.length-1)/2)*d;
  body+='<circle class="knight" cx="'+x+'" cy="'+y+'" r="'+Math.min(d/2-.45,8.5)+'" stroke="#061724" stroke-width="1.2" fill="'+colors[k.id]+'"/>';
  if(k.count>1)body+=label(String(k.count),x,'#071823','count',d,13)
 }
 return body
}
let pinned=null;
function fitMap(el){
 if(!el||!el.clientWidth||!el.clientHeight)return;
 const key=el.clientWidth+'x'+el.clientHeight+'-'+(innerWidth>innerHeight);
 if(el.dataset.size===key)return;
 el.dataset.size=key;
 const {cells,width,totalW,totalH,wide}=mapLayout(el.clientWidth-4,el.clientHeight-4);
 const targets=mapTargets(),route=page?.route||[];
 let txt='<svg class="map" width="'+totalW+'" height="'+totalH+'" role="group" aria-label="유럽 지도">';
 for(const cell of cells){
  const {r,x,y,shape,knights}=cell,mine=knights.some(k=>k.id===0),on=targets.includes(r.id);
  const color=on?'#ffd479':mine?'#58ebcf':r.enemy?'#ac6871':'#567f93';
  const bg=mine?'#104c4c':r.enemy?'#452633':r.houses.length?'#1a3552':'#183d4d';
  txt+='<g role="button" tabindex="0" aria-label="'+tileLabel(r,knights)+(on?', 선택 가능':'')+'" data-do="region:'+r.id+'" transform="translate('+x+' '+y+')"'+(r.id===pinned?' class="pinned"':'')+'>'+
    '<path class="land" d="'+shape+'" stroke="'+color+'" stroke-width="'+(on?2.5:mine?2:1.2)+'" fill="'+(on?'#5c411f':bg)+'"/>'+
    regionContent(cell,width)+'</g>'
 }
 for(let j=1;j<route.length;j++){
  const a=cells[route[j-1]],b=cells[route[j]],dx=b.x-a.x,dy=b.y-a.y;
  const scale=Math.min(1,width/85);
  const offset=!wide&&dy?(a.pitch-b.pitch)*Math.sign(dy)/4:0;
  txt+='<g pointer-events="none" class="crossing" transform="translate('+(a.x+dx/2)+' '+(a.y+dy/2+offset)+') rotate('+Math.atan2(dy,dx)*180/Math.PI+') scale('+scale+')"><path d="M-9 -3H0V-8L10 0L0 8V3H-9Z" fill="#ffdf77" stroke="#30200c" stroke-width="1.6"/></g>'
 }
 el.innerHTML=txt+'</svg>'
}
function board(){
 const route=page?.route?.map(n=>s.board[n].name).join(' → ');
 return '<div class="board"><div class="maptools">'+button('desk','원판·건물','deskToggle')+
  button('knight',s.players[0].knights.length?'내 기사':'출발지')+button('legend','표식')+button('zoom','큰 지도')+
  '<span aria-live="polite">'+(route||'프 '+E.strength(s,0)+'　슬 '+E.strength(s,1)+'　사 6')+'</span></div>'+
  '<div class="atlas"></div></div>'
}
function goKnight(){
 const ids=[...new Set(s.players[0].knights)];
 if(!ids.length)ids.push(...E.starts);
 pinned=ids[(ids.indexOf(pinned)+1)%ids.length];
 const el=root.querySelector('.atlas');
 el.querySelector('.pinned')?.classList.remove('pinned');
 el.querySelector('[data-do="region:'+pinned+'"]').classList.add('pinned');
 root.querySelector('.maptools span').textContent=s.board[pinned].name
}
function largeMap(){
 popup('유럽 지도','<div class="zoom"></div>','atlas');
 const zoom=dlg.querySelector('.zoom');
 fitMap(zoom);mapObserver.observe(zoom)
}
function tokenPreview(p,tokens,i){
 return '<div class="preview">'+join(tokens.map((v,j)=>'<span class="'+(j===i?'spent':p.tokens[j]!==v?'plus':'')+'">'+(j+1)+'번<b>'+p.tokens[j]+(v===p.tokens[j]?'':'→'+v)+'</b></span>'))+'</div>'
}
function wheel(){
 const p=s.players[0],turn=human()&&s.phase==='main';
 let radial='<svg viewBox="0 0 200 200" aria-hidden="true">';
 for(const i of E.range(6)){
  const ok=turn&&list.some(a=>a.type===(upgrade?'up':'pick')&&a.i===i),active=(s.chosen===i&&human()||page&&(!page.blind||hinted)&&page.spot==='wedge:'+i);
  const angle=i*Math.PI/3,deg=i*60;
  radial+='<g transform="rotate('+deg+' 100 100)"><path d="M51 15.13A98 98 0 0 1 149 15.13L111 81A22 22 0 0 0 89 81Z" stroke="'+(active?'#ffcf6d':'#977949')+'" stroke-width="'+(active?3:1.3)+'" fill="'+(active?'#835020':ok?'#185564':'#192f40')+'"/></g>'
 }
 radial+='<circle cx="100" cy="100" r="20" fill="#0d1f31" stroke="#e1b66b"/><text x="100" y="108" fill="#ffd88d" text-anchor="middle" font-size="25">↻</text></svg>';
 return '<div class="wheel">'+radial+join(E.range(6).map(i=>{
  const angle=i*Math.PI/3,xy='style="left:'+(50+31*Math.sin(angle))+'%;top:'+(50-31*Math.cos(angle))+'%"';
  if(p.wheel[i]===undefined)return '';const names=E.available(p,i),x=E.power(p,i),v=names.map(a=>x?x+E.bonus(p,a):0),a=names[0];
  const main=turn?list.findIndex(t=>t.type===(upgrade?'up':'pick')&&t.i===i):-1;
  const secondary=p.up[i]?'<small>'+A[names[1]]+' '+v[1]+'</small>':upgrade?'<small>＋'+A[E.wedge(p,i)[1]]+'</small>':'';
  return button('wedge:'+i,'<b><em>'+(i+1)+'</em>'+A[a]+'</b><span>'+(p.giant===i?'◆':'')+p.tokens[i]+(p.tokens[i]===v[0]?'':'→'+v[0])+'</span>'+secondary,'slice '+(turn&&main===-1?'dim':'')+(page&&(!page.blind||hinted)&&page.spot==='wedge:'+i?' focusItem':''),xy+' aria-label="'+(i+1)+'번 '+A[a]+' 토큰 '+p.tokens[i]+'"')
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
function choiceLabel(a,state=s){
 let label=E.label(state,a);
 if(a.type==='up'||a.type==='flip')label=(a.i+1)+'번 쐐기 향상';
 if(a.type==='pick')label=(a.i+1)+'번 '+E.available(E.cur(state),a.i).map(k=>A[k]).join(' / ');
 if(a.type==='skip'&&state.phase==='optional')label='분배 없이 마치기';
 return label
}
function choice(a,i){
 const label=choiceLabel(a),subtitle=info(a);
 return button('act:'+i,'<b>'+label+'</b>'+(subtitle?'<small>'+subtitle+'</small>':''),'choice '+((page?.idx===i&&(!page.blind||hinted))||recommend===i?'target':''))
}
function detail(r){
 const k=s.players.flatMap(p=>p.knights.includes(r.id)?[dot(p.id)+p.name+' '+p.knights.filter(n=>n===r.id).length+'명']:[]);
 return line('기사',k.join(' ')||'없음')+line('떠날 때 이동값',1+Number(!!r.enemy)-Number(r.coat===0))+
 (r.enemy?line('적과 세력',E.enemies[r.enemy.f]+' '+E.strength(s,r.enemy.f))+(r.enemy.f===2?line('퇴치 보상',(r.enemy.reward===4?'부대 모집':B[r.enemy.reward]+' 건설')+' 또는 영향력 3'):''):'')+
 line('건물',r.houses.map(h=>dot(h.player)+s.players[h.player].name+' '+B[h.b]+roman[h.l]).join(', ')||'없음')+line('건설 보너스',E.bonusText(r))+
 (r.tile?line('영향력 비용 '+r.tile.cost,E.tileText(r.tile)+' / 즉시 '+r.tile.l+'점'):r.coat>=0?line('문장',s.players[r.coat].name):'')+
 line('이웃 지역',r.near.map(j=>s.board[j].name).join(', '))+
 (!page&&human()?join(list.map((a,i)=>a.id===r.id?choice(a,i):'')):'')
}
function scores(){
 const result=s.result||E.score(s);
 return '<p>'+(s.result?'승리한 기사단장　'+result.winners.map(i=>s.players[i].name).join(', '):'지금 끝난다고 가정한 점수입니다. 위쪽 이름 옆에는 지금까지 모은 영향력만 표시됩니다.')+'</p>'+
 join(result.rows.slice().sort((a,b)=>b.total-a.total).map(({id,total,breakdown})=>row(dot(id)+s.players[id].name+'　'+total+'점',join(Object.entries(breakdown).map(([k,v])=>line(k,v))))))+
 row('순위와 동률',G.sections.at(-1)[1])+(s.result&&!page?button('new','새 게임','primary'):'')
}
function mapKey(){
 return row('지도 읽기','세로 화면에서는 유럽 서쪽이 위에 있습니다. 지역을 누르면 이웃과 비용, 보상을 봅니다. ‘내 기사’를 누를 때마다 기사 위치가 하나씩 강조됩니다. ‘큰 지도’에서 모든 지역을 함께 크게 볼 수 있습니다.')+
 row('지도 표식',line(dot(0)+'청록색 점','내 기사 한 명')+line('다른 색 점','해당 색 플레이어의 기사')+line('숫자가 든 점','같은 색 기사 수')+
 line('금색 테두리',page?'연습에서 볼 지역':'현재 선택할 수 있는 지역')+
 line('프 · 슬 · 사','프로이센 · 슬라브 · 사라센')+line('사6 교','사라센 세력 6, 선택 보상은 교회')+line('성 · 교 · 농 · 은','성 · 교회 · 농장 · 은행')+
 line('성은−1','성 또는 은행 비용 1 할인')+line('농+1','농장 건설 시 추가 1점')+line('작은 ⁺','추가 보너스는 지역을 눌러 확인')+line('플레이어 색 글자','건물 종류와 레벨'))+
 (s.exp?row('신의 영향력',line('보라색 ◆ 건3','비용 3인 건설 타일')+line('↑ · ↻ · ★','향상 · 분배 · 종료 점수')+line('깃발','해당 색 기사단의 문장')+line('망 · 예 · 방 · 금','망루 · 예배당 · 방앗간 · 금고')):'')
}
function rules(){
 return mapKey()+
 join(G.sections.map(([k,v])=>row(k,v)))+row('기사단 도감',join(E.orders.map(([n,v],i)=>'<p><b>'+n+' 기사단'+(i>=10?' (확장)':'')+'</b><br>'+v+'</p>')))
}
function prompt(){
 const p=E.cur(s);
 if(s.result)return '게임 종료　'+s.result.winners.map(i=>s.players[i].name).join(', ')+' 승리';
 if(p.isAI)return p.name+'의 차례'+(paused?' · 일시 정지':'');
 switch(s.phase){
 case 'setup':return ({order:'기사단을 선택하세요',wheel:'원판 '+(p.wheel.length+1)+'번에 놓을 쐐기',add:'토큰 1개를 더 놓을 쐐기',remove:'토큰 1개를 뺄 쐐기',flip:'향상할 쐐기',giant:'거대 토큰을 놓을 쐐기'})[s.setup[0]];
 case 'setupPlace':return '첫 기사 배치　출발지 선택';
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
function locationStep(){
 return human()&&['setupPlace','action','move'].includes(s.phase)&&list.some(a=>a.id!=null)
}
function actions(){
 if(page)return practiceActions();
 let body='',extra='',opts=list.map((a,i)=>[a,i]);
 const p=E.cur(s);
 if(s.result)body=button('scores','최종 점수표','primary')+button('new','새 게임');
 else if(p.isAI)body=button('pause',paused?'계속하기':'잠시 멈춤');
 else{
  if(s.phase==='main'){
   if(list.some(a=>a.type==='up'))extra=button('toggle',upgrade?'행동으로':'쐐기 향상','mini');
   opts=opts.filter(([a])=>upgrade?a.type==='up':a.type!=='up')
  }
  if(['plan','sow'].includes(s.phase))
   body+=tokenPreview(p,E.distributions(p,s.chosen)[0].tokens,s.chosen);
  if(s.phase==='setup'&&s.setup[0]==='order'&&p.offer.length>2)body+='<small>아래 목록에서 원하는 기사단을 한 곳 선택하세요.</small>';
  body+='<div class="opts '+(opts.length===1?'single':'')+'">'+join(opts.map(([a,i])=>choice(a,i)))+'</div>'
 }
 return '<div class="action"><header><b>'+prompt()+'</b>'+extra+(!page&&!s.result?button('undo','이전','mini',undo.length?'':'disabled'):'')+'</header><div class="scroll">'+body+'</div></div>'
}
// Browser toolbars, orientation and wrapped instructions can independently
// change the available height. Reflow from the actual board container.
const mapObserver=new ResizeObserver(entries=>{
 for(const {target} of entries)if(target.isConnected)fitMap(target)
});
function render(){
 mapObserver.disconnect();
 clearTimeout(timer);s=page?.state||game;
 const alert=error?'<div class="error">'+error+'</div>':'';
 if(!s){root.innerHTML=alert+setup();modeNote();return}
 list=E.choices(s);
 pinned=null;
 const navigating=!page&&locationStep();
 root.innerHTML=alert+'<div class="game '+(navigating?'navigating ':'')+(!page&&list.length<=2?'few ':'')+(!page&&s.phase==='setup'?'setting ':'')+(s.exp?'exp ':'')+(page?'practice '+(page.spot==='status'?'statusFocus':''):'')+'">'+(page?guideBar():'')+status()+board()+'<div class="desk">'+wheel()+table()+'</div>'+actions()+
 '<nav>'+button('player:0','내 판')+button('scores','점수')+button('log','기록')+button('rules','규칙')+(!page?button('ai','추천','',human()?'':'disabled'):'')+'</nav></div>';
 const atlas=root.querySelector('.atlas');
 fitMap(atlas);mapObserver.observe(atlas);
 if(page&&(!page.blind||hinted)){
  const focus=root.querySelector(page.spot==='unit'?'.unit':'[data-do="'+page.spot+'"]');
  focus?.classList.add('focusItem');
  if(focus?.closest('.desk'))root.querySelector('.deskToggle').classList.add('focusItem')
 }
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
 if(page){if(page.idx>=0){if(i===page.idx)guide(idx+1);else alternative(i)}return}
 undo.push(game);if(undo.length>10)undo.shift();
 game=E.act(game,i);recommend=-1;upgrade=false;save();render()
}
function unavailable(p,k,x){
 if(!x)return '이 칸에 토큰이 없습니다. 앞쪽 쐐기에서 분배해 채우세요.';
 const value=x+E.bonus(p,k)+E.boosts(p,k).length;
 const options=E.targets(s,p,k,100);
 if(!options.length)return [
  '여행할 수 있는 기사가 없습니다.',
  '내 기사가 있는 지역에 적이 없습니다. 먼저 적이 있는 곳으로 여행하세요.',
  p.tiles.length>=16?'영향력 타일을 모두 채웠습니다.':'내 기사가 가져올 수 있는 지역에 타일이 없습니다.',
  '내 기사 위치에 지을 수 있는 건물이 없습니다. 적을 퇴치하거나 다른 빈 지역으로 여행하세요.',
  '마지막 부대까지 모집했습니다.'
 ][k];
 const best=options.reduce((u,v)=>u.need<v.need?u:v);
 const where=best.id==null?'':s.board[best.id].name+' ';
 const cost=k===0?Math.min(...p.knights.map(n=>1+Number(!!s.board[n].enemy)-Number(s.board[n].coat===p.id))):best.need;
 return where+(best.b==null?'':B[best.b]+' ')+(k===1?'세력 ':'필요한 값 ')+cost+'에 현재 '+value+'입니다. '+(cost-value)+'만큼 더 필요합니다.'
}
function showWedge(i){
 const p=s.players[0];if(i>=p.wheel.length)return;
 const a=E.available(p,i),x=E.power(p,i),v=E.distributions(p,i)[0];
 const b=E.wedge(p,i)[1],opts=list.map((o,j)=>[o,j]).filter(([o])=>o.i===i);
 popup((i+1)+'번 행동 쐐기',line('토큰',p.tokens[i]+'개'+(i===p.giant?' (거대 포함)':''))+
 join(a.map(k=>line(A[k],x?'행동값 '+(x+E.bonus(p,k))+' / 보너스 '+E.bonus(p,k):'토큰 없음')))+
 (!p.up[i]?line('향상하면 추가',A[b]):'')+
 (v?row('기본 분배 미리보기',tokenPreview(p,v.tokens,i)):'')+
 (human()&&s.phase==='main'&&!opts.some(([o])=>o.type==='pick')?row('지금 행동할 수 없는 이유',x?join(a.map(k=>'<p>'+A[k]+'　'+unavailable(p,k,x)+'</p>')):unavailable(p,a[0],x)):'')+
 (!page&&human()&&!s.phase.startsWith('setup')?join(opts.map(([o,j])=>choice(o,j))):'')+join(a.map(k=>row(A[k],G.sections[[3,5,6,4,5][k]][1]))))
}
function handle(cmd){
 const [key,n]=cmd.split(':'),i=Number(n);
 if(dlg.open){
  const zoom=dlg.querySelector('.zoom');
  if(zoom)mapObserver.unobserve(zoom);
  dlg.close()
 }
 switch(key){
 case 'start':game=E.create({count:+$('count').value,mode:$('mode').value,difficulty:$('difficulty').value,exp:$('exp').checked,noOrder:$('noOrder').checked});undo=[];paused=false;loadFailed=false;recommend=-1;upgrade=false;save();render();break;
 case 'new':popup('새 게임 설정',setup(true),'settings');modeNote();break;
 case 'tutorial':guide(resume);break;
 case 'exit':guide(-1);break;
 case 'lessons':lessonList();break;
 case 'explain':lessonInfo();break;
 case 'dict':popup('용어 사전',join(G.terms.map(([word,meaning])=>row(word,meaning)))+button('rules','규칙과 기사단 도감'));break;
 case 'montage':popup('중간 기록',join(page.unit.history.map(t=>row(t.round+'라운드　'+s.players[t.who].name+'　+'+t.gain+'점',t.steps.join('<br>')))));break;
 case 'recent':recent();break;
 case 'compare':compare();break;
 case 'hint':hinted=true;render();compare();break;
 case 'quiz':{
  const q=page.quiz;popup('복습 문제',row('조건을 바꿔 볼까요?',q.q)+join(q.answers.map((v,j)=>button('answer:'+j,v))));break
 }
 case 'answer':{
  const q=page.quiz;popup(i===q.correct?'맞았습니다':'다시 생각해 보세요',row(q.q,'<strong>'+q.answers[q.correct]+'</strong><p>'+q.explain+'</p>')+button('quiz','다시 풀기')+button('close','연습으로 돌아가기'));break
 }
 case 'go':guide(i);break;
 case 'prev':if(idx>0)guide(idx-1);break;
 case 'next':if(page.idx<0)guide(idx+1);break;
 case 'close':schedule();break;
 case 'act':choose(i);break;
 case 'wedge':showWedge(i);break;
 case 'zoom':largeMap();break;
 case 'knight':goKnight();break;
 case 'desk':
  popup('행동 원판과 건물','<div class="desk">'+wheel()+table()+'</div>','desk');
  if(page&&(!page.blind||hinted))dlg.querySelector(page.spot==='unit'?'.unit':'[data-do="'+page.spot+'"]')?.classList.add('focusItem');
  break;
 case 'region':popup((s.board[i].name===i+'번'?'지역 ':i+'번　')+s.board[i].name,detail(s.board[i]));break;
 case 'house':popup('건설 비용과 효과',house(i,s.players[0])+'<p>✓는 지은 건물, −는 제거한 건물, 금색 칸은 다음에 지을 레벨입니다. 비용은 지역 할인을 받기 전입니다.</p>');break;
 case 'player':popup(dot(i)+s.players[i].name+'의 플레이어판',person(s.players[i]));break;
 case 'legend':popup('지도 표식',mapKey());break;
 case 'rules':popup('게임 방법',rules(),'rules');break;
 case 'scores':popup(s.result?'최종 점수':'예상 점수',scores());break;
 case 'log':popup('차례 기록',join(s.log.map(l=>line(l.round+'라운드 '+s.players[l.player].name,l.message)))||'아직 행동 기록이 없습니다.','log');break;
 case 'toggle':upgrade=!upgrade;recommend=-1;render();break;
 case 'ai':if(human()){recommend=ai(s,list);upgrade=list[recommend].type==='up';render();popup('추천 선택',choice(list[recommend],recommend)+'<p>현재 얻는 영향력과 다음 행동에 쓸 보너스, 기사 위치를 고려한 추천입니다.</p>')}break;
 case 'undo':if(undo.length&&!page){game=undo.pop();paused=false;recommend=-1;upgrade=false;save();render()}break;
 case 'pause':paused=!paused;render();break;
 case 'speed':fast=!fast;save();render();break;
 case 'menu':popup('크루세이더',line('게임 구성',s.exp?'신의 영향력 포함':'본판')+line('시작 방식',modes[s.mode])+line('난이도',({easy:'쉬움',normal:'보통',hard:'어려움'})[s.difficulty])+button('speed','컴퓨터 진행 속도　'+(fast?'빠르게':'보통'))+button('tutorial',resume?'튜토리얼 이어하기':'튜토리얼 · 현재 대전 유지')+button('rules','게임 방법과 기사단')+button('new','새 게임 설정'),'menu');break
 }
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-do]');if(b&&!b.disabled)handle(b.dataset.do)});
document.addEventListener('keydown',e=>{const b=e.target.closest('g[data-do]');if(b&&['Enter',' '].includes(e.key)){e.preventDefault();handle(b.dataset.do)}});
document.addEventListener('change',e=>{if(e.target.id==='mode')modeNote()});
dlg.addEventListener('close',schedule);
window.CrusadersApp={state:()=>s,lesson:()=>idx};
load();if(idx>=0)guide(idx);else render()
})();
