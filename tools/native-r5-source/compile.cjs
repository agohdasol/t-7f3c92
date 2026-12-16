// Generate stand-alone native revisions. No shared layout, network requests or boot dependency.
const fs=require('node:fs'),path=require('node:path');
process.chdir(path.join(__dirname,'../..'));
const dir='assets/2026-12-14-native-r52/';
const pilots='assets/2026-12-14-native-r53/';
const signals='assets/2026-12-14-native-r54/';
const games=require('./games.json');
function install(games,id,info,css,apply,extra){
  // Some offline game-state tools only create window.SOLO_GAMES when extracting the engine.
  if(typeof location==='undefined'||typeof URLSearchParams==='undefined'||typeof matchMedia!=='function')return;
  if(new URLSearchParams(location.search).get('ui')==='before')return;
  let doc=games[id];
  const patches=matchMedia('(max-width:760px)').matches?info.replace:info.replace?.slice(info.sharedFrom??Infinity);
  for(const [from,to] of patches||[]){
    if(!doc.includes(from))throw Error(id+' map layout changed');
    doc=doc.replace(from,()=>to);
  }
  games[id]=doc.replace('</head>',()=>'<style>'+css+'</style></head>')
    .replace('</body>',()=>'<script>('+apply.toString()+')('+JSON.stringify(info)+');('+extra.toString()+')('+JSON.stringify(id)+');</script></body>');
}
fs.mkdirSync(dir,{recursive:true});
fs.mkdirSync(pilots,{recursive:true});
fs.mkdirSync(signals,{recursive:true});
let index=fs.readFileSync('index.html','utf8');
for(const [id,{source,style='',...info}]of Object.entries(games)){
  if(process.argv.includes("--only=johncompany")&&id!=="johncompany")continue;
  const original=fs.readFileSync(source,'utf8');
  const pilot=['shackleton','seti'].includes(id);
  let css=fs.readFileSync(path.join(__dirname,'mobile.css'),'utf8').replaceAll('BOARD',info.board||'#board')+'\n@media(max-width:760px){\n'+style.replaceAll('body.native-peek','body:is(.native-peek,.overview-peek)')+'\n'+(require('./review.cjs').styles[id]||'')+['pilots.css','compact.css'].map(n=>fs.readFileSync(path.join(__dirname,n),'utf8')).join('\n')+'\n}';
  require('./review.cjs').prepare(id,info);
  if(id==='andromedasedge')css+='\n'+fs.readFileSync(path.join(__dirname,'andromeda.css'),'utf8');
  if(pilot||['worldorder','redcathedral','nippon','tkid','stupormundi'].includes(id))css+='\n'+fs.readFileSync(path.join(__dirname,id+'.css'),'utf8');
  const decision=path.join(__dirname,'decisions',id+'.css');
  if(fs.existsSync(decision))css+='\n@media(max-width:760px){\n'+fs.readFileSync(decision,'utf8')+'\n}';
  const file=(id==='seti'?signals:pilot?pilots:dir)+id+'.js';
  if(pilot)index=index.replaceAll(dir+id+'.js',file);
  if(id==='seti')index=index.replaceAll(pilots+id+'.js',file);
  let compact=require('./compact.cjs').toString();
  // This game has a native context strip and vote controls, not a grid of proxy actions.
  if(id==='johncompany')compact='()=>{}';
  if(info.compactPreview){
    const at="const line=mk('b','',label);";
    if(!compact.includes(at))throw Error(id+' compact preview insertion');
    compact=compact.replace(at,()=> '[label,detail]=('+info.compactPreview.toString()+')(a,label,detail);'+at);
  }
  fs.writeFileSync(file,original.trimEnd()+'\n;('+install.toString()+')(window.SOLO_GAMES,'+JSON.stringify(id)+','+JSON.stringify(info)+','+JSON.stringify(css)+','+(['seti','shackleton'].includes(id)?'()=>{}':improve.toString())+','+'id=>{('+require('./review.cjs').script(id)+')(id);('+compact+')(id)}'+');\n');
  index=index.replaceAll('assets/2026-12-14-native-r5/'+id+'.js',file).replaceAll(source+(id==='seti'?'?tap=2':''),file);
  if(id==='seti')index=index.replaceAll(file+'"',file+'?rewards=1"');
  if(id==='andromedasedge')index=index.replaceAll(file+'"',file+'?map=1"');
  // A saved game can reopen while the previous market UI is still in the HTTP cache.
  if(id==='stupormundi'||fs.existsSync(decision)){
    const rev=require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex').slice(0,12);
    const tag='<script src="'+file+'?v='+rev+'"></script>';
    index=index.replace(/<script src="([^"?]+)(?:\?[^"]*)?"><\/script>/g,(whole,url)=>url===file?tag:whole);
    if(!index.includes(tag))throw Error('Missing versioned script for '+id);
  }
  if(!index.includes(file))throw Error('Script path missing for '+id);
}
fs.writeFileSync('index.html',index);

