// Mobile rendering only. Reuse the game's native pieces, actions and tile inspector.
module.exports=function prepareMap(info,replace){
  info.key='왼쪽 색 점 하나는 지도자 한 명입니다. 같은 플레이어의 점은 한 줄에, 다른 플레이어의 점은 다음 줄에 표시합니다.|오른쪽은 맨 위 위성의 보상입니다. 빗금으로 나뉜 보상은 하나만 고르고, 나머지는 모두 받습니다. 중앙의 괄호는 추가 자원입니다.|가운데와 아래쪽의 함선은 모양으로 종류를, 색으로 소유자를 구분합니다. 같은 종류는 1척이면 아이콘 하나, 2척이면 두 개로 표시합니다. 3척부터는 아이콘 옆에 수량이 표시됩니다. 붉은 아이콘은 약탈자입니다. 위쪽 범례에 약탈자 이름이 표시됩니다. 범례를 누르면 능력과 보상을 확인할 수 있습니다.|오른쪽 아래 숫자는 타일 번호입니다. +숫자는 더 있는 항목의 수입니다.|왼쪽 아래 아이콘은 건설 가능한 개발 시설입니다. 지은 시설과 타일 테두리는 소유자 색이며 ⚠ 표시는 손상입니다.|타일을 누르면 위성 수, 보상과 함선 내역을 확인할 수 있습니다. 두 손가락으로 확대·축소합니다.';
  info.key+='|위성이 소진된 행성에 발사하면 ‘즉시’ 옆에 표시된 자원 1개를 받습니다.';
  replace('tile.q + tile.r / 2 + 0.51','tile.q + tile.r / 2 + 0.5');
  replace("$('raider-legend').innerHTML='<b>약탈자 ⓘ</b><span class=\"toolbar-raider-types\">'+raiderTypes.map(id=>'<span>'+boardUI.raiderIcon(id)+'<span>'+esc(D.raiders[id].name)+'</span></span>').join('')+'</span>';",'mountGalaxy.legend();');
  info.inspect='.starmap [data-region]';
  replace('  function renderMap() {',
    '  const mountGalaxy=('+galaxy.toString()+')();\n  function renderMap() {');
  replace("    }).join('') + '</div>';\n  }\n  function stationBody",
    "    }).join('') + '</div>';\n    mountGalaxy($('board'),state.board);\n  }\n  function stationBody");
  // Picking a destination should not spend a ship before showing the tile.
  replace('if (local.canPlay() && matching.length === 1)', 'if (dragging && local.canPlay() && matching.length === 1)');
  replace("choices(a => a.tile === chosenTile)", "choices(a => a.tile === chosenTile && (!chosenShip || a.type === 'launch' && a.ship === chosenShip))");
  replace("$('panel').scrollTop = 0;", "$('panel').scrollTop = 0; $('panel-content').scrollTop = 0;");
  replace("parts.push(def.name + ' · 주사위 ' + def.weapons", "parts.push('약탈자 · ' + def.name + ' · 주사위 ' + def.weapons");
  replace("if (fleet.length || tile.leaders[p.id]) parts.push(p.name + ' · ' + [...composition].map(([name, count]) => name + ' ' + count + '척').join(', ') + (tile.leaders[p.id] ? ' · 지도자 ' + tile.leaders[p.id] + '명' : ''));",
    "if (tile.leaders[p.id]) composition.set('지도자',tile.leaders[p.id]);\n      if (composition.size) parts.push(p.name + ' · ' + [...composition].map(([name,count]) => name+' '+count+(name==='지도자'?'명':'척')).join(' · '));");
}

