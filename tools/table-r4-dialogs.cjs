const fs=require('fs'),path=require('path'),http=require('http'),{chromium}=require(process.env.PLAYWRIGHT_MODULE||path.join(path.dirname(process.execPath),'../node_modules/playwright-core'));
const profiles=require('./table-r3-source/profiles.json'),source=fs.readFileSync('tools/table-ui-audit.js','utf8'),start=Function(source.slice(source.indexOf('async function start('),source.indexOf('async function advance('))+'return start;')(),root=path.resolve(fs.existsSync('publish/index.html')?'publish':'.'),out='work/table-ui-r4';fs.mkdirSync(out,{recursive:true});
if(process.env.BEFORE&&!fs.existsSync(out+'/base.html')){
 const base=require('child_process').execFileSync('git',['show','a03f291:index.html']);
 fs.writeFileSync(out+'/base.html',base)
}
const server=http.createServer((req,res)=>{const n=new URL(req.url,'http://local').pathname,p=n==='/before.html'?path.resolve(out+'/base.html'):root+(n==='/'?'/index.html':n);if(!path.resolve(p).startsWith(root+path.sep)&&n!=='/before.html'||!fs.existsSync(p)){res.writeHead(404);return res.end()}res.setHeader('content-type',p.endsWith('.js')?'application/javascript':p.endsWith('.css')?'text/css':p.endsWith('.svg')?'image/svg+xml':p.endsWith('.jpg')?'image/jpeg':'text/html; charset=utf-8');res.end(fs.readFileSync(p))});
const samsung={viewport:{width:412,height:740},deviceScaleFactor:3.5,isMobile:true,hasTouch:true,reducedMotion:'reduce',userAgent:'Mozilla/5.0 (Linux; Android 14; SM-S928N) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/27.0 Chrome/125.0.0.0 Mobile Safari/537.36'};
async function run(test,workers=3){
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe'}),batch=process.argv.slice(2).length?process.argv.slice(2):Object.keys(profiles),results={},failed=[];
 async function worker(){while(batch.length){
 const id=batch.shift(),c=await browser.newContext(samsung),page=await c.newPage(),r=results[id]={errors:[],nativeDialogs:[],calls:[]};
 try{
 page.setDefaultTimeout(10000);page.on('pageerror',e=>r.errors.push(e.stack));page.on('dialog',d=>{r.nativeDialogs.push(d.type());d.dismiss().catch(()=>{})});
 await page.addInitScript(()=>{window.systemCalls=[];for(const name of ['prompt','alert','confirm'])window[name]=(...args)=>{window.systemCalls.push(name);return null}});
 await page.goto(process.env.SITE||'http://127.0.0.1:'+server.address().port+(process.env.BEFORE?'/before.html':'/'));await page.evaluate(id=>SoloShelf.open(id),id);
 const f=await(await page.$('#game-frame')).contentFrame();await f.waitForFunction(()=>window.SixTableShell);await f.evaluate(()=>{SixTableShell.pauseAI(true);SixTableShell.setPreferences({autoForced:false})});
 await test({id,r,page,f,c,start});
 r.calls=await f.evaluate(()=>window.systemCalls);r.errors.push(...await f.evaluate(()=>SixTableShell.errors));
 if(r.errors.length||r.nativeDialogs.length||!process.env.BEFORE&&r.calls.length)throw Error('dialog or render');
 }catch(e){r.failure=e.stack;failed.push(id)}
 console.log(id,r.failure?.slice(0,220)||'ok',r.errors[0]?.slice?.(0,250)||'',r.calls.length);
 await c.close();
 }}
 try{await Promise.all(Array.from({length:workers},worker))}finally{await browser.close();server.close()}
 return {results,failed};
}
async function restore(f,id,state){
 const data=JSON.parse(fs.readFileSync('tools/table-r3-fixtures/'+id+'-'+state+'.json'));
 await f.evaluate(s=>{TableShellBridge.restore(s);for(const b of document.querySelectorAll('#handoff-ready,#local-ready,[data-local-ready]'))if(b.getClientRects().length)b.click();SixTableShell.open('board')},data);
 await f.waitForFunction(()=>SixTableShell.mounted);
 await f.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
}
module.exports={run,restore,samsung};
if(require.main===module)run(async({id,r,f,start})=>{
 await start(f);
 for(const state of ['first','late']){
 await restore(f,id,state);
 r[state]=await f.evaluate(async()=>{
 const U=SixTableShell,B=TableShellBridge,wait=()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())));
 for(const k of ['board','personal','market','opponents','records','board']){U.open(k);await wait()}
 const key=document.querySelector('.six-board [data-ui-target]')?.dataset.uiTarget;
 if(!key)throw Error('no target');U.target(key);await wait();
 const s=JSON.parse(JSON.stringify(B.read())),who=B.actor?.()??s.current??s.active??0;s.players[who].isAI=true;B.restore(s);
 const action=B.ai(true);if(!action)throw Error('no AI action');
 const before=JSON.stringify(B.read());B.commit(action,true);await wait();
 if(before===JSON.stringify(B.read()))throw Error('no AI progress');
 return {key,ai:true};
 });
 }
}).then(report=>{fs.writeFileSync(out+(process.env.SITE?'/dialogs-live.json':'/dialogs.json'),JSON.stringify(report,null,2));if(report.failed.length)process.exitCode=1});
