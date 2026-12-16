// Group a caption and its value as one wrapping unit. Inputs are text, never markup.
function facts(entries,style=''){
 return '<span class="jc-facts '+style+'">'+entries.filter(Boolean).map(([key,value,cls])=>
   '<span class="jc-fact '+(cls||'')+'"><span class="jc-key">'+esc(key)+'</span> <strong>'+esc(value)+'</strong></span>'
 ).join(' ')+'</span>';
}
const phaseName=phase=>D.phaseNames[phase]||'단계 미상';
function finances(p,extra=[]){
 return facts([['가문 금고','£'+p.cash,'money'],['승점',p.vp],['권력 점수',p.power],...extra]);
}
function scenarioName(d){
 const [year,variant]=d.name.split(' · ');
 return variant?year+' ('+variant+')':year;
}
// Only inflect the owner of a piece. Stand-alone labels (turn, vote, score) keep the player's name.
function ownerLabel(name){return name==='나'?'내':name+'의'}
function ownedPieces(text){
 if(!text)return text;
 const prefix=text.startsWith('✓ ')?'✓ ':'',rest=text.slice(prefix.length);
 const owner=state.players.find(p=>rest.startsWith(p.name+' ')&&/^(서기|장교|선박|상회|가문 구성원)(?: |$)/.test(rest.slice(p.name.length+1)));
 return owner?prefix+ownerLabel(owner.name)+rest.slice(owner.name.length):text;
}
function adviceTitle(action){
 const [label,...terms]=ownedPieces(action.title).split(' · ');
 return terms.length?label+' ('+terms.join(', ')+')':label;
}
// The engine and older saves use a padded middle dot between fragments.
// Keep compound Korean terms intact. Separate action names, effects and prices.
function fragments(text,format=x=>x){
 return String(text??'').split(' · ').filter(Boolean).map((x,i)=>
   '<span class="jc-part">'+esc(format(x,i))+'</span>').join(' ');
}
function actionText(a,title=a.title,detail=a.detail){
 title=ownedPieces(title);
 const pieces=title.split(' · ');
 if(['hire','hireCommander'].includes(a.type)&&a.piece&&pieces.length===2){
   title='후보 '+pieces[0]+' · 현재 자리 '+pieces[1];
   if(a.type==='hire'&&detail)detail=detail.replace(/동의 필요 (.*)/,(_,names)=>'동의 필요 '+names.split('·').join(', '));
 }else if(a.type==='allocate'&&pieces.length===2)title=pieces[0]+' 금고에 '+pieces[1]+' 할당';
 else if(a.type==='familyAct'&&pieces[0]==='주식 주문'&&pieces[1])title='주식 거래소 '+pieces[1]+'에 주문';
 else if(a.type==='fitShip'){
   const ship=state.ships.find(x=>x.id===a.ship),yard=state.assets.find(x=>x.id===ship.yard);
   detail='운송 관리관 금고 £'+a.cost+' 지출 · '+ownerLabel(person(yard.owner).name)+' 조선소';
 }else if(a.type==='directorTransfer'){
   title='특사 마치기';
   detail='다음 업무는 서기와 선박 이동';
 }else if(a.type==='openOrder'){
   const d=od(a.order);
   title=rg(d.region).name+' '+a.order+' 개방';
   detail='무역할 때 회사 수익 £'+d.value;
 }else if(a.type==='borrow'){
   title=pieces.join(' → ');
   detail='회사 부채 '+state.debt+' → '+(state.debt+1)+' (최대 8) · 이번 단계 대출 '+(state.q[0].borrowed+1)+'회째'+(state.q[0].borrowed>=3?' · 회사 주식 과반 동의 필요':'');
 }
 const format=x=>{
   if(a.type==='familyAct'&&a.kind==='shipyard'&&x==='선박 편성 시 보너스 £1')return '보너스 단계에 편성된 선박이면 £1';
   if(/^£\d+$/.test(x)){
     if(a.type==='upkeep')return '유지 비용 '+x;
     if(a.type==='retire')return '은퇴 비용 '+x;
     if(['familyAct','fitShip','buyCompanyShip','leaseShip','buyAlliance','envoyRoll','tradeRoll'].includes(a.type))return '비용 '+x;
   }
   if(a.type==='familyAct'&&/^\d+점$/.test(x))return '승점 '+x;
   if(a.type==='castVote'&&x.startsWith('현재 '))return x.replace('현재 ','지지도 ');
   return x;
 };
 return {name:fragments(title,format),info:fragments(detail,format)};
}
function cardHtml(id,publicOnly=false){
 const c=state.cards.find(c=>c.id===id),d=D.cards[id],hidden=d.type==='blackmail'&&(publicOnly||c.owner!==me().id||!local.privateVisible())&&!c.faceup;
 const info=hidden?(state.display.includes(id)&&state.prompt?.op==='prestige'&&canPlay()?'눌러서 혼자 확인':'비공개'):
   d.type==='spouse'?facts([['종류','배우자'],[d.power?'권력 점수':'승점',d.power||d.vp||0],d.discount&&['은퇴 할인','£'+d.discount]]):
   d.type==='enterprise'?esc(T[d.enterprise])+' 사업체':facts([['모략 카드',c.used?'사용됨':'사용 가능']]);
 return '<button class="card card-button" data-card="'+id+'"><b>'+(hidden?'비공개 모략 카드':esc(d.name))+'</b><small>'+info+'</small>'+(hidden?'':'<p>'+fragments(d.text)+'</p>')+'</button>';
}
function personalHtml(p,privateVisible=false){
 const ms=state.members.filter(m=>m.owner===p.id),owned=E.assets(state,p.id),cards=state.cards.filter(c=>c.owner===p.id);
 const count=(...locs)=>ms.filter(m=>locs.includes(m.loc)).length+'명';
 const offices=state.offices.filter(o=>o.member&&E.member(state,o.member).owner===p.id);
 const roles=D.presidencies.filter(d=>E.commander(state,d.id)?.owner===p.id).map(d=>d.name+' 사령관');
 if(state.pm===p.id)roles.push('총리');
 const yards=owned.filter(a=>a.type==='shipyard');
 const opportunity=guide.opportunityName(p.opportunity);
 const prizes=[['승점',d=>d.vp+'점'],['은퇴 비용',d=>'£'+d.cost],['은퇴 인원',(_,i)=>ms.filter(m=>m.loc==='prize'&&m.prize===i).length+'명'],['유지 비용',d=>'£'+d.upkeep],['창문',d=>d.windows+'개']];
 return '<h2 style="color:'+p.color+'">'+esc(p.name)+' <small>('+esc(family(state,p.id))+')</small></h2>'+
   '<div class="stats">'+finances(p,[['창문',E.windows(state,p.id)+'개']])+'</div>'+
   '<section><h3>회사와 가문 구성원</h3><p>'+facts([['회사 주식',E.shares(state,p.id).length+'주','jc-shares'],['트로피',p.trophies+'개'],['통과한 법',p.lawsPassed+'개']])+'</p>'+
   '<p>'+facts([['서기',count('writer','order')],['장교',count('officer')],['장교 후보생',count('training')],['공급처',count('supply')]])+'</p>'+
   '<div class="tokens"><b>보유 직책</b> '+(offices.map(o=>'<button data-office="'+o.id+'">'+esc(of(o.id).name)+'</button>').join('')+roles.map(x=>'<span>'+esc(x)+'</span>').join(' ')||'없음')+'</div></section>'+
   '<section><h3>사업체와 기회 마커</h3><p>'+facts(['workshop','shipyard','luxury'].map(type=>[T[type],owned.filter(a=>a.type===type).length+'개']))+'</p>'+
   '<p>'+facts([['기회 마커 위치',opportunity,'jc-marker-position']])+'</p>'+yards.map(a=>{
     const x=state.ships.find(x=>x.id===a.ship);
     return '<small>'+facts([['선박',a.name],['편성',x.loc==='yard'?'미편성':x.loc==='firm'?'상회':D.presidencies[x.sea]?.sea||'중국'],x.fatigued&&['상태','손상']])+'</small>';
   }).join('<br>')+'</section>'+
   '<section><h3>은퇴 보상</h3><table class="jc-prizes">'+prizes.map(([name,value])=>'<tr><th scope="row">'+name+'</th>'+D.prizes.map((d,i)=>'<td>'+value(d,i)+'</td>').join('')+'</tr>').join('')+'</table><small>유지 비용은 매 라운드 지불합니다.</small></section>'+
   '<section><h3>명성 카드와 모략 카드</h3>'+(cards.map(c=>cardHtml(c.id,!privateVisible)).join('')||'<p class="muted">보유 카드 없음</p>')+'</section>'+
   '<section><h3>계약 증서</h3>'+(state.promises.filter(c=>c.owner===p.id&&!c.removed).map(c=>'<p>'+facts([['보증인',person(c.guarantor).name],['내용',D.promises.find(d=>d.id===c.kind).name]])+'</p>').join('')||'보유 증서 없음')+'</section>';
}
function renderPersonal(){$('personal').innerHTML=personalHtml(me(),local.privateVisible())+'<button data-panel="deal" '+(!canPlay()?'disabled':'')+'>협상 제안</button>';}
function renderTop(){
 const p=me(),actor=person(state.current),prompt=state.prompt;
 $('turn-title').innerHTML=state.result?'최종 점수':facts([['라운드',state.turn+'/'+state.endTurn],['단계',phaseName(state.phase)],['차례',actor.name]]);
 $('phase-title').innerHTML=finances(p);
 $('undo').disabled=!undo.length;
 $('players').innerHTML=state.players.map(p=>'<button data-player="'+p.id+'" class="'+(p.id===state.current?'current':'')+'" style="--p:'+p.color+'"><b>'+esc(p.name)+'</b> 승점 '+p.vp+'<small>'+facts([['가문 금고','£'+p.cash],['회사 주식',E.shares(state,p.id).length+'주'],['권력 점수',p.power]])+'</small></button>').join('');
 $('prompt').innerHTML=fragments(state.result?state.result.reason:prompt?.title);
 const cause=prompt?.cause;
 $('cause').innerHTML=state.result?'결과를 누르면 점수 항목을 확인합니다.':
   (actor.isAI?'AI 선택 중 ':'')+(cause&&prompt.title!==cause&&cause!==phaseName(state.phase)?'<b>발생 원인</b> '+fragments(cause)+' ':'')+fragments(prompt?.detail);
 $('ai-controls').hidden=!actor.isAI||!!state.result;
 $('ai-controls').textContent=settings.paused?'▶':'Ⅱ';
 $('ai-controls').ariaLabel=settings.paused?'AI 재개':'AI 정지';
 $('step').hidden=!actor.isAI||!settings.paused;
}
function companyFigures(){
 return [['회사 자금','£'+state.balance],['부채',state.debt+'/8'],['평판',state.standing+'/7'],['기대치','£'+D.expectations[state.standing]]];
}
function holder(o){
 return o.member?[['담당',person(E.member(state,o.member).owner).name],['피로',o.fatigue]]:[['상태','공석']];
}
function companyHtml(){
 return '<button class="mobile-company-link" data-view="board">인도 지도 보기</button><h2>회사와 직책</h2>'+facts(companyFigures())+
   '<div class="office-grid">'+state.offices.filter(o=>o.active).map(o=>{
     const who=o.member?person(E.member(state,o.member).owner):null,d=of(o.id);
     return '<button data-office="'+o.id+'" style="--p:'+(who?.color||'#aaa')+'"><b>'+esc(d.name)+'</b><small>'+facts([...holder(o),d.treasury&&['직책 금고','£'+state.treasuries[d.treasury]]])+'</small></button>';
   }).join('')+'</div>';
}
function renderCompany(){$('company').innerHTML=companyHtml();}
const powerName=id=>({shipping:'운송 사업체',manufacturing:'제조 사업체',share:'회사 주식',social:'사교적 사업체'})[id];
function firmFacts(f){
 return facts([['상회 가치',f.value],['상회 주식당 점수',D.firmVP[f.value-1]+'점'],['런던 금고','£'+f.london],['인도 금고','£'+f.india],
   ['선박',state.ships.filter(x=>x.loc==='firm'&&x.firm===f.id).length+'척'],['상회 주식',state.members.filter(m=>m.loc==='firm'&&m.firm===f.id).length+'주'],['최근 배당금','£'+(f.dividend??0)]]);
}
function publicHtml(){
 const firms=state.firms.map(f=>'<button class="card card-button" data-firm="'+f.id+'"><b>'+esc(ownerLabel(person(f.manager).name))+' 상회</b>'+firmFacts(f)+'</button>').join('');
 return '<section><h2>사교 시즌 진열대</h2>'+state.display.filter(Boolean).map(id=>cardHtml(id,true)).join('')+'</section>'+
   '<section><h3>회사 평판과 기대치</h3>'+meter(state.standing,7)+facts([['기대치','£'+D.expectations[state.standing]],['회사 자금','£'+state.balance]])+'<h3>회사 부채</h3>'+meter(state.debt,8)+'</section>'+
   '<section><h3>주식 거래소의 주식 주문</h3><div class="prizes">'+D.exchange.map((cost,i)=>'<div><small>'+(i+1)+'번 칸</small><strong>£'+cost+'</strong>'+ (state.exchange[i]?token(E.member(state,state.exchange[i]).owner,'주'):'빈칸')+'</div>').join('')+'</div></section>'+
   '<section><h2>의회</h2>'+facts([['총리',person(state.pm).name],['반대파 대표',person(state.opposition)?.name||'없음']])+
   '<h3>권력 트랙</h3>'+facts(state.power.map((id,i)=>[powerName(id),'×'+D.powerValues[i]]))+
   '<p><button data-panel="policies">정책 트랙 (현재 '+(state.policy+1)+'번)</button></p>'+
   (state.vote?facts([['상정 법안',D.laws[state.vote.law]?.name||'무역 독점 해제'],['지지도',state.vote.support+'표']]):'')+
   state.laws.map(id=>'<button class="card card-button" data-law="'+id+'"><b>'+esc(D.laws[id].name)+'</b><p>'+fragments(D.laws[id].text)+'</p></button>').join('')+'</section>'+
   '<section><h2>상회</h2>'+(state.deregulated?firms||'<p class="muted">아직 설립된 상회가 없습니다.</p>':'<p class="muted">무역 독점 해제 후 개방됩니다.</p>')+'</section>';
}
function renderPublic(){$('markets').innerHTML=publicHtml();}
function showPanel(kind,arg){clearTimeout(timer);let title='',body='';
if(kind==='menu'){title='게임 메뉴';body='<div class="menu-grid"><button data-tutorial>튜토리얼</button><button data-new>새 게임</button><button data-panel="deal">협상</button><button data-panel="rules">규칙·자료</button><button data-panel="policies">정책·법</button><button data-panel="records">행동·주사위 기록</button><button data-panel="playback">진행·확정 설정</button><button data-export>파일로 저장</button><button data-import>파일 불러오기</button></div>';}
if(kind==='choices'){title='선택지 전체보기';body='<p>'+fragments(state.prompt?.title||'게임 종료')+'</p><div class="choice-list">'+(canPlay()?actions.map(actionButton).join(''):'<p>현재는 다른 가문의 선택 차례입니다.</p>')+'</div>';}
if(kind==='confirm'){
 const a=actionText(pending);
 title='선택 미리보기';
 body='<h3>'+a.name+'</h3><p>'+a.info+'</p>'+facts([['가문 금고','£'+person(state.current).cash],['회사 자금','£'+state.balance]])+
   '<p><button class="primary" data-confirm>확인</button> <button data-close>취소</button></p>';
}
if(kind==='player'){const p=person(+arg);title=p.name;body=personalHtml(p,p.id===me().id&&local.privateVisible());}
if(kind==='opponents'){
 title='가문 선택';
 body='<div class="choice-list">'+state.players.map(p=>'<button data-player="'+p.id+'" style="border-left:5px solid '+p.color+'"><b>'+esc(p.name)+'</b><small>'+finances(p)+'</small></button>').join('')+'</div>';
}
if(kind==='card'){
 const c=state.cards.find(c=>c.id===arg),d=D.cards[arg],display=state.display.includes(arg),peek=display&&state.prompt?.op==='prestige'&&canPlay();
 if(d.type==='blackmail'&&!c.faceup&&!(c.owner===me().id&&local.privateVisible())&&!peek){
   title='비공개 모략 카드';body='<p>다른 가문의 비공개 카드는 확인할 수 없습니다.</p>';
 }else{
   title=d.name;body='<small>'+esc(d.en)+'</small><p>'+fragments(d.text)+'</p>'+
     facts([['권력 점수',d.power||0],['승점',d.vp||0],d.discount&&['은퇴 할인','£'+d.discount]])+
     matchingActions(a=>a.card===arg||a.type==='prestige'&&state.display[a.slot]===arg);
 }
}
if(kind==='office'){
 const o=E.office(state,arg),d=of(arg);title=d.name;
 const hirer=d.hirer==='court'?'이사회':of(d.hirer==='president'?'pres'+state.regions.find(r=>r.id===d.region).pres:d.hirer==='director'&&state.general?'general':d.hirer)?.name||d.hirer;
 body='<small>'+esc(d.en)+'</small><p><b>업무</b> '+fragments(d.role)+'</p>'+
   facts([...holder(o),d.treasury&&['직책 금고','£'+state.treasuries[d.treasury],'money'],['직책 번호',d.number],['고용 담당',hirer]])+
   matchingActions(a=>a.office===arg||a.type==='hire'&&state.q[0].office===arg||arg==='shipping'&&['fitShip','leaseShip','buyCompanyShip'].includes(a.type)||arg==='chair'&&['borrow','allocation','allocate'].includes(a.type));
}
if(kind==='region'){
 const r=state.regions.find(r=>r.id===arg),d=rg(arg);title=d.name;
 body='<small>'+esc(d.en)+'</small><p>'+facts([['지배 상태',r.pres===null?(r.sovereign===r.id?'자주권 지역':rg(r.sovereign).name+'의 종속 지역'):'회사 지배'],r.pres!=null&&['관구',D.presidencies[r.pres].name]])+'</p>'+
   facts([['타워',r.tower],['불만',r.unrest],['남은 약탈금','£'+(r.loot?d.loot:0)],['수출',d.exports]])+
   matchingActions(a=>a.region===arg||a.from===arg||a.regions?.includes(arg));
}
if(kind==='order'){
 const o=state.orders.find(o=>o.id===arg),d=od(arg);title=rg(d.region).name+' 무역 거점 '+arg;
 body=facts([['무역 거점 수익','£'+d.value],['해결된 무역 거점의 상회 수익','£'+d.repeatValue],['상태',o.closed?'폐쇄':o.writer?'해결':'개방'],o.writer&&['배치된 서기',person(E.member(state,o.writer).owner).name]])+matchingActions(a=>a.order===arg);
}
if(kind==='sea'){
 const id=+arg,cmd=E.commander(state,id);title=D.presidencies[id].name+' 관구';
 body='<h3>군대</h3>'+facts([['사령관',cmd?person(cmd.owner).name:'없음']])+
   E.army(state,id).map(u=>'<p>'+facts([['부대',u.kind==='officer'?ownerLabel(person(u.owner).name)+' 장교':u.kind==='regiment'?'연대':u.name],['전력',u.strength],['상태',u.exhausted?'소진':'준비']])+'</p>').join('')+
   '<h3>선박</h3>'+(state.ships.filter(x=>x.loc==='sea'&&x.sea===id).map(x=>'<p>'+facts([['선박',x.kind==='company'?(x.extra?'추가 선박':'회사 선박'):state.assets.find(a=>a.ship===x.id)?.name||'플레이어 선박'],['상태',x.fatigued?'손상':'정상']])+'</p>').join('')||'없음')+
   matchingActions(a=>a.pres===id||a.sea===id);
}
if(kind==='law'){const d=D.laws[arg];title=d.name;body='<p>'+esc(d.en)+'</p><p>'+fragments(d.text)+'</p>'+matchingActions(a=>a.law===arg);}
if(kind==='policies'){
 title='정책 트랙과 법';
 body=D.policies.map((p,i)=>'<div class="card">'+facts([['정책', (state.policy===i?'현재 ':'')+(i+1)+'번'],['효과',T[p.effect]],['대상',powerName(p.target)],p.windows&&['창문세','포함']])+'</div>').join('')+
   '<h3>법 카드</h3>'+Object.values(D.laws).map(d=>'<button class="card card-button" data-law="'+d.id+'">'+esc(d.name)+'</button>').join('');
}
if(kind==='firm'){
 const f=state.firms.find(f=>String(f.id)===String(arg));title=ownerLabel(person(f.manager).name)+' 상회';
 body=firmFacts(f)+'<h3>가문별 보유 주식</h3>'+facts(state.players.map(p=>[p.name,state.members.filter(m=>m.owner===p.id&&m.loc==='firm'&&m.firm===f.id).length+'주']))+
   '<p>'+facts([['전략',f.revealed?(D.presidencies[f.strategy]?.name||'현행 유지'):'비공개']])+'</p>'+matchingActions(a=>String(a.firm)===String(arg));
}
if(kind==='records'){
 title='진행 기록과 주사위';
 body=facts([['시나리오',scenarioName(D.scenarios[state.scenario])],['시드',state.seed]])+
   state.log.slice().reverse().map(x=>{
     const ai=x.text.startsWith('AI 선택 · '),actor=person(x.player)?.name;
     const dice=x.text.match(/^(.+) · (\d(?: \/ \d)*) → (성공|실패|대실패)$/);
     const line=dice?'<b>'+fragments(dice[1])+'</b> '+facts([['나온 눈',dice[2]],['판정',dice[3]]]):fragments(ai?x.text.slice('AI 선택 · '.length):x.text,ownedPieces);
     return '<div class="jc-record"><small>'+facts([['라운드',x.turn],['단계',phaseName(x.phase)],actor&&[ai?'AI 선택': '관련 가문',actor]])+'</small>'+line+'</div>';
   }).join('');
}
if(kind==='playback'){title='AI·선택 설정';body='<label>AI 진행 속도<select id="speed">'+[[0,'즉시'],[650,'보통'],[1600,'느리게']].map(([v,n])=>'<option value="'+v+'" '+(settings.speed===v?'selected':'')+'>'+n+'</option>').join('')+'</select></label><label><input id="quick" type="checkbox" '+(settings.quick?'checked':'')+'> 빠른 확정 (선택 미리보기 생략)</label><button data-pause>'+(settings.paused?'AI 자동 진행 재개':'AI 자동 진행 정지')+'</button><button data-step>AI 한 선택 진행</button>';}
if(kind==='result'){
 title=state.result.reason;
 body=(state.failed?'<h3>회사 파산 카드</h3><p>'+esc(D.failures[state.failureCard])+'</p>':'')+
   '<h3>최종 승점</h3><table class="result-table"><tr><th>가문</th><th>기본</th><th>권력 보상</th><th>회사 주식</th><th>기타</th><th>합계</th></tr>'+
   state.result.rows.map(r=>'<tr><td>'+esc(r.name)+'</td><td>'+r.base+'</td><td>'+r.powerAward+'</td><td>'+r.companyShares+'</td><td>'+(r.workshops+r.firms+r.penalty+r.solo)+'</td><td><b>'+r.score+'</b></td></tr>').join('')+'</table>'+
   '<h3>기타 점수 내역</h3>'+state.result.rows.map(r=>'<p><b>'+esc(r.name)+'</b> '+facts([['작업장',r.workshops+'점'],['상회',r.firms+'점'],['파산 감점',r.penalty+'점']])+'</p>').join('')+
   '<p>동점은 창문 수, 총리 순서로 판정합니다.</p>';
}
if(kind==='rules'){title='규칙·자료';body='<section><h3>가문과 회사</h3><p>가문 금고, 회사 자금, 직책 금고는 따로 관리합니다. 회사가 살아남아도 개인 승점으로 승부하며, 회사가 파산하면 회사 파산 카드의 감점이 적용됩니다. 최종 점수는 은퇴 보상·사치품·배우자, 권력 보상, 회사 주식, 상회와 회사 파산 카드로 계산합니다.</p></section><section><h3>라운드와 단계</h3><p>한 라운드는 여러 단계로 나뉩니다. ‘단계’는 현재 진행 중인 절차이고 ‘차례’는 지금 선택할 사람입니다. ‘내 직책’은 내 가문이 맡은 직책입니다.</p><p>사교 시즌 → 가문 → 상회(무역 독점 해제 후) → 고용 → 회사 운영 → 보너스 → 수익 → 인도 이벤트 → 의회 소집 → 유지 및 재정비 순서입니다. 첫 라운드에는 사교 시즌을 생략합니다.</p><p>주사위 중 가장 낮은 눈이 1~2면 성공, 3~4면 실패, 5~6이면 대실패입니다. 금고를 더 쓰거나 병력을 더 보내면 주사위 수가 늘어납니다.</p></section><section><h3>협상·계약 증서</h3><p>가문 금고의 돈, 사업체, 회사·상회 주식, 비공개 모략 카드, 계약 증서를 제안하고 상대의 수락을 받습니다. 의장 마커와 배우자는 양도할 수 없습니다. 장래 행동에 대한 일반 구두 약속은 강제하지 않으며, 계약 증서는 청구 후 보증인에게 돌아갑니다.</p></section><section><h3>포함 구성</h3><p>1710년·1758년·1813년·긴 버전, 일반 가문 3~6개, 사람·자체 AI 조합을 제공합니다. 왕실 자동 가문은 선택에 포함하지 않습니다. AI는 비공개 상대 카드나 앞으로 나올 주사위를 보지 않는 자체 판단 방식입니다.</p></section><section><h3>자료</h3><p><a href="https://wehrlegig.com/products/john-company-second-edition" target="_blank" rel="noopener">Wehrlegig 공식 게임·규칙서·인쇄 자료</a></p><p>한국어 용어는 히트 게임즈의 《존 컴퍼니 제2판》 규칙서와 왕실 핸드북 v1.1을 따릅니다. 지도와 카드 틀은 이 앱에서 새로 그렸습니다.</p></section>';}
if(kind==='deal'){title='협상 제안';if(!canPlay())body='<p>내 선택 차례에 협상을 제안할 수 있습니다.</p>';else body='<form id="deal-form"><label>상대<select name="to" id="deal-to">'+state.players.filter(p=>p.id!==state.current).map(p=>'<option value="'+p.id+'">'+esc(p.name)+'</option>').join('')+'</select></label><div id="deal-contents"></div><p class="muted">비공개 카드는 내용을 공개하지 않고 양도합니다. AI는 제안받은 자금·물품의 가치를 비교해 수락 여부를 결정합니다.</p><button class="primary" type="submit">상대에게 제안</button></form>';}
$('panel-title').textContent=title;$('panel-content').innerHTML=body;if(!$('panel').open)$('panel').showModal();if(kind==='deal'&&canPlay())renderDeal();}
function matchingActions(test){const xs=canPlay()?actions.map((a,i)=>test(a)?actionButton(a,i):'').join(''):'';return xs?'<div class="choice-list">'+xs+'</div>':'<p class="muted">지금 이 대상으로 선택할 수 있는 행동은 없습니다.</p>';}
function renderDeal(){
 const to=+$('deal-to').value,from=state.current;
 const side=(p,n)=>'<section><h3>'+(n==='give'?'내가 건넬 것':'내가 받을 것')+'</h3>'+
   facts([['제공자',person(p).name],['가문 금고','£'+person(p).cash]])+
   '<label>자금 £ <input name="'+n+'Cash" type="number" value="0" min="0" max="'+person(p).cash+'" step="1"></label>'+
   E.tradeables(state,p).map(i=>'<label><input type="checkbox" name="'+n+'Items" value="'+i.id+'">'+(i.kind==='promise'?facts([['보증인',person(state.promises.find(x=>x.id===i.id).guarantor).name],['계약 증서',i.label.split(' · ').at(-1)]]):fragments(i.label))+'</label>').join('')+'</section>';
 $('deal-contents').innerHTML='<div class="deal-grid">'+side(from,'give')+side(to,'take')+'</div>';
}
