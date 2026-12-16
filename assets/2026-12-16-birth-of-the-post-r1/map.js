(function(root){
'use strict';
const E=root.BirthOfThePost;
// Hand-set label anchors for narrow screens, preserving the supplied road graph.
const compact=[[207,311],[90,311],[36,268],[59,211],[56,157],[49,104],[62,38],[151,26],[137,87],[129,175],[194,221],[123,263],[255,261],[345,311],[366,224],[351,87],[289,30],[365,26],[298,140],[228,74],[202,158],[303,199]];
const desktop=E.D.cities.map(({x,y})=>[28+x*3.44,24+y*2.88]);
const colors={Baden:'#b7435e',Württemberg:'#638123',Hohenzollern:'#307257',Baiern:'#3264a4',Böhmen:'#b26111',Polen:'#885a90',Salzburg:'#b5462d',Tyrol:'#524baa',Schweiz:'#007984'};
const player=['#a83520','#126091','#87468d','#46751f'];
const pin=i=>'<i class="pin" style="--player:'+player[i]+'"></i>';
const land=`<defs>
 <pattern id="grid" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M25 0H0V25" fill="none" stroke="#9b8347" stroke-width=".55" opacity=".27"/></pattern>
 <pattern id="grove" width="10" height="10" patternUnits="userSpaceOnUse"><path fill="#4b735b" d="M1 6l2-5 2 5H3.5v1h-1V6zM6 10l2-5 2 5z"/></pattern>
 <g id="peak"><path d="M0 14L10 0 20 14 10 7Z" fill="#8a734e"/><path d="M10 7L20 14H5Z" fill="#ad9061"/><path d="M6 6L10 0 14 6 10 4Z" fill="#fffbed"/></g>
 <g id="line"><path d="M-13 0H13M0-13V13" stroke="#88612c" stroke-width=".6"/><path d="M0-13L3 0 0 13-3 0Z" fill="#885e37"/><path d="M0-13V13L-3 0Z" fill="#fff6cf"/></g>
 </defs>
 <rect width="400" height="350" fill="url(#grid)"/>
 <g opacity=".18" fill="url(#grove)">
 <path d="M0 51Q33 63 40 96T12 165Q33 187 0 199ZM243 0Q224 29 248 43T272 19L305 0ZM400 111Q384 98 348 138T400 197ZM131 108Q183 110 178 141L125 153Z"/>
 </g>
 <g fill="none" stroke="#579ca3" opacity=".28" stroke-linecap="round">
 <path d="M12 -4C0 70 44 110 22 143S29 230 17 262Q12 299 56 294T105 301" stroke-width="3"/>
 <path d="M112 202Q135 170 160 186T237 146Q269 109 300 160T338 201T406 240" stroke-width="2.5"/>
 <path d="M200 350Q241 298 238 284T255 215Q260 207 276 151" stroke-width="1.7"/>
 </g>
 <g opacity=".34"><use href="#peak" x="263" y="305"/><use href="#peak" x="286" y="314"/><use href="#peak" x="271" y="316"/><use href="#peak" x="254" y="319"/><use href="#peak" x="149" y="318"/><use href="#peak" x="137" y="324"/><use href="#peak" x="219" y="26"/></g>
 <g transform="translate(22 20)" opacity=".68"><circle r="9" fill="none" stroke="#926940" stroke-width=".7"/><use href="#line"/><use href="#line" transform="rotate(90)scale(.73)"/></g>`;
function map(s,wide){
  // Chromium rounds CSS borders to integer pixels. SVG keeps the mobile region stroke fractional.
  const rim=wide?'':'<svg class="town-rim" aria-hidden="true"><rect width="100%" height="100%" rx="3.8" stroke-width="2.55"/></svg>';
  const p=s.players[0],xy=wide&&innerWidth>=1190?desktop:compact;
  const active=new Set(p.route.flatMap((v,i)=>i?[key(v,p.route[i-1])]:[]));
  function key(a,b){return Math.min(a,b)*100+Math.max(a,b)}
  const connections=new Set(p.route.length?p.hand.filter(i=>E.sides(p.route,i).length):[]);
  const lines=E.edges.map(([a,b])=>{
    const [x,y]=xy[a],[u,v]=xy[b];
    const on=active.has(key(a,b));
    const near=(p.route[0]===a||p.route.at(-1)===a)&&connections.has(b)||(p.route[0]===b||p.route.at(-1)===b)&&connections.has(a);
    return {weight:on?2:near?1:0,path:'M'+x+' '+y+'L'+u+' '+v}
  });
  const paths=['road','possible','built'].map((k,i)=>{
    const d=lines.filter(l=>l.weight===i).map(l=>l.path).join('');
    return d?'<path class="under '+k+'" d="'+d+'"/><path class="'+k+'" d="'+d+'"/>':''
  }).join('');
  function trace(seq,cl,attrs=''){
    return '<path class="'+cl+'" d="M'+seq.map(i=>xy[i].join(' ')).join('L')+'" '+attrs+'/>'
  }
  const opponents=s.players.slice(1).filter(q=>q.route.length).map(q=>trace(q.route,'opp-route','data-route-owner="'+q.id+'" stroke="'+player[q.id]+'"')).join('');
  return '<svg class="chart" viewBox="0 0 400 350" preserveAspectRatio="none" aria-hidden="true">'+land+paths+opponents+'</svg>'+
    xy.map(([x,y],id)=>{
      const office=s.players.filter(t=>t.offices.includes(id)),idx=p.route.indexOf(id);
      const cl=idx!==-1?' routed':connections.has(id)?' linked':'';
      const desc=E.cityNames[id]+' · '+E.regionName(id)+(office.length?' · 우체국 '+office.map(E.playerName).join(', '):'')+(idx!==-1?' · 경로 '+(idx+1):'');
      return '<button class="town'+cl+'" data-do="city:'+id+'" aria-label="'+desc+'" style="left:'+x/4+'%;top:'+y/3.5+'%;--reg:'+colors[E.region(id)]+'">'+
        (s.players.slice(1).filter(t=>t.route.includes(id)).map(t=>'<i class="route-dot" data-owner="'+t.id+'" style="--color:'+player[t.id]+';--slot:'+t.id+'"></i>').join(''))+'<span>'+rim+E.cityNames[id]+'</span>'+(office.length?'<b>'+office.map(t=>pin(t.id)).join('')+'</b>':'')+'</button>'
    }).join('')
}
function inspect(el,id){
 const xy=innerWidth>=1190?desktop:compact;
 const d=E.roads[id].map(i=>'M'+xy[id].join(' ')+'L'+xy[i].join(' ')).join('');
 el.querySelector('.chart').insertAdjacentHTML('beforeend','<path class="inspect-road" d="'+d+'"/>');
 el.querySelectorAll('.town').forEach((b,i)=>b.classList.add(id===i||E.roads[id].includes(i)?'neighbor':'faded'))
}
root.PostMap={map,colors,pin,player,inspect}
})(globalThis);
