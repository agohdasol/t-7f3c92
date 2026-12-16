// Each cue describes one physical tap. Use engine results for costs, matches and rewards.
const summaries=[
 ['주사위 한 개가 일꾼 한 명입니다. 시계 방향으로 1~3칸 옮깁니다.','카카오 모으기로 도착 전 색 수보다 하나 더 받습니다.'],
 ['생산할 때 내 일꾼 수로 행을, 가장 낮은 힘으로 열을 찾습니다.','생산이 끝나면 그곳의 내 일꾼을 성장시킵니다.'],
 ['힘 1, 2~3, 4~5가 각각 같은 열을 씁니다.','힘이 2에서 3이 되어도 보상 표의 열은 그대로입니다.'],
 ['연금술에서 금괴를 내고 기술을 연구합니다.','자원 생산 기술은 배운 다음 턴부터 적용됩니다.'],
 ['회전으로 문양을 맞추면 한 쌍마다 1점을 더 받습니다.','맞춘 새 문양에 색이 있으면 해당 신전도 전진합니다.'],
 ['조각상은 피라미드 옆면의 아래부터 놓습니다.','뒤집기는 허용하는 기술이 있을 때만 가능합니다.'],
 ['건물을 지으면 즉시 점수를 받고 죽은 자의 거리도 전진합니다.','공급에 남은 건물 수에 따라 거리 한 칸의 점수가 달라집니다.'],
 ['숭배한 일꾼은 풀어 줄 때까지 움직일 수 없습니다.','두 혜택을 함께 받는 비용과 발견 타일 구매비는 별개입니다.'],
 ['카카오 3개로 일꾼을 전부 풀면 이동 기회가 남습니다.','힘 6에 도달한 일꾼은 궁전으로 돌아가고 승천 보상을 받습니다.'],
 ['위층은 아래 타일 네 장이 닿는 자리에 놓습니다.','첫 일식에는 점수를 계산하고 일꾼의 힘에 따라 임금을 냅니다.']
];
function situation(s,n){
 const p=s.players[0],r=p.resources;
 if(n===1){
  const id=s.discoveries['board:goldmine'][0];
  return ['학습용으로 미리 준비했습니다. 실제 게임보다 자원이 넉넉합니다.',
   Object.entries(r).map(([k,v])=>G.NAMES[k]+' '+v+'개').join(' · '),
   '일꾼(주사위) '+p.workers.filter(w=>w.pos!==null).length+'명 · '+p.workers.filter(w=>w.pos!==null).map(w=>G.NAMES[G.board(s,w.pos)]+' 힘 '+w.value).join(' · '),
   '금광에는 나중에 쓸 「'+G.disc(id).name+'」 발견 타일이 있습니다.'];
 }
 return ['', '', '채석장에 내 일꾼 둘을 모아 석재를 얻어 봅시다.',
  '이번에는 힘 2인 일꾼이 숲에서 받을 목재를 살펴봅니다.',
  '금괴가 '+r.gold+'개 있습니다. 연금술에서 다음 생산을 준비합니다.',
  '석재가 '+r.stone+'개 모였습니다. 피라미드의 첫 층을 지어 봅시다.',
  '금괴가 '+r.gold+'개 남았습니다. 피라미드 옆면을 꾸며 봅시다.',
  '목재 '+r.wood+'개 중 2개로 귀족에서 점수를 얻습니다.',
  '금광에서 두 가지 혜택을 고르고 다음 턴을 준비합니다.',
  '금광에 묶인 일꾼을 다시 쓸 수 있게 해 봅시다.',
  '목재 '+r.wood+'개와 석재 '+r.stone+'개가 있습니다. 위층을 짓고 첫 점수를 정산합니다.'].slice(n,n+1);
}
const boardName=(s,pos)=>G.NAMES[G.board(s,pos)];
const colorCount=(s,pos)=>new Set(G.allWorkers(s,pos).map(w=>w.owner)).size;
function cues(s,a,n){
 const p=G.player(s),e=s.queue[0],r=p.resources,list=[];
 const add=(target,title,why,rule,term='')=>list.push({target,title,why,rule,term});
 const btn=(...args)=>add('choice',...args);
 const goal=['','카카오를 마련해 다음 비용에 씁니다.','내 일꾼 둘로 석재를 얻습니다.','목재를 얻고 힘을 키웁니다.','앞으로 받을 자원을 늘립니다.','첫 층을 지어 점수를 얻습니다.','옆면을 꾸며 점수를 더 받습니다.','목재로 점수를 얻습니다.','다음에 쓸 보상을 챙깁니다.','다시 석재를 얻습니다.','위층에서 더 큰 점수를 받습니다.'][n];
 if(p.isAI){
  if(a.type==='move')add('board','AI 이동 · '+boardName(s,a.to)+'까지 1칸','도착한 곳에서 카카오를 모읍니다.',G.board(s,a.to)==='palace'?'궁전에는 주요 행동이 없습니다.':'AI의 색도 다음 비용에 반영됩니다.');
  else btn(a.type==='wages'?'AI가 임금을 냅니다':'AI 차례를 마칩니다',a.type==='wages'?'첫 일식 정산을 마칩니다.':'AI는 카카오를 모으는 연습 상대입니다.','지금 보기를 누르면 결과를 확인합니다.');
 }else if(a.type==='move'){
  const w=G.worker(s,0,a.worker),d=(a.to-w.pos+8)%8,name=boardName(s,a.to);
  add('worker',(a.worker+1)+'번 일꾼을 고르세요',boardName(s,w.pos)+'에서 '+name+'까지 '+d+'칸입니다.',n===1?'주사위 한 개가 일꾼 한 명입니다.':goal,n===1?'힘은 주사위 눈의 수입니다.':'');
  add('board',name+'까지 '+d+'칸 이동하세요',goal,'시계 방향으로 1~3칸 옮깁니다.',n===1?'행동판은 일꾼을 보내는 장소입니다.':'');
 }else if(a.type==='perform'){
  const type=G.board(s,e.to),name=G.NAMES[type],cost=e.colors;
  if(a.action==='cocoa'){
   add('read','행동 비용은 색 수로 정합니다','귀족에는 먼저 와 있던 일꾼이 없습니다.','내 색과 중립도 세되 묶인 일꾼은 뺍니다.','색 수는 도착 전 서로 다른 색의 수입니다.');
   add('read','두 행동 중 하나를 선택합니다','카카오 모으기는 색 수보다 1개 더 받습니다.','주요 행동 비용은 색 수만큼입니다.','주요 행동은 그 장소의 고유 행동입니다.');
   btn('카카오 모으기를 누르세요','색 수 '+cost+' + 1 = 카카오 '+(cost+1)+'개를 받습니다.','모으기를 해도 일꾼의 힘은 그대로입니다.');
  }else if(a.action==='worship'){
   add('read','숭배로 두 혜택을 받습니다','효과와 발견 중 하나만 골라도 됩니다.','이번에는 둘 다 받고 일꾼을 잠급니다.','숭배는 일꾼을 묶고 혜택을 받는 행동입니다.');
   btn('숭배에서 효과와 발견을 고르세요','카카오 1개를 더 내고 둘 다 받습니다.','잠긴 일꾼은 움직이거나 일할 수 없습니다.','발견 타일은 보관했다가 쓰는 보상입니다.');
  }else{
   if(n===2)add('read','생산할 때는 보상 표를 봅니다','내 일꾼이 둘이라 두 번째 행을 봅니다.','가장 낮은 힘으로 열을 고릅니다.','생산은 일꾼으로 자원을 얻는 일입니다.');
   if(n===7)add('read','목재로 건물을 짓습니다','건물을 지으면 즉시 점수를 받습니다.','공급에서 하나를 꺼내 빈칸에 놓습니다.','공급은 아직 놓지 않은 건물입니다.');
   if(n===6)add('read','피라미드 옆면을 꾸밉니다','첫 층에 놓고 문양을 맞춰 점수를 받습니다.','빈자리 중 맨 아래부터 놓습니다.','조각상은 옆면에 놓는 타일입니다.');
   if(n===3)add('read','힘 2는 가운데 열을 씁니다','힘이 3이 되어도 같은 열을 씁니다.','힘 1, 2~3, 4~5로 열이 갈립니다.','힘 구간은 같은 열을 쓰는 눈의 범위입니다.');
   if(n===4)add('read','연금술에서 기술을 배웁니다','다음 생산부터 자원을 더 받습니다.','연구할 때는 금괴가 필요합니다.','연구는 새로운 기술을 얻는 행동입니다.');
   const v=['forest','quarry','goldmine'].includes(type)?production(s,e.to):null;
   const why=v?'내 일꾼 '+v.a.count+'명 중 최저 힘 '+v.a.strength+' → '+v.base:goal;
   btn('주요 행동을 누르세요',why,name+'의 색 수 '+cost+' → 카카오 '+cost+'개를 냅니다.',v?.bonus?'자원 생산 기술로 석재 1개를 더 받습니다.':'');
  }
 }else if(a.type==='power'){
  const w=G.worker(s,0,a.worker),asc=w.value===5;
  btn((a.worker+1)+'번 일꾼을 성장시키세요',asc?'힘 6에 도달해 승천 보상을 받습니다.':'힘 '+w.value+' → '+(w.value+1)+(n===3?'도 같은 힘 구간입니다.':'로 다음 행동을 준비합니다.'),
   asc?'궁전에서 힘 1로 다시 시작합니다.':e.pos===undefined?'풀려 있는 내 일꾼을 고릅니다.':'방금 일한 곳의 내 일꾼을 고릅니다.',n===2?'성장은 힘을 1 올리는 일입니다.':asc?'승천하면 힘을 초기화하고 보상을 받습니다.':'');
 }else if(a.type==='technology'){
  btn('윗줄의 자원 생산을 연구하세요','금괴 1개로 다음 생산부터 1개 더 받습니다.','윗줄은 위 세 칸, 아랫줄은 아래 세 칸입니다.');
 }else if(a.type==='construction'||a.type==='decoration'){
  const build=a.type==='construction',i=(build?s.pyramidMarket:s.decorationMarket).indexOf(a.tile)+1;
  const v=build?G.pyramidPreview(s,0,a.tile,a.cell,a.rotation,a.discount):G.decorationPreview(s,a.tile,a.cell,a.flipped);
  if(n===5)add('read','피라미드에 타일을 놓습니다','같은 문양을 겹치면 한 쌍마다 1점입니다.','새 문양에 색이 있으면 신전도 전진합니다.','신전은 색마다 다른 보상을 주는 길입니다.');
  add('tile','타일 '+i+'을 고르세요',build?'아래 문양과 '+v.matches+'쌍을 맞출 수 있습니다.':'동쪽에 놓으면 '+v.points+'점을 받습니다.',build?'타일 모서리의 그림이 문양입니다.':'두 문양의 순서를 바꾸려면 기술이 필요합니다.',n===5?'타일은 피라미드를 쌓는 판입니다.':!build?'뒤집기는 두 문양을 맞바꾸는 일입니다.':'');
  if(build)for(let j=0;j<a.rotation;j++)add('rotate','회전을 '+(a.rotation-j)+'번 눌러 '+a.rotation*90+'°로 맞추세요','문양 '+v.matches+'쌍을 맞출 방향입니다.','한 번 누르면 시계 방향으로 90° 돕니다.');
  if(!build&&a.flipped)add('flip','뒤집기를 누르세요','문양의 순서를 바꿉니다.','두 문양의 자리를 바꿉니다.');
  add('cell',build?'밝은 칸에 놓으세요':'동쪽 첫 층에 놓으세요','기본 '+(v.points-v.matches)+'점 + 문양 일치 '+v.matches+'쌍 = '+v.points+'점',v.temples.map(c=>G.NAMES[c]+' 1칸 전진').join(' · ')||'이번에는 신전 전진이 없습니다.',n===5?'▰ 피라미드 트랙은 지은 만큼 오릅니다.':'');
 }else if(a.type==='orderTemple'){
  const temple=G.NAMES[e.colors[a.index]];
  btn(temple+'을 전진하세요','일치한 새 문양의 색으로 받는 보상입니다.','두 곳 이상이면 전진 순서를 정합니다.');
 }else if(a.type==='templeDefault')btn('인쇄된 보상을 받으세요','카카오를 1개 더 얻습니다.','이번에는 칸에 적힌 보상을 고릅니다.');
 else if(a.type==='building'){
  add('read','죽은 자의 거리를 확인하세요','건물을 지으면 이 길에서 한 칸 전진합니다.','남은 공급이 줄면 배율도 낮아집니다.','배율은 거리 한 칸당 받을 점수입니다.');
  btn('윗줄에 건물을 놓으세요','3점을 받고 죽은 자의 거리도 전진합니다.','목재 2개를 내고 한 칸을 채웁니다.','☠ 표시는 죽은 자의 거리입니다.');
 }else if(a.type==='worshipOrder')btn('신전 효과를 먼저 고르세요','청색 신전에서 건설 재료를 받습니다.','두 혜택을 받을 때 순서를 고를 수 있습니다.');
 else if(a.type==='resource')btn('석재를 받으세요','위층 건설에 쓸 재료를 모읍니다.','목재, 석재, 금괴 중 하나를 받습니다.');
 else if(a.type==='takeDiscovery')btn('성장 2회를 가져오세요','다음 턴에 힘을 두 번 올릴 수 있습니다.','구매비로 카카오 1개를 냅니다.');
 else if(a.type==='unlockPaid')btn('카카오 3개로 잠금을 해제하세요','모두 풀고도 이동 기회가 남습니다.','한 턴을 다 쓰면 무료로 풀 수도 있습니다.','자유 행동은 턴을 쓰지 않는 행동입니다.');
 else if(a.type==='useDiscovery')btn('성장 2회를 사용하세요','힘 5인 일꾼을 먼저 키워 보상을 받습니다.','이번에 쓰면 이 발견 타일은 사라집니다.');
 else if(a.type==='ascension')btn('네 번째 일꾼을 받으세요','힘 3인 일꾼과 카카오 2개가 생깁니다.','승천할 때 보상 하나를 고릅니다.');
 else if(a.type==='wages')btn('임금으로 카카오 '+e.cost+'개를 내세요','전부 내면 점수를 잃지 않습니다.','힘 1~3은 1개, 4~5는 2개씩 냅니다.','임금은 일꾼에게 주는 카카오입니다.');
 else if(a.type==='endTurn')btn('턴을 마치세요','이번 턴 할 일을 모두 마쳤습니다.',n===10?'AI 차례 뒤 첫 일식을 정산합니다.':'턴을 넘기면 AI 차례입니다.');
 else btn(G.describe(s,a),'다음 보상을 받습니다.','강조된 항목을 선택하세요.');
 return list;
}
