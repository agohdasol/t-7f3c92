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
  if(task.id==='3-2'){
    const prev=JSON.stringify(s),bad=T.perform(s,{type:'play',id:E.names.indexOf('Basel'),side:'right'});
    assert.equal(JSON.stringify(bad.state),prev);assert.match(bad.error,/바젤.*도로/);
  }
  const choices=E.legal(s);
  if(task.id==='5-2'||task.id==='9-1')assert.ok(s.market.every(n=>!E.sides(s.players[0].route,n).length));
  const a=task.target==='city'?task.expect[0]:choices.find(x=>T.matches(x,task.expect[0]));
  if(!task.auto)assert.ok(a,task.id+' missing choice');
  const prev=s,res=T.perform(s,a);assert.ok(!res.error,task.id+' '+res.error);
  s=res.state;valid(s);
  const d=T.diff(prev,s,res.actions);
  assert.doesNotMatch(d.lines.join(),/[A-Za-z{}]/);
  const p=s.players[0];
  switch(task.id){
   case '1-3':assert.equal(E.roads[res.inspect].length,7);break;
   case '1-4':assert.equal(E.roads[res.inspect].length,1);break;
   case '3-2':assert.deepEqual(d.route,{from:1,to:2,delta:1});break;
   case '6-2':assert.deepEqual(d.offices,{from:0,to:3,delta:3});assert.equal(d.carriage.delta,3);assert.equal(d.score.delta,7);assert.equal(d.tiles[0].value,2);assert.equal(s.phase,'trim');break;
   case '7-3':assert.equal(p.carriage,5);break;
   case '8-3':assert.ok(p.tiles.some(t=>t.key==='Schweiz/Tyrol'&&t.value===3));break;
   case '9-2':assert.deepEqual(p.route,[E.names.indexOf('Pilsen')]);break;
   case '10-4':assert.ok(p.tiles.some(t=>t.key==='gameEnd'));assert.equal(s.current,1);break;
   case '10-6':assert.deepEqual(s.result,E.results(s));assert.equal(s.players[1].turns,1);break;
  }
 }
}
// Walk the alternatives too, including each legal placement and both ways to get Munich.
function finish(s,j=0){
 const t=T.lessons[s.tutorial.lesson-1].steps[j];
 if(!t){
   if(s.tutorial.lesson===10){assert.ok(s.result);assert.deepEqual(s.result,E.results(s))}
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
for(let lesson=6;lesson<=10;lesson++)finish(T.setup(lesson));
assert.equal(T.lessons.length,11);
console.log(T.lessons.length,'lessons',count,'steps, 110 particles passed');
