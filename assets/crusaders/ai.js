(function(root){
'use strict';
const E=typeof module!=='undefined'?require('./engine.js'):root.Crusaders;
function recommend(s,list=E.choices(s),difficulty='hard'){
 const p=E.cur(s),later=s.supply<18,hard=difficulty==='hard',noise=difficulty==='easy'?1.65:hard?.04:.52;
 let seed=(s.rng+s.turn*997+list.length*31)>>>0;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const best=f=>Math.max(-2,...f);
 const at=r=>(r.enemy?2+Number(E.strength(s,r.enemy.f)<=E.bonus(p,1)+3)*1.2+(p.enemies[r.enemy.f]?0:.35):!r.houses.length?2:r.houses.length===1&&s.exp?1.2:0)+(r.tile?2.6:0);
 function value(a){
  const r=s.board[a.id];
  switch(a.type){
   case 'order':return [4,3,1,2,2,4,3,4,2,3,3,4,4,2][a.i];
   case 'place':return r.near.length*.2+Number(r.bonus[0].includes('3'));
   case 'add':case 'giant':return [0,1,2,3,2][E.wedge(p,a.i)[0]];
   case 'remove':return E.wedge(p,a.i)[0]===0?2:0;
   case 'up':case 'flip':return (a.type==='up'?0:2)+(E.wedge(p,a.i)[0]===0?1.3:.6)+p.tokens[a.i]*.17;
   case 'pick':return best(E.plans(s,a.i).map(value));
   case 'plan':{
    const [[k,x],second]=a.parts;
    let v=best(E.targets(s,p,k,x).map(t=>t.type==='travel'?travel(x):value(t)));
    if(second){
     const [b,y]=second,u=best(E.targets(s,p,b,y).map(t=>t.type==='travel'?travel(y):value(t)));
     v+=u<0?(k===0&&y+E.bonus(p,b)>=3?.5:-1):u*.84+.18
    }
    return v
   }
   case 'move':return at(r)-(p.knights.includes(r.id)?2:0)-a.need*.03;
   case 'stop':return 8;
   case 'muster':return a.gain+(later?.1:2.15);
   case 'build':return a.gain+(a.l===3?[Math.min(...p.enemies)*4,6,p.knights.length+p.troops,4, p.troops,5,4,4][a.b]:later?.1:[1.5,1.9,1.65,2.55,2.2,2.9,2,2][a.b])-.2*a.use;
   case 'battle':return a.gain+1.45+(a.reward!==undefined?2.2:0)+(p.enemies[a.f]===0?.7:0);
   case 'influence':return a.gain+(r?(r.tile.a==='end'?p.tiles.length+2:r.tile.l===4?2:1.3):0);
   case 'removeHouse':return 2+a.l+(a.l===3&&[1,5].includes(a.b)?3:0);
   case 'sow':return a.tokens.reduce((n,t,i)=>n+Math.min(t,6)**1.5*(E.available(p,i).includes(3)?1.2:1),0)*.13;
   case 'skip':return 0;
   default:return 1
  }
 }
 function travel(x){
  const reachable=new Set(p.knights.flatMap(k=>[...E.routes(s,p,k,x+E.bonus(p,0)).keys()]));
  const current=best(p.knights.map(k=>at(s.board[k]))),goal=best([...reachable].map(n=>at(s.board[n])));
  return 1.05+goal*.46-Math.min(current,3)*.29+x*.04+(s.round%5===0?.65:0)
 }
 let idx=0,top=-Infinity;
 list.forEach((a,i)=>{const n=value(a)+rand()*noise;if(n>top){idx=i;top=n}});
 return idx
}
if(typeof module!=='undefined')module.exports=recommend;else root.CrusadersAI=recommend
})(globalThis);
