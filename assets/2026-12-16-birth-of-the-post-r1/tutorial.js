(function(root){
'use strict';
const node=typeof module==='object'&&module.exports;
const E=node?require('./engine.js'):root.BirthOfThePost;
const id=n=>E.names.indexOf(n),city=i=>E.cityNames[i];
function particle(word,form){
  const last=word.charCodeAt(word.length-1)-0xac00;
  const end=last>=0&&last<11172?last%28:0;
  const pair=['을를','이가','은는','과와'].find(x=>x.includes(form));
  return pair?pair[end?0:1]:end&&end!==8?'으로':'로'
}
function text(template){
 return template.replace(/\{(city|region|group|bonus|helper):([^|}]+)(?:\|([^}]+))?\}/g,(_,kind,key,josa)=>{
   const v=kind==='city'?city(id(key)):kind==='region'?E.placeNames[key]:kind==='helper'?E.helpers[key]:E.bonusNames[key];
   if(!v)throw Error('표시 이름 누락 '+key);
   return v+(josa?particle(v,josa):'')
 })
}
const first=['Stuttgart','Ulm','Lodz','Basel','Linz','Passau'];
const road=['Würzburg','Stuttgart','Ulm','Augsburg','München'];
const dry=['Lodz','Basel','Zürich','Linz','Budweis','Freiburg'];
const scenes=[
 {},
 {market:first,deck:['Mannheim','Salzburg','Freiburg','Zürich']},
 {route:['Stuttgart'],hand:['Ulm','Würzburg','Basel'],market:['Augsburg','München','Linz','Zürich','Passau','Lodz'],rival:['Salzburg']},
 {route:['Stuttgart','Ulm'],hand:['Augsburg','Würzburg','Basel'],market:['München',...dry.slice(0,5)]},
 {route:road.slice(0,4),hand:['München','Basel'],market:dry,deck:['Ingolstadt','Mannheim','Stuttgart','Salzburg','Pilsen','Kempten']},
 {route:road,hand:['Ingolstadt','Basel','Zürich','Lodz'],phase:'close'},
 {route:['Basel','Zürich','Kempten'],carriage:4,phase:'close'},
 {route:['Kempten','Innsbruck','Salzburg'],offices:['Basel','Zürich'],phase:'close'},
 {route:['Basel','Zürich'],hand:['Pilsen','Lodz','Linz'],market:['Ulm','Nürnberg','Budweis','Augsburg','Passau','Mannheim']},
 {route:['Mannheim','Carlsruhe','Freiburg','Sigmaringen','Ulm','Augsburg'],hand:['München'],carriage:6,
  offices:['Basel','Zürich','Kempten','Salzburg','Linz','Lodz','Stuttgart','Würzburg','Nürnberg','Ingolstadt','Regensburg','Passau','Pilsen','Innsbruck'],
  rival:['Linz'],rivalRoute:['Mannheim','Würzburg','Stuttgart','Ulm','Augsburg'],
  market:['Zürich','München','Lodz','Salzburg','Kempten','Pilsen'],deck:['München']},
 {}
];
function setup(n){
 const spec=scenes[n-1],s=E.newGame({first:0,count:2,seed:920+n});
 const [p,q]=s.players;
 // Return the initial market, then deal from this one stock, never cloning a card.
 s.deck.unshift(...s.market);
 function deal(names=[]){
   return names.map(name=>{
     const i=s.deck.indexOf(id(name));
     if(i<0)throw Error('카드 부족 '+name);
     return s.deck.splice(i,1)[0]
   })
 }
 p.route=deal(spec.route);p.hand=deal(spec.hand);p.offices=(spec.offices||[]).map(id);p.carriage=spec.carriage||0;
 q.hand=deal(spec.rival);q.route=deal(spec.rivalRoute);
 if(n===10){
   q.carriage=5;q.offices=['Zürich','Basel','Ulm','Freiburg','Linz','Passau','Augsburg','Lodz','Nürnberg','Pilsen'].map(id);
   // Credit already completed sets, just as in a regular game.
   for(const k of Object.keys(E.groups))if(E.groups[k].every(i=>p.offices.includes(i)))p.tiles.push({key:k,value:s.stacks[k].shift()})
 }
 const next=deal(spec.deck);
 s.market=spec.market?deal(spec.market):Array.from({length:6},()=>s.deck.pop());
 s.deck.push(...next.reverse());
 s.phase=spec.phase||'draw';s.drawn=s.phase==='close'?1:0;
 s.helper=s.phase==='draw'&&!p.hand.length?'master':null;
 if(root.GameHistory)delete s[root.GameHistory.META];
 s.tutorial={lesson:n,step:1};
 return s
}

