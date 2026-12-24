// Refresh the embedded modules in the stand-alone game, then only its native revision.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
process.chdir(path.resolve(__dirname,'..'));
const source = require('./native-r5-source/games.json').johncompany.source;
const read = f => fs.readFileSync(f,'utf8');
const folder = 'assets/2026-12-16-johncompany-tutorial-r1/';
const ctx = {window:{SOLO_GAMES:{}}}, base=read(source);
vm.runInNewContext(base,ctx);
const doc = ctx.window.SOLO_GAMES.johncompany;
let next=doc.replace(/<style id="jc-board">[\s\S]*?<\/style>/,()=>'<style id="jc-board">'+read(folder+'board.css')+'</style>');
for(const name of ['names','recap','information','board','tutorial','coach']){
  const open='/* '+name+' start */',close='/* '+name+' end */';
  const a=next.indexOf(open),b=next.indexOf(close);
  if(a<0||b<a)throw Error(name);
  next=next.slice(0,a)+open+'\n'+read(folder+name+'.js').trim()+'\n'+next.slice(b);
}
for(const [,s] of next.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(s);
if(!base.includes(JSON.stringify(doc)))throw Error('game format');
fs.writeFileSync(source,base.replace(JSON.stringify(doc),()=>JSON.stringify(next)));
process.argv.push('--only=johncompany');
require('./native-r5-source/compile.cjs');
