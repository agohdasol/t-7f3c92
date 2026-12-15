module.exports=function(info,replace){
  replace("${good(t)}${token?",
    "<span class=\"goods-chip\" aria-label=\"${escape(D.typeById[t].nameKo)}\" style=\"--good:${goodColors[t]}\"><span class=\"good-symbol\" aria-hidden=\"true\">${goodSymbols[t]}</span></span>${token?");
  replace("공장 ${q.factories.length} · ${q.workers.length}/6명 · 영향 ${q.stats.influenceVP}점",
    "공장${q.factories.length} ${q.workers.length}/6명<br>영향 ${q.stats.influenceVP}점");
  replace("노동자를 고용해 행동하거나 결산하세요",
    "노동자 고용 또는 결산");

  replace("${D.labels[k]}${k==='money'?' · ×천엔':''}","${k==='money'?'천 엔':D.labels[k]}");
};
