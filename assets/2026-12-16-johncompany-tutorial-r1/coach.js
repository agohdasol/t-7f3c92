const guide=window.JohnCompanyTutorial,lessonKey='johncompany-tutorial-v1';
// Show returning readers the revised example once, without rewinding their lesson.
const introRevision=3;
let lesson=null,prior=null,coachTimer=0;
const coach=document.createElement('aside'),guideDialog=document.createElement('dialog');
coach.id='coach';coach.hidden=true;coach.setAttribute('aria-label','튜토리얼 안내');
$('app').prepend(coach);guideDialog.id='jc-guide-dialog';document.body.append(guideDialog);
const chapter=()=>guide.lessons[lesson.n-1],stepNow=()=>chapter().steps[lesson.i];
function remember(){
 try{localStorage.setItem(lessonKey,JSON.stringify({...lesson,prev:undefined,active:!!prior}))}catch{notify('연습 진도를 저장하지 못했습니다. 일반 저장은 유지됩니다.')}
}
function toggleGuide(n,i=0,mode='situation',done=[],reviewAI=false){
 clearTimeout(timer);clearTimeout(coachTimer);
 if(!prior)prior={state,view,group,zoom,started,lastResult,undo};
 closeDialogs();lesson={n,i,mode,done,introRevision};
 if(reviewAI&&mode==='before'&&stepNow().ai)lesson.reviewAI=true;
 state=guide.setup(n);started=true;lastResult=null;undo=[];zoom=1;group=null;votes=0;voteTask=null;
 view='board';let prev=state;
 for(const st of chapter().steps.slice(0,i+Number(mode==='after'||mode==='done'))){
   prev=state;state=guide.play(state,st);view=st.view||st.afterView||'board';
 }
 if(mode==='before')view=chapter().steps[i-1]?.view||'board';
 if(mode==='after')lesson.prev=prev;
 settingsBeforePaint();
}
function settingsBeforePaint(){
 document.body.classList.add('jc-training');document.body.classList.remove('sheet-full','sheet-small');
 coach.hidden=false;local.reset();remember();render();
}
function resumeLesson(){
 try{
   const p=JSON.parse(localStorage.getItem(lessonKey));
   if(!p?.active||!guide.lessons[p.n-1]?.steps[p.i]||!['situation','before','after','done'].includes(p.mode))return false;
   toggleGuide(p.n,p.i,p.mode,p.done||[],p.reviewAI);
   if(!p.introRevision)guidePanel('intro',0,true);
   else if(p.introRevision<2||(p.introRevision<introRevision&&[4,8,9,10,14].includes(p.n)))guidePanel('explain');
   return true;
 }catch{return false}
}
function leaveLesson(practice){
 clearTimeout(coachTimer);closeDialogs();
 const stop={...lesson,active:false};delete stop.prev;
 try{localStorage.setItem(lessonKey,JSON.stringify(stop))}catch{}
 ({state,view,group,zoom,started,lastResult,undo}=prior);prior=lesson=null;
 document.body.classList.remove('jc-training');coach.hidden=true;coach.innerHTML='';clearMark();
 local.reset();render();if(practice||!started)showSetup();
}
function guideButton(key,text,attr=''){return '<button data-coach="'+key+'" '+attr+'>'+esc(text)+'</button>'}
function beginChapter(n,done){
 toggleGuide(n,0,'situation',done);
 guidePanel('explain');
}
function readingArticle(c,attr,notice='',map=''){
 return '<article class="jc-intro" '+attr+'>'+notice+'<h3>'+esc(c.title)+'</h3><p>'+esc(c.lead)+'</p>'+map+
   '<dl>'+c.rows.map(([k,v])=>'<dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd>').join('')+'</dl><aside>'+esc(c.tip)+'</aside></article>';
}
function introPanel(page,saved,updated){
 const pages=guide.introduction,c=pages[page],last=page===pages.length-1;
 const button=(i,label)=>guideButton('intro',label,'data-page="'+i+'"');
 const map=c.map?'<figure><figcaption>봄베이</figcaption><div><b>B0　£3</b><b>B1　×</b><b>B2　£4</b></div></figure>':'';
 const resume=!lesson&&saved?.n?guideButton('resume',saved.n+'과 이어하기'):'';
 const notice=updated?'<div class="jc-updated"><b>튜토리얼이 업데이트됐습니다.</b> '+lesson.n+'과 ‘'+esc(chapter().title)+'’의 '+(lesson.i+1)+'번째 단계까지 진도를 보관했습니다. 새 안내를 읽거나 바로 이어갈 수 있습니다.</div>':'';
 return readingArticle(c,'data-page="'+page+'"',notice,map)+
   '<footer class="jc-read-nav">'+(page?button(page-1,'이전'):guideButton('list','과 목록'))+
   (last?(lesson?guideButton('close','실습으로 돌아가기'):guideButton('unit','1과 설명 보기','data-unit="1"')):button(page+1,'다음'))+
   (page?guideButton('list','과 목록'):'')+(resume||'')+'</footer>';
}
function guidePanel(key,word,updated=false){
 clearTimeout(coachTimer);
 let title='과 목록',body='',done=lesson?.done||[],stored;
 try{stored=JSON.parse(localStorage.getItem(lessonKey));if(!lesson)done=stored?.done||[]}catch{}
 guideDialog.classList.toggle('jc-reading',key==='intro'||key==='explain');
 if(key==='explain'){
   title=lesson.n+'과　'+esc(chapter().title);
   const start=lesson.mode==='situation';
   body=readingArticle(guide.walkthrough[lesson.n],'data-example="'+lesson.n+'"')+
     '<footer class="jc-read-nav">'+(start?guideButton('close','보드 먼저 보기')+guideButton('start','실습 시작'):guideButton('close','실습으로 돌아가기'))+'</footer>';
 }else if(key==='intro'){
   const page=Number(word)||0;
   title='시작 안내　'+(page+1)+' / '+guide.introduction.length;
   body=introPanel(page,stored,updated);
 }else if(key==='list'){
   body=guideButton('intro','시작 안내 다시 보기');
   if(lesson&&shelfScript())body+='<div class="jc-update-check">'+guideButton('checkVersion','최신 버전 확인')+'<span role="status"></span></div>';
   if(!lesson&&stored?.n)body+=guideButton('resume',stored.n+'과 이어하기');
   body+=guide.lessons.map(c=>guideButton('unit',(done.includes(c.n)?'✓ ':'')+c.n+'과　'+c.title,'data-unit="'+c.n+'"')).join('');
 }else if(key==='exit'){
   title='튜토리얼에서 나갈까요?';body='<p>현재 걸음부터 이어서 연습할 수 있습니다. 진행 중인 일반 게임은 유지됩니다.</p>'+guideButton('exitYes','나가기')+guideButton('close','계속 연습');
 }else if(key==='allies'){
   title=D.presidencies[word].name+' 관구';body=allianceGuide(+word);
 }else if(key==='region'){
   title=rg(word).name;body=towerGuide(state.regions.find(r=>r.id===word));
 }else if(key==='policies'){
   title='정책 트랙과 법';body=policyGuide();
 }else if(key==='deal'){
   title='협상 제안';body='<form id="jc-practice-deal"><label>상대 <strong>'+esc(person(1).name)+'</strong></label><label>건넬 금액 £ <input name="cash" type="number" min="0" max="9" value="1"></label><label><input type="checkbox" name="promise" checked> 족벌주의 동의 계약 증서</label><p>요청 사항은 다음 의장 선거에서 저를 지지해 주는 것입니다. 말로 한 약속은 구속력이 없습니다.</p><button type="submit">상대에게 제안</button><output></output></form>';
 }else if(key==='result'){
   title='최종 결과';body='<div class="jc-final">'+$('panel-content').innerHTML+'</div>'+guideButton('read','결과 확인');
 }else{
   title='용어 사전';body=Object.entries(guide.book).filter(([k,v])=>v.n<=lesson.n).sort(([a],[b])=>a===word?-1:b===word?1:guide.book[b].n-guide.book[a].n).map(([k,v])=>'<p><b>'+esc(k)+'</b> ('+v.n+'과)<br>'+esc(v.meaning)+'</p>').join('');
 }
 const closeText=key==='intro'&&lesson?lesson.n+'과 이어하기':'닫기';
 guideDialog.innerHTML='<header><h2>'+title+'</h2>'+guideButton('close',closeText)+'</header><div>'+body+'</div>';if(!guideDialog.open)guideDialog.showModal();guideDialog.scrollTop=0;
 const article=guideDialog.querySelector('.jc-intro');
 if(article)article.scrollTop=0;
}
// A resumed srcdoc shares the already-loaded shelf. Check only on request and never
// replace a running game automatically, even if the shelf has since been updated.
function shelfScript(){
 try{return parent.document.querySelector('script[src*="/johncompany.js?v="]')?.getAttribute('src')}catch{return null}
}
async function checkGuideVersion(button){
 const message=button.nextElementSibling;
 button.disabled=true;message.textContent='확인 중…';
 try{
   const url=new URL(parent.location.href);
   url.searchParams.set('v',String(Date.now()));
   const response=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(10000)});
   if(!response.ok)throw Error();
   const latest=(await response.text()).match(/<script src="([^"]+\/johncompany\.js\?v=[a-f0-9]+)"/)?.[1];
   if(!latest)throw Error();
   if(latest===shelfScript()){message.textContent='최신 버전입니다.';return}
   message.textContent='새 버전이 있습니다. 목록에서 존 컴퍼니를 다시 선택하면 현재 진도로 이어집니다. ';
   const link=document.createElement('a');
   link.href=url.href;link.target='_top';link.textContent='새 버전 열기';
   message.append(link);
 }catch{message.textContent='버전을 확인할 수 없습니다. 연결 상태를 확인해 주세요.'}
 finally{button.disabled=false}
}
function linkWords(text){
 const words=Object.keys(guide.book).filter(w=>guide.book[w].n<=lesson.n).sort((a,b)=>b.length-a.length);
 return esc(text).replace(new RegExp(words.join('|'),'g'),w=>guideButton('term',w,'data-word="'+w+'"'));
}
// For the introductory lessons the geographic map is secondary to the decision.
// Use its place on the Board tab and leave the original map one tap away.
function learningBoard(){
 const n=lesson.n,st=stepNow();
 if(n>6&&n!==8&&n!==12)return;
 const el=document.createElement('section'),p=state.players[0];
 el.id='jc-decision';
 el.dataset.lesson=n;
 const table=(head,rows)=>'<table><thead><tr>'+head.map(t=>'<th>'+esc(t)+'</th>').join('')+'</tr></thead><tbody>'+
   rows.map(([k,...row])=>'<tr><th scope="row">'+esc(k)+'</th>'+row.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 const money=x=>'£'+x;
 const title=['','어느 돈을 쓸 수 있을까요?','가문 행동 비교','서기 선발과 고용','내 토큰이 회사 주식이 되는 과정','누가 무역 이사를 맡을까요?','의장의 자금 계획',null,'서쪽 해양 구역에 배 보내기',null,null,null,'배당금을 정하기 전에'][n];
 let body='';
 if(n===1){
   body=table(['돈의 주체','금액','어디에 쓰나요?'],[
     ['내 가문 금고',money(p.cash),'조선소 구매, 주식 주문'],
     ['회사 자금',money(state.balance),'의장이 직책에 나눠 줄 돈'],
     ['무역 이사 금고',money(state.treasuries.director),'무역 거점을 열기 위한 업무 비용']
   ])+'<p>‘내 판’의 벵골 관구장은 벵골의 무역을 관리합니다. 이 일을 맡아도 내 가문이 조선소를 살 때 쓸 수 있는 돈은 가문 금고의 £9뿐입니다.</p>';
 }
 if(n===2){
   body=facts([['가문 금고',money(p.cash)],['새 선박',E.assets(state,0,'shipyard').length?'미편성':'구매 전']])+
     table(['가문 행동','비용','내 가문이 얻는 것'],[
       ['조선소 구매','£2','1표. 배가 편성되면 정기 수입 £1'],
       ['작업장 구매','£5','2표. 매 라운드 기본 수입 £1'],
       ['사치품 구매','£4','승점 2점과 창문 1개']
     ])+'<p>지금은 가장 적은 돈으로 표와 수입 기회를 얻는 조선소를 골라 봅니다.</p>';
 }
 if(n===3){
   const vacant=state.offices.filter(o=>o.active&&!o.member).map(o=>of(o.id).name);
   const sent=lesson.i+Number(['after','done'].includes(lesson.mode));
   body='<p><b>담당자가 없는 직책 '+vacant.length+'개</b><br>'+esc(vacant.join(', ')||'없음')+'</p>'+
     '<p>'+(sent===0?'서기 한 명을 보낼 수 있습니다. 공석 직책이 4개 이상이므로 원하면 한 명 더 보낼 수 있습니다.':sent===1?'봄베이에 한 명을 보냈습니다. 공석 직책이 4개 이상일 때 주어지는 추가 기회가 한 번 남았습니다.':'두 명을 새로 보냈습니다. 봄베이에 원래 있던 한 명까지 내 서기는 모두 세 명입니다.')+'</p>';
 }
 if(n===4){
   const placed=state.players[0].opportunity==='share';
   body=table(['가문 구성원 토큰','무슨 일이 일어나나요?'],[
     ['① 주식 주문','거래소 1번 칸에 내 토큰 1개를 놓고 은행에 £2 지급'],
     ['② 주식 발행','회사 부채가 한 칸이고 내 주문만 있어 내 토큰이 이사회로 이동'],
     ['③ 결과','내 주식 1주 증가, 회사 부채 한 칸 감소']
   ])+facts([['가문 금고',money(p.cash)],['내 주식',E.shares(state,0).length+'주'],['회사 부채',state.debt]])+
   '<p>'+(placed?'기회 마커는 주식 주문 칸에 남아 있습니다.':'기회 마커는 내가 고른 행동을 표시합니다. 거래소에 놓는 것은 내 가문 구성원 토큰입니다.')+'</p>'+exchangeGuide();
 }
 if(n===5){
   const initial=guide.setup(5);
   const rows=E.candidates(initial,'director').map(m=>[person(m.owner).name,of(m.office).name,E.office(initial,m.office).fatigue]);
   body=table(['후보 가문','승진 전 직책','피로'],rows)+
     '<p>다른 가문 후보를 뽑으면 동의를 구할 필요가 없습니다. 내 가문이 무역 이사를 맡으면 서기와 선박의 이동을 결정할 수 있습니다.</p>';
 }
 if(n===6){
   const before=lesson.mode==='before',after=lesson.mode==='after';
   const a=before?state:after?lesson.prev:state,b=before?guide.play(state,st):state;
   const label=st.type==='allocate'?('회사 자금 → '+of(st.match.office).name+' 금고 £'+st.match.amount):st.type==='borrow'?'대출 1회 → 회사 자금 +£5':'대출을 마치고 자금 할당 시작';
   body='<p><b>'+(before||after?esc(label):lesson.mode==='done'?'두 직책에 £5씩 할당 완료':'두 직책에 £5씩 더 주려면 회사에 £10이 필요합니다.')+'</b></p>'+
    '<div class="jc-debt" aria-label="회사 부채 트랙"><b>회사 부채</b>'+Array.from({length:9},(_,i)=>'<span class="'+(state.debt===i?'current':before&&b.debt===i?'forecast':'')+'">'+i+'</span>').join('')+'</div>'+
    table(before||after?['금고',before?'현재':'선택 전',before?'선택하면':'선택 후']:['금고','현재 금액'],[
     ['회사 자금',a.balance,b.balance],['무역 이사',a.treasuries.director,b.treasuries.director],['운송 관리관',a.treasuries.shipping,b.treasuries.shipping],['내 가문 금고',a.players[0].cash,b.players[0].cash]
    ].map(([name,x,y])=>before||after?[name,money(x),money(y)]:[name,money(y)]))+
    '<p>'+(st.type==='allocate'&&st.match.office==='director'?'무역 이사가 특사를 보낼 때 이 직책 금고에서 £1을 쓸 때마다 주사위 1개를 얻습니다.':'£5씩 나누는 것은 이번 연습의 예시입니다. 실제로는 의장이 회사 자금 전액을 직책별로 자유롭게 나눕니다.')+'</p>';
 }
 if(n===8){
   const yard=E.assets(state,0,'shipyard')[0],ship=state.ships.find(x=>x.id===yard.ship);
   const before=lesson.mode==='before',after=lesson.mode==='after';
   const a=after?lesson.prev:state,b=before?guide.play(state,st):state;
   const lease=st.type==='leaseShip',cost=a.treasuries.shipping-b.treasuries.shipping;
   const owner=yard.owner===0?'내 가문':person(yard.owner).name;
   body=facts([['조선소 보유자',owner],['선박',yard.name],['현재 위치',ship.loc==='yard'?'조선소 (미편성)':D.presidencies[ship.sea].sea]])+
    '<p><b>'+(before||after?'운송 관리관 금고 → 은행 £'+cost:lesson.mode==='done'?'서쪽 선박 준비 완료':'직책 금고에 £5가 있는 별도 예시입니다.')+'</b></p>'+
    table(['항목',after?'선택 전':'현재',after?'선택 후':'선택하면'].slice(0,before||after?3:2),[
      ['운송 관리관 금고',money(a.treasuries.shipping),money(b.treasuries.shipping)],
      ['내 가문 금고',money(a.players[0].cash),money(b.players[0].cash)],
      ['서쪽 선박',fleet(a,0)+'척',fleet(b,0)+'척']
    ].map(row=>row.slice(0,before||after?3:2)))+
    '<p>규칙상 운송 관리관 금고에 £2 이하가 남을 때까지 지출합니다. £5에서 편성비 £3를 내면 £2가 남아 임대 여부를 고를 수 있습니다.</p>'+
    '<p>'+(lease?'임대한 배는 내 조선소 소속이 아니므로 내 가문 수입은 늘지 않습니다.':'봄베이 관구가 이 배로 무역할 수 있습니다. 보너스 단계까지 배가 편성돼 있으면 내 가문은 £1을 받습니다.')+'</p>';
 }
 if(n===12){
   const payout=st.type==='dividends',paid=payout&&['after','done'].includes(lesson.mode);
   const a=paid?(lesson.prev||guide.play(guide.setup(n),chapter().steps[0])):state;
   const all=E.shares(a).length,mine=E.shares(a,0).length;
   const available=payout||lesson.mode==='after'?a.balance:guide.play(a,st).balance;
   body=facts([['전체 회사 주식',all+'주'],['내 주식',mine+'주 (의장 포함)']])+
     '<p>경비를 낸 뒤 회사에 남는 돈은 £'+available+'입니다. 배당 1회마다 회사는 £'+all+'을 쓰고 내 가문은 £'+mine+'를 받습니다.</p>'+
     table(['배당 횟수','남는 회사 자금','내 가문 수입'],Array.from({length:Math.floor(available/all)+1},(_,i)=>[i?i+'회':'지급 안 함',money(available-i*all),money(i*mine)]))+
     '<p>'+(paid?'1회 지급했습니다.':'이 예시에서는 1회만 지급해 회사에 £'+(available-all)+'를 남깁니다.')+' 남은 회사 자금은 다음 라운드에 직책 금고를 채우는 데 쓸 수 있습니다.</p>';
 }
 el.innerHTML='<header><strong>'+title+'</strong>'+guideButton('showMap','지도 보기')+'</header>'+body;
 $('mainboard').prepend(el);
 $('mainboard').scrollTop=0;
}
function clearEvidence(){
 $('jc-decision')?.remove();$('jc-board-back')?.remove();
 document.querySelector('#map .jc-trade-route')?.classList.remove('jc-trade-route');
 document.querySelectorAll('.jc-order-pick').forEach(el=>el.classList.remove('jc-order-pick'));
 document.querySelectorAll('.jc-writer-target').forEach(el=>el.classList.remove('jc-writer-target'));
 document.querySelectorAll('.jc-proof').forEach(el=>el.classList.remove('jc-proof'));
 document.getElementById('jc-note')?.remove();
}
function clearMark(){
 clearEvidence();
 document.querySelectorAll('.jc-mark').forEach(b=>b.classList.remove('jc-mark'));
}
function explainRoll(st,r,sub){
 const count=r.rolls.length,low=r.low;
 const source=st.type==='envoyRoll'?'특사 비용 £'+st.match.amount+'로 ':sub?'기본 '+(count+sub)+'개에서 '+(st.type==='tradeRoll'?'추가 지역':'상대 전력')+' 때문에 '+sub+'개를 빼고 ':'';
 const range={success:'1~2',failure:'3~4',catastrophe:'5~6'}[r.result];
 const verdict={success:'성공',failure:'실패',catastrophe:'대실패'}[r.result];
 return '<div class="jc-roll">'+source+'주사위 '+count+'개를 굴렸습니다.'+
   '<div>나온 눈 '+r.rolls.map(n=>'<b class="'+(n===low?'jc-low':'')+'">'+n+'</b>').join(' ')+'</div>'+
   '<strong>가장 작은 눈은 '+low+'입니다. '+range+'이면 '+verdict+'입니다.</strong>'+
   (st.type==='envoyRoll'&&r.result==='success'?'아직 B1은 닫혀 있습니다. 다음에 열 곳을 고릅니다.':'')+'</div>';
}
function showChanges(){
 const st=stepNow(),s=state;
 const rows=st.summary?st.summary(s):guide.diff(lesson.prev,s);
 const recap={
   borrow:s.debt===1?'회사가 처음 빌린 £5입니다. 두 직책에 £5씩 나눠 주기에는 아직 £5가 모자랍니다.':'회사에 £10이 모였습니다. 부채가 2라서 이대로 수익 단계가 되면 부채에 대한 경비는 £2입니다.',
   allocate:s.balance?'무역 이사 금고에 원래 있던 £3에 회사 돈 £5를 더했습니다. 내 가문 금고는 £7 그대로입니다.':'회사 자금 £10을 두 직책에 모두 나눠 줬습니다. 운송 관리관도 이제 금고에 £8이 있습니다.',
   tradeRoll:'무역 판정에 성공했습니다. 어떤 거점에 누구의 서기를 놓을지 정한 뒤에 돈을 받습니다.',
   declare:'봄베이와 마이소르 두 지역을 선언했습니다. 아직 돈을 받지 않습니다. 봄베이만 선언할 때보다 주사위 한 개를 덜 굴립니다.',
   placeWriter:st.match?.owner===0?'봄베이 B2에 내 서기를 놓아 회사가 £4를 받았습니다. 이제 선박 한 척으로 연결된 마이소르 Y0까지 갈 수 있습니다.':'회사가 마이소르 Y0에서 £3를 더 받아 봄베이 B2의 £4와 합쳐 £7을 벌었습니다. 은행은 별도로 내 가문에 관구장 몫 £2와 서기 몫 £1을, AI 1에 서기 몫 £1을 줬습니다.',
   administer:s.lastRoll?.result==='success'?'행정에 성공해 내 가문이 £1을 받았습니다. 회사는 아직 세금을 받지 않았습니다.':'판정에 실패해 봄베이의 불만이 1 늘었습니다. 두 번째로 세금을 걷지는 못했습니다.',
   governorTax:'회사가 세금 £2를 받았습니다. 이번 라운드에 처음 징수했으므로 불만은 그대로 0입니다.',
   deployRoll:'봄베이를 회사가 지배합니다. 내 가문은 약탈금 £6과 트로피 한 개(권력 점수 1점)를 받았습니다.',
   bonusesStart:'내 작업장에서 £1을 벌었습니다. 회사는 경비 £6을 내고 £18이 남았습니다. 기대치 £10을 넘겼기 때문에 평판이 유지됐습니다.',
   dividends:'회사에서 배당금 £6을 주주들에게 나눠 줬습니다. 그중 내 몫은 £2입니다. 배 손상과 거점 폐쇄는 배당 직후 자동으로 진행된 인도 이벤트 때문입니다.',
   eventsStart:'폭풍으로 서쪽의 Atlas가 손상됐습니다. 혼란으로 마이소르 Y0이 닫혀 AI 2의 서기가 돌아갔습니다. 평화가 찾아오자 코끼리 꼬리가 펀자브로 옮겨 갔습니다.',
   resolveVote:'캘리코법이 통과됐습니다. 내 가문은 법의 효과 £2와 정책 보너스 £1을 받았습니다. 다음 라운드도 시작됐습니다.',
   choosePolicy:'총리 다이얼이 3번에 멈췄습니다. 9번도 같은 제조 보너스입니다. 통과하면 내 작업장으로 정책 보너스 £1을 법의 £2와 별도로 받습니다.',
   castVote:'지지도는 1에서 3으로 올랐습니다. 다른 가문들이 반대하면 다시 내려갈 수 있습니다.',
   retire:'새 은퇴 보상으로 승점이 2점 늘었습니다. 이 보상을 유지하려면 다음 유지 단계부터 매번 £1이 더 필요합니다.',
   prestige:'카드로 2점을 더 얻었습니다. 이제 에스터 서머슨의 효과로 모략 카드를 갖고 있을 수 없습니다.',
   upkeep:'벵골 관구장의 주사위 눈 2와 피로 4를 더하면 6입니다. 5 이상이라 이 사람은 직책을 떠나 연금 수령자가 됐습니다.'
 }[st.type||st.op];
 let html=st.view?'<strong>확인한 내용</strong> ':'<strong>무엇이 바뀌었나</strong> ';
 if(lesson.n===5&&lesson.i===2)return '<strong>두 가문 모두 동의해 승진이 확정됐습니다.</strong>';
 if(lesson.n===3)html+='<div class="jc-writer-change">'+esc(guide.writerFeedback(lesson.prev,state,st.match.pres))+'</div>';
 if(st.afterHint)html+=esc(st.afterHint);
 if(st.ai)html+=facts([['행동한 가문',lesson.prev.players[lesson.prev.current].name],['선택',adviceTitle(guide.choice(lesson.prev,st))]]);
 if(st.type==='fitShip')html+='내 조선소의 배가 서쪽 바다로 나갔습니다. £3는 은행에 냈고 내 가문 금고의 돈은 그대로입니다.';
 if(st.type==='leaseShip')html+='임대한 배 덕분에 이번 라운드에만 서쪽에서 한 곳 더 무역할 수 있습니다.';
 if(st.type==='openOrder'){
   html+='×가 사라졌습니다. 보이는 £'+od(st.match.order).value+'는 관구장이 나중에 이곳에서 무역에 성공해 서기를 놓을 때 회사가 받는 돈입니다.';
 }
 if(st.type==='transferWriter'){
   const left=2-s.q[0].transfers;
   html+='내 서기 한 명이 봄베이에서 마드라스로 옮겨 갔습니다. 봄베이는 서기가 부족해도 남은 선박으로 무역 거점 해결 토큰을 쓸 수 있습니다. 회사는 수익을 얻지만 그 칸에서 서기 보너스를 받을 가문은 없습니다. 남은 이동은 '+left+'회입니다.';
 }
 if(st.roll){
   const r=s.lastRoll,sub=st.type==='tradeRoll'?lesson.prev.q[0].regions.length-1:st.type==='deployRoll'?E.army(lesson.prev,0).filter(x=>lesson.prev.q[0].selected.includes(x.id)).reduce((a,x)=>a+x.strength,0)-r.rolls.length:0;
   html+=explainRoll(st,r,sub);
   if(st.type==='deployRoll')for(const row of rows.filter(x=>x.includes('장교 손실 판정'))){
     html+='<p class="jc-recap"><b>장교 생존 확인</b> '+esc(row.replace(/^\[나\] /,''))+'</p>';
   }
 }
 const list='<div class="jc-changes">'+rows.map(x=>'<span>'+esc(x)+'</span>').join('')+'</div>';
 if(recap)html+='<p class="jc-recap">'+esc(recap)+'</p>';
 if(st.result)html+='권력 점수 3점으로 1위가 돼 승점 5점을 받고, 주식 한 주로 승점 1점을 받아 총 6점으로 이겼습니다.';
 if(recap&&rows.length>5||lesson.n===4)return html+'<details><summary>변화 내역 '+rows.length+'개 보기</summary>'+list+'</details>';
 return html+list;
}
function markEvidence(){
 clearEvidence();learningBoard();
 const st=stepNow(),before=lesson.mode==='before',review=['after','done'].includes(lesson.mode);
 if(lesson.n===9&&view==='board'){
   document.querySelector('#map line.B2-Y0')?.classList.add('jc-trade-route');
   if(['startTrade','declare','tradeRoll'].includes(st.type)){
     for(const id of ['B2','Y0'])document.querySelector('#map [data-order="'+id+'"]')?.classList.add('jc-proof');
     document.querySelector('#map [data-order=Y0]')?.scrollIntoView({block:'nearest'});
   }
 }
 if((lesson.n===7&&lesson.i<=1)||st.type==='fillOrder'){
   const id=st.match.order||chapter().steps[1].match.order;
   const port=document.querySelector('#map [data-order="'+id+'"]');
   if(port&&view==='board'){
     port.classList.add('jc-proof');
     if(before&&st.match.order)port.classList.add('jc-order-pick');
     port.scrollIntoView({block:'nearest',inline:'nearest'});
   }
   return;
 }
 if(lesson.n===12&&view==='board'&&$('jc-decision')){
   if(st.type==='dividends')$('jc-decision').querySelector('tbody tr:nth-child(2)').classList.add('jc-proof');
   return;
 }
 if(lesson.n===8&&view==='board'&&$('jc-decision')){
   $('jc-decision').querySelector('tbody tr').classList.add('jc-proof');
   return;
 }
 if(lesson.n===5){
   if(state.q[0]?.op==='hire'){
     const candidate=guide.choice(state,chapter().steps[0]);
     const button=$('choices').querySelector('[data-action="'+actions.findIndex(a=>a.key===candidate.key)+'"]');
     if(!before)button?.classList.add('jc-proof');
     button?.scrollIntoView({block:'nearest'});
   }
   if(view==='public')document.querySelectorAll('#company [data-office=director],#company [data-office=pres2]').forEach(b=>b.classList.add('jc-proof'));
   return;
 }
 if(lesson.n===3){
   const active=view==='public'?'#company .office-grid button[data-office]':'#armies .jc-presidency';
   const marks=Array.from(document.querySelectorAll(active)).filter(el=>
     !el.dataset.office||!E.office(state,el.dataset.office)?.member);
   for(const el of marks)el.classList.add('jc-proof');
   const vacancy=document.querySelector('[data-info=vacancies]');
   vacancy?.classList.add('jc-proof');
   if(view!=='public'&&lesson.mode!=='situation'){
     const pres=st.match.pres;
     marks[pres]?.querySelector('.jc-writers')?.classList.add('jc-writer-target');
   }
   if(view==='board')$('armies').scrollIntoView({block:'nearest'});
   return;
 }
 // A completed view remains available for comparison, including on the last screen.
 const evidence=st.view?chapter().steps.slice(0,lesson.i+Number(review)).find(x=>x.view===view):st;
 const sel=evidence?.view?evidence.afterFocus:review?(st.afterFocus||st.focus):(before||lesson.mode==='situation')?st.focus:null;
 const el=sel&&document.querySelector(sel);
 if(!el||!el.getClientRects().length)return;
 el.classList.add('jc-proof');
 if(lesson.n===4&&review)document.querySelector('#personal .jc-marker-position')?.classList.add('jc-proof');
 if(evidence?.note&&(review||evidence.view)){
   const note=document.createElement('aside');
   note.id='jc-note';note.setAttribute('role','note');note.textContent=evidence.note;
   // Keep the explanation in the same scroll area as the evidence. Never cover a button.
   if(el.id==='company-strip')el.prepend(note);
   else if(el.closest('.office-grid'))el.closest('.office-grid').before(note);
   else if(el.closest('.stats'))el.closest('.stats').after(note);
   else if(el.classList.contains('jc-shares'))document.querySelector('#personal .jc-marker-position').closest('p').after(note);
   else el.append(note);
 }
 el.scrollIntoView({block:'nearest',inline:'nearest'});
}
function instruction(st){
 return '<div class="jc-instruction">'+linkWords(st.text)+'</div>';
}
function candidateInfo(){
 const initial=guide.setup(5),task=initial.q[0],pick=guide.choice(initial,chapter().steps[0]);
 const oldId=E.member(initial,pick.piece).office,position=of(oldId).name,job=of(task.office).name;
 const promoted=E.office(state,task.office).member===pick.piece;
 const fatigue=E.office(state,promoted?task.office:oldId).fatigue;
 const voters=[...new Set(E.candidates(initial,task.office).map(m=>m.owner))].filter(id=>id!==task.actor);
 const votes=voters.map(id=>{
   const yes=promoted||state.q[0].op==='consent'&&!state.q.some(t=>t.op==='consent'&&t.actor===id);
   return '<span class="'+(yes?'jc-agreed':'')+'">'+esc(family(state,id))+' ('+esc(person(id).name)+') <strong>'+(yes?'동의':'대기')+'</strong></span>';
 });
 if(promoted){
   const rows=[oldId,task.office].map(id=>{
     const was=E.office(initial,id),now=E.office(state,id);
     const status=o=>(o.member?'내 가문':'공석')+' (피로 '+o.fatigue+')';
     return '<tr><th scope="row">'+esc(of(id).name)+'</th><td>'+status(was)+'</td><td>'+status(now)+'</td></tr>';
   });
   return '<aside class="jc-candidate"><table><thead><tr><th>직책</th><th>승진 전</th><th>승진 후</th></tr></thead><tbody>'+rows.join('')+'</tbody></table>'+
     '<p>벵골 관구장 카드의 피로 토큰 '+fatigue+'개를 무역 이사 카드로 옮겼습니다. 승진한 사람의 피로는 여전히 '+fatigue+'입니다.</p>'+
     '<div><b>동의 완료</b><div>'+votes.join(' ')+'</div></div></aside>';
 }
 return '<aside class="jc-candidate" aria-label="무역 이사 후보 설명">'+
   '<div><b>현재 직책</b><span>'+esc(position)+' ('+esc(job)+' 후보)'+'</span></div>'+
   '<div><b>피로 '+fatigue+'</b><span>물러날지 판정할 때 주사위 눈에 '+fatigue+'을 더합니다.</span></div>'+
   '<div><b>동의 현황</b><div>'+votes.join(' ')+'</div></div></aside>';
}
function situationHtml(){
 const s=guide.situation(state,lesson.n);
 const [stage,goal]=guide.route[lesson.n-1];
 return '<div class="jc-situation" role="group" aria-label="지금 판 상황">'+
   '<div class="jc-goal"><b>'+esc(stage)+'</b> '+esc(goal)+'</div>'+
   facts([['라운드',s.round+'라운드'],['진행 단계',s.phase],['내 직책',s.offices.join(', ')||'없음'],
          ['회사 자금','£'+s.balance],['회사 부채',s.debt],['회사 평판',s.standing]])+
   '<p>'+linkWords(s.focus)+'</p></div>';
}
// The engine may already have handed control to the next family. Keep the
// lesson's own decision visible instead of offering that family's actions.
function lessonContext(){
 const {n,i,mode}=lesson;
 const finished=(mode==='after'||mode==='done')&&i===chapter().steps.length-1;
 coach.dataset.review=String(finished&&n!==3);
 if(n>4)return;
 const ctx=$('jc-context');
 ctx.replaceChildren();
 function label(key,text){
   const el=document.createElement('span');
   el.dataset.info=key;el.textContent=text;ctx.append(el);
 }
 if(n===2)label('opportunity','기회 마커는 이번에 고른 행동을 표시합니다.');
 if(n===3){
   const vacancies=state.offices.filter(o=>o.active&&!o.member).length;
   label('vacancies','공석 직책 '+vacancies+'개');
   label('opportunity',finished?'이번 차례에 두 명을 모두 보냈습니다.':i||mode==='after'?'한 명을 더 보낼 수 있습니다.':'이번 차례에 최대 두 명을 새로 보낼 수 있습니다.');
 }
 if(n===4)label('exchange','시장에서 다른 가문의 주문과 발행 순서를 확인할 수 있습니다.');
}
function paintCoach(){
 clearTimeout(coachTimer);clearMark();
 const c=chapter(),st=stepNow(),mode=lesson.mode,before=mode==='before';
 let text='',target=null,action=null;
 if(mode==='situation')text=situationHtml();
 if(mode==='done')text=instruction(st)+(guide.route[c.n-1][2]?'<div class="jc-goal">'+esc(guide.route[c.n-1][2])+'</div>':'')+'<div class="jc-feedback"><b>배운 용어</b> '+c.terms.map(w=>guideButton('term',w,'data-word="'+w+'"')).join(' ')+' '+guideButton('practice','연습 게임 시작')+(c.n===17?'<p>다른 시나리오에서 무역 독점 해제가 통과되면 상회를 운영할 수 있습니다.</p>':'')+'</div>';
 if(mode==='after')text=instruction(st)+'<div class="jc-feedback">'+showChanges()+'</div>';
 if(before){
   text=instruction(st);
   if(lesson.i>0)text+='<div class="jc-previous"><b>직전 안내</b> '+esc(c.steps[lesson.i-1].text)+'</div>';
   if(st.ai){if(!lesson.reviewAI)coachTimer=setTimeout(()=>{if(lesson&&lesson.mode==='before'&&!document.querySelector('dialog[open]'))runStep()},650);}
   else if(st.view)target=$('mobile-nav').querySelector('[data-view="'+st.view+'"]');
   else if(st.type){
     action=guide.choice(state,st);
     if(st.type==='castVote'&&votes!==st.match.cashVotes)target=$('choices').querySelector('[data-vote="'+(votes<st.match.cashVotes?1:-1)+'"]');
     else target=$('choices').querySelector('[data-action="'+actions.findIndex(x=>x.key===action?.key)+'"]');
   }else {
     const title=st.deal?'협상 제안':st.result?'결과표 열기':st.op==='eventsStart'?'폭풍 주사위 굴리기':'보너스·경비 확인';
     $('choices').innerHTML=guideButton('run',title);target=$('choices').firstElementChild;
   }
 }
 const next=mode==='done'?(c.n===17?'마치기':'다음 과'):mode==='situation'?'시작':'다음';
 const first=c.n===1&&mode==='situation';
 coach.dataset.lesson=lesson.n;
 lessonContext();
 coach.innerHTML='<header><div class="jc-lesson-name"><b>'+c.n+'과 <span>'+esc(c.title)+'</span></b>'+
   '<small>규칙서 '+c.refs+'쪽　진도 '+(lesson.i+1)+'/'+c.steps.length+'</small>'+guideButton('explain','과 설명')+'</div>'+
   guideButton('list','과 목록')+guideButton('book','사전')+guideButton('exit','✕','aria-label="튜토리얼 나가기"')+
   guideButton('prev','이전',first?'disabled':'')+guideButton('next',next,before&&!lesson.reviewAI?'disabled':'')+
   '</header><section aria-live="polite">'+text+'</section>'+(lesson.n===5?candidateInfo():'')+'<footer id="jc-hint"></footer>';
 if(target){
   target.classList.add('jc-mark');
   $('jc-hint').textContent=action?.order?'지도에서 '+action.order+' 또는 아래 강조된 버튼을 누르세요.':'이번에는 ‘'+(target.querySelector('b')||target).innerText.split('\n')[0]+'’ 선택';
   target.scrollIntoView({block:'nearest',inline:'nearest'});
 }
 markEvidence();
}
function runStep(){
 const st=stepNow();
 delete lesson.reviewAI;
 lesson.prev=state;state=guide.play(state,st);view=st.view||st.afterView||'board';
 lesson.mode='after';remember();render();
}
function previousGuide(){
 // Rebuild the preceding frame from the same lesson seed. Never pop a real-game undo.
 const {n,i,mode,done}=lesson;
 if(mode==='done')return toggleGuide(n,i,'after',done);
 if(mode==='after')return toggleGuide(n,i,'before',done,true);
 if(mode==='before')return i?toggleGuide(n,i-1,'after',done):toggleGuide(n,0,'situation',done);
 if(n>1)return toggleGuide(n-1,guide.lessons[n-2].steps.length-1,'done',done);
}
function nextGuide(){
 if(lesson.mode==='before'&&lesson.reviewAI)return runStep();
 if(lesson.mode==='done'){
   if(lesson.n===17)return leaveLesson(false);
   return beginChapter(lesson.n+1,lesson.done);
 }
 if(lesson.mode==='after'){
   delete lesson.prev;
   if(lesson.i+1===chapter().steps.length){
     lesson.mode='done';if(!lesson.done.includes(lesson.n))lesson.done.push(lesson.n);
   }else{lesson.i++;lesson.mode='before'}
 }else if(lesson.mode==='situation')lesson.mode='before';
 if(lesson.mode==='before')view=chapter().steps[lesson.i-1]?.view||'board';
 remember();render();
}
guideDialog.addEventListener('submit',e=>{
 if(e.target.id!=='jc-practice-deal')return;
 e.preventDefault();const f=new FormData(e.target);
 if(+f.get('cash')!==1||!f.has('promise')){e.target.querySelector('output').textContent='£1과 계약 증서 한 장을 선택하세요.';return}
 guideDialog.close();runStep();
});
guideDialog.addEventListener('cancel',e=>{e.preventDefault();guideDialog.close();if(lesson)paintCoach()});
document.addEventListener('click',e=>{
 const b=e.target.closest('button,[data-order],[data-region],[data-sea]');
 if(!b||(!lesson&&!b.closest('#jc-guide-dialog')&&!b.hasAttribute('data-tutorial')))return;
 if(b.closest('#jc-practice-deal'))return;
 e.preventDefault();e.stopImmediatePropagation();
 const k=b.dataset.coach;
 if(b.hasAttribute('data-tutorial'))return guidePanel('intro',0);
 if(k==='intro')return guidePanel('intro',b.dataset.page);
 if(k==='checkVersion')return checkGuideVersion(b);
 if(k==='list')return guidePanel('list');
 if(k==='close'){guideDialog.close();if(lesson)paintCoach();return}
 if(k==='resume'||k==='unit'){
   let saved;try{saved=JSON.parse(localStorage.getItem(lessonKey))}catch{}
   return k==='resume'?toggleGuide(saved.n,saved.i,saved.mode,saved.done,saved.reviewAI):beginChapter(+b.dataset.unit,lesson?.done||saved?.done||[]);
 }
 if(!lesson)return;
 if(k==='explain')return guidePanel('explain');
 if(k==='start'&&lesson.mode==='situation'){guideDialog.close();return nextGuide()}
 if(k==='exitYes'||k==='practice')return leaveLesson(k==='practice');
 if(k==='term'||k==='book'||k==='exit')return guidePanel(k,b.dataset.word);
 if(k==='showMap'){
   $('jc-decision')?.remove();
   $('mainboard').insertAdjacentHTML('afterbegin',guideButton('showDecision','설명 보기','id="jc-board-back"'));
   $('mainboard').scrollTop=0;return;
 }
 if(k==='showDecision'){markEvidence();return}
 if(b.dataset.sea!==undefined)return guidePanel('allies',b.dataset.sea);
 if(b.dataset.region)return guidePanel('region',b.dataset.region);
 if(b.dataset.panel==='policies')return guidePanel('policies');
 if(k==='prev')return previousGuide();
 if(k==='next')return nextGuide();
 if(k==='read'){guideDialog.close();return runStep()}
 if(lesson.mode==='before'&&b.classList.contains('jc-order-pick')&&b.dataset.order===stepNow().match.order)return runStep();
 if(b.classList.contains('jc-mark')&&lesson.mode==='before'){
   const st=stepNow();
   if(st.deal)return guidePanel('deal');
   if(st.result){showPanel('result');$('panel').close();return guidePanel('result')}
   if(b.dataset.vote){boardControl(b);paintCoach();return}
   return runStep();
 }
 // A requested tab in lesson 1 is handled above. Browsing other panes is read-only.
 if(b.closest('#mobile-nav')&&['board','personal','public'].includes(b.dataset.view)){
   changeView(b.dataset.view);markEvidence();return;
 }
 $('jc-hint').textContent='강조된 행동을 선택하세요. 보드·내 판·시장은 자유롭게 볼 수 있습니다.';
},true);
