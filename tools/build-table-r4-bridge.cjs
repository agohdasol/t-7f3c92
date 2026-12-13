// R3 game HTML is immutable. Replace only the two adapter bridges in new wrappers.
const fs=require('fs'),vm=require('vm'),profiles=require('./table-r3-source/profiles.json'),catalog=require('./table-r4-source/access.json');
const root=fs.existsSync('publish/index.html')?'publish':'.',assets=root+'/assets/',tag='2026-12-14-',common=tag+'table-ui-r4-safe',r3='2026-12-13-table-ui-r3';
function access(a,twenty){
 const names=xs=>xs.map(x=>x==='prompt'?'gamePhase:()=>prompt':x+':()=>'+x).join(',');
 return 'const '+(twenty?'twentyWin=window,':'')+'readFields={__proto__:null,'+names(a.get)+'},writeFields={__proto__:null,'+a.set.map(x=>x+':v=>{'+x+'=v}').join(',')+'},presenters={__proto__:null,'+names(a.native)+'};\n'+
 String.raw` const allowed=k=>typeof k==='string'&&!/^(prompt|alert|confirm|print|open|close|stop|focus|blur|find|postMessage|fetch|constructor|prototype|__proto__)$/i.test(k);
 const readLocal=(obj,k)=>{if(!allowed(k))return;try{const f=obj[k]?.();if(typeof f!=='function'||!/^function[^{]*\{\s*\[native code\]\s*\}$/.test(Function.prototype.toString.call(f)))return f}catch{}};
 function viewLocal(k,...args){const f=readLocal(presenters,k);if(typeof f==='function')return f(...args)}
 const `+(twenty?'twentyGet':'get')+'=k=>readLocal(readFields,k)??readLocal(presenters,k),'+(twenty?'twentySet':'set')+'=(k,v)=>{if(!allowed(k)||!writeFields[k])return false;writeFields[k](v);return true};';
}
function bridge(html,id){
 const twenty=profiles[id].twenty;
 const next=html.replace(/const (?:twentyWin=window,twentyGet=n| get=name|get=name)=>\{try\{return eval\([^\n]+/,()=>access(catalog[id],twenty))
 .replace(/native:\((?:name|n),\.\.\.args\)=>\{const f=(?:get\(name\)|twentyGet\(n\));return typeof f==='function'\?f\(\.\.\.args\):undefined;?\}/,'native:viewLocal');
 if(/\beval\s*\(/.test(next)||!next.includes('native:viewLocal'))throw Error(id);
 return next;
}
const indexFile=root+'/index.html';let index=fs.readFileSync(indexFile,'utf8');
for(const [id,p] of Object.entries(profiles)){
 const box={window:{}};vm.runInNewContext(fs.readFileSync(assets+p.revision+'/'+id+'.js','utf8'),box);
 const path=tag+id+'-table-r4',html=bridge(box.window.SOLO_GAMES[id],id);
 fs.mkdirSync(assets+path,{recursive:true});
 fs.writeFileSync(assets+path+'/'+id+'.js','window.SOLO_GAMES=window.SOLO_GAMES||{};window.SOLO_GAMES['+JSON.stringify(id)+']='+JSON.stringify(html)+';\n');
 index=index.replace(p.revision+'/'+id+'.js',path+'/'+id+'.js');
}
const dest=assets+common+'/';fs.mkdirSync(dest,{recursive:true});
const js=fs.readFileSync(assets+r3+'/table-ui.js','utf8').replace("['phaseText','prompt','titlePhase']","['phaseText','gamePhase','titlePhase']").replaceAll(".native('prompt')",".native('gamePhase')");
fs.writeFileSync(dest+'table-ui.js',js);
index=index.replace(r3+'/table-ui.js',common+'/table-ui.js').replace("if(b.dataset.deleteRecord&&root.confirm('이 완료 기록을 삭제할까요?')){try{H.remove(storage,b.dataset.deleteRecord);selected=null;render();}catch(e){showError(e);}}",`if(b.dataset.deleteRecord){
      const sheet=doc.createElement('dialog');
      sheet.style.cssText='margin:auto auto 0;width:min(100%,28rem);color:inherit;background:var(--panel,#152720);border:1px solid currentColor;border-radius:16px 16px 0 0';
      sheet.innerHTML='<form method="dialog"><p>이 완료 기록을 삭제할까요?</p><button value="cancel" autofocus>취소</button> <button value="delete">삭제</button></form>';
      sheet.addEventListener('close',()=>{sheet.remove();if(sheet.returnValue==='delete')try{H.remove(storage,b.dataset.deleteRecord);selected=null;render();}catch(e){showError(e);}});
      doc.body.append(sheet);sheet.showModal();
    }`);
fs.writeFileSync(indexFile,index);

