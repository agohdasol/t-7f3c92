function r4Clean(s){
 return String(s??'').replace(/\bid p\d+-\d+/gi,'피라미드 타일').replace(/\b[a-z]+ (op|res|color|side)(?: \+ [\w-]+ (op|res|color|side|n))*/gi,'칸 효과').replace(/\b(undefined|NaN|null)\b/g,'–').replace(/[\w]+_(?:before|after|fork)\b/g,'경유지');
}
function r4Arrange(container){
 const texts=[...container.querySelectorAll('svg text')];
 const seen=[];
 for(const t of texts){
  const r=t.getBoundingClientRect();if(!r.width||!r.height)continue;
  if(seen.some(b=>r.left<b.right&&r.right>b.left&&r.top<b.bottom&&r.bottom>b.top))t.style.visibility='hidden';else seen.push(r);
 }
}
function r4Intersect(a,b){return Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top))}
function r4Pieces(board){
 return [...board.querySelectorAll('svg.six-icon,use,image,.six-meeple,.piece,.pawn,.worker,.unit,.token,.r4-token,circle:not(.six-hit),rect:not(.six-hit)')].filter(e=>{
 const r=e.getBoundingClientRect();return r.width>=6&&r.width<=38&&r.height>=6&&r.height<=38&&!e.closest('defs')&&!e.matches('[fill="none"],[fill="transparent"],.six-available,.r4-base');
 });
}
function r4BoardLabels(ctx,board,selected,small){
 const {s,C,profile,D,E,viewer:v}=ctx,id=profile.id;
 const ns='http://www.w3.org/2000/svg',doc=board.ownerDocument;
 if(!board.querySelector('.six-scene-layer'))return;
 const layer=board.querySelector('.six-scene-layer'),groups=[...layer.querySelectorAll('[data-ui-target]')];
 const symbol=(parent,tag,attrs,str)=>{const el=doc.createElementNS(ns,tag);for(const [k,val] of Object.entries(attrs))el.setAttribute(k,val);if(str!=null)el.textContent=str;parent.append(el);return el};
 const label=(parent,x,y,str)=>symbol(parent,'text',{x,y,'text-anchor':'middle',class:'r4-label','pointer-events':'none'},str);
 if(!layer.hasAttribute('data-marked')){
  layer.dataset.marked='true';
  if(id==='marcopolo')layer.querySelectorAll('rect.node').forEach(t=>t.classList.add('r4-base'));
  layer.querySelectorAll('svg.six-icon').forEach(t=>{t.setAttribute('width','18');t.setAttribute('height','18')});
  const planets=id==='gaia'?new Map(E.hexes(s).map(h=>[h.coordinates,h])):null;
  for(const group of groups){
   const key=group.dataset.uiTarget,m=ctx.models.get(key);if(!m)continue;
   if(selected===key)group.classList.add('r4-picked');
   if(id==='shackleton'){
    if(m.kind==='row'){group.querySelectorAll('text').forEach(t=>t.remove());const occ=s.crater[m.ref];
     if(occ){label(group,m.x,m.y+13,(D.rows.findIndex(row=>row.id===m.ref)+1)+'줄');label(group,m.x,m.y-7,r4Player(ctx,occ.owner))}
    }
    if(m.kind==='sector'){
     group.querySelectorAll('text').forEach(t=>t.remove());const buildings=s.sectors[m.ref]?.structures||[];
     const name=b=>b.id.startsWith('dome')?'돔':b.id.startsWith('workshop')?'작업장':sixFind(D.structures,b.id)?.name||'시설';
     buildings.forEach((b,j)=>label(group,m.x,m.y-7+(j-(buildings.length-1)/2)*17,name(b)+' '+sixShapes[b.owner]+r4Player(ctx,b.owner)+' '+b.size));
    }
   }
   if(id==='seti'&&m.kind==='planet'){
    const txt=group.querySelector('text');if(txt){
     const theta=Math.atan2(m.y-ctx.h/2,m.x-ctx.w/2),x=m.x+Math.cos(theta)*30,y=m.y+Math.sin(theta)*25;
     symbol(group,'path',{d:'M'+m.x+' '+m.y+'L'+x+' '+y,stroke:'var(--board-ink)','stroke-width':1.5,'pointer-events':'none'});
     txt.setAttribute('x',x);txt.setAttribute('y',y+4);txt.classList.add('always','r4-label');group.append(txt);
    }
   }
   if(id==='seti'&&m.kind==='probe'&&s.players[v].probes.some(b=>b.id===m.ref)){
    symbol(group,'circle',{cx:m.x,cy:m.y,r:11,fill:'none',stroke:'#ffca55','stroke-width':3});
    group.querySelectorAll('text').forEach(t=>t.remove());label(group,m.x,m.y-14,'나');
   }
   if(id==='cm'&&key.startsWith('board:data-territory=')){
    const n=s.territories.findIndex(t=>key.endsWith('='+t.id));if(n>=0){
     const t=s.territories[n],labels=group.querySelectorAll('text');let first=true,j=0;
     if(!labels.length){
       label(layer,m.x,m.y-10,'영지 '+(n+1));
       label(layer,m.x,m.y+17,t.cubes.map((v,j)=>v?['적','청','녹','황','분홍'][j]+v:'').filter(Boolean).join(' ')||'빈 영지');
     }
     for(const l of labels){
      if(first){l.textContent='영지 '+(n+1);first=false}
      else if(/TERRITORY/.test(l.textContent))l.remove();
      else if(/^\d+$/.test(l.textContent)){l.textContent=['적','청','녹','황','분홍'][j]+t.cubes[j++];if(j>5)l.remove()}
     }
    }
   }
   if(id==='gaia'&&key.includes('data-hex=')){
    const h=planets.get(key.split('=')[1]);if(!h||!h.planet||h.planet==='e')continue;
    const name=String(m.title).split(' ')[0];group.querySelectorAll('text').forEach(t=>{if(/^\d+[A-Z]/.test(t.textContent))t.remove()});
    if(m.x!=null){const glyph=label(layer,m.x,m.y+4,name.slice(0,1));glyph.classList.add('r4-planet');glyph.dataset.hex=key;}
   }
  }
  if(id==='gaia'){
   // The patterned planet is the background of the type glyph. Structures remain separate obstacles.
   layer.querySelectorAll('circle.planet,g[fill="none"]>circle:not([fill])').forEach(c=>c.classList.add('r4-base'));
   for(const c of layer.querySelectorAll('circle.planet')){const z=c.getScreenCTM();if(z&&!small)c.setAttribute('r',Math.max(9,9/Math.hypot(z.a,z.b)))}
  }
  if(id==='cm')layer.querySelectorAll('text:not(.r4-label)').forEach(t=>{if(/^\d|TERRITORY/.test(t.textContent))t.remove()});if(id==='shackleton')label(layer,ctx.w*.5,ctx.h*.165,'크레이터 배치 줄');
 }
 const labs=[...layer.querySelectorAll('text')],seen=[];
 for(const txt of labs){
  const a=txt.closest('[data-ui-target]'),key=a?.dataset.uiTarget||txt.dataset.hex||'',m=ctx.models.get(key);
  if(txt.dataset.shifted){txt.removeAttribute('dx');txt.removeAttribute('dy');delete txt.dataset.shifted}
  const scale=txt.getScreenCTM(),z=Math.hypot(scale?.a,scale?.b);
  txt.classList.remove('r3-lod-collision','r4-skip');
  let str=txt.textContent.trim();
  const owner=str.match(/^([●▲■◆★])(\d*)$/);
  if(owner&&s.players[sixShapes.indexOf(owner[1])])str=owner[1]+r4Player(ctx,sixShapes.indexOf(owner[1]))+(owner[2]?' ×'+owner[2]:'');
  if(id==='marcopolo'&&/^[가-힣]/.test(str))txt.classList.add('r4-label');
  if(id==='seti'&&key.startsWith('star:')&&/신호/.test(str))txt.classList.add('r4-label');if(/…/.test(str)&&m?.title&&m.title.length<20)str=m.title;
  if(/^\d+$/.test(str))str=({andromedasedge:str+'번',redcathedral:'눈 '+str,whitecastle:'눈 '+str,teotihuacan:'힘 '+str,nippon:'영향 '+str,greenwood:str+'칸',worldorder:'영향 '+str,undaunted:'방어 '+str,manila:str+'칸',tkid:str+'개'})[id]||'';
  if(/^\d+[A-Z]\d*$|^\d+-\d+|^[A-Z]\d+$|TERRITORY|EMPEROR|FIVE CLANS|…/.test(str)||id==='tkid'&&/^[A-Z ]+$/.test(str)||id==='sweetlands'&&/^\d+$/.test(txt.textContent))str='';
  txt.dataset.priority=String((selected&&key===selected?100:0)+(txt.classList.contains('r4-label')?30:0)+(str==='지구'?40:0)+(/[가-힣]/.test(str)?10:0)+(!/\d/.test(str)?4:0));
  if(!str||small){txt.classList.add('r4-skip');continue}
  if(str!==txt.textContent)txt.textContent=str;
  if(z)txt.style.setProperty('font-size',12/z+'px','important');
 }
 const blocked=r4Pieces(board).map(e=>e.getBoundingClientRect()),bounds=board.getBoundingClientRect();
 const items=labs.filter(t=>!t.classList.contains('r4-skip')).map(t=>[t,t.getBoundingClientRect()]).sort((a,b)=>b[0].dataset.priority-a[0].dataset.priority);
 for(const [t,r]of items){
  if(!r.width||!r.height)continue;
  const blockedAt=b=>b.left<bounds.left-1||b.right>bounds.right+1||b.top<bounds.top-1||b.bottom>bounds.bottom+1||seen.some(s=>r4Intersect(b,s)>0)||blocked.some(s=>r4Intersect(b,s)>=b.width*b.height*.19);
  if(!blockedAt(r)){seen.push(r);continue}
  let placed=false;
  if((id==='marcopolo'||id==='seti'&&!t.closest('[data-ui-target^="star:"]'))&&t.classList.contains('r4-label')&&r4Intersect(r,bounds)){
   for(const [dx,dy] of [[0,16],[0,-16],[18,0],[-18,0],[23,-12],[-23,12],[0,-27],[0,27]]){
    if(blockedAt({left:r.left+dx,right:r.right+dx,top:r.top+dy,bottom:r.bottom+dy,width:r.width,height:r.height}))continue;
    const shift=new DOMPoint(dx,dy,0,0).matrixTransform(t.getScreenCTM().inverse());
    t.dataset.shifted='1';t.setAttribute('dx',shift.x);t.setAttribute('dy',shift.y);
    const moved=t.getBoundingClientRect();if(!blockedAt(moved)){seen.push(moved);placed=true;break}
   }
  }
  if(!placed)t.classList.add('r4-skip');
 }
}
