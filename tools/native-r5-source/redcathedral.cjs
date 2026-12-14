// The table and cathedral tabs share one set of section nodes. Tab switches
// only change data-view, so render both layouts once and select them in CSS.
module.exports=function cathedralRewards(info,replace){
  info.sharedFrom=info.replace?.length||0;
  // The shared dock uses .compact-actions for a two-column, always visible
  // grid. Keep that layout off this game's native section dialog.
  replace("$('panel').classList.toggle('compact-actions',","$('panel').classList.toggle('cathedral-actions',");
  replace('#panel.compact-actions .claim-summary,#panel.compact-actions .subtle','#panel.cathedral-actions .subtle');
  for(const selector of [' #panel-content{min-height','>footer',' .claim-field','>header',' h2',' .claim-submit',' #panel-content{padding-top']){
    replace('#panel.compact-actions'+selector,'#panel.cathedral-actions'+selector);
  }

  const points='<svg viewBox="0 0 16 16" aria-hidden="true" class="merit-icon"><path fill="currentColor" d="M8 0Q9.5 6.5 16 8Q9.5 9.5 8 16Q6.5 9.5 0 8Q6.5 6.5 8 0Z"/></svg>';
  const money='<svg viewBox="0 0 16 16" aria-hidden="true" class="ruble-icon"><circle cx="8" cy="8" r="7" fill="#f9cd56" stroke="#895310" stroke-width="1.5"/><circle cx="8" cy="8" r="4" fill="none" stroke="#9d600d" stroke-width="1.5"/></svg>';
  replace('<b>성 바실리 대성당</b></header>',
    '<b>성 바실리 대성당</b><small class="reward-key"><i class="workshop-key">공방</i>'+points+'공로 점수'+money+'루블</small></header>');

  replace('<div class="tower-label">${i+1} · ', '<div class="tower-label"><span class="tower-index">${i+1}</span> · ');
  replace('function materials(obj){',[
    'const meritIcon='+JSON.stringify(points)+',rubleIcon='+JSON.stringify(money)+';',
    completionPoints,completionLabel,sectionWorkshop,'function materials(obj){'
  ].join('\n'));
  replace('${c.built?\'완성\':\'미완성\'}"><span class="floor">',
    '${c.built?\'완성\':\'미완성\'} · ${completionLabel(c)}${c.workshop?\' · 공방 타일 · \'+esc(D.workshopName(c.workshop)):\'\'}"><span class="floor">');
  replace('<span class="cost">${c.built?',
    '${sectionWorkshop(c.workshop)}<span class="section-reward" title="${completionLabel(c)}">'+points+'<b>${completionPoints(c)}</b>'+money+'<b>${c.money}</b></span><span class="cost">${c.built?');
  replace('완성 보상: 공로 점수 ${c.rp} · ${c.money}루블','완성 보상 · ${completionLabel(c)}');
  replace('완성 시 공로 점수 ${c.rp} · ${c.money}루블','완성 시 ${completionLabel(c)}');
};

// Mirrors complete() for pending builds. On a finished card use its printed
// reward, since the foreman can move after construction.
function completionPoints(c){
  return c.rp+Number(!c.built&&s.foreman===c.tower&&s.guilds.some(g=>g.id==='foremen'));
}
function completionLabel(c){
  const points=completionPoints(c);
  return '공로 점수 '+points+(points>c.rp?' (감독관 +1 포함)':'')+' · '+c.money+'루블';
}
// Section tiles have no paid flag until claimed. The engine removes the
// workshop from the section on claim, even when installed face down.
function sectionWorkshop(w){
  if(!w)return '';
  let icon,label;
  if(w.die!==undefined){
    const die=G.COLORS[w.die],ink=die==='white'||die==='yellow'?'#24211e':'#fff';
    label=D.colorNames[w.die];
    icon='<svg viewBox="0 0 16 16" aria-hidden="true"><rect x=".5" y=".5" width="15" height="15" rx="3" fill="'+(die==='white'?'#fff':colors[die])+'" stroke="#fff9"/><path stroke="'+ink+'" stroke-linecap="round" stroke-width="2.8" d="M4 4h0M12 4h0M8 8h0M4 12h0M12 12h0"/></svg>';
  }else{
    const key=Object.keys(w.reward)[0];
    label=G.names[key];
    if(key==='green'||key==='purple')label='<span class="long-label">'+label.slice(0,3)+'</span>보석';
    if(key==='rp')label='공로<span class="long-label"> 점수</span>';
    if(key==='permit')label='허가<span class="permit-end">증</span>';
    if(key==='rp')icon=meritIcon;
    else if(key==='money')icon=rubleIcon;
    else if(key==='permit')icon='<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="#fff2c5" d="M2 1h9l3 3v11H2Z"/><path stroke="#694923" stroke-width="1.5" d="M4 5h5M4 8h8M4 11h6"/></svg>';
    else icon='<i class="cube '+key+'" style="--resource:'+resColors[key]+'"></i>';
  }
  return '<span class="section-workshop" title="공방 타일 · '+esc(D.workshopName(w))+'">'+icon+'<strong>'+label+'</strong></span>';
}
