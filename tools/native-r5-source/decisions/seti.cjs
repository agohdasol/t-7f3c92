module.exports=function(info){
  // Reserve the sector rectangles before positioning comet and asteroid glyphs.
  const source="for(const t of svg.querySelectorAll('.terrain-glyph,.disc-planet,.v-star rect')){";
  const row=info.replace.find(([,to])=>to.includes(source));
  if(!row)throw Error('SETI label placement changed');
  row[1]=row[1].replace(source,"for(const t of [...svg.querySelectorAll('.v-star rect'),...svg.querySelectorAll('.terrain-glyph,.disc-planet')]){");
  info.compactPreview=preview;
};
function preview(a,label,detail){
 // Only the collapsed dock uses these summaries. Long press still opens the complete effect.
 if(!detail||!a)return [label,detail];
 if(a.type==='org-use'&&detail.includes('튜링 시스템')&&detail.includes('임시 사용'))return [label,'라운드 1회 · 탐사선/망원경 기술 1개를 이번 차례에 사용'];
 if(a.type!=='play')return [label,detail];
 const cost=detail.match(/^(\d+) 크레딧 · /);
 if(cost){label+=' · '+cost[1]+'크레딧';detail=detail.slice(cost[0].length)}
 return [label,detail.replace(/선택 카드(\d+)\. 그다음 손패를 최대(\d+)장 버리고 각 카드와 같은 색의 구역에 신호(\d+)씩 놓을 수 있습니다\./,'카드$1 선택·손패 0~$2장 버려 같은 색 신호 각$3')
  .replace(/최종 점수: (.+?) 구역 승리 표시 하나당(\d+)점\./,'최종 $1 승리당 $2점')
  .replace(' · 수입 ',' / 수입 ')];
}
