const tableAdapters={};
function sixActionRef(a,...ids){const refs=[a.id,a.uid,a.card,a.module,a.tile,a.region,a.target,a.sector,a.site,a.ship,a.factory,a.location,a.node,a.slot,...Object.values(a.args||{})];return ids.some(id=>id!==undefined&&id!==null&&refs.some(v=>String(v)===String(id)));}
function sixWrapSvg(ctx,x,y,value,width,lines=2,extra=''){
 const canvas=ctx.win.document.createElement('canvas'),measure=canvas.getContext('2d');measure.font="12px system-ui, 'Malgun Gothic', sans-serif";
 const out=[];let line='';for(const c of String(value??'')){if(measure.measureText(line+c).width>width&&line){out.push(line);line='';}line+=c;}if(line)out.push(line);
 return'<text x="'+x+'" y="'+y+'" '+extra+'>'+out.slice(0,lines).map((s,i)=>'<tspan x="'+x+'" dy="'+(i?'14':'0')+'">'+sixEscape(s)+(i===lines-1&&out.length>lines?'…':'')+'</tspan>').join('')+'</text>';
}
function sixCostShort(detail){const text=String(detail||'');return text.split(/→|획득|지불/)[0].trim().slice(0,26)||'조건 확인';}
function sixPlayerName(s,id){return s.players[id]?.name||'공용';}
function sixScore(p){return p.vp??p.score??0;}
function sixTrackNames(game){return game==='andromedasedge'?['science','industry','commerce','civilization','supremacy']:game==='nippon'?['rd','mining','finance']:[];}
function sixCardModel(ctx,value,kind='hand',owner=ctx.viewer){
 const {s,D,E,C,profile}=ctx,id=sixObjectId(value);let def,name,effect,cost,points,category,ref=id,actions=[];
 if(profile.id==='seti'){def=E.card(id);name=def?.name;effect=def?.effectKo||D.effectsText?.(def?.effects||[]);cost=def?.price;category=def?.sector?.includes('blue')?'藍 신호':def?.sector?.includes('yellow')?'노랑 신호':def?.sector?.includes('red')?'빨강 신호':'모든 신호';actions=ctx.actions.filter(a=>String(a.args?.id)===String(id)||String(a.args?.card)===String(id));}
 if(profile.id==='andromedasedge'){
  if(kind==='module'){def=sixFind(D.modules,id);category=sixLabels[def?.category]||'모듈';effect=def?.description;cost=D.moduleCosts?.[def?.category]||{};}
  else if(kind==='moon'){def=sixFind(D.moons,id);effect=def?.text||def?.description;category='위성';}
  else{def=sixFind(D.tactics,id);effect=(def?.sustain?'지속 : ':'')+(def?.description||'');category='전술 카드';ref=value?.uid??id;}
  name=def?.name;points=def?.end?.vp;actions=ctx.actions.filter(a=>sixActionRef(a,ref)&&(['resolve','tactic','playTactic','module','moon','buy','attach'].some(t=>a.type.includes(t))||a.module===id||a.uid===ref));
 }
 if(profile.id==='shackleton'){def=sixFind(D.projects,id)||sixFind(D.experiments,id);name=def?.nameKo||def?.name;effect=def?.textKo||def?.text||def?.description;cost=def?.cost||{};if(def?.corporation){const actual=E.projectCost(s,owner,def);cost={credit:actual.credit,energy:actual.energy};effect=(effect||'')+' · 공용 에너지 요구 '+actual.requirement+' / 소비 '+actual.energy;}points=def?.vp;category=def?.corporation?sixFind(D.corporations,def.corporation)?.name:'프로젝트';actions=ctx.actions.filter(a=>sixActionRef(a,id)&&/project|experiment|card/.test(a.type));}
 if(profile.id==='stupormundi'){try{def=E.card(id);name=E.cardName(id);}catch{}def=def||sixFind(D.advanced,id)||sixFind(D.houseCards,String(id).split('~')[0]);name=name||def?.name||id;effect=E.effectText?.(def?.effects||[])||'';cost=def?.cost||{};category='행동 카드';actions=ctx.actions.filter(a=>String(a.id)===String(id)||String(a.card)===String(id));}
 if(profile.id==='galacticcruise'){def=kind==='blueprint'?sixFind(D.blueprints,id):sixFind(D.agendas,id);name=def?.nameKo||def?.name;effect=def?.textKo||(kind==='blueprint'?'구획 연결 · 승점 '+def?.vp:'');cost=def?.cost??(kind==='blueprint'?0:undefined);points=def?.vp;category=kind==='blueprint'?'설계도':'아젠다';actions=ctx.actions.filter(a=>sixActionRef(a,id)&&/card|blueprint|segment|build/i.test(a.type));}
 if(profile.id==='nippon'){def=sixFind(D.contracts,id)||sixFind(D.goals,id);name=def?.nameKo||def?.name;effect=def?.textKo||def?.text||'조건과 보상을 확인하세요.';if(def?.condition){const cond=typeof def.condition==='string'?'투자에 생산품 사용':(def.condition.goodsSpentIncludesAny||[]).map(k=>D.typeById[k]?.nameKo||k).join(' 또는 ')+' 사용';effect='조건: '+cond+' · 보상: '+(E.effectText?.(def.bonus)||'부서 보너스');}category='계약';actions=ctx.actions.filter(a=>sixActionRef(a,id));}
 const key=kind+':'+owner+':'+ref,model={key,kind,name:name||String(id),effect:effect||'',cost,points,category:category?.replace('藍','파랑'),actions,definition:def,ref,owner,draggable:profile.id==='galacticcruise'&&kind==='blueprint'};
 ctx.models.set(key,model);return model;
}
function sixCardDetail(ctx,model){const C=ctx.C,d=model.definition||{};return C.card(model,'zoom')+'<p>'+C.esc(model.effect)+'</p>'+(d.freeAction?'<h3>보조 행동</h3><p>'+C.esc(ctx.D.effectsText?.(d.freeAction)||d.freeAction.map(x=>(sixLabels[x.type]||x.type)+' '+x.value).join(' · '))+'</p>':'')+(d.income?'<p>수입 '+C.esc(sixLabels[d.income]||d.income)+'</p>':'')+(d.flavorText?'<details><summary>영문 인용문</summary><p>'+C.esc(d.flavorText)+'</p></details>':'');}
function sixResourceChanges(ctx,before,after){const id=ctx.viewer,a=before.players[id],b=after.players[id],keys=[...new Set([...ctx.profile.resources,'vp','score'])],C=ctx.C;return keys.filter(k=>k!=='score'||a.vp===undefined).filter(k=>sixRes(a,k)!==sixRes(b,k)).map(k=>'<span class="six-delta">'+C.icon(k)+' '+sixRes(a,k)+' → '+sixRes(b,k)+'</span>').join('');}
function sixShipSilhouette(ctx,w,h,slots,kind='ship'){
 const C=ctx.C;return'<path d="M'+w*.06+','+h*.5+' Q'+w*.13+','+h*.12+' '+w*.25+','+h*.2+' L'+w*.78+','+h*.15+' Q'+w*.97+','+h*.5+' '+w*.78+','+h*.85+' L'+w*.25+','+h*.8+' Q'+w*.13+','+h*.88+' '+w*.06+','+h*.5+'Z" fill="var(--board)" stroke="var(--line)" stroke-width="2"/>'+slots;}

// Vetted information only: controls cannot bypass the preview and confirmation.
function sixReadOnly(ctx,html){const t=ctx.win.document.createElement('template');t.innerHTML=html||'';t.content.querySelectorAll('button,input,select,script,style,img,iframe').forEach(e=>e.remove());t.content.querySelectorAll('*').forEach(e=>{e.removeAttribute('id');for(const a of [...e.attributes])if(a.name.startsWith('on')||a.name.startsWith('data-'))e.removeAttribute(a.name);});return '<div class="six-native-description">'+t.innerHTML+'</div>';}

function sixVisibleScore(s,p,id){const rows=s.result?.rows||s.result?.scores;if(Array.isArray(rows)){const row=rows.find(r=>r.id===id)||rows[id];if(row)return row.total??row.score??row.vp??sixScore(p);}return sixScore(p);}
