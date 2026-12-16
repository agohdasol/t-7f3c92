(function(root){
'use strict';
const names={coins:'동전',camel:'낙타',jade:'옥',pepper:'후추',silk:'비단',gold:'금',points:'승점',anyGood:'상품'};
const goods=['pepper','silk','gold'],resources=['coins','camel','jade',...goods];
const special={
  13:{seal:1,min:4,gain:{coins:7}},14:{seal:3,min:6,gain:{gold:1,silk:1,pepper:1}},15:{seal:2,min:5,gain:{camel:4}}
};
// Map coordinates are for this app. Nodes 16–23 are oases.
const cities=[
 ['베이징','',355,30],['카슈가르','뱀',44,30],['메르브','뱀',38,112],
 ['카라코룸','수탉',134,30],['상도','수탉',218,30],['시안','해',286,106],
 ['양저우','대나무',365,107],['푸저우','대나무',362,202],['청두','구름',192,111],
 ['카불','별',116,187],['파간','달',208,198],['자이푸르','연꽃',235,298],
 ['쿤밍','연꽃',348,298],['발흐','원숭이',110,109],['바그다드','원숭이',43,262],
 ['호르무즈','원숭이',133,298],
 ...[[125,70],[284,29],[240,109],[42,186],[80,302],[173,253],[285,193],[286,249]]
 .map(([x,y],i)=>['오아시스 '+(i+1),'',x,y])
].map(([name,shield,x,y],id)=>({id,name,shield,x,y}));
const markets=[2,3,5,7,9],cardTowns=[1,4,6,10,11,11],bonusTowns=[1,8,12,13,14,15];
const roads=[
 // ends, coins, camels, jade, required guild (even unimproved)
 [1,3,6,2,1],[1,2,4,2,2],[3,16,0,1,1],[16,13,5],[3,4,6,1],[4,17,4],[17,0,3],
 [0,5,3,2],[0,6,4],[6,7,5,1],[2,13,7,0,1,1],[13,8,5,0,0,1],[8,18,3,2],[18,5,0,2],
 [8,9,6,2],[9,10,6,2,1],[2,19,0,3],[19,14,0,3],[19,9,4,2,2],[2,14,6,2,0,3],
 [14,20,11],[20,15,0,4,2],[15,21,7,1],[21,11,4,0,1],[21,10,0,0,0,3],
 [15,11,7,0,1,2],[5,22,0,2],[22,10,0,2],[22,7,0,2],[7,23,4],[23,11,4],
 [7,12,4,0,1],[11,12,5,0,0,2]
].map(([a,b,coins=0,camel=0,jade=0,seal])=>({a,b,cost:{coins,camel,jade},seal}));
const seals=[
 ['농부',{pepper:1,silk:1,gold:1},{coins:5}],
 ['향신료상',{pepper:2,coins:5},{jade:1}],
 ['재단사',{silk:2,coins:7},{points:2}],
 ['보석상',{gold:2,coins:9},{camel:2}]
].map(([name,cost,gain],id)=>({id,name,cost,gain}));
const chars=[
 ['뭉케 칸','여행 중 오아시스를 걸음 수에서 제외합니다. 이동마다 거친 서로 다른 오아시스당 3점과 동전 2개 또는 낙타 1마리를 받습니다.'],
 ['아바 바수','매 라운드 동전 2개를 받습니다. 계약 완료 시 옥 1개를 받고, 옥을 받을 때마다 1개당 1점을 얻습니다.'],
 ['데 우','주사위 1개로 길드 인장을 얻습니다. 인장 개량 시 옥 1개를 받고 최종 방패 수에 1을 더합니다.'],
 ['마일린과 톈 친','시작 시 동전 3개를 더 받습니다. 두 말을 나누어 이동할 수 있고 라운드 시작 보너스 하나를 두 번 받습니다.'],
 ['필리포 비텔로','누구든 전초 기지 보너스를 받으면 그 타일을 수집합니다. 보너스 행동으로 타일을 버리고 해당 보상을 받습니다.'],
 ['이사벨라 도나티','굴린 눈 1·6은 동전 2개, 2·5는 1점, 3·4는 낙타 1마리를 줍니다. 라운드 시작에 같은 눈 한 쌍을 옥·비단·금으로 바꿔 받을 수 있습니다.'],
 ['강툴가 오드','여행 행동은 아래 칸만 사용합니다. 길의 동전과 낙타 비용이 면제됩니다. 인장과 옥, 아래 칸 동전 2개와 점유 비용은 필요합니다.']
].map(([name,text],id)=>({name,text,id}));
const goals=[
 ['수탉',4,7,6],['별 원숭이',5,0,5],['해',5,5,5],['연꽃 뱀',5,5,0],['구름',4,6,6],
 ['대나무 수탉',0,5,7],['해 달 뱀',0,4,0],['수탉 별 연꽃',0,0,5],['해 수탉 연꽃',7,0,0],
 ['대나무 해 별',7,0,0],['대나무 달 구름',0,0,7],['대나무 구름 뱀',0,6,0],
 ['수탉 연꽃 달 원숭이',0,0,0],['대나무 수탉 연꽃 별',0,0,0]
].map(([sh,...pts],id)=>({id,shields:sh.split(' '),pts:[0,...pts]}));
const fixed=[
 [{jade:1,pepper:2},{coins:3,pepper:2}],
 [{jade:1,silk:1,camel:1},{silk:2,camel:1}],
 [{jade:2,camel:2},{gold:1,camel:2}]
];
const tiles=[
 [[{pepper:2,silk:1},{camel:2,pepper:2,coins:5}],[{pepper:2,gold:1},{camel:3,pepper:3}],
  [{camel:2,pepper:2,coins:2},{pepper:6}],[{camel:2,silk:2},{pepper:3,coins:7}],
  [{pepper:4},{camel:2,pepper:1,silk:1,gold:1}],[{pepper:4},{camel:6}]],
 [[{pepper:2,silk:2},{pepper:2,silk:3}],[{camel:3,gold:1},{camel:3,silk:2,gold:1}],
  [{camel:3,silk:2},{camel:6,coins:5}],[{camel:1,silk:3},{pepper:2,silk:1,gold:1}],
  [{pepper:1,silk:1,coins:5},{silk:1,gold:1,coins:7}],[{camel:2,silk:1,gold:1},{camel:2,silk:4}]],
 [[{camel:2,pepper:1,silk:1,coins:5},{camel:2,gold:2,coins:7}],[{camel:1,gold:2},{camel:2,gold:3}],
  [{pepper:1,silk:1,gold:1},{camel:6,gold:1}],[{coins:12},{pepper:1,silk:1,gold:2}],
  [{camel:1,gold:2},{pepper:3,silk:3}],[{camel:6},{gold:2,coins:9}]]
];
const exchanges={
 2:[{jade:1},{camel:1,coins:2,points:1}],4:[{jade:1},{coins:5}],5:[{jade:1},{camel:3}],
 6:[{camel:1,jade:1},{points:3}],10:[{camel:1,gold:1},{coins:6,points:2}],
 14:[{camel:1},{coins:3}],15:[{points:1},{coins:3}],16:[{camel:2},{}],
 17:[{coins:2},{}],18:[{camel:1,pepper:1},{coins:7}],19:[{camel:1,silk:1},{coins:4,points:2}],
 20:[{camel:1,gold:1},{coins:9}],24:[{camel:1,silk:1},{coins:8}],25:[{jade:1},{}]
};
const cardText=[null,'옥 2개 · 눈 4 이상 3개','옥 1 → 낙타 1, 동전 2, 1점','낙타 1 → 길드 인장 획득',
 '옥 1 → 동전 5','옥 1 → 낙타 3','낙타 1, 옥 1 → 3점','동전 1 → 내 도시 보너스 하나씩',
 '비단 1개 · 눈 4 이상 2개','서로 다른 상품 2개 → 1칸 이동','낙타 1, 금 1 → 동전 6, 2점',
 '교역소당 동전 2개 (눈까지)','도시 보너스 1개 · 눈 5 이상 2개','완료 계약당 1점 (눈까지)',
 '낙타 1 → 동전 3 또는 동전 1 → 낙타 1','1점 ↔ 동전 3','낙타 2 → 1칸 이동','동전 2 → 상품 1개',
 '낙타 1, 후추 1 → 동전 7','낙타 1, 비단 1 → 동전 4, 2점','낙타 1, 금 1 → 동전 9',
 '눈당 동전 2개','교역소당 1점 (눈까지)','금 1개 · 눈 6이면 2개','낙타 1, 비단 1 → 동전 8','옥 1 → 1칸 이동'];
const extras={move1:'1칸 이동','move1-2':'최대 2칸 이동',good1:'상품 1개',good2diff:'서로 다른 상품 2개',
 contract:'계약 1장',blackdie:'검은 주사위 1개','shield+1':'방패 +1',copy:'다른 도시 보너스 선택'};
const fmt=o=>typeof o==='string'?extras[o]:Object.entries(o||{}).flatMap(([k,v])=>k==='extra'?v.map(x=>extras[x]):v?[names[k]+' '+v]:[]).join(' · ');
root.MP2Data={...root.MP2Components,names,resources,goods,cities,special,markets,cardTowns,bonusTowns,roads,seals,chars,goals,
 fixed,tiles,exchanges,cardText,fmt,shieldPoints:[0,0,1,2,4,6,8,10,13,17,22,28,35,43]};
})(globalThis);
