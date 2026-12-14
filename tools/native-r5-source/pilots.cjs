// UI patches for the two native mobile boards. Match the pinned sources at build time.
module.exports=function pilots(id,info,replace){
 if(!['seti','shackleton'].includes(id))return;
 const ctx={window:{SOLO_GAMES:{},location:{search:''}},URLSearchParams};
 require('node:vm').runInNewContext(require('node:fs').readFileSync(require('./games.json')[id].source,'utf8'),ctx);
 let doc=ctx.window.SOLO_GAMES[id];
 for(const [a,b]of info.replace||[])doc=doc.replace(a,()=>b);
 function patch(from,to){
   const match=typeof from==='string'?from:doc.match(from)?.[0];
   if(!match||!doc.includes(match))throw Error('UI marker missing '+from);
   const value=typeof to==='function'?to(match):to;
   replace(match,value);doc=doc.replace(match,()=>value);
 }
 if(id==='shackleton'){
   patch(/<nav id="views">[\s\S]*?<\/nav>/,'<nav id="views"><button data-view="crater">행동</button><button data-view="corporations">기업</button><button data-view="projects">프로젝트</button></nav>');
   patch("unit<.7)","unit<.76)");
   patch('return{base,gatewayStatus,','return{base,gatewayCounts,gatewayStatus,');
   patch('+boardUI.gatewayStatus()+','+');
   patch(/\$\('views'\).insertAdjacentHTML\('beforeend','<button id="moon-key".*?;/,`const moonKey=document.createElement('button');moonKey.id='moon-key';moonKey.textContent='?';moonKey.setAttribute('aria-label','크레이터 범례');`);
   patch("$('moon-key').onclick","moonKey.onclick");
   patch(/const reset=\$\('moon-fit'\).*?\n/,'');
   patch(/if\(actions\|\|legend\)\{[\s\S]*?\$\('moon-fit'\).onclick=fit;/,`
      surface.append(moonKey);
      surface.insertAdjacentHTML('beforeend','<button id="moon-gateway" aria-label="루나 게이트웨이 현황"><span>게이트웨이</span>'+boardUI.gatewayCounts()+'</button><button id="moon-actions">명령 행동</button>');
      $('moon-gateway').onclick=()=>{
        if(panel.open)closePanel();
        commands=false;hideDrawer();content.innerHTML=boardUI.gatewayStatus();showDrawer('게이트웨이');
      };
      $('moon-actions').onclick=()=>{
        if(panel.open)closePanel();
        if(!actions){
          commands=false;hideDrawer();
          content.innerHTML='<p>지금은 명령 행동을 할 수 없습니다. '+esc($('prompt').textContent||phaseText())+'</p>';
          showDrawer('명령 행동');return;
        }
        view='crater';commands=!commands;render();
      };
      if(!actions)commands=false;`);
   patch("if(!narrow.matches){$('moon-fit')?.remove();","if(!narrow.matches){");
   patch('#board .crater-svg:not([data-detail=true]) *{pointer-events:none!important}', '#board .crater-svg{cursor:pointer} #board .crater-svg [data-cursor]{outline:2px solid #ffe38a}');
   patch('크레이터 · 누른 위치 확대','크레이터 · 방향키로 탐색하고 Enter 키로 정보 보기');
   patch('한 번 눌러 확대하고 다시 눌러 선택하세요. 손가락으로 판을 옮기거나 두 손가락으로 확대할 수 있습니다.','구역이나 줄을 눌러 정보와 가능한 행동을 확인하세요. 두 손가락으로 확대하고 밀어서 이동합니다. 두 번 탭하면 전체가 보입니다. 바깥 숫자는 다른 기지 하나당 내는 크레딧입니다.');
   patch("const unit=Math.max(factor>=2?1.6:0, Math.min(w,h)/492*factor);", "const unit=Math.min(w,h)/492*factor;");
   patch("suppress=Date.now()+300;draw();","clearTimeout(delay);lastTap=null;suppress=Date.now()+300;draw();");
   patch(/function focus\(e\)\{[\s\S]*?(?=    board\.addEventListener\('click',focus,true\);)/,
     'let lastTap,delay;\n'+focus.toString()+'\n');
   patch("if(e.key==='Enter'||e.key===' ')focus(e)",`const svg=e.target.closest('.crater-svg');
      if(svg&&narrow.matches&&svg.dataset.detail!=='true'&&/^Arrow/.test(e.key)){
        e.preventDefault();
        const list=[...svg.querySelectorAll('[data-sector],[data-row],[data-token]')];
        const old=svg.querySelector('[data-cursor]'),forward=e.key==='ArrowRight'||e.key==='ArrowDown';
        const item=list[(list.indexOf(old)+(forward?1:old?-1:0)+list.length)%list.length];
        old?.removeAttribute('data-cursor');item.setAttribute('data-cursor','');
        svg.setAttribute('aria-label',item.getAttribute('aria-label'));
      }else if(e.key==='Enter'||e.key===' ')focus(e)`);
   patch("content.replaceChildren(...board.childNodes,pages);",`content.replaceChildren(...board.childNodes);
        if(view==='projects')drawer.querySelector('header').append(pages);
        else content.append(pages);`);
   // The two listings are shared by phone and desktop. Only the drawer is mobile-only.
   info.sharedFrom=info.replace.length;
   patch("function nativeBoard(){",projectPairs.toString()+'\nfunction nativeBoard(){');
   patch(/else if\(view==='corporations'\)\{const size=root.innerWidth[^\n]+/,
     `else if(view==='corporations'){$('board').innerHTML='<div class="corporation-grid corporation-stream">'+state.selectedCorporations.map(k=>corpCard(D.corporations.find(c=>c.id===k))).join('')+'</div>';}`);
   patch(/else\{const cards=state.selectedCorporations.flatMap[\s\S]*?(?=const extras=legal.filter)/,
     `else{$('board').innerHTML='<div class="project-grid project-catalog">'+projectPairs()+'</div>';`);
   return;
 }
 // Share the physical disc renderer with the orbit preview. Main-map paths remain hit targets.
 patch('function shape(s,d){','function shape(s,d,visibleOnly=false){');
 patch("if(c.type==='NULL')continue;const pos=point(18+r*36,a);","if(c.type==='NULL'||visibleOnly&&E().cell(s,r,a).disc!==d)continue;const pos=point(18+r*36,a);");
 patch("if(c.planet)html+='<circle cx=", "if(c.planet)html+='<circle class=\"disc-planet\" cx=");
 patch("const grip=$('v-sheet-handle');",`$('v-map-viewport').insertAdjacentHTML('afterend','<div id="v-disc-key">'+root.SetiSolar.legend()+'</div>');
    const grip=$('v-sheet-handle');`);
 patch("let cells='',objects='',stars='',probes='';",`const discs='<g class="disc-art" pointer-events="none" transform="translate(380 380) scale(1.19444444) translate(-230 -230)">'+[4,3,2,1].map(d=>root.SetiSolar.shape(st,d,true)).join('')+'</g>';
  let cells='',objects='',stars='',probes='';`);
 patch("wedge(48+(r-1)*43,48+r*43,a)+'\" style=\"fill:'+root.SetiSolar.fills[c.disc]+'", "wedge(r*43,(r+1)*43,a)+'\" style=\"fill:transparent");
 patch("'+cells+'<circle cx=\"380\" cy=\"380\" r=\"8\"", "'+discs+cells+'<circle cx=\"380\" cy=\"380\" r=\"8\"");
 patch(/else if\(c.type!=='EMPTY'\)objects\+=.*?\n/,'\n');
 patch("svg.dataset.zoom=scale;",`svg.dataset.zoom=scale;
    const key=$('v-disc-key');
    if(key){key.style.top=(port.offsetTop+port.clientHeight-22)+'px';key.hidden=detail}
    svg.querySelectorAll('.disc-art .terrain-glyph').forEach(t=>t.style.setProperty('font-size',Math.max(12,12.4/scale/1.194)+'px','important'));
    svg.querySelectorAll('.disc-art .disc-planet').forEach(t=>t.setAttribute('r',Math.min(font*.49,14)));
    `);
 patch("const planets=[],boxes=[];",`const planets=[],boxes=[];
    function box(n){
      const r=n.getBoundingClientRect(),v=svg.getBoundingClientRect();
      return {x:(r.left-v.left)/scale,y:(r.top-v.top)/scale,width:r.width/scale,height:r.height/scale};
    }
    for(const t of svg.querySelectorAll('.terrain-glyph,.disc-planet,.v-star rect')){
      if(t.matches('.terrain-glyph')){
        t.removeAttribute('transform');
        const r=box(t),cx=r.x+r.width/2,cy=r.y+r.height/2;
        const at=placeLabel(cx,cy,r.width,r.height,0);
        t.setAttribute('transform','translate('+((at.x-cx)/1.19444)+' '+((at.y-cy)/1.19444)+')');continue;
      }
      const b=box(t);planets.push({x:b.x+b.width/2,y:b.y+b.height/2,w:b.width,h:b.height});
    }
    function placeLabel(x,y,w,h,offset){
      let best,score=Infinity;
      for(let r=offset;r<=315;r+=5)for(let a=0;a<16;a++){
        const u=x+Math.sin(a*Math.PI/8)*r,v=y-Math.cos(a*Math.PI/8)*r;
        if(u<w/2||u>760-w/2||v<h/2||v>760-h/2||!detail&&Math.abs(v-380)+h/2>port.clientHeight/scale/2||planets.some(p=>Math.abs(u-p.x)<(w+p.w)/2+2&&Math.abs(v-p.y)<(h+p.h)/2+2))continue;
        const points=r+Math.min(a,16-a)*1.5;
        if(points<score){best={x:u,y:v,w,h};score=points}
        if(r>score+10){planets.push(best);return best}
      }
      best=best||{x,y,w,h};planets.push(best);return best;
    }`);
 patch(/let ox=0,oy=0;[\s\S]*?g.setAttribute\('transform','translate\('\+ox\+' '\+oy\+'\)'\);/,`const at=placeLabel(x,y,width,height,12);
      const ox=at.x-x,oy=at.y-y;
      set(hit,{x:x-30-ox,y:y-22-oy});
      g.setAttribute('transform','translate('+ox+' '+oy+')');
      const pieces=[...(b?.orbiters||[]).map(owner=>({owner,orbit:true})),...(b?.landers||[])];
      pieces.forEach(({owner,orbit},i)=>{
        const mark=document.createElementNS(svg.namespaceURI,orbit?'circle':'rect');
        const u=x+(i-(pieces.length-1)/2)*font*.45,v=y+height/2;
        set(mark,orbit?{cx:u,cy:v,r:font*.2}:{x:u-font*.2,y:v-font*.2,width:font*.4,height:font*.4});
        set(mark,{fill:s().players[owner]?.color||'#fff',stroke:'#fff','stroke-width':1});g.append(mark);
      });`);
 patch(/set\(c,\{r:Math.min\(8,font.*?\n.*?keep\(n,false\)\}/,`const cx=+c.getAttribute('cx'),cy=+c.getAttribute('cy'),at=placeLabel(cx,cy,font*1.3,font*1.3,0);
      const ox=at.x-cx,oy=at.y-cy;
      g.setAttribute('transform','translate('+ox+' '+oy+')');
      set(c,{r:font*.66,stroke:'#fff','stroke-width':1.5});n.textContent=String(+g.dataset.owner+1);
      set(n,{x:cx,y:cy+font*.33});n.style.cssText='font-size:'+font+'px!important;fill:white;stroke:#172639;stroke-width:2;paint-order:stroke';
      const hit=g.querySelector('.v-probe-hit');set(hit,{cx:cx-ox,cy:cy-oy});`);
 // Share sector status, discard descriptions and immediate actions with the wide UI.
 info.sharedFrom=info.replace.length;
 patch(/svg\.querySelectorAll\('\[data-v-star\]'\)\.forEach\(g=>\{[\s\S]*?\n    \}\);/,
   "svg.querySelectorAll('[data-v-star]').forEach("+drawStar.toString()+");");
 // A tap selects the sector and opens its actions. Keep manual zoom and pan intact.
 patch('if(innerWidth<1280){const pt=starPoint(k);centerMap(pt.x,pt.y)}','');
 patch('aria-label="통합 태양계와 8개 별 구역">', 'aria-label="통합 태양계와 8개 별 구역"><defs><linearGradient id="v-sector-bg" x2="0" y2="1"><stop stop-color="#112e44"/><stop offset="1" stop-color="#081c2c"/></linearGradient></defs>');
 patch('색칠된 원은 해당 플레이어가 놓은 신호입니다.', '색칠된 원은 플레이어가 놓은 신호이고 빈 원은 남은 칸입니다. 원 아래에는 현재 구역 승리 보상이 표시됩니다. 보라색 글씨는 보라색 흔적, ★는 승점입니다.');
 patch("const button=a=>'<button class=\"v-choice\"",`const actionText=root.setiChoiceText=${actionText.toString()};
 const button=a=>'<button class="v-choice"`);
 patch("><b>'+esc(a.label)+'</b>'+(a.detail?", "><b>'+esc(actionText(a)).replace(/^(공개 카드 버리기|카드 버리기)/,'<span class=\"discard-label\">$1</span>')+'</b>'+(a.detail&&!actionText(a).includes(a.detail)?");
 patch(/if\(preview\)\{const legal=acts\(\).*?\n/,`if(preview?.payments)return html+'<article class="v-preview"><h3>이동 비용 선택</h3><p>'+esc(preview.detail)+'</p>'+preview.payments.map(a=>'<button data-v-payment="'+esc(a.id)+'">'+esc(a.type==='energy-move'?'에너지 '+preview.cost+' 지불':actionText(a))+'</button>').join('')+'</article>';\n`);
 patch(/function chooseAction\(a\).*?\n/,`function chooseAction(a){if(!a||!can())return;B.dismiss();preview=null;B.execute(a)}
 root.setiChooseAction=chooseAction;
 function payRoute(id){
   if(!preview?.payments.some(a=>a.id===id)||!can())return;
   route={steps:[...preview.steps],payment:id,started:false};preview=null;advanceRoute();
 }
`);
 patch(/if\(window.innerWidth<1280\)\{zoom=Math.min\(4,Math.max\(zoom,760\/Math.min.*?\}render\(\);\}/,`if(window.innerWidth<1280){
    focusBoard();const pt=point(27+b.ring*43,b.sector);centerMap(pt.x,pt.y);
   }render();}`);
 patch("detail:details};tab='actions';","detail:details};if(payments.length===1)return payRoute(payments[0].id);tab='actions';");
 patch(/if\(el.hasAttribute\('data-v-confirm'\)\).*?\n.*?\n.*?\n/,`if(d.vPayment)payRoute(d.vPayment);\n`);
 patch('function techInfo(){return rotationInfo()+',computerSlots.toString()+'\n'+techName.toString()+'\n'+techSlots.toString()+"\n function techInfo(board=false){return (board?'':rotationInfo())+");
 patch("boardTab==='tech'?techInfo():","boardTab==='tech'?techInfo(true):");
 patch(`'<article class="v-technology"><b>'+esc(t.name)+'</b><p>'`,`'<article class="v-technology"><b>'+(board?techName(t):esc(t.name))+'</b><p>'`);
 patch(`title="'+esc(t.text)+'">'+esc(t.name)+' <b>'+s().tech[t.id].length`,`title="'+esc(t.text)+'">'+techName(t)+' <b>'+s().tech[t.id].length`);
 patch(/'<\/div><p>'\+pl\.computerTech\.map\(t=>[^\n]*?(?=\)\+section\('매 라운드 수입')/,"'</div>'+computerSlots(pl)");
 patch(/section\('보유 기술 '\+pl\.tech\.length,pl\.tech\.map\(t=>.*?(?=\+section\('진행 중 임무')/,"section('보유 기술 '+pl.tech.length+' / '+D.tech.length,techSlots(pl))");
};
function computerSlots(pl){
  return '<div class="v-computer-slots" aria-label="컴퓨터 기술 위치">'+[0,2,4,5].map(slot=>{
    const tech=pl.computerTech.find(t=>t.slot===slot);
    const cell='style="grid-column:'+(slot+1)+'"';
    if(!tech)return '<span '+cell+' aria-label="'+(slot+1)+'번 컴퓨터 기술 빈칸">빈칸</span>';
    const name=D.tech.find(t=>t.id===tech.id).name;
    return '<button '+cell+' data-v-tech="'+tech.id+'" aria-label="'+(slot+1)+'번 '+esc(name)+'">'+
      esc(name.replace(' 컴퓨터',''))+'<small>'+(pl.lower.includes(slot)?'채움':'미사용')+'</small></button>';
  }).join('')+'</div>';
}
function techName(t){
  return p().tech.includes(t.id)?'<s class="v-known-tech">'+esc(t.name)+'</s>':esc(t.name);
}
function techSlots(pl){
  return [['probe','탐사선'],['scan','망원경'],['computer','컴퓨터']].map(([type,label])=>{
    const tiles=D.tech.filter(t=>t.category===type);
    const slots=tiles.map(t=>{
      const known=pl.tech.includes(t.id),inactive=pl.disabledTech?.includes(t.id);
      const position=pl.computerTech.find(x=>x.id===t.id);
      const mark=inactive?'비활성':position?(position.slot+1)+'번 칸':known?'보유':'';
      return '<button type="button" data-v-tech="'+t.id+'" class="v-tech-slot'+(known?' owned':'')+'" title="'+esc(t.text)+'">'+
        esc(t.name)+(mark?'<small>'+(inactive?'': '✓ ')+mark+'</small>':'')+'</button>';
    }).join('');
    return '<div class="v-slot-group" data-tech-kind="'+type+'"><b>'+label+'</b><div class="v-slot-grid">'+slots+'</div></div>';
  }).join('');
}
function actionText(a){
 const reward=(a.detail||'').replace(/^카드를 버리고 /,'').replace(/(명성|에너지|크레딧|신호)(\d)/g,'$1 $2');
 if(a.type==='exchange'&&a.args.from==='card')return '손패 2장 버리기 → '+a.label.split('→').pop().trim().replace(/(\D)(\d)/,'$1 $2');
 if(['scan-row','scan-token','display-signal'].includes(a.type))return '공개 카드 버리기 · '+a.label+' → '+reward;
 if(['corner','hand-signal','scan-hand','discard-hand'].includes(a.type))return '카드 버리기 · '+a.label+(a.type!=='discard-hand'?' → '+reward:'');
 return a.label;
}

// These functions are serialized into the game's existing UI closure, so they use
// the same card metadata, legality checks and inspection panels as the action dock.
function projectPairs(){
  return state.selectedCorporations.map(key=>{
    const corp=D.corporations.find(c=>c.id===key);
    const cards=state.corporations[key].row.map(E.project);
    const cost=cards.length&&E.projectCost(state,state.current,cards[0],state.queue[0]?.op==='PROJECT'&&!!state.queue[0].free);
    // The development track and discounts apply to both projects of this corporation.
    const price=cost?'<span class="pair-price">크레딧 '+cost.credit+' · 에너지 요구량 '+cost.requirement+' · 소비 '+cost.energy+'</span>':'';
    const offers=[0,1].map(i=>{
      const c=cards[i];
      if(!c)return '<div class="empty-offer">공개 프로젝트 없음</div>';
      const index=legal.findIndex(a=>a.type==='project'&&a.args.id===c.id);
      const funding=index>=0&&canAct();
      return '<article class="project-card project-offer'+(funding?' available':'')+'">'+
        '<button class="offer-details" data-card="'+c.id+'" aria-label="'+esc(c.name)+' 카드 자세히">'+
        '<span class="offer-heading"><b>'+esc(c.name)+'</b><span class="offer-vp" aria-label="종료 시 '+(c.vp||0)+'점">★ '+(c.vp||0)+'</span></span>'+
        '<span class="offer-text">'+esc(c.text)+'</span></button>'+
        (funding?'<button class="project-fund primary" data-action="'+index+'" aria-label="'+esc(c.name)+' 자금 지원">자금 지원</button>':'')+
        '</article>';
    }).join('');
    return '<section class="project-pair" style="--corp:'+corp.color+'" aria-label="'+esc(corp.name)+'">'+
      '<h3>'+boardUI.logo(key,18)+'<b>'+esc(corp.name)+(corp.expansion?' · 확장':'')+'</b>'+price+'</h3>'+offers+'</section>';
  }).join('');
}
function focus(e){
  const svg=e.target.closest('.crater-svg');
  if(!svg||!narrow.matches)return;
  if(Date.now()<suppress){e.stopImmediatePropagation();return}
  const item=e.target.closest('[data-sector],[data-row],[data-token]')||(e.type==='keydown'?svg.querySelector('[data-cursor]')||svg.querySelector('[data-sector]'):null);
  const overview=svg.dataset.detail!=='true';
  // At fit scale the numbered row ends and company tokens are close together.
  // Inspect first, exposing the existing large action buttons without spending anything.
  function select(){
    if(!item?.isConnected||local.locked)return;
    if(panel.open)closePanel();
    if(!overview){boardClick(item);return}
    const {row,sector,token}=item.dataset;
    inspected=sector?{sector}:row!==undefined?{row}:{token};
    openPanel('inspect');
  }
  if(e.type==='keydown'||!e.detail){
    if(!overview)return;
    e.preventDefault();e.stopImmediatePropagation();select();return;
  }
  const now=Date.now();
  // Only delay selection when a second tap could actually reset a manual zoom.
  if(factor>1){
    e.preventDefault();e.stopImmediatePropagation();
    if(lastTap&&now-lastTap.time<300&&Math.hypot(lastTap.x-e.clientX,lastTap.y-e.clientY)<32){
      clearTimeout(delay);lastTap=null;fit();return;
    }
    lastTap={time:now,x:e.clientX,y:e.clientY};
    clearTimeout(delay);
    delay=setTimeout(()=>{if(Date.now()>=suppress)select()},305);
  }else if(overview){
    e.preventDefault();e.stopImmediatePropagation();select();
  }
}

// Serialized inside focusBoard. The sector cards also serve as the scan targets.
function drawStar(g){
  const k=+g.dataset.vStar,st=s(),star=st.stars[k],pt=starPoint(k);
  const cropped=port.clientHeight<260&&!detail;
  let w=k===2||k===6?152:212,h=detail?118:Math.max(106,44/scale);
  if(cropped){
    // With the drawer open, put four names and signal rows on either side of the disc.
    const width=Math.max(52,Math.min(88,(port.clientWidth-440*scale)/2-10));
    // Leave the bottom strip clear for the disc legend, even on short phones.
    w=width/scale;h=Math.min(44,(port.clientHeight-24)/4)/scale;
    pt.x=380+(k>=4?-1:1)*(port.clientWidth/2-5-width/2)/scale;
    pt.y=380-11/scale+((k>=4?7-k:k)-1.5)*h;
  }else if(k===4&&zoom===1&&port.clientWidth<380){
    pt.y=Math.min(pt.y,380+(port.clientHeight/2-24)/scale-h/2);
  }
  function add(tag,attrs){
    const el=document.createElementNS(svg.namespaceURI,tag);
    set(el,attrs);g.append(el);return el;
  }
  g.replaceChildren();
  add('rect',{x:pt.x-w/2,y:pt.y-h/2,width:w,height:h,rx:10,stroke:colors[star.color]});
  const fit=t=>{
    const width=t.getComputedTextLength();
    // Fit the entire line so adjacent reward spans keep their spacing.
    if(width>w-8)set(t,{transform:'translate('+pt.x+' 0) scale('+((w-8)/width)+' 1) translate('+(-pt.x)+' 0)'});
  };
  const lead=!cropped&&h*scale>=72;
  const line=h*(lead ? .24 : .295),cy=pt.y-(lead?line/2:0);
  const baseline=cy+font*.34;
  fit(text(g,pt.x,baseline-line,D.starName(star.name),'v-star-name'));

  // Each row stays legible if a mobile browser lightens the SVG background.
  const count=Math.max(star.capacity,star.markers.length);
  const slotWidth=Math.min((w-6/scale)/count,detail?15:15/scale);
  const markerScale=.8;
  const radius=markerScale*Math.min(detail?5.5:5.2/scale,slotWidth*.35,line*.30);
  // Keep the marker diameter fixed and reduce only the space between adjacent circles.
  const diameter=2*radius;
  const pitch=diameter+(slotWidth-diameter)*.6;
  const start=pt.x-(count-1)*pitch/2;
  for(let i=0;i<count;i++){
    const occupied=i<star.markers.length,cx=start+i*pitch;
    if(!occupied){
      // A dark under-stroke behind the bright ring. Leave the middle transparent.
      const arc='a'+radius+' '+radius+' 0 1 0 ';
      add('path',{class:'v-slot-edge',d:'M'+(cx-radius)+' '+cy+arc+(2*radius)+' 0'+arc+(-2*radius)+' 0Z',
        fill:'none',stroke:'#04121e','stroke-width':3*markerScale,'vector-effect':'non-scaling-stroke','pointer-events':'none'});
    }
    add('circle',{class:'v-signal',cx,cy,r:radius,fill:occupied?st.players[star.markers[i]].color:'none',
      stroke:occupied?'#04121e':'#e2f5ff','stroke-width':markerScale*(occupied?1:1.5),
      'vector-effect':'non-scaling-stroke','pointer-events':'none'});
  }

  const cfg=D.sectors[star.name],rewards=star.winners.length?cfg.repeatWinBonus:cfg.firstWinBonus;
  const full=D.rewardText(rewards);
  const reward=text(g,pt.x,baseline+line,'','v-sector-reward');
  function showReward(compact){
    reward.replaceChildren();
    rewards.forEach((r,i)=>{
      const span=document.createElementNS(svg.namespaceURI,'tspan');
      const short=r.type==='vp'?'★'+r.amount:'흔적 '+(r.amount??1);
      const separator=compact&&w*scale<65?' ':' · ';
      span.textContent=(i?separator:'')+(compact?short:D.rewardText([r]));
      span.setAttribute('class',r.type==='vp'?'v-sector-vp':'v-sector-trace');
      reward.append(span);
    });
  }
  showReward(false);
  if(reward.getComputedTextLength()>(w-8)*1.12)showReward(true);
  fit(reward);
  // Never append to the previous description when pinch zoom redraws the same group.
  if(!g.dataset.baseLabel)g.dataset.baseLabel=g.getAttribute('aria-label');
  g.setAttribute('aria-label',g.dataset.baseLabel+' · 승리 보상 '+full);
  if(lead){
    const win=leader(star);
    fit(text(g,pt.x,baseline+line*2,'우세 '+(win===undefined?'없음':name(win))));
  }
}
