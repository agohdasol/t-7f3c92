 let inspectId=null,notices=[],lastSheet='',aligned=null,r4Data={},touchX,peek=null;
 const elBody=()=>q('.six-sheet-body'),nameOf=(ctx,i)=>esc(r4Player(ctx,i)),tabTitle={personal:'내 판',market:'시장',opponents:'상대 비교',records:'기록'};
 const marker4=(ctx,i)=>'<span class="r4-owner" style="--owner:'+sixPalette[i%5]+'"><i>'+sixShapes[i%5]+'</i>'+nameOf(ctx,i)+'</span>';
 const icon4=['★','◈','ϟ','◆','◎','▥'];
 function mountR4(){
  appRoot.classList.add('r4-root');
  q('.six-hud').insertAdjacentHTML('beforeend','<button class="r4-strip" aria-label="모든 플레이어 비교" data-ui-open="opponents"></button>');
  q('.six-main').insertAdjacentHTML('beforeend','<button class="r4-legend" data-legend aria-label="판 범례"></button><button data-ui-open="board" class="r4-back">보드로 돌아가기</button>');
  q('.six-mobile-sheet').insertAdjacentHTML('afterbegin','<div class="r4-pins"></div>');
  const resize=()=>{appRoot.style.setProperty('--rh',Math.round(win.visualViewport?.height||win.innerHeight)+'px');if(mounted)schedule()};
  win.visualViewport?.addEventListener('resize',resize);win.addEventListener('resize',resize);
  appRoot.style.setProperty('--rh',Math.round(win.visualViewport?.height||win.innerHeight)+'px');
  elBody().addEventListener('touchstart',e=>{touchX=e.target.closest('.r4-chips')?e.touches[0].clientX:null},{passive:true});
  elBody().addEventListener('touchend',e=>{if(touchX==null)return;const d=e.changedTouches[0].clientX-touchX;touchX=null;if(Math.abs(d)<36)return;const ids=r4Data.ids;inspectId=ids[(ids.indexOf(inspectId??viewer())+(d<0?1:-1)+ids.length)%ids.length];schedule()},{passive:true});
  if(new URL(root.location.href).searchParams.get('debug')==='viewport'){
   const dbg=doc.createElement('output');dbg.className='r4-debug';appRoot.append(dbg);
   const measure=()=>{const r=win.visualViewport,s=win.getComputedStyle(dbg);dbg.innerText='inner '+win.innerWidth+' × '+win.innerHeight+' · DPR '+win.devicePixelRatio+'\nvisual '+Math.round(r?.width||0)+' × '+Math.round(r?.height||0)+' · '+(win.innerWidth>win.innerHeight?'가로':'세로')+'\nsafe '+['Top','Right','Bottom','Left'].map(k=>s['margin'+k]).join(' / ')};
   measure();win.requestAnimationFrame(measure);win.visualViewport?.addEventListener('resize',measure);win.addEventListener('resize',measure);
  }
 }
 function resetSheet(which){inspectId=null;lastSheet='';if(which==='board'){category=null;peek=null}if(elBody())elBody().scrollTop=0}
 function prepareR4(ctx){
  const {s,viewer:v}=ctx,ids=[v,...s.players.map((_,i)=>i).filter(i=>i!==v)],cols=adapter.stripCols,keys=r3PublicKeys(profile,ctx);
  const rows=adapter.compareRows.map(k=>({k,name:r4Label(ctx,k),values:ids.map(i=>r4Measure(ctx,s.players[i],i,k,keys))}));
  r4Data={ids,rows};const kind=view!=='board'?'info':preview||selected||category||peek?'decision':'board';
  appRoot.dataset.mode=kind;appRoot.dataset.sheet=sheet;appRoot.dataset.view=view;
  appRoot.style.setProperty('--rows',ids.length);appRoot.style.setProperty('--strip',Math.min(68,Math.max(44,ids.length*22))+'px');
  const labels=rows.slice(0,cols.length).map(({name,k},j)=>'<span title="'+esc(name)+'">'+icon4[j]+esc(k==='qics'?'QIC':name.replace(/^남은 /,'').slice(0,2))+'</span>');
  q('.r4-strip').style.setProperty('--cols',cols.length);
  q('.r4-strip').innerHTML='<span class="r4-col"><span>비교</span>'+labels.join('')+'</span>'+ids.map((i,n)=>'<span>'+marker4(ctx,i)+rows.slice(0,cols.length).map(r=>'<b>'+esc(r.values[n])+'</b>').join('')+'</span>').join('');
  q('.r4-legend').innerHTML='<strong>?</strong>'+ids.map(i=>marker4(ctx,i)).join('');
  for(const d of doc.querySelectorAll('dialog[open]'))if(d!==dialog&&!d.classList.contains('r3-setup')&&/참가한 전투 결과|이벤트 요약|라운드 요약/.test(d.querySelector('h1,h2,h3')?.textContent||'')){
    const text=d.innerText;d.close();noticeR4('진행 요약','<p>'+esc(text)+'</p>');
  }
 }
 function noticeR4(title,html){
  if(!mobile())return showDialog(title,html);
  if(!notices.some(x=>x.title===title&&x.html===html)){notices.unshift({title,html});notices=notices.slice(0,20);if(view==='board'&&!preview&&!selected&&history.length){peek=notices[0];sheet='half'}schedule()}
 }
 function section4(k,label,html,opened=false){
  if(!html?.trim())return '';
  return '<section class="r4-section"><button data-section="'+k+'" aria-expanded="'+(prefs.sections?.[k]??opened)+'">'+esc(label)+'</button><div>'+html+'</div></section>';
 }
 function mini4(ctx,i,hand){
  const priv=i===ctx.viewer&&B.privateVisible(),p=ctx.s.players[i],{rows,ids}=r4Data;
  const grid=rs=>'<div class="r4-grid">'+rs.map((r,j)=>'<span><small>'+icon4[j%6]+' '+esc(r.name)+'</small><b>'+esc(r.values[ids.indexOf(i)])+'</b></span>').join('')+'</div>';
  let extras='';
  if(priv){
   if(profile.id==='shackleton')extras='<div class="r4-grid">'+p.buildings.map(b=>'<span>'+esc(sixFind(ctx.D.structures,b.id)?.name||'기지')+'<b>'+esc(ctx.D.sectors.find(t=>t.id===b.sector)?.name||'대기')+'</b></span>').join('')+'</div>';
   if(profile.id==='container')extras=['factory','harbor'].map(k=>'<p>'+(k==='factory'?'공장':'창고')+' · '+(k==='factory'?[1,2,3,4]:[2,3,4,5,6]).map(v=>'$'+v+' × '+p[k].filter(x=>x.price===v).length).join(' / ')+'</p>').join('')+'<p>내 가치 카드 · '+esc(p.values.join(' / '))+'</p>';
   if(profile.id==='manila')extras=ctx.E.GOODS.map((x,j)=>'<p>'+esc(x.name)+' · 주식 '+p.shares[j]+' · 담보 '+p.loans[j]+'</p>').join('');
   if(profile.id==='cm')extras='<p>예비 기사 · '+p.reserve.join(' / ')+'</p><p>원반 · '+p.discs.join(', ')+'</p>';
   if(profile.id==='seti')extras='<p>수입 · '+Object.entries(p.income).map(([k,v])=>esc(r4Label(ctx,k))+' '+esc(v)).join(' · ')+'</p>';
   const extra=adapter.extraPersonal?.(ctx,p,i)||'';
   extras+=extra;
   if(['galacticcruise','shackleton','nippon','seti','stupormundi','manila','container','cm'].includes(profile.id)){
    extras+='<div class="r4-native-mat">'+adapter.personal(ctx,p,i,Math.max(510,win.innerWidth-40),265)+'</div>';
   }
  }
  return '<div class="r4-mat"><div class="r4-head">'+marker4(ctx,i)+'<button data-pin="p'+i+'">비교 고정</button></div>'+
  section4('basic','자원과 현황',grid(rows.slice(0,adapter.stripCols.length)),true)+
  section4('other',rows.slice(adapter.stripCols.length,adapter.stripCols.length+4).map(r=>r.name).join(' · '),grid(rows.slice(adapter.stripCols.length)),true)+
  section4('cards','손패·카드 '+(priv?hand.length+'장':'비공개'),priv?'<div class="r4-cards">'+hand.map(m=>C.card(m)).join('')+'</div>':'<p>비공개 정보는 본인만 볼 수 있습니다.</p>')+
  section4('detail','개인판 상세 · 시설·목표',extras)+'</div>';
 }
 function compare4(ctx,hand){
  const {ids,rows}=r4Data,people=ids.map(i=>'<button data-inspect="'+i+'" aria-pressed="'+(inspectId===i)+'">'+marker4(ctx,i)+'</button>').join('');
  return '<div class="r4-chips"><button data-inspect="all" aria-pressed="'+(inspectId==null)+'">비교</button>'+people+'</div>'+
   (inspectId!=null&&ids.includes(inspectId)?mini4(ctx,inspectId,hand):'<div class="r4-scroll"><table class="r4-table"><colgroup><col style="width:92px">'+ids.map(()=>'<col>').join('')+'</colgroup><thead><tr><th>항목</th>'+ids.map(i=>'<th>'+marker4(ctx,i)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>{
    const num=x=>Number(String(x).replace(/[$,]/g,'')),max=Math.max(...r.values.map(num).filter(Number.isFinite));
    return '<tr><th>'+esc(r.name)+'</th>'+r.values.map(v=>'<td class="'+(num(v)===max?'r4-best':'')+'">'+esc(v)+'</td>').join('')+'</tr>'
   }).join('')+'</tbody></table></div>');
 }
 function r4Market(ctx,html){
  const {s,D,E}=ctx;
  if(profile.id==='northamericanrailways')return ['주식','도시'].map((title,t)=>'<h3>'+title+' 시장</h3><div class="r4-cards">'+(t?s.cityColumns:s.shareColumns).map((col,j)=>{const id=col.at(-1),d=t?D.cities[id]:D.companies[id];return '<button data-ui-target="'+(t?'city':'share')+'Column:'+j+'"><b>'+(j+1)+'열 · '+esc(d?.name||'소진')+'</b><br>'+(d?t?E.money(d.cost)+' → '+E.money(d.income):'보유 '+ctx.player.shares[id]+'주 · 배당 '+E.money(E.distribution(s,id,!!s.finalReasons.length).per):'')+'</button>'}).join('')+'</div>').join('')+'<button data-ui-open="opponents">회사별 주식 비교</button>';
  if(mobile()&&profile.id==='gaia'&&ctx.player.data){
   const research=Object.entries(D.tracks).map(([k,name])=>'<button data-ui-target="research:'+esc(k)+'"><strong>'+esc(name)+'</strong>'+r4Data.ids.map(i=>'<span>'+marker4(ctx,i)+'<b>'+s.players[i].data.research[k]+'</b></span>').join('')+'</button>').join('');
   html='<h3>연구 단계 · 지식 '+ctx.player.data.knowledge+'</h3><div class="r4-research">'+research+'</div>'+html.slice(html.indexOf('<h3>파워'));
  }
  if(!html.trim()&&mobile())html='<h3>'+esc(profile.title)+' · 공용판</h3><div class="r4-cards">'+[...models.values()].filter(m=>m.x!=null).map(m=>'<button data-ui-target="'+esc(m.key)+'">'+esc(m.title||m.name)+'</button>').join('')+'</div>';
  return html;
 }
 function simpleText(html){
  const t=doc.createElement('template');t.innerHTML=html||'';t.content.querySelectorAll('p,h2,h3,li,div,br,span').forEach(e=>e.after(' '));return r4Clean(t.content.textContent.replace(/\s+/g,' ').trim());
 }
 function decision4(ctx,m,chosen){
  const a=preview?.action||chosen,pl=ctx.player,meta=a?describe(a):{},facts=r4Facts(ctx,m,a),keys=profile.resources.filter(k=>!['vp','score'].includes(k));
  let after=preview?.after;
  if(!after&&a&&B.canPlay()&&!(a.type==='share'&&a.price==null))try{after=B.preview(a)}catch{}
  const changed=after?.players?.[ctx.viewer],cost={...facts.cost};
  const exact=a?.cost||a?.args?.cost||m?.cost||m?.definition?.cost;
  if(exact&&typeof exact==='object'&&!Array.isArray(exact))for(const k of keys)if(typeof exact[k]==='number')cost[k]=exact[k];
  if(typeof exact==='number'&&exact>0&&['stupormundi','johncompany','manila','northamericanrailways'].includes(profile.id))cost[keys[0]]=exact;
  if(changed)for(const k of keys){const diff=sixRes(pl,k)-sixRes(changed,k);if(diff>0&&!cost[k])cost[k]=diff}
  const fmt=n=>profile.id==='northamericanrailways'?ctx.E.money(n):n;
  const need=Object.keys(cost).filter(k=>cost[k]>0);
  const amounts=need.map(k=>{const n=sixRes(pl,k),balance=n-cost[k];return '<span class="'+(balance<0?'r4-short':'')+'">'+esc(r4Label(ctx,k))+' '+fmt(cost[k])+' / '+fmt(n)+' → '+(balance<0?'부족 '+fmt(-balance):fmt(balance))+'</span>'});
  const visible=keys.length?keys.slice(0,2).map(k=>esc(r4Label(ctx,k))+' '+esc(fmt(sixRes(pl,k)))).join(' · '):r4Data.rows.slice(0,2).map(x=>esc(x.name)+' '+esc(x.values[0])).join(' · ');
  const title=r4Clean(m?.name||m?.title||meta.title||facts.mode),detail=simpleText(meta.detail||m?.effect||m?.detail).replace(title,'').trim();
  const beforeAfter=changed?r3Compare(ctx,ctx.s,after):'';
  const changes=changed?r4Data.rows.map(r=>{const y=r4Measure({...ctx,s:after},changed,ctx.viewer,r.k,keys);return r.values[0]!==y?esc(r.name)+' '+esc(r.values[0])+'→'+esc(y):''}).filter(Boolean):[];
  const results=changes.join(' · ')||(after?'즉시 수치 변화 없음':facts.estimate||'조회 중 · 현재 변화 없음');
  const costLine=amounts.length?amounts.join(' · '):((after?'즉시 차감 0':a?'입력 후 결정':'조회 · 차감 0')+' · 보유 '+visible);
  const full='<h3>'+esc(title)+'</h3>'+esc(meta.detail||'')+(m?.detail||'')+'<p>'+costLine+'</p><p>'+esc(facts.shared)+'</p><p>'+esc(facts.rival)+'</p>'+beforeAfter;
  aligned={full,source:m?.key||a,shared:facts.shared,rival:facts.rival};
  const block=(k,t,x)=>'<button data-pin="'+k+'" aria-label="'+t+' 고정"><small>'+t+' ＋</small><span>'+esc(x)+'</span></button>';
  return '<section class="r4-decision"><button class="r4-now" data-read data-step="1">'+esc(r4Clean(meta.title||(m?'대상 확인 · '+facts.mode:bodyText(ctx.s))))+'</button>'+
   '<button data-read data-step="2"><span><b>'+esc(title)+'</b> · '+esc(facts.occupied||facts.mode)+'</span><span>'+esc(facts.tip||detail||facts.shared)+'</span></button>'+
   '<div data-step="3"><small>'+esc(facts.reference)+' 필요 / 보유 → 남음</small> '+costLine+'</div>'+
   '<div class="r4-facts"><div data-step="4">'+block('shared','공용',facts.shared)+'</div><div data-step="5">'+block('rival','상대',facts.rival)+'</div></div>'+
   '<button data-read data-step="6" class="r3-compare">전후 · '+results+'  ›</button></section>';
 }
 function drawR4(ctx,market,hand){
  if(!mobile()){elBody().innerHTML='';return}
  const box=elBody(),nav=q('.six-mobile-sheet>.six-action-bar'),k=appRoot.dataset.mode;
  const m=models.get(selected),xs=m?m.actions||[]:category?matchingCategory(category):actions;
  const pins=(prefs.pins||[]).map((key,j)=>{let label='';if(/^p\d+$/.test(key)){let i=+key.slice(1),n=r4Data.ids.indexOf(i);if(n>=0)label=r4Player(ctx,i)+' · '+r4Data.rows.slice(0,4).map(r=>r.name+' '+r.values[n]).join(' ')}
    else if(key.startsWith('market:')){const g=doc.createElement('div');g.innerHTML=market;const h=g.querySelectorAll('h3,.six-block>h2')[+key.slice(7)];if(h)label=simpleText(h.outerHTML+' · '+(h.nextElementSibling?.outerHTML||''))}
    else if(prefs.pinTargets?.[key]){const from=prefs.pinTargets[key],t=models.get(from);if(t||typeof from==='object')label=r4Facts(ctx,t,t?.actions?.[0]||from)?.[key]}
    return label?'<button data-pin="'+esc(key)+'">× '+esc(label)+'</button>':''}).join('');
  q('.r4-pins').innerHTML=pins;appRoot.classList.toggle('has-pins',!!pins);
  const noticeList=notices.map(n=>'<details><summary>'+esc(n.title)+'</summary>'+n.html+'</details>').join('');
  const heading=q('.six-sheet-handle>b');
  if(view!=='board'){
   heading.textContent=tabTitle[view];
   box.innerHTML=view==='personal'?mini4(ctx,ctx.viewer,hand):view==='opponents'?compare4(ctx,hand):view==='market'?market:noticeList+recordsHTML(ctx);
   if(view==='market')box.querySelectorAll('h3,.six-block>h2').forEach((e,i)=>{if(!e.closest('button'))e.insertAdjacentHTML('beforeend','<button data-pin="market:'+i+'" aria-label="시장 항목 고정">＋</button>')});
  }else if(peek&&!selected&&!preview){
   heading.textContent=peek.title;box.innerHTML=peek.html;nav.innerHTML='<button data-dismiss>확인</button>';
  }else if(k==='decision'){
   const d=preview||m||category&&xs.length;
   box.innerHTML=d?decision4(ctx,m,xs[0]):contextHTML(ctx);
   if(preview)nav.innerHTML='<button class="primary" data-ui-confirm>'+(preview.ends?'실행하고 차례 마치기':'확인 · 실행')+'</button><button data-ui-cancel>취소</button>';
   else nav.innerHTML=(xs.length?xs.slice(0,4).map(a=>choiceButton(a,actions.indexOf(a))).join(''):'<button data-ui-open="board">보드로 돌아가기</button>')+'<button data-ui-all>전체보기</button>';
  }else{
   heading.textContent=snapshot.result?'게임 종료':r4Clean(bodyText(ctx.s));
   box.innerHTML=sheet==='small'?'':contextHTML(ctx);
  }
  if(view==='board'&&nav.querySelector('[data-ui-all]'))nav.prepend(nav.querySelector('[data-ui-all]'));
  if(mobile()&&view!=='board')box.querySelectorAll('.six-marker').forEach(e=>{
   const i=sixShapes.indexOf(e.textContent.trim());if(i>=0&&ctx.s.players[i]){e.textContent+=r4Player(ctx,i);e.classList.add('r4-named')}
  });
  if(profile.id==='shackleton'&&baseOpen&&view==='personal'&&!prefs.sections?.detail)box.querySelector('[data-section="detail"]')?.setAttribute('aria-expanded','true');
  if(view==='records')box.querySelectorAll('details:not([open])').forEach(d=>d.classList.add('r4-notice'));
  appRoot.style.removeProperty('--required');const panel=box.querySelector('.r4-decision');if(panel){
   const space=Math.ceil(Math.max(panel.scrollHeight,[...panel.children].reduce((n,e)=>n+e.getBoundingClientRect().height+1,0))+nav.offsetHeight+q('.r4-pins').offsetHeight);
   appRoot.style.setProperty('--required',(space+(space>316?16:0))+'px');
  }else appRoot.style.removeProperty('--required');
  const sig=[view,selected,!!preview,category,inspectId].join(':');if(lastSheet!==sig){box.scrollTop=0;nav.scrollLeft=0;lastSheet=sig}
 }
 function eventR4(b,e){
  if(b.hasAttribute('data-legend')){showDialog(profile.title+' · 판 범례','<div class="r4-guide">'+r4Data.ids.map(i=>marker4(context(),i)).join(' ')+adapter.legend.map(s=>'<p>'+esc(s)+'</p>').join('')+'<p>진한 테두리 · 내 말　밝은 윤곽 · 선택 가능한 칸</p><p>점선과 번호 · 최근 행동 순서</p><p>'+adapter.stripCols.map((k,i)=>icon4[i]+' '+esc(r4Label(context(),k))).join('　')+'</p></div>');return true}
  if(b.dataset.section){const k=b.dataset.section,on=b.getAttribute('aria-expanded')!=='true';b.setAttribute('aria-expanded',String(on));prefs.sections={...prefs.sections,[k]:on};savePrefs();if(on)win.requestAnimationFrame(()=>{const panel=b.nextElementSibling;panel.querySelectorAll('svg text').forEach(t=>t.style.removeProperty('font-size'));r4Arrange(panel)});return true}
  if(b.dataset.inspect){inspectId=b.dataset.inspect==='all'?null:+b.dataset.inspect;schedule();return true}
  if(b.hasAttribute('data-dismiss')){peek=null;open('board');return true}
  if(b.hasAttribute('data-read')&&aligned){showDialog('선택 상세',aligned.full);return true}
  if(b.dataset.pin){const k=b.dataset.pin,xs=prefs.pins||[];prefs.pins=xs.includes(k)?xs.filter(x=>x!==k):[...xs,k].slice(-2);prefs.pinTargets={...prefs.pinTargets,[k]:aligned?.source||selected};savePrefs();schedule();return true}
  if(b.hasAttribute('data-ui-sheet')){sheet=sheet==='small'?'half':sheet==='half'?'full':'small';prefs.levels={...prefs.levels,[view==='board'&&selected?'target':view]:sheet};savePrefs();schedule();return true}
  if(b.hasAttribute('data-ui-all')&&selected&&!models.get(selected)?.actions?.length){open('board');allChoices(actions);return true}
  return false
 }

 function focusR4(ctx,m){
  const near=[...models.values()].filter(b=>b!==m&&Number.isFinite(b.x)&&Number.isFinite(b.y)&&Math.hypot(b.x-m.x,b.y-m.y)<Math.min(ctx.w,ctx.h)*.28);
  const pts=[m,...near],x=pts.map(t=>t.x),y=pts.map(t=>t.y),cx=(Math.max(...x)+Math.min(...x))/2,cy=(Math.max(...y)+Math.min(...y))/2;
  zoom=Math.max(1.25,Math.min(2,ctx.w/(Math.max(...x)-Math.min(...x)+65),ctx.h/(Math.max(...y)-Math.min(...y)+60)));
  pan={x:ctx.w/2-cx*zoom,y:ctx.h*.47-cy*zoom};
 }
 function layoutR4(){
  const rootBoard=q('.six-board');if(!rootBoard)return;
  r4BoardLabels(context(),rootBoard,selected,mobile()&&view!=='board'&&win.innerWidth<win.innerHeight);
  if(mobile())r4Arrange(elBody());
 }
