const guide=window.JohnCompanyTutorial,lessonKey='johncompany-tutorial-v1';
let lesson=null,prior=null,coachTimer=0;
const coach=document.createElement('aside'),guideDialog=document.createElement('dialog');
coach.id='coach';coach.hidden=true;coach.setAttribute('aria-label','튜토리얼 안내');
$('app').prepend(coach);guideDialog.id='jc-guide-dialog';document.body.append(guideDialog);
const chapter=()=>guide.lessons[lesson.n-1],stepNow=()=>chapter().steps[lesson.i];
function remember(){
 try{localStorage.setItem(lessonKey,JSON.stringify({...lesson,prev:undefined,active:!!prior}))}catch{notify('연습 진도를 저장하지 못했습니다. 일반 저장은 유지됩니다.')}
}
function toggleGuide(n,i=0,mode='situation',done=[]){
 clearTimeout(timer);clearTimeout(coachTimer);
 if(!prior)prior={state,view,group,zoom,started,lastResult,undo};
 closeDialogs();lesson={n,i,mode,done};
 state=guide.setup(n);started=true;lastResult=null;undo=[];zoom=1;group=null;votes=0;voteTask=null;
 view='board';let prev=state;
 for(const st of chapter().steps.slice(0,i+Number(mode==='after'))){
   prev=state;state=guide.play(state,st);if(st.view)view=st.view;
 }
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
   toggleGuide(p.n,p.i,p.mode,p.done||[]);return true;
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
function guidePanel(key,word){
 clearTimeout(coachTimer);
 let title='과 목록',body='',done=lesson?.done||[],stored;
 try{stored=JSON.parse(localStorage.getItem(lessonKey));if(!lesson)done=stored?.done||[]}catch{}
 if(key==='list'){
   if(!lesson&&stored?.n)body=guideButton('resume',stored.n+'과 이어하기');
   body+=guide.lessons.map(c=>guideButton('unit',(done.includes(c.n)?'✓ ':'')+c.n+'과 · '+c.title,'data-unit="'+c.n+'"')).join('');
 }else if(key==='exit'){
   title='튜토리얼에서 나갈까요?';body='<p>현재 걸음부터 이어서 연습할 수 있습니다. 진행 중인 일반 게임은 유지됩니다.</p>'+guideButton('exitYes','나가기')+guideButton('close','계속 연습');
 }else if(key==='deal'){
   title='협상 제안';body='<form id="jc-practice-deal"><label>상대 <strong>'+esc(person(1).name)+'</strong></label><label>건넬 금액 £ <input name="cash" type="number" min="0" max="9" value="1"></label><label><input type="checkbox" name="promise" checked> 족벌주의 동의 계약 증서</label><p>요청 · 다음 의장 선거에서 나를 지지해 주세요. 말로 한 약속은 구속력이 없습니다.</p><button type="submit">상대에게 제안</button><output></output></form>';
 }else if(key==='result'){
   title='최종 결과';body='<div class="jc-final">'+$('panel-content').innerHTML+'</div>'+guideButton('read','결과 확인');
 }else{
   title='용어 사전';body=Object.entries(guide.book).filter(([k,v])=>v.n<=lesson.n).sort(([a],[b])=>a===word?-1:b===word?1:0).map(([k,v])=>'<p><b>'+esc(k)+'</b> · '+v.n+'과<br>'+esc(v.meaning)+'</p>').join('');
 }
 guideDialog.innerHTML='<header><h2>'+title+'</h2>'+guideButton('close','닫기')+'</header><div>'+body+'</div>';guideDialog.showModal();guideDialog.scrollTop=0;
}
function linkWords(text){
 const words=Object.keys(guide.book).filter(w=>guide.book[w].n<=lesson.n).sort((a,b)=>b.length-a.length);
 return esc(text).replace(new RegExp(words.join('|'),'g'),w=>guideButton('term',w,'data-word="'+w+'"'));
}
function clearMark(){document.querySelectorAll('.jc-mark,.jc-proof').forEach(b=>b.classList.remove('jc-mark','jc-proof'))}
function showChanges(){
 const st=stepNow(),s=state;
 const rows=st.summary?[st.summary]:guide.diff(lesson.prev,s);
 let html='<strong>무엇이 바뀌었나</strong> ';
 if(st.ai)html+='<b>'+esc(lesson.prev.players[lesson.prev.current].name)+' · '+esc(guide.choice(lesson.prev,st).title)+'</b> '+linkWords(st.text);
 if(st.roll){
   const r=s.lastRoll,sub=st.type==='tradeRoll'?lesson.prev.q[0].regions.length-1:st.type==='deployRoll'?E.army(lesson.prev,0).filter(x=>lesson.prev.q[0].selected.includes(x.id)).reduce((a,x)=>a+x.strength,0)-r.rolls.length:0;
   html+='<div class="jc-roll">주사위 '+(r.rolls.length+sub)+' − '+sub+'개 · '+r.rolls.join(' / ')+' · 최저 '+r.low+' → '+({success:'성공',failure:'실패',catastrophe:'대실패'})[r.result]+'</div>';
 }
 return html+'<div class="jc-changes">'+rows.map(x=>'<span>'+esc(x)+'</span>').join('')+'</div>';
}
function paintCoach(){
 clearTimeout(coachTimer);clearMark();
 const c=chapter(),st=stepNow(),mode=lesson.mode,before=mode==='before';
 let text='',target=null,action=null;
 if(mode==='situation')text='<b>지금 판 상황</b> · '+guide.situation(state,lesson.n).map(esc).join(' · ');
 if(mode==='done')text='<b>배운 용어</b> '+c.terms.map(w=>guideButton('term',w,'data-word="'+w+'"')).join(' ')+' '+guideButton('practice','연습 게임 시작')+(c.n===17?'<p>다른 시나리오에서 무역 독점 해제가 통과되면 상회를 운영할 수 있습니다.</p>':'');
 if(mode==='after')text=showChanges();
 if(before){
   text=linkWords(st.text);
   if(st.ai)coachTimer=setTimeout(()=>{if(lesson&&lesson.mode==='before'&&!document.querySelector('dialog[open]'))runStep()},650);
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
 coach.innerHTML='<header><b>'+c.n+'과 · '+esc(c.title)+'</b>'+guideButton('list','과 목록')+guideButton('book','사전')+guideButton('exit','✕','aria-label="튜토리얼 나가기"')+guideButton('next',next,before?'disabled':'')+'</header><section aria-live="polite">'+text+'</section><footer>규칙서 '+c.refs+'쪽 · '+(lesson.i+1)+' / '+c.steps.length+' <span id="jc-hint"></span></footer>';
 if(before&&st.focus)document.querySelector(st.focus)?.classList.add('jc-proof');
 if(target){
   target.classList.add('jc-mark');
   $('jc-hint').textContent='이번에는 ‘'+(target.querySelector('b')||target).innerText.split('\n')[0]+'’ 선택';
   target.scrollIntoView({block:'nearest',inline:'nearest'});
   if(st.focus)document.querySelector(st.focus)?.scrollIntoView({block:'nearest',inline:'nearest'});
 }
}
function runStep(){
 const st=stepNow();
 lesson.prev=state;state=guide.play(state,st);if(st.view)view=st.view;
 lesson.mode='after';remember();render();
}
function nextGuide(){
 if(lesson.mode==='done'){
   if(lesson.n===17)return leaveLesson(false);
   return toggleGuide(lesson.n+1,0,'situation',lesson.done);
 }
 if(lesson.mode==='after'){
   delete lesson.prev;
   if(lesson.i+1===chapter().steps.length){
     lesson.mode='done';if(!lesson.done.includes(lesson.n))lesson.done.push(lesson.n);
   }else{lesson.i++;lesson.mode='before'}
 }else if(lesson.mode==='situation')lesson.mode='before';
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
 if(b.hasAttribute('data-tutorial'))return guidePanel('list');
 if(k==='close'){guideDialog.close();if(lesson)paintCoach();return}
 if(k==='resume'||k==='unit'){
   let saved;try{saved=JSON.parse(localStorage.getItem(lessonKey))}catch{}
   return k==='resume'?toggleGuide(saved.n,saved.i,saved.mode,saved.done):toggleGuide(+b.dataset.unit,0,'situation',lesson?.done||saved?.done||[]);
 }
 if(!lesson)return;
 if(k==='exitYes'||k==='practice')return leaveLesson(k==='practice');
 if(k==='term'||k==='book'||k==='list'||k==='exit')return guidePanel(k,b.dataset.word);
 if(k==='next')return nextGuide();
 if(k==='read'){guideDialog.close();return runStep()}
 if(b.classList.contains('jc-mark')&&lesson.mode==='before'){
   const st=stepNow();
   if(st.deal)return guidePanel('deal');
   if(st.result){showPanel('result');$('panel').close();return guidePanel('result')}
   if(b.dataset.vote){boardControl(b);paintCoach();return}
   return runStep();
 }
 $('jc-hint').textContent='지금은 '+chapter().title+' 연습 중입니다. 강조된 곳만 선택하세요.';
},true);
