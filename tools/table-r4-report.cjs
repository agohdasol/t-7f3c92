// Run BEFORE=1 node tools/table-r4-check.cjs once on a checkout containing a03f291.
// Then run table-r4-check, table-r4-dialogs and table-r4-regression without BEFORE.
const fs=require('fs'),path=require('path'),profiles=require('./table-r3-source/profiles.json');
const base='work/table-ui-r4/',dest=(fs.existsSync('publish/index.html')?'publish/':'')+'docs/table-r4/';
const read=file=>JSON.parse(fs.readFileSync(base+file,'utf8')),mobile=['412x740','412x915','375x812','360x740','740x412'],before=read('before/run.json'),after=read('after/run.json'),dialog=read('dialogs.json'),features=read('features.json'),forced=read('forced.json');
const summary={games:0,restores:0,boardTargets:0,actionPreviews:0,largeTargets:0,checkedScreens:0,dialogs:0,aiTurns:0,boardMin:9999,targetMin:9999,infoMin:9999,infoMin375:9999,maxMatRatio:0,minRows:99,overlaps:0,leaks:0,failed:[]};
const fail=(...info)=>summary.failed.push(info);
const games={};
for(const part of ['before','after'])fs.mkdirSync(dest+part,{recursive:true});
const tabs={board:'보드',target:'대상 선택',personal:'내 판',market:'시장',opponents:'상대 비교'};
for(const [id,{title}]of Object.entries(profiles)){
 const prev=before.results[id],a=after.results[id],d=dialog.results[id],p=read(id+'-privacy.json'),f=features.results[id];
 if([a,d].some(t=>t.failure||t.errors.length||t.nativeDialogs.length||t.calls.length))fail(id,'dialogs or errors');
 if(!p.privacy?.masked||!p.opponentDetail?.open||!p.opponentDetail?.masked||p.errors.length||p.shellErrors.length||p.failure||!p.enter||!p.escape||!p.dialogEsc||p.menus!==1)fail(id,'privacy, keyboard or menu');
 if(features.failures.includes(id)||!f.preview.pure||!f.preview.compare)fail(id,'features');
 summary.games++;summary.aiTurns+=Number(d.first.ai)+Number(d.late.ai);summary.dialogs+=d.nativeDialogs.length+d.calls.length;
 const game=games[id]={title,dialogCheck:d,setupColors:a.setup,oldCalls:prev.calls.length,before:{},samples:{},privacy:p.privacy.masked&&p.opponentDetail.masked,features:f};
 if(!a.setup.length||a.setup.some(([fg,bg])=>fg!=='rgb(255, 255, 255)'||bg!=='rgb(21, 65, 61)'))fail(id,'setup');
 for(const [view,x]of Object.entries(prev['412x740late']))if(x&&typeof x==='object')game.before[view]={height:x.body,content:x.scroll,board:x.board};
 for(const size of [...mobile,'1440x900'])for(const phase of ['first','late']){
  const name=size+phase, t=a[name],portrait=mobile.slice(0,4).includes(size),desktop=size==='1440x900';
  if(!t?.board||!t.target0||!t.target1||!t.save){fail(id,name,'restore or target');continue}
  summary.restores++;
  const sample=game.samples[name]={save:t.save};
  if(size==='412x740'){summary.boardMin=Math.min(summary.boardMin,t.board.board);summary.targetMin=Math.min(summary.targetMin,t.target0.board,t.target1.board);if(t.board.board<500||t.board.hud>112)fail(id,name,'dimensions')}
  for(const [key,b] of Object.entries(t)){
   if(key==='save')continue;
   summary.checkedScreens++;summary.overlaps+=b.bad.length;summary.leaks+=b.leaks.length;
   if(b.bad.length||b.leaks.length||b.decor)fail(id,name,key,b.bad,b.leaks);
   if(!desktop&&b.dialogs.length)fail(id,name,key,b.dialogs);
   const decision=!desktop&&/^(target|action)/.test(key);
   if(decision){
    if(key.indexOf('Large')>=0)summary.largeTargets++;else if(key.startsWith('target'))summary.boardTargets++;else summary.actionPreviews++;
    if(b.steps!==6||!b.inView||b.clipped.length||!b.decision.every(x=>x.trim()))fail(id,name,key,b.inView,b.clipped,b.decision);
   }
   if(portrait&&['personal','market','opponents','records'].includes(key)){
    if(b.actions||!b.text.trim())fail(id,name,key,'action bar or empty');
    if(size==='412x740')summary.infoMin=Math.min(summary.infoMin,b.body);
    if(size==='375x812')summary.infoMin375=Math.min(summary.infoMin375,b.body);
    if(key==='personal')summary.maxMatRatio=Math.max(summary.maxMatRatio,b.scroll/b.body);
    if(key==='opponents'){summary.minRows=Math.min(summary.minRows,b.rows);if(b.scroll>b.body+2||b.rows<8)fail(id,name,'compare')}
   }
   const {text,...rest}=b;sample[key]=decision?rest:{board:b.board,body:b.body,scroll:b.scroll,labels:b.labels,rows:b.rows,overlaps:b.bad,leaks:b.leaks,dialogs:b.dialogs};
  }
 }
 for(const [dir,size]of [['before','412x740'],['after','412x740'],['after','360x740']])for(const tab of Object.keys(tabs)){
  const file=dir+'/'+id+'-'+size+'-'+tab+'.jpg';fs.copyFileSync(base+file,dest+file)
 }
}
if(summary.infoMin<466||summary.infoMin375<480||summary.maxMatRatio>1.5||summary.targetMin<260||summary.aiTurns!==52||forced.some(t=>t.errors.length||!t.changed))fail('measurements or automatic action');
const result={date:'2026-12-14',baseline:'a03f291',profile:'s24ultra-samsung · Chrome, Samsung Internet UA · DPR 3.5 · touch',notes:['R3/R4 captures use the same late saved state. Target choices reflect available map targets for each version.','Board clicks and engine previews are separate tests. Numeric inputs use defaults when available. Inspection is not a rule audit.','Large tests emulate 130% CSS text adjustment and dark color preference at 412x740. No physical phone or forced color conversion.','Initial and focused SVG label boxes, rendered HTML text, and selected piece/icon bounds are checked. This does not verify every legend or game state.'],summary,forced,games};
fs.writeFileSync(dest+'report.json',JSON.stringify(result));
fs.writeFileSync(dest+'index.html',fs.readFileSync('tools/table-r4-source/report.html','utf8').replace('/*data*/',()=>JSON.stringify({tabs,summary,items:Object.fromEntries(Object.entries(games).map(([id,g])=>[id,[g.title,g.before.personal.height,g.samples['412x740late'].personal.body,g.samples['412x740late'].board.board]]))})));
console.log(JSON.stringify(summary).slice(0,1500));if(summary.failed.length)process.exitCode=1;
