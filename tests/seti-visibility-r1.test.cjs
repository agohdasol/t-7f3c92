const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const ctx=vm.createContext({console}),box={window:{}};vm.runInNewContext(fs.readFileSync(require('node:path').resolve(__dirname,'../assets/2026-12-10-seti-visibility-r1/seti.js'),'utf8'),box);for(const m of box.window.SOLO_GAMES.seti.matchAll(/<script>([\s\S]*?)<\/script>/g))if(/root\.SetiOrganizationText=|root\.SetiAliens=|root\.SetiSpecial=|root\.SetiData=D|root\.SetiEngine=api|root\.SetiAI=/.test(m[1]))vm.runInContext(m[1],ctx);
const {SetiData:D,SetiEngine:E,SetiAI:AI}=ctx;
for(const c of [...D.cards,...D.organizations]){assert.equal(D.displayText(c.name),c.name,c.id);assert.equal(D.displayText(D.displayText('선택 · '+c.name)),D.displayText('선택 · '+c.name),c.id);}
assert.equal(D.displayText('ATLASX'),'ATLASX');assert.equal(D.displayText('ATLAS'),D.cards.find(c=>c.nameEn==='ATLAS').name);
let decisions=0,games=0;const configs=[];
for(const players of [2,3,4])for(const organizations of [false,true])for(const mode of ['AI','random']){
 const count=Number(process.env.SETI_GAMES_PER_CONFIG||20);let min=Infinity,max=0;
 for(let seed=0;seed<count;seed++){
  let s=E.newGame({players,humans:1,organizations,expansion:true,promos:true,seed:'visibility-'+players+'-'+organizations+'-'+mode+'-'+seed,start:seed%players}),step=0,rng=seed+99;
  while(!s.result&&step++<5000){const actions=E.actions(s);assert(actions.length,'no legal action');for(const a of actions){assert(!a.label.includes('undefined')&&!a.detail.includes('undefined'),a.id);assert(!/\([^)]*\(/.test(D.displayText(a.label)+' '+D.displayText(a.detail)),a.id+' nested parentheses');if(a.type==='exchange')assert.notEqual(a.args.from,a.args.to);}
   rng=(Math.imul(rng,1664525)+1013904223)>>>0;const a=mode==='AI'?AI.choose(s,{difficulty:'hard'}):actions[rng%actions.length],passed=a.type==='pass'?s.current:null;s=E.apply(s,a);
   for(const p of s.players){for(const k of ['credit','energy','publicity','data','score','signalToken'])assert(Number.isFinite(p[k])&&p[k]>=0,k+' negative');assert(p.publicity<=10);assert(p.data<=6);}
   // Discard-down is a mandatory continuation of pass; assert after it resolves.
   if(passed!==null&&!s.queue.some(q=>q.owner===passed&&q.op==='DISCARD_DOWN'))assert(s.players[passed].hand.length<=4,'pass hand cap');
   if(a.type==='organization'){assert(s.log.at(-1).detail==='');assert(s.log.at(-1).action.startsWith('기관 선택 · '));}
   decisions++;
  }
  assert(s.result,'game stalled '+JSON.stringify({players,organizations,mode,seed,step}));games++;min=Math.min(min,step);max=Math.max(max,step);
 }
 configs.push({players,organizations,mode,games:count,minDecisions:min,maxDecisions:max});console.log('PASS',players,organizations,mode,count);
}
const report={games,decisions,violations:0,nameChecks:D.cards.length+D.organizations.length,configs};fs.writeFileSync(__dirname+'/seti-visibility-results.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
