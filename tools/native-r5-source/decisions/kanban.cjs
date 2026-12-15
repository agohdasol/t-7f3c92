module.exports=function(info,replace){
  const clock="'주간 '+state.week+'/3 · 생산주기 '+state.cycles+'/3'";
  replace("$('production-status').textContent="+clock,"$('production-status').textContent="+clock+"+(state.meetingDue?' · 회의 예정':' · 회의까지 '+(E.trackInterval(state)-state.pace%E.trackInterval(state))+'칸')");
  replace("+'대 · 회의까지 '+(E.trackInterval(state)-state.pace%E.trackInterval(state))+'칸';",
    "+'대 · 개량 '+state.upgrades.flat().length+'개';");
  replace("'+(slot+(d===4?1:2))+'시프트 '+(owner>=0?pawn(owner):sandra?pawn(-1):'빈칸')+",
    "'+(slot+(d===4?1:2))+'시프트 '+(owner>=0?'<b class=\"worker\" style=\"--person:'+state.players[owner].color+'\">'+(owner+1)+'</b>':sandra?'<b class=\"manager\">산드라</b>':'<b aria-label=\"빈칸\">○</b>')+");
  replace("'+def.icon+' '+def.name+'</strong><span class=\"overview-summary\">","'+def.icon+' '+def.name+(d===1?' · '+Object.values(state.assemblyCars).filter(v=>v!=null).length+'대':'')+'</strong><span class=\"overview-summary\">");
};
