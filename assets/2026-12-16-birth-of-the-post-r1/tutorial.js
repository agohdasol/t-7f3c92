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
 {},{},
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
 const spec=scenes[n-1],s=E.newGame({first:0,count:2,seed:920+Math.max(1,n-1)});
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
 if(n===11){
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
// Glossary entries also drive first-use definitions. Keep city and region names in the shared dictionary.
const glossary={
 '경로':'도로로 이어진 도시 카드 줄입니다. 맨 왼쪽이나 맨 오른쪽에만 카드를 붙입니다.',
 '우체국':'각자 가진 말 20개입니다. 게임이 끝날 때 남은 말 하나마다 1점을 뺍니다.',
 '마감':'세 장 이상 이은 경로를 끝내고 우체국을 세웁니다. 조건에 맞는 보상을 받은 뒤 경로 카드는 버립니다.',
 '포기':'이을 카드가 없을 때 기존 경로를 점수 없이 버리고 새로 시작하는 일입니다.',
 '마차':'마감할 때 받는 점수 카드입니다. 번호만큼 경로가 길어야 하며 3번부터 순서대로 받습니다. 가장 높은 한 장만 셉니다.',
 '마차 단계':'현재 가진 마차 번호입니다. 첫 마차는 3번이며 이후 한 번에 한 번호씩 올라갑니다.',
 '보너스 타일':'조건을 채우면 받는 추가 점수입니다. 지역, 모든 지역, 긴 경로, 종료의 네 종류가 있습니다.',
 '더미':'같은 종류의 타일을 점수가 높은 순서로 쌓아 둔 것입니다. 한 장을 받으면 그 아래 장이 드러납니다.',
 '지역 · 묶음':'도시 테두리의 색은 지역을 뜻합니다. 아홉 지역 중 한두 지역씩 짝지은 다섯 묶음이 있습니다.',
 '지역 타일':'한 묶음의 모든 도시에 내 우체국을 세우면 받습니다. 묶음마다 한 번만 받습니다.',
 '모든 지역 타일':'아홉 지역 각각에 내 우체국이 한 곳 이상 있으면 받습니다.',
 '긴 경로 타일':'다섯 장 이상 마감할 때 받습니다. 다섯 장, 여섯 장, 일곱 장 이상용으로 나뉩니다.',
 '종료 타일':'7번 마차를 받거나 마지막 우체국을 놓아 게임 종료를 처음 일으킨 사람이 받는 1점입니다.',
 '조력자':'한 차례에 한 명의 도움을 받습니다. {helper:master}, {helper:admin}, {helper:carrier}, {helper:maker} 중 한 명입니다.',
 '★':'표시된 도시에 우체국을 놓으면 이번 배치로 묶음이 완성됩니다.',
 '+점수':'마감 전보다 오르는 예상 점수입니다. 줄어든 감점, 마차 점수의 차이, 새 타일 점수를 더합니다.'
};
const terms={
 '1-1':['경로','우체국'],'1-2':['마차','보너스 타일'],'1-3':['마감','포기'],'1-7':['지역 · 묶음','지역 타일'],
 '2-1':['마차 단계'],'2-3':['모든 지역 타일','긴 경로 타일','종료 타일'],'2-5':['더미'],
 '3-1':['조력자'],'5-4':['+점수'],'9-3':['★']
};
const scenesIntro=[
 '도로를 따라 도시를 잇고 언제 경로를 끝낼지 알아봅니다.',
 '카드를 놓기 전에 두 종류의 점수와 받는 조건을 확인합니다.',
 '빈손으로 시작하는 첫 차례입니다. 서로 이어지는 두 도시를 확보해 보세요.',
 '첫 도시를 미리 놓았습니다. 새 카드를 어느 쪽에 붙일 수 있는지 살펴봅니다.',
 '두 도시를 이어 두었습니다. 이번 차례에 두 장을 내고 다음 차례를 준비합니다.',
 '네 도시를 이어 두었지만 공개 카드가 하나도 맞지 않습니다. 새 카드를 찾아 다섯 장까지 이어 보세요.',
 '다섯 도시를 미리 이었습니다. 카드를 가져와 내는 과정은 끝났습니다. 이제 우체국을 놓을 방법을 비교합니다.',
 '세 장을 미리 이어 두었습니다. 카드를 가져와 내고 마감을 결정할 차례입니다. 짧은 경로로도 다음 마차를 받아 봅니다.',
 '두 도시에 이미 우체국이 있습니다. 미리 이은 세 도시 중 어디에 우체국을 놓아야 묶음이 완성되는지 찾아봅니다.',
 '1과에서 배운 포기를 직접 해 봅니다. 준비된 두 도시에 붙일 수 있는 카드가 있는지 확인하세요.',
 '한 장 더 놓고 최종 점수를 살펴봅니다.',
 '빈 지도에서 첫 대전을 준비합니다. 길을 늘릴 때와 마감할 때를 구분해 보세요.'
];
function situation(s){
 const p=s.players[0],names=ids=>ids.map(city).join(' → '),offices=p.offices;
 return {goal:scenesIntro[s.tutorial.lesson-1],route:p.route.length?names(p.route)+' ('+p.route.length+'장)':'없음',
  hand:p.hand.length+'장',offices:offices.length+'곳'+(offices.length&&offices.length<=3?' · '+offices.map(city).join(' · '):''),
  carriage:p.carriage?p.carriage+'번 ('+E.score(p).carriage+'점)':'없음'}
}
// R1 stored choice indices by step. Keep their original deal and move each answer
// with its action, including completed lessons and saves on a result screen.
function migrate(p){
 if(!p||p.version===2)return p;
 if(p.version!=null||!Array.isArray(p.answers)||!Array.isArray(p.completed)||!Number.isInteger(p.lesson)||p.lesson<1||p.lesson>11)return null;
 const renumber=n=>n===1?1:n+1;
 const shifts={1:[1,2,5,6,7],4:[1,2,3,5],5:[1,2,3,4,6],6:[1,6,7,8],7:[1,3,4],8:[1,2,4,5]};
 const move=j=>shifts[p.lesson]?.[j-1]??j,answers=[];
 p.answers.forEach((a,i)=>{answers[move(i+1)-1]=a});
 return {version:2,active:p.active,completed:p.completed.map(renumber),lesson:renumber(p.lesson),step:move(p.step),answers,stage:p.stage}
}
const inspectChip=(target,title,why,meaning)=>step(target,title,why,'',[{type:'chip',key:target}],meaning);
const rules=(normal,special)=>'평소에는 '+normal+'\n'+special;
const lessons=[
 ['게임의 목표',[
  read('center','도시를 이어 우편망을 만듭니다','지도에 그어진 도로를 따라 카드로 경로를 만드세요. 목표는 여러 도시에 내 우체국을 세워 가장 많은 점수를 얻는 것입니다.'),
  read('score','처음 점수가 −20점인 이유','아직 우체국 20개를 모두 갖고 있습니다. 하나를 세울 때마다 감점이 1점 줄어듭니다.','최고 마차 점수 + 보너스 타일 점수 − 남은 우체국 수'),
  read('route','경로는 두 가지로 끝납니다','① 마감　세 장 이상이면 차례 끝에 직접 고릅니다. 우체국을 세우고 조건에 맞는 마차와 보너스 타일을 받습니다.\n② 포기　내야 할 카드가 양 끝 어디에도 붙지 않으면 점수를 받지 못하고 경로를 버립니다.'),
  read('route','그래서 마감할 때가 중요합니다','더 이으면 보상이 커집니다. 하지만 다음 차례에 한 장도 잇지 못하면 그 경로에 우체국을 세울 기회와 마감 보상을 놓칩니다.','10과에서 직접 포기하고 다시 시작합니다.'),
  doIt('inspect','Stuttgart','{city:Stuttgart|을} 눌러 보세요','도로가 얼마나 많은지 살펴보세요.','{city:Stuttgart|은} 일곱 도시와 연결됩니다. 경로 끝에 두면 다음 선택의 폭이 넓습니다.'),
  doIt('inspect','Lodz','이번에는 {city:Lodz|을} 눌러 보세요','앞서 본 도시와 이어진 길의 수를 비교하세요.','{city:Lodz|은} {city:Pilsen|과}만 이어집니다. 길이 하나뿐이라 경로 양 끝에만 놓을 수 있습니다.'),
  read('regions','테두리 색으로 지역을 구별하세요','같은 색은 같은 지역입니다. 위쪽 색점 한두 개가 한 묶음입니다. 아래 숫자는 내 우체국이 있는 도시 수와 필요한 도시 수입니다.','{region:Polen|은} 따로 묶인 곳이 없습니다.')
 ],['경로를 마감해야 우체국을 세울 수 있습니다. 포기한 경로는 점수로 바뀌지 않습니다.','길이 많이 뻗은 도시를 끝에 두면 다음에 이을 수 있는 카드가 늘어납니다.']],
 ['점수가 되는 것들 · 마차와 보너스 타일',[
  inspectChip('carriage','마차 칩을 눌러 보세요','마감할 때 받는 점수 카드입니다. 마차 번호는 필요한 경로 장수입니다.','처음에는 다섯 장을 마감해도 3번부터 받습니다. 이후 한 단계씩 올라가며 가장 높은 한 장만 셉니다.'),
  read('table','다음 마차 3번 · 경로 3장 이상','표에서 3번을 보세요. 세 장 이상 마감하면 2점입니다. 다음 마감에서는 네 장 이상이어야 4번으로 바뀝니다.'),
  read('status','보너스 타일은 네 종류입니다','지역 타일, 모든 지역 타일, 긴 경로 타일, 종료 타일입니다. 위쪽 칩에서 조건과 받을 점수를 확인합니다.'),
  inspectChip('group','{group:Schweiz/Tyrol} 칩을 누르세요','색점 두 개가 두 지역을 한 묶음으로 표시합니다. 어느 세 도시에 우체국을 세워야 할까요?','{city:Basel}·{city:Zürich}·{city:Innsbruck}에 모두 내 우체국이 있으면 이 묶음의 지역 타일을 받습니다.'),
  read('stack','3 · 2 · 1은 타일 더미의 점수입니다','처음 완성한 사람은 맨 위 3점을, 그다음 사람은 2점을 받습니다. 같은 묶음은 다시 받을 수 없습니다.','이미 받은 묶음에는 ‘받음 ✓’가 표시됩니다.'),
  read('long','긴 경로는 다섯 장부터입니다','다섯 장, 여섯 장, 일곱 장 이상을 위한 더미가 따로 있습니다. 해당 더미가 비면 더 짧은 쪽에서 찾습니다.','예를 들어 6장용이 비면 5장용에서 받습니다.'),
  read('special','전체와 종료는 언제 받을까요?','모든 지역 타일은 아홉 지역에 각각 내 우체국이 한 곳 이상일 때 받습니다. 종료 타일은 게임 끝을 처음 일으킨 사람이 받는 1점입니다.')
 ],['마차 번호는 필요한 장수입니다. 새 마차가 이전 마차를 대신합니다.','타일은 먼저 조건을 채울수록 높은 점수를 받을 수 있습니다.']],
 ['첫 차례와 {helper:master}',[
  read('master','첫 차례에는 {helper:master|이} 돕습니다',rules('카드를 한 장 가져옵니다.','{helper:master|을} 쓰면 두 장 가져옵니다. 차례를 빈손으로 시작하면 자동으로 이 도움을 받습니다.'),'이번 차례에 다른 조력자는 쓸 수 없습니다.'),
  doIt('draw','Stuttgart','{city:Stuttgart|을} 가져오세요','도로가 많아 첫 경로를 시작하기 좋습니다.','빈 자리에는 쌓아 둔 도시 카드에서 새 카드가 한 장 공개됩니다.'),
  doIt('draw','Ulm','{city:Ulm}도 가져오세요','{city:Stuttgart|과} 바로 이어져 다음 차례에 쓸 수 있습니다.','{helper:master} 덕분에 서로 이어지는 두 도시를 확보했습니다.','공개 카드 대신 도시 카드 더미에서 뽑아도 됩니다.'),
  doIt('play','Stuttgart','{city:Stuttgart|을} 내세요','매 차례 손패에서 한 장은 꼭 냅니다. 이 도시에서 경로를 시작하세요.','세 장 미만이고 조력자도 썼으므로 차례가 끝납니다.','','start'),
  opponent('상대도 공개 카드에서 {city:Linz|과} {city:Passau|을} 가져가 경로를 시작합니다.',[draw('Linz'),draw('Passau'),{type:'play',city:'Linz',side:'start'}],'다른 사람과 공개 카드를 함께 씁니다. 꼭 필요한 카드는 먼저 가져오세요.')
 ],['가져오기 → 내기 → 마감 또는 유지 순으로 진행합니다.','빈손으로 시작하면 {helper:master|이} 도와주므로 다른 조력자는 쓸 수 없습니다.']],
 ['경로의 양 끝',[
  doIt('draw','Augsburg','{city:Augsburg|을} 가져오세요','{city:Ulm} 다음에 붙일 수 있는 도시를 미리 확보합니다.','한 수 앞의 카드까지 준비하면 경로가 막힐 위험이 줄어들어요.'),
  doIt('play','Ulm','{city:Ulm|을} 오른쪽에 이으세요','{city:Stuttgart|과} 도로로 이어집니다. 화살표가 붙일 방향을 알려 줍니다.','양 끝이 {city:Stuttgart|과} {city:Ulm|이} 되어 연결 후보가 늘었습니다.','양 끝에만 붙일 수 있어요. ×는 연결 불가입니다.','right',{Basel:'{city:Basel|은} {city:Stuttgart|과} 도로가 없어 이을 수 없어요.'}),
  doIt('end',null,'경로를 유지하고 차례를 끝내세요','경로가 두 장이라 아직 우체국을 세울 수 없어요.','마감하려면 세 장 이상이 필요합니다. 다음 과에서는 한 장 더 내는 법을 배워요.'),
  opponent('상대가 {city:München|을} 먼저 가져가려 합니다.',[draw('München')],'상대도 내 경로와 같은 방향의 도시를 노릴 수 있어요.')
 ],['카드는 양 끝에만 붙입니다. 같은 도시는 한 경로에 한 번만 씁니다.','연결 방향과 상대의 경로를 함께 살펴보세요.']],
 ['{helper:carrier}',[
  doIt('draw','München','{city:München|을} 가져오세요','{city:Augsburg} 다음에 이을 수 있습니다.','지금은 ×로 표시되지만 경로 끝이 바뀌면 이어지는 카드입니다.'),
  doIt('play','Augsburg','{city:Augsburg|을} 오른쪽에 이으세요','오른쪽 끝 {city:Ulm|과} 길이 이어집니다.','이제 세 장이 되어 마감할 수 있습니다. 이번에는 더 늘려 봅시다.','','right'),
  doIt('carrier','Würzburg','{helper:carrier|로} 한 장 더 내세요',rules('한 차례에 카드 한 장을 냅니다.','{helper:carrier|을} 쓰면 이번 차례에 한 장 더 냅니다. {city:Würzburg|은} 왼쪽 끝 {city:Stuttgart|과} 이어집니다.'),'한 차례에 두 장을 냈습니다. 중간에는 끼울 수 없습니다.','손패의 배달부 표시를 누르세요.','left'),
  read('forecast','마감 버튼 아래의 예상 보상을 보세요','지금 받을 마차와 우체국을 가장 유리하게 놓을 때의 점수 증가량입니다.','네 장이라 긴 경로 타일까지 한 장이 모자랍니다.'),
  doIt('end',null,'이번에는 마감하지 말고 유지하세요','한 장 더 이으면 긴 경로 타일을 노릴 수 있습니다. 대신 다음에 카드를 가져와도 양 끝에 붙일 카드가 없으면 지금까지 놓은 네 장을 점수 없이 버립니다.','유지 버튼의 손패·공개 숫자는 지금 붙일 수 있는 카드 수입니다. 둘 다 0이면 포기할 위험이 큽니다.')
 ],['{helper:carrier|을} 쓰면 평소 한 장 대신 두 장까지 낼 수 있습니다.','더 길게 잇기 전에 다음 차례에 쓸 카드가 남는지 확인하세요.']],
 ['{helper:admin}',[
  read('market','공개 카드 여섯 장이 모두 ×입니다','지금은 어느 카드도 양 끝에 붙지 않습니다. 여섯 장을 바꿔 새 후보를 찾아봅시다.'),
  doIt('admin',null,'{helper:admin|으로} 공개 카드를 바꾸세요',rules('지금 공개된 카드나 도시 카드 더미에서 가져옵니다.','{helper:admin|을} 쓰면 가져오기 전에 공개 카드 여섯 장을 모두 바꿀 수 있습니다.'),'교체한 다음에도 카드 한 장을 가져와야 합니다.'),
  doIt('draw','Ingolstadt','새로 나온 {city:Ingolstadt|을} 가져오세요','{city:Augsburg|과} 이어지는 카드가 생겼습니다.','가져온 카드를 남겨 두고 손패의 다른 도시를 먼저 낼 수도 있습니다.'),
  doIt('play','München','{city:München|을} 오른쪽에 이으세요','{city:Augsburg|과} 연결해 다섯 장을 만듭니다.','지금 마감하면 2과에서 본 긴 경로(5장) 타일 더미의 맨 위 2점을 받습니다.','','right'),
  read('forecast','이제 긴 경로 타일도 받을 수 있습니다','마감 버튼 아래에 지금 받을 수 있는 마차, 타일, 가장 유리한 배치의 예상 점수가 나옵니다.','이번에는 유지하고 7과에서 마감합니다.'),
  doIt('end',null,'경로를 유지하세요','다음 과에서 이 다섯 장으로 우체국을 놓아 봅니다.','마감하지 않은 경로는 다음 차례에도 남아 있습니다.')
 ],['{helper:admin|은} 카드를 가져오기 전에 공개 카드 여섯 장을 교체합니다.','바꾼 뒤에도 맞는 카드가 나오지 않을 수 있습니다.']],
 ['우체국과 마차',[
  doIt('close',null,'다섯 장의 경로를 마감하세요','① 우체국을 세워 남은 말의 감점을 줄입니다.\n② 장수가 충분하면 다음 마차를 받습니다.\n③ 조건에 맞는 보너스 타일을 받습니다.','아직 우체국은 놓이지 않았습니다. 다음 네 화면에서 배치 목록을 읽어 봅니다.'),
  read('plans','한 줄이 우체국을 놓는 한 가지 방법입니다','위로 갈수록 점수가 더 많이 오릅니다. 같은 규칙의 조합은 가장 유리한 한 줄을 먼저 보여 줍니다.','다른 조합은 ‘조합 바꾸기’로 펼칩니다.'),
  read('modes','두 가지 규칙으로 놓을 수 있습니다','① 지역마다 1곳　{region:Baiern} 한 곳과 {region:Württemberg} 한 곳에 놓습니다.\n② 한 지역 전체　경로에 있는 {region:Baiern} 도시 세 곳을 모두 고를 수 있습니다.'),
  read('outcome','작은 글씨는 마감 후의 결과입니다','이번에 세울 우체국, 남은 우체국, 받는 마차, 보너스 타일과 점수를 차례로 읽으세요.'),
  read('gain','오른쪽 숫자는 이번 마감으로 오르는 점수입니다','우체국을 세워 줄어든 감점에 마차 점수의 차이와 새 타일 점수를 더합니다.'),
  place(['Baiern','each'],'{region:Baiern} 전체를 고르세요','세 가지 대표 방법 중 우체국을 가장 많이 세우고 점수도 가장 많이 오릅니다.','우체국을 세운 만큼 감점이 줄었습니다. 마감한 경로의 카드는 버립니다.'),
  read('carriage','마차가 없음에서 3번(2점)으로 바뀌었습니다','다섯 장을 마감했어도 3번부터 순서대로 받습니다. 다음 목표인 4번에는 네 장 이상이 필요합니다.'),
  doIt('discard','Lodz','손패를 세 장으로 줄이세요','마감한 차례 끝에 손패는 세 장까지만 남깁니다. 지금 네 장이므로 한 장을 버리세요. {city:Lodz|은} {city:Pilsen} 한 곳과만 이어집니다.','다음 경로를 시작할 때 여러 방향으로 이을 수 있는 도시를 남겼습니다.')
 ],['지나간 지역마다 한 곳씩 놓거나, 경로에서 한 지역의 도시를 모두 고릅니다. 예상 점수를 비교하세요.','마감한 차례 끝에는 손패를 세 장까지 줄입니다.']],
 ['{helper:maker}',[
  read('carriage','다음 마차는 5번입니다','현재 4번을 갖고 있습니다. 5번을 받으려면 다섯 장이 필요합니다. 지금 세 장으로 그냥 마감하면 마차는 4번 그대로입니다.'),
  read('makerForecast','제작자 버튼에서 마차 점수 차이를 보세요','평소 마감과 달리 마차를 올릴 수 있습니다. 화살표는 마차 번호, 괄호는 마차만으로 늘어나는 점수입니다.'),
  doIt('maker',null,'{helper:maker|을} 고르세요',rules('경로 장수가 다음 마차 번호 이상이어야 합니다.','{helper:maker|을} 쓰면 두 장까지 모자라도 됩니다. 지금은 세 장으로 5번 마차를 받습니다.'),'어떤 방법을 고르든 목록에 마차 5번이 표시됩니다.','세 장 이상 마감할 때만 쓸 수 있습니다.'),
  place([null],'우체국을 놓을 곳을 자유롭게 고르세요','{helper:maker} 덕분에 모든 배치안에서 5번 마차를 받습니다.','4번(3점)에서 5번(5점)으로 바뀌어 마차 점수가 2점 올랐습니다. 새 마차 한 장의 5점만 셉니다.')
 ],['{helper:maker|은} 마감할 때만 씁니다. 다음 마차까지 두 장 이내로 모자랄 때 유용합니다.','우체국을 놓는 방법은 그대로입니다.']],
 ['지역 보너스',[
  read('group','{group:Schweiz/Tyrol} 묶음을 보세요','지도에 표시한 {region:Schweiz}의 {city:Basel}·{city:Zürich}와 {region:Tyrol}의 {city:Innsbruck}까지 세 곳이 한 묶음입니다. 앞의 두 곳에는 이미 우체국이 있습니다.'),
  doIt('close',null,'경로를 마감하세요','남은 한 곳인 {city:Innsbruck}에 우체국을 세우면 이 묶음의 지역 타일을 받습니다.','목록에서 {city:Innsbruck|을} 포함한 방법을 찾아보세요.'),
  read('star','★는 묶음을 완성할 도시입니다','표시된 도시에 우체국을 세우면 묶음이 완성됩니다. 이 방법을 고르면 그 묶음의 지역 타일을 받습니다.'),
  place(['each'],'지역마다 한 곳씩 놓으세요','{city:Innsbruck|을} 포함해 세 곳에 우체국을 세울 수 있습니다.','{group:Schweiz/Tyrol} 지역 타일 3점을 받았습니다. ‘받음 ✓’인 묶음은 다시 받지 않습니다. 다음에 완성하는 상대는 2점을 받습니다.'),
  read('long','긴 경로 타일은 길이에 따라 고릅니다','다섯 장, 여섯 장, 일곱 장 이상에 해당하는 더미의 맨 위 타일을 받습니다. 비었으면 더 짧은 길이의 더미에서 찾습니다.','남은 점수는 위쪽 칩에서 확인합니다.')
 ],['지역 타일은 한 묶음의 모든 도시에 우체국을 세우면 받습니다. 먼저 받을수록 유리합니다.','모든 지역 타일은 아홉 지역 각각에 한 곳 이상 세우면 받습니다.']],
 ['막힌 경로',[
  doIt('draw',null,'공개 카드 중 한 장을 가져오세요','1과에서 배운 포기 상황입니다. 손패와 공개 카드 모두 양 끝에 이어지지 않습니다.','낼 수 있는 카드가 없어도 한 장은 반드시 내야 합니다.'),
  doIt('restart','Pilsen','{city:Pilsen|으로} 다시 시작하세요','지금 경로를 버리고 새 경로를 시작합니다. {city:Lodz|을} 다음에 붙일 수 있어요.','기존 두 장을 버렸습니다. 버린 두 도시에는 우체국을 놓지 못하며 새 경로는 한 장부터 시작합니다.')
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
].map(([title,steps,summary],i)=>({title,summary,intro:scenesIntro[i],steps:steps.map((v,j)=>{
 const id=(i+1)+'-'+(j+1);return {...v,id,terms:terms[id]||[]}
})}));

// Use the same preview as the score printed on each row, including tiles already claimed.
function breakdown(p,{a,v}){
 const offices=a.ids.length,carriage=(E.D.carriages[v.carriage]||0)-E.score(p).carriage;
 const tiles=v.tiles.reduce((sum,t)=>sum+t.value,0);
 return {offices,carriage,tiles,gain:v.gain,formula:'우체국 '+offices+' + 마차 '+carriage+' + 타일 '+tiles+' = '+v.gain+'점'}
}
function tip(s,plans){
 const t=current(s),p=s.players[0],best=plans[0];
 let {title,why,rule}=t.before;
 if(best){
   const b=breakdown(p,best);
   if(t.target==='gain'){title='+'+b.gain+'점은 이번 마감으로 오르는 점수입니다';rule=b.formula}
   if(t.target==='outcome')rule='이 줄은 '+b.offices+'개를 세워 '+(E.left(p)-b.offices)+'개가 남고 마차 '+best.v.carriage+'번과 타일 '+b.tiles+'점을 받습니다.';
   if(t.target==='forecast')why='마차 '+best.v.carriage+'번'+(b.tiles?', 긴 경로 타일 '+b.tiles+'점':'')+'을 받고 우체국을 가장 유리하게 놓으면 총 '+b.gain+'점이 오릅니다.';
   if(t.id==='7-6'){
     title='{region:Baiern} 전체('+b.offices+'곳)를 고르세요';
     rule='예상 +'+b.gain+'점 · {region:Baiern} 묶음 '+b.offices+'/'+E.groups.Baiern.length+'곳'
   }
 }
 return {title:text(title),why:text(why),rule:text(rule)}
}
function matches(a,x){
 return !!a&&a.type===x.type&&(!x.key||x.key===a.key)&&(!x.city||(a.type==='inspect'?a.city===x.city:a.id===id(x.city)))&&(!x.side||a.side===x.side)&&(!x.mode||a.mode===x.mode)
}
function current(s){const {lesson,step}=s.tutorial;return lessons[lesson-1].steps[step-1]}
function allowed(s,a){const task=current(s);return !task.auto&&task.expect.some(x=>matches(a,x))}
function wrong(s,a){
 const task=current(s),p=s.players[0],n=E.names[a?.id];
 if(n&&task.wrong[n])return text(task.wrong[n]);
 if(n&&a?.type==='hand'&&p.route.length&&!E.sides(p.route,a.id).length)
  return p.route.includes(a.id)?'한 경로에 같은 도시를 두 번 놓을 수 없어요.':city(a.id)+'에서 경로 끝으로 이어진 도로가 없어요.';
 if(task.id==='7-6')return text('이번에는 {region:Baiern} 전체를 고르면 우체국을 가장 많이 세울 수 있습니다.');
 if(s.phase==='place')return text(task.id==='9-4'?'{city:Innsbruck|을} 포함하고 세 곳을 모두 놓는 배치를 찾아보세요.':'이번에는 지역별 한 곳 또는 안내한 지역 전체를 골라 보세요.');
 if(task.auto)return '상대가 행동할 때는 내 카드를 쓸 수 없습니다.';
 return ({play:'한 장은 꼭 내야 해요. 이번에는 강조된 도시로 경로를 만드세요.',close:'마감은 세 장부터, 추가 연결은 조력자가 남아 있어야 가능해요.',trim:'마감한 뒤에는 손패를 세 장으로 줄여야 해요.',draw:'카드를 내기 전에 먼저 가져와야 해요. 조력자는 차례마다 한 번만 씁니다.'})[s.phase]||'최고 마차와 타일에서 남은 우체국 수를 뺍니다.'
}
function perform(s,a){
 const task=current(s);
 if(!task.auto&&!allowed(s,a))return {state:s,error:wrong(s,a)};
 const actions=[];
 for(const wanted of task.auto?task.expect:[a]){
   if(wanted.type==='chip')return {state:s,actions,chip:wanted.key};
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
 row('남은 우체국',left);if(carriage.delta)lines.push('마차 '+(carriage.from?carriage.from+'번':'없음')+' → '+carriage.to+'번');row('마차 점수',changed(E.score(p).carriage,E.score(q).carriage),'점');
 if(tiles.length)lines.push('타일 '+p.tiles.length+' → '+q.tiles.length+'　'+tiles.map(t=>E.bonusNames[t.key]+' +'+t.value).join(' · '));
 row('예상 점수',score,'점');row('더미',deck,'장');row('버린 카드',discard,'장');
 if(after.phase==='place')lines.unshift('우체국 놓는 방법 '+E.legal(after).length+'가지 중 하나를 고르세요');
 if(actor!==after.current)lines.push('차례　'+E.playerName(p)+' → '+E.playerName(E.who(after)));
 if(after.result)lines.push('마지막 라운드 → 최종 점수');
 if(tiles.length||carriage.delta){
   const priority=v=>['우체국','마차 ','타일','예상','남은','경로','손패','공개'].findIndex(k=>v.startsWith(k));
   const order=v=>priority(v)<0?10:priority(v);
   lines.sort((a,b)=>order(a)-order(b))
 }
 return {actor,lines,hand,route,offices,left,carriage,tiles,score,added,market,deck,discard,taken,entered:gain(q.hand,p.hand),removed:gain(p.hand,q.hand),linked:gain(q.route,p.route)}
}
const api={glossary,situation,tip,breakdown,migrate,lessons,setup,text,particle,current,allowed,wrong,matches,perform,diff};
if(node)module.exports=api;else root.PostTutorial=api
})(globalThis);
