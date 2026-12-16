// Compose only this game's tutorial before the native mobile wrappers are applied.
const fs=require('node:fs'),path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
module.exports=function rewrite(raw){
 const start=raw.indexOf('teotihuacan=')+'teotihuacan='.length;
 let doc=JSON.parse(raw.slice(start).trim().replace(/;$/,''));
 function replace(from,to){
  if(doc.split(from).length!==2)throw Error('Check tutorial source at '+from.slice(0,70));
  doc=doc.replace(from,()=>to);
 }
 function section(from,until,to){
  const i=doc.indexOf(from),j=doc.indexOf(until,i);
  if(i===-1||j===-1)throw Error(from);
  replace(doc.slice(i,j),to);
 }
 replace('const api={lessons,explain,changes,production};',read('steps.js')+'\nconst api={lessons,explain,changes,production,cues,summaries,situation,colorCount};');
 replace("s.tutorial={version:1,status:'active'}","s.tutorial={version:1,status:'active',ui:{stage:'intro'}}");
 replace("const next=G.act(s,a);if(active(s)","const next=G.act(s,a);if(next.tutorial)delete next.tutorial.ui;if(active(s)");
 section('function guide(s){if(!active(s))','const API={lessons,setup,active,complete,lesson',read('flow.js')+'\n');
 replace('lesson,recommend,guide,legal,act};','lesson,recommend,guide,legal,act,scene,advance,revisit};');
 replace("도착 전 '+colors+'색이 있어","도착 전에 있던 일꾼의 색 수는 '+colors+'입니다. 그래서");
 replace("effect=e.colors+'색 + 1 = 카카오 '","effect='색 수 '+e.colors+' + 1 = 카카오 '");
 replace('</head>','<style>'+read('study.css')+'</style></head>');
 replace('<main><section id="local-turn-bar"','<section id="study" hidden aria-label="10턴 실습"></section><dialog id="study-dialog"></dialog><main><section id="local-turn-bar"');
 replace('function render(){\n if(!$(\'setup-dialog\')',`function render(){
 const studying=T.active(state)||T.complete(state);
 document.body.classList.toggle('studying',studying);
 $('study').hidden=!studying;
 if(studying){stopAI();actions=T.legal(state);renderStudy();return;}
 if($('study').childElementCount)$('study').replaceChildren();
 if(!$('setup-dialog')`);
 replace('renderPanel();highlightTutorial();scheduleAI();','renderPanel();scheduleAI();');
 replace("if(T.complete(state)||$('tutorial-intro').open||timer","if(T.active(state)||T.complete(state)||$('tutorial-intro').open||timer");
 section(" if(panelType==='tutorial'){const g=", "\n", " if(panelType==='tutorial')pages=[tutorialExplanation(T.guide(state))];\n");
 section('function tutorialExplanation(g){','function tutorialResult(){',read('screen.js')+'\n');
 replace("const b=e.target.closest('[data-worker]');if(e.pointerType", "if(T.active(state))return;const b=e.target.closest('[data-worker]');if(e.pointerType");
 return raw.slice(0,start)+JSON.stringify(doc).replaceAll('<','\\u003c')+';';
};
if(require.main===module){
 const games=require('../games.json');
 for(const key of Object.keys(games))if(key!=='teotihuacan')delete games[key];
 require('../compile.cjs');
}
