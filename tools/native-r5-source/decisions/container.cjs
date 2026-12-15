module.exports=function(info,replace){
  const at="function drawContainer(m){";
  replace(at,portMarkets.toString()+'\n'+at);
  replace('board.innerHTML=drawContainer(m);','board.innerHTML=portMarkets(m);');
  replace("s.players[s.current].name+'의 차례'","'P'+(s.current+1)+' 차례'");
  replace('${s.turn}턴 · ${s.actionsLeft}행동 · ${s.players.length}인','${s.turn}턴·${s.actionsLeft}행동');
  info.key='공장·창고의 가격 옆은 화물 색과 개수입니다. 아래쪽은 선박 위치와 적재 화물입니다.|항구를 누르면 회사 상세 정보가 열립니다.';
};

function portMarkets(m){
  const s=m.state,targets=m.human&&m.draft?.type==='sail'?api.targets():[];
  const cargo=colors=>colors.length?COLORS.map((color,i)=>{
    const n=colors.filter(c=>c===i).length;
    return n?`<span class="freight" aria-label="${COLOR_NAMES[i]} ${n}"><i style="background:${color}"></i>${n}</span>`:'';
  }).join(''):'비어 있음';
  const stock=list=>list.length?[...new Set(list.map(c=>c.price))].sort((a,b)=>a-b).map(price=>
    `<span class="lot"><b>$${price}</b>${cargo(list.filter(c=>c.price===price).map(c=>c.color))}</span>`).join(''):'비어 있음';
  const dest=(loc,html)=>`<button data-mobile-destination="${loc}" class="port-slot ${targets.includes(loc)?'port-target':''} ${m.ai?.actor===loc?'port-actor':''}">${html}</button>`;
  const delivered=s.players.flatMap(p=>p.island.flatMap((n,i)=>Array(n).fill(i)));
  return `<div class="ports"><div class="water">${dest('sea','⛴ 바다')}${dest('island',`해외 섬 · ${delivered.length}개<div>${cargo(delivered)}</div>`)}${s.bank?dest('bank','해외 은행'):''}</div>
   ${s.players.map((p,i)=>{
     const loc=p.ship.location;
     const at=Number.isInteger(loc)?'P'+(loc+1)+' 항구':locationName(loc,s);
     return dest(i,`<strong style="--player:${PLAYERS[i]}">P${i+1}${m.viewer===i?' · 나':''}</strong>
       <span class="sale"><b>공장</b><span>${stock(p.factory)}</span></span>
       <span class="sale"><b>창고</b><span>${stock(p.harbor)}</span></span>
       <span class="loaded">⛴ ${at}<span>${cargo(p.ship.cargo)}</span></span>`);
   }).join('')}</div>`;
}