const step=(target,title,why,rule='',expect=[],meaning='',wrong={})=>({target,before:{title,why,rule},expect,after:{meaning},wrong});
const read=(...args)=>step(...args);
const doIt=(type,name,title,why,meaning,rule='',side,wrong={})=>step(
 type==='draw'?'market':type==='inspect'?'city':['play','carrier','discard','restart'].includes(type)?'hand':type,
 title,why,rule,[{type,city:name,side}],meaning,wrong);
const place=(modes,title,why,meaning)=>step('place',title,why,'배치를 고른 뒤 이대로 마감을 누르세요.',modes.map(mode=>({type:'place',mode})),meaning);
const opponent=(why,script,meaning)=>({...step('rival','상대 차례입니다',why,'상대가 직접 행동합니다.',script,meaning),auto:true});
const draw=city=>({type:'draw',city});
const lessons=[
 ['게임의 목표',[
  read('center','우편망을 넓혀 보세요','도로로 이어진 도시 카드를 차례로 놓아 경로를 만듭니다. 경로를 마감하면 우체국을 세울 수 있어요.'),
  read('score','세 가지로 점수를 계산해요','최고 마차 점수와 보너스 점수를 더하고 남은 우체국 수를 뺍니다.','우체국 20개를 모두 세우면 감점이 없어요.'),
  doIt('inspect','Stuttgart','{city:Stuttgart|을} 눌러 보세요','어디로 길이 나 있는지 알아야 다음 카드를 고를 수 있어요.','{city:Stuttgart|은} 일곱 도시와 연결된 교통 요지입니다. 경로 끝에 두면 다음 선택의 폭이 넓어요.'),
  doIt('inspect','Lodz','이번에는 {city:Lodz|을} 눌러 보세요','앞에서 본 도시와 길의 수를 비교해 보세요.','{city:Lodz|은} {city:Pilsen|과}만 이어집니다. 막다른 도시는 경로 양 끝에만 올 수 있어요.'),
  read('regions','도시 테두리와 같은 색을 찾아보세요','색은 지역을 뜻합니다. 한 묶음의 모든 도시에 우체국을 세우면 보너스를 받아요.','{region:Polen|은} 별도 묶음이 없습니다.')
 ],['도로로 이웃한 도시를 연결해 우체국을 세웁니다.','마차와 보너스 점수를 더하고 남은 우체국 수를 뺍니다.']],
 ['첫 차례와 {helper:master}',[
  read('master','{helper:master|이} 자동으로 도와줘요','처음이거나 손패가 비어 있으면 이번 차례에 카드를 두 장 가져옵니다.','조력자는 차례마다 한 명만 쓸 수 있어요.'),
  doIt('draw','Stuttgart','{city:Stuttgart|을} 가져오세요','도로가 많아 첫 경로를 시작하기 좋아요.','공개 카드를 가져가면 그 자리는 더미에서 바로 채워집니다.'),
  doIt('draw','Ulm','{city:Ulm}도 가져오세요','{city:Stuttgart|과} 연결되어 다음 차례에 이어 갈 수 있어요.','{helper:master} 덕분에 이어지는 두 도시를 확보했습니다.','공개 카드 대신 더미 맨 위에서 뽑아도 됩니다.'),
  doIt('play','Stuttgart','{city:Stuttgart|을} 내세요','매 차례 손패에서 한 장은 꼭 내야 합니다. 이 카드가 첫 도시예요.','아직 세 장 미만이고 조력자도 썼으므로 내 차례가 끝납니다.','','start'),
  opponent('상대가 같은 공개 카드에서 {city:Linz|과} {city:Passau|을} 가져가 경로를 시작하려 합니다.',[draw('Linz'),draw('Passau'),{type:'play',city:'Linz',side:'start'}],'원하던 공개 카드를 상대가 먼저 가져갈 수 있어요. 꼭 필요한 카드를 우선하세요.')
 ],['가져오기 → 내기 → 경로 마감 또는 유지 순서입니다.','첫 차례에는 {helper:master} 덕분에 두 장을 가져옵니다.']],
 ['경로의 양 끝',[
  doIt('draw','Augsburg','{city:Augsburg|을} 가져오세요','{city:Ulm} 다음에 붙일 수 있는 도시를 미리 확보합니다.','한 수 앞의 카드까지 준비하면 경로가 막힐 위험이 줄어들어요.'),
  doIt('play','Ulm','{city:Ulm|을} 오른쪽에 이으세요','{city:Stuttgart|과} 도로로 이어집니다. 화살표가 붙일 방향을 알려 줍니다.','양 끝이 {city:Stuttgart|과} {city:Ulm|이} 되어 연결 후보가 늘었습니다.','양 끝에만 붙일 수 있어요. ×는 연결 불가입니다.','right',{Basel:'{city:Basel|은} {city:Stuttgart|과} 도로가 없어 이을 수 없어요.'}),
  doIt('end',null,'경로를 유지하고 차례를 끝내세요','경로가 두 장이라 아직 우체국을 세울 수 없어요.','마감하려면 세 장 이상이 필요합니다. 다음 과에서는 한 장 더 내는 법을 배워요.'),
  opponent('상대가 {city:München|을} 먼저 가져가려 합니다.',[draw('München')],'상대도 내 경로와 같은 방향의 도시를 노릴 수 있어요.')
 ],['카드는 양 끝에만 붙입니다. 같은 도시는 한 경로에 한 번만 씁니다.','연결 방향과 상대의 경로를 함께 살펴보세요.']],
 ['{helper:carrier}',[
  doIt('draw','München','{city:München|을} 가져오세요','{city:Augsburg} 다음에 이을 수 있어요.','새로 가져온 도시가 당장 연결되지 않아도 다음 연장에 쓸 수 있습니다.'),
  doIt('play','Augsburg','{city:Augsburg|을} 오른쪽에 이으세요','오른쪽 끝 {city:Ulm|과} 길이 이어집니다.','이제 세 장이 되어 마감할 수 있습니다. 이번에는 더 늘려 봅시다.','','right'),
  doIt('carrier','Würzburg','{helper:carrier|로} 왼쪽에 이으세요','{city:Würzburg|은} 왼쪽 끝 {city:Stuttgart|과} 이웃합니다. 한 장 더 내세요.','한 차례에 두 장을 냈어요. 양 끝은 쓸 수 있지만 중간에는 끼울 수 없습니다.','손패의 배달부 표시를 누르세요.','left'),
  doIt('end',null,'이번에는 경로를 유지하세요','더 늘리면 긴 경로 타일을 노릴 수 있지만 길이 막히면 모두 잃을 수 있어요.','지금 받을 점수와 다음 차례에 이어 갈 카드 수를 비교하세요.')
 ],['{helper:carrier|은} 두 번째 도시를 연결합니다.','경로를 유지하면 다음 차례에 더 길게 만들 수 있어요.']],
 ['{helper:admin}',[
  read('market','이어지는 공개 카드가 없어요','여섯 카드가 모두 ×입니다. 지금은 경로 양 끝에 붙일 수 없어요.'),
  doIt('admin',null,'{helper:admin|으로} 공개 카드를 바꾸세요','공개 카드 여섯 장을 모두 버리고 새로 채워 필요한 도시를 찾습니다.','교체한 다음에도 한 장은 가져와야 합니다.','가져오기 전에만 사용할 수 있어요.'),
  doIt('draw','Ingolstadt','새로 나온 {city:Ingolstadt|을} 가져오세요','{city:Augsburg|과} 이어지는 카드가 생겼습니다.','손패의 다른 도시를 먼저 낸 뒤 쓸 수도 있어요.'),
  doIt('play','München','{city:München|을} 오른쪽에 이으세요','{city:Augsburg|과} 연결해 다섯 장을 만듭니다.','이제 마감하면 남아 있는 {bonus:route5} 타일을 받을 수 있어요.','','right'),
  doIt('end',null,'경로를 유지하세요','다음 과에서 이 다섯 장으로 우체국을 놓아 봅니다.','경로를 마감하지 않으면 다음 차례에도 그대로 남습니다.')
 ],['{helper:admin|은} 공개 카드 여섯 장을 통째로 바꿉니다.','이미 카드를 가져간 뒤에는 쓸 수 없습니다.']],
 ['우체국과 마차',[
  doIt('close',null,'다섯 장의 경로를 마감하세요','우체국을 세우고 마차와 보너스를 받을 기회예요.','점수가 높은 순서입니다. 첫 줄과 지역별 배치에서 놓는 수와 점수를 비교해 보세요.'),
  place(['Baiern','each'],'{region:Baiern} 전체 세 곳을 골라 보세요','한 지역 전부 또는 지역마다 한 곳씩 놓습니다. 우체국마다 감점이 1점 줄어요.','놓는 방식에 따라 우체국 수와 지역 보너스 진척이 달라집니다. 마감한 카드는 버립니다.'),
  read('carriage','마차는 한 번에 한 단계만 올라갑니다','다섯 장을 마감해도 처음은 3번 마차예요. 가장 좋은 마차만 셉니다.','3·4·5·6·7번 마차는 각각 2·3·5·7·10점입니다.'),
  doIt('discard','Lodz','{city:Lodz|을} 버리세요','마감 후 세 장까지만 남깁니다. {city:Lodz|은} {city:Pilsen|과}만 연결돼 쓰기 어려워요.','여러 곳으로 이어 갈 수 있는 카드를 다음 경로의 출발점으로 남겨 두세요.')
 ],['지역별 한 곳과 한 지역 전체를 비교하세요.','마차는 순서대로 받습니다. 마감 후 손패는 세 장까지예요.']],
 ['{helper:maker}',[
  read('carriage','다음 목표는 5번 마차예요','다섯 장이 필요한데 경로가 세 장뿐이에요. 평소에는 지금 마감해도 마차가 바뀌지 않습니다.'),
  doIt('maker',null,'{helper:maker|을} 고르세요','두 장까지 부족해도 다음 마차를 받을 수 있게 해 줍니다.','배치 목록에서 5번 마차로 바뀐 것을 확인하세요.','마감할 때만 쓰고 최소 세 장은 필요해요.'),
  place([null],'원하는 방식으로 배치하세요','어떤 방식을 고르든 이번에는 5번 마차를 받습니다.','짧은 경로로도 마차 점수를 올릴 수 있습니다. 이전 마차 점수와 합치지 않아요.')
 ],['{helper:maker|은} 다음 마차 조건을 최대 두 장 낮춥니다.','세 장 이상이어야 마감할 수 있어요.']],
 ['지역 보너스',[
  read('group','{group:Schweiz/Tyrol} 묶음에 주목하세요','{city:Basel|과} {city:Zürich}에는 이미 우체국이 있어요. {city:Innsbruck} 한 곳이 남았습니다.'),
  doIt('close',null,'경로를 마감하세요','{city:Innsbruck}에 우체국을 세우면 지역 타일을 받을 수 있어요.','별표가 있는 도시가 묶음을 완성합니다. 그 도시가 빠진 배치와 비교해 보세요.'),
  place(['each'],'지역마다 한 곳씩 놓으세요','{city:Innsbruck|을} 포함해 세 곳에 우체국을 세울 수 있습니다.','같은 지역 타일은 한 번만 받아요. 먼저 완성한 사람이 더 높은 점수를 받습니다.'),
  read('status','다른 타일도 노려 보세요','{bonus:allProvinces|은} {region:Polen} 포함 아홉 지역에 한 곳씩 필요해요. 긴 경로는 5·6·7장부터 받습니다.','더미가 비면 남아 있는 가장 높은 하위 타일을 받아요.')
 ],['지역 묶음은 그 안의 모든 도시에 우체국을 세워야 합니다.','{bonus:allProvinces|은} 아홉 지역에 한 곳씩이면 됩니다.']],
 ['막힌 경로',[
  doIt('draw',null,'공개 카드 중 한 장을 가져오세요','이번에는 어느 카드도 양 끝에 이어지지 않습니다.','낼 수 있는 카드가 없어도 한 장은 반드시 내야 합니다.'),
  doIt('restart','Pilsen','{city:Pilsen|으로} 다시 시작하세요','지금 경로를 버리고 새 경로를 시작합니다. {city:Lodz|을} 다음에 붙일 수 있어요.','버린 경로에는 점수가 없습니다. 길을 오래 늘리면 막혔을 때 손해도 커집니다.')
 ],['연결할 수 없으면 기존 경로를 포기합니다.','새 경로의 첫 도시를 고를 때 다음 카드도 생각하세요.']],
 ['마지막 라운드',[
  doIt('draw',null,'공개 카드 한 장을 고르세요','이미 여섯 도시가 이어져 있고 손패에 마지막 한 장이 준비돼 있어요.','이제 일곱 번째 도시를 연결해 가장 높은 마차를 노려 봅시다.'),
  doIt('play','München','{city:München|을} 오른쪽에 이으세요','일곱 장을 만들면 6번에서 마지막 7번 마차로 올라갈 수 있어요.','마감 전에 긴 경로 타일과 종료 타일을 확인하세요.','','right'),
  doIt('close',null,'일곱 장의 경로를 마감하세요','7번 마차를 받으면 마지막 라운드가 됩니다.','어떤 배치가 남은 우체국을 가장 많이 줄이는지 비교하세요.'),
  place([null],'배치 방법을 고르세요','우체국이 적게 남을수록 감점이 줄어들어요.','종료를 일으킨 사람이 {bonus:gameEnd} 타일 1점을 받습니다. 아직 상대 차례가 남았어요.'),
  read('center','끝나는 조건은 두 가지입니다','7번 마차를 받거나 마지막 우체국을 세우면 그 라운드까지 진행합니다.','모두 같은 횟수로 플레이하도록 상대도 한 번 더 둡니다.'),
  opponent('상대가 마지막 경로를 연장하고 마감하려 합니다.',[draw('München'),{type:'play',city:'München',side:'right'},{type:'close'},{type:'place',mode:'each'}],'같은 수의 차례를 마쳤습니다. 이제 서로의 마차, 타일과 남은 우체국을 비교해 보세요.'),
  read('scores','마지막 점수를 비교하세요','동점이면 종료 타일을 가진 사람부터 시계 방향으로 먼저 만나는 동점자가 이겨요.','최고 마차와 타일을 더하고 남은 우체국을 뺍니다.')
 ],['7번 마차 또는 우체국 소진으로 마지막 라운드가 됩니다.','종료를 일으킨 사람부터 시계 방향으로 동점을 풉니다.']],
 ['첫 대전의 전략',[
  read('center','먼저 마차를 올리세요','초반에 짧은 경로라도 마감하세요. 한 번에 한 단계씩만 오르므로 첫 마차가 늦으면 격차를 줄이기 어렵습니다.'),
  read('center','선택지가 많은 끝을 남기세요','{city:Stuttgart}·{city:München}·{city:Ingolstadt}처럼 길이 많은 곳에서 끝내면 이어 갈 카드를 찾기 쉬워요.'),
  read('center','길이 적은 도시는 끝에서 쓰세요','{city:Lodz}처럼 길이 하나인 곳은 끝에만 놓입니다. {city:Basel}·{city:Budweis}도 이어 갈 곳이 적어요.'),
  read('center','상대가 모으는 지역을 살피세요','상대 경로의 점선을 보고 필요한 공개 카드를 먼저 가져가거나 {helper:admin|으로} 교체하세요.'),
  read('center','마지막에는 우체국을 많이 놓으세요','남은 우체국은 하나마다 1점 감점입니다. 종료가 가까우면 세울 수 있는 수와 받을 타일을 함께 비교하세요.')
 ],['초반에는 마차, 후반에는 남은 우체국을 챙기세요.','이제 쉬운 상대와 두 명이서 한 판 해 보세요.']]
].map(([title,steps,summary],i)=>({title,summary,steps:steps.map((v,j)=>({...v,id:(i+1)+'-'+(j+1)}))}));

