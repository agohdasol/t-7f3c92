// Mobile only. Keep the original scripts, game state and action dispatchers intact.
const fs=require('node:fs'),path=require('node:path');
const styles={};
for(const block of fs.readFileSync(path.join(__dirname,'review.css'),'utf8').split('/* game: ').slice(1)){
 const [ids,css]=block.split(' */');
 for(const id of ids.split(' '))styles[id]=(styles[id]||'')+css;
}
function prepare(id,info){
 const replace=(a,b)=>(info.replace??=[]).push([a,b]);
 if(id==='shackleton'){
  replace('const unit=(showAll?Math.min(w,h):w)/484*factor;', 'const unit=Math.max(factor>=2?1.6:0, Math.min(w,h)/492*factor);');
 }
 if(id==='andromedasedge')replace("$('notice-dialog').showModal();","$('notice-dialog').dataset.battleTile=next.kind==='event'?'':next.data.tile;$('notice-dialog').showModal();");
 if(id==='seti'){
  replace('const size=mobile&&portrait?Math.min(port.clientWidth,Math.max(port.clientHeight,Math.min(440,port.clientWidth)))','const size=mobile&&portrait?Math.min(port.clientWidth,port.clientHeight<260?port.clientHeight*1.38:Math.max(0,port.clientHeight-22))');
  replace('태양에서 바깥으로 고리 1~4입니다. 칸의 색은 공전하는 원판을 구분합니다.', '청색 1번 · 황토색 2번 · 보라색 3번은 회전 원판, 남색은 고정판입니다. 태양에서 바깥으로 고리 1~4입니다.');
  replace("const half=sheet==='half',log=", "const overview=$('choice-overview')?.open,half=sheet==='half'||overview,log=");
  replace("$('v-sheet').getBoundingClientRect().top-y-(half?0:44)","(overview?innerHeight*.45:$('v-sheet').getBoundingClientRect().top)-y-(half?0:44)");
  replace('const boxes=[];\n    function keep(', 'const planets=[],boxes=[];\n    function keep(');
  replace('g.replaceChildren(hit,rect);',`g.replaceChildren(hit,rect);
      let ox=0,oy=0;
      if(!detail){
        const length=Math.hypot(x-380,y-380)||1;
        for(let d=0;d<=150;d+=4){
          ox=d*(x-380)/length;oy=d*(y-380)/length;
          if(!planets.some(p=>Math.abs(x+ox-p.x)<(width+p.w)/2+6&&Math.abs(y+oy-p.y)<height+6))break;
        }
        planets.push({x:x+ox,y:y+oy,w:width});
      }
      g.setAttribute('transform','translate('+ox+' '+oy+')');
      if(ox||oy){
        const line=document.createElementNS(svg.namespaceURI,'line');
        set(line,{x1:x-ox,y1:y-oy,x2:x,y2:y,stroke:'#98d9ec','stroke-width':2});g.prepend(line);
      }`);
  replace("const b=n.getBBox();if(!priority", "const b=n.getBBox();if(n.parentNode.hasAttribute('data-v-planet')){const m=n.parentNode.transform.baseVal.getItem(0).matrix;b.x+=m.e;b.y+=m.f}if(!priority");
 }
 if(['cm','tkid','container'].includes(id)){
   const guard="!e.target.closest('#mobile-table,#mobile-panel')||e.target.closest('[data-ai-advice]')";
   replace(guard,guard+"||e.target.closest('.compact-actions,.compact-bar')");
 }
 if(id==='andromedasedge')require('./andromeda.cjs')(info,replace);
 if(id==='worldorder')require('./worldorder.cjs')(info,replace);
 if(id==='nippon')require('./nippon.cjs')(info,replace);
 if(id==='tkid')require('./tkid.cjs')(info,replace);
 if(id==='stupormundi')require('./stupormundi.cjs')(info,replace);
 if(id==='redcathedral')require('./redcathedral.cjs')(info,replace);
 require('./pilots.cjs')(id,info,replace);
 const patch=path.join(__dirname,'decisions',id+'.cjs');
 if(fs.existsSync(patch))require(patch)(info,replace);
}
const handlers={
 tkid(){
   // Keep the sign and number together when the map is fitted to a small screen.
   const svg=one('#mobile-board>svg'),k=svg?.getScreenCTM()?.d;
   if(!k)return;
   const scale=Math.min(1.35,Math.max(1,12.25/(16*k)));
   for(const row of all('.ai-region-deltas',svg)){
     const badges=all('[data-ai-delta]',row),mid=badges.length*16;
     // Lancaster and Northumbria are 97 units apart. Keep each row within 96.
     const sx=badges.length===3?1:scale;
     badges.forEach((badge,i)=>{
       const x=mid+(32*i+16-mid)*sx;
       badge.setAttribute('transform',`translate(${x},${11*(scale-1)}) scale(${sx},${scale})`);
     });
   }
 },
 container(){
   const mini=document.body.matches(':is(.native-peek,.overview-peek):not(.r51-detail)');
   for(const port of all('#mobile-board .mobile-port')){
     if(!/^\d+$/.test(port.dataset.mobileDestination))continue;
     const strips=all('.mobile-stock-strip',port);
     let t=one('.port51',port);
     if(!mini){t?.remove();continue}
     if(!t){
       t=document.createElementNS(port.namespaceURI,'text');
       t.classList.add('port51');t.setAttribute('text-anchor','middle');
       t.setAttribute('x',60);t.setAttribute('y',63);t.dataset.r51Symbol='';
       port.append(t);
     }
     const total=i=>all('[data-stock-count]',strips[i]).reduce((sum,n)=>sum+Number(n.dataset.stockCount),0);
     const label='공장'+total(0)+' 배'+total(2);
     if(t.textContent!==label)t.textContent=label;
     const k=port.getScreenCTM()?.d;
     if(k)t.style.setProperty('font-size',12.1/k+'px','important');
   }
 },
 barcelona(){
   const tab=one('#views [data-view=market]');
   if(tab&&!tab.title){tab.title=tab.textContent;tab.textContent='시설·프로젝트'}
   const svg=one('#board svg');if(!svg||!one('[data-target-kind=node]',svg))return;
   for(const road of all('[data-target-kind=road]:not([data-touch51])',svg)){
     const line=one('line',road);if(!line)continue;
     const {x1,y1,x2,y2}=line;
     const hit=document.createElementNS(svg.namespaceURI,'rect');
     const cx=(x1.baseVal.value+x2.baseVal.value)/2,cy=(y1.baseVal.value+y2.baseVal.value)/2;
     for(const [k,v]of Object.entries({x:cx-18,y:cy-18,width:36,height:36,fill:'transparent'}))hit.setAttribute(k,v);
     road.prepend(hit);road.dataset.touch51='1';
   }
 },
 manila(){
   for(const t of all('#board [data-slot] .zone-name')){
     const short=document.body.matches('.native-peek:not(.r51-detail),.overview-peek:not(.r51-detail)');
     if(!t.dataset.full)t.dataset.full=t.textContent;
     const name=short?t.dataset.full.replace('해적 선장','선장').replace('소형 도선사','소형').replace('대형 도선사','대형'):t.dataset.full;
     if(t.textContent!==name)t.textContent=name;
   }
 },
 redcathedral(){
   const overview=one('#table[data-view=overview]');
   // In overview only the board-sized lens buttons handle input. Preserve the detailed board controls.
   for(const panel of all('#table .board-arena .board-view')){
     for(const el of all('button:not(.board-lens)',panel)){
       if(overview){
         const tile=document.createElement('span');
         for(const a of el.attributes)tile.setAttribute(a.name,a.value);
         tile.setAttribute('inert','');tile.dataset.r51Tile='';tile.append(...el.childNodes);el.replaceWith(tile);
       }
     }
     if(!overview)for(const tile of all('[data-r51-tile]',panel)){
       const el=document.createElement('button');
       for(const a of tile.attributes)if(!['inert','data-r51-tile'].includes(a.name))el.setAttribute(a.name,a.value);
       el.append(...tile.childNodes);tile.replaceWith(el);
     }
   }
   const p=one('#prompt');
   if(p?.textContent.includes('◉'))p.textContent=p.textContent.replace('◉','루블').replace('▤','허가증');
 },
 andromedasedge(){
   const legend=one('.board-key[open]');
   if(legend&&!one('.ae-map-key',legend)){
     const ui=window.AEBoardUI;
     const facilities={civilization:'도시',science:'천문대',industry:'공장',commerce:'우주항',supremacy:'오벨리스크'};
     const badges=Object.entries(facilities).map(([key,name])=>ui.developmentIcon(key)+' '+name);
     legend.insertAdjacentHTML('beforeend','<p class="ae-map-key">'+badges.join('　')+'</p><p>약탈자 함선 · 붉은 테두리와 종류별 아이콘<br>'+Array.from({length:10},(_,i)=>ui.raiderIcon('r'+(i+1))).join(' ')+'</p>');
   }
   const notice=one('#notice-dialog[open][data-battle-tile]:not([data-battle-tile=""])');
   document.body.classList.toggle('battle-peek',!!notice);
   for(const el of all('.starmap [data-region]'))el.classList.toggle('battle-site',el.dataset.region===notice?.dataset.battleTile);
 },
 gaia(){
   const svg=one('#galaxy-svg');if(!svg||!svg.getScreenCTM())return;
   const k=Math.abs(svg.getScreenCTM().d);if(!k)return;
   const detail=svg.classList.contains('native-detail')||k>=1.35;
   const ns=svg.namespaceURI;
   const item=(g,tag,attrs,text)=>{
     const el=document.createElementNS(ns,tag);
     for(const [key,val]of Object.entries(attrs))el.setAttribute(key,val);
     if(text)el.textContent=text;g.append(el);return el;
   };
   const state=window.ChoiceOverviewScope?.read(),p=state?.players?.[state.current];
   const home=p?.faction&&GaiaData.planets[GaiaLib.factionPlanet(p.faction)]?.[0];
   let match=null;
   for(const g of all('[data-hex]',svg)){
     const [full,owner]=one('title',g).textContent.split(' · ');
     const name=full.replace(' '+g.dataset.hex,'');if(name==='우주')continue;
     if(name===home&&(!match||g.classList.contains('available')&&!match.classList.contains('available')))match=g;
     const key=(detail?'d':'o')+k;
     if(g.dataset.r51Scale===key)continue;
     g.dataset.r51Scale=key;one('[data-r51-symbol]',g)?.remove();
     const symbol=item(g,'g',{'data-r51-symbol':'','pointer-events':'none'});
     const fill=one('.planet,circle[fill]',g)?.getAttribute('fill')||'#52717c';
     if(!detail){
       const r=Math.max(7.2/k,10);
       item(symbol,'circle',{r,fill,stroke:owner?'#fff':'#142733','stroke-width':(owner?1.6:.6)/k});
       const type=item(symbol,'text',{x:0,y:4.1/k,'text-anchor':'middle',fill:'#fff',stroke:'#0d1a24','paint-order':'stroke','stroke-width':2.5/k},name[0]);
       type.style.cssText='font-size:'+12.1/k+'px!important;font-weight:700';
       if(owner)item(symbol,'circle',{cx:r*.68,cy:-r*.68,r:3.4/k,stroke:'white','stroke-width':.8/k,fill:state?.players.find(v=>owner.startsWith(v.name+' '))?.color||'#fff'});
     }else{
       const rows=[name.replace(/ 행성$/,''),owner?.replace('플레이어 ','P')].filter(Boolean);
       rows.forEach((s,i)=>{
         const t=item(symbol,'text',{'text-anchor':'middle',y:i?14:-11,fill:'#fff',stroke:'#07131e','stroke-width':3/k,'paint-order':'stroke'},s);
         t.style.cssText='font-size:'+12.15/k+'px!important;font-weight:600';
         if(t.getComputedTextLength()>30){t.setAttribute('textLength',30);t.setAttribute('lengthAdjust','spacingAndGlyphs')}
       });
     }
   }
   let homeButton=one('#r51-home');
   if(!homeButton&&one('#map-controls')){
     homeButton=document.createElement('button');homeButton.id='r51-home';homeButton.textContent='고향';one('#map-controls').prepend(homeButton);
   }
   if(homeButton){
     if(homeButton.hidden!==(!match||detail))homeButton.hidden=!match||detail;
     homeButton.title=(home||'고향 행성')+' 구역 확대';
     homeButton.onclick=()=>{const r=match.getBoundingClientRect();nativeMap.magnify(svg,r.x+r.width/2,r.y+r.height/2)};
   }
   if(!svg.dataset.r51Tap){
     svg.dataset.r51Tap='1';
     svg.addEventListener('click',()=>{if(svg.classList.contains('native-detail'))one('#r51-hint')?.setAttribute('hidden','')},true);
   }
   if(!detail&&one('#r51-hint[hidden]'))one('#r51-hint').removeAttribute('hidden');
   if(!one('#r51-hint')){const n=document.createElement('div');n.id='r51-hint';n.textContent='한 번 더 누르면 이 칸을 선택합니다';n.setAttribute('role','status');svg.parentNode.append(n)}
 },
 worldorder(){
   const panel=one('#panel[open] #panel-content'),region=one('[data-region][aria-pressed=true]');
   const names=region&&one('.interest-countries,.countries-line',region)?.textContent;
   if(panel&&names&&!one('.region-list51',panel)&&!panel.innerText.includes(names)){
     const el=document.createElement('p');el.className='region-list51';el.textContent=names;panel.prepend(el);
   }
 },
 johncompany(){
   const svg=one('#map>svg');if(!svg||!svg.clientWidth)return;
   // Put all three naval strength labels in open water. Keep the full officer name on zoom.
   const k=Math.abs(svg.getScreenCTM()?.d);if(!k)return;
   const detail=svg.classList.contains('native-detail');
   for(const g of all('[data-sea]',svg)){
     const pos=[[121,580],[822,824],[959,511]][+g.dataset.sea];
     if(!pos)continue;
     const [x,y]=pos,rect=one('rect',g);
     const [stats,officer]=all('text',g);
     if(!rect||!stats||!officer)continue;
     if(!g.dataset.stats)g.dataset.stats=stats.textContent;
     const [fleet,strength]=g.dataset.stats.split(' · ');
     if(!strength)continue;
     let power=one('.sea-power',g);
     if(!power){
       power=stats.cloneNode(false);power.classList.add('sea-power');power.textContent=strength;g.append(power);
     }
     const w=detail?190:Math.max(144,62/k),h=detail?91:Math.max(96,40/k);
     const cx=Math.min(Math.max(x,8+w/2),1072-w/2);
     const set=(el,attrs)=>{for(const [name,val] of Object.entries(attrs))el.setAttribute(name,val)};
     set(rect,{x:cx-w/2,y:y-h/2,width:w,height:h});
     for(const [i,t]of [stats,power,officer].entries()){
       set(t,{'text-anchor':'middle',x:cx,y:y+(detail?i*25-17:i*h*.465-h*.122)});
     }
     if(stats.textContent!==fleet)stats.textContent=fleet;
     officer.style.display=detail?'':'none';
   }
 },
 deckers(){
   for(const b of all('#board-tools [id^=zoom-]')){
     if(b.dataset.bind51)continue;
     b.dataset.bind51='yes';
     b.addEventListener('click',e=>{
       e.preventDefault();e.stopImmediatePropagation();
       const map=one('#surface .network');if(!map)return;
       if(b.id!=='zoom-in')return nativeMap.unzoom();
       if(map.matches('.native-detail'))return;
       const box=map.getBoundingClientRect();nativeMap.magnify(map,box.x+box.width/2,box.y+box.height/2);
     });
   }
   document.body.classList.toggle('drawer-peek',!!one('#drawer:not([hidden])'));
   for(const t of all('#surface [data-node]>text:first-of-type')){
     if(!t.dataset.full)t.dataset.full=t.textContent;
     const text=document.body.classList.contains('r51-detail')?t.dataset.full:t.dataset.full.split(' · ')[0].replace(' ','');
     if(t.textContent!==text)t.textContent=text;
     if(!document.body.classList.contains('r51-detail')&&t.dataset.full.includes(' · '))t.style.textDecoration='underline';else t.style.textDecoration='none';
   }
 },
 nusfjord(){
   for(const t of all('#nf-top>span>span')){
     const txt=t.textContent.replace('🪵','목재').replace('🐟','생선').replace('🪙','금화');
     if(txt!==t.textContent)t.textContent=txt;
   }
   if(!one('#nf-personal')){
     const sheet=document.createElement('section');sheet.id='nf-personal';sheet.hidden=true;
     const hide=()=>{
       const own=one('#nf-own',sheet);if(own)one('#nf-workspace').prepend(own);
       sheet.hidden=true;
     };
     matchMedia('(max-width:760px)').addEventListener('change',hide);
     const close=document.createElement('button');close.textContent='닫기';close.onclick=hide;
     sheet.append(close);document.body.append(sheet);
     window.addEventListener('click',e=>{
       if(!matchMedia('(max-width:760px)').matches)return;
       if(e.target.closest('#views [data-view=harbor]')&&!document.querySelector('#board [data-cell]')){
         e.stopImmediatePropagation();e.preventDefault();if(!sheet.hidden)return hide();
         if(one('#board .nf-harbor'))one('#views [data-view=actions]').click();
         sheet.hidden=false;sheet.append(one('#nf-own'));sheet.scrollTop=0;
       }else if(e.target.closest('#views button')||e.target.closest('#nf-personal [data-cell], #nf-personal [data-card], [data-action], [data-overview-open]'))hide();
     },true);
   }
 },
 ostia(){
   const b=one('#board .harbor-wheel,#board .sea-map');if(!b||b.dataset.zoomBind)return;b.dataset.zoomBind='true';
   b.addEventListener('click',e=>{
     const sector=e.target.closest('[data-sector],[data-node]');
     if(!sector||!document.body.classList.contains('native-peek')||b.classList.contains('native-detail'))return;
     e.preventDefault();e.stopImmediatePropagation();const r=sector.getBoundingClientRect();nativeMap.magnify(b,r.x+r.width/2,r.y+r.height/2)
   },true);
 }
};
function script(id){
 if(!handlers[id])return '()=>{}';
 return `()=>{const one=(s,p=document)=>p.querySelector(s),all=(s,p=document)=>Array.from(p.querySelectorAll(s));window.reviewBoard=function ${handlers[id].toString()}}`;
}
module.exports={prepare,styles,script};
