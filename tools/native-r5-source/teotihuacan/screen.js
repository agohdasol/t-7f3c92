// The practice dock owns its visible controls at all widths. There is no second,
// hidden copy of a button to match by text or a deferred proxy click.
const study=$('study'),studyDialog=$('study-dialog');
let placementFrame=0;
const actionsByTurn=[
 'move perform endTurn','move perform power endTurn','move perform power endTurn',
 'move perform technology power endTurn',
 'move perform construction orderTemple templeDefault power endTurn',
 'move perform decoration orderTemple power endTurn','move perform building power endTurn',
 'move perform worshipOrder resource takeDiscovery endTurn',
 'unlockPaid useDiscovery power ascension power move perform power endTurn',
 'move perform construction orderTemple power endTurn wages'
].map(line=>line.split(' '));
function tutorialExplanation(g){
 if(!g)return '<h3>첫 일식까지 마쳤습니다.</h3>';
 const cue=g.cues[g.step];
 return '<div class="tutorial-explanation"><h3>'+escape(cue.title)+'</h3><p>'+escape(cue.why)+'</p>'+
  '<nav class="primer-links"><button data-basics="resources">자원과 아이콘</button><button data-basics="glossary">용어 사전</button><button data-basics="goal">기초부터 배우기</button></nav>'+
  [['평소 규칙',g.detail.rule],['이번 경우',g.detail.effect],['이유',g.detail.why],['더 알아보기',g.detail.tip]].map(([title,text],i)=>i<2?'<h4>'+title+'</h4><p>'+escape(text)+'</p>':'<details><summary>'+title+'</summary><p>'+escape(text)+'</p></details>').join('')+'</div>';
}
function studyDialogOpen(title,html){
 studyDialog.innerHTML='<header><b>'+title+'</b><button data-study="close" aria-label="닫기">✕</button></header>'+html;
 if(!studyDialog.open)studyDialog.showModal();
}
function confirmLeave(){
 studyDialogOpen('튜토리얼을 나갈까요?','<p>진행 위치는 저장됩니다.</p><div class="study-pair"><button data-study="close" autofocus>계속하기</button><button data-study="leave">나가기</button></div>');
}
function navigateStudy(next){
 if(studyDialog.open)studyDialog.close();
 state=next;history=[];moveSnapshot=null;lastPhase='';lastHumanKey='';resetSelection();save();render();
}
function studyClick(ev){
 const b=ev.target.closest('button');
 if(!b||b.disabled)return;
 ev.stopPropagation();
 const key=b.dataset.study,q=T.scene(state);
 switch(key){
  case 'exit':return confirmLeave();
  case 'close':return studyDialog.close();
  case 'leave':studyDialog.close();return returnFromTutorial();
  case 'play':state.tutorial.status='continued';delete state.tutorial.ui;local.reset();return navigateStudy(state);
  case 'prev':return navigateStudy(T.revisit(state));
  case 'list':return studyDialogOpen('턴 목록','<div class="study-list">'+T.lessons.map(l=>'<button data-study="turn" data-go="'+l.number+'" '+(l.number===q.n?'aria-current="step"':'')+'>'+l.number+' · '+escape(l.title)+'</button>').join('')+'</div><button data-study="book">기초부터 배우기</button> <button data-study="words">용어 사전</button>');
  case 'turn':return navigateStudy(T.revisit(state,+b.dataset.go));
  case 'legend':return studyDialogOpen('범례','<p>주사위의 색은 주인, 눈은 힘입니다. 내 색은 빨강, AI는 파랑입니다. 다른 두 색은 중립입니다.</p><p>금색 테두리를 따라 누르세요. 작은 초록색·붉은색 표시는 늘거나 줄어든 수치입니다.</p><p>★ 승점 · ☠ 죽은 자의 거리 · ▰ 피라미드 트랙</p><button data-study="words">용어 사전</button>');
  case 'words':case 'book':studyDialog.close();return openBasics(key==='words'?'glossary':'goal');
  case 'detail':return openPanel('tutorial');
  case 'personal':return openPanel('personal',0);
  case 'next':if(q.stage!=='before'||q.target==='read')return navigateStudy(T.advance(state));break;
  case 'tap':if(q.stage==='before'&&b.classList.contains('study-current'))return navigateStudy(T.advance(state));break;
 }
 if(q.stage!=='before')return;
 const tip=$('study-tip');
 tip.classList.remove('shake');void tip.offsetWidth;tip.classList.add('shake');
 tip.querySelector('.why').textContent=q.action.type==='move'?(q.action.worker+1)+'번 일꾼으로 '+G.NAMES[G.board(state,q.action.to)]+'에 가는 연습입니다.':q.target==='rotate'?'먼저 회전으로 문양을 맞춰야 합니다.':'이번에는 금색 표시를 따라 해 보세요.';
}
study.addEventListener('click',studyClick);
studyDialog.addEventListener('click',studyClick);
document.addEventListener('keydown',ev=>{
 if(ev.key==='Escape'&&!study.hidden&&!document.querySelector('dialog[open]')){ev.preventDefault();confirmLeave();}
});
function progressDots(q){
 const steps=actionsByTurn[q.n-1],type=q.tag||q.action?.type;
 let index=steps.indexOf(type);
 if(q.n===9&&type==='power')index=state.turn===17&&state.players[0].stats.moves>=9?7:state.players[0].workers[3].pos!==null?4:2;
 if(q.stage==='ai'||q.tag==='ai'||q.stage==='done')index=steps.length-1;
 return '<span class="study-dots" aria-label="'+steps.length+'단계">'+steps.map((_,i)=>'<i class="'+(i<index?'past':i===index?'now':'')+'"></i>').join('')+'</span>';
}
function studyBadge(q,id){
 const text=q.badges?.[id];
 return text?'<b class="study-change '+(text.startsWith('−')?'loss':'')+'">'+text+'</b>':'';
}
function studyStats(q){
 const p=state.players[0];
 const goods=['cocoa','wood','stone','gold'].map(k=>'<span data-good="'+k+'">'+G.NAMES[k]+' <b>'+p.resources[k]+'</b>'+studyBadge(q,k)+'</span>').join('');
 const workers=p.workers.filter(w=>w.pos!==null).map(w=>'<span class="study-worker">'+(w.id+1)+'번 '+die(p,w)+studyBadge(q,'w'+w.id)+'</span>').join('');
 let track='';
 if(q.n>5||p.pyramid>0||q.n===5&&q.target==='cell')track+='<span title="피라미드 트랙">▰ '+p.pyramid+studyBadge(q,'pyramid')+'</span>';
 if(q.n>7||p.dead>0||q.n===7&&q.action?.type==='building')track+='<span title="죽은 자의 거리">☠ '+p.dead+studyBadge(q,'dead')+'</span>';
 if(q.n>=10&&q.stage!=='intro')track+='<span>일식 '+state.era+' · ☠ ×'+D.deadMultiplier[state.buildingsBuilt]+'</span>';
 return '<div class="study-stats"><div>'+goods+'<span>★ '+p.vp+studyBadge(q,'vp')+'</span></div><div>'+workers+track+'</div></div>';
}
function studyTowns(q){
 const slots=[[1,2],[1,3],[2,3],[3,3],[3,2],[3,1],[2,1],[1,1]];
 const p=state.players[0];
 const middle=q.n>=5?G.TEMPLES.map(k=>'<span class="study-temple" data-track="'+k+'">'+G.NAMES[k].slice(0,2)+' '+p.temples[k]+studyBadge(q,k)+'</span>').join(''):'<b>시계 방향</b><span>↻ 1~3칸</span>';
 const context=q.n===10&&q.stage!=='intro'?'<span>달력 '+state.white+'/'+state.black+'</span>':'';
 return '<div class="study-ring">'+state.boards.map((type,i)=>{
  const early={nobles:[7,'목재 2개 사용'],alchemy:[5,'금괴 사용'],palace:[8,'궁전 보상'],decoration:[6,'금괴 사용'],forest:[2,'목재'],goldmine:[2,'금괴'],quarry:[2,'석재']}[type];
  const hint=early&&q.n<early[0]?early[1]:boardHint(type);
  return '<button data-study="tap" data-board="'+i+'" data-target="board" class="'+(q.pos===i?'arrived':'')+'" style="grid-area:'+slots[i].join('/')+'"><strong>'+G.NAMES[type]+'</strong><span class="study-dice">'+boardWorkers(i)+'</span><small>'+hint+'</small></button>';
 }).join('')+'<div class="study-center">'+middle+context+'</div></div>';
}
function studyPyramid(q){
 const cell=q.cell||q.action.cell,side=q.tag==='decoration'||q.action?.type==='decoration';
 const z=side?0:+cell[0],n=4-z;
 const row=Array.from({length:n*n},(_,i)=>{
  const id=z+':'+(i%n)+':'+Math.floor(i/n),item=state.pyramid[id];
  const art=item?tileGlyphs(item.tile,item.rotation):z===0?glyphs(D.foundation[i]):'＋';
  const justPlaced=!side&&q.cell===id;
  return '<button data-study="tap" data-cell="'+id+'" data-target="cell" class="'+(item?'built ':'')+(justPlaced?'arrived':'')+'" aria-label="'+(z+1)+'층 '+(i+1)+'번 칸">'+art+(justPlaced?'<b class="study-change">+1</b>':'')+'</button>';
 }).join('');
 const dirs=side?'<div class="study-sides">'+sides.map((s,i)=>'<button data-study="tap" data-target="cell" data-side="'+i+':0" class="'+(q.cell===i+':0'?'arrived':'')+'">'+s+' 1층'+(q.cell===i+':0'?' +1':'')+'</button>').join('')+'</div>':'';
 return '<div class="study-pyramid"><b>피라미드 '+(z+1)+'층</b><div class="study-grid" style="--size:'+n+'">'+row+'</div>'+dirs+'</div>';
}
function studyCard(attrs,title,sub=''){
 return '<button data-study="tap" class="compact-card" '+attrs+'><b>'+title+'</b>'+(sub?'<small>'+sub+'</small>':'')+'</button>';
}
function studyControls(q){
 const a=q.action,p=state.players[0],e=state.queue[0]||{};
 if(a.type==='move')return p.workers.filter(w=>w.pos!==null).map(w=>studyCard('data-worker="'+w.id+'" data-target="worker"',(w.id+1)+'번 일꾼',G.NAMES[G.board(state,w.pos)]+' · 힘 '+w.value)).join('');
 if(a.type==='construction'||a.type==='decoration'){
  const building=a.type==='construction',tiles=building?state.pyramidMarket:state.decorationMarket;
  const rotation=q.g.cues.slice(0,q.step).filter(c=>c.target==='rotate').length;
  return tiles.map((id,i)=>studyCard('data-target="tile" data-tile="'+id+'" '+(id===a.tile&&['rotate','cell','flip'].includes(q.target)?'aria-pressed="true"':''),'타일 '+(i+1),building?tileGlyphs(id,id===a.tile?rotation:0):'<span class="deco-glyphs">'+G.decor(id).symbols.map(glyph).join('')+'</span>')).join('')+
   (building?studyCard('data-target="rotate" data-rotate','↻ 회전',rotation*90+'°'):a.flipped?studyCard('data-target="flip" data-flip','뒤집기'):'');
 }
 const card=(label,small='',target=true)=>studyCard(target?'data-choice="0" data-target="choice"':'data-choice="other"',label,small);
 if(a.type==='perform'){
  const cocoa=card('카카오 모으기','+'+(e.colors+1)+'개',a.action==='cocoa');
  const reward=['','목재 사용','석재 생산','목재 생산','기술 연구','피라미드 건설','조각상','건물','금괴 생산','석재 생산','피라미드 건설'][q.n];
  if(a.action==='worship')return card('효과만','신전',false)+card('숭배 · 효과와 발견','카카오 1개 추가')+card('발견만','구매',false);
  return cocoa+card('주요 행동 · 카카오 '+e.colors+'개','→ '+reward+(q.n===4?' · 보상 1칸':''),a.action==='main');
 }
 if(a.type==='power')return p.workers.filter(w=>w.pos!==null&&w.locked===null&&(e.pos===undefined||w.pos===e.pos)).map(w=>card((w.id+1)+'번 일꾼','힘 '+w.value+' → '+(w.value+1),w.id===a.worker)).join('');
 if(a.type==='resource')return ['wood','stone','gold'].map(k=>card(G.NAMES[k],'+1개',a.resource===k)).join('');
 if(a.type==='worshipOrder')return card('신전 효과 먼저')+card('발견 먼저','',false);
 if(a.type==='technology')return state.technologyMarket.slice(0,3).map(id=>card(G.tech(id).name,'금괴 '+G.tech(id).cost+'개',id===a.id)).join('');
 const labels={
  endTurn:['턴 마치기'],building:['윗줄에 건물 짓기','목재 2개 → 3점'],orderTemple:[G.NAMES[e.colors?.[a.index]]+' 1칸 전진'],
  templeDefault:['인쇄된 보상','카카오 1개'],takeDiscovery:['성장 2회 획득','카카오 1개'],useDiscovery:['성장 2회 사용'],
  unlockPaid:['잠금 해제','카카오 3개'],ascension:['네 번째 일꾼','힘 3 · 카카오 2개'],wages:['임금 지불','카카오 '+e.cost+'개']
 };
 return card(...(labels[a.type]||[G.describe(state,a)]));
}
function renderStudy(){
 const q=T.scene(state),before=q.stage==='before',ai=q.stage==='ai',done=q.stage==='done',intro=q.stage==='intro';
 const lesson=T.lessons[q.n-1],targeted=before||ai;
 const interactive=before&&q.target!=='read';
 const construction=q.cell||['construction','decoration'].includes(q.action?.type);
 const board=construction?studyPyramid(q):studyTowns(q);
 const tip=targeted?'<section id="study-tip" role="status"><button data-study="detail">자세히</button><strong>'+escape(q.title)+'</strong><span class="why">'+escape(q.why)+'</span><span>'+escape(q.rule)+'</span>'+(q.term?'<small>용어 · '+escape(q.term)+'</small>':'')+'</section>':'';
 const introText=q.n===10?'<p>달력의 두 말이 만나면 마지막 한 바퀴 뒤 일식(점수 계산)이 옵니다.</p><p>일식 1은 첫 정산, ☠ ×'+D.deadMultiplier[state.buildingsBuilt]+'는 죽은 자의 거리 한 칸당 '+D.deadMultiplier[state.buildingsBuilt]+'점입니다.</p>':'';
 let paper='';
 if(intro)paper='<article class="study-paper"><small>시작 상황 · '+q.n+'턴</small><h2>'+lesson.title+'</h2>'+q.lines.map(line=>'<p>'+escape(line)+'</p>').join('')+introText+'</article>';
 if(done)paper='<article class="study-paper"><small>첫 일식 정산 완료</small><h2>10턴을 모두 마쳤습니다</h2><p>내 점수 '+state.players[0].vp+'점 · 카카오 '+state.players[0].resources.cocoa+'개</p><p>이어서 플레이하면 이제 원하는 행동을 자유롭게 선택할 수 있습니다.</p></article>';
 if(q.summary)paper='<article class="study-paper"><small>'+q.n+'턴 정리</small><h2>이번 턴에서 배운 것</h2>'+q.summary.map(line=>'<p>'+line+'</p>').join('')+'</article>';
 const outcome=q.stage==='after'?'<section class="study-feedback" role="status"><b>무엇이 바뀌었나</b><div>'+q.changes.map(change=>'<span>'+escape(change)+'</span>').join(' ')+'</div><p>'+escape(q.meaning)+'</p></section>':'';
 const controls=interactive?'<div id="study-actions" class="study-actions">'+studyControls(q)+'</div>':'';
 const label=done?'자유 플레이':interactive?'안내대로 해 보세요':ai?'지금 보기':'다음';
 study.dataset.stage=q.stage;study.dataset.step=q.target||'';study.dataset.lesson=q.n;
 study.innerHTML='<div class="study-shell"><header class="study-header"><strong>테오티우아칸 <small>10턴 실습</small></strong><button data-study="personal">개인판</button><button data-study="legend">범례</button></header>'+
  studyStats(q)+'<div class="study-arena '+(targeted?'learning':'')+'"><div class="study-board" '+(interactive?'':'inert')+'>'+board+'</div>'+tip+paper+'</div>'+
  '<footer class="study-dock"><div class="study-title"><b>'+q.n+'/10 · '+escape(lesson.title)+'</b>'+progressDots(q)+'<button data-study="exit" aria-label="튜토리얼 나가기">✕</button></div>'+
  (controls||outcome||'<div class="study-hint">'+(intro?'시작 상황을 확인하고 다음을 누르세요.':done?'✕로 원래 게임에 돌아갈 수 있습니다.':ai?'AI 차례 · 지금 보기를 누르면 진행합니다.':'설명을 읽고 다음을 누르세요.')+'</div>')+
  '<nav class="study-nav"><button data-study="prev" '+(intro&&q.n===1?'disabled':'')+'>이전 단계</button><button data-study="list">턴 목록</button><button data-study="'+(done?'play':'next')+'" '+(interactive?'disabled':'')+'>'+label+'</button></nav></footer></div>';
 if(targeted)highlightTutorial(q);
}
function highlightTutorial(q){
 const tip=$('study-tip'),a=q.action;
 if(!tip)return;
 if(q.target==='read')study.querySelector('[data-study=next]').classList.add('tutorial-target');
 const buttons=[...study.querySelectorAll('[data-target]')].filter(b=>{
  if(!b.getClientRects().length||b.disabled)return false;
  const d=b.dataset;
  if(a.type==='move')return d.board===String(a.to)||d.worker===String(a.worker);
  if(q.target==='read')return false;
  if(q.target!==d.target)return false;
  if(q.target==='cell')return (d.cell||d.side)===a.cell;
  return q.target!=='tile'||d.tile===a.tile;
 });
 for(const b of buttons)b.classList.add('tutorial-target');
 const target=buttons.find(b=>b.dataset.target===q.target);
 if(target&&q.stage!=='ai')target.classList.add('study-current');
 const place=()=>{
  if(!tip.isConnected)return;
  const arena=tip.parentElement.getBoundingClientRect();
  if(!target){tip.classList.add('plain');return;}
  const r=target.getBoundingClientRect(),onBoard=target.closest('.study-board');
  const above=!onBoard||r.top-arena.top>=tip.offsetHeight+12;
  const top=onBoard?(above?r.top-arena.top-tip.offsetHeight-10:r.bottom-arena.top+10):arena.height-tip.offsetHeight-7;
  const center=r.left+r.width/2-arena.left,left=Math.max(3,Math.min(arena.width-tip.offsetWidth-3,center-tip.offsetWidth/2));
  tip.classList.toggle('below',!above);
  tip.style.top=Math.round(top)+'px';tip.style.left=Math.round(left)+'px';
  tip.style.setProperty('--pointer',Math.max(15,Math.min(tip.offsetWidth-15,center-left))+'px');
 };
 place();cancelAnimationFrame(placementFrame);placementFrame=requestAnimationFrame(place);
}
window.addEventListener('resize',()=>{if(!study.hidden)highlightTutorial(T.scene(state));});
