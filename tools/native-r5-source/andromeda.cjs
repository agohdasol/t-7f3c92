// Mobile rendering only. Reuse the game's native pieces, actions and tile inspector.
module.exports=function prepareMap(info,replace){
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
    const room=map.clientHeight-2;
    // The shared tips overlap, but the flat bands containing the counters do not.
    const cells=rows.map(row=>row.every(c=>c.empty)?44:Math.max(72,...row.map(c=>c.height)));
    const sum=()=>cells.reduce((a,b)=>a+b,0);
    const active=cells.filter(h=>h>44).length;
    const extra=Math.min(16,Math.max(0,(room-sum()+17*(cells.length-1))/Math.max(1,active)));
    for(let i=0;i<cells.length;i++)if(cells[i]>44)cells[i]+=extra;
    const tip=Math.max(14,Math.min(21,(sum()-room)/(cells.length-1)));
    const gap=Math.max(0,sum()-tip*(cells.length-1)-room);
    if(gap&&active){
      for(let i=0;i<cells.length;i++)if(cells[i]>44)cells[i]=Math.max(44,cells[i]-gap/active);
    }
    const total=sum()-tip*(cells.length-1);
    let top=(map.clientHeight-total)/2;
    rows.forEach((row,r)=>{
      const h=cells[r];
      for(const {el,lines} of row){
        el.style.top=(top+h/2)+'px';el.style.height=h+'px';
        el.style.setProperty('--tip',Math.min(tip,h*.47)+'px');
        el.style.setProperty('--step',Math.max(14,Math.min(17,(h-29)/(lines+1)))+'px');
      }
      top+=h-tip;
    });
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

  function prepare(el,tile){
    const one=q=>el.querySelector(q);
    if(tile.kind==='empty')return {el,empty:true,lines:0,height:44};
    const building=one('.planet-building'),moon=one('.moon-stack'),bonus=one('.tile-bonus-resources');
    if(building){
      if(tile.development)el.style.setProperty('--owner',building.style.getPropertyValue('--piece'));
      if(tile.damage)building.innerHTML=boardUI.developmentIcon(tile.development?.track||E.tileDef(tile).track);
    }
    const leaders=all(el,'.leader-piece'),ships=all(el,'.fleet-piece,.raider-piece');
    // Draw the same silhouettes at a constant 12px instead of relying on glyph metrics.
    const shapes={'▪':'M1 1H11V11H1Z','▴':'M6 0 12 11H0Z','✦':'M6 0Q7 5 12 6Q7 7 6 12Q5 7 0 6Q5 5 6 0','▰':'M3 2H12L9 10H0Z'};
    for(const mark of all(el,'.fleet-mark')){
      const path=shapes[mark.textContent];
      if(path)mark.innerHTML='<svg viewBox="0 0 12 12" aria-hidden="true"><path fill="currentColor" d="'+path+'"/></svg>';
    }
    const damage=tile.damage?document.createElement('span'):null;
    if(damage){damage.className='tile-damage';damage.textContent='⚠';}
    const bands=[];
    function line(...pieces){
      const nodes=pieces.filter(Boolean);
      if(!nodes.length)return;
      const row=document.createElement('span');
      row.className='ae-band';row.setAttribute('aria-hidden','true');
      row.append(...nodes);bands.push(row);
    }
    line(leaders.shift(),building,moon||(!building&&bonus));
    while(leaders.length)line(leaders.shift(),ships.shift());
    line(damage,moon||building?bonus:null);
    while(ships.length)line(ships.shift(),ships.shift());
    el.replaceChildren(one('.face'),...bands);
    el.dataset.bands=bands.length;
    return {el,lines:bands.length,height:42+15*bands.length};
  }
  return (board,tiles)=>{
    if(!observer){gestures(board);observer=new ResizeObserver(fit);observer.observe(board);}
    map=board.querySelector('.starmap');rows=[];
    const cells=all(map,'[data-region]');
    tiles.forEach((tile,i)=>(rows[tile.r]??=[]).push(prepare(cells[i],tile)));
    fit();
  };
}
