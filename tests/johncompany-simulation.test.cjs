const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const repo=path.resolve(__dirname,'..'),box={window:{SOLO_GAMES:{}}};
const file=fs.readFileSync(path.join(repo,'index.html'),'utf8').match(/src="([^"?]*\/johncompany\.js)/)[1];
vm.runInNewContext(fs.readFileSync(path.join(repo,file),'utf8'),box);
const scripts=[...box.window.SOLO_GAMES.johncompany.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const g={};g.window=g;
for(const c of scripts.slice(0,3))vm.runInNewContext(c,g);
const E=g.JohnCompany,D=E.D,AI=g.JohnCompanyAI;

// Replay the shipped script, with deterministic random choices independent of the dice.
const count=Number(process.env.JC_TESTS||20), phases={}, ops={};
let games=0,steps=0,failures=0;
assert(Number.isInteger(count)&&count>0);
for(const mode of ['ai','random'])for(const scenario of Object.keys(D.scenarios)){
 for(let players=3;players<=6;players++)for(let k=0;k<count;k++){
   const seed=[mode,scenario,players,k].join('-');
   let s=E.newGame({players,humans:0,scenario,seed}),r=k+117;
   try{
     for(let i=0;!s.result;i++){
       assert(i<3200,'turn limit');
       const op=s.prompt.op;
       ops[op]=(ops[op]||0)+1;phases[s.phase]=(phases[s.phase]||0)+1;
       r=(Math.imul(1664525,r)+1013904223)>>>0;
       const actions=mode==='ai'?null:E.legalActions(s);
       const a=actions?actions[Math.floor(r/4294967296*actions.length)]:AI.choose(s)?.action;
       assert(a,'empty actions');
       s=E.act(s,a);steps++;
       assert(E.validate(s).ok);
       assert(s.firms.every(f=>f.india>=0&&f.london>=0&&s.members.filter(m=>m.loc==='firm'&&m.firm===f.id).length<=10));
       assert(s.exchange.every((id,i)=>!id||E.member(s,id).loc==='exchange'&&E.member(s,id).slot===i));
       if(i%50===0)s=JSON.parse(JSON.stringify(s));
     }
     assert.equal(s.result.rows.length,players);
     for(const x of s.result.rows)assert.equal(x.score,x.base+x.powerAward+x.companyShares+x.workshops+x.firms+x.penalty);
     games++;
   }catch(err){
     failures++;
     console.error(seed,s.step,s.prompt?.op,err.message);
     if(process.env.JO_OUT&&failures<=3)fs.writeFileSync(path.join(process.env.JO_OUT,seed+'.json'),JSON.stringify(s));
     if(failures>5)throw err;
   }
 }
 console.log(mode,scenario,games,steps,failures);
}
const result={games,steps,failures,phases,ops};console.log(JSON.stringify(result));
if(process.env.JO_OUT)fs.writeFileSync(path.join(process.env.JO_OUT,'simulation.json'),JSON.stringify(result,null,2));
assert.equal(failures,0);
