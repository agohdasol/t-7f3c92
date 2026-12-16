(function(root){
'use strict';
const D=root.MP2Data;
const colors=['#61e4cd','#ff9779','#bfa5fa','#ffce69'];
function road(e){
 const a=D.cities[e.a],b=D.cities[e.b];
 const curve=({'2,14':'Q-16 190','15,11':'Q180 342','0,5':'Q325 67'})[e.a+','+e.b]||'L';
 return 'M'+a.x+' '+a.y+curve+' '+b.x+' '+b.y;
}
function map(s,targets=[],selected=null,paths=[]){
 const me=s.players[0],goal=D.goals[me.goal];
 const links=new Set(paths.flatMap(a=>a.slice(1).map((v,i)=>[a[i],v].sort().join('/'))));
 const ground='<defs><pattern id="sand" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M2 17l3-2 3 2m10-9 2-1 2 1" fill="none" stroke="#edce89" stroke-width=".5" opacity=".11"/></pattern>'+
 '<linearGradient id="terrain" x2=".2" y2="1"><stop stop-color="#24484a"/><stop offset="1" stop-color="#162f34"/></linearGradient>'+
 '<g id="ridge" fill="#95b3a0" opacity=".14"><path d="M-23 10-8-9-1 0 8-16 24 10 8-4 6 4-1 6-7 1Z"/></g></defs>'+
 '<rect width="400" height="330" rx="13" fill="url(#terrain)"/><path fill="#826444" opacity=".18" d="M0 0H400V38Q315 120 372 196L324 260 267 234Q140 230 175 297L0 315Z"/>'+
 '<path fill="#14333d" d="M400 127Q380 134 374 163T389 214L356 247 400 288ZM0 276 Q54 296 72 330H0Z"/>'+
 '<rect width="400" height="330" fill="url(#sand)"/>'+
 [[74,69],[88,80],[184,73],[231,66],[270,149],[248,156],[113,239],[151,228],[138,246],[162,166],[218,242],[65,225],[339,154],[316,47],[109,151],[360,62]].map(([x,y])=>'<use href="#ridge" x="'+x+'" y="'+y+'"/>').join('');
 const roads=D.roads.map(e=>{
   const active=links.has([e.a,e.b].sort().join('/'));
   return '<path d="'+road(e)+'" fill="none" stroke="'+(active?'#ffdf84':e.seal?'#78cdd7':'#cfb78b')+'" stroke-width="'+(active?4:1.7)+'" '+(e.seal&&!active?'stroke-dasharray="4 3"':'')+'/>';
 }).join('');
 const nodes=D.cities.map(c=>{
   const {id,x,y,name,shield:emblem}=c,focus=targets.includes(id),on=selected===id;
   const figures=s.players.flatMap(p=>p.pos.filter(v=>v===id).map(()=>p.id));
   const posts=s.players.filter(p=>p.posts.includes(id)),isGoal=goal?.shields.includes(emblem);
   const oasis=id>=16;
   const width=oasis?26:Math.max(emblem.length===3?64:55,name.length*14.2+9),h=oasis?25:37;
   const ink=focus?'#072e30':oasis?'#bef8ef':'#ffeaca';
   const border=on?'#fff':focus?'#fff0b4':isGoal?'#ffd16f':posts.some(p=>!p.id)?colors[0]:oasis?'#77c0bc':'#b69768';
   const mode=D.markets.includes(id)?'계약':D.special[id]?'특수':D.cardTowns.includes(id)?'카드':id===0?'출발':'수입';
   const tags=(isGoal?'<path d="M0-7 2-2 7 0 2 2 0 7-2 2-7 0-2-2Z" transform="translate('+(-width/2+2)+' -16)" fill="#ffda84" stroke="#614222"/>':'')+
    '<text y="11.5" font-size="11.6" fill="'+(focus?'#12484b':'#e3c18e')+'">'+(emblem?emblem+'·':'')+mode+'</text>';
   return '<g transform="translate('+x+' '+y+')" role="button" tabindex="0" data-city="'+id+'" aria-label="'+name+(focus?' 이동 가능':' 정보')+'">'+
     '<rect x="'+(-width/2-(oasis?9:3))+'" y="-21" width="'+(width+(oasis?18:6))+'" height="42" fill="transparent"/>'+
     '<rect x="'+(-width/2)+'" y="'+(-h/2)+'" width="'+width+'" height="'+h+'" rx="'+(oasis?11:6)+'" fill="'+(focus?'#7fefce':oasis?'#113e45':'#16292d')+'" stroke="'+border+'" stroke-width="'+(on||focus?2.5:isGoal?1.8:1)+'"/>'+
     '<text y="'+(oasis?4:-3)+'" font-weight="700" font-size="'+(oasis?13.8:14.2)+'" fill="'+ink+'">'+(oasis?id-15:name)+'</text>'+
     (oasis?'':tags)+posts.map((p,i)=>'<path d="M-4 0v-6l4-3 4 3v6z" transform="translate('+((i-(posts.length-1)/2)*10)+' 22)" fill="'+colors[p.id]+'" stroke="#10262b"/>').join('')+
     figures.map((v,i)=>'<circle cx="'+((i-(figures.length-1)/2)*10)+'" cy="'+(-h/2-3)+'" r="5.5" fill="'+colors[v]+'" stroke="#071c23" stroke-width="1.6"/>').join('')+'</g>';
 }).join('');
 return '<svg class="silk-map" viewBox="0 0 400 330" text-anchor="middle" aria-label="교역로 지도">'+ground+roads+nodes+'</svg>';
}
root.MP2Map={map,colors};
})(globalThis);
