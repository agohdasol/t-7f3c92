// The map shares its face-up cards with the region inspector, on desktop and mobile.
module.exports=function worldMap(info,replace){
  info.sharedFrom=info.replace?.length||0;
  info.key='금색 숫자는 국가 가치입니다. ↗는 내가 수출하는 자원, ↙는 내가 수입하는 자원입니다. 기호 옆 숫자는 수량입니다.|깃발은 동맹 후 기지 건설이 가능한 세력, 금지 표시는 관계 개선이 불가능한 세력입니다. 지역을 누르면 국가별 상세 조건을 볼 수 있습니다.|금색 테두리가 내 관심 지역입니다. 지역 이름 옆 글자는 관심 세력이며 아래 숫자는 영향력과 군대 수입니다.';
  replace('<button type="button" id="interest" data-panel="interest" hidden><span class="view-full">관심지역</span><span class="view-short">관심</span></button>','');
  replace("    $('interest').hidden = view !== 'map' || !viewer().power;",'');
  replace(" + '</span>' + interests +"," + interests + '</span>' +");
  replace('  function mapBody() {','  '+countryMarks.toString()+'\n  function mapBody() {');
  replace('    const latest = state.last, me = viewer().power;', '    const latest = state.last, me = viewer().power, marks=countryMarks();');
  replace('const names = countries.map(id=>COUNTRY[id].label || COUNTRY[id].name);','const names = countries.map(id=>marks.describe(COUNTRY[id]));');
  replace("        (interest ? '<span class=\"interest-countries\">' + escape(names.join(' · ') || '공개 국가 없음') + '</span>' : '') +",'');
  replace("        (interest ? '' : '<span class=\"countries-line\">' + escape(names.join(' · ')) + '</span>') + '</button>';", "        marks.list(countries) + '</button>';");
  replace("}).join('') + '</div><div class=\"map-interest-legend\" aria-label=\"관심 세력 기호 설명\">'","}).join('') + '<div class=\"wo-key\">'+marks.key+'<div class=\"map-interest-legend\" aria-label=\"세력 기호 설명\">'");
  replace("+'</span>').join('')+'</div>';\n  }\n  function marketBody()", "+'</span>').join('')+'</div></div></div>';\n  }\n  function marketBody()");
};

// Serialized in the game's UI closure. Trade directions are from the player's perspective.
function countryMarks(){
  const symbols={
    exports:'<path d="M2 10 10 2M3 2h7v7"/>',
    imports:'<path d="M10 2 2 10M2 3v7h7"/>',
    bases:'<path d="M2 11V1m0 1h8L8 4.5 10 7H2" fill="currentColor"/>',
    blocked:'<circle cx="6" cy="6" r="4.8"/><path d="M2.6 2.6l6.8 6.8"/>'
  };
  const labels={exports:'수출',imports:'수입',bases:'동맹 기지',blocked:'관계 개선 불가'};
  function icon(k){
    return '<svg class="wo-'+k+'" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true">'+symbols[k]+'</svg>';
  }
  function describe(c){
    return [c.label||c.name,'가치 '+c.value,'수출 '+tradeText(c.exports),'수입 '+tradeText(c.imports),
      c.bases.length&&'기지 허용 세력 '+powerNames(c.bases),c.blocked.length&&'관계 개선 불가 '+powerNames(c.blocked)].filter(Boolean).join(' · ');
  }
  function group(c,key){
    const items=c[key];
    const content=Array.isArray(items)
      ?items.map(p=>'<i class="wo-power" style="--power:'+seatColor(p)+'">'+powerAbbr[p]+'</i>').join('')
      :Object.entries(items).filter(([,n])=>n>0).map(([k,n])=>'<i data-good="'+k+'" style="color:'+kinds[k][1]+'">'+kinds[k][0]+'︎'+(n>1?'<b>'+n+'</b>':'')+'</i>').join('');
    return content?'<span class="wo-mark" data-field="'+key+'">'+icon(key)+content+'</span>':'';
  }
  function card(id){
    const c=COUNTRY[id];
    return '<span class="wo-card" data-country="'+escape(id)+'" title="'+escape(describe(c))+'">'+
      '<span class="wo-title"><b class="wo-value">'+c.value+'</b><strong class="'+((c.label||c.name).length>8?'wo-long':'')+'">'+escape(c.label||c.name)+'</strong></span>'+
      '<span class="wo-facts">'+Object.keys(labels).map(k=>group(c,k)).join('')+'</span></span>';
  }
  const key='<span><b class="wo-value">3</b>가치</span>'+Object.entries(labels).map(([k,label])=>'<span>'+icon(k)+label+'</span>').join('');
  const list=ids=>'<span class="wo-list">'+(ids.length?ids.map(card).join(''):'공개 국가 없음')+'</span>';
  return {key,list,describe};
}