function matches(a,x){
 return !!a&&a.type===x.type&&(!x.city||(a.type==='inspect'?a.city===x.city:a.id===id(x.city)))&&(!x.side||a.side===x.side)&&(!x.mode||a.mode===x.mode)
}
function current(s){const {lesson,step}=s.tutorial;return lessons[lesson-1].steps[step-1]}
function allowed(s,a){const task=current(s);return !task.auto&&task.expect.some(x=>matches(a,x))}
function wrong(s,a){
 const task=current(s),p=s.players[0],n=E.names[a?.id];
 if(n&&task.wrong[n])return text(task.wrong[n]);
 if(n&&a?.type==='hand'&&p.route.length&&!E.sides(p.route,a.id).length)
  return p.route.includes(a.id)?'한 경로에 같은 도시를 두 번 놓을 수 없어요.':city(a.id)+'에서 경로 끝으로 이어진 도로가 없어요.';
 if(s.phase==='place')return text(task.id==='8-3'?'{city:Innsbruck|을} 포함하고 세 곳을 모두 놓는 배치를 찾아보세요.':'이번에는 지역별 한 곳 또는 안내한 지역 전체를 골라 보세요.');
 if(task.auto)return '상대가 행동할 때는 내 카드를 쓸 수 없습니다.';
 return ({play:'한 장은 꼭 내야 해요. 이번에는 강조된 도시로 경로를 만드세요.',close:'마감은 세 장부터, 추가 연결은 조력자가 남아 있어야 가능해요.',trim:'마감한 뒤에는 손패를 세 장으로 줄여야 해요.',draw:'카드를 내기 전에 먼저 가져와야 해요. 조력자는 차례마다 한 번만 씁니다.'})[s.phase]||'최고 마차와 타일에서 남은 우체국 수를 뺍니다.'
}
function perform(s,a){
 const task=current(s);
 if(!task.auto&&!allowed(s,a))return {state:s,error:wrong(s,a)};
 const actions=[];
 for(const wanted of task.auto?task.expect:[a]){
   if(wanted.type==='inspect')return {state:s,inspect:id(wanted.city),actions};
   const legal=E.legal(s),move=task.auto?legal.find(m=>matches(m,wanted)):legal.find(m=>JSON.stringify(m)===JSON.stringify(a));
   if(!move)return {state:s,error:wrong(s,a)};
   actions.push(move);s=E.act(s,move);
   if(root.GameHistory)delete s[root.GameHistory.META]
 }
 return {state:s,actions}
}
function diff(before,after,actions=[]){
 const actor=before.current,p=before.players[actor],q=after.players[actor];
 const changed=(a,b)=>({from:a,to:b,delta:b-a});
 const names=ids=>ids.map(city).join(' · ')||'없음';
 const hand=changed(p.hand.length,q.hand.length),route=changed(p.route.length,q.route.length);
 const offices=changed(p.offices.length,q.offices.length),left=changed(E.left(p),E.left(q));
 const carriage=changed(p.carriage,q.carriage),tiles=q.tiles.slice(p.tiles.length),score=changed(E.score(p).total,E.score(q).total);
 const added=q.offices.slice(p.offices.length),market=[],lines=[],taken=actions.filter(a=>a.type==='draw');
 const deck=changed(before.deck.length,after.deck.length),discard=changed(before.discard.length,after.discard.length);
 const row=(name,v,unit='')=>{if(v.delta)lines.push(name+' '+v.from+unit+' → '+v.to+unit)};
 const gain=(lst,old)=>{const rest=old.slice();return lst.flatMap((i,j)=>{const k=rest.indexOf(i);if(k<0)return [j];rest.splice(k,1);return []})};
 before.market.forEach((i,j)=>{const k=after.market[j];if(i!==k||taken.some(a=>a.slot===j)||actions.some(a=>a.type==='admin')){
    market.push(j);lines.push('공개 '+(j+1)+'　'+(city(i)||'빈칸')+' → '+(city(k)||'빈칸'))
 }});
 if(!market.length)lines.push('공개 카드 변화 없음');
 if(taken.length)lines.push('가져온 도시　'+names(taken.map(a=>a.id)));
 if(route.delta||p.route.some((v,i)=>v!==q.route[i]))lines.unshift('경로 '+route.from+'장 → '+route.to+'장　'+names(p.route)+' → '+names(q.route));
 if(hand.delta)lines.unshift('손패 '+hand.from+'장 → '+hand.to+'장　'+names(p.hand)+' → '+names(q.hand));
 if(added.length)lines.unshift('우체국 '+offices.from+' → '+offices.to+'　'+names(added));
 row('남은 우체국',left);row('마차',carriage,'번');row('마차 점수',changed(E.score(p).carriage,E.score(q).carriage),'점');
 if(tiles.length)lines.push('타일 '+p.tiles.length+' → '+q.tiles.length+'　'+tiles.map(t=>E.bonusNames[t.key]+' +'+t.value).join(' · '));
 row('예상 점수',score,'점');row('더미',deck,'장');row('버린 카드',discard,'장');
 if(after.phase==='place')lines.unshift('마감 결정 → 배치 선택　'+E.legal(after).length+'가지');
 if(actor!==after.current)lines.push('차례　'+E.playerName(p)+' → '+E.playerName(E.who(after)));
 if(after.result)lines.push('마지막 라운드 → 최종 점수');
 if(tiles.length||carriage.delta){
   const priority=v=>['우체국','마차 ','타일','예상','남은','경로','손패','공개'].findIndex(k=>v.startsWith(k));
   const order=v=>priority(v)<0?10:priority(v);
   lines.sort((a,b)=>order(a)-order(b))
 }
 return {actor,lines,hand,route,offices,left,carriage,tiles,score,added,market,deck,discard,taken,entered:gain(q.hand,p.hand),removed:gain(p.hand,q.hand),linked:gain(q.route,p.route)}
}
const api={lessons,setup,text,particle,current,allowed,wrong,matches,perform,diff};
if(node)module.exports=api;else root.PostTutorial=api
})(globalThis);
