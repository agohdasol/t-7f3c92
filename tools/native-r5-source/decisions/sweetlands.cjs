module.exports=function(info,replace){
  replace("<b>${esc(p.name)}</b><span class=\"score\">★ ${p.vp}</span><small>${char(p)?.nameKo||'캐릭터 선택 전'} · 도시 ${p.cp} · 산업 ${p.ip}${p.passed?' · 패스':''}</small>",
    "<b>P${p.id+1} ★${p.vp}</b>${state.passOrder.includes(p.id)?'<span class=\"pass-rank\">패스 '+(state.passOrder.indexOf(p.id)+1)+'번째</span>':''}<small>${char(p)?.nameKo||'캐릭터 선택 전'}</small><small>도시 ${p.cp} · 산업 ${p.ip}</small>");

};
