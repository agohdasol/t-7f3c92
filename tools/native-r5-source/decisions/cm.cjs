module.exports=function(info,replace){
  const at="function paintBoard(m){";
  replace(at,empire.toString()+'\n'+at);
  replace("const board=$('mobile-board');","const board=$('mobile-board');if(api.game==='cm'){board.innerHTML=empire(m);return;}");
  info.key='가문 색 아래는 각 플레이어의 궁정 기사 수입니다. 지배자는 색 칩으로 표시합니다.|원반 숫자가 낮은 순으로 진행하고, 황제는 원반 숫자 이내로 이동합니다.';
};

function empire(m){
  const s=m.state,players=s.players,clans=CM.CLANS;
  const badge=i=>`<b class="lord lord${i}">P${i+1}</b>`;
  const cube=(n,c)=>`<span class="knight" style="--clan:${clans[c].color}" aria-label="${clans[c].name} ${n}">${n}</span>`;
  const courts=clans.map((c,j)=>`<div><strong>${cube(['빨','파','초','노','분'][j],j)} ${s.clanOwners[j]==null?'–':badge(s.clanOwners[j])}</strong><span>${players.map((p,i)=>`P${i+1} ${p.court[j]}`).join(players.length>2?' / ':' · ')}</span></div>`).join('');
  const bidding=s.phase==='bid'||s.phase==='setup-crowns';
  const order=(bidding?s.bidOrder:s.turnOrder).map(i=>`<span class="${s.current===i?'active':''}">${badge(i)} ${players[i].bid??'–'}</span>`).join(' → ');
  const moves=bidding?[]:CM.moveDestinations(s),land=s.territories;
  const rows=Math.max(4,Math.ceil((land.length-4)/2));
  const slots=[[1,2],[1,3],[1,4]];
  for(let y=2;y<=rows;y++)slots.push([y,4]);
  for(let x=3;x>=1;x--)slots.push([rows,x]);
  for(let y=rows-1;y>=1;y--)slots.push([y,1]);
  const tiles=land.map((t,i)=>{
    const [r,c]=slots[Math.floor(i*slots.length/land.length)],steps=moves.find(a=>a.territory===t.id)?.steps;
    const label=Number(t.tiles[0].slice(1))+(t.tiles.length>1?' +'+(t.tiles.length-1):'');
    return `<button class="province ${steps?'reachable':''}" style="grid-area:${r}/${c}" data-territory="${t.id}">
      <b>${label} ${s.emperor===t.id?'<span data-emperor="true">♛</span>':''}${steps?' '+steps+'칸':''}</b>
      <span class="knights">${t.cubes.map(cube).join('')}</span>
      ${t.castles?`<span class="lord lord${t.owner}">P${t.owner+1} ♜${t.castles}</span>`:''}</button>`;
  }).join('');
  const reserve=players[m.viewer??s.current].reserve;
  const placing=m.human&&s.phase==='place';
  return `<div class="empire"><div class="cm-clans" aria-label="가문별 지배자와 궁정 비교">${courts}</div>
   <div class="discs">${bidding?'원반 선택':'진행 순서'} ${order}</div>
   <div class="ring" style="grid-template-rows:repeat(${rows},minmax(50px,1fr))">${tiles}
    <div class="empire-core"><strong>♛ 황제 · 시계 방향 ↻</strong>
    <span>${bidding?'작은 원반부터 진행':moves.length?'원반 '+moves.length+' · 1~'+moves.length+'칸 이동':'원반 수만큼 이동 가능'}</span>
    <b>예비 기사</b><div class="knights">${reserve.map((n,i)=>placing&&n?`<button data-reserve-color="${i}" aria-pressed="${i===m.selectedColor}">${cube(n,i)}</button>`:cube(n,i)).join('')}</div>
    ${placing?'<button data-court>내 궁정에 배치</button>':'<span>색 칩은 지배자<br>성은 소유자와 개수</span>'}</div>
   </div></div>`;
}