// Serialized into the native UI closure. Keep the gesture handler on the persistent board.
function galaxy(){
  const all=(el,sel)=>Array.from(el.querySelectorAll(sel));
  let map,rows,observer,scale=1,x=0,y=0;
  function position(){
    const limitX=(scale-1)*map.clientWidth/2,limitY=(scale-1)*map.clientHeight/2;
    x=Math.max(-limitX,Math.min(x,limitX));y=Math.max(-limitY,Math.min(y,limitY));
    map.style.transform='translate('+x+'px,'+y+'px) scale('+scale+')';
  }
  function fit(){
    if(!map.isConnected||!map.clientHeight)return;
    // Only the hex tips overlap. Every explored tile reserves the same label and chip space.
    const room=map.clientHeight-2,joins=rows.length-1;
    const active=rows.filter(row=>row.some(c=>!c.empty)).length;
    const free=room-44*(rows.length-active);
    const tip=active<=4
      ?Math.min(21,Math.max(14,(72*active-free)/joins,Math.min(17,(78*active-free)/joins)))
      :Math.max(1,Math.min(15,(free-43*active)/(2*active-joins)));
    const height=Math.min(84,(free+tip*joins)/active);
    let top=1+(free+tip*joins-height*active)/2;
    for(const row of rows){
      const h=row.every(c=>c.empty)?44:height;
      for(const {el} of row){
        el.style.top=(top+h/2)+'px';el.style.height=h+'px';
        el.style.setProperty('--tip',tip+'px');
        el.classList.toggle('ae-tight',h-tip*1.8<49);
      }
      top+=h-tip;
    }
    position();
    const occupied=rows.flat().filter(c=>c.ships.length);
    const plans=occupied.map(planFleet);
    occupied.forEach((cell,i)=>drawFleet(cell,plans[i]));
  }
  function gestures(board){
    const fingers=new Map();
    let base=null,last=0,drag=null;
    const distance=()=>{const [a,b]=[...fingers.values()];return Math.hypot(b.x-a.x,b.y-a.y)};
    const center=()=>{const [a,b]=[...fingers.values()],r=board.getBoundingClientRect();return {x:(a.x+b.x-r.left-r.right)/2,y:(a.y+b.y-r.top-r.bottom)/2}};
    board.addEventListener('pointerdown',e=>{
      if(!e.target.closest('.starmap'))return;
      fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(fingers.size===2){
        const c=center();base={d:Math.max(1,distance()),scale,x:(c.x-x)/scale,y:(c.y-y)/scale};
        for(const id of fingers.keys())board.setPointerCapture(id);
        last=Date.now();
      }else if(scale>1)drag={x:e.clientX-x,y:e.clientY-y};
    });
    board.addEventListener('pointermove',e=>{
      if(!fingers.has(e.pointerId))return;
      fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(base&&fingers.size===2){
        scale=Math.min(3,Math.max(1,base.scale*distance()/base.d));
        const c=center();x=c.x-base.x*scale;y=c.y-base.y*scale;
      }else if(drag&&fingers.size===1){
        if(Math.hypot(e.clientX-drag.x-x,e.clientY-drag.y-y)<3)return;
        board.setPointerCapture(e.pointerId);
        x=e.clientX-drag.x;y=e.clientY-drag.y;
      }else return;
      last=Date.now();position();
    });
    for(const type of ['pointerup','pointercancel'])board.addEventListener(type,e=>{
      if(!fingers.delete(e.pointerId))return;
      if(base)last=Date.now();
      base=drag=null;
    });
    board.addEventListener('click',e=>{
      if(e.target.closest('.starmap')&&Date.now()-last<240){e.preventDefault();e.stopImmediatePropagation()}
    },true);
  }

  // Keep small reward pictograms independent of the phone's symbol and emoji fonts.
  const glyphs={
    credit:'<circle cx="6" cy="6" r="5" fill="none" stroke="currentColor"/><circle cx="6" cy="6" r="3"/>',
    titanium:'<path d="M6 .5 11 3.25v5.5L6 11.5 1 8.75v-5.5Z"/>',
    ice:'<path d="M6 0v12M1 3l10 6M1 9l10-6M4 1l2 2 2-2M4 11l2-2 2 2M1 5l2-1-.25-2M1 7l2 1-.25 2M11 5 9 4l.25-2M11 7 9 8l.25 2" fill="none" stroke="currentColor"/>',
    repair:'<path d="M2 6a4.1 4.1 0 1 1 1.5 3.2" stroke="currentColor" stroke-width="1.6" fill="none"/><path d="M0 3v5l5-2Z"/>',
    vp:'<path d="M6 0l1.6 4 4.4.3-3.4 2.8 1.1 4.4L6 9.1l-3.7 2.4 1.1-4.4L0 4.3 4.4 4Z"/>',
    tactics:'<path d="M1.5 1.5h9v9h-9ZM2 2l8 8M6 2l4 4M2 6l4 4" stroke="currentColor" stroke-width="1.2" fill="none"/>'
  };
  function group(cls,...nodes){
    const span=document.createElement('span');
    span.className=cls;span.append(...nodes);
    return span;
  }
  function rewardIcon(type){
    const icon=group('ae-resource-icon ae-resource-'+type);
    icon.style.setProperty('--res',boardUI.colors[type]);
    icon.dataset.resource=type;
    if(glyphs[type])icon.innerHTML='<svg viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">'+glyphs[type]+'</svg>';
    else{
      icon.innerHTML=boardUI.resourceIcon(type);
      icon.replaceChildren(...icon.firstElementChild.childNodes);
    }
    return icon;
  }
  function moonReward(id){
    const moon=D.moons[id],rewards=group('ae-top-moon');
    rewards.title=E.moonHelp(id);
    for(const [type,n] of Object.entries(moon.resources)){
      for(let i=0;i<n;i++)rewards.append(rewardIcon(type));
    }
    if(moon.choice)rewards.classList.add('ae-either');
    return rewards;
  }
  // Use the same four silhouettes in the map and key, independent of the phone's font.
  const symbols={
    transport:'M1 1h10v10H1Z',
    fighter:'M6 .4 12 11H0Z',
    scienceVessel:'M6 0 7.9 4.1 12 6 7.9 7.9 6 12 4.1 7.9 0 6 4.1 4.1Z',
    cruiser:'M3 2.4h9L9 9.6H0Z'
  };
  function shipIcon(kind){
    return '<svg class="ae-ship-icon" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><path d="'+symbols[kind]+'"/></svg>';
  }
  function legend(){
    const key=$('raider-legend');
    const ships=E.TYPES.map(k=>'<span>'+shipIcon(k)+L[k]+'</span>').join('');
    const ids=[...new Set(state.raiders.map(r=>r.def))];
    const names=ids.map(id=>'<span>'+boardUI.raiderIcon(id)+esc(D.raiders[id].name)+'</span>');
    const raids=names.length>1?names.join(''):(names[0]||'약탈자')+' ⓘ';
    key.innerHTML='<span class="ae-ship-key">'+ships+'</span><span class="ae-raid-key">'+raids+'</span>';
    key.setAttribute('aria-label','함선 범례 및 약탈자 정보 · '+[...E.TYPES.map(k=>L[k]),...ids.map(id=>D.raiders[id].name)].join(' · '));
  }
  function fleet(tile){
    const pieces=[];
    function add(piece,icon,count,label){
      piece.dataset.count=count;
      piece.title=label+' '+count+'척';
      piece.innerHTML=count<3?icon.repeat(count):icon+'<b>'+count+'</b>';
      pieces.push(piece);
    }
    for(const p of state.players){
      const ships=E.present(p,tile.id);
      for(const kind of E.TYPES){
        const n=ships.filter(s=>s.kind===kind).length;
        if(!n)continue;
        const piece=group('piece fleet-piece');
        piece.dataset.player=p.id;
        piece.dataset.kind=kind;
        piece.style.setProperty('--piece',p.color);
        add(piece,shipIcon(kind),n,p.name+' · '+L[kind]);
      }
    }
    const raids=state.raiders.filter(r=>r.at===tile.id);
    for(const id of new Set(raids.map(r=>r.def))){
      const piece=group('piece raider-piece');
      piece.dataset.kind=id;
      add(piece,boardUI.raiderIcon(id),raids.filter(r=>r.def===id).length,D.raiders[id].name);
    }
    return pieces;
  }

  // Compute the free space once per possible row, in unzoomed map coordinates.
  function planFleet({el,ships}){
    const rect=el.getBoundingClientRect(),w=rect.width/scale,h=rect.height/scale;
    const tip=parseFloat(el.style.getPropertyValue('--tip'));
    function bounds(node){
      const b=node.getBoundingClientRect();
      return {x:(b.left-rect.left)/scale,r:(b.right-rect.left)/scale,
        y:(b.top-rect.top)/scale,b:(b.bottom-rect.top)/scale};
    }
    const obstacles=all(el,'.ae-dot,.ae-center,.ae-top-moon,.ae-instant,.tile-development-plan,.tile-number').map(bounds);
    const rows=[];
    for(let y=bounds(el.querySelector('.face')).b+.5;y+12<h;y++){
      const inset=Math.max(2,w/2*(1-(h-y-12)/tip)+1);
      let spans=[[inset,w-inset]];
      for(const mark of obstacles){
        if(mark.b<=y-.25||mark.y>=y+12.25)continue;
        spans=spans.flatMap(([a,b])=>[[a,Math.min(b,mark.x-.25)],[Math.max(a,mark.r+.25),b]])
          .filter(([a,b])=>b-a>=9);
      }
      rows.push({spans,y});
    }

    // Keep pairs together. Prefer full-size icons near the lower center of the tile.
    function arrange(pieces,size){
      const widths=pieces.map(piece=>{
        const n=Number(piece.dataset.count);
        return n===1?size:n===2?2*size+1:n>=3?size+8:piece.textContent.length*7;
      });
      let best, cost=Infinity;
      for(let i=0;i<rows.length;i++){
        const slots=[];
        for(let j=i;j<rows.length&&slots.length<pieces.length;j+=13){
          const {spans,y}=rows[j];
          for(const [a,b] of spans){
            const start=slots.length;
            let length=0;
            while(slots.length<pieces.length){
              const width=widths[slots.length],x=length+(length?2:0);
              if(x+width>b-a)break;
              slots.push({x,y,width,piece:pieces[slots.length]});
              length=x+width;
            }
            const left=Math.max(a,Math.min((w-length)/2,b-length));
            for(let k=start;k<slots.length;k++)slots[k].x+=left;
          }
        }
        if(slots.length!==pieces.length)continue;
        const score=slots.reduce((sum,s)=>sum+Math.abs(s.y+6-h*.62)+Math.abs(s.x+s.width/2-w/2)*.35,0);
        if(score<cost){best=slots;cost=score}
      }
      return best;
    }
    for(const size of [12,11,10,9]){
      const slots=arrange(ships,size);
      if(slots)return slots;
    }
    // Preserve the raider link to the key where possible. A tap lists the entire fleet.
    const raids=ships.filter(s=>s.classList.contains('raider-piece')).length;
    for(let n=2;n<=ships.length;n++){
      const visible=ships.slice(),at=Math.max(0,ships.length-n-raids);
      const hidden=visible.splice(at,n);
      const more=group('ae-more','+'+n);
      more.title=hidden.map(b=>b.title).join(' · ');
      visible.splice(at,0,more);
      const slots=arrange(visible,10);
      if(slots)return slots;
    }
    return arrange([group('ae-more','+')],9)||[];
  }
  function drawFleet({fleetBox},slots){
    fleetBox.replaceChildren(...slots.map(({x,y,width,piece})=>{
      Object.assign(piece.style,{left:x+'px',top:y+'px',width:width+'px'});
      return piece;
    }));
  }
  function prepare(el,tile){
    const one=q=>el.querySelector(q);
    const name=one('.region-name'),number=one('.tile-number');
    name.textContent=name.lastChild.textContent.trim();
    const band=group('ae-band');
    band.setAttribute('aria-hidden','true');
    const leaders=all(el,'.leader-piece');
    for(const row of leaders){
      const count=tile.leaders[row.dataset.player];
      row.replaceChildren();
      for(let i=0;i<count;i++)row.append(group('ae-dot'));
    }
    if(leaders.length)band.append(group('ae-leaders',...leaders));

    const building=one('.planet-building'),bonus=one('.tile-bonus-resources');
    if(building){
      if(tile.development)el.style.setProperty('--owner',building.style.getPropertyValue('--piece'));
      if(tile.damage)building.innerHTML=boardUI.developmentIcon(tile.development?.track||E.tileDef(tile).track);
    }
    if(bonus){
      const items=Object.entries(tile.bonus).filter(([,n])=>n>0);
      const [type,n]=items[0];
      const item=group('tile-bonus-item',rewardIcon(type));
      if(n>1)item.append(group('ae-count',n));
      bonus.replaceChildren(items.length>1?group('ae-more','+'+items.length):item);
    }
    if(building&&!tile.development)band.append(building);
    const center=[tile.development&&building,tile.damage?group('tile-damage','⚠'):null,bonus].filter(Boolean);
    if(center.length)band.append(group('ae-center',...center));
    if(tile.moons.length)band.append(moonReward(tile.moons[0]));
    else if(tile.kind==='planet'){
      const resource=E.tileDef(tile).resource;
      if(resource){
        const reward=group('ae-instant',group('ae-instant-label','즉시'),rewardIcon(resource));
        reward.title='발사 즉시 '+L[resource]+' 1개';
        band.append(reward);
      }
    }

    const ships=fleet(tile);
    const fleetBox=group('ae-ships');
    if(ships.length)band.append(fleetBox);
    el.replaceChildren(one('.face'),band,number);
    return {el,ships,fleetBox,empty:tile.kind==='empty'};
  }
  function mount(board,tiles){
    if(!observer){gestures(board);observer=new ResizeObserver(fit);observer.observe(board);}
    map=board.querySelector('.starmap');rows=[];
    const cells=all(map,'[data-region]');
    tiles.forEach((tile,i)=>(rows[tile.r]??=[]).push(prepare(cells[i],tile)));
    fit();
  }
  mount.legend=legend;
  return mount;
}
