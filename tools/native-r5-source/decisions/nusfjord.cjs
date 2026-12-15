module.exports=function(info,replace){
  replace("if(x.a.space==='deforest')",
    "if(x.a.space==='gold')return'일꾼1 → 금화1';if(x.a.space==='reserve')return'일꾼1 → 비축품 전부';if(x.a.space==='issue')return'일꾼1 · 미발행 1주 → 시장 · 금화2';if(x.a.space==='deforest')");

};
