module.exports=function(info,replace){
  replace("$('board').innerHTML=svg;",
    "const goal=core().tiles.scorings.round[state.round-1];$('board').innerHTML=(goal?'<div class=\"round-award\">이번 라운드 · '+esc(L.roundScoringEvents(goal,state.round).map(D.event).join(' / '))+'</div>':'')+svg;");
  replace("resource(t,n,max,t==='pay-pw'?undefined:inc[t]||0)",
    "(t==='pay-pw'?'<span class=\"power-ring\">파워<br>'+[d.power.area1,d.power.area2,d.power.area3].join('/')+'</span>':resource(t,n,max,inc[t]||0))");
  replace("class=\"seat-name\">'+esc(p.name)",
    "class=\"seat-name\">P'+(id+1)");
  replace("'　⬟ '",
    "' ⬟'");
  replace("'　▰ '",
    "' ▰'");
  replace("'　◆ '",
    "' ◆'");
  replace("positions.map(p=>p.y))+45","positions.map(p=>p.y))+22");
  replace("positions.map(p=>p.y))-28","positions.map(p=>p.y))-22");
  info.key+='|테 테라 · 사 사막 · 늪 늪 · 산 산화물 · 화 화산 · 얼 얼음 · 티 티타늄|가 가이아 · 차 차원 변형 · 검 검은 행성 · 소 소행성 · 원 원시 행성|파워는 1·2·3구역 순서입니다.';
};
