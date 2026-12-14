// In an isolated browser, let the deployed R4 code serialize the fixture, then reload from durable storage with the native UI.
const fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert/strict'),{execFileSync}=require('child_process');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||path.join(path.dirname(process.execPath),'../node_modules/playwright-core'));
const {samsung}=require('./table-r4-dialogs.cjs'),profiles=require('./native-r5-source/games.json');
const root=path.resolve(fs.existsSync('publish/index.html')?'publish':'.'),out='work/r5';fs.mkdirSync(out,{recursive:true});
const src=fs.readFileSync('tools/table-ui-audit.js','utf8'),start=Function(src.slice(src.indexOf('async function start('),src.indexOf('async function advance('))+'return start;')();
const historical=()=>execFileSync('git',['show','28aab07:index.html'],{maxBuffer:2000000});
const server=http.createServer((req,res)=>{
 const n=new URL(req.url,'http://localhost').pathname,p=path.resolve(root,'.'+(n==='/'?'/index.html':n));
 if(!p.startsWith(root+path.sep)||!fs.existsSync(p)&&n!=='/r4.html'){res.writeHead(404);return res.end()}
 res.setHeader('content-type',({'.js':'text/javascript','.css':'text/css','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.html':'text/html; charset=utf-8'})[path.extname(p)]||'application/octet-stream');
 res.end(n==='/r4.html'?historical():fs.readFileSync(p))
});
async function run(fn,workers=3){
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const site='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch({executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 const jobs=process.argv.slice(2).length?process.argv.slice(2):Object.keys(profiles),results={};
 async function worker(){while(jobs.length){const id=jobs.shift(),entry=results[id]={errors:[],dialogs:[]};
 const context=await browser.newContext(samsung),page=await context.newPage();
 try{
 page.setDefaultTimeout(7500);page.on('pageerror',e=>entry.errors.push(e.stack));page.on('dialog',d=>{entry.dialogs.push(d.type());d.dismiss()});
 await page.exposeFunction('watchNativeDialog',key=>entry.dialogs.push(key));await page.addInitScript(()=>{for(const key of ['prompt','alert','confirm'])window[key]=()=>{window.watchNativeDialog(key);return null}});
 async function open(url=''){
  await page.goto(site+url);await page.evaluate(id=>SoloShelf.open(id),id);
  const f=await(await page.$('#game-frame')).contentFrame();
  await f.waitForFunction(r4=>r4?!!window.SixTableShell:!!window.ChoiceOverviewScope,url==='r4.html');
  return f
 }
 async function save(phase){
  if(['nusfjord','deckers'].includes(id)){
   const state=JSON.parse(fs.readFileSync('tools/table-r3-fixtures/'+id+'-'+phase+'.json','utf8'));
   const raw=JSON.stringify({format:id+'-save-v1',state,undo:[],speed:'normal'});
   fs.writeFileSync(out+'/'+id+'-'+phase+'.save',raw);
   await page.goto(site);await page.evaluate(async ([id,raw])=>{const a=SoloShelf;await a.store.flush();a.storage.setItem(a.catalog[id].key,raw);await a.store.flush()},[id,raw]);
   return state;
  }
  const f=await open('r4.html');await f.evaluate(()=>{SixTableShell.pauseAI(true);SixTableShell.setPreferences({autoForced:false})});await start(f);
  const state=JSON.parse(fs.readFileSync('tools/table-r3-fixtures/'+id+'-'+phase+'.json','utf8'));
  await f.evaluate(s=>{TableShellBridge.restore(s);TableShellBridge.save()},state);
  const raw=await page.evaluate(async id=>{const a=SoloShelf;await a.store.flush();return a.storage.getItem(a.catalog[id].key)},id);
  assert(raw,'missing R4 save');fs.writeFileSync(out+'/'+id+'-'+phase+'.save',raw);return state
 }
 async function ready(f){await f.evaluate(()=>{for(const b of document.querySelectorAll('#handoff-ready,#local-ready,[data-local-ready]'))if(b.getClientRects().length)b.click()});await page.waitForTimeout(120)}
 await fn({entry,id,page,open,ready,save,site,context});
 }catch(e){entry.failure=e.stack.slice(0,550)}
 await context.close();console.log(id,entry.failure?.slice(0,130)||'ok',entry.errors[0]?.slice(0,160)||'',entry.dialogs.length)
 }}
 try{await Promise.all(Array.from({length:workers},worker))}finally{await browser.close();server.close()}
 fs.writeFileSync(out+'/'+(process.env.REPORT||'native')+'.json',JSON.stringify(results,null,2));if(Object.values(results).some(x=>x.failure||x.dialogs.length||x.errors.length))process.exitCode=1;return results
}
module.exports={run};
if(require.main===module)run(async({entry,id,save,open,ready,page})=>{
 for(const phase of ['first','late']){
  const fixture=await save(phase),f=await open();await ready(f);
  const state=await f.evaluate(()=>window.ChoiceOverviewScope.read());
  entry[phase]={different:Object.keys(fixture).filter(k=>JSON.stringify(state?.[k])!==JSON.stringify(fixture[k])),round:state?.round,players:state?.players?.length,screen:await f.evaluate(()=>document.body.innerText.trim().slice(0,95))};
  assert(state?.players?.length===fixture.players.length,'save unavailable');
  for(const key of entry[phase].different){
   // The native Andromeda loader normalizes revealed classes to the fixed S/A/B/C/D display order.
   if(id==='andromedasedge'&&key==='revealedRaiderClasses')assert.deepEqual([...state[key]].sort(),[...fixture[key]].sort());
   else assert.deepEqual(state[key],fixture[key],id+' '+phase+' '+key);
  }
  assert(!await f.evaluate(()=>!!window.TableShellBridge||!!document.querySelector('#six-table-shell')));
  await f.evaluate(()=>{const tabs=[...document.querySelectorAll('button')].filter(b=>b.getClientRects().length&&/^(?:개인판|내 판|행동판|시장|기록|지도|게임 기록|상대)$/.test(b.textContent.trim()));for(const b of tabs.slice(0,4)){b.click();for(const d of document.querySelectorAll('dialog[open]'))d.close()}});
  await page.waitForTimeout(50)
 }
})
