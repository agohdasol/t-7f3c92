'use strict';
const assert=require('node:assert/strict'),E=require('../assets/2026-12-16-birth-of-the-post-r1/engine.js'),T=require('../assets/2026-12-16-birth-of-the-post-r1/tutorial.js');
const valid=s=>assert.deepEqual(E.validate(s),{ok:true});
let count=0;
function verify(raw){
 assert.ok(raw);assert.doesNotMatch(raw.replace(/\{[^}]+\}/g,''),/[a-zA-Z]/);
 assert.doesNotMatch(T.text(raw),/[{}a-zA-Z]|undefined/)
}
for(const [i,n] of E.names.entries()){
 const name=E.cityNames[i],c=(name.at(-1).charCodeAt()-44032)%28;
 for(const [j,f] of Object.entries({'을':c?'을':'를','이':c?'이':'가','은':c?'은':'는','와':c?'과':'와','으로':c&&c!==8?'으로':'로'}))
  assert.equal(T.text('{city:'+n+'|'+j+'}'),name+f)
}
for(const [i,lesson] of T.lessons.entries()){
 let s=T.setup(i+1);valid(s);assert.equal(s.tutorial.lesson,i+1);
 verify(lesson.title);lesson.summary.forEach(verify);
 for(const [j,task] of lesson.steps.entries()){
  count++;s.tutorial.step=j+1;assert.equal(T.current(s),task);
  verify(task.before.title);verify(task.before.why);if(task.before.rule)verify(task.before.rule);
  Object.values(task.wrong).forEach(verify);
  if(!task.expect.length)continue;
  verify(task.after.meaning);
  if(task.id==='4-2'){
    const prev=JSON.stringify(s),bad=T.perform(s,{type:'play',id:E.names.indexOf('Basel'),side:'right'});
    assert.equal(JSON.stringify(bad.state),prev);assert.match(bad.error,/바젤.*도로/);
  }
  const choices=E.legal(s);
  if(task.id==='6-2'||task.id==='10-1')assert.ok(s.market.every(n=>!E.sides(s.players[0].route,n).length));
  const a=['inspect','chip'].includes(task.expect[0].type)?task.expect[0]:choices.find(x=>T.matches(x,task.expect[0]));
  if(!task.auto)assert.ok(a,task.id+' missing choice');
  const prev=s,res=T.perform(s,a);assert.ok(!res.error,task.id+' '+res.error);
  s=res.state;valid(s);
  const d=T.diff(prev,s,res.actions);
  assert.doesNotMatch(d.lines.join(),/[A-Za-z{}]/);
  const p=s.players[0];
  switch(task.id){
   case '1-5':assert.equal(E.roads[res.inspect].length,7);break;
   case '1-6':assert.equal(E.roads[res.inspect].length,1);break;
   case '4-2':assert.deepEqual(d.route,{from:1,to:2,delta:1});break;
   case '7-6':assert.deepEqual(d.offices,{from:0,to:3,delta:3});assert.equal(d.carriage.delta,3);assert.equal(d.score.delta,7);assert.equal(d.tiles[0].value,2);assert.equal(s.phase,'trim');break;
   case '8-4':assert.equal(p.carriage,5);break;
   case '9-4':assert.ok(p.tiles.some(t=>t.key==='Schweiz/Tyrol'&&t.value===3));break;
   case '10-2':assert.deepEqual(p.route,[E.names.indexOf('Pilsen')]);break;
   case '11-4':assert.ok(p.tiles.some(t=>t.key==='gameEnd'));assert.equal(s.current,1);break;
   case '11-6':assert.deepEqual(s.result,E.results(s));assert.equal(s.players[1].turns,1);break;
  }
 }
}
// Walk the alternatives too, including each legal placement and both ways to get Munich.
function finish(s,j=0){
 const t=T.lessons[s.tutorial.lesson-1].steps[j];
 if(!t){
   if(s.tutorial.lesson===11){assert.ok(s.result);assert.deepEqual(s.result,E.results(s))}
   return
 }
 s.tutorial.step=j+1;
 if(!t.expect.length)return finish(s,j+1);
 const options=t.auto?[null]:E.legal(s).filter(a=>T.allowed(s,a));
 assert.ok(options.length,t.id+' blocked');
 for(const a of options){
   const r=T.perform(s,a);assert.ok(!r.error,t.id+' '+r.error);valid(r.state);
   finish(r.state,j+1)
 }
}
for(let lesson=7;lesson<=11;lesson++)finish(T.setup(lesson));
assert.equal(T.lessons.length,12);
assert.equal(T.study.length,T.lessons.length);
for(const chapter of T.study){
 for(const key of ['question','link','decision','quiz','answer'])verify(chapter[key]);
}
for(const line of [...T.tour,...T.manual].flat(2))verify(line);
const oldSeven=T.setup(7);oldSeven.tutorial.step=1;
const placing=T.perform(oldSeven,E.legal(oldSeven).find(a=>a.type==='close')).state;
placing.tutorial.step=6;
const oldPlan=T.perform(placing,E.legal(placing).find(a=>a.mode==='each'));
assert.equal(E.score(oldPlan.state.players[0]).total,-14);
const sample=T.setup(12).market;
for(const name of ['Kempten','Zürich','Basel'])assert.ok(sample.includes(E.names.indexOf(name)));
for(const name of ['Kempten','Basel'])assert.ok(E.roads[E.names.indexOf(name)].includes(E.names.indexOf('Zürich')));
const known=new Set();
const terms={'마차':'마차','보너스 타일':'보너스 타일','지역 타일':'지역 타일','긴 경로 타일':'긴 경로 타일','더미':'더미','묶음':'지역 · 묶음','★':'★','+점수':'+점수'};
const check=(raw,id)=>{
 const line=T.text(raw);
 assert.doesNotMatch(line,/두 번째 도시를 연결|점수가 높은 순서입니다|하위 타일|이전 마차 점수와 합치지/);
 for(const [word,key] of Object.entries(terms))if(line.includes(word))assert.ok(known.has(key),id+' before defining '+word)
};
for(const [i,l] of T.lessons.entries()){
 const s=T.setup(i+1),intro=T.situation(s);
 assert.ok(intro.goal&&intro.route&&intro.hand&&intro.offices&&intro.carriage);
 verify(l.intro);check(l.intro,i+1);
 for(const t of l.steps){
   for(const k of t.terms){assert.ok(T.glossary[k]);known.add(k)}
   for(const raw of [t.before.title,t.before.why,t.before.rule,t.after.meaning,...Object.values(t.wrong)])check(raw,t.id)
 }
 l.summary.forEach(v=>check(v,i+1))
}
assert.equal(known.size,Object.keys(T.glossary).length);
for(const [lesson,step,target] of [[1,3,5],[4,4,5],[5,5,6],[6,2,6],[7,2,3],[8,3,4],[10,6,6],[11,5,5]]){
 const p=T.migrate({active:true,lesson,step,stage:'after',answers:Array(step).fill(3),completed:[1,2,6,11]});
 assert.equal(p.lesson,lesson===1?1:lesson+1);
 assert.equal(p.step,target);assert.equal(p.answers[target-1],3);assert.deepEqual(p.completed,[1,3,7,12]);
 assert.deepEqual(T.migrate(p),p)
}
const base=T.setup(7),p=base.players[0];
const rows=E.plans(p).map(a=>({a,v:E.preview(base,p,a.ids)})).sort((a,b)=>b.v.gain-a.v.gain);
base.tutorial.step=5;
assert.equal(T.tip(base,rows).rule,'우체국 3 + 마차 2 + 타일 2 = 7점');
base.stacks.route5.shift();
const changed=rows.map(({a})=>({a,v:E.preview(base,p,a.ids)}));
assert.equal(T.tip(base,changed).rule,'우체국 3 + 마차 2 + 타일 1 = 6점');
console.log(T.lessons.length,'lessons',count,'steps, 110 particles passed');
