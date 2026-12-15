module.exports=function(info,replace){
  info.compactPreview=preview;
  replace("◉ '+p.coin+' ▱ '+p.cloth+' · 세르다 ×",
    "◉'+p.coin+' ▱'+p.cloth+' 세르다×");
  replace("시민 2명을 밝은 교차 지점에 배치",
    "시민 2명 배치");

};
function preview(a,label,detail){
  if(a?.type==='place'&&detail){
    // A shared project name can be written once for the two consecutive actions.
    detail=detail.replace('모더니즘 프로젝트 공간 개선하기 / 모더니즘 프로젝트 가져오기','모더니즘 프로젝트 공간 개선 / 프로젝트 획득')
      .replaceAll('건설하기','건설').replaceAll('배치하기','배치').replaceAll('이동하기','이동').replaceAll(' / ',' / ');
  }
  return [label,detail];
}
