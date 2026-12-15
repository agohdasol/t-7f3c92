// Keep the original travel button and the existing city panel as independent targets.
module.exports=function stupormundi(info,replace){
  info.sharedFrom=info.replace?.length||0;
  replace('<div class="board-title">지중해 항로 · 시계 방향 →</div>',
          '<div class="board-title sea-title">지중해 항로<br>시계 방향 →</div>');
  replace('<button class="port ${actions.some(', '<div class="sea-stop"><button class="port ${actions.some(');
  replace('<small>판매 ${mini(m.sell)} → ◉${m.earn}</small><small>◉${m.pay} → 구입 ${mini(m.buy)}</small>',
          '<span class="port-trade"><b>판매</b><span>${mini(m.sell)}</span> → <span>◉${m.earn}</span></span>'+
          '<span class="port-trade"><b>구입</b><span>◉${m.pay}</span> → <span>${mini(m.buy)}</span></span>');
  const end='${c.cards.filter(Boolean).length}</small></button>';
  replace(end,end+'<button type="button" class="port-info" data-city-info="${i}" aria-haspopup="dialog" '+
          'aria-label="${D.board.navigation.cities[i].name} 상세 정보"><span>상세</span></button></div>');
  const content="$('panel-content').innerHTML=html;";
  replace(content,content+"$('panel').dataset.kind=kind;if(kind==='city')$('panel-content').scrollTop=0;");
};
