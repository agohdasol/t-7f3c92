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
const helperInfo={master:'도시 카드 1장 더 가져오기',admin:'가져오기 전에 공개 카드 교체',carrier:'이번 차례에 카드 한 장 더 내기',maker:'다음 마차 조건을 최대 2장 완화'};
const art='<svg viewBox="0 0 300 240" style="width:96%;position:relative" aria-hidden="true"><g stroke="#d9bc7c" fill="none"><ellipse cx="150" cy="122" rx="134" ry="93" stroke-dasharray="3 5"/><path d="M15 79H285M15 167H285M42 45L258 199M258 45L42 199" opacity=".36"/></g><g transform="rotate(-10 150 120)" stroke-linejoin="round"><path fill="#eee0b6" stroke="#b99355" stroke-width="4" d="M48 61H252V184H48Z"/><path fill="#d9bd83" stroke="#91633e" stroke-width="2" d="M48 184l102-88 102 88Z"/><path fill="#fff0c9" stroke="#977242" stroke-width="2" d="M48 61l102 85 102-85Z"/><circle fill="#a43527" stroke="#7e291c" stroke-width="4" cx="150" cy="133" r="28"/><circle stroke="#f1bc7a" fill="none" cx="150" cy="133" r="22"/><path fill="#ffdf99" d="M134 130q17 3 28-12v22q-7-6-28-6zm11 5a8 8 0 1 0 14 0l-4 1a4 4 0 1 1-7 0Z"/></g><g transform="translate(229 62)rotate(15)" stroke="#9a632b" fill="none" stroke-width="2"><circle r="28"/><circle r="24" stroke-dasharray="2 2"/><path d="M-57-5H16M-52 1H16M-46 7H16"/></g></svg>';
function welcome(restart){
 return '<div class="letter">'+art+'<div class="eyebrow">플레이테 기본판</div><h1>우편의 탄생</h1><p>22개 도시를 잇고 우체국을 세워<br>나만의 우편망을 완성하세요.</p>'+
 '<label>플레이 인원<select id="count">'+[2,3,4].map(n=>'<option value="'+n+'" '+(n===(s?.players.length||3)?'selected':'')+'>'+n+'인 · 나 + 컴퓨터 '+(n-1)+'명</option>').join('')+'</select></label>'+
 '<label>컴퓨터 난이도<select id="difficulty">'+['easy','normal','hard'].map((k,i)=>'<option value="'+k+'" '+(k===(s?.difficulty||'normal')?'selected':'')+'>'+['쉬움','보통','어려움'][i]+'</option>').join('')+'</select></label>'+
 '<label>선 플레이어<select id="lead"><option value="self">나</option><option value="random">무작위</option><option value="ai">컴퓨터</option></select></label>'+
 (restart?'<p class="warning">새 게임을 시작하면 기존 진행 상황을 덮어씁니다.</p>':'')+
 btn('start',restart?'새 게임 시작':'게임 시작','primary')+(!s?btn('tutorial','처음이라면 · 튜토리얼 (약 15분) →','tutorial-launch'):'')+(!s?btn('rules','게임 방법','ghost'):'')+'</div>'
}
function save(){
 if(guide.active||s?.tutorial)return;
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
 if(guide.active||report||!s||s.result||paused||dlg.open||!who(s).isAI)return;
 timer=setTimeout(()=>{
   if(guide.active||!s||s.result||paused||dlg.open||!who(s).isAI)return;
   const id=s.current,actions=[];let after=s;
   try{
     for(let i=0;i<80&&!after.result&&after.current===id;i++){
       const iMove=A.suggest(after);actions.push(E.legal(after)[iMove]);after=E.act(after,iMove)
     }
     if(!after.result&&after.current===id)throw Error('차례를 마치지 못했습니다.');
     observe(s,after,actions);s=after;save();render();
     if(s.result)show('최종 점수',results())
   }catch(e){paused=true;error='컴퓨터 진행 오류 · '+e.message;render()}
 },speed)
}
function take(i){
 if(!human()||!choices[i])return;
 const before=s;
 s=E.act(before,i);observe(before,s,[choices[i]]);history.push(before);if(history.length>16)history.shift();
 close();save();render();if(s.result)show('최종 점수',results())
}
function action(a){
 const p=me(),city=names[a.id],end=a.side==='left'?'왼쪽':'오른쪽';
 switch(a.type){
 case 'draw':return [city+' 가져오기',regionName(a.id)+' · '+badge(a.id)];
 case 'blind':return ['더미에서 1장','맨 위 카드 가져오기'];
 case 'admin':return ['행정관','공개 카드 모두 교체'];
 case 'master':return ['우편국장','1장 더 가져오기'];
 case 'play':case 'carrier':return [city+(a.side==='start'?' 시작':' · '+end),(a.type==='carrier'?'우편 배달부 · ':'')+(a.side==='start'?'새 경로':names[p.route.at(a.side==='left'?0:-1)]+'에 연결')];
 case 'restart':return [city+' 새 경로','기존 '+p.route.length+'장 포기'];
 case 'end':return ['경로 유지','다음 차례에 더 잇기 · 붙일 수 있는 카드 손패 '+p.hand.filter(i=>sides(p.route,i).length).length+' · 공개 '+s.market.filter(i=>i!=null&&sides(p.route,i).length).length];
 case 'close':return ['경로 마감','마감 시 '+forecast()];
 case 'maker':return [helpers.maker,forecast(true)];
 case 'discard':return [city+' 버리기',regionName(a.id)]
 }
}
const move=(i,extra='')=>{
 const a=choices[i];
 if(a.type==='place')return placement(plans.find(x=>x.i===i));
 const [label,desc]=action(a);
 return btn('move:'+i,'<strong>'+label+'</strong><small>'+desc+'</small>','move '+a.type+' '+extra)
};
function all(filter=()=>true){
 if(s.phase==='place')return '<div class="all-plans">'+plans.map(placement).join('')+'</div>';
 return '<div class="options">'+choices.map((a,i)=>filter(a)?move(i):'').join('')+'</div>'
}
function prompt(){
 if(s.result)return playerName(s.players[s.result.winners[0]])+' 승리';
 if(who(s).isAI)return playerName(who(s))+(paused?' · 일시정지':' · 차례 진행 중');
 switch(s.phase){
 case 'draw':return s.helper==='master'?'우편국장 · '+(s.drawn+1)+'/2장 가져오기':'도시 카드 1장 가져오기';
 case 'play':return !me().route.length?'손패에서 첫 도시 선택':choices.some(a=>a.type==='play')?'손패에서 경로 연결':'연결 불가 · 새 경로 선택';
 case 'close':return me().route.length>=3?'경로 마감 또는 유지':choices.some(a=>a.type==='carrier')?'배달부로 한 장 더 내거나 유지':'마감까지 '+(3-me().route.length)+'장 더 필요';
 case 'place':return '우체국 배치 '+choices.length+'가지';
 case 'trim':return '손패 '+(me().hand.length-3)+'장 버리기'
 }
}
const T=window.PostTutorial;
const bonusKeys=[...Object.keys(E.groups),'allProvinces','route5','route6','route7','gameEnd'];
const signed=n=>(n>0?'+':'')+n;
const value=n=>E.D.carriages[n]||0;
const cities=ids=>ids.map(i=>names[i]).join(' · ');
let selected=-1,expanded=false,filter='',message='',changes=[],report='',reportTimer,restore=null,trimEnds=[],reuse=false;
const guide=window.PostCoach({root,storage,show,close,btn,esc,state:()=>s,plans:()=>plans,
  lookup(cmd,id){
    if(cmd==='city')return city(id);
    const k=cmd==='carriage'?'carriage':bonusKeys[id];
    show(k==='carriage'?'마차 조건과 점수':bonusNames[k],chipInfo(me(),k)+
      (E.groups[k]?box('이 묶음에 필요한 도시',E.groups[k].map(i=>pair(names[i],me().offices.includes(i)?'내 우체국 있음':'아직 없음')).join('')):'')+
      (k==='carriage'?box('마감할 때',T.text(T.glossary['마차'])):btn('bonus','모든 보너스 보기','primary')))
  },
  hold(){
    clearTimeout(timer);clearTimeout(reportTimer);restore={s,history,paused,error,trimEnds};paused=true;history=[];error='';report=''
  },
  update(state,d){
    s=state;resetView();changes=d?[d]:[];render()
  },
  leave(practice){
    ({s,history,paused,error,trimEnds}=restore);restore=null;resetView();
    if(practice)start(2,0,'easy');else render()
  }
});
function resetView(){reuse=false;selected=-1;expanded=false;filter='';message='';changes=[]}
function start(count,first,difficulty){
 s=E.newGame({count,first,difficulty});close();resetView();history=[];trimEnds=[];paused=false;
 report='';save();render()
}
function observe(before,after,actions){
 resetView();
 const d=T.diff(before,after,actions);changes=[d];
 if(after.phase==='trim'&&before.phase==='place')trimEnds=who(before).route;
 if(d.taken.length&&d.actor)message=playerName(who(before))+' · '+cities(d.taken.map(a=>a.id))+' 가져감';
 if(actions.some(a=>a.type==='place')){
   const lines=[signed(d.score.delta)+'점','우체국 '+d.offices.delta+'곳'];
   if(d.carriage.delta)lines.push(d.carriage.to+'번 마차');
   report=(d.actor?playerName(who(before))+' · ':'')+lines.concat(d.tiles.map(tile)).join(' · ');
   clearTimeout(reportTimer);
   reportTimer=setTimeout(()=>{report='';root.querySelector('.report')?.remove();schedule()},2000)
 }
}
function changed(actor,key){
 const n=changes.find(d=>d.actor===actor)?.[key]?.delta;
 return n?'<sup class="delta">'+signed(n)+'</sup>':''
}
function badge(id,hand=false){
 const p=me(),dir=match(id),moves=choices.filter(x=>x.id===id&&x.type==='carrier');
 if(hand&&human()&&s.phase==='trim')return '버리기';
 if(hand&&moves.length)return '배달부로 '+dir+' 연결';
 if(hand&&human()&&s.phase==='play'&&p.route.length&&!choices.some(a=>a.type==='play'))return '× 새 경로';
 if(!dir)return '시작';
 if(dir==='×'||!wide.matches)return dir;
 const after=dir==='←'?[id,...p.route]:[...p.route,id];
 return dir+' +'+names.filter((_,i)=>sides(after,i).length).length
}
function market(){
 const fresh=changes.flatMap(d=>d.market);
 return '<div class="market" aria-label="공개 카드">'+s.market.map((id,slot)=>{
   if(id==null)return '<div class="empty">빈칸</div>';
   const k=choices.findIndex(a=>a.type==='draw'&&a.slot===slot),mark=badge(id),owned=me().offices.includes(id);
   return btn(k>=0&&mark!=='×'?'move:'+k:'public:'+slot,'<b>'+names[id]+'</b><small>'+mark+' <span>'+regionName(id)+'</span></small>'+
    (fresh.includes(slot)?'<i class="fresh">새 카드</i>':''),'postal'+(sides(me().route,id).length&&me().route.length?' fit':'')+(owned?' owned':''),
    color(id)+' data-idx="'+k+'" aria-label="'+[names[id],regionName(id),mark,owned?'내 우체국 있음':''].join(' ')+'"')
 }).join('')+'</div>'+btn('supply','더미<b>'+s.deck.length+'</b><small>'+(s.phase==='draw'?'뽑기':'장')+'</small>','deck')
}
function route(p){
 const limited=p.route.length>8,seq=limited?p.route.slice(0,4).concat(p.route.slice(-3)):p.route;
 const linked=changes.find(d=>!d.actor)?.linked||[];
 return seq.length?seq.map((id,i)=> (limited&&i===4?btn('seat:0','+'+(p.route.length-7),'station more'):'')+
 btn('city:'+id,names[id]+(linked.includes(p.route.indexOf(id))?'<i class="plus">+</i>':''),'station',color(id)+' title="'+regionName(id)+'"')).join(''):'<small>첫 도시를 내면 경로가 시작됩니다.</small>'
}
function regionSummary(){
 const p=me(),byRegion=new Map();
 for(const id of p.route)byRegion.set(region(id),(byRegion.get(region(id))||0)+1);
 const counts=[...byRegion].map(([k,n])=>'<span style="--reg:'+M.colors[k]+'">'+placeNames[k]+' '+n+'</span>').join('');
 const done=possibleBonuses().filter(k=>{
   if(!E.groups[k]&&k!=='allProvinces')return false;
   const [now,total]=E.progress(p.offices,k);return now<total
 });
 return counts?'<div class="region-counts">'+counts+done.map(k=>'<strong>'+bonusNames[k]+' '+E.progress(p.offices,k).join('/')+' → 완성 가능</strong>').join('')+'</div>':''
}
function hand(){
 const p=me(),d=changes.find(x=>x.actor===0),trim=human()&&s.phase==='trim';
 const items=p.hand.map((id,j)=>({id,j}));
 if(trim)items.sort((a,b)=>Number(!!sides(trimEnds,a.id).length)-Number(!!sides(trimEnds,b.id).length));
 const max=items.length>8?7:8;
 const cards=items.slice(0,max).map(({id,j})=>{
   const fit=sides(p.route,id).length&&p.route.length;
   const label=badge(id,true);
   return btn('hand:'+id,'<b>'+names[id]+'</b><small class="'+(label.startsWith('배달부')?'carrier-label':'')+'">'+label+'</small>'+(d?.entered.includes(j)?'<i class="plus">+</i>':''),
      'postal'+(fit?' fit':'')+(trim?' trim':''),color(id)+' data-slot="'+j+'" title="'+regionName(id)+'"')
 });
 if(items.length>max)cards.push(btn('cards','+'+(items.length-max),'more'));
 if(d?.removed.length&&cards.length<4)cards.splice(d.removed[0],0,'<span class="gone">−1</span>');
 return cards.join('')||'<small>'+(human()&&s.phase==='draw'?'공개 카드나 더미에서 가져오세요.':'카드 없음 · 다음 차례에 2장 받습니다.')+'</small>'
}
function carriageTable(p){
 const numbers=Object.keys(E.D.carriages).map(Number);
 const row=(label,format)=>'<tr><th scope="row">'+label+'</th>'+numbers.map(n=>'<td class="'+(!p?'':n===next(p)?'goal':p.carriage===n?'owned':'')+'">'+format(n)+'</td>').join('')+'</tr>';
 const caption=!p?'마차 한 장의 점수':(p.carriage?'보유 '+p.carriage+'번 · ':'')+(next(p)>7?'최고 마차 확보':'다음 마차 '+next(p)+'번 · 경로 '+next(p)+'장 이상');
 return '<table class="carriage-table"><caption>'+caption+'</caption>'+row('마차 번호',n=>n+'번')+row('필요 장수',n=>n+'장')+row('점수',n=>value(n)+'점')+'</table>'
}
function chipInfo(p,k=filter){
 if(!k)return '';
 if(k==='carriage')return '<div class="chip-info">'+carriageTable(p)+'</div>';
 const stack=s.stacks[k],group=E.groups[k],got=p.tiles.some(t=>t.key===k);
 const desc=group||k==='allProvinces'?E.progress(p.offices,k).join('/')+'곳':k==='gameEnd'?'처음 종료 조건 달성':'경로 '+k.slice(-1)+'장'+(k==='route7'?' 이상':'')+' 마감';
 return '<div class="chip-info"><b>'+bonusNames[k]+'　'+desc+(got?' · 받음 ✓':'')+'</b><div class="stack-points">'+
    (stack.length?'맨 위 '+stack[0]+'점　남은 더미 '+stack.join(' · '):'남은 타일 없음')+'</div></div>'
}
function possibleBonuses(){
 return [...new Set(plans.flatMap(x=>x.v.tiles.map(t=>t.key)))]
}
function status(){
 const p=me(),ch=next(p),possible=possibleBonuses();
 return bonusKeys.map((k,key)=>{
  const group=E.groups[k],got=p.tiles.some(t=>t.key===k),n=s.stacks[k][0];
  const symbol=group?k.split('/').map(r=>'<i style="--reg:'+M.colors[r]+'"></i>').join(''):k==='allProvinces'?'전체':k==='gameEnd'?'종료':k.slice(-1)+'장';
  const prog=group||k==='allProvinces'?E.progress(p.offices,k).join('/'):'';
  const top=got&&(prog||k==='gameEnd')?'받음 ✓':n?'+'+n:'–';
  const earned=changes.find(d=>!d.actor)?.tiles.find(t=>t.key===k);
  const ready=prog&&possible.includes(k);
  const label=bonusNames[k]+(ready?' · 완성 가능':'');
  return btn('group:'+key,'<b>'+symbol+'</b>'+(prog?'<span>'+prog+'</span>':'')+'<em>'+top+'</em>'+(earned?'<sup class="delta">+'+earned.value+'</sup>':''),
    'chip'+(filter===k?' chosen':'')+(ready?' ready':''),'data-kind="'+k+'" title="'+label+'" aria-label="'+label+' '+prog+' '+top+'" aria-expanded="'+(filter===k)+'"')
 }).join('')+btn('carriage','마차<b>'+(ch>7?'최고':ch+'번')+'</b>','chip carriage'+(filter==='carriage'?' chosen':''),
    'aria-expanded="'+(filter==='carriage')+'" aria-label="'+(ch>7?'최고 마차':'다음 마차 '+ch+'번')+'"')+chipInfo(p)
}
function highlight(k){
 filter=filter===k?'':k;
 const p=me(),inGroup=E.groups[filter]||[];
 root.querySelectorAll('.town').forEach((b,i)=>{
   const all=filter==='allProvinces',missing=all?!p.offices.some(j=>region(j)===region(i)):inGroup.includes(i)&&!p.offices.includes(i);
   b.classList.toggle('need',missing);
   b.classList.toggle('faded',(all&&!missing)||(inGroup.length>0&&!inGroup.includes(i)));
   b.classList.toggle('member',inGroup.includes(i))
 });
 root.querySelector('.status').innerHTML=status();
 fitMap();
 if(!guide.active&&inGroup.length)feed(filter?'강조된 도시를 모두 채우면 이 묶음의 지역 타일을 받습니다.':'')
}
// Prefer the full board. In a crowded last round the same progress also appears in the chips.
function fitMap(){
 if(wide.matches||guide.active||!s||root.classList.contains('placing'))return;
 root.classList.remove('tight','chip-view');
 const map=root.querySelector('.map');
 if(map.offsetHeight<245)root.classList.add('tight');
 if(filter&&map.offsetHeight<235)root.classList.add('chip-view')
}
function feed(text){
 message=text;const b=root.querySelector('.trail button');
 if(b)b.textContent=text||localizeRecord(s.log[0]||'진행 기록')
}
function cannot(id){
 const r=me().route;
 return r.includes(id)?'같은 경로에 한 도시를 두 번 놓을 수 없습니다.':'경로 끝('+cities([...new Set([r[0],r.at(-1)])])+')과 이어진 도로가 없습니다.'
}
let plans=[];
function compare(p,maker=s.helper==='maker'){
 return (s.phase==='place'&&human()?choices:E.plans(p)).map((a,i)=>({a,i,v:E.preview(s,p,a.ids,maker)})).sort((x,y)=>y.v.gain-x.v.gain)
}
function reward(t){
 if(E.groups[t.key])return '지역 타일 +'+t.value;
 if(t.key.startsWith('route'))return '긴 경로('+t.key.slice(-1)+'장) 타일 +'+t.value;
 return (t.key==='gameEnd'?'종료':'모든 지역')+' 타일 +'+t.value
}
function forecast(maker=false){
 const p=me(),best=maker?compare(p,true)[0]:plans[0];
 if(!best)return '';
 const v=best.v,old=p.carriage;
 const change=v.carriage!==old?(maker?(old?old+'번':'없음')+' → '+v.carriage+'번 마차(+'+(value(v.carriage)-value(old))+'점)':'마차 '+v.carriage+'번'):(old?'마차 유지':'마차 없음');
 return [change,...v.tiles.map(reward),'최대 +'+v.gain+'점'].join(' · ')
}
function completes(v,id){
 return v.tiles.some(t=>E.groups[t.key]?.includes(id)||t.key==='allProvinces'&&!me().offices.some(j=>region(j)===region(id)))
}
function placement({a,i,v}){
 const keys=v.tiles.map(t=>bonusNames[t.key]+' +'+t.value).join(', ');
 const spots=a.ids.map(id=>(completes(v,id)?'<span class="complete" title="묶음 완성" aria-label="묶음 완성" role="img">★</span>':'')+names[id]).join(' · ');
 const carriage=v.carriage?'마차 '+v.carriage+'번 '+(v.carriage===me().carriage?'유지':'받음'):'마차 없음';
 const details=['우체국 '+a.ids.length+'개 세움','남은 우체국 '+(left(me())-a.ids.length),carriage,...(v.tiles.length?v.tiles.map(reward):['타일 없음'])];
 if(!guide.active){
   const method=!a.ids.length?'세울 곳 없음':a.mode==='each'?'지역마다 1곳':placeNames[a.mode]+' 전체';
   const awards=v.tiles.map(t=>(t.key.startsWith('route')?'긴 경로':E.groups[t.key]?'지역':t.key==='gameEnd'?'종료':'모든 지역')+' +'+t.value).map(v=>'<span>'+v+'</span>').join('');
   return btn('move:'+i,'<b>'+method+'</b><span class="cities">'+spots+'</span><small><span>우체국 '+a.ids.length+'개　남은 우체국 '+(left(me())-a.ids.length)+'</span><span>'+carriage+'</span>'+awards+'</small><strong>+'+v.gain+'점</strong>',
    'move place plan','data-plan="'+i+'" aria-pressed="'+(selected===i)+'" title="'+details.join(' · ')+'"')
 }
 return btn('move:'+i,'<span class="method"><b>'+(a.mode==='each'?'지역마다 1곳':placeNames[a.mode]+' 전체')+'</b> · '+spots+'</span>'+
  '<small title="'+details.join(' · ')+'">'+details.map(v=>'<span class="item">'+v+'</span>').join(' · ')+'</small><strong>+'+v.gain+'점</strong>',
  'move place','data-plan="'+i+'" aria-pressed="'+(selected===i)+'" title="'+(keys||'추가 타일 없음')+'"')
}
function placementList(){
 const each=plans.filter(x=>x.a.mode==='each');
 const visible=!guide.active?plans:plans.filter(x=>expanded||x.a.mode!=='each'||x===each[0]||x.i===selected);
 return '<div class="compare'+(!guide.active&&visible.length>=4?' columns':'')+'">'+visible.map(placement).join('')+'</div><div class="confirm">'+
   (guide.active&&each.length>1?btn('expand',expanded?'조합 접기 ▴':'조합 바꾸기 ▾'):'')+
   btn('confirm','이대로 마감','primary',selected<0?'disabled':'')+'</div>'
}
function previewPlan(i,select=false){
 const x=plans.find(r=>r.i===i);
 if(select){
   selected=i;
   if(x&&!guide.active)feed(T.breakdown(me(),x).formula);
   root.querySelectorAll('[data-plan]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.plan===i)));
   root.querySelector('[data-do=confirm]').disabled=i<0
 }
 root.querySelectorAll('.town').forEach((b,id)=>{
  const use=x?.a.ids.includes(id);
  b.classList.toggle('preview',!!use);
  const star=!!use&&completes(x.v,id);
    b.classList.toggle('star',star);
    if(!b.dataset.base)b.dataset.base=b.getAttribute('aria-label');
    b.setAttribute('aria-label',b.dataset.base+(star?' · 묶음 완성':''));
    if(star)b.title='묶음 완성';else b.removeAttribute('title')
 })
}
function seats(){
 return s.players.map(p=>btn('seat:'+p.id,'<span>'+M.pin(p.id)+playerName(p)+(p.id===s.first?'<em>선</em>':'')+'</span>'+
  '<strong>점수 '+score(p).total+changed(p.id,'score')+'</strong><small title="남은 우체국">⌂'+left(p)+changed(p.id,'left')+' 마차 '+(p.carriage||'–')+changed(p.id,'carriage')+'</small>'+
  '<small>경로'+p.route.length+' 손패'+p.hand.length+'</small>',
  'seat'+(p.id===s.current?' active':''),'aria-label="'+playerName(p)+' · '+(p.id===s.first?'선 플레이어 · ':'')+'점수 '+score(p).total+' · 마차 '+p.carriage+' · 우체국 남은 수 '+left(p)+' · 경로 '+p.route.length+'장 · 손패 '+p.hand.length+'장"')).join('')
}
function dock(){
 const special=choices.some(a=>a.type==='restart')?btn('restart','경로 포기','danger'):'';
 const extra=choices.map((a,i)=>['master','admin','close','maker','end'].includes(a.type)?move(i,'compact'):'').join('');
 const place=human()&&s.phase==='place';
 const heading='<div class="prompt"><strong>'+prompt()+'</strong>'+
 (human()?btn('all','전체보기 '+choices.length):s.result?btn('results','최종 점수'):btn('pause',paused?'계속':'일시정지'))+'</div>';
 const options=place?placementList():special||extra?'<div class="extras">'+special+extra+'</div>':'';
 const log='<div class="trail">'+btn('log',esc(error||message||(place?'우체국 배치안을 눌러 지도와 점수를 비교하세요.':'')||localizeRecord(s.log[0]||'')||'진행 기록 · 선 플레이어 '+playerName(s.players[s.first])),error?'warning':'')+'</div>';
 const notice=report?btn('log',report,'report'):'';
 const lesson=guide.active;
 return '<div class="decision">'+(lesson&&!wide.matches?guide.panel(options):heading+options+log+notice)+'</div>'
}
function match(id,route=me().route){
 if(!route.length)return '';
 const e=sides(route,id);
 return e.length===2?'↔':e.length?(e[0]==='left'?'←':'→'):'×'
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
function render(){
 clearTimeout(timer);
 const tools='<div hidden><button data-panel="tutorial" data-do="tutorial">튜토리얼</button><button data-panel="rules" data-do="rules">게임 방법</button>'+
 (s&&!guide.active?'<button data-panel="settings" data-do="settings">설정</button><button data-panel="helpers" data-do="help">조력자</button><button data-panel="bonus" data-do="bonus">보너스</button><button data-panel="history" data-do="log">진행 기록</button>':'')+'</div>';
 const lesson=guide.active;
 root.className=!s?'':(lesson?'learning ':'')+(human()&&s.phase==='place'?'placing ':'')+'count'+s.players.length;
 if(!s){root.innerHTML='<div class="welcome">'+welcome(!!error)+(error?'<p>'+esc(error)+'</p>':'')+'</div>'+tools;return}
 choices=human()?E.legal(s):[];
 const p=me(),late=s.trigger!==null&&!s.result;
 if(s.phase!=='place'){expanded=false;selected=-1}
 plans=p.route.length>=3&&!s.result&&(s.phase!=='place'||human())?compare(p):[];
 const phase={draw:'가져오기',play:'내기',close:'마감 결정',place:'우체국 배치',trim:'손패 정리'};
 const actor=who(s).isAI?playerName(who(s))+' 차례':'내 차례';
 const turn=s.result?'최종 점수':lesson&&s.helper?helpers[s.helper]:actor;
 const header='<div class="round"><strong>'+(s.result?'게임 종료':late?'마지막 라운드':lesson?'연습 판':s.round+'라운드')+'</strong><small>'+turn+(!s.result&&!lesson?'<span class="phase">　'+phase[s.phase]+'</span>':'')+'</small></div>';
 const controls=lesson?'':btn('undo','↶','icon','aria-label="직전 선택 취소" '+(!history.length||s.result?'disabled':''))+
 btn('pause',paused?'▷':'Ⅱ','icon','aria-label="컴퓨터 일시정지 또는 재개" '+(s.result?'disabled':''))+
 btn('hint','✦ 추천','hint','aria-label="추천 행동" '+(human()?'':'disabled'));
 const seatRow='<div class="seats">'+seats()+'</div>',combined=!wide.matches&&s.players.length===2;
 root.innerHTML='<div class="top">'+header+(combined?seatRow:'')+controls+'</div>'+(combined?'':seatRow)+
  '<div class="status" aria-label="지역과 보너스">'+status()+'</div>'+
  '<div class="map" aria-label="우편 노선도">'+M.map(s,wide.matches)+'</div>'+
  '<div class="public"><h3>공개 도시 카드</h3><div class="rack">'+market()+'</div></div>'+
  '<div class="personal"><div class="strip"><span>경로 '+p.route.length+'</span><div class="rail route">'+route(p)+'</div>'+regionSummary()+'</div>'+
  '<div class="strip"><span>손패 '+p.hand.length+(human()&&s.phase==='trim'?' / 한도 3':'')+'</span><div class="rail hand">'+hand()+'</div></div></div>'+
  '<aside class="left"><h3>이번 차례의 조력자</h3>'+staff()+'<p>한 차례에 한 명만 쓸 수 있습니다. 손패 없이 시작하면 우편국장이 자동으로 돕습니다.</p>'+btn('rules','게임 방법')+'</aside>'+
  (lesson&&wide.matches?'<div class="guide-side">'+guide.panel('')+'</div>':'<aside class="right"><h3>지역과 보너스</h3>'+bonuses(p)+btn('bonus','필요 도시와 남은 타일')+'<h3>내 우체국</h3>'+
  pair('놓은 수',p.offices.length+' / 20')+pair('현재 점수',score(p).total+'점')+btn('seat:0','점수 상세')+'</aside>')+dock()+tools;
 changes.forEach(d=>d.added.forEach(i=>root.querySelector('[data-do="city:'+i+'"]').classList.add('new-office')));
 if(selected>=0&&human()&&s.phase==='place')previewPlan(selected);
 if(lesson)filter=guide.detail();
 if(filter){const k=filter;filter='';highlight(k)}
 if(lesson)guide.paint();
 else {if(!filter)fitMap();schedule()}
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
   pair('내 경로',p.route.includes(id)?(p.route.indexOf(id)+1)+'번째 도시':!p.route.length?'새 경로 가능':f!=='×'?f+' 연결 가능':'연결 불가')+
   (!guide.active&&available.length?box('가능한 행동',all(a=>available.includes(a))):'')+
   box('도로로 이어진 도시','<div class="options">'+E.roads[id].map(i=>btn('city:'+i,names[i],'station',color(i))).join('')+'</div>'))
}
function handClick(id){
 const pick=a=>a.id===id&&['play','carrier','discard'].includes(a.type);
 const options=choices.filter(pick);
 if(options.length===1)return take(choices.indexOf(options[0]));
 if(options.length)return show(names[id]+' 연결',all(pick));
 if(me().route.length&&match(id)==='×'){
   const blocked=s.phase==='play'&&!choices.some(a=>a.type==='play');
   if(!blocked||reuse!=='hand:'+id){
     reuse='hand:'+id;
     return feed(cannot(id)+(blocked?' 다시 누르면 이 도시에서 새로 시작할지 묻습니다.':''))
   }
 }
 if(choices.some(a=>a.id===id&&a.type==='restart'))return show('새 경로 시작','<p>기존 경로 '+me().route.length+'장을 점수 없이 버립니다.</p>'+all(a=>a.id===id&&a.type==='restart'));
 city(id)
}
function select(i){
 const a=choices[i];if(!a)return;
 if(a.type==='place'){
   if(dlg.open){close();selected=i;render();feed(T.breakdown(me(),plans.find(x=>x.i===i)).formula);root.querySelector('[data-plan="'+i+'"]')?.scrollIntoView({block:'nearest'})}
   else previewPlan(i,true);
   return
 }
 if(a.type==='restart')return show('기존 경로 포기',box('점수 없이 버릴 경로',path(me().route))+btn('take:'+i,names[a.id]+'에서 다시 시작','danger'));
 if(a.type==='admin')return show('행정관','<p>공개 카드를 모두 버리고 새로 채웁니다. 이번 차례에 다른 조력자를 사용할 수 없습니다.</p>'+btn('take:'+i,'공개 카드 교체','primary'));
 take(i)
}
function ruleBook(){
 return '<div class="study handbook">'+T.manual.map(([title,paragraphs],i)=>'<details '+(i===0?'open':'')+'><summary>'+title+'</summary>'+
   paragraphs.map(p=>'<p>'+T.text(p)+'</p>').join('')+(i===6?carriageTable():'')+'</details>').join('')+'</div>'+
 '<p>플레이테판을 기준으로 구성했습니다. 도로와 보너스 값은 구판 판독 자료를 사용했으며 신판 실물과 차이가 있을 수 있습니다.</p>'
}
function help(){
 return '<p>차례마다 한 명까지 고릅니다. 차례를 빈손으로 시작하면 우편국장이 자동으로 도와 두 장을 가져옵니다.</p>'+Object.entries(helpers).map(([k,v])=>pair(v,helperInfo[k])).join('')
}
function run(key){
 const [k,val]=key.split(':'),i=Number(val);
 switch(k){
 case 'start':{
   const count=+document.getElementById('count').value,lead=document.getElementById('lead').value;
   const first=lead==='self'?0:lead==='random'?Math.floor(Math.random()*count):1+Math.floor(Math.random()*(count-1));
   start(count,first,document.getElementById('difficulty').value);break
 }
 case 'tutorial':guide.enter();break;
 case 'group':highlight(bonusKeys[i]);break;
 case 'carriage':highlight('carriage');break;
 case 'cards':show('내 손패',me().hand.map(j=>btn('hand:'+j,names[j]+' · '+badge(j,true),'station',color(j))).join(''));break;
 case 'public':{
   const idx=choices.findIndex(a=>a.type==='draw'&&a.slot===i),id=s.market[i];
   if(me().route.length&&match(id)==='×'&&!(idx>=0&&reuse===key)){
     reuse=key;return feed(cannot(id)+(idx>=0?' 다시 누르면 가져옵니다.':''))
   }
   if(idx>=0)take(idx);else city(id);break
 }
 case 'expand':expanded=!expanded;render();break;
 case 'confirm':if(selected>=0)take(selected);break;
 case 'close':close();break;
 case 'move':select(i);break;
 case 'take':take(i);break;
 case 'hint':{
   const best=A.rank(s,'hard')[0];show('추천 행동','<p>'+best.reason+'</p>'+move(best.i,'primary'));break
 }
 case 'settings':if(s)show('게임 설정',pair('자동 저장',error?esc(error):'이 기기에 저장됨')+
    '<label>컴퓨터 진행 속도<select id="delay">'+[300,800,1800].map((n,j)=>'<option value="'+n+'" '+(speed===n?'selected':'')+'>'+['빠르게','보통','천천히'][j]+'</option>').join('')+'</select></label>'+welcome(true));break;
 case 'pause':paused=!paused;render();break;
 case 'undo':clearTimeout(reportTimer);report='';resetView();if(history.length&&!s.result){s=history.pop();paused=false;save();render()}break;
 case 'rules':show('게임 방법',ruleBook());break;
 case 'help':show('조력자',help()+(s&&!guide.active?staff():'')+btn('rules','게임 방법'));break;
 case 'all':show(prompt(),all());break;
 case 'extra':show('우편 배달부',all(a=>a.type==='carrier'));break;
 case 'restart':show('기존 경로 포기','<p>기존 경로를 버리고 시작할 도시를 선택하세요.</p>'+all(a=>a.type==='restart'));break;
 case 'log':show('진행 기록',s?.log.map(v=>'<p>'+esc(localizeRecord(v))+'</p>').join('')||'아직 진행 기록이 없습니다.');break;
 case 'results':show('최종 점수',results());break;
 case 'city':city(i);break;
 case 'hand':handClick(i);break;
 case 'seat':seat(i);break;
 case 'bonus':show('내 진행 · 보너스',pair('내 우체국',me().offices.length+' / 20')+pair('다음 마차',nextInfo())+bonuses(me(),true));break;
 case 'supply':if(choices.some(a=>a.type==='blind'))return take(choices.findIndex(a=>a.type==='blind'));show('도시 카드',pair('더미',s.deck.length+'장')+pair('버린 카드',s.discard.length+'장'));break
 }
}
document.addEventListener('click',ev=>{
 const b=ev.target.closest('button[data-do]');
 if(guide.active&&guide.handle(ev,b,choices,previewPlan,()=>selected))return;
 if(b&&!b.disabled)run(b.dataset.do)
});
root.addEventListener('focusin',ev=>{const b=ev.target.closest('[data-plan]');if(b&&!guide.active)previewPlan(+b.dataset.plan)});
root.addEventListener('focusout',ev=>{if(ev.target.closest('[data-plan]')&&!guide.active)previewPlan(selected)});
root.addEventListener('pointerover',ev=>{const b=ev.target.closest('[data-plan]');if(b&&!guide.active&&ev.pointerType==='mouse')previewPlan(+b.dataset.plan)});
root.addEventListener('pointerout',ev=>{if(ev.target.closest('[data-plan]')&&!guide.active&&ev.pointerType==='mouse')previewPlan(selected)});
document.addEventListener('change',ev=>{if(ev.target.id==='delay'){speed=Number(ev.target.value);save()}});
dlg.addEventListener('close',schedule);
window.addEventListener('resize',fitMap);
wide.addEventListener('change',render);
matchMedia('(min-width:1190px)').addEventListener('change',render);
window.BirthOfThePostApp={state:()=>s,render};
load();if(!guide.resume())render()
})();
