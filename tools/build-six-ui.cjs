const fs=require('fs'),path=require('path'),vm=require('vm');
const root=fs.existsSync('publish/index.html')?'publish':'.',src=path.join(__dirname,'six-ui-source'),revision='2026-12-13-six-table-r2';
const profiles=JSON.parse(fs.readFileSync(path.join(src,'profiles.json'))),indexPath=path.join(root,'index.html');let index=fs.readFileSync(indexPath,'utf8');
fs.mkdirSync('work/six-games-ui',{recursive:true});if(!fs.existsSync('work/six-games-ui/base-index.html'))fs.writeFileSync('work/six-games-ui/base-index.html',index);
const initial=fs.readFileSync('work/six-games-ui/base-index.html','utf8'),sandbox={window:{SOLO_GAMES:{}}};vm.createContext(sandbox);
const sources={};for(const [,p]of initial.matchAll(/<script[^>]+src="([^"]+)"/g)){const f=path.join(root,p);if(!fs.existsSync(f))continue;const before=new Set(Object.keys(sandbox.window.SOLO_GAMES));try{vm.runInContext(fs.readFileSync(f,'utf8'),sandbox);}catch{}for(const id of Object.keys(sandbox.window.SOLO_GAMES))if(!before.has(id))sources[id]=p;}
for(const [id,p]of Object.entries(profiles)){vm.runInContext(fs.readFileSync(path.join(root,p.nativeSource),'utf8'),sandbox);sources[id]=p.nativeSource;}
let bridge=fs.readFileSync(path.join(src,'bridge.js'),'utf8');const stats=[];
for(const [id,config]of Object.entries(profiles)){
 config.id=id;config.revision='2026-12-13-'+id+'-table-r1';let html=sandbox.window.SOLO_GAMES[id],injected=0;
 if(!html)throw Error('Missing game '+id);
 const originalScripts=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(x=>x[1]);
 html=html.replace(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g,(tag,code)=>{
  if(injected||!code.includes('LocalPlay')||!code.includes('document')||!code.includes('let state'))return tag;
  const pattern=/function\s+render\([^)]*\)\s*\{/;if(!pattern.test(code))return tag;
  injected++;return'<script>'+code.replace(pattern,m=>m+'('+bridge.trim().replace(/^function installTableBridge/,'function')+')('+JSON.stringify(config)+');if(window.SixTableShell?.mounted)return;')+'</script>';
 });
 if(injected!==1)throw Error('Native UI bridge not found '+id);
 const out=path.join(root,'assets',config.revision);fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,id+'.js'),'window.SOLO_GAMES=window.SOLO_GAMES||{};window.SOLO_GAMES['+JSON.stringify(id)+']='+JSON.stringify(html)+';\n');
 if(fs.existsSync(path.join(src,'themes',id+'.svg')))fs.copyFileSync(path.join(src,'themes',id+'.svg'),path.join(out,'theme.svg'));
 index=index.replace(sources[id],'assets/'+config.revision+'/'+id+'.js');stats.push({id,source:sources[id],revision:config.revision,scripts:originalScripts.length,injected});
}
const common=path.join(root,'assets',revision);fs.mkdirSync(common,{recursive:true});
let js='(function(root){"use strict";const tableAssetRevision='+JSON.stringify(revision)+';const profiles='+JSON.stringify(profiles)+';\n';
for(const f of ['components.js','scenes.js',...Object.keys(profiles).map(id=>'games/'+id+'.js'),'enhancements.js','app.js'])if(fs.existsSync(path.join(src,f)))js+=fs.readFileSync(path.join(src,f),'utf8')+'\n';
js+='const sixParentStyle=document.createElement("style");sixParentStyle.textContent="body.six-shell-active #table-tools-open{visibility:hidden!important}";document.head.append(sixParentStyle);root.TableShellV2={profiles,version:"'+revision+'",create:typeof createTableShell==="function"?createTableShell:null};\nconst frame=document.getElementById("game-frame");function attach(){const id=frame?.dataset.game;root.document.body.classList.toggle("six-shell-active",!!profiles[id]);if(!profiles[id])return;const w=frame.contentWindow;if(typeof createTableShell==="function")createTableShell(w,profiles[id]);}frame?.addEventListener("load",attach);\n})(window);\n';
fs.writeFileSync(path.join(common,'table-ui.js'),js);for(const f of ['table-ui.css','table-icons.svg'])if(fs.existsSync(path.join(src,f)))fs.copyFileSync(path.join(src,f),path.join(common,f));
const load='<script src="assets/'+revision+'/table-ui.js"></script>';
index=index.replace(/<script src="assets\/2026-12-13-six-table-r\d+\/table-ui.js"><\/script>/g,load);if(!index.includes(load))index=index.replace(/(<script src="assets\/2026-12-13-information-choices-r[23]\/choice-overview.js"><\/script>)/,load+'\n$1');
const choiceRevision='2026-12-13-information-choices-r3';const choiceOut=path.join(root,'assets',choiceRevision);fs.mkdirSync(choiceOut,{recursive:true});let choiceJS=fs.readFileSync(path.join(root,'assets/2026-12-13-information-choices-r2/choice-overview.js'),'utf8');choiceJS=choiceJS.replace('function decorate(game,html){','function decorate(game,html){if(root.TableShellV2?.profiles[game])return html;').replace('if(!game)return;','if(!game||root.TableShellV2?.profiles[game])return;');fs.writeFileSync(path.join(choiceOut,'choice-overview.js'),choiceJS);index=index.replace('assets/2026-12-13-information-choices-r2/choice-overview.js','assets/'+choiceRevision+'/choice-overview.js');fs.writeFileSync(indexPath,index);fs.writeFileSync('work/six-games-ui/build.json',JSON.stringify(stats,null,2));console.log(JSON.stringify(stats));
