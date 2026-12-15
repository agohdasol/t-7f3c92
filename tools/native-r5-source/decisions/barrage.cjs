module.exports=function(info,replace){
  replace("즉시 개인 공급처로 받습니다. 회전판에 놓지 않습니다.",
    "개인 공급처로 즉시 획득");
  replace("(owner===undefined?'⌂':owner+1)+'</text></g>'",
    "(owner===undefined?'⌂':owner+1)+'</text>'+overviewMark(px,py,owner,owner+1)+'</g>'");
  replace("'아래쪽 · 무료')+'</text></g>'",
    "'아래쪽 · 무료')+'</text>'+overviewMark(x,dy+16,d?.owner,d&&((d.owner<0?'중':'P'+(d.owner+1))+' '+d.level+'층 물'+d.water),true)+'</g>'");
  replace("(owner===undefined?'빈칸':owner+1)+'</text></g>'",
    "(owner===undefined?'빈칸':owner+1)+'</text>'+overviewMark(px,py,owner,owner+1)+'</g>'");
  info.key+='|댐의 P번호는 소유자, 중은 중립입니다. 층은 댐 높이, 물은 저장된 물방울 수입니다.|발전소와 도관 안의 숫자는 소유자 번호입니다. 테두리만 있으면 빈칸입니다.';
  const at="const cells=D.basins.map(b=>";
  replace(at,overviewMark.toString()+'\n'+at);
};
function overviewMark(x,y,owner,label,dam){
 if(owner===undefined)return '';
 const w=dam?196:34;
 return `<g class="water-read" aria-hidden="true"><rect x="${x-w/2}" y="${y-15}" rx="4" width="${w}" height="30" fill="#102633" stroke="${color(owner)}" stroke-width="5"/><text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" ${dam?'textLength="186" lengthAdjust="spacingAndGlyphs"':''}>${label}</text></g>`;
}
