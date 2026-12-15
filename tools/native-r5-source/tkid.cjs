// Use the same public information in the desktop table and phone shell.
module.exports=function tkid(info,replace){
  info.sharedFrom=info.replace?.length||0;
  const top='<section class="tk-overview" aria-label="판정 순서와 직전 행동"></section>';
  const bottom='<section class="tk-courts" aria-label="플레이어별 궁정 추종자"></section>';
  const map='<div id="mobile-board" class="mobile-board"></div>';
  replace(map,top+map+bottom);
  replace('<div id="order" class="order-track">',top+'<div id="order" class="order-track">');
  replace('<div class="board-bottom">',bottom+'<div class="board-bottom">');
  replace('const boardState = () => {',turnSummary.toString()+'\n  const boardState = () => {');
  const draw='const s=boardState(),ui=interaction();';
  replace(draw,draw+'\n    turnSummary(s);');
  replace('<div class="court-last">${p.lastAction?\'마지막 행동 · \'+esc(G.CARDS[p.lastAction]?.name||p.lastAction):\'아직 사용한 카드가 없습니다\'}</div>','');
  replace('<span class="tiny">다음 권력 투쟁</span>','<span class="tiny">현재 판정 예상</span>');
  // Paint changes above all land polygons (Moray borders Strathclyde).
  // The signed value is part of its symbol, never a removable map label.
  replace('${mapChangeHTML(r)}</g>','</g>');
  replace('>La France</text></svg>','>La France</text>${s.regions.map(mapChangeHTML).join("")}</svg>');
  replace('devon:{x:307,y:453,','devon:{x:307,y:442,');
  replace('width=entries.length*29','width=entries.length*32');
  replace('aria-label="이번 AI 행동 변화" transform="translate(${sh.x-width/2},${sh.y+42})"',
    'data-delta-region="${r.id}" aria-label="${names[r.id]} · 이번 AI 행동 변화" transform="translate(${sh.x-width/2},${sh.y+44})"');
  replace('<g transform="translate(${i*29},0)" data-ai-delta="${n}"><rect x="-2" y="-10" width="27" height="16" rx="4" fill="#fff9e9" stroke="${colors[f]}"/><text x="11" y="2" text-anchor="middle" fill="${colors[f]}">',
    '<g transform="translate(${i*32+16},0)" data-r51-symbol="" data-ai-delta="${n}" aria-label="${G.FACTIONS[f].name} ${aiDelta(n)}"><rect x="-15" y="-11" width="30" height="22" rx="5" stroke="${colors[f]}"/><text x="0" y="5.5" text-anchor="middle">');
  replace('y="17" text-anchor="middle" class="ai-resolution-label"','y="${r.id===\'devon\'?-70:24}" text-anchor="middle" class="ai-resolution-label"');
};

function turnSummary(board){
  // lastAction only remembers cards. The pass counter also resets on a ruling.
  function previous(p){
    for(let i=state.log.length-1;i>=0;i--){
      const entry=state.log[i];
      if((entry.kind==='action'||entry.kind==='pass')&&entry.text.startsWith(p.name+' · ')){
        if(entry.kind==='pass')return '패스';
        break;
      }
    }
    return G.CARDS[p.lastAction]?.name||'행동 전';
  }

  function players(label,content){
    const items=state.players.map((p,i)=>`<div class="tk-player"${!state.result&&i===state.current?' aria-current="true"':''}><span class="tk-name">${esc(p.name)}</span>${content(p)}</div>`);
    return `<div class="tk-players"><strong>${label}</strong>${items.join('')}</div>`;
  }

  const pos=state.struggle;
  const ruling=i=>board.order[i]?`<b>${i+1}번째 ${esc(names[board.order[i]])}</b>`:'없음';
  const order=state.result?'판정 종료':`<span>현재 판정 ${ruling(pos)}</span><span aria-hidden="true">→</span><span>다음 ${ruling(pos+1)}</span>`;
  const actions=players('직전 행동',p=>`<b>${esc(previous(p))}</b>`);
  const courts=players('궁정',p=>`<span class="tk-counts">${p.court.map((n,f)=>cube(f,n)).join('')}</span>`);
  for(const el of document.querySelectorAll('.tk-overview'))el.innerHTML=`<div class="tk-order">${order}</div>${actions}`;
  for(const el of document.querySelectorAll('.tk-courts'))el.innerHTML=courts;
}
