const assert=require('assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.resolve(process.env.AUDIT_ROOT||(fs.existsSync('publish/index.html')?'publish':'.'));
const patchFile='assets/2026-12-13-map-orientation-r2/map-orientation.js';
const P=require(path.join(root,patchFile));
const sandbox={window:{SOLO_GAMES:{}}};vm.createContext(sandbox);
const index=fs.readFileSync(path.join(root,'index.html'),'utf8');
for(const [,src]of index.matchAll(/<script[^>]+src="([^"]+)"/g)){
  const file=path.join(root,src);if(!fs.existsSync(file))continue;
  try{vm.runInContext(fs.readFileSync(file,'utf8'),sandbox,{timeout:10000});}catch{}
}
const games=sandbox.window.SOLO_GAMES;
assert(Object.keys(games).length>=36);
for(const [id,html]of Object.entries(games)){
  const fixed=P.patch(id,html);
  if(!['hellas','container','manila','seti','deckers','undaunted','johncompany'].includes(id))assert(fixed===html,id+' untouched');
  else{
    assert(fixed!==html,id+' patched');assert.equal(P.patch(id,fixed),fixed,'idempotent');
    const scripts=s=>[...s.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(x=>x[1]);
    const before=scripts(html),after=scripts(fixed).slice(1);
    assert.equal(before.length,after.length);
    // The first scripts own the engine/AI; the only native edit is in the renderer.
    for(let i=0;i<before.length;i++)if(before[i]!==after[i])assert(/document/.test(before[i]),id+' renderer only');
  }
}
assert.deepEqual(P.diagnostics,[],'all current renderers match');
for(const [width,height]of [[375,812],[390,844],[768,1024],[812,375],[1440,900]]){
  const win={innerWidth:width,innerHeight:height},ctx={window:win};vm.createContext(ctx);vm.runInContext('('+P.installLayout.toString()+')()',ctx);
  const expected=win.TableMapLayout.portrait(),landscape=win.TableMapLayout.compactLandscape();
  for(const h of [height,300,900,350,812,height]){win.innerHeight=h;assert.equal(win.TableMapLayout.portrait(),expected);assert.equal(win.TableMapLayout.compactLandscape(),landscape);}
  win.innerWidth=expected?900:375;win.innerHeight=expected?375:812;
  assert.equal(win.TableMapLayout.portrait(),!expected,'actual width change updates orientation');
}
assert(!/<script src="assets\/2026-12-13-table-ui-r\d+\/table-ui.js"/.test(index),'forced common layout disabled');
assert(index.includes('2026-12-13-information-choices-r2/choice-overview.js'),'full choice overview retained');
console.log(JSON.stringify({bundles:Object.keys(games).length,patched:['hellas','container','manila','seti','deckers','undaunted','johncompany'],otherBundlesUnchanged:true,engineScriptsUnchanged:true,heightOnlyStable:true,widthChangeResponsive:true,nativeLayoutsRestored:true}));
