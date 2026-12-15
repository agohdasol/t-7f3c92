module.exports=function(info,replace){
  replace("(available?(col+1)+'열 · 구입 가능':'주식 1주')+'</small>'",
    "(available?(col+1)+'열':'주식 1주')+'</small>'+(available?equity(c):'')");
  replace("class=\"price-form\"><p>'+esc(E.actionInfo(state,a))",
    "class=\"price-form\">'+equity(a.company)+'<p>'+esc(E.actionInfo(state,a))");
  replace("esc(E.label(state,a))+'</b><small>'+esc(E.actionInfo(state,a))",
    "esc(E.label(state,a).replace(' 회사 주식 ', ' '))+'</b><small>'+esc(a.type==='share'&&a.price===null?(state.companies[a.company].director===null?'$1부터 · 전액 회사 자금':'P'+(state.companies[a.company].director+1)+' 거절 시 사장 매입·차액 수령'):E.actionInfo(state,a))");
  info.key+='|주식 시장에서 도시 수에는 설립한 회사의 시작 도시 레드우드가 포함됩니다. 횡단 금액은 종료 시 주당 보너스입니다.';
  const at="function stockHTML(c,col,available){";
  replace(at,equity.toString()+'\n'+at);
};
function equity(c){
 const co=state.companies[c],i=co.director;
 const president=i===null?'미설립':`<span style="color:${D.companies[i].color}">●</span> 사장 P${i+1}`;
 return `<span class="stock-stats">수입 ${E.money(E.revenue(state,c))} ${president} 도시${co.cities.length+(i===null?0:1)}<br>횡단 ${E.money(E.coast(state,c)*100)}/주</span>`;
}
