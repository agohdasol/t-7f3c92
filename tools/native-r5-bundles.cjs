const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const spec=require('./native-r5-source/games.json');
function load(path,api={}){
  const ctx={window:{SOLO_GAMES:{},location:{search:""}},URLSearchParams,...api};
  vm.runInNewContext(fs.readFileSync(path,'utf8'),ctx,{filename:path});
  return ctx.window.SOLO_GAMES;
}
for(const [id,{source}]of Object.entries(spec)){
 const original=load(source)[id],file='assets/2026-12-14-native-'+(id==='seti'?'r54':id==='shackleton'?'r53':'r52')+'/'+id+'.js';
 assert(fs.readFileSync('index.html','utf8').includes(file),id+' published path');
 const api={location:{search:'?ui=before'},URLSearchParams,matchMedia:()=>({matches:true})};
 assert.ok(original);
 assert.equal(load(file)[id]===original,true,id+' offline');
 assert.equal(load(file,api)[id]===original,true,id+' comparison');
 api.location.search='';
 const upgraded=load(file,api)[id];
 assert.ok(upgraded.length>original.length&&(['seti','shackleton'].includes(id)||upgraded.includes('native-key')),id+' mobile');
 const scripts=s=>[...s.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
 const info=structuredClone(spec[id]);
 require('./native-r5-source/review.cjs').prepare(id,info);
 let expected=original;
 for(const [a,b] of info.replace||[])expected=expected.replace(a,()=>b);
 const prev=scripts(expected),next=scripts(upgraded);
 assert.equal(next.length,prev.length+1,id+' scripts');
 assert.equal(next.filter((s,i)=>i<prev.length&&s!==prev[i]).length,0,id+' original scripts');
 new vm.Script(next.at(-1));
}
console.log(Object.keys(spec).length+' native games verified, including offline and before modes');
