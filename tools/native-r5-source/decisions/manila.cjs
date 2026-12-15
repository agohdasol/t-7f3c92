module.exports=function(info,replace){
  replace("<div class=\"market-good\">${good(c)} <strong>${G.MARKET[state.market[c]]}</strong>",
    "<div class=\"market-good\">${good(c)} <strong>주가${G.MARKET[state.market[c]]}</strong>\n      ${marketDistance(state,c)}");
  replace("13을 넘으면 입항 · 항해 ${s.voyage}",
    "남은 굴림 ${rollsLeft(s)}회 · 13 초과 시 입항");
  const at="function FEEStext(i){";
  replace(at,rollsLeft.toString()+'\n'+marketDistance.toString()+'\n'+at);
};
function rollsLeft(s){
  if(s.result||['settlement','end','plunder','wreck'].includes(s.phase))return 0;
  if(!s.round)return 3;
  return 3-s.round+(['place','pilot','roll'].includes(s.phase)?1:0);
}
function marketDistance(s,c){
  const i=s.boats.findIndex(b=>b.cargo===c),b=s.boats[i];
  const pos=s.phase==='start'?startPositions[i]:b?.pos;
  const label=!b?'미선적':b.status==='sea'?'13까지 '+Math.max(0,13-pos)+'칸':b.status==='port'?'입항':'조선소';
  return `<span class="distance">${label}</span>`;
}
