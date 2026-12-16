(function(){
'use strict';
const E=window.BirthOfThePost,T=window.PostTutorial,M=window.PostMap;
const key='birthofthepost-tutorial-v1';
window.PostCoach=function({root,storage,show,close,btn,esc,state,hold,update,leave}){
 let progress=null,timer=0,frame=0,changes=null,focus=[],sub=false,saveError='';
 const active=()=>!!progress;
 const lesson=()=>T.lessons[progress.lesson-1],task=()=>lesson().steps[progress.step-1];
 const at=stage=>progress.stage===stage;
 const label=T.text;
 const nav=(name,str,cl='')=>btn('learn:'+name,str,cl);
 const box=(selector)=>root.querySelector(selector);
 function read(){
   try{
    const p=JSON.parse(storage.getItem(key));
    if(p&&Number.isInteger(p.lesson)&&Number.isInteger(p.step)&&T.lessons[p.lesson-1]?.steps[p.step-1]&&
      Array.isArray(p.answers)&&Array.isArray(p.completed)&&['before','after','end'].includes(p.stage))return p
   }catch{}
 }
 function save(on=true){
   try{storage.setItem(key,JSON.stringify({...progress,active:on}));saveError=''}
   catch{saveError='연습 진도를 저장할 공간이 부족합니다.'}
 }
 function clear(){
   clearTimeout(timer);cancelAnimationFrame(frame);document.getElementById('spotlight')?.remove();focus=[]
 }
 function rebuild(){
   clear();sub=false;
   // Replay just this short lesson so the saved choices, previous step and diff stay in sync.
   const {lesson:n,step,answers}=progress;
   let s=T.setup(n);changes=null;
   for(let i=0;i<step;i++){
     s.tutorial.step=i+1;
     const t=lesson().steps[i];
     if(i===step-1&&at('before')||!t.expect.length)continue;
     const a=t.target==='city'?t.expect[0]:E.legal(s)[answers[i]];
     const res=T.perform(s,a);
     if(res.error)throw Error(res.error);
     changes={...T.diff(s,res.state,res.actions),inspect:res.inspect};
     s=res.state
   }
   if(!at('after'))changes=null;
   progress.state=s;save();update(s,changes)
 }
 function go(n){
   close();Object.assign(progress,{lesson:n,step:1,stage:'before',answers:[]});rebuild()
 }
 function enter(auto=false){
   if(active()){list();return true}
   const p=read();if(auto&&!p?.active)return false;
   close();hold();progress=p||{completed:[],lesson:1,step:1,stage:'before',answers:[]};
   try{rebuild()}catch{go(progress.lesson)}
   return true
 }
 function advance(){
   if(at('end')){
     if(progress.lesson===11){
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
   if(at('before')&&progress.step===1){
     if(progress.lesson>1)go(progress.lesson-1);else list();return
   }
   if(at('before'))progress.step--;
   progress.stage='before';progress.answers.length=progress.step-1;rebuild()
 }
 function exit(practice){
   clear();close();save(false);progress=null;changes=null;leave(practice)
 }
 function list(){
   clearTimeout(timer);
   show('튜토리얼 · 과 목록','<div class="lessons">'+T.lessons.map((l,i)=>nav('go-'+(i+1),
    (i+1)+'과　'+label(l.title)+(progress.completed.includes(i+1)?' ✓':'')+(progress.lesson===i+1?' · 현재':''),progress.lesson===i+1?'chosen':'')).join('')+'</div>')
 }
 function panel(options){
   const n=progress.lesson,t=task(),end=at('end'),after=at('after');
   const dots=lesson().steps.map((_,i)=>'<i class="'+(progress.step>i+1||end?'past':i+1===progress.step?'here':'')+'"></i>').join('');
   const title='<div class="lesson-title"><b>'+n+'/11 · '+label(lesson().title)+'</b><span aria-label="'+progress.step+'단계">'+dots+'</span></div>';
   const lines=after&&changes.inspect!=null?['연결 도시　'+E.roads[changes.inspect].map(i=>E.cityNames[i]).join(' · ')]:changes?.lines;
   const summary=after?'<div class="summary" aria-live="polite"><b>무엇이 바뀌었나'+(changes.actor?' · 상대':'')+'</b><ul>'+lines.map(v=>'<li>'+esc(v)+'</li>').join('')+'</ul><p>'+label(t.after.meaning)+'</p></div>':'';
   const recap=end?'<div class="recap"><b>이번 과에서 배운 것</b>'+lesson().summary.map(v=>'<p>'+label(v)+'</p>').join('')+'</div>':'';
   const next=end?(n===11?'연습 게임 시작':'다음 과'):after||!t.expect.length?'다음':'';
   const navBar='<div class="lesson-nav">'+nav('prev','이전')+nav('list','과 목록')+nav('exit','나가기')+(end?nav('again','다시 하기'):'')+
    (next?nav('next',next,'primary'):t.auto?nav('auto','지금 보기'):'')+'</div>';
   const groups=t.target==='regions'&&at('before')?'<div class="key">'+Object.keys(E.groups).map(k=>'<span>'+k.split('/').map(x=>'<i style="background:'+M.colors[x]+'"></i>').join('')+label('{group:'+k+'}')+'</span>').join('')+'</div>':'';
   const needOptions=['place','admin','end','close','maker'].includes(t.target);
   return '<section class="lesson" data-step="'+t.id+'" data-stage="'+progress.stage+'">'+title+
    (saveError?'<small>'+saveError+'</small>':'')+groups+
    (after&&state().phase==='place'?'<div class="peek">'+options+'</div>':'')+summary+recap+
    (!after&&!end&&needOptions?options:'')+navBar+'</section>'
 }
 function getTargets(){
   const t=task(),x=t.expect[0],id=E.names.indexOf(x?.city),sel={
     score:'.seat',rival:'.seat',master:'.prompt strong',regions:'.status',group:'[data-do="group:2"]',status:'.status',
     carriage:'.carriage',city:'[data-do="city:'+id+'"]',market:!x?.city?'.market':'[data-idx="'+E.legal(state()).findIndex(a=>T.matches(a,x))+'"]',
     hand:'[data-do="hand:'+id+'"]',end:'.extras .end',admin:'.extras .admin',close:'.extras .close',maker:'.extras .maker',
     place:sub?'[data-do="confirm"]':'.compare'
   };
   if(t.target==='master')return [box('.round')];
   if(t.target==='rival')return [box('[data-do="seat:1"]')];
   if(t.target==='place'&&!sub&&t.id==='8-3')return [box('[data-plan="'+E.legal(state()).findIndex(a=>T.allowed(state(),a))+'"]')];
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
   const notes=box('.summary ul');
   if(notes&&notes.scrollHeight>notes.clientHeight+1)box('.summary b').insertAdjacentHTML('beforeend','<small>더 보기 ↓</small>');
   if(!at('before'))return;
   const t=task(),target=t.target;
   if(target==='master')box('.round').title=E.helpers.master;
   if(target==='group')E.groups['Schweiz/Tyrol'].forEach(id=>box('[data-do="city:'+id+'"]').classList.add('neighbor'));
   if(target==='city')M.inspect(box('.map'),E.names.indexOf(t.expect[0].city));
   focus=getTargets().filter(Boolean);

   focus.forEach(el=>el.classList.add('pulse'));
   const el=document.createElement('div');el.id='spotlight';
   const title=sub?'선택한 배치를 확정하세요':label(t.before.title);
   const choice=box('[data-plan][aria-pressed=true]');
   const plan=choice&&E.legal(state())[Number(choice.dataset.plan)];
   const comparison=t.id==='6-2'&&plan?.mode==='each'?label('지역별로 두 곳을 선택했어요. {region:Baiern} 전체를 고르면 한 곳을 더 세울 수 있어요.'):'';
   const why=sub?(comparison||'점선이 표시된 도시에 우체국을 놓습니다. 별표가 있으면 지역 타일도 받습니다.'):label(t.before.why);
   el.innerHTML='<div class="shade"></div><div class="bubble" role="status"><b>'+title+'</b><p>'+why+'</p>'+
     (t.before.rule?'<small>'+label(t.before.rule)+'</small>':'')+(target==='scores'?scores():'')+
     '<p class="mistake"></p></div>';
   document.body.append(el);position();frame=requestAnimationFrame(position);
   if(t.auto)timer=setTimeout(()=>{if(active()&&task()===t&&at('before')&&!document.querySelector('dialog[open]'))act()},2200)
 }
 function position(){
   const el=document.getElementById('spotlight');if(!el||!active())return;
   const bubble=el.querySelector('.bubble'),nav=box('.lesson-nav');
   const guide=box('.lesson'),r=focus[0]?.getBoundingClientRect();
   const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
   let holes=[...focus,nav,box('.lesson-title')];
   if(task().target==='regions')holes.push(box('.key'));
   if(task().target==='group'||task().target==='city')holes.push(box('.map'));
   if(task().target==='place')holes.push(box('.map'),box('.confirm'));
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
     top=above?r.top-bh-10:r.bottom+10;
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
   const s=state(),t=task(),a=t.target==='city'?t.expect[0]:E.legal(s)[index];
   if(!t.auto&&!T.allowed(s,a))return fail(a);
   progress.answers[progress.step-1]=index??null;
   progress.stage='after';rebuild()
 }
 function handle(ev,b,choices,preview,selected){
   const key=b?.dataset.do||'', [cmd,val]=key.split(':'),i=Number(val);
   if(cmd==='close'||cmd==='rules'||cmd==='tutorial')return false;
   if(cmd==='learn'){
     if(val.startsWith('go-'))go(+val.slice(3));
     else if(val==='next')advance();
     else if(val==='prev')back();
     else if(val==='again')go(progress.lesson);
     else if(val==='list')list();
     else if(val==='exit'||val==='practice')exit(val==='practice');
     else if(val==='cancel')close();
     else if(val==='auto'&&task().auto&&at('before'))act();
     return true
   }
   if(!at('before'))return true;
   const t=task(),s=state();
   if(t.target==='place'){
     if(cmd==='expand'&&!sub)return false;
     if(cmd==='move'&&T.allowed(s,choices[i])){
       preview(i,true);sub=true;paint();return true
     }
     if(cmd==='confirm'&&sub&&T.allowed(s,choices[selected()])){act(selected());return true}
   }
   if(!t.auto&&t.expect.length&&focus.some(el=>el.contains(ev.target))){
     if(t.target==='city'){act();return true}
     const index=cmd==='hand'?choices.findIndex(a=>a.id===i&&T.allowed(s,a)):cmd==='public'?+b.dataset.idx:cmd==='move'?i:-1;
     if(T.allowed(s,choices[index])){act(index);return true}
   }
   fail({type:cmd,id:i},t.target==='master'?'카드를 두 장 받는 대신 이번에는 다른 조력자를 쓸 수 없어요.':'');
   return true
 }
 window.addEventListener('resize',()=>{if(active())position()});
 document.getElementById('detail').addEventListener('close',()=>{if(active()&&at('before')&&task().auto)paint()});
 return {get active(){return active()},resume:()=>enter(true),enter,panel,paint,handle}
}
})();
