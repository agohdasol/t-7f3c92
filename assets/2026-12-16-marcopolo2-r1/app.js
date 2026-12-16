(function(){
'use strict';
const G=window.MarcoPolo2,D=window.MP2Data,A=window.MarcoPolo2AI,M=window.MP2Map;
const {fmt,chars,goals,seals,cities,contracts}=D;
const app=document.getElementById('app'),dlg=document.getElementById('detail');
const storage=window.SoloStorage||localStorage,format='marcopolo2-save-v1';
let s=null,history=[],list=[],timer,paused=false,speed=430,error='',group='',slot='',selected=null,tab='map',expanded=false,highlight=null,filterDie=0;
const wide=matchMedia('(min-width:1050px)');
const btn=(op,t,cls='',extra='')=>'<button type="button" data-op="'+op+'" class="'+cls+'" '+extra+'>'+t+'</button>';
const action=(i,t,cls='')=>btn('pick',t,cls,'data-pick="'+i+'"');
const uniq=a=>[...new Set(a)];
const name=i=>cities[i].name;
const me=()=>s.players[0];
const points=p=>s.result?s.result.scores.find(x=>x.id===p.id).total:p.score;
const human=()=>!s.result&&s.current===0;
const q=()=>s.queue[0];
const listIds=()=>list.map((_,i)=>i);
const die=(d,id=0)=>'<span class="die" style="--color:'+(d<0?'#142026':M.colors[id]||'#a9b2ae')+';color:'+(d<0?'white':'#102326')+'" aria-label="'+G.dieLabel(d)+'">'+Array.from({length:9},(_,i)=>'<i class="'+(['','4','08','048','0268','02468','023568'][Math.abs(d)].includes(i)?'pip':'')+'"></i>').join('')+'</span>';
const dice=(a,id=0)=>a.map(d=>die(d,id)).join('');
const resource=(p,short=false)=>'<div class="resources">'+D.resources.map((k,i)=>'<span><i class="res r'+i+'"></i>'+D.names[k]+' <b>'+p.goods[k]+'</b></span>').join('')+'</div>';
function save(){
 try{storage.setItem(format,JSON.stringify({format,state:s,history:history.slice(-16),speed}));error=''}
 catch{error='저장하지 못했습니다. 기기의 저장 공간을 확인해 주세요.'}
}
function reset(){
 group=slot='';highlight=selected=null;expanded=false;filterDie=0;tab='map';
}
function start(){
 const form=document.getElementById('mp-setup');
 const count=Number(form.players.value);
 if(s&&!s.result&&!confirm('진행 중인 마르코 폴로 2 게임을 새 게임으로 교체할까요?'))return;
 speed=+form.speed.value;
 s=G.setup({count,first:form.first.checked?Math.floor(Math.random()*count):0,variant:form.variant.checked});
 history=[];paused=false;reset();close();save();render();
}
function show(title,body){
 clearTimeout(timer);dlg.innerHTML='<header><h2>'+title+'</h2>'+btn('close','닫기','','data-close')+'</header><div class="modal-body">'+body+'</div>';
 if(!dlg.open)dlg.showModal();dlg.scrollTop=0;
}
function close(){if(dlg.open)dlg.close()}
function setup(){
 const form='<div class="opening"><div class="arches"><span>絲</span><span>路</span></div><div class="eyebrow">MARCO POLO Ⅱ　/　실크로드</div>'+
 '<h1>마르코 폴로 2</h1><h2>칸의 부름</h2><p>베이징에서 서쪽으로 떠나는 다섯 라운드.<br>길드 인장을 모으고 교역소를 세워 계약을 완수하세요.</p></div>'+
 '<form id="mp-setup"><fieldset><legend>플레이어 수 · 나와 AI</legend>'+
 [2,3,4].map(n=>'<label><input type="radio" name="players" value="'+n+'" '+((s?.players.length||3)===n?'checked':'')+'><span>'+n+'인</span></label>').join('')+'</fieldset>'+
 '<label class="setting">AI 진행 속도<select name="speed">'+[[850,'천천히'],[430,'보통'],[100,'빠르게']].map(([v,l])=>'<option value="'+v+'" '+(speed===v?'selected':'')+'>'+l+'</option>').join('')+'</select></label>'+
 '<label class="setting"><input type="checkbox" name="first">선 플레이어 무작위</label>'+
 '<label class="setting"><input type="checkbox" name="variant" '+(s?.variant?'checked':'')+'>검은 주사위 미리 굴리기</label>'+
 btn('start','여정 시작　→','primary start')+(!s?btn('rules','플레이 방법','flat start'):'')+'</form>';
 if(s)show('새 게임',form);
 else app.innerHTML='<main class="intro"><div class="welcome">'+form+(error?'<p class="warning">'+error+'</p>':'')+'</div></main>';
}
function schedule(){
 clearTimeout(timer);
 if(s&&!paused&&!s.result&&!dlg.open&&s.current!==0)timer=setTimeout(()=>pick(A.recommend(s,list)),speed);
}
function pick(i){
 if(!list[i])return;
 const before=s,own=human();
 s=G.act(s,i,list);
 if(own){history.push(before);if(history.length>16)history.shift()}
 close();reset();expanded=human()&&['goal','character'].includes(q()?.kind);save();render();
 if(s.result)results();
}
function contract(id,canAct=false){
 const c=contracts[id],p=me(),available=G.contractCosts(p,id).some(cost=>G.payments(p,cost).length);
 const idx=canAct&&human()?list.findIndex(a=>a.slot==='complete'&&a.id===id):-1;
 const cost=Object.entries(c.cost).map(([k,n])=>{
  const count=k==='anyGood'?D.goods.reduce((v,x)=>v+p.goods[x],0):p.goods[k]+(k==='camel'?Math.max(0,p.goods.jade-(c.cost.jade||0)):0);
  return '<span class="'+(count<n?'missing':'')+'">'+D.names[k]+' '+n+'</span>';
 }).join(' · ');
 return '<div class="panel '+(available?'possible':'')+'"><div class="line"><strong>'+G.contractName(id)+'</strong><b class="gold">'+c.reward.points+'점</b>'+
   (idx>=0?btn('finish','완료','mini primary','data-value="'+id+'"'):'')+'</div><div>'+cost+'</div>'+
   '<div class="gain">→ '+fmt(c.reward)+'</div></div>';
}
function goalCard(i,p){
 const g=goals[i];
 return '<div class="panel"><strong>목표 '+(i+1)+'</strong><p>'+g.shields.map(sh=>'<span class="'+(p.posts.some(c=>cities[c].shield===sh)?'gain':'')+'">'+sh+' +1</span>').join(' · ')+
 '</p>'+g.shields.map(sh=>cities.filter(c=>c.shield===sh).map(c=>c.name).join('·')).join(' / ')+
 '<div class="gold">'+g.pts.map((n,j)=>n?seals[j].name+' '+n+'점':'').filter(Boolean).join(' · ')+'</div></div>';
}
function personal(p){
 const own=p.id===0,hero=chars[p.character],objective=goals[p.goal],final=s.result;
 return '<section class="personal"><div class="line"><h3 style="color:'+M.colors[p.id]+'">'+p.name+' · '+points(p)+'점</h3><b>교역소 '+p.posts.length+'/11</b></div>'+
 (own?'':resource(p))+'<div class="line"><span>'+p.pos.map(name).join(' · ')+'</span><span>'+dice(G.hand(p),p.id)+'</span></div>'+
 (hero?'<details open><summary>'+hero.name+'</summary><p>'+hero.text+'</p></details>':'')+
 '<h4>계약 · 완료 '+p.completed.length+'장</h4>'+p.active.map(i=>contract(i,own)).join('')+
 (p.active.length?'':'<small>진행 중인 계약이 없습니다.</small>')+
 (objective&&(own||final)?goalCard(p.goal,p):'')+
 (objective&&own&&!final?'<details><summary>현재 기준 예상 점수 · '+G.score(s,p).total+'점</summary>'+Object.entries(G.score(s,p).breakdown).map(([k,v])=>k+' '+v).join(' / ')+'</details>':'')+
 '<h4>길드 인장</h4>'+seals.map(g=>{
   const st=p.seals[g.id],idx=own&&human()?list.findIndex(a=>a.seal===g.id&&a.slot==='improve'):-1;
   return '<div class="seal"><div class="line"><b>'+g.name+'</b><span class="'+(st?'gain':'muted')+'">'+['미보유','기본','개량 완료'][st]+'</span>'+
    (idx>=0?action(idx,'개량','mini'):'')+'</div><small>'+(st===2?'매 라운드 ':fmt(g.cost)+' → ')+fmt(g.gain)+(g.id===0?' · 방패 +1':'')+'</small></div>';
 }).join('')+'<h4>교역소</h4><p>'+ (p.posts.map(c=>name(c)+'('+cities[c].shield+')').join(' · ')||'아직 없습니다.')+'</p>'+
 (p.tiles.length?'<h4>전초 기지</h4>'+p.tiles.map(i=>fmt(D.outposts[i])).join(' / '):'')+
 (p.completed.length?'<details><summary>완료한 계약</summary>'+p.completed.map(i=>contract(i)).join('')+'</details>':'')+'</section>';
}
function pathCost(e){
 return [e.seal?seals[e.seal].name+' 인장':'',fmt(e.cost)].filter(Boolean).join(' · ')||'무료';
}
function benefits(c){
 const t=D.special[c];
 return [cities[c].shield?cities[c].shield+' 방패':'',G.postBonus(s,c)?'선착순 '+fmt(G.postBonus(s,c)):'',
  G.marker(s,c)?'수입 '+fmt(G.marker(s,c)):'',s.market[c]?'계약 1장':'',
  D.cardTowns.includes(c)?'도시 카드 '+(c===11?'2장':'1장'):'',t?'특수 행동 '+fmt(t.gain):''].filter(Boolean).join(' / ');
}
function townInfo(c){
 const t=D.special[c],owners=s.players.filter(p=>p.posts.includes(c)).map(p=>p.name);
 return '<h3>'+name(c)+' '+(goals[me().goal]?.shields.includes(cities[c].shield)?'✦ 내 목표':'')+'</h3><p>'+benefits(c)+'</p>'+
 (owners.length?'<p>교역소 · '+owners.join(', ')+'</p>':'')+
 (t?'<p>'+seals[t.seal].name+' 개량 시 '+fmt(seals[t.seal].gain)+' 추가 · 눈 '+t.min+' 이상이면 추가분 2배</p>':'')+
 (s.market[c]||[]).map(i=>contract(i)).join('')+
 s.cards.filter(x=>x.city===c&&c).map(x=>'<div class="panel">도시 카드 '+x.id+' · '+D.cardText[x.id]+'</div>').join('')+
 '<h4>연결된 길 · 기본 비용</h4>'+G.graph[c].map(e=>btn('road',name(e.to)+'　'+pathCost(e),'route','data-value="'+e.to+'"')).join('');
}
function board(){
 function spot(k,hint,desc){
   const available=human()&&list.some(a=>a.slot===k),taken=G.at(s,k);
   return btn('slot','<div class="line"><strong>'+G.slotName(k,s)+'</strong><span>'+taken.map(a=>dice(a.dice,a.id)).join('')+'</span></div>'+
    '<small>'+hint+'</small>'+(desc?'<div>'+desc+'</div>':''),available?'spot available':'spot','data-slot="'+k+'" '+(available?'':'disabled'));
 }
 return '<section class="board"><h3>행동판</h3><p>밝은 테두리는 사용 가능한 칸입니다. 파란 칸이 점유되면 가장 낮은 눈만큼 동전을 냅니다.</p>'+
 [0,1,2,3].map(i=>spot('book'+i,'파란 칸 · 눈 '+[1,3,5,5][i]+' 이상',G.offers(s,i).map((x,j)=>'<div>'+(j>=2?'옥 '+(j-1)+' → ':'')+fmt(x)+'</div>').join(''))).join('')+
 spot('khan',G.at(s,'khan').length+'/4 · 눈 '+Math.abs(G.at(s,'khan').at(-1)?.dice[0]||1)+' 이상','동전 4 · 낙타 2')+
 spot('guild','파란 칸 · 주사위 '+(me().character===2?1:2)+'개','농부 1+ · 향신료상 2+ · 재단사 3+ · 보석상 4+')+
 [1,2,3].map(n=>spot('trip'+n,'파란 칸 · 주사위 '+n+'개',['','동전 2 · 1칸','최대 3칸','최대 6칸 · 경유지 교역소'][n])).join('')+
 spot('contracts','파란 칸 · 주사위 1개','계약 1~2장 · 동전 3')+
 '<h4>특수 도시 · 교역소 필요</h4>'+Object.entries(D.special).map(([c,t])=>spot('special'+c,fmt(t.gain),seals[t.seal].name+' 개량 · 눈 '+t.min+' 이상 2배')).join('')+
 '<h4>도시 카드</h4>'+s.cards.map((x,i)=>spot('card'+i,x.city?'교역소 필요':'공용',D.cardText[x.id])).join('')+
 '<h4>검은 주사위 '+s.black.length+'개</h4>'+(s.variant?dice(s.black.map(v=>-v)):'낙타 3마리로 차례당 1개 구입')+
 (s.round<5?'<details><summary>다음 라운드의 제안</summary>'+[0,1,2].map(i=>'<p>'+G.slots['book'+i]+' · '+G.offers(s,i,s.round+1).slice(2).map(fmt).join(' / ')+'</p>').join('')+'</details>':'')+
 '<h4>도시별 계약</h4>'+D.markets.map(c=>'<h4>'+name(c)+(me().posts.includes(c)?' · 내 교역소':'')+'</h4>'+s.market[c].map(i=>contract(i)).join('')).join('')+'</section>';
}
function allChoices(ids=listIds()){
 show('전체보기 · '+ids.length+'개','<div class="choices full">'+ids.map(i=>choice(i,true)).join('')+'</div>');
}
function choice(i,full=false){
 const a=list[i],hero=a.kind==='character',goal=a.kind==='goal';
 const pay=a.cost&&fmt(a.cost),reward=fmt(a.gift);
 const diceInfo=a.dice?'<span>'+dice(a.dice)+'</span>':'';
 let desc=a.desc&&a.desc!==a.title?a.desc:'';
 if(a.seal!=null)desc=(!desc?'':desc+' · ')+(a.slot==='improve'?'매 라운드 '+reward:'개량 비용 '+fmt(seals[a.seal].cost));
 const extra=a.paths&&selected==null?G.destinations(a.paths).map(c=>!me().posts.includes(c)&&benefits(c)).filter(Boolean).join(' / '):'';
 return action(i,((full||a.paths&&slot===''&&selected!=null)&&a.slot?'<small>'+G.slotName(a.slot,s)+'</small>':'')+
 '<div class="line"><b>'+a.title+'</b>'+diceInfo+'</div>'+
 (pay?'<strong class="cost">지불 '+pay+(a.fee?' (점유 '+a.fee+' 포함)':'')+'</strong>':'')+
 (goal?goalCard(a.v,me()):desc?'<small>'+desc+'</small>':'')+
 (extra?'<small class="gain">'+extra+'</small>':'')+
 (reward&&a.title!==reward&&a.slot!=='improve'&&!desc.includes(reward)?'<small class="gain">→ '+reward+'</small>':''),
 'choice '+(hero||goal?'draft ':'')+(a.kind==='end'?'finish ':'')+(highlight===i?'chosen':''));
}
function filtered(){
 return listIds().filter(i=>{
   const a=list[i];
   return (!group||a.group===group)&&(!slot||a.slot===slot)&&(!filterDie||a.dice?.includes(filterDie)||a.v===filterDie&&['reroll','change'].includes(a.slot))
     &&(selected==null||!a.paths||G.destinations(a.paths).includes(selected));
 });
}
function category(g,ids){
 const a=list[ids[0]],description={
  '책':'상품 · 옥 · 동전','길드 인장':'인장 1개와 옥','여행':uniq(ids.flatMap(i=>list[i].paths?G.destinations(list[i].paths):[])).length+'곳 이동 가능',
  '계약':'1~2장 · 동전 3','도시 카드':'공용 또는 내 도시','돈주머니':'동전 3 / 낙타 2 / 옥 1','주사위 조정':'낙타 1~2',
  '특수 도시':'기본 보상 · 개량 인장','검은 주사위':'낙타 3','칸의 호의':'동전 4 · 낙타 2'
 }[g];
 if(a.kind==='end')return choice(ids[0]);
 return btn('group','<b>'+g+'</b><small>'+(description||a.title)+'</small>','choice category '+(a.kind==='bonus'?'bonus':''),'data-value="'+g+'"');
}
function choices(){
 if(s.result)return btn('result','최종 점수 보기','primary')+btn('new','새 게임');
 if(!human())return '<p>'+(paused?'AI 일시 정지 중':s.players[s.current].name+' 선택 중…')+'</p>'+btn('pause',paused?'계속 진행':'일시 정지');
 const ids=filtered(),groups=uniq(ids.map(i=>list[i].group));
 if(highlight!=null)return choice(highlight,true)+btn('back','추천 닫기');
 if(!group&&!q()&&ids.length>3&&groups.length>1)return groups.map(g=>category(g,ids.filter(i=>list[i].group===g))).join('');
 const slots=uniq(ids.map(i=>list[i].slot));
 if(selected==null&&!slot&&slots.length>1&&ids.length>3)return slots.map(k=>{
   const l=ids.filter(i=>list[i].slot===k).map(i=>list[i]);
   return btn('slot','<b>'+G.slotName(k,s)+'</b><small>'+(l[0].paths?'주사위 '+l[0].level+'개 · '+uniq(l.flatMap(a=>G.destinations(a.paths))).length+'곳':l[0].title)+'</small>','choice','data-slot="'+k+'"');
 }).join('');
 return ids.map(i=>choice(i,!group&&!q())).join('')||btn('back','이전 선택으로');
}
const tabs={map:'지도',board:'행동판',personal:'내 판',others:'상대',more:'규칙·기록'};
function render(){
 clearTimeout(timer);
 if(!s){setup();return}
 list=G.legal(s);
 const p=me(),wait=q(),moving=human()&&(group==='여행'||wait?.kind==='move'||list[highlight]?.paths);
 const allRoutes=moving?list.filter(a=>a.paths&&(!slot||slot===a.slot)&&(!filterDie||a.dice?.includes(filterDie))):[];
 const possible=uniq(allRoutes.flatMap(a=>G.destinations(a.paths)));
 const preview=list[highlight]?.paths||allRoutes.find(a=>G.destinations(a.paths).includes(selected))?.paths||[];
 const city=selected??p.pos[0];
 const title=s.result?'게임 종료':!human()?s.players[s.current].name+'의 차례':highlight!=null?'AI 추천 · 선택하면 실행':
  wait?G.pendingTitles[wait.kind]:slot?G.slotName(slot,s):group|| (filterDie?G.dieLabel(filterDie)+' 행동':s.used?'보너스 행동 또는 차례 종료':'행동 선택');
 const prompt=!human()?'':wait?.kind==='freeContract'?name(wait.city):wait?.kind==='pay'?wait.action.title:wait?.kind==='move'?'최대 '+wait.max+'칸':wait?.kind==='comp'?'합 '+(15-wait.n)+' · 보상 '+wait.n:wait?.kind==='take'?'받는 계약 '+wait.ids.join(' · '):'';
 const ownDice=G.hand(p).map(d=>btn('die',die(d),'die-btn '+(filterDie===d?'picked':''),'data-value="'+d+'" aria-label="'+G.dieLabel(d)+' 선택" '+(human()&&!wait?'':'disabled'))).join('');
 const seat=s.players.map(h=>btn('seat','<b style="color:'+M.colors[h.id]+'">'+(s.first===h.id?'♛ ':'')+h.name+'</b> '+points(h)+'점 <span>⚄ '+h.dice.length+'</span>','seat '+(s.current===h.id?'turn':''),'data-value="'+h.id+'"')).join('');
 const card='<section class="geo"><div class="map-key"><span>'+(moving?'밝은 도시를 눌러 경로 확인':'● 말　⌂ 교역소　✦ 목표　○ 오아시스')+'</span>'+btn('towns','도시 목록','flat mini')+'</div>'+
  M.map(s,possible,selected,preview)+
  '<div class="location">'+btn('town','<strong>'+name(city)+' ⓘ</strong>　'+(benefits(city)||'연결된 길과 비용 보기'),'flat','data-value="'+city+'"')+'</div></section>';
 const others='<div class="opponents">'+s.players.slice(1).map(h=>personal(h)).join('')+'</div>';
 const panels=wide.matches?'<aside>'+personal(p)+'</aside>'+card+'<aside>'+board()+'</aside>':
  tab==='map'?card:'<aside>'+(tab==='personal'?personal(p):tab==='board'?board():others)+'</aside>';
 const head='<header class="top"><div><b>'+(s.result?'종료':s.round+'/5 R　'+s.players[s.current].name)+'</b><small>★ '+points(p)+'　교역소 '+p.posts.length+'/11</small></div>'+
   btn('undo','↶','icon','aria-label="직전 선택 취소" '+(!history.length||s.result?'disabled':''))+
   btn('pause',paused?'▶':'Ⅱ','icon','aria-label="AI 진행 전환"')+btn('hint','✦ 추천','hint',human()?'':'disabled')+
   (wide.matches?btn('rules','규칙')+btn('log','기록')+btn('new','새 게임'):'')+'</header>'+
   '<div class="status">'+resource(p)+'<div class="seats">'+seat+'</div></div>';
 const sub=!!(group||slot||filterDie||selected!=null||highlight!=null);
 const dock='<section class="mp-tray"><div class="tools">'+(sub?btn('back','‹','icon','aria-label="이전 선택"'):'')+
  '<strong>'+title+(prompt?' · '+prompt:'')+'</strong>'+
  (human()?btn('expand',expanded?'접기':'펼치기','flat')+btn('all','전체보기','accent'):'')+'</div>'+
  '<div class="choices '+(wait&&human()?'pending':'')+'">'+choices()+'</div></section>';
 app.innerHTML='<main class="game '+(expanded?'expanded':'')+'">'+head+'<div class="workspace">'+panels+'</div>'+
 '<div class="hand"><div class="held">'+ownDice+'</div>'+btn('log',error||s.log[0]||'계약과 길드 인장을 확인하세요.','flat last '+(error?'warning':''))+'</div>'+dock+
 '<nav>'+Object.keys(tabs).map(t=>btn('tab',tabs[t],tab===t?'active':'','data-value="'+t+'"')).join('')+'</nav></main>';
 schedule();
}
function results(){
 show('최종 점수','<h3>'+s.result.winners.map(i=>s.players[i].name).join(' · ')+' 승리</h3>'+
 s.result.scores.map(h=>'<div class="panel"><h3>'+h.name+' · '+h.total+'점</h3>'+
 Object.entries(h.breakdown).map(([k,v])=>k+' '+v).join(' / ')+' · 낙타 '+h.camel+'</div>').join('')+btn('new','새 게임','primary'));
}
function rules(){
 show('플레이 방법','<h3>다섯 라운드의 교역 여행</h3><p>50점 칸에서 시작합니다. 마지막 플레이어부터 인물을 고르고 비공개 목표 한 장을 남깁니다. 라운드마다 주사위 5개를 굴려 합이 15 미만이면 차이만큼 동전이나 낙타를 가져옵니다.</p>'+
 '<h3>내 차례</h3><p>일반 행동을 한 번 하고 차례를 종료하세요. 앞뒤로 보너스 행동을 여러 번 할 수 있습니다. 주사위를 모두 쓰면 다음 차례를 건너뜁니다. 주사위나 행동 이름을 눌러 가능한 선택을 좁힐 수 있습니다.</p>'+
 '<p>파란 칸이 점유되면 가장 낮은 눈만큼 동전을 더 냅니다. 갈색 칸은 한 자리당 주사위 하나만 받습니다. 같은 색은 한 칸에 한 번만 사용합니다. 검은 주사위는 색 제한에서 제외합니다. 옥 1개로 동전 1개 또는 낙타 1마리를 대신 낼 수 있습니다.</p>'+
 '<h3>일반 행동</h3><p>책으로 상품을 받고 칸의 호의로 동전 4개와 낙타 2마리를 얻습니다. 칸의 호의에는 직전 눈 이상만 놓습니다. 길드 인장은 기본 상태로도 뱃길을 열고 개량하면 즉시, 이후 매 라운드 보상을 줍니다.</p>'+
 '<p>여행 아래칸은 동전 2개와 주사위 1개로 한 칸, 가운데칸은 2개로 최대 세 칸, 위칸은 3개로 최대 여섯 칸입니다. 가장 낮은 눈 이하로 이동하고 길 비용도 냅니다. 도착 도시에는 교역소를 세웁니다. 위칸은 경유지 한 곳에도 세울 수 있습니다. 가장 높은 칸의 마지막 여행자가 다음 라운드를 시작합니다.</p>'+
 '<p>도시를 누르면 길 비용과 보상을 볼 수 있습니다. 계약 도시에서는 교역소를 세울 때 계약 1장을 받을 수 있고, 계약 행동으로 교역소가 있는 도시들에서 1~2장과 동전 3개를 얻습니다. 최대 2장만 보유합니다. 특수 도시와 도시 카드는 교역소를 세운 다음 차례부터 사용합니다. 공용 카드는 누구나 쓸 수 있습니다.</p>'+
 '<h3>보너스 행동</h3><p>계약 완료, 인장 개량, 돈주머니에 주사위 1개 놓기, 낙타 1마리로 다시 굴리기, 2마리로 눈 ±1, 3마리로 검은 주사위 받기(차례당 한 번)가 있습니다.</p>'+
 '<h3>마지막 점수</h3><p>9·10·11번째 교역소는 각각 5·5·10점을 줍니다. 서로 다른 방패에 목표의 일치 방패와 추가 방패를 합칩니다. 방패 1~13개의 점수는 '+D.shieldPoints.slice(1).join(' / ')+'점입니다. 개량 인장 목표, 상품 2개당 1점(옥 포함), 동전 10개당 1점, 완료 계약 1위 8점과 2위 4점(3인 이상)을 더합니다. 동점이면 낙타가 많은 사람이 이깁니다.</p>'+
 '<p>비공식 구현입니다. 일부 구성물 수치는 이미지 판독을 바탕으로 적용했습니다.</p>');
}
function navigate(op,b){
 const v=b.dataset.value;
 switch(op){
 case 'start':return start();
 case 'close':return close();
 case 'new':return setup();
 case 'pick':if(human())pick(+b.dataset.pick);return;
 case 'undo':if(history.length&&!s.result){s=history.pop();paused=false;reset();save()}break;
 case 'pause':paused=!paused;break;
 case 'hint':reset();highlight=A.recommend(s,list);expanded=true;break;
 case 'back':if(highlight!=null)reset();else if(selected!=null)selected=null;else if(slot)slot='';else{group='';filterDie=0;expanded=false}break;
 case 'expand':expanded=!expanded;break;
 case 'all':return allChoices();
 case 'group':group=v;slot='';highlight=selected=null;expanded=group!=='여행';if(group==='여행')tab='map';break;
 case 'slot':slot=b.dataset.slot;group=list.find(a=>a.slot===slot).group;highlight=selected=null;filterDie=0;expanded=group!=='여행';if(!expanded)tab='map';break;
 case 'finish':return allChoices(listIds().filter(i=>list[i].id===+v&&list[i].slot==='complete'));
 case 'die':{const d=+v;const was=filterDie;reset();if(was!==d)filterDie=d;break}
 case 'town':case 'road':return show('도시와 길',townInfo(+v));
 case 'towns':return show('도시 목록',cities.slice(0,16).map(c=>btn('town','<strong>'+c.name+'</strong>　'+benefits(c.id),'route','data-value="'+c.id+'"')).join(''));
 case 'seat':return show(s.players[+v].name+'의 여정',personal(s.players[+v]));
 case 'rules':return rules();
 case 'result':return results();
 case 'tab':
   if(v==='more')return show('규칙과 기록','<div class="options">'+btn('rules','플레이 방법')+btn('log','행동 기록')+btn('towns','도시 목록')+btn('new','새 게임')+'</div>');
   tab=v;expanded=false;break;
 case 'log':return show('행동 기록',s.log.map(x=>'<p>'+x+'</p>').join('')||'아직 기록이 없습니다.');
 default:return;
 }
 render();
}
function cityClick(c){
 const i=+c.dataset.city;
 if(human()&&(group==='여행'||q()?.kind==='move')&&list.some(a=>a.paths&&(!slot||a.slot===slot)&&(!filterDie||a.dice?.includes(filterDie))&&G.destinations(a.paths).includes(i))){
   selected=i;highlight=null;render();
 }else show('도시와 길',townInfo(i));
}
document.addEventListener('click',e=>{
 const city=e.target.closest('[data-city]');if(city)return cityClick(city);
 const b=e.target.closest('[data-op]');if(b&&!b.disabled)navigate(b.dataset.op,b);
});
document.addEventListener('keydown',e=>{if(e.target.matches('[data-city]')&&[' ','Enter'].includes(e.key)){e.preventDefault();cityClick(e.target)}});
dlg.addEventListener('close',schedule);
wide.addEventListener('change',render);
try{
 const x=JSON.parse(storage.getItem(format));
 if(x){
   if(x.format!==format||!G.validate(x.state).ok)throw Error();
   s=x.state;history=(x.history||[]).filter(h=>G.validate(h).ok).slice(-16);speed=x.speed||430;
 }
}catch{error='기존 저장을 읽을 수 없습니다. 새 게임을 시작하면 기존 저장을 교체합니다.'}
window.MarcoPolo2UI={state:()=>s,render};
render();
})();
