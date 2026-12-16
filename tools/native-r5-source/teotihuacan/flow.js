// The engine still sees exactly one recommended action at a time. Only the UI
// advances through cues, feedback and turn introductions. Old saves have no ui.
const ai=s=>G.player(s).isAI;
function guide(s){
 if(!active(s))return null;
 const n=lesson(s),action=recommend(s),cues=E.cues(s,action,n),step=Math.min(s.tutorial.ui?.step||0,cues.length-1);
 const cue=cues[step],info=E.explain(s,action,n);
 const focus=action.type==='move'&&!ai(s)?['[data-worker="'+action.worker+'"]','[data-board="'+action.to+'"]']:['[data-target="'+cue.target+'"]'];
 return {lesson:n,action,focus,cues,step,...cue,text:cue.title,title:lessons[n-1].title,
  detail:info, effect:info.effect,tip:info.tip,feedback:s.tutorial.lastFeedback||null};
}
function scene(s){
 const ui=s.tutorial.ui;
 if(ui?.stage==='after')return ui;
 if(complete(s))return {stage:'done',n:10};
 const n=lesson(s);
 if(ui?.stage==='intro')return {stage:'intro',n,lines:E.situation(s,n)};
 const g=guide(s);
 return {stage:ai(s)?'ai':'before',n,g,action:g.action,step:g.step,...g.cues[g.step]};
}
function show(s,ui){
 const next=G.copy(s);
 if(ui)next.tutorial.ui=ui;else delete next.tutorial.ui;
 return next;
}
function changesOnBoard(s,t,id){
 const old=s.players[id],now=t.players[id],badges={};
 function mark(key,b,a){if(a!==b)badges[key]=(a>b?'+':'−')+Math.abs(a-b)}
 for(const k of Object.keys(old.resources))mark(k,old.resources[k],now.resources[k]);
 for(const k of ['vp','dead','pyramid'])mark(k,old[k],now[k]);
 for(const k of G.TEMPLES)mark(k,old.temples[k],now.temples[k]);
 for(const w of now.workers){
  const from=old.workers[w.id],k='w'+w.id;
  if(w.pos!==from.pos)badges[k]=from.pos===null?'합류':'이동';
  if(from.locked!==w.locked)badges[k]=w.locked===null?'해제':'잠김';
  mark(k,from.value,w.value);
 }
 return badges;
}
function result(s,t,q){
 const {action:a,n}=q,p=s.players[0],e=s.queue[0],w=p.workers[a.worker],name=pos=>G.NAMES[G.board(s,pos)];
 const changes=E.changes(p,t.players[0]);
 let meaning={
  move:'이동 뒤에는 도착한 곳에서 행동을 하나 고릅니다.',
  power:w?.value===5?'힘 6이 되어 궁전에서 힘 1로 돌아왔습니다. 이제 승천 보상을 받습니다.':n===3?'힘 3도 앞과 같은 구간이라 생산할 때 같은 열을 봅니다.':'다음에 이 일꾼이 행동하면 새 힘을 씁니다.',
  technology:'다음 턴부터 자원을 생산할 때 해당 자원 1개를 더 받습니다.',
  construction:'새로 맞춘 색 문양의 신전 전진을 이어서 처리합니다.',
  decoration:'동쪽 첫 층을 채웠습니다. 녹색 문양 보상도 남았습니다.',
  orderTemple:n===5?'지금 도착한 칸의 보상을 한 번 더 선택합니다.':'새로 도착한 칸의 보상을 함께 받았습니다.',
  templeDefault:'다음 행동 비용으로 쓸 카카오를 챙겼습니다.',
  building:'다음 점수 계산 때 거리 한 칸의 점수를 받습니다.',
  worshipOrder:'청색 신전에서 받을 재료를 고른 뒤 발견 타일을 확인합니다.',
  resource:'피라미드 위층에 쓸 재료가 생겼습니다.',
  takeDiscovery:'지금은 보관하고 다음 턴에 힘을 두 번 올립니다.',
  unlockPaid:'이제 잠겨 있던 일꾼을 성장시킬 수 있습니다. 이동도 남았습니다.',
  useDiscovery:'먼저 힘 5인 일꾼을 고릅니다. 한 번 더 성장시킬 수 있습니다.',
  ascension:'이제 네 명으로 일합니다. 남아 있는 성장 1회를 사용하세요.',
  wages:'임금을 모두 내서 점수를 잃지 않았습니다.',
  endTurn:'이제 AI가 움직입니다. 도착한 곳의 비용이 어떻게 달라지는지 살펴보세요.'
 }[a.type];
 if(a.type==='move')changes.unshift((a.worker+1)+'번 일꾼 '+name(w.pos)+' → '+name(a.to)+' · 힘 '+w.value+' 유지');
 if(a.type==='perform'){
  if(a.action==='cocoa')meaning='카카오를 모으면 재료를 받거나 힘을 올리지 않습니다.';
  else if(a.action==='worship')meaning='두 가지 혜택을 받습니다. 먼저 받을 혜택을 고르세요.';
  else meaning=({2:'석재 1개는 피라미드 재료입니다. 이제 내 일꾼을 성장시킵니다.',3:'목재는 건물과 피라미드 위층에 씁니다.',4:'이제 금괴로 배울 기술을 고릅니다.',5:'석재로 첫 층을 지을 준비가 됐습니다.',6:'이제 금괴로 피라미드 옆면을 꾸밉니다.',7:'이제 목재를 내고 건물을 지을 줄을 고릅니다.',9:'이번 보상은 승점입니다. 성장 뒤 기술로 석재도 받습니다.',10:'위층을 지을 수 있습니다. 목재도 필요합니다.'})[n];
  if(!changes.length)changes.push(name(e.to)+' 주요 행동 선택 · 카카오 지불 없음');
 }
 if(a.type==='endTurn')changes.push('내 차례 → AI 차례');
 if(a.type==='construction'||a.type==='decoration')changes.unshift((a.type==='decoration'?'동쪽 ': '')+(+a.cell.split(':')[a.type==='decoration'?1:0]+1)+'층 배치 완료');
 if(!changes.length)changes.push(G.describe(s,a));
 return {stage:'after',n,tag:a.type,changes,meaning:meaning||q.why,badges:changesOnBoard(s,t,0),
  summary:a.type==='endTurn'&&n<10?E.summaries[n-1]:null,cell:a.cell,pos:a.to??e?.to??w?.pos};
}
function watch(s,q){
 const pos=q.action.to,before=pos===undefined?0:E.colorCount(s,pos);
 let t=s;
 do{t=act(t,recommend(t))}while(active(t)&&ai(t));
 const changes=E.changes(s.players[1],t.players[1]).map(v=>'AI '+v);
 let meaning='AI도 임금을 냈습니다. 첫 일식 정산을 마쳤습니다.';
 if(pos!==undefined){
  const after=E.colorCount(t,pos),name=G.NAMES[G.board(t,pos)];
  changes.unshift('AI 1번 일꾼 → '+name+' · 색 수 '+before+' → '+after);
  meaning=name+'의 주요 행동 비용은 카카오 '+after+'개입니다. '+(after>before?'AI 색이 새로 들어와 1개 늘었습니다.':'이미 AI 색이 있어 비용은 그대로입니다.');
  if(G.board(t,pos)==='palace')meaning='궁전에는 주요 행동이 없습니다. 색 수가 늘어 다음에 카카오를 모으면 '+(after+1)+'개를 받습니다.';
 }
 const earned=t.players[0].vp-s.players[0].vp;
 if(earned){
  changes.push('내 승점 '+s.players[0].vp+' → '+t.players[0].vp);
  const points=t.players[0].stats.points;
  meaning='첫 일식에서 거리 '+points.deadEclipse+'점과 피라미드 '+points.pyramidEclipse+'점을 받았습니다. 이제 임금을 냅니다.';
 }
 return show(t,{stage:'after',n:q.n,tag:'ai',pos,changes,meaning,badges:changesOnBoard(s,t,0),summary:complete(t)?E.summaries[9]:null});
}
function advance(s){
 const q=scene(s);
 switch(q.stage){
  case 'done':return s;
  case 'intro':return show(s);
  case 'ai':return watch(s,q);
  case 'after':return show(s,active(s)&&lesson(s)!==q.n?{stage:'intro'}:null);
  case 'before':{
   if(q.step+1<q.g.cues.length)return show(s,{step:q.step+1});
   const t=act(s,q.action);
   return show(t,result(s,t,q));
  }
 }
}
// Deterministic replay keeps back/turn navigation out of the normal undo history.
// No snapshot array is written to storage.
function revisit(s,turn){
 const goal=scene(s);
 let cur=setup(),prev=cur;
 for(let i=0;i<240;i++){
  const q=scene(cur);
  if(turn&&q.stage==='intro'&&q.n===turn)return cur;
  if(!turn&&cur.turn===s.turn&&cur.current===s.current&&q.stage===goal.stage&&q.n===goal.n&&q.tag===goal.tag&&
   q.step===goal.step&&same(q.action,goal.action)&&cur.players[0].stats.moves===s.players[0].stats.moves&&
   cur.players[0].workers.map(w=>w.value).join()===s.players[0].workers.map(w=>w.value).join())return prev;
  if(q.stage==='done')break;
  prev=cur;cur=advance(cur);
 }
 return s;
}
