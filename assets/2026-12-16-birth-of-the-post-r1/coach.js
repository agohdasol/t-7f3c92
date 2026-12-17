(function(){
'use strict';
const E=window.BirthOfThePost,T=window.PostTutorial,M=window.PostMap;
const key='birthofthepost-tutorial-v1';
window.PostCoach=function({root,storage,show,close,btn,esc,state,hold,update,leave,plans,lookup}){
 let progress=null,previousTip=null,frame=0,changes=null,focus=[],sub=false,saveError='';
 const completedAnswers=new Map();
 const active=()=>!!progress;
 const lesson=()=>T.lessons[progress.lesson-1],task=()=>lesson().steps[progress.step-1];
 const at=stage=>progress.stage===stage;
 const label=T.text;
 const nav=(name,str,cl='')=>btn('learn:'+name,str,cl);
 const box=(selector)=>root.querySelector(selector);
 function read(){
   try{
    const p=T.migrate(JSON.parse(storage.getItem(key)));
    if(p&&Number.isInteger(p.lesson)&&Number.isInteger(p.step)&&T.lessons[p.lesson-1]?.steps[p.step-1]&&
      Array.isArray(p.answers)&&Array.isArray(p.completed)&&['intro','before','after','end'].includes(p.stage))return p
   }catch{}
 }
 function save(on=true){
   try{storage.setItem(key,JSON.stringify({...progress,active:on}));saveError=''}
   catch{saveError='연습 진도를 저장할 공간이 부족합니다.'}
 }
 function clear(){
   cancelAnimationFrame(frame);document.getElementById('spotlight')?.remove();focus=[]
 }
 function rebuild(){
   clear();sub=false;
   // Replay just this short lesson so the saved choices, previous step and diff stay in sync.
   const {lesson:n,step,answers}=progress;
   let s=T.setup(n);changes=null;previousTip=null;
   for(let i=0;i<step;i++){
     s.tutorial.step=i+1;
     const t=lesson().steps[i];
     if(i===step-1&&(at('before')||at('intro')))continue;
     if(i===step-(at('before')?2:1)){
       const p=s.players[0],rows=p.route.length<3?[]:E.plans(p).map(a=>({a,v:E.preview(s,p,a.ids)})).sort((a,b)=>b.v.gain-a.v.gain);
       previousTip=T.tip(s,rows)
     }
     if(!t.expect.length)continue;
     const a=['inspect','chip'].includes(t.expect[0]?.type)?t.expect[0]:E.legal(s)[answers[i]];
     const res=T.perform(s,a);
     if(res.error)throw Error(res.error);
     changes={...T.diff(s,res.state,res.actions),inspect:res.inspect,chip:res.chip};
     s=res.state
   }
   if(!at('after'))changes=null;
   if(at('end'))completedAnswers.set(n,answers.slice());
   progress.state=s;save();update(s,changes)
 }
 function go(n){
   close();Object.assign(progress,{lesson:n,step:1,stage:'intro',answers:[]});rebuild()
 }
 function enter(auto=false){
   if(active()){list();return true}
   const p=read();if(auto&&!p?.active)return false;
   close();hold();completedAnswers.clear();progress=p||{version:2,completed:[],lesson:1,step:1,stage:'intro',answers:[]};
   try{rebuild()}catch{go(progress.lesson)}
   if(!p)tour()
   return true
 }
 function advance(){
   if(at('intro')){progress.stage='before';return rebuild()}
   if(at('end')){
     if(progress.lesson===T.lessons.length){
       show('연습 게임 시작','<p>2인 · 컴퓨터 쉬움으로 시작합니다.</p><p class="warning">새 게임을 시작하면 기존 진행 상황을 덮어씁니다.</p>'+
         nav('practice','새 게임 시작','primary')+nav('cancel','취소'));return
     }
     return go(progress.lesson+1)
   }
   if(at('before')&&task().expect.length)return;
   if(progress.step===lesson().steps.length){
     if(!progress.completed.includes(progress.lesson))progress.completed.push(progress.lesson);
     progress.stage='end'
   }else{progress.step++;progress.stage='before'}
   rebuild()
 }
 function back(){
   if(sub)return rebuild();
   if(at('before')&&progress.step===1){progress.stage='intro';return rebuild()}
   if(at('intro')){
     const prev=progress.lesson-1,answers=completedAnswers.get(prev);
     if(!prev)return list();
     if(!answers)return go(prev);
     Object.assign(progress,{lesson:prev,step:T.lessons[prev-1].steps.length,stage:'end',answers:answers.slice()});
     return rebuild()
   }
   const undo=at('after');
   if(at('before'))progress.step--;
   progress.stage=!undo&&task().expect.length?'after':'before';
   if(at('before'))progress.answers.length=progress.step-1;
   rebuild()
 }
 function exit(practice){
   clear();close();save(false);progress=null;changes=null;leave(practice)
 }
 function askExit(){
   show('튜토리얼을 나갈까요?','<p>진행 위치는 저장됩니다.</p><div class="exit-actions">'+
     nav('leave','나가기')+nav('cancel','계속하기','primary')+'</div>');
   document.querySelector('.exit-actions .primary').focus()
 }
 function list(){
   show('튜토리얼 · 과 목록','<div class="lessons">'+nav('tour-0','처음 안내')+nav('terms','용어 사전','primary')+T.lessons.map((l,i)=>nav('go-'+(i+1),
    (i+1)+'과　'+label(l.title)+(progress.completed.includes(i+1)?' ✓':'')+(progress.lesson===i+1?' · 현재':''),progress.lesson===i+1?'chosen':'')).join('')+'</div>')
 }
 function dictionary(keys){
   return '<dl class="definitions">'+keys.map(k=>'<div><dt>'+k+'</dt> <dd>'+label(T.glossary[k])+'</dd></div>').join('')+'</dl>'
 }
 function tour(page=0){
   const [title,first,second]=T.tour[page],last=page===T.tour.length-1;
   show('처음 안내　'+(page+1)+' / '+T.tour.length,
     '<section class="tour"><h3>'+title+'</h3><p>'+first+'</p><p>'+second+'</p></section>'+
     '<div class="study-actions">'+(page?nav('tour-'+(page-1),'이전'):nav('list','과 목록'))+
     nav(last?'cancel':'tour-'+(page+1),last?'판으로 가기':'다음','primary')+'</div>')
 }
 function reference(quiz=false){
   const s=state(),n=progress.lesson,info=T.study[n-1],x=T.situation(s),p=s.players[0];
   const phase={draw:'가져오기',play:'내기',close:'마감 또는 유지',place:'우체국 배치',trim:'손패 정리',finished:'최종 정산'};
   const section=(title,body)=>'<section><h3>'+title+'</h3><p>'+label(body)+'</p></section>';
   const proof='<section><h3>조건을 바꿔 보세요</h3><p>'+label(info.quiz)+'</p><details><summary>답과 이유 보기</summary><p>'+label(info.answer)+'</p></details></section>';
   const status='<section><h3>지금 판에서 찾기</h3><dl class="readings">'+[
     ['진행',s.result?phase.finished:(s.trigger!==null?'마지막 라운드':'연습 판')+'　'+(s.current?E.playerName(E.who(s))+' 차례':'내 차례')+'　'+phase[s.phase]],
     ['내 경로',x.route],['내 손패',p.hand.map(i=>E.cityNames[i]).join(', ')||'없음'],
     ['내 마차',x.carriage],['내 우체국','세운 곳 '+x.offices+' / 남은 수 '+E.left(p)+'개'],
     ['현재 점수','마차 '+E.score(p).carriage+'점 + 타일 '+E.score(p).bonus+'점 − '+E.left(p)+'점 = '+E.score(p).total+'점']
   ].map(([k,v])=>'<dt>'+k+'</dt><dd>'+v+'</dd>').join('')+'</dl></section>';
   const explain=(prefix,tip)=>tip?section(prefix+'　'+tip.title,[tip.why,tip.rule].filter(Boolean).join(' ')):'';
   const current=at('before')?T.tip(s,plans()):null;
   const next=T.study[n];
   show(n+'과　'+(quiz?'복습':'과 설명'),'<div class="study"><div class="study-actions">'+nav('terms','용어 사전')+nav('tour-0','처음 안내')+'</div>'+
    (quiz?proof+section('다음 목표',next?next.question:'이제 안내 없이 첫 경로를 만들어 보세요.'):'')+
    section(label(info.question),info.link)+(current?explain('지금 안내',current):'')+
    explain('직전 안내',previousTip)+section('선택을 비교하는 방법',info.decision)+status+
    (quiz?'':proof)+'<div class="study-actions">'+nav('cancel','판으로 가기','primary')+'</div></div>')
 }
 function meaning(){
   if(task().id==='7-6'){
     // Older lessons also allowed a two-office allocation. Replay its actual score.
     const {offices,score}=changes;
     return '우체국 '+offices.delta+'개로 감점이 '+offices.delta+'점 줄고 마차와 타일로 '+(score.delta-offices.delta)+'점을 받았습니다. 내 점수가 '+score.from+'점에서 '+score.to+'점으로 올랐습니다.'
   }
   return label(task().after.meaning)
 }
 function review(){
   show('무엇이 바뀌었나요?', '<section class="study"><h3>'+E.playerName(state().players[changes.actor])+'의 행동 결과</h3><p>'+
     meaning()+'</p><ul>'+lines().map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></section>'+
     nav('cancel','판으로 가기','primary'))
 }
 function lines(){
   if(changes.inspect!=null)return ['이어진 도시　'+E.roads[changes.inspect].map(i=>E.cityNames[i]).join(', ')];
   if(changes.chip)return [changes.chip==='group'?label('{group:Schweiz/Tyrol} 묶음의 세 도시를 강조했습니다.'):'마차 번호별 조건과 점수표를 열었습니다.'];
   return changes.lines
 }
 function intro(){
   const x=T.situation(state()),guide=T.study[progress.lesson-1];
   return '<div class="situation"><b>이번 과의 상황　'+label(guide.question)+'</b><p>'+label(guide.link)+'</p><p>내 경로　'+x.route+'</p>'+
     '<p>마차 '+x.carriage+'　우체국 '+state().players[0].offices.length+'곳　손패 '+x.hand+'</p></div>'
 }
 function detail(){
   if(!active()||at('intro')||at('end'))return '';
   const id=task().id;
   if(id==='2-1'&&at('after')||id==='2-2'||id==='7-7'||id==='8-1')return 'carriage';
   if(id==='2-4'&&at('after')||id==='2-5'||id==='9-1'||id==='9-4'&&at('after'))return 'Schweiz/Tyrol';
   return ''
 }
 function panel(options){
   const n=progress.lesson,t=task(),end=at('end'),after=at('after'),start=at('intro');
   const steps=progress.step+'/'+lesson().steps.length;
   const title='<div class="lesson-title"><b>'+n+'과　'+label(lesson().title)+'</b><small>'+steps+'</small>'+nav(end?'quiz':'about',end?'복습 문제':'과 설명','about')+
     btn('learn:exit','✕','exit','aria-label="튜토리얼 나가기" title="튜토리얼 나가기"')+'</div>';
   const rows=after?lines():[];

   const summary=after?'<div class="summary" aria-live="polite"><b>'+(changes.actor?'상대의 행동 결과':'무엇이 바뀌었나')+nav('review','변화 내역 '+rows.length+'개')+'</b><p>'+meaning()+'</p><ul>'+rows.slice(0,2).map(v=>'<li>'+esc(v)+'</li>').join('')+'</ul></div>':'';
   const recap=end?'<div class="recap"><b>이번 과에서 배운 것</b>'+lesson().summary.map(v=>'<p>'+label(v)+'</p>').join('')+'</div>':'';
   const next=end?(n===T.lessons.length?'연습 게임 시작':'다음 과'):start||after||!t.expect.length?'다음':'';
   const navBar='<div class="lesson-nav">'+nav('prev','이전')+nav('list','과 목록')+(end?nav('again','다시 하기'):'')+
    (next?nav('next',next,'primary'):t.auto?nav('auto','지금 보기','primary'):btn('learn:wait','위 안내대로 해 보세요','wait','disabled'))+'</div>';
   const groups=t.target==='regions'&&at('before')?'<div class="key">'+Object.keys(E.groups).map(k=>'<span>'+k.split('/').map(x=>'<i style="background:'+M.colors[x]+'"></i>').join('')+label('{group:'+k+'}')+'</span>').join('')+'</div>':'';
   const needOptions=['place','admin','end','close','maker','plans','modes','outcome','gain','star','forecast','makerForecast'].includes(t.target);
   const defs=at('before')&&t.terms.length?'<div class="term-box"><b>용어</b>'+dictionary(t.terms)+'</div>':'';
   return '<section class="lesson" data-step="'+t.id+'" data-stage="'+progress.stage+'">'+title+
    (saveError?'<small>'+saveError+'</small>':'')+(start?intro():'')+groups+defs+
    (after&&state().phase==='place'?'<div class="peek">'+options+'</div>':'')+summary+recap+
    (at('before')&&needOptions?options:'')+navBar+'</section>'
 }
 function getTargets(){
   const t=task(),x=t.expect[0],id=E.names.indexOf(x?.city),sel={
     score:'.seat',rival:'[data-do="seat:1"]',master:'.round',regions:'.status',group:'[data-do="group:2"]',status:'.status',
     carriage:'.carriage',table:'.carriage-table',stack:'.stack-points',route:'.personal .strip',city:'[data-do="city:'+id+'"]',
     market:!x?.city?'.market':'[data-idx="'+E.legal(state()).findIndex(a=>T.matches(a,x))+'"]',
     hand:'[data-do="hand:'+id+'"]',end:'.extras .end',admin:'.extras .admin',close:'.extras .close',maker:'.extras .maker',
     forecast:'.extras .close small',makerForecast:'.extras .maker small',plans:'.compare',outcome:'.compare .place small',
     gain:'.compare .place strong',star:'.compare .complete',place:sub?'[data-do="confirm"]':'.compare'
   };
   const many=selector=>Array.from(root.querySelectorAll(selector));
   if(t.target==='long')return many('.chip[data-kind^="route"]');
   if(t.target==='special')return many('.chip[data-kind="allProvinces"],.chip[data-kind="gameEnd"]');
   if(t.target==='modes')return many('.compare .place:nth-child(-n+2) .method');
   if(t.id==='9-4'&&!sub)return [box('[data-plan="'+E.legal(state()).findIndex(a=>T.allowed(state(),a))+'"]')];
   return sel[t.target]?[box(sel[t.target])]:[]
 }
 function scores(){
   const r=state().result;
   return '<table class="tally"><thead><tr><th>순위</th><th>마차</th><th>타일</th><th>감점</th><th>합계</th></tr></thead><tbody>'+
     r.rows.map(x=>'<tr><td>'+E.playerName(state().players[x.id])+'</td><td>'+x.carriage+'</td><td>'+x.bonus+'</td><td>−'+x.unplaced+'</td><th>'+x.total+'</th></tr>').join('')+'</tbody></table>'
 }
 function paint(){
   clear();root.querySelectorAll('.pulse').forEach(el=>el.classList.remove('pulse'));
   if(!active())return;
   if(changes?.inspect!=null)M.inspect(box('.map'),changes.inspect);

   if(!at('before'))return;
   const t=task(),target=t.target;
   if(target==='master')box('.round').title=E.helpers.master;
   if(target==='group'&&t.expect.length===0)E.groups['Schweiz/Tyrol'].forEach(id=>box('[data-do="city:'+id+'"]').classList.add('neighbor'));
   if(target==='city')M.inspect(box('.map'),E.names.indexOf(t.expect[0].city));
   focus=getTargets().filter(Boolean);

   focus.forEach(el=>el.classList.add('pulse'));
   const el=document.createElement('div');el.id='spotlight';
   const tip=T.tip(state(),plans());
   const title=sub?'선택한 배치를 확정하세요':tip.title;
   const choice=box('[data-plan][aria-pressed=true]');
   const chosen=choice&&plans().find(row=>row.i===Number(choice.dataset.plan));
   const why=sub?'점선으로 표시된 도시에 우체국을 놓습니다. '+T.breakdown(state().players[0],chosen).formula:tip.why;
   el.innerHTML='<div class="shade"></div><div class="bubble" role="status"><b>'+title+'</b><p>'+why+'</p>'+
     (!sub&&tip.rule?'<small>'+tip.rule+'</small>':'')+(target==='scores'?scores():'')+
     '<p class="mistake"></p></div>';
   document.body.append(el);position();frame=requestAnimationFrame(position);

 }
 function position(){
   const el=document.getElementById('spotlight');if(!el||!active())return;
   const bubble=el.querySelector('.bubble'),nav=box('.lesson-nav');
   const guide=box('.lesson'),targets=focus.map(e=>e.getBoundingClientRect());
   // A comparison can highlight more than one row. Keep the bubble clear of all of them.
   const r=targets.length&&{top:Math.min(...targets.map(b=>b.top)),bottom:Math.max(...targets.map(b=>b.bottom)),
    left:targets[0].left,width:targets[0].width};
   const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
   let holes=[...focus,nav,box('.lesson-title')];
   holes.push(box('.key'),box('.term-box'),box('.chip-info'));
   if(task().target==='group'||task().target==='city')holes.push(box('.map'));
   if(task().target==='place')holes.push(box('.map'),box('.confirm'));
   if(['plans','modes','gain','outcome','star'].includes(task().target))holes.push(box('.compare'));
   const w=innerWidth,h=innerHeight;
   const rects=holes.filter(Boolean).map(e=>{const b=e.getBoundingClientRect();return '<rect x="'+(b.left-2)+'" y="'+(b.top-2)+'" width="'+(b.width+4)+'" height="'+(b.height+4)+'" rx="7" fill="black"/>'}).join('');
   el.querySelector('.shade').innerHTML='<svg width="100%" height="100%" aria-hidden="true"><defs><mask id="holes"><rect width="100%" height="100%" fill="white"/>'+rects+'</mask></defs><rect width="100%" height="100%" mask="url(#holes)" fill="#001417" opacity=".57"/></svg>';
   const bh=bubble.offsetHeight,bw=bubble.offsetWidth;
   const x=r?r.left+r.width/2:w/2;
   const left=clamp(x-bw/2,7,w-bw-7),ceiling=w<1050?guide.getBoundingClientRect().top:h;
   let top=(ceiling-bh)/2;
   bubble.classList.remove('above','below');
   if(r){
     const above=r.top>=bh+14&&(r.bottom+bh+14>ceiling||r.top>ceiling*.56);
     top=above?Math.min(r.top,ceiling)-bh-10:r.bottom+10;
     bubble.classList.add(above?'above':'below');
     bubble.style.setProperty('--tail',clamp(x-left,18,bw-18)+'px')
   }
   bubble.style.left=left+'px';bubble.style.top=clamp(top,6,h-bh-6)+'px'
 }
 function fail(a,reason){
   const bubble=document.querySelector('.bubble');if(!bubble)return;
   bubble.querySelector('.mistake').textContent=reason||T.wrong(state(),a);
   bubble.classList.remove('shake');void bubble.offsetWidth;bubble.classList.add('shake');position()
 }
 function act(index){
   const s=state(),t=task(),a=['inspect','chip'].includes(t.expect[0]?.type)?t.expect[0]:E.legal(s)[index];
   if(!t.auto&&!T.allowed(s,a))return fail(a);
   progress.answers[progress.step-1]=index??null;
   progress.stage='after';rebuild()
 }
 function handle(ev,b,choices,preview,selected){
   const key=b?.dataset.do||'', [cmd,val]=key.split(':'),i=Number(val);
   if(cmd==='close'||cmd==='rules'||cmd==='tutorial')return false;
   if(cmd==='learn'){
     if(val.startsWith('go-'))go(+val.slice(3));
     else if(val.startsWith('tour-'))tour(+val.slice(5));
     else if(val==='about'||val==='quiz')reference(val==='quiz');
     else if(val==='review'&&changes)review();
     else if(val==='next')advance();
     else if(val==='prev')back();
     else if(val==='again')go(progress.lesson);
     else if(val==='list')list();
     else if(val==='terms')show('용어 사전',nav('list','과 목록')+dictionary(Object.keys(T.glossary)));
     else if(val==='exit')askExit();
     else if(val==='leave'||val==='practice')exit(val==='practice');
     else if(val==='cancel')close();
     else if(val==='auto'&&task().auto&&at('before'))act();
     return true
   }
   const t=task(),s=state();
   if(cmd==='seat'||cmd==='bonus'||cmd==='help'||cmd==='log')return false;
   if(cmd==='city'&&(b.closest('dialog')||!at('before')||t.target!=='city'||!focus.includes(b)))return false;
   if((cmd==='group'||cmd==='carriage')&&(!at('before')||!focus.includes(b)||t.expect[0]?.type!=='chip')){
     lookup(cmd,i);return true
   }
   if((cmd==='hand'&&(!at('before')||t.target!=='hand'))||
      (b?.closest('.market')&&(!at('before')||t.target!=='market'||!t.expect.length))){
     lookup('city',cmd==='hand'?i:s.market[Array.from(root.querySelectorAll('.market>*')).indexOf(b)]);return true
   }
   if(!at('before'))return true;
   if(t.target==='place'){
     if(cmd==='expand'&&!sub)return false;
     if(cmd==='move'&&T.allowed(s,choices[i])){
       if(t.id==='7-6'&&choices[i].mode!=='Baiern')return fail(choices[i]);
       preview(i,true);sub=true;paint();return true
     }
     if(cmd==='confirm'&&sub&&T.allowed(s,choices[selected()])){act(selected());return true}
   }
   if(!t.auto&&t.expect.length&&focus.some(el=>el.contains(ev.target))){
     if(['inspect','chip'].includes(t.expect[0].type)){act();return true}
     const index=cmd==='hand'?choices.findIndex(a=>a.id===i&&T.allowed(s,a)):cmd==='public'?+b.dataset.idx:cmd==='move'?i:-1;
     if(T.allowed(s,choices[index])){act(index);return true}
   }
   const alt=cmd==='move'?choices[i]:cmd==='public'?choices[+b.dataset.idx]:cmd==='hand'?choices.find(a=>a.id===i&&['play','carrier','discard','restart'].includes(a.type)):null;
   fail(alt||{type:cmd,id:i},t.target==='master'?'카드를 두 장 받는 대신 이번에는 다른 조력자를 쓸 수 없어요.':'');
   return true
 }
 window.addEventListener('resize',()=>{if(active())position()});

 return {get active(){return active()},detail,resume:()=>enter(true),enter,panel,paint,handle}
}
})();
