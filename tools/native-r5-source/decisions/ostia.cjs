module.exports=function(info,replace){
  replace("res(B.sectorResources[i],p.res[B.sectorResources[i]])",
    "res(B.sectorResources[i],p.res[B.sectorResources[i]],true)");
  replace("항구 구역을 누르면 생산·분배 후 행동합니다.",
    "구역 선택 → 생산·분배 → 행동");

};
