const T=D.terms, family=(s,id)=>D.families.find(f=>f.id===s.players[id]?.family)?.name||s.players[id]?.name||'없음';
const shortName=p=>p.name.replace(/^AI (\d+)$/,'AI$1');
const counts=(s,ms)=>s.players.map(p=>{const n=ms.filter(m=>m.owner===p.id).length;return n?p.name+'×'+n:''}).filter(Boolean).join(' ')||'없음';
const fleet=(s,i)=>s.ships.filter(x=>x.loc==='sea'&&x.sea===i).length;
const writers=(s,i)=>s.members.filter(x=>x.loc==='writer'&&x.pres===i);
const treasuryKey=(s,t)=>t?.pres!=null?'pres'+t.pres:of(t?.office||t?.op)?.treasury;
function impact(s,id,p,short=false){
 const pol=D.policies[id],n=E.enterpriseCount(s,p,pol.target),wind=(pol.windows&&!E.hasLaw(s,'windowRepeal'))||s.vote?.extraWindow;
 const windows=wind?E.windows(s,p):0;
 let change=pol.effect==='power'?'':(pol.effect==='bonus'?n:-n)-windows;
 if(pol.effect==='power'){
   let i=s.power.indexOf(pol.target),j=i<2?2:3;
   change=i===3?'최상위이므로 다른 두 마커 교환':'권력 '+((n-E.enterpriseCount(s,p,s.power[j]))*(D.powerValues[j]-D.powerValues[i]))+'점';
   if(windows)change+=' −£'+windows;
 }else change=(change>0?'+':change<0?'−':'')+'£'+Math.abs(change);
 return (short?'':(id+1)+'번 '+T[pol.effect]+' ')+T[pol.target]+' '+n+(pol.target==='share'?'주':'개')+(wind?', 창문세 £'+windows:'')+' → 나 '+change;
}
function contextFor(s,p=s.current){
 const t=s.q[0]||{},op=t.op,v=s.vote,pl=s.players[p],out={},k=treasuryKey(s,t);
 if(op==='family'){
   const vacancies=s.offices.filter(o=>o.active&&!o.member).length,slot=s.exchange.indexOf(null);
   const extraWriter=vacancies>=4&&!t.extra&&!s.familyVacancyExtra[p];
   out.opportunity=t.action==='writer'?'서기 선발 기회 '+t.left+'회 남음':'기회 마커 '+(pl.opportunity==='removed'?'제거':t.action?'남은 '+t.left+'회':T[pl.opportunity]?guide.opportunityName(pl.opportunity).replace(/ 칸$/,'')+' 2회':'없음');
   out.vacancies='공석 직책 '+vacancies+'개'+(extraWriter?' (서기 +1명)':'');
   out.exchange='거래소 '+(slot<0?'가득 참':(slot+1)+'번 칸 £'+(E.hasCard(s,p,'broker')||t.brokerAllowed?1:D.exchange[slot]));
   out.debt='부채 '+s.debt+'칸, 현재 '+Math.min(s.debt,s.exchange.filter(Boolean).length)+'주 전환';
   out.power='권력 '+s.power.map((id,i)=>T[id]+'×'+D.powerValues[i]).join(' ');
 }else if(op==='hire'){
   out.role=of(t.office).role;out.hirer='고용 담당 '+pl.name;
   out.pool='후보 '+counts(s,E.candidates(s,t.office));
 }else if(['election','electionVote','electionFallback'].includes(op)){
   const par=s.q.find(q=>q.id===t.parent)||t;
   out.candidate='후보 '+(t.candidate==null?'선정 중':family(s,t.candidate).replace(/ 가문$/,''));
   out.majority='과반 '+(Math.floor(E.shares(s).length/2)+1)+'주 필요 · 현재 지지 '+(par.support||0)+'주';
   out.fallback='미달 시 기존 의장이 지명';
   out.shares='회사 주식 '+s.players.map(x=>shortName(x)+' '+E.shares(s,x.id).length+'주').join(', ');
 }else if(['voteClaim','coalition','lawDraw','policyPick','voteContinue','voteRound','impeachmentTarget','failedPolicy','taxCollectorOffer','taxCollectorConsent'].includes(op)){
   const id=v?.law||t.drawn?.at(-1),law=D.laws[id];
   if(op==='lawDraw'||op==='policyPick')out.wheel='총리 다이얼 '+(s.policy+1)+'번'+(op==='policyPick'?'에서 첫 일치 칸까지':'');
   if(op==='lawDraw')out.draw='최대 3장 공개 (딜레마 즉시 선택)';
   if(law||v?.special){
     out.law=(law?.dilemma?'딜레마 법안 ':'법안 ')+(law?.name||'무역 독점 해제');
     out.effect=law?.id==='calico'?'제조 사업체마다 £2 지급. 가문 행동 후 작업장 추가 구매 가능. '+(s.deregulated?'독점이 끝나 회사 자금 차감 없음.':'회사 독점 중에는 수익 단계 시작 시 회사 자금 £7마다 £1 차감.'):law?.text||'통과하면 부채 2칸당 1칸 감소, 평판 4, 상회 개방. 부결하면 회사 주식 가치 +1점(최대 3점)';
     out.support='초기 '+(law?.votes??((s.debt===8||s.standing===1?6:2)+(E.hasLaw(s,'writerPrivileges')?5:0)))+' → 지지도 '+(v?.support??law?.votes)+'표';
   }
   if(v?.policy!=null&&op!=='failedPolicy')out.policy='통과 시 '+impact(s,v.policy,p)+(v.law==='famine'?' (2회 처리)':'');
   if(v)out.pm='총리 '+s.players[s.pm].name+' · 반대파 대표 '+(s.players[s.opposition]?.name||'없음')+(v.opposed[p]||v.committed?.includes(p)?' · 나는 반대파, 찬성 불가':' · 아직 반대하지 않음')+(t.ally!=null?' · 반대표는 '+s.players[t.ally].name+'에 합산':'');
 }else if(op==='retire'){
   out.ranking='지출순(연금 수령자) '+E.ordered(s,s.pm).sort((a,b)=>s.retirementSpent[b]-s.retirementSpent[a]||E.windows(s,b)-E.windows(s,a)).map(i=>shortName(s.players[i])+' £'+s.retirementSpent[i]+'('+s.members.filter(m=>m.owner===i&&m.loc==='pensioner').length+'명)').join(' ');
   out.discount='할인 £'+E.spouseDiscounts(s,p).reduce((n,id)=>n+D.cards[id].discount,0);
   out.display='진열대 '+s.display.map(id=>!id?'빈칸':D.cards[id].type==='blackmail'?'비공개':D.cards[id].name).join(', ');
 }else if(['military','militaryReview','commanderReview','hireCommander'].includes(op)){
   out.cadets='장교 후보생 '+counts(s,s.members.filter(m=>m.loc==='training'));
   out.armies='전력 '+D.presidencies.map(d=>d.name+' '+E.army(s,d.id,true).reduce((n,u)=>n+u.strength,0)).join(', ');
 }else if(['governor','governorBenefit'].includes(op)){
   const g=op==='governor'?t:s.q.find(q=>q.id===t.parent),r=s.regions.find(x=>x.id===(t.region||of(g?.office)?.region));
   out.gov='주사위 저장고 '+g?.pool+'개 · 불만 '+r?.unrest+' · 세금 징수 '+(g?.taxCount||0)+'회';
 }else if(k){
   out.treasury=of(k)?.name+' 금고 £'+s.treasuries[k];
   if(op==='shipping'){
     out.limit=s.treasuries.shipping>2?'£2 이하가 될 때까지 지출':'£2 이하라 운영 종료 가능';
   }else if(['commander','allianceConsent','deployUnits'].includes(op)){
     out.president='관구장 '+presidentName(t.pres);
     if(op==='deployUnits'){
       const def=defenseInfo(s.regions.find(r=>r.id===t.target));
       out.defense=rg(t.target).name+' 방어력 '+def.total+'만큼 주사위 차감';
     }else out.allies='지도 아래 관구를 눌러 동맹 확인';
   }else out.fleet=D.presidencies.filter(d=>t.pres==null||d.id===t.pres).map(d=>d.name+' 선박 '+fleet(s,d.id)+'척, 서기 '+writers(s,d.id).length+'명');
   if(op==='tradeDeclare')out.penalty=t.regions?'추가 지역 '+(t.regions.length-1)+'곳, 주사위 '+(t.regions.length-1)+'개 차감':'기반 지역 외 한 지역마다 주사위 1개 차감';
 }
 return out;
}
function armyRow(d,p){
 const i=d.id,us=E.army(state,i),cmd=E.commander(state,i),ws=writers(state,i),power=ex=>us.filter(u=>!!u.exhausted===ex).reduce((n,u)=>n+u.strength,0);
 const allies=state.alliances.filter(a=>a.pres===i).map(a=>a.name+(a.purchased===state.turn?' ✓':'')).join(', ');
 return '<button data-sea="'+i+'"><span class="jc-presidency"><b>'+d.name+'</b> 선박 '+fleet(state,i)+'척<br>관구장 '+esc(presidentName(i))+'<br><em class="jc-writers">서기 '+ws.length+'명 (나 '+ws.filter(m=>m.owner===p).length+'명)</em></span>'+
   '<span>사령관 '+esc(cmd?person(cmd.owner).name:'없음')+'<br>장교 '+esc(counts(state,us.filter(u=>u.kind==='officer')))+'</span>'+
   '<span>연대 '+us.filter(u=>u.kind==='regiment').length+' 전력 '+power(false)+' 소진 '+power(true)+'</span>'+
   '<span>동맹 '+esc(allies||'없음')+'</span></button>';
}
// A schematic route map. Coordinates are percentages, text uses actual CSS pixels.
const places={punjab:[0,0],delhi:[1,0],bombay:[0,1],maratha:[1,1],bengal:[2,1],hyderabad:[1,2],mysore:[0,2],madras:[2,2]};
function renderMap(){
 const t=state.q[0],k=treasuryKey(state,t),ele=state.elephant,from=state.regions.find(r=>r.id===ele.from),revolt=ele.from===ele.to||from.sovereign!==from.id;
 const legal=canPlay()?E.legalActions(state):[],pos={};
 let tiles='';
 for(const r of state.regions){
   const [x,y]=places[r.id],d=rg(r.id),emp=state.regions.some(z=>z.sovereign===r.id&&z!==r);
   const flag=r.pres!==null?'회사 '+(state.general?'인도 총독':E.owner(state,'gov-'+r.id)==null?'총독 공석':'총독 '+esc(person(E.owner(state,'gov-'+r.id)).name)):emp?'★ 수도':r.id===r.sovereign?'자주권':'⚑ '+rg(r.sovereign).name;
   const orders=state.orders.filter(o=>od(o.id).region===r.id);
   const status='<span>'+(r.pres==null?'타워 '+r.tower:'불만 '+r.unrest)+'</span> <span>약탈금 £'+(r.loot?d.loot:0)+'</span>';
   const marker=ele.from===r.id?(revolt?'반란 임박':'꼬리'):ele.to===r.id?'머리':'';
   tiles+='<div class="jc-land" style="grid-area:'+(y+1)+'/'+(x+1)+';--land:'+d.color+';--flag:'+(r.pres!==null?'#174951':rg(r.sovereign).color)+'"><button data-region="'+r.id+'" class="'+(legal.some(a=>a.region===r.id||a.from===r.id)?'jc-legal':'')+'"><b>'+d.name+'</b> <span>'+flag+'</span><small>'+status+'</small>'+(marker?'<i class="'+(marker==='반란 임박'?'jc-revolt':'')+'">'+marker+'</i>':'')+'</button><div class="jc-ports">'+orders.map((o,i)=>{
     const data=od(o.id),own=o.writer?person(E.member(state,o.writer).owner):null;
     pos[o.id]=[(x+(i+.5)/orders.length)*100/3,(y+.80)*100/3];
     return '<button data-order="'+o.id+'" class="'+(legal.some(a=>a.order===o.id)?'jc-legal':'')+'" style="--owner:'+(own?.color||'#a08b66')+'" aria-label="'+d.name+' '+o.id+' £'+data.value+(o.closed?' 폐쇄':own?' '+esc(ownerLabel(own.name))+' 서기 배치':' 개방')+'"><b>'+o.id+'</b><span>'+(o.closed?'×':(own?'●':'')+'£'+data.value)+'</span></button>';
   }).join('')+'</div></div>';
 }
 const center=id=>places[id].map((v,i)=>(v+(i?.51:.5))*100/3);
 const route=(a,b,cls='')=>'<line class="'+cls+'" x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'"/>';
 const a=center(ele.from),b=center(ele.to),arrow=ele.from===ele.to?'':route(a,b.map((v,i)=>v-(v-a[i])*.26));
 const svg='<svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none"><defs><marker id="tip" orient="auto" markerWidth="4" markerHeight="4" refX="3" refY="2"><path d="M0 0L4 2L0 4Z" fill="#982e17"/></marker></defs><g stroke="#745f44" stroke-width=".46" stroke-dasharray="1.1 .6">'+D.edges.map(([u,v])=>route(pos[u],pos[v],[u,v].sort().join('-'))).join('')+'</g><g stroke="#982e17" stroke-width="1" marker-end="url(#tip)">'+arrow+'</g></svg>';
 const path='<div class="jc-path"><b>코끼리 '+(revolt?'반란':'침공')+' 임박</b><span>'+rg(ele.from).name+' → '+rg(ele.to).name+'</span><small>★ 수도　⚑ 종속</small></div>';
 $('jc-policy-board')?.remove();
 if(t?.op==='chair')$('mainboard').insertAdjacentHTML('afterbegin',recap.allocationGuide());
 if(t?.op==='policyPick'){
   $('mainboard').insertAdjacentHTML('afterbegin','<details open id="jc-policy-board"><summary>정책 비교 <span>지도 보기</span></summary>'+policyGuide()+'</details>');
   $('mainboard').scrollTop=0;
 }
 $('map').innerHTML='<div class="jc-chart" style="width:'+(100*zoom)+'%;height:'+(100*zoom)+'%">'+svg+tiles+path+'</div>';
 $('armies').innerHTML=D.presidencies.map(d=>armyRow(d,me().id)).join('')+'<small>관구를 누르면 동맹 비용과 전력 확인　✓ 매수함</small>';
 recap.paintMap();
 $('company-strip').innerHTML=facts([...companyFigures(),k&&[of(k)?.name+' 금고','£'+state.treasuries[k]]]);
}
let votes=0,voteTask=null;
function actionButton(a,index,n=1){if(Array.isArray(n))n=1;
 let title=a.title,detail=a.detail;
 if(a.type==='chooseLaw'&&state.q[0].drawn.at(-1)===a.law)detail=a.law==='calico'?'독점 해제는 별도 결정 · 해제 후 상회도 무역 가능':'위 법안 선택';
 if(a.type==='choosePolicy'){
   const dirs=E.policyChoices(state,D.laws[state.vote.law].icon);
   title=(dirs.length===1?'양방향':a.policy===dirs[0]?'시계 방향':'반시계 방향')+' → '+(a.policy+1)+'번 '+a.title;
   detail='통과 시 '+impact(state,a.policy,me().id,true);
 }
 if(a.type==='failedPolicy')detail=impact(state,a.policy,me().id)+(a.extraWindow?' · 추가 창문세 £'+E.windows(state,me().id):'');
 if(n>1)title+=' (같은 조건 '+n+'명)';
 const text=actionText(a,title,detail);
 return '<button data-action="'+index+'"><b>'+text.name+'</b>'+(detail?'<small>'+text.info+'</small>':'')+recap.balanceHint(a)+'</button>';
}
function voteChoices(){
 const t=state.q[0],limit=Math.max(0,...actions.map(a=>a.cashVotes||0)),price=E.hasLaw(state,'franchise')?2:1;
 if(voteTask!==t.id+'-'+t.actor){voteTask=t.id+'-'+t.actor;votes=t.selected.length?0:Math.min(1,limit)}
 votes=Math.min(limit,votes);
 function send(yes){
   const i=actions.findIndex(a=>a.type==='castVote'&&a.support===yes&&a.cashVotes===votes);
   return i<0?'<button disabled>'+(yes?'찬성':'반대')+'</button>':'<button data-action="'+i+'">'+esc(actions[i].title)+recap.balanceHint(actions[i])+'</button>';
 }
 return '<div class="jc-votes"><button data-vote="-1" aria-label="현금 투표 한 표 줄이기" '+(!votes?'disabled':'')+'>−</button><strong>현금 '+votes+'표<br>£'+votes*price+'</strong><button data-vote="1" aria-label="현금 투표 한 표 늘리기" '+(votes>=limit?'disabled':'')+'>＋</button>'+send(true)+send(false)+'<button data-action="'+actions.findIndex(a=>a.type==='votePass')+'">넘기기</button></div>'+actions.map((a,i)=>a.type==='voteSource'?'<button data-action="'+i+'" aria-pressed="'+t.selected.includes(a.source)+'">'+(t.selected.includes(a.source)?'☑ ':'☐ ')+fragments(a.title.replace(/^✓ /,''))+'</button>':!['votePass','castVote'].includes(a.type)?actionButton(a,i):'').join('');
}
function boardControl(b){
 if(!b.dataset.vote)return false;
 votes=Math.max(0,votes+Number(b.dataset.vote));$('choices').innerHTML=voteChoices();return true;
}
function renderChoices(){
 actions=E.legalActions(state);
 const t=state.q[0],ctx=local.locked||(!lesson&&!canPlay())?{}:contextFor(state,me().id);
 $('jc-context').className=ctx.law?'jc-law':'';
 $('jc-context').innerHTML=Object.entries(ctx).map(([k,v])=>
   (Array.isArray(v)?v:[v]).map(item=>'<span data-info="'+k+'">'+fragments(item)+'</span>').join('')
 ).join('');
 $('choice-path').innerHTML='';
 const box=$('choices');box.scrollTop=0;
 if(recap.dock(t,box))return;
 if(local.locked){box.innerHTML='';return}
 if(state.result){box.innerHTML='<button data-panel="result">최종 점수 내역 보기</button><button data-new>새 게임</button>';return}
 if(t.op==='voteRound'){box.innerHTML=voteChoices();return}
 const groups=new Map();
 actions.forEach((a,i)=>{
   const key=['hire','hireCommander'].includes(a.type)?JSON.stringify([a.title,a.detail,E.member(state,a.piece).owner,!!E.member(state,a.piece).exhausted]):i;
   if(!groups.has(key))groups.set(key,{a,i,n:0});
   groups.get(key).n++;
 });
 const items=[...groups.values()].sort((x,y)=>Number(x.a.type==='done')-Number(y.a.type==='done')),cat=a=>a.category||'일반 선택',cats=[...new Set(items.map(x=>cat(x.a)))];
 if(group&&!cats.includes(group))group=null;
 const folded=!lesson&&items.length>6&&cats.length>1&&!group;
 if(group)$('choice-path').innerHTML='<button data-back>‹ 분류</button> '+esc(group);
 box.innerHTML=folded?cats.map(c=>{
   const list=items.filter(x=>cat(x.a)===c),a=list[0].a;
   const preview=actionText(a);
   return '<button data-category="'+esc(c)+'"><b>'+esc(c)+' ('+list.length+'개)</b><small>'+preview.name+(preview.info?'<br>'+preview.info:'')+'</small></button>'
 }).join(''):items.map(({a,i,n})=>!group||cat(a)===group?actionButton(a,i,n):'').join('');
}
$('map-viewport').insertAdjacentHTML('afterend','<div id="armies"></div>');
