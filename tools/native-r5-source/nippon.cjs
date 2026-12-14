// Serialize only UI helpers in the existing game closure. Keep the detailed market targets.
module.exports=function nipponBoard(info,replace){
 info.sharedFrom=info.replace?.length||0;
 info.key='시장 1·2의 숫자는 칸별 영향력입니다. 색이 있는 숫자는 해당 플레이어, 회색 숫자는 외국 기업입니다. 지역을 누르면 상품명과 시장 칸을 확인할 수 있습니다.|이와쿠라 사절단의 무역선 색과 번호는 플레이어를 나타냅니다. 고용 대기열의 강조된 줄이 다음 보충 순서입니다.';
 replace('<span>${d.name}</span><button data-region-panel="${r}" aria-label="${d.name} 시장 확대">${zoom?\'시장\':\'확대\'}</button>',
   '${d.name}${zoom?\'\':`<button data-region-panel="${r}" aria-label="${d.name} 시장 정보"></button>`}');
 replace('<div class="train-row">▱ ${z.trains.map','<div class="train-row">${z.trains.map');
 replace('${escape(state.players[x.id].name)} ${x.value}${zoom?', '${zoom?escape(state.players[x.id].name):`<b title="${escape(state.players[x.id].name)}">P${x.id+1}</b>`} ${x.value}${zoom?');
 replace(' function mapHTML()', ' '+missionBoard.toString()+'\n function mapHTML()');
 replace("${market?`<div class=\"goods-tray\"", "${missionBoard()}${market?`<div class=\"goods-tray\"");
 replace(' function hiringHTML(){return', ' function hiringHTML(){const nextRow=state.queue.findIndex(q=>q.workers.length);return');
 replace('class="queue"><b>노동자 대기열</b>${state.queue.map(row=>`<span>',
   'class="queue"><b>노동자 대기열</b>${state.queue.map((row,i)=>`<span class="${i===nextRow?\'next-row\':\'\'}"><b>${i+1}</b>');
};

function missionBoard(){
 const boat='<svg viewBox="0 0 16 16" aria-hidden="true" fill="currentColor"><path d="M7 1v9H1zM9 3l5 7H9zM0 11h16l-3 4H3z"/></svg>';
 const owners=state.players.map(p=>`<span style="color:${seats[p.id]}">P${p.id+1} ${escape(p.name.replace(/^플레이어 \d+$/,''))}</span>`).join('');
 const destinations=state.destinations.map((dest,i)=>{
   const dept=D.departmentByColor[dest.color].nameKo;
   const ships=dest.ships.map(id=>`<span class="mission-ship" style="color:${seats[id]}" title="${escape(state.players[id].name)}">${boat}${id+1}</span>`).join('');
   const names=dest.ships.map(id=>state.players[id].name).join(', ')||'없음';
   return `<button class="mission-stop" data-destination="${i}" style="--dept:${workerColors[dest.color][0]}" aria-label="${escape(dept+' · 무역선 '+names)}" ${legal.some(a=>a.type==='ship'&&a.destination===i)&&canPlay()?'':'disabled'}><strong>${escape(dept.replace(/ 부서$/,''))}</strong><span class="mission-fleet">${ships||'—'}</span></button>`;
 }).join('');
 return `<section class="mission-board"><header><b>이와쿠라 사절단</b><span>${owners}</span></header><div class="mission-stops">${destinations}</div></section>`;
}