// This function is compiled into a game's own document. All state is local to that game.
function improve(info){
  const one=(sel,p=document)=>p.querySelector(sel),many=(sel,p=document)=>Array.from(p.querySelectorAll(sel));
  const mobile=matchMedia('(max-width: 760px)'),body=document.body,dialog=one(info.panel||'#panel');
  const board=()=>one(info.board||'#board');
  let focus=null,scale=1,dx=0,dy=0,start=null,until=0,tick=0;
  function debug(){
    if(new URLSearchParams(parent.location.search).get('debug')!=='viewport')return;
    const box=document.createElement('output');box.style.cssText='position:fixed;top:env(safe-area-inset-top);left:0;font:12px monospace;background:#102335;color:white;pointer-events:none;z-index:99999;padding-bottom:env(safe-area-inset-bottom)';
    body.append(box);
    const size=()=>{const v=window.visualViewport;box.textContent=innerWidth+'×'+innerHeight+' · visible '+Math.round(v?.width||innerWidth)+'×'+Math.round(v?.height||innerHeight)+' · DPR '+devicePixelRatio+' · safe '+getComputedStyle(box).top+'/'+getComputedStyle(box).paddingBottom};
    size();window.addEventListener('resize',size);window.visualViewport?.addEventListener('resize',size);
  }
  debug();
  function button(label,text,fn){
    const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',label);b.textContent=text;
    b.onclick=e=>{e.preventDefault();e.stopPropagation();fn()};return b;
  }
  const legend=document.createElement('dialog');legend.className='board-key';
  function showKey(){
    legend.replaceChildren(button('범례 닫기','닫기',()=>legend.close()));
    const title=document.createElement('h2');title.textContent=info.name+' 범례';legend.append(title);
    for(const line of info.key.split('|')){
      const p=document.createElement('p');p.textContent=line;legend.append(p);
    }
    if(info.layer){const p=document.createElement('p');p.textContent='판을 한 번 눌러 확대하고, 다시 눌러 선택하세요. 판을 밀어 이동하고 전체 버튼으로 돌아옵니다.';legend.append(p)}
    const seats=many(info.seats||'#seats button,.seat[data-seat],.seat[data-person]').filter(n=>n.getClientRects().length);
    if(seats.length){
      for(const [i,seat] of seats.entries()){
        const css=getComputedStyle(seat),p=document.createElement('p'),color=css.getPropertyValue('--seat')||css.getPropertyValue('--player')||css.borderTopColor;
        const mark=document.createElement('span');mark.style.color=color;mark.textContent='■ '+(i+1)+' ';
        p.append(mark,one('strong,b,.name',seat)?.innerText||seat.innerText.split('\n')[0]);legend.append(p);
      }
    }
    if(!legend.isConnected)body.append(legend);legend.showModal();
  }
  const key=button('판 범례','?',showKey);key.className='native-key';
  const reset=button('판 전체 보기','전체',unzoom);reset.className='native-fit';
  function tools(){
    const nav=one(info.nav);
    if(!nav||!mobile.matches)return;
    if(!nav.contains(key)){nav.append(key);nav.classList.add('key-row')}
    const header=dialog?.matches('.native-sheet[open]')&&one('header',dialog);
    if(scale>1&&header&&!header.contains(reset))header.prepend(reset);
    else if(scale>1&&!header&&!nav.contains(reset))nav.insertBefore(reset,key);
    else if(scale<=1&&reset.isConnected)reset.remove();
  }
  // Personal boards keep their original contents, player picker and all event handlers.
  let request=false,grip=null;
  function sync(){
    const peek=dialog?.open&&dialog.classList.contains('native-sheet')&&mobile.matches;
    body.classList.toggle('native-peek',!!peek);
    if(!dialog?.open)dialog?.classList.remove('native-sheet','raised');
    schedule();
  }
  if(dialog){
    const modal=dialog.showModal.bind(dialog);
    dialog.showModal=function(){
      if(!mobile.matches||!request||dialog.matches(":modal"))return modal();
      dialog.classList.add('native-sheet');dialog.classList.remove('raised');
      dialog.show();sync();
      const content=one('#panel-content,#mobile-panel-content',dialog);if(content)content.scrollTop=0;
    };
    dialog.addEventListener('close',sync);
    window.addEventListener('pointerdown',e=>{
      if(!dialog.contains(e.target))return;
      if(!dialog.matches('.native-sheet')||!e.target.closest('header')||e.target.closest('button,input,a'))return;
      grip=e.clientY;dialog.setPointerCapture(e.pointerId);
    },true);
    dialog.addEventListener('pointerup',e=>{
      if(grip===null)return;
      if(Math.abs(grip-e.clientY)>25)dialog.classList.toggle('raised',grip>e.clientY);
      grip=null;
    });
    dialog.addEventListener('pointercancel',()=>grip=null);
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&dialog.open&&dialog.matches('.native-sheet')&&!one('dialog:modal'))one('[data-close],header button',dialog)?.click()});
  }
  function clearLayer(){
    if(!focus)return;
    focus.layer.style.removeProperty('transform');focus.layer.style.removeProperty('transform-origin');
    focus.layer.classList.remove('native-detail');focus.clip.classList.remove('native-window');
    focus=null;scale=1;dx=dy=0;body.classList.remove('r51-detail');
  }
  function unzoom(){clearLayer();tools();schedule()}
  function move(){
    if(!focus)return;
    const {layer,clip}=focus,r=clip.getBoundingClientRect();
    const limitX=Math.max(0,(scale*focus.w-r.width)/2+16),limitY=Math.max(0,(scale*focus.h-r.height)/2+16);
    dx=Math.min(limitX,Math.max(-limitX,dx));dy=Math.min(limitY,Math.max(-limitY,dy));
    layer.style.setProperty('transform','translate('+dx+'px,'+dy+'px) scale('+scale+')','important');
  }
  function magnify(layer,x,y){
    const clip=layer.parentElement,r=layer.getBoundingClientRect();
    clearLayer();scale=info.zoom||2.5;focus={layer,clip,w:r.width,h:r.height};clip.classList.add('native-window');layer.classList.add('native-detail');
    layer.style.setProperty('transform-origin','center center','important');
    dx=(r.left+r.width/2-x)*scale;dy=(r.top+r.height/2-y)*scale;
    body.classList.add('r51-detail');move();tools();schedule();
  }
  // Delegate pointer events without replacing the game's own SVG, map controls or card actions.
  window.addEventListener('click',e=>{
    if(!mobile.matches)return;
    const target=e.target;
    if(target.closest('.native-key,.native-fit')){
      e.stopImmediatePropagation();e.preventDefault();
      if(target.closest('.native-key'))showKey();else unzoom();
      return;
    }
    const area=info.layer&&target.closest(info.layer);
    if(area&&Date.now()<until){e.stopImmediatePropagation();e.preventDefault();return}
    if(area&&e.detail!==0&&area!==focus?.layer&&!target.closest('.native-key,.native-fit,[data-zoom]')){
      e.stopImmediatePropagation();e.preventDefault();magnify(area,e.clientX,e.clientY);return;
    }
    if(target.closest('.native-key,.native-fit,.board-key'))return;
    const personal=target.closest(info.personal),inside=board()?.contains(target);
    if(dialog?.open&&dialog.matches('.native-sheet')&&!dialog.contains(target)&&inside){
      dialog.classList.remove('raised');
    }
    request=!!personal||!!target.closest(info.inspect||'[data-r5-inspect]')||!!(inside&&focus);
    setTimeout(()=>{request=false;sync()},0);
  },true);
  window.addEventListener('pointerdown',e=>{
    if(!focus?.layer.contains(e.target))return;
    start={x:e.clientX,y:e.clientY,dx,dy};
  },true);
  window.addEventListener('pointermove',e=>{
    if(!start||!focus)return;
    const x=e.clientX-start.x,y=e.clientY-start.y;
    if(Math.hypot(x,y)<7)return;
    e.stopImmediatePropagation();if(e.cancelable)e.preventDefault();
    until=Date.now()+260;dx=start.dx+x;dy=start.dy+y;move();
  },{capture:true,passive:false});
  for(const type of ['pointerup','pointercancel'])window.addEventListener(type,()=>start=null,true);
  // Fit the actual SVG labels in screen pixels. Defer crowded secondary annotations to the detail scale.
  function labels(svg){
    const texts=many('text',svg).filter(t=>!t.closest('defs,clipPath,mask'));
    const placed=[],items=[];
    for(const t of texts){
      if(!t.textContent.trim()||!t.getClientRects().length)continue;
      const m=t.getScreenCTM();if(!m)continue;
      const k=Math.hypot(m.c,m.d);if(!k)continue;
      const s=t.textContent.trim();
      if(t.closest('[data-r51-symbol]'))continue;
      if(t.closest('.unit-overlay')&&scale>1){t.style.visibility='visible';t.style.removeProperty('font-size');continue}
      const decoration=info.decor&&new RegExp(info.decor,'i').test(s);
      if(decoration){t.style.visibility='hidden';continue}
      if(!t.dataset.screenFont)t.dataset.screenFont=parseFloat(getComputedStyle(t).fontSize);
      const old=+t.dataset.screenFont,px=old*k;
      const primary=/[가-힣]/.test(s)||/name|title|region/i.test(t.getAttribute('class')||'');
      const secondary=info.secondary&&new RegExp(info.secondary).test(s);
      const overview=info.coarse&&t.closest(info.coarse);
      const omit=overview?!t.matches('.map-label'):(px<5&&!primary&&!t.matches('[data-unit-squad]')||secondary||t.matches('.unit-name'))&&scale===1;
      t.style.visibility=omit?'hidden':'visible';
      if(omit)continue;
      t.style.setProperty('font-size',Math.max(old,12.25/k)+'px','important');
      items.push({t,rank:(primary?100:0)+px});
    }
    items.sort((a,b)=>b.rank-a.rank);
    for(const {t}of items){
      const b=t.getBoundingClientRect();
      if(placed.some(p=>b.x<p.right+1&&b.right+1>p.x&&b.y<p.bottom-.5&&b.bottom-.5>p.y))t.style.visibility='hidden';
      else placed.push(b);
    }
  }
  function readable(){
    const w=document.createTreeWalker(body,NodeFilter.SHOW_TEXT);
    const small=new Set();
    while(w.nextNode()){
      const t=w.currentNode,p=t.parentElement;
      if(!p||p instanceof SVGElement||!t.textContent.trim()||p.matches('script,style,option')||!p.getClientRects().length)continue;
      if(info.layer&&p.closest(info.layer)&&info.compact)continue;
      const size=parseFloat(getComputedStyle(p).fontSize);
      if(size>0&&size<11.99)small.add(p);
    }
    for(const el of small)el.classList.add('native-readable');
  }
  function adjust(){
    tick=0;
    if(mobile.matches)window.reviewBoard?.();
    if(!mobile.matches){clearLayer();key.remove();reset.remove();
      many('[data-fit-tab]').forEach(t=>{t.setAttribute('role','button');if(t.dataset.fitTab)t.setAttribute('tabindex',t.dataset.fitTab);delete t.dataset.fitTab});
      if(info.layer)many(info.layer).filter(t=>t.getAttribute('aria-label')==='판 확대').forEach(t=>{t.removeAttribute('role');t.removeAttribute('tabindex');t.removeAttribute('aria-label')});
      many('.native-readable').forEach(el=>el.classList.remove('native-readable'));
      many('[data-screen-font]').forEach(t=>{t.style.removeProperty('font-size');t.style.removeProperty('visibility');delete t.dataset.screenFont});return}
    if(focus&&!focus.layer.isConnected)clearLayer();
    tools();readable();
    if(info.svg)many(info.svg).forEach(labels);
    if(info.occupant)for(const piece of many(info.occupant))piece.closest('.hex').style.setProperty('--occupant',piece.style.getPropertyValue('--piece'));
    if(info.coarse)for(const viewport of many(info.coarse)){
      for(const rect of many('[data-basin] rect.basin-hit,[data-source] rect',viewport)){
        const u=44/rect.getScreenCTM().d;
        if(rect.hasAttribute('data-fit-box'))continue;
        rect.dataset.fitBox='true';
        const h=+rect.getAttribute('height'),y=+rect.getAttribute('y');
        if(h<u){
          if(rect.closest('[data-source]')){
            const hit=document.createElementNS('http://www.w3.org/2000/svg','rect');
            for(const name of ['x','width'])hit.setAttribute(name,rect.getAttribute(name));
            hit.setAttribute('y',0);hit.setAttribute('height',Math.ceil(u));hit.setAttribute('fill','transparent');hit.dataset.fitBox='true';rect.parentNode.prepend(hit);
          }else{rect.setAttribute('height',Math.ceil(u));rect.setAttribute('y',y-(u-h)/2)}
        }
      }
      // Coarse maps use the whole basin as the zoom button. Sites are actionable after zoom.
      for(const child of many('[role=button]:not([data-basin],[data-source])',viewport)){
        child.removeAttribute('role');child.removeAttribute('tabindex');
      }
    }
    if(info.layer)for(const layer of many(info.layer)){
      if(!layer.matches('.native-detail')){
        if(layer instanceof SVGElement){
          layer.setAttribute('role','button');layer.setAttribute('tabindex',0);layer.setAttribute('aria-label','판 확대');
          layer.onkeydown=e=>{if(e.target===layer&&['Enter',' '].includes(e.key)){
            const r=layer.getBoundingClientRect();magnify(layer,r.x+r.width/2,r.y+r.height/2);e.preventDefault();
          }};
          for(const node of many('[role=button]',layer)){
            node.dataset.fitTab=node.getAttribute('tabindex')||'';
            node.removeAttribute('role');node.removeAttribute('tabindex');
          }
        }
      }else if(layer instanceof SVGElement){
        layer.removeAttribute('role');layer.removeAttribute('tabindex');layer.removeAttribute('aria-label');
        for(const node of many('[data-fit-tab]',layer)){
          node.setAttribute('role','button');if(node.dataset.fitTab)node.setAttribute('tabindex',node.dataset.fitTab);delete node.dataset.fitTab;
        }
      }
    }
  }
  window.nativeMap={magnify,unzoom,schedule};
  function schedule(){if(!tick)tick=requestAnimationFrame(adjust)}
  new MutationObserver(schedule).observe(body,{childList:true,subtree:true,attributes:true,attributeFilter:['open','hidden']});
  window.addEventListener('resize',schedule);
  if(window.ResizeObserver){const ro=new ResizeObserver(schedule);if(board())ro.observe(board());
    if(info.svg)new MutationObserver(()=>many(info.svg).forEach(s=>ro.observe(s))).observe(body,{childList:true,subtree:true});
    if(info.svg)many(info.svg).forEach(s=>ro.observe(s));}
  document.addEventListener('transitionend',schedule);schedule();
}
