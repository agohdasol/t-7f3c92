// Mobile rendering only. Reuse the game's native pieces, actions and tile inspector.
module.exports=function prepareMap(info,replace){
  info.key='윗줄은 타일 번호와 이름입니다. 타일을 누르면 전체 이름, 함선 종류와 행동을 볼 수 있습니다. 두 손가락으로 확대·축소합니다.|둥근 색 칩 = 지도자 수 · 각진 색 칩 = 함선 수. 칩 색은 플레이어를 나타냅니다. 빨간 테두리는 약탈자 함선입니다.|반달은 남은 위성, 겹원은 추가 크레딧입니다. ⚠ 표시는 손상, +숫자는 더 있는 항목의 수입니다.|빈 시설은 건설 가능한 시설입니다. 지은 시설과 타일 테두리는 소유자 색이며 노란색은 선택 또는 전투 위치입니다.';
  replace('tile.q + tile.r / 2 + 0.51','tile.q + tile.r / 2 + 0.5');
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
    const labels=[];
    for(const row of rows){
      const h=row.every(c=>c.empty)?44:height;
      for(const {el,empty,name} of row){
        el.style.top=(top+h/2)+'px';el.style.height=h+'px';
        el.style.setProperty('--tip',tip+'px');
        if(empty)continue;
        el.classList.remove('ae-wrap');
        el.classList.toggle('ae-tight',height<70);
        // With the sheet open, reserve the number even if only one title line fits.
        if(height>=70||!el.querySelector('.ae-column>:nth-child(2),.ae-chips>:nth-child(3)'))labels.push(name.lastChild);
      }
      top+=h-tip;
    }
    const wrap=labels.filter(label=>label.scrollWidth>label.clientWidth);
    for(const label of wrap)label.closest('.hex').classList.add('ae-wrap');
    position();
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

  const moonIcon='<svg viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="5" fill="none" stroke="currentColor"/><path fill="currentColor" d="M6 1a5 5 0 0 0 0 10Z"/></svg>';
  const creditIcon='<svg viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="5" fill="none" stroke="currentColor"/><circle cx="6" cy="6" r="3" fill="currentColor"/></svg>';
  function group(cls,...nodes){
    const span=document.createElement('span');
    span.className=cls;span.append(...nodes);
    return span;
  }
  function chips(type,pieces,capacity){
    // Keep raiders last even when several fleets must share a summary chip.
    if(pieces.length>capacity){
      const raid=pieces.at(-1).classList.contains('raider-piece')?pieces.pop():null;
      const hidden=pieces.splice(capacity-1-Number(!!raid));
      const extra=group('ae-more','+'+hidden.length);
      extra.title=hidden.map(b=>b.title).join(' · ');
      pieces.push(extra);
      if(raid)pieces.push(raid);
    }
    return group('ae-chips '+type,...pieces);
  }
  function prepare(el,tile){
    const one=q=>el.querySelector(q);
    const name=one('.region-name'),number=one('.tile-number');
    const label=group('ae-name',name.lastChild.textContent.trim());
    name.replaceChildren(number,label);
    if(tile.kind==='empty')return {el,empty:true};
    const building=one('.planet-building'),moon=one('.moon-stack'),bonus=one('.tile-bonus-resources');
    if(building){
      if(tile.development)el.style.setProperty('--owner',building.style.getPropertyValue('--piece'));
      if(tile.damage)building.innerHTML=boardUI.developmentIcon(tile.development?.track||E.tileDef(tile).track);
    }
    if(moon){
      moon.innerHTML=moonIcon+'<b>'+tile.moons.length+'</b>';
      moon.title='남은 위성 '+tile.moons.length+'개';
    }
    const bonusCount=all(el,'.tile-bonus-item').length;
    if(bonus){
      // The extra credit on a nebula is independent of the moon stack.
      const items=all(bonus,'.tile-bonus-item'),credit=one('.ae-resource-credit');
      if(credit)credit.innerHTML=creditIcon;
      if(items.length>1)bonus.replaceChildren(group('ae-more','+'+bonusCount));
      else bonus.replaceChildren(...items);
    }
    const leaders=all(el,'.leader-piece'),ships=all(el,'.fleet-piece,.raider-piece');
    for(const piece of [...leaders,...ships]){
      if(!piece.classList.contains('raider-piece'))piece.replaceChildren(piece.querySelector('b'));
    }
    const left=group('ae-column'),right=group('ae-column');
    const damage=tile.damage?group('tile-damage','⚠'):null;
    if(building||damage)right.append(group('ae-facility',...[building,damage].filter(Boolean)));
    if(moon)right.append(moon);
    if(bonus){
      if(right.childElementCount<2)right.append(bonus);
      else if(!leaders.length||!ships.length)left.append(bonus);
      else{
        const extra=group('ae-more','+'+(bonusCount+Number(!!(damage&&building))));
        if(damage&&building)damage.remove();
        extra.title=bonus.title;
        right.firstChild.append(extra);
      }
    }

    // Two 14px rows per column. Share one row per group if both columns are busy.
    const separate=leaders.length&&ships.length&&right.childElementCount<2;
    if(leaders.length){
      const rows=2-left.childElementCount-Number(!!ships.length&&!separate);
      left.prepend(chips('ae-leaders',leaders,2*rows));
    }
    if(ships.length){
      const side=separate?right:left;
      side.append(chips('ae-ships',ships,2*(2-side.childElementCount)));
    }
    const band=group('ae-band',...[left,right].filter(c=>c.childElementCount));
    band.setAttribute('aria-hidden','true');
    el.replaceChildren(one('.face'),band);
    return {el,name};
  }
  return (board,tiles)=>{
    if(!observer){gestures(board);observer=new ResizeObserver(fit);observer.observe(board);}
    map=board.querySelector('.starmap');rows=[];
    const cells=all(map,'[data-region]');
    tiles.forEach((tile,i)=>(rows[tile.r]??=[]).push(prepare(cells[i],tile)));
    fit();
  };
}
