module.exports=function(info,replace){
  replace("p.name+'의 차례'+(human()?' · ◇ '+p.marble:'')",
    "p.name.replace(/^플레이어 /,'P')+' 차례'+(human()?' ◇'+p.marble:'')");
  replace("state.round+' / 3 라운드 · '",
    "state.round+'/3R · '");
  replace("choose:'행동을 선택하세요'",
    "choose:'행동 선택'");

};
