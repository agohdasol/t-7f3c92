module.exports=function(info,replace){
  replace("♧ ${q.reputation} · 발사 ${q.stats.launches} · 날개 ${1+q.claimedGoals.length}",
    "♧${q.reputation} 발사${q.stats.launches} 날개${1+q.claimedGoals.length}");
  replace("배치 · 발사 · 회의 중 선택",
    "배치·발사·회의 선택");

  replace("esc(x.detail)}</small></button>${x.action?", "esc(x.action?x.detail.replace('네트워크 일꾼 회수·펀딩 보너스 → 내 개발품에 연결된 행동 1회','일꾼 회수·펀딩 → 내 개발품 연결 행동 1회'):x.detail)}</small></button>${x.action?");
  replace("esc(x.title)}</b><small>", "esc(x.title.replace('번 · ','번 ').replace(' / ','/'))}</b><small>");
};
