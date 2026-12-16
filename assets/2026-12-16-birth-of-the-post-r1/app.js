(function(){
'use strict';
const E=window.BirthOfThePost,A=window.PostAI,M=window.PostMap;
const {cityNames:names,regionName,placeNames,playerName,localizeRecord,who,region,next,left,sides,score,helpers,bonusNames}=E;
const root=document.getElementById('app'),dlg=document.getElementById('detail'),storage=window.SoloStorage||localStorage;
const format='birthofthepost-save-v1',wide=matchMedia('(min-width: 1050px)');
let s=null,history=[],choices=[],timer,paused=false,error='',speed=800;
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const btn=(k,label,cl='',attr='')=>'<button type="button" class="'+cl+'" data-do="'+k+'" '+attr+'>'+label+'</button>';
const box=(title,body)=>'<section><h3>'+title+'</h3>'+body+'</section>';
const pair=(k,v)=>'<div class="pair"><span>'+k+'</span><strong>'+v+'</strong></div>';
const path=ids=>ids.map(i=>names[i]).join(' → ');
const human=()=>!s.result&&!who(s).isAI,me=()=>s.players[0];
const color=id=>'style="--reg:'+M.colors[region(id)]+'"';
const tile=t=>bonusNames[t.key]+' +'+t.value;
const helperInfo={master:'도시 카드 1장 더 가져오기',admin:'가져오기 전에 공개 카드 교체',carrier:'두 번째 도시 카드 연결',maker:'다음 마차 조건을 최대 2장 완화'};
const art='<svg viewBox="0 0 300 240" style="width:96%;position:relative" aria-hidden="true"><g stroke="#d9bc7c" fill="none"><ellipse cx="150" cy="122" rx="134" ry="93" stroke-dasharray="3 5"/><path d="M15 79H285M15 167H285M42 45L258 199M258 45L42 199" opacity=".36"/></g><g transform="rotate(-10 150 120)" stroke-linejoin="round"><path fill="#eee0b6" stroke="#b99355" stroke-width="4" d="M48 61H252V184H48Z"/><path fill="#d9bd83" stroke="#91633e" stroke-width="2" d="M48 184l102-88 102 88Z"/><path fill="#fff0c9" stroke="#977242" stroke-width="2" d="M48 61l102 85 102-85Z"/><circle fill="#a43527" stroke="#7e291c" stroke-width="4" cx="150" cy="133" r="28"/><circle stroke="#f1bc7a" fill="none" cx="150" cy="133" r="22"/><path fill="#ffdf99" d="M134 130q17 3 28-12v22q-7-6-28-6zm11 5a8 8 0 1 0 14 0l-4 1a4 4 0 1 1-7 0Z"/></g><g transform="translate(229 62)rotate(15)" stroke="#9a632b" fill="none" stroke-width="2"><circle r="28"/><circle r="24" stroke-dasharray="2 2"/><path d="M-57-5H16M-52 1H16M-46 7H16"/></g></svg>';
function welcome(restart){
 return '<div class="letter">'+art+'<div class="eyebrow">플레이테 기본판</div><h1>우편의 탄생</h1><p>22개 도시를 잇고 우체국을 세워<br>나만의 우편망을 완성하세요.</p>'+
 '<label>플레이 인원<select id="count">'+[2,3,4].map(n=>'<option value="'+n+'" '+(n===(s?.players.length||3)?'selected':'')+'>'+n+'인 · 나 + 컴퓨터 '+(n-1)+'명</option>').join('')+'</select></label>'+
 '<label>컴퓨터 난이도<select id="difficulty">'+['easy','normal','hard'].map((k,i)=>'<option value="'+k+'" '+(k===(s?.difficulty||'normal')?'selected':'')+'>'+['쉬움','보통','어려움'][i]+'</option>').join('')+'</select></label>'+
 '<label>선 플레이어<select id="lead"><option value="self">나</option><option value="random">무작위</option><option value="ai">컴퓨터</option></select></label>'+
 (restart?'<p class="warning">새 게임을 시작하면 기존 진행 상황을 덮어씁니다.</p>':'')+
 btn('start',restart?'새 게임 시작':'게임 시작','primary')+(!s?btn('rules','게임 방법','ghost'):'')+'</div>'
}
function save(){
 try{storage.setItem(format,JSON.stringify({format,state:s,history:history.slice(-16),speed}));error=''}
 catch{error='저장할 수 없습니다. 기기 저장 공간을 확인해 주세요.'}
}
function load(){
 try {
   const data=JSON.parse(storage.getItem(format));
   if(!data)return;
   if(data.format!==format||!E.validate(data.state).ok)throw Error();
   s=data.state;history=Array.isArray(data.history)?data.history.filter(h=>E.validate(h).ok).slice(-16):[];
   if([300,800,1800].includes(data.speed))speed=data.speed
 }catch{error='저장본을 읽지 못했습니다. 새 게임은 기존 저장을 덮어씁니다.'}
}
function show(title,html){
 clearTimeout(timer);
 dlg.innerHTML='<header><h2>'+title+'</h2>'+btn('close','닫기','','data-close')+'</header><div class="sheet">'+html+'</div>';
 if(!dlg.open)dlg.showModal();
 dlg.querySelector('.sheet').scrollTop=0
}
function close(){if(dlg.open)dlg.close()}
function schedule(){
 clearTimeout(timer);
 if(!s||s.result||paused||dlg.open||!who(s).isAI)return;
 timer=setTimeout(()=>{
   if(!s||s.result||paused||dlg.open||!who(s).isAI)return;
   const id=s.current;let after=s;
   try{
     for(let i=0;i<80&&!after.result&&after.current===id;i++)after=E.act(after,A.suggest(after));
     if(!after.result&&after.current===id)throw Error('차례를 마치지 못했습니다.');
     s=after;save();render();
     if(s.result)show('최종 점수',results())
   }catch(e){paused=true;error='컴퓨터 진행 오류 · '+e.message;render()}
 },speed)
}
function take(i){
 if(!human()||!choices[i])return;
 const before=s;
 s=E.act(before,i);history.push(before);if(history.length>16)history.shift();
 close();save();render();if(s.result)show('최종 점수',results())
}
function action(a){
 const p=me(),city=names[a.id],end=a.side==='left'?'왼쪽':'오른쪽';
 switch(a.type){
 case 'draw':return [city+' 가져오기',regionName(a.id)+(p.route.length&&sides(p.route,a.id).length?' · 연결 가능':'')];
 case 'blind':return ['더미에서 1장','맨 위 카드 가져오기'];
 case 'admin':return ['행정관','공개 카드 모두 교체'];
 case 'master':return ['우편국장','1장 더 가져오기'];
 case 'play':case 'carrier':return [city+(a.side==='start'?' 시작':' · '+end),(a.type==='carrier'?'우편 배달부 · ':'')+(a.side==='start'?'새 경로':names[p.route.at(a.side==='left'?0:-1)]+'에 연결')];
 case 'restart':return [city+' 새 경로','기존 '+p.route.length+'장 포기'];
 case 'end':return ['경로 유지','차례 마치기'];
 case 'close':return ['경로 마감',p.route.length>=next(p)?next(p)+'번 마차':'마차 유지'];
 case 'maker':return ['마차 제작자',next(p)+'번 마차로 마감'];
 case 'place':{
   const v=E.preview(s,p,a.ids);
   return [(a.ids.length?(a.mode==='each'?'지역별 1개':placeNames[a.mode]+' 전체'):'배치 없이 마감')+' · +'+v.gain+'점',a.ids.map(id=>names[id]).join(' · ')||'기존 우체국 유지']
 }
 case 'discard':return [city+' 버리기',regionName(a.id)]
 }
}
const move=(i,extra='')=>{
 const a=choices[i];let [label,desc]=action(a);
 if(a.type==='place'&&extra==='compact'&&a.ids.length){
   const common=a.ids.filter(id=>choices.every(x=>x.ids.includes(id)));
   const different=a.ids.filter(id=>!common.includes(id));
   const key=a.mode==='each'?(different.length?different:a.ids).map(id=>names[id]).join(' · '):placeNames[a.mode];
   label=key;desc=(a.mode==='each'?'지역별 ':'한 지역 ')+a.ids.length+'곳 · +'+E.preview(s,me(),a.ids).gain+'점'
 }
 return btn('move:'+i,'<strong>'+label+'</strong><small>'+desc+'</small>','move '+a.type+' '+extra)
};
function all(filter=()=>true){
 return '<div class="options">'+choices.map((a,i)=>filter(a)?move(i):'').join('')+'</div>'
}
function prompt(){
 if(s.result)return playerName(s.players[s.result.winners[0]])+' 승리';
 if(who(s).isAI)return playerName(who(s))+(paused?' · 일시정지':' · 차례 진행 중');
 switch(s.phase){
 case 'draw':return s.helper==='master'?'우편국장 · '+(s.drawn+1)+'/2장 가져오기':'도시 카드 1장 가져오기';
 case 'play':return !me().route.length?'손패에서 첫 도시 선택':choices.some(a=>a.type==='play')?'손패에서 경로 연결':'연결 불가 · 새 경로 선택';
 case 'close':return me().route.length<3?'배달부로 연결하거나 유지':'경로 마감 또는 유지';
 case 'place':return '우체국 배치 선택';
 case 'trim':return '손패 '+(me().hand.length-3)+'장 버리기'
 }
}
function seats(){
 return s.players.map(p=>btn('seat:'+p.id,'<span>'+M.pin(p.id)+playerName(p)+(p.id===s.first?' <em>선</em>':'')+'</span><small>마차 '+(p.carriage||'–')+' · ⌂'+left(p)+'</small>',
   'seat'+(p.id===s.current?' active':''),'aria-label="'+playerName(p)+' · '+(p.id===s.first?'선 플레이어 · ':'')+'마차 '+p.carriage+' · 우체국 '+left(p)+'개 남음"')).join('')
}
function match(id,route=me().route){
 if(!route.length)return '';
 const e=sides(route,id);
 return e.length===2?'↔':e.length?(route.length===1?'＋':e[0]==='left'?'←':'→'):''
}
function market(){
 const cards=s.market.map((id,slot)=>{
   const k=choices.findIndex(a=>a.type==='draw'&&a.slot===slot);
   if(id===null)return '<div class="empty">빈칸</div>';
   const fit=match(id),held=me().offices.includes(id);
   return btn(k>=0?'move:'+k:'city:'+id,'<b>'+names[id]+'</b><small>'+(fit?'<strong>'+fit+' </strong>':'')+regionName(id)+'</small>',
     'postal'+(fit?' fit':'')+(held?' owned':''),color(id)+(held?' aria-label="'+names[id]+' 내 우체국 있음"':''))
 }).join('');
 const blind=choices.findIndex(a=>a.type==='blind');
 return '<div class="market" aria-label="공개 카드">'+cards+'</div>'+btn(blind>=0?'move:'+blind:'supply','<span>더미</span><b>'+s.deck.length+'</b><small>'+(blind>=0?'1장 받기':'장')+'</small>','deck')
}
function route(p){
 return p.route.length?p.route.map(id=>btn('city:'+id,names[id],'station',color(id))).join('<b>›</b>'):'<small>첫 도시를 내면 경로가 시작됩니다.</small>'
}
function hand(){
 const cards=me().hand.map(id=>{
   const fit=match(id),play=choices.some(a=>a.id===id&&['play','carrier','discard'].includes(a.type));
   return btn('hand:'+id,'<b>'+names[id]+'</b><small>'+(fit?'<strong>'+fit+' </strong>':'')+regionName(id)+'</small>',
     'postal'+(play?' fit usable':''),color(id))
 });
 return cards.join('')||'<small>'+(human()&&s.phase==='draw'?'공개 카드나 더미에서 가져오세요.':'카드 없음 · 다음 차례에 2장 받습니다.')+'</small>'
}
function bonuses(p,full=false){
 const list=[...Object.keys(E.groups),'allProvinces','route5','route6','route7','gameEnd'];
 return '<div class="bonuses">'+list.map(k=>{
   const stack=s.stacks[k],got=p.tiles.filter(t=>t.key===k),isGroup=k==='allProvinces'||!!E.groups[k];
   const progress=isGroup?E.progress(p.offices,k).join('/'):'';
   const title=bonusNames[k];
   const dots=E.groups[k]?k.split('/').map(r=>'<i style="--reg:'+M.colors[r]+'"></i>').join(''):'';
   const missing=full&&isGroup?(k==='allProvinces'?Object.keys(E.D.regions).filter(r=>!p.offices.some(id=>region(id)===r)).map(r=>placeNames[r]):E.groups[k].filter(id=>!p.offices.includes(id)).map(id=>names[id])):[];
   return '<div class="bonus"><div>'+dots+title+'</div><span>'+(got.length?'✓ ':'')+progress+'</span><strong>'+(stack.length?'+'+stack[0]:'–')+'</strong>'+
    (full?'<small>남은 점수 '+(stack.join(' · ')||'없음')+(got.length?'　획득 '+got.map(t=>t.value).join(' · '):'')+
      (missing.length?'<br>필요　'+missing.join(' · '):'')+'</small>':'')+'</div>'
 }).join('')+'</div>'
}
function nextInfo(){
 const p=me(),n=next(p);
 return n>7?'최고 마차 확보':'다음 마차 '+n+'번 <small>경로 '+n+'장'+(n>3?' · 제작자 '+Math.max(3,n-2)+'장':' 이상')+'</small>'
}
function staff(){
 return Object.entries(helpers).map(([k,v])=>{
   const i=choices.findIndex(a=>a.type===k),active=s.helper===k&&human();
   return btn(i>=0?(k==='carrier'?'extra':'move:'+i):'help','<strong>'+v+(active?' ✓':'')+'</strong><small>'+helperInfo[k]+'</small>','helper'+(i>=0?' selectable':''))
 }).join('')
}
function dock(){
 const normal=human(),late=s.trigger!==null&&!s.result;
 const extra=choices.map((a,i)=>['master','admin','close','maker','end','place'].includes(a.type)?move(i,'compact'):'').join('');
 const special=choices.some(a=>a.type==='restart')?btn('restart','경로 포기','danger'):choices.some(a=>a.type==='carrier')?btn('extra','우편 배달부','accent'):'';
 const helper=normal&&s.helper&&s.phase!=='draw'?helpers[s.helper]+' 사용':late?'마지막 라운드':'';
 return '<div class="decision"><div class="prompt"><strong>'+prompt()+'</strong>'+
   (normal?btn('all','전체보기 '+choices.length):s.result?btn('results','최종 점수'):btn('pause',paused?'계속':'일시정지'))+'</div>'+
   (special||extra?'<div class="extras">'+special+extra+'</div>':'')+
   '<div class="trail">'+btn('log',esc(error||localizeRecord(s.log[0]||'')||'기록 · 선 플레이어 '+playerName(s.players[s.first])),error?'warning':'')+
   (helper?'<small>'+helper+'</small>':'')+'</div></div>'
}
function render(){
 clearTimeout(timer);
 const tools='<div hidden><button data-panel="rules" data-do="rules">게임 방법</button><button data-panel="settings" data-do="settings">설정</button><button data-panel="history" data-do="log">진행 기록</button></div>';
 if(!s){root.innerHTML='<div class="welcome">'+welcome(!!error)+(error?'<p>'+esc(error)+'</p>':'')+'</div>'+tools;return}
 choices=human()?E.legal(s):[];
 const p=me(),late=s.trigger!==null&&!s.result;
 root.innerHTML='<div class="top"><div><strong>'+(s.result?'게임 종료':(late?'마지막 라운드':s.round+'라운드')+'<span class="turn">'+playerName(who(s))+'</span>')+'</strong><small>우편의 탄생</small></div>'+
  btn('undo','↶','icon','aria-label="직전 선택 취소" '+(!history.length||s.result?'disabled':''))+
  btn('pause',paused?'▷':'Ⅱ','icon','aria-label="컴퓨터 일시정지 또는 재개" '+(s.result?'disabled':''))+
  btn('hint','✦ 추천','hint',human()?'':'disabled')+'</div>'+
  '<div class="seats">'+seats()+'</div>'+
  '<div class="status"><span>'+nextInfo()+'</span>'+btn('help',s.helper&&human()?helpers[s.helper]:'조력자')+btn('bonus','보너스')+'</div>'+
  '<div class="map" aria-label="우편 노선도">'+M.map(s,wide.matches)+'</div>'+
  '<div class="public"><h3>공개 도시 카드</h3><div class="rack">'+market()+'</div></div>'+
  '<div class="personal"><div class="strip"><span>경로 '+p.route.length+'</span><div class="rail">'+route(p)+'</div></div>'+
  '<div class="strip"><span>손패 '+p.hand.length+'</span><div class="rail">'+hand()+'</div></div></div>'+
  '<aside class="left"><h3>이번 차례의 조력자</h3>'+staff()+'<p>한 차례에 한 명만 쓸 수 있습니다. 손패 없이 시작하면 우편국장이 자동으로 돕습니다.</p>'+btn('rules','게임 방법')+'</aside>'+
  '<aside class="right"><h3>지역과 보너스</h3>'+bonuses(p)+btn('bonus','필요 도시와 남은 타일')+'<h3>내 우체국</h3>'+
  pair('놓은 수',p.offices.length+' / 20')+pair('현재 점수',score(p).total+'점')+btn('seat:0','점수 상세')+'</aside>'+dock()+tools;
 schedule()
}

function results(){
 const {rows,winners,reason}=s.result;
 return '<p class="winner">'+playerName(s.players[winners[0]])+' 승리</p><p>'+esc(localizeRecord(reason))+' · 모두 '+s.round+'차례</p>'+
  (rows[0].total===rows[1].total?'<p>동점은 종료 타일을 받은 사람부터 시계 방향으로 판정합니다.</p>':'')+
  rows.map((r,j)=>box((j+1)+'위　'+playerName(s.players[r.id])+' · '+r.total+'점',parts(r))).join('')+btn('settings','새 게임 설정','primary')
}
function parts(r){return pair('최고 마차',r.carriage+'점')+pair('보너스 타일',r.bonus+'점')+pair('남은 우체국','−'+r.unplaced+'점')}
function seat(id){
 const p=s.players[id],r=score(p);
 show(playerName(p)+' · 우편망',box('현재 경로 '+p.route.length+'장',path(p.route)||'새 경로 준비 중')+pair('손패',p.hand.length+'장')+
  pair('최고 마차',p.carriage?p.carriage+'번 · '+r.carriage+'점':'없음')+box('우체국 '+p.offices.length+'곳 · '+left(p)+'개 남음',p.offices.map(i=>names[i]).join(' · ')||'배치 전')+
  (id===0||s.result?box('보너스 타일',p.tiles.map(tile).join('<br>')||'없음')+box('합계 '+r.total+'점',parts(r)):''))
}
function city(id){
 const p=me(),owners=s.players.filter(t=>t.offices.includes(id)).map(t=>M.pin(t.id)+' '+playerName(t));
 const available=choices.filter(a=>a.id===id&&a.type!=='restart');
 const f=match(id);
 show(names[id],pair('지역',regionName(id))+pair('우체국',owners.join(' · ')||'없음')+
   pair('내 경로',p.route.includes(id)?(p.route.indexOf(id)+1)+'번째 도시':!p.route.length?'새 경로 가능':f?f+' 연결 가능':'연결 불가')+
   (available.length?box('가능한 행동',all(a=>available.includes(a))):'')+
   box('도로로 이어진 도시','<div class="options">'+E.roads[id].map(i=>btn('city:'+i,names[i],'station',color(i))).join('')+'</div>'))
}
function handClick(id){
 const pick=a=>a.id===id&&['play','carrier','discard'].includes(a.type);
 const options=choices.filter(pick);
 if(options.length===1&&options[0].type!=='carrier')return take(choices.indexOf(options[0]));
 if(options.length)return show(names[id]+' 연결',all(pick));
 if(choices.some(a=>a.id===id&&a.type==='restart'))return show('새 경로 시작','<p>기존 경로 '+me().route.length+'장을 점수 없이 버립니다.</p>'+all(a=>a.id===id&&a.type==='restart'));
 city(id)
}
function select(i){
 const a=choices[i];if(!a)return;
 if(a.type==='place'){
   const v=E.preview(s,me(),a.ids);
   return show('우체국 배치 확인',box('이번 경로',path(me().route))+box(action(a)[0],action(a)[1])+
    pair('남은 우체국',left(me())-a.ids.length+'개')+pair('마차',v.carriage!==me().carriage?v.carriage+'번 획득':'유지')+
    box('획득할 타일',v.tiles.map(tile).join('<br>')||'없음')+btn('take:'+i,'이대로 마감','primary')+btn('all','다른 배치 보기'))
 }
 if(a.type==='restart')return show('기존 경로 포기',box('점수 없이 버릴 경로',path(me().route))+btn('take:'+i,names[a.id]+'에서 다시 시작','danger'));
 if(a.type==='admin')return show('행정관','<p>공개 카드를 모두 버리고 새로 채웁니다. 이번 차례에 다른 조력자를 사용할 수 없습니다.</p>'+btn('take:'+i,'공개 카드 교체','primary'));
 take(i)
}
function guide(){
 return box('지도 읽기','도시 테두리는 지역, 색 점은 우체국 주인, 빨간 길은 내 경로입니다. 플레이어의 ⌂ 숫자는 남은 우체국 수입니다. 도시를 누르면 연결된 도시와 가능한 행동이 나옵니다. 카드의 ✓는 이미 내 우체국이 있는 도시입니다.')+
 box('1 · 가져오기','공개 카드 6장 중 1장이나 더미 맨 위 1장을 가져옵니다. 공개 칸은 즉시 채웁니다. 더미가 비면 버린 카드를 섞습니다.')+
 box('2 · 내기','손패에서 도시 1장을 냅니다. 도로로 연결된 양 끝에만 붙이고, 같은 경로에 도시를 중복할 수 없습니다. 화살표는 붙일 수 있는 방향입니다. 녹색 점선은 손패로 잇는 길입니다. 기존 경로를 포기하면 점수 없이 버리고 새 경로를 시작합니다.')+
 box('3 · 경로 마감 또는 유지','3장부터 마감할 수 있습니다. 각 지역에 한 곳씩 또는 한 지역의 모든 경로 도시에 우체국을 놓습니다. 다른 플레이어와 도시를 공유할 수 있고, 같은 도시에 내 우체국은 1개만 놓습니다. 마감 후 경로는 버리고 손패는 3장 이하로 줄입니다.')+
 box('조력자 · 차례당 한 명',help())+
 box('보너스','5·6·7장 이상 경로를 마감할 때 해당 타일 한 장을 받습니다. 비었으면 남은 낮은 단계 중 가장 높은 타일을 받습니다. 지역 묶음은 모든 도시에, 모든 지역은 9개 지역에 하나씩 우체국을 놓으면 각 1회 받습니다.')+
 box('마차','3번부터 7번까지 한 단계씩, 마감할 때 경로 길이가 다음 마차 번호 이상이면 받습니다. 마차 제작자도 3장 이상 경로가 필요합니다. 최고 마차만 점수로 계산합니다.'+pair('마차 3 / 4 / 5 / 6 / 7','2 / 3 / 5 / 7 / 10점'))+
 box('종료와 점수','7번 마차를 받거나 우체국 20개를 모두 놓은 첫 사람은 1점을 받습니다. 라운드를 마치고 최고 마차 점수와 보너스 점수에서 남은 우체국 수를 뺍니다. 동점이면 종료 타일을 받은 사람부터 시계 방향으로 먼저 만난 동점자가 승리합니다.')+
 '<p>플레이테판을 기준으로 구성했습니다. 도로와 보너스 값은 구판 판독 자료를 사용했으며 신판 실물과 차이가 있을 수 있습니다.</p>'
}
function help(){
 return '<p>첫 차례 또는 손패가 비었을 때 우편국장을 반드시 사용합니다.</p>'+Object.entries(helpers).map(([k,v])=>pair(v,helperInfo[k])).join('')
}
function run(key){
 const [k,val]=key.split(':'),i=Number(val);
 switch(k){
 case 'start':{
   const count=+document.getElementById('count').value,lead=document.getElementById('lead').value;
   const first=lead==='self'?0:lead==='random'?Math.floor(Math.random()*count):1+Math.floor(Math.random()*(count-1));
   s=E.newGame({count,first,difficulty:document.getElementById('difficulty').value});
   close();paused=false;history=[];save();render();break
 }
 case 'close':close();break;
 case 'move':select(i);break;
 case 'take':take(i);break;
 case 'hint':{
   const best=A.rank(s,'hard')[0];show('추천 행동','<p>'+best.reason+'</p>'+move(best.i,'primary'));break
 }
 case 'settings':if(s)show('게임 설정',pair('자동 저장',error?esc(error):'이 기기에 저장됨')+
    '<label>컴퓨터 진행 속도<select id="delay">'+[300,800,1800].map((n,j)=>'<option value="'+n+'" '+(speed===n?'selected':'')+'>'+['빠르게','보통','천천히'][j]+'</option>').join('')+'</select></label>'+welcome(true));break;
 case 'pause':paused=!paused;render();break;
 case 'undo':if(history.length&&!s.result){s=history.pop();paused=false;save();render()}break;
 case 'rules':show('게임 방법',guide());break;
 case 'help':show('조력자',help()+(s?staff():'')+btn('rules','게임 방법'));break;
 case 'all':show(prompt(),all());break;
 case 'extra':show('우편 배달부',all(a=>a.type==='carrier'));break;
 case 'restart':show('기존 경로 포기','<p>기존 경로를 버리고 시작할 도시를 선택하세요.</p>'+all(a=>a.type==='restart'));break;
 case 'log':show('진행 기록',s?.log.map(v=>'<p>'+esc(localizeRecord(v))+'</p>').join('')||'아직 진행 기록이 없습니다.');break;
 case 'results':show('최종 점수',results());break;
 case 'city':city(i);break;
 case 'hand':handClick(i);break;
 case 'seat':seat(i);break;
 case 'bonus':show('내 진행 · 보너스',pair('내 우체국',me().offices.length+' / 20')+pair('다음 마차',nextInfo())+bonuses(me(),true));break;
 case 'supply':show('도시 카드',pair('더미',s.deck.length+'장')+pair('버린 카드',s.discard.length+'장'));break
 }
}
document.addEventListener('click',ev=>{const b=ev.target.closest('button[data-do]');if(b&&!b.disabled)run(b.dataset.do)});
document.addEventListener('change',ev=>{if(ev.target.id==='delay'){speed=Number(ev.target.value);save()}});
dlg.addEventListener('close',schedule);
wide.addEventListener('change',render);
matchMedia('(min-width:1190px)').addEventListener('change',render);
window.BirthOfThePostApp={state:()=>s,render};
load();render()
})();
