(function(root){
'use strict';
const G=root.MarcoPolo2,D=root.MP2Data;
function recommend(s,list=G.legal(s)){
 const p=s.players[s.current],goal=D.goals[p.goal],g=p.goods;
 const shields=new Set(p.posts.map(c=>D.cities[c].shield));
 const need={};for(const i of p.active)for(const [k,n] of Object.entries(D.contracts[i].cost))need[k]=Math.max(need[k]||0,n);
 function value(o={},spend=false){
   if(typeof o==='string')return ({move1:3,'move1-2':4,good1:2,good2diff:4,blackdie:4,contract:2,'shield+1':4,copy:4})[o]||0;
   let v=o.points||0;
   for(const k of D.resources){
     const n=o[k]||0;
     let weight=({gold:1.4,silk:1.2,pepper:1,coins:.45,camel:.85,jade:1.6})[k];
     if(k==='jade'&&p.character===1&&!spend)weight++;
     if(!spend&&g[k]>=({coins:10,camel:6,jade:4}[k]||4))weight*=.42;
     v+=n*weight+Math.min(n,Math.max(0,(need[k]||0)-g[k]+(spend?n:0)))*1.4;
   }
   return v+(o.extra||[]).reduce((t,x)=>t+value(x),0);
 }
 function contract(i){
   const c=D.contracts[i];
   return value(c.reward)-Object.entries(c.cost).reduce((t,[k,n])=>t+Math.max(0,n-(k==='anyGood'?D.goods.reduce((r,x)=>r+g[x],0):g[k])),0)*1.6;
 }
 function city(c){
   const h=D.cities[c].shield;
   if(!h||p.posts.includes(c))return 0;
   return 3+(!shields.has(h)?3+(goal?.shields.includes(h)?4:0):0)+(G.marker(s,c)?value(G.marker(s,c))*(1.6-.13*s.round):0)
     +(G.postBonus(s,c)?value(G.postBonus(s,c)):0)+(s.market[c]&&p.active.length<2?3:0)+(p.posts.length>=8?5:0);
 }
 function rate(a){
   if(a.skip)return 0;
   if(a.kind==='pay')return -value(a.payment,true);
   if(a.kind==='goal'){
     const o=D.goals[a.v];return o.shields.length+o.pts.reduce((t,n)=>t+n,0)*.18+
       o.shields.filter(x=>['해','대나무','수탉'].includes(x)).length*1.5;
   }
   if(a.kind==='character')return [6,7,5,4,6,8,5][a.v]+(a.v+s.seed%7)%7;
   if(a.kind==='black')return a.v;
   if(a.kind==='freeContract')return p.active.length<2?10+contract(a.v):contract(a.v)-Math.min(...p.active.map(contract));
   if(a.kind==='take')return -contract(a.v);
   if(a.kind==='post')return -Number(goal.shields.includes(D.cities[a.v].shield))*5-Number(!!G.marker(s,a.v))*3;
   if(a.kind==='extraPost')return city(a.v);
   if(a.kind==='end')return 0;
   if(a.slot==='complete')return 40+value(a.gift);
   if(a.slot==='improve')return 8+(goal.pts[a.seal]||0);
   if(a.slot==='tile')return 10;
   if(a.slot==='buy')return g.camel>=4||s.round===5&&g.camel>=3?7:-2;
   if(a.slot==='change'||a.slot==='reroll')return -5;
   if(a.slot==='bag')return s.used?-1:.25+value(a.gift)*.12;
   let v=value(a.gift)+(a.gifts||[]).reduce((t,x)=>t+value(x),0)-value(a.cost,true)*.7;
   if(a.seal!=null)v+=3+(goal?.pts[a.seal]||0)*.5+(a.seal===0?2:0);
   if(a.paths){
     v+=G.destinations(a.paths).reduce((t,c)=>t+city(c),0);
     if(a.level===3)v+=Math.max(0,...a.paths.flatMap(r=>r.slice(1,-1)).map(city));
     if(p.character===0)v+=new Set(a.paths.flatMap(r=>r.slice(1)).filter(i=>i>=16)).size*4;
   }
   if(a.move)v+=a.move*2;
   if(a.take)v+=a.take.reduce((t,id)=>t+contract(id)*.35,0)+(p.active.length===0?6:p.active.length===1?2:-4)-Math.max(0,p.active.length+a.take.length-2)*4;
   if(a.dice)v-=(a.dice.length-1)*2+a.dice.reduce((t,d)=>t+Math.abs(d)*.09,0);
   return v;
 }
 let best=-Infinity,index=-1;
 list.forEach((a,i)=>{const v=rate(a);if(v>best){best=v;index=i}});
 return index;
}
root.MarcoPolo2AI={recommend};
})(globalThis);
