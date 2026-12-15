module.exports=function(info,replace){
  replace("current().name+' · '+phaseText()", "current().name+' · '+(state.phase==='draft'?'우주선 선택':phaseText())");
  replace("'우주선은 역순으로 선택'","'역순'");
  replace("state.phase==='draft'?'우주선 선택 · 역순 진행'",
    "state.phase==='draft'?'우주선 선택 · '+state.draftOrder.map(i=>'P'+(i+1)).join('→')");
  replace("esc(a.detail)+'</small>'",
    "esc(state.phase==='draft'?a.detail.replace(/공학자 /g,'공').replace(/기술자 /g,'기').replace(/과학자 /g,'과').replace(/크레딧 /g,'◉').replace(/티타늄 /g,'▰').replace(/희토류 /g,'◆').replace(/ · /g,' '):a.detail)+'</small>'");

};
