// One decision owns one log sequence, even when several allocations are applied.
// No state snapshots or private action payloads are kept in the activity log.
const recap=(()=>{
 const major=new Set(['roll','loss','rout','ship','order','revolt','invasion','defense','law','standing','loan','retire','bankrupt','vacancy','march','india','storm']);
 const important=x=>major.has(x.kind)||x.chair;
 const isHead=x=>x.kind==='choice';
 const label=(s,id)=>of(id==='director'&&s.general?'general':id)?.name||id;
 const name=(s,p)=>s.players[p]?.name||'공석';
 const diff=(s,a)=>{
  const rows=[];
  function put(title,from,to,unit='',player=null,order=null){
   if(from!==to)rows.push({title,from,to,unit,player,order});
  }
  for(const p of s.players){
   const q=a.players[p.id];
   for(const [key,title,unit]of [['cash','가문 금고','£'],['vp','승점','점'],['power','권력 점수','점'],['trophies','트로피','개']])
    put(title,p[key],q[key],unit,p.id);
  }
  put('회사 자금',s.balance,a.balance,'£');
  put('회사 부채',s.debt,a.debt,'칸');
  put('회사 평판',s.standing,a.standing);
  put('기대치',D.expectations[s.standing],D.expectations[a.standing],'£');
  for(const id of Object.keys(s.treasuries))put(label(s,id)+' 금고',s.treasuries[id],a.treasuries[id],'£');
  for(const o of s.orders){
   const next=a.orders.find(x=>x.id===o.id);
   if(o.closed!==next.closed)put('무역 거점 '+o.id,o.closed?'폐쇄':'개방',next.closed?'폐쇄':'개방','',null,o.id);
  }
  for(const d of D.presidencies){
   const fleet=x=>x.ships.filter(y=>y.loc==='sea'&&y.sea===d.id).length;
   const reg=x=>x.regiments.filter(y=>y.pres===d.id).length;
   const strength=x=>E.army(x,d.id,true).reduce((n,u)=>n+u.strength,0);
   put(d.name+' 선박',fleet(s),fleet(a),'척');
   put(d.name+' 연대',reg(s),reg(a),'개');
   put(d.name+' 가용 전력',strength(s),strength(a));
   const cmd=x=>E.commander(x,d.id)?.owner;
   if(cmd(s)!==cmd(a))rows.push({title:d.name+' 사령관',from:name(s,cmd(s)),to:name(a,cmd(a)),owners:[cmd(s),cmd(a)]});
  }
  const china=x=>x.ships.filter(y=>y.loc==='sea'&&y.sea===3).length;
  put('중국 선박',china(s),china(a),'척');
  for(const o of s.offices){
   const prev=E.owner(s,o.id),next=E.owner(a,o.id);
   if(prev!==next)rows.push({title:of(o.id).name,from:name(s,prev),to:name(a,next),owners:[prev,next]});
  }
  return rows;
 };
 function cost(s,a){
  const t=s.q[0],p=s.players[s.current];
  switch(a.type){
   case 'retire':case 'familyAct':return a.cost||0;
   case 'castVote':return a.cashVotes*(E.hasLaw(s,'franchise')?2:1);
   case 'taxPay':{const n=t.remaining.find(x=>x.id===a.id&&x.kind===a.kind).cost;return p.cash<n?0:n}
   case 'upkeep':{const n=D.prizes[E.member(s,a.piece).prize].upkeep;return p.cash<n?0:n}
   case 'dealAccept':return a.yes?t.take.cash:0;
   default:return 0;
  }
 }
 function balanceHint(a){
  if(lesson)return '';
  const t=state.q[0],p=person(state.current);
  let n=cost(state,a),key=null;
  switch(a.type){
   case 'envoyRoll':case 'govern':key='director';n=a.amount;break;
   case 'tradeRoll':key='pres'+t.pres;n=a.amount;break;
   case 'fitShip':case 'leaseShip':case 'buyCompanyShip':
    key='shipping';n=a.type==='fitShip'?a.cost:a.type==='leaseShip'?2:5;break;
   case 'buyAlliance':case 'allianceConsent':{
    if(a.yes===false)break;
    const ally=state.alliances.find(x=>x.id===(a.alliance||t.alliance));
    if(ally){key='pres'+ally.pres;n=ally.cost}break;
   }
  }
  if(!n)return '';
  const money=key?state.treasuries[key]:p.cash;
  return '<small class="jc-cost">'+(key?'직책':'가문')+' 금고 £'+money+' → £'+(money-n)+'</small>';
 }
 function apply(s,a){
  if(a.type==='offer')return E.offer(s,a.proposal);
  if(a.type!=='fund')return E.act(s,a);
  const act=(type,test=()=>true)=>{
   const choice=E.legalActions(s).find(x=>x.type===type&&test(x));
   if(!choice)throw Error('할당할 자금과 직책 금고를 다시 확인해 주세요.');
   s=E.act(s,choice);
  };
  if(s.q[0].stage==='borrow')act('allocation');
  for(const [id,n]of Object.entries(a.amounts))if(n)act('allocate',x=>x.office===id&&x.amount===n);
  act('done');
  return s;
 }
 function reasons(s,a){
  const p=s.current,cash=s.players[p].cash,spent=cost(s,a),out=[];
  if(spent>0&&spent*2>=cash)out.push('가문 금고 £'+cash+' → £'+(cash-spent)+' (지출 £'+spent+')');
  if(a.type==='offer'){
   const {to,give,take}=a.proposal;
   const describe=(id,b)=>['£'+b.cash,...b.items.map(key=>E.tradeables(s,id).find(x=>x.id===key)?.label)].join(', ');
   out.push('내가 건넬 것　'+describe(p,give),'내가 받을 것　'+describe(to,take));
  }
  if(s.players.filter(x=>!x.isAI).length>1){
   // The engine copies its input including the RNG. Preview only the next seat.
   const next=apply(s,a);
   if(!next.result&&next.current!==p&&!next.players[next.current].isAI)out.push('다음 사람에게 기기를 넘기면 이 선택은 되돌릴 수 없습니다.');
  }
  return out;
 }
 function needsConfirm(s,a){return reasons(s,a).length>0}
 function select(a){
  pending=a;
  if(settings.confirmAll||needsConfirm(state,a))showPanel('confirm');
  else{closeDialogs();commit(a)}
 }
 function confirmHtml(){
  const warnings=reasons(state,pending);
  return '<h3>'+fragments(pending.title)+'</h3>'+warnings.map(x=>'<p>'+esc(x)+'</p>').join('')+
   (!warnings.length?'<p>'+fragments(pending.detail)+'</p>':'')+
   '<div class="jc-decide"><button data-close>취소</button><button data-confirm class="primary">'+(pending.type==='offer'?'제안 보내기':'확인')+'</button></div>';
 }
 function propose(data){
  const side=k=>({cash:+data.get(k+'Cash'),items:data.getAll(k+'Items')});
  const a={type:'offer',title:'협상 제안',proposal:{to:+data.get('to'),give:side('give'),take:side('take')}};
  try{apply(state,a);select(a)}catch(e){$('deal-form').querySelector('.jc-warning')?.remove();$('deal-form').insertAdjacentHTML('beforeend','<p class="jc-warning" role="alert">'+esc(e.message)+'</p>')}
 }
 function publicText(a){
  if(a.type==='firmStrategy')return '상회 전략 선택 · 비공개';
  if(a.type==='blackmail'||a.type==='counterBlackmail'||a.type==='restrictedDiscard'&&D.cards[a.id]?.type==='blackmail')return '모략 카드 선택 · 비공개';
  return [a.title,a.detail].filter(Boolean).join(' · ');
 }
 function transition(s,a){
  const actor=s.current,seq=(s.actionSeq??s.step??0)+1,t=s.q[0],ai=s.players[actor].isAI;
  const entry={kind:'choice',type:a.type,seq,actor,player:actor,turn:s.turn,phase:s.phase,op:t.op,
   ai,text:publicText(a),task:t.id};
  const prev=s.log.findLast(isHead);
  if(prev?.actor===actor&&prev.turn===s.turn&&prev.op===t.op&&prev.task===t.id)entry.repeat=(prev.repeat||1)+1;
  // Insert before the engine advances. A capped log can evict earlier decisions.
  const next=apply({...s,log:[...s.log,entry].slice(-450)},a);
  next.actionSeq=seq;
  const first=next.log.findIndex(x=>x.seq===seq);
  if(first<0)throw Error('한 선택의 기록이 보관 한도를 넘었습니다.');
  for(const row of next.log.slice(first)){row.seq=seq;row.actor=actor}
  const head=next.log[first];
  head.changes=diff(s,next);
  const lastRoll=next.log.slice(first).findLast(x=>x.kind==='roll');
  if(lastRoll?.roll.result==='failure'&&next.current===actor&&!next.result&&E.legalActions(next).some(x=>x.type===(a.type==='tradeRoll'?'startTrade':a.type)))lastRoll.retry=true;
  if(!ai){
   next.seenSeq??={};
   next.seenSeq[actor]??=seq-1;
   next.lastHuman=actor;
   delete next.markedOrders?.[actor];
  }
  if(a.type==='fund')delete next.funding;
  return next;
 }
 function recordAction(a,automatic){
  const before=state,next=transition(before,a);
  if(!automatic)undo.push(before);
  // Do not allow a different human to restore a previous seat's private state.
  if(!next.result&&!next.players[next.current].isAI&&next.lastHuman!==next.current)undo=[];
  state=next;undo=undo.slice(-20);group=null;pending=null;save();render();
 }
 function groups(s){
  const all=[];
  for(const x of s.log){
   const last=all.at(-1);
   if(x.seq!=null&&last?.head.seq===x.seq)last.events.push(x);
   else all.push({head:x,events:[]});
  }
  return all;
 }
 const mine=(r,p)=>r.player===p||r.owners?.includes(p);
 function change(r){
  const val=v=>r.unit==='£'?'£'+v:v+(r.unit||'');
  const delta=r.to-r.from;
  const detail=Number.isFinite(delta)?' ('+(delta>0?'+':'−')+val(Math.abs(delta))+')':'';
  return esc((r.player!=null?name(state,r.player)+' ':'')+r.title+' '+val(r.from)+' → '+val(r.to)+detail);
 }
 const changes=rows=>rows?.length?'<ul class="jc-changes">'+rows.map(r=>'<li>'+change(r)+'</li>').join('')+'</ul>':'';
 function rollLine(x){
  const r=x.roll,penalty=Number(r.penalty)||0;
  const status={success:'1~2 성공',failure:'3~4 실패',catastrophe:'5~6 대실패'}[r.result];
  return '<div class="jc-check" data-result="'+esc(r.result)+'"><b>'+esc(r.reason)+'</b> '+
   (penalty?'기본 '+(r.rolls.length+penalty)+'개 − '+penalty+'개 → '+r.rolls.length+'개':'주사위 '+r.rolls.length+'개')+
   '<div>'+r.rolls.map(n=>'<strong class="jc-die '+(n===r.low?'jc-low':'')+'">'+esc(n)+'</strong>').join('')+'</div>'+
   '최저 '+esc(r.low)+'　'+status+(x.retry?'　다시 판정 가능':'')+'</div>';
 }
 function ballotLine(x){
  const counts=new Map();
  for(const b of x.ballots){
   const line=(b.yes?'찬성 ':'반대 ')+(b.cash+b.icons)+'표 ('+
    [b.cash?'금고 £'+b.cash*b.price+'로 '+b.cash+'표':'',b.icons?'투표 아이콘 '+b.icons+'표':''].filter(Boolean).join(', ')+')'+
    (b.beneficiary!=null&&b.beneficiary!==b.player?' [대표 선정 시 '+name(state,b.beneficiary)+'에 합산]':'');
   if(!counts.has(b.player))counts.set(b.player,[]);
   counts.get(b.player).push(line);
  }
  return '<div class="jc-ballots">'+[...counts].map(([p,list])=>esc(name(state,p)+' '+list.join(' → '))).join('<br>')+'</div>';
 }
 function eventLine(x){
  if(x.kind==='roll')return rollLine(x);
  if(x.kind==='loss'||x.kind==='rout')return esc(name(state,x.player)+' 장교 '+(x.kind==='loss'?'손실':'패주')+' 판정　눈 '+x.die+' → '+(x.die===6?'공급처로 복귀':'생존'));
  const data=x.kind==='law'&&x.ballots?.length?ballotLine(x):'';
  const who=x.player!=null&&x.player!==x.actor?'<b>'+esc(name(state,x.player))+'</b> ':'';
  return data+who+fragments(x.seq==null?guide.describeLog(x.text):x.text,ownedPieces);
 }
 const simple=x=>'<div class="jc-event">'+eventLine(x)+'</div>';
 function records(){
  const out=[facts([['시나리오',scenarioName(D.scenarios[state.scenario])],['시드',state.seed]])];
  let round,phase;
  for(const {head:h,events} of groups(state).reverse()){
   if(round!==h.turn){round=h.turn;phase=null;out.push('<h3 class="jc-round">'+esc(round)+'라운드</h3>')}
   if(phase!==h.phase){phase=h.phase;out.push('<h4>'+esc(phaseName(phase))+'</h4>')}
   const actor=h.actor??h.player;
   out.push('<article class="jc-log" data-seq="'+(Number(h.seq)||0)+'">'+
    (actor!=null?'<b>'+esc(name(state,actor))+'</b> ':'')+
    (isHead(h)?fragments(h.text):eventLine(h))+events.map(simple).join('')+'</article>');
  }
  return '<section id="jc-log">'+out.join('')+'</section>';
 }
 function bigEvents(list){
  const events=list.flatMap(g=>g.events).filter(important);
  if(!events.length)return '';
  return '<h3>주요 사건</h3><ol class="jc-major">'+events.map(x=>'<li>'+eventLine(x)+'</li>').join('')+'</ol>';
 }
 function familyRows(list){
  const rows=[];
  for(const g of list){
   const last=rows.at(-1),h=g.head;
   if(last&&h.seq===last.at(-1).head.seq+1&&h.type===last[0].head.type&&h.phase===last[0].head.phase&&h.turn===last[0].head.turn)last.push(g);
   else rows.push([g]);
  }
  return rows.map(row=>{
   const h=row[0].head;
   const title=row.length===1?'':(h.type==='allocate'?'자금 할당 ':h.text.split(' · ')[0]+' ')+row.length+'회　';
   const content=row.map(({head,events})=>{
    if(head.type==='allocate'&&events.length===1)return eventLine(events[0]);
    const result=events.map(eventLine).join(' / ');
    return fragments(head.text)+(result?' → '+result:'');
   }).join('　/　');
   return '<div class="jc-action" data-count="'+row.length+'"><span>'+esc(phaseName(h.phase))+'</span> '+esc(title)+content+'</div>';
  }).join('');
 }
 function elections(list){
  const rows=new Map();
  for(const x of list){
   if(!['nomination','election'].includes(x.kind))continue;
   const key=x.election+'-'+x.round;
   if(!rows.has(key))rows.set(key,{...x,votes:[]});
   const r=rows.get(key);
   if(x.kind==='election'){r.votes.push(name(state,x.player)+(x.yes?' ✓'+x.count+'주':' ✗'));r.support=x.support}
  }
  return [...rows.values()].map(r=>{
   const votes=r.votes.length?r.votes.join('　'):'투표 전';
   const active=state.q.some(t=>t.op==='electionVote'&&t.parent===r.election)&&[...rows.values()].at(-1)===r;
   const result=r.support>=r.needed?'선출':active?'투표 중':'미달';
   return '<div>'+esc(r.round+'차 '+name(state,r.candidate)+' ('+family(state,r.candidate).replace(/ 가문$/,'')+')　'+(r.support||0)+'주 / 필요 '+r.needed+'주　'+result)+'<br>'+esc(votes)+'</div>';
  }).join('');
 }
 function marks(list){
  const events=list.flatMap(g=>g.events).filter(important);
  const found={};
  for(const [i,e]of events.entries()){
   if(e.order)found[e.order]=i+1;
   if(e.region)found[e.region]=i+1;
  }
  for(const {head,events:ev}of list)for(const r of head.changes.filter(c=>c.order)){
   if(!found[r.order])found[r.order]=found[od(r.order)?.region]||events.indexOf(ev.find(important))+1;
  }
  return found;
 }
 function summary(list,p,ai){
  const own=list.filter(g=>g.head.actor===p);
  const first=list[0].head,where=[...list.flatMap(g=>[g.head,...g.events]),state];
  const route=where.map(x=>phaseName(x.phase)).filter((x,i,xs)=>!i||x!==xs[i-1]);
  let html='<div class="jc-route">'+esc(first.turn+'라운드'+(first.turn!==state.turn?' → '+state.turn+'라운드':'')+'　'+route.join(' → '))+
   '<br><b>'+esc(state.result?'최종 점수':'내 차례　'+state.prompt?.title)+'</b></div>';
  const personalLine=g=>'<div class="jc-my">'+fragments(g.head.text)+g.events.filter(x=>!important(x)).map(simple).join('')+'</div>';
  if(own.length)html+='<h3>내 선택 결과</h3>'+personalLine(own.at(-1));
  html+=bigEvents(list);
  if(own.length>1)html+='<details open class="jc-family"><summary>앞선 내 선택 '+(own.length-1)+'회</summary>'+own.slice(0,-1).map(personalLine).join('')+'</details>';
  const electionIds=new Set(list.flatMap(g=>g.events).map(e=>e.election).filter(x=>x!=null));
  if(electionIds.size)html+='<h3>의장 선출</h3>'+elections(state.log.filter(x=>electionIds.has(x.election)));
  const numbers=own.flatMap(g=>g.head.changes);
  if(numbers.length)html+='<h3>내 선택으로 생긴 변화</h3>'+changes(numbers);
  for(const q of state.players){
   if(q.id===p)continue;
   const family=list.filter(g=>g.head.actor===q.id);
   if(family.length)html+='<details open class="jc-family" data-ai="'+q.isAI+'"><summary>'+esc(q.name)+'　'+family.length+'회</summary>'+familyRows(family)+'</details>';
  }
  const personal=list.filter(g=>g.head.actor!==p).flatMap(g=>g.head.changes.filter(r=>mine(r,p)));
  if(personal.length)html+='<h3>내 가문에 생긴 변화</h3>'+changes(personal);
  const map=list.flatMap(g=>g.head.changes.filter(r=>r.order));
  if(map.length)html+='<h3>무역 거점 변화</h3>'+changes(map);
  return '<div id="jc-recap" data-ai="'+ai+'">'+html+'</div><div class="jc-decide">'+
   (undo.length?'<button data-rewind>↶ 되돌리기</button>':'')+
   (ai?'<button data-recap-log>진행 기록 전체 보기</button>':'')+'<button data-ack autofocus class="primary">확인</button></div>';
 }
 let reading=null;
 function acknowledge(){
  if(!reading)return;
  const {s,p,list}=reading;reading=null;
  if(s!==state)return;
  state.seenSeq[p]=list.at(-1).head.seq;
  (state.markedOrders??={})[p]=marks(list);
  save();paintMap();
 }
 function finale(){
  const p=state.lastHuman;
  if(lesson||p==null)return '';
  const list=groups(state).filter(g=>isHead(g.head)&&g.head.seq>(state.seenSeq?.[p]??state.actionSeq));
  if(!list.length)return '';
  return '<section class="jc-final"><h3>마지막 선택부터 게임 종료까지</h3>'+bigEvents(list)+
   changes(list.flatMap(g=>g.head.changes.filter(c=>mine(c,p))))+
   '<button data-panel="records">진행 기록 전체 보기</button></section>';
 }
 function present(){
  if(!started||lesson||state.result||local.locked||!canPlay()||document.querySelector('dialog[open]'))return;
  const p=state.current,seen=state.seenSeq?.[p]??state.actionSeq;
  const list=groups(state).filter(g=>isHead(g.head)&&g.head.seq>seen);
  if(!list.length)return;
  const ai=list.some(g=>g.head.ai),latest=list.at(-1);
  if(!ai&&!(latest.head.actor===p&&latest.events.some(important)))return;
  reading={s:state,p,list};
  showPanel('recap',{html:summary(list,p,ai),title:ai?'내 차례까지 진행 요약':'선택 결과'});
 }
 function paintMap(){
  if(lesson||local.locked)return;
  const marked=state.markedOrders?.[me().id]||{};
  for(const b of $('map').querySelectorAll('button[data-order],button[data-region]')){
   const n=marked[b.dataset.order||b.dataset.region];
   if(n!=null)b.dataset.recent=n||'✓';else delete b.dataset.recent;
  }
 }
 function allocationGuide(){
  if(lesson||state.q[0]?.op!=='chair'||!canPlay())return '';
  const rows=Object.keys(state.treasuries).map(id=>{
   const i=id.startsWith('pres')?Number(id.slice(-1)):null;
   const who=E.owner(state,id==='director'&&state.general?'general':id);
   const need=i!==null?'선박 '+fleet(state,i)+'척, 서기 '+writers(state,i).length+'명':
    id==='shipping'?'미편성 선박 '+state.ships.filter(x=>x.kind==='player'&&x.loc==='yard'&&state.assets.some(a=>a.id===x.yard&&a.owner!=null)).length+'척':
     state.general?'회사 지배 지역 '+state.regions.filter(x=>x.pres!=null).length+'곳':'폐쇄 거점 '+state.orders.filter(x=>x.closed).length+'곳';
   return '<div><b>'+esc(label(state,id))+'</b><span>'+esc(name(state,who))+'</span><span>'+esc(need)+'</span></div>';
  });
  return '<details id="jc-policy-board" class="jc-funding-guide" open><summary>직책 보유자와 현재 상황 <span>지도 보기</span></summary>'+rows.join('')+'</details>';
 }
 function funds(){
  const t=state.q[0];
  return state.funding?.id===t.id?state.funding.amounts:{};
 }
 function remaining(){return state.balance-Object.values(funds()).reduce((n,v)=>n+v,0)}
 function funding(){
  const available=remaining(),t=state.q[0],borrow=actions.findIndex(a=>a.type==='borrow');
  const rows=Object.entries(state.treasuries).map(([id,current])=>{
   const n=funds()[id]||0,who=label(state,id);
   const adjust=(step,title,sign)=>'<button data-fund="'+id+'" data-step-by="'+step+'" aria-label="'+esc(who+' '+title)+'" '+((step>0?!available:!n)?'disabled':'')+'>'+sign+'</button>';
   return '<div class="jc-fund-row"><b>'+esc(who)+'</b><span>£'+current+'</span>'+adjust(-1,'1파운드 빼기','−')+'<strong>£'+n+'</strong>'+adjust(1,'1파운드 더하기','＋')+
    adjust(available||1,'남은 자금 모두 할당','전액')+'</div>';
  }).join('');
  return '<section id="jc-funds"><div class="jc-budget"><b>남은 회사 자금 £'+available+'</b> / £'+state.balance+'</div>'+
   (borrow<0?'<div>부채 8칸　추가 차입 불가</div>':'<button data-action="'+borrow+'">부채 1 추가　'+state.debt+' → '+(state.debt+1)+'칸　회사 자금 £'+state.balance+' → £'+(state.balance+5)+(t.borrowed>=3?'　주주 과반 동의 필요':'')+'</button>')+
   '<div class="jc-fund-row jc-fund-head"><span>직책</span><span>금고</span><span>이번에 줄 금액</span></div>'+rows+
   '<button data-allocate class="primary" '+(available!==0?'disabled':'')+'>할당 확정</button></section>';
 }
 function banner(list){
  const last=list.at(-1);
  if(!last||!isHead(last.head))return '';
  const ai=person(state.current).isAI,own=list.findLast(g=>g.head.actor===me().id);
  const strip=g=>{
   const h=g.head,first=g.events.find(important)||g.events[0];
   const detail=first?first.text:h.text;
   return '<div><strong>'+esc(name(state,h.actor))+'</strong> '+fragments(detail)+(h.changes[0]?'　'+change(h.changes[0]):'')+'</div>';
  };
  let content='';
  if(ai){
   const count=list.slice(list.findLastIndex(g=>isHead(g.head)&&!g.head.ai)+1).filter(g=>g.head.ai).length;
   if(own&&own.head.seq>(state.seenSeq?.[me().id]||0))content+=strip(own);
   if(count)content+='<div>AI '+count+'번째 행동　'+esc(name(state,last.head.actor))+'　'+fragments(last.events[0]?.text||last.head.text)+'</div>';
  }else if(last.head.actor===state.current)content=strip(last);
  if(!content)return '';
  return '<div class="jc-strip"><button data-latest class="jc-recent">'+content+'</button>'+(undo.length?'<button data-rewind>↶ 되돌리기</button>':'')+'</div>';
 }
 function dock(t,box){
  const context=$('jc-context'),path=$('choice-path');
  const chairman=!lesson&&canPlay()&&!state.result&&t?.op==='chair';
  $('dock').classList.toggle('jc-finance',chairman);
  const area=$('jc-outcome');
  area.innerHTML='';
  if(lesson||local.locked||state.result)return false;
  const list=groups(state),last=list.at(-1)?.head;
  area.innerHTML=banner(list);
  if(!canPlay()){
   box.innerHTML='<div class="jc-progress">'+esc(person(state.current).name)+'의 차례　'+fragments(state.prompt.title)+(settings.paused?'　일시 정지':'')+'</div>';
   return true;
  }
  if(last&&isHead(last)&&last.task===t.id&&last.actor===state.current&&last.op===t.op)$('prompt').innerHTML=fragments(state.prompt.title)+'　'+((last.repeat||1)+1)+'번째 결정';
  if(t.op==='fillTrade')context.insertAdjacentHTML('beforeend','<span data-info="left">남은 해결 '+(t.limit-t.filled.length)+'곳　수익 누계 £'+t.generated+'</span>');
  if(['election','electionVote','electionFallback'].includes(t.op)){
   const rows=elections(state.log.filter(x=>x.election===(t.parent??t.id)&&x.turn===state.turn));
   if(rows)context.insertAdjacentHTML('beforeend','<div id="jc-election">'+rows+'</div>');
   const table=$('jc-election');if(table)table.scrollTop=table.scrollHeight;
  }
  if(chairman){
   $('prompt').textContent='의장 자금 할당';context.innerHTML='';path.innerHTML='';box.innerHTML=funding();return true;
  }
  return false;
 }
 function control(b){
  if(b.hasAttribute('data-latest')){showPanel('records');return true}
  if(b.hasAttribute('data-rewind')){
   reading=null;undoChoice();return true;
  }
  if(b.hasAttribute('data-ack')||b.hasAttribute('data-recap-log')){
   const first=reading?.list[0].head.seq;
   acknowledge();$('panel').close();
   if(b.hasAttribute('data-recap-log')){
    showPanel('records');
    const rows=[...document.querySelectorAll('#jc-log [data-seq]')].filter(x=>Number(x.dataset.seq)>=first);
    rows.forEach(x=>x.classList.add('jc-unread'));
    rows[0]?.scrollIntoView({block:'nearest'});
   }
   return true;
  }
  if(b.dataset.fund){
   const id=b.dataset.fund,n=(funds()[id]||0)+Number(b.dataset.stepBy);
   if(n>=0&&Number(b.dataset.stepBy)<=remaining()){
    state.funding={id:state.q[0].id,amounts:{...funds(),[id]:n}};
    $('choices').innerHTML=funding();save();
   }
   return true;
  }
  if(b.hasAttribute('data-allocate')){
   if(remaining()===0)select({type:'fund',title:'회사 자금 할당',amounts:funds()});
   return true;
  }
  return false;
 }
 $('choice-path').insertAdjacentHTML('beforebegin','<div id="jc-outcome" aria-live="polite"></div>');
 $('panel').addEventListener('cancel',()=>{if(reading)acknowledge()});
 return {finale,allocationGuide,select,needsConfirm,confirmHtml,commit:recordAction,propose,records,control,present,paintMap,dock,balanceHint};
})();
