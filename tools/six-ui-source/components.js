const sixPalette=['#1b807c','#c36a27','#7657a5','#a47b12','#366baf'],sixShapes=['●','▲','■','◆','★'];
const sixThemes={
 space:['#071b2b','#183348','#f1f6fb','#efc77b','#143047','#7995a6','#0008'],
 nebula:['#160e29','#281f43','#f8efff','#e8bc70','#302347','#a38eb4','#07021499'],
 moon:['#111d28','#33434d','#f3f6f4','#f0c46c','#233640','#a0afb5','#0008'],
 japan:['#ece2c8','#d9d2b5','#26372d','#9b4739','#fff9e7','#7e8a6c','#30241333'],
 mediterranean:['#d9e4df','#c1d6d1','#223b3d','#88572e','#fff7e7','#728d87','#173d3f33'],
 cruise:['#10272c','#25464b','#f1f6ec','#ecc772','#19383d','#80a4a3','#00191d88']
};
const sixLabels={credit:'크레딧',credits:'크레딧',energy:'에너지',publicity:'명성',data:'데이터',signalToken:'신호 토큰',titanium:'티타늄',ice:'얼음',nanocarbon:'나노카본',leaders:'지도자',rareEarth:'희토류',reputation:'명성',workers:'일꾼',money:'돈',coal:'석탄',silk:'비단',iron:'강철',silver:'은화',coins:'은화',stone:'석재',grain:'곡물',vp:'승점',score:'승점',ads:'광고',food:'식량',oxygen:'산소',fuel:'연료',rd:'R&D',mining:'광업',finance:'금융',science:'과학',industry:'산업',commerce:'상업',civilization:'문명',supremacy:'패권',engineer:'공학자',technician:'기술자',scientist:'과학자',card:'카드',repair:'수리',train:'열차',ship:'함선',dome:'돔',structure:'구조물',computer:'컴퓨터',planet:'행성',any:'아무 자원'};
function sixEscape(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function sixArray(value){return Array.isArray(value)?value:Object.values(value||{});}
function sixFind(list,id){return Array.isArray(list)?list.find(x=>String(x.id)===String(id)):list?.[id];}
function sixObjectId(value){return value&&typeof value==='object'?value.id??value.uid:value;}
function sixRes(player,key){
 if(key==='credits')key='credit';if(key==='silver')key='coins';
 if(key==='workers')return typeof player.workers==='number'?player.workers:Array.isArray(player.workers)?player.workers.filter(w=>['break','supply',null,undefined].includes(w.location)).length:player.astronauts?Object.values(player.astronauts).reduce((a,b)=>a+b,0):0;
 return player.resources?.[key]??player[key]??0;
}
function createSixComponents(win,profile){
 const esc=sixEscape,iconURL=new URL('assets/2026-12-13-six-table-r1/table-icons.svg',root.document.baseURI).href;
 const alias={credit:'money',credits:'money',coins:'money',silver:'money',publicity:'reputation',signalToken:'satellite',leaders:'worker',workers:'worker',rareEarth:'crystal',ads:'ads',train:'train'};const icon=(name,extra='')=>'<svg class="six-icon '+extra+'" aria-hidden="true" viewBox="0 0 24 24"><use href="'+iconURL+'#'+esc(alias[name]||name)+'"/></svg>';
 const marker=(id,size='')=>'<span class="six-marker '+size+'" style="--player:'+sixPalette[id%sixPalette.length]+'" aria-label="'+(id+1)+'번 플레이어">'+sixShapes[id%sixShapes.length]+'</span>';
 const resource=(key,n,showLabel=false)=>'<span class="six-resource" title="'+esc(sixLabels[key]||key)+'" aria-label="'+esc(sixLabels[key]||key)+' '+n+'">'+icon(key)+'<b>'+esc(n)+'</b>'+(showLabel?'<span>'+esc(sixLabels[key]||key)+'</span>':'')+'</span>';
 const resources=(player,keys=profile.resources,showLabel=false)=>keys.map(k=>resource(k,profile.id==='galacticcruise'&&['food','oxygen','fuel'].includes(k)?sixRes(player,k)+'/'+win.TableShellBridge.engine().capacity(player,k):sixRes(player,k),showLabel)).join('');
 const cost=values=>Object.entries(values||{}).filter(([,n])=>typeof n==='number'&&n!==0).map(([k,n])=>resource(k,n,true)).join('')||'<span>비용 없음</span>';
 const track=(label,value,max=10,owners=null)=>'<div class="six-track" aria-label="'+esc(label)+' '+value+'/'+max+'"><b>'+esc(label)+'</b><div class="six-track-cells">'+Array.from({length:max+1},(_,i)=>'<span class="'+(i<=value?'reached':'')+'"><small>'+i+'</small>'+(owners?owners.filter(p=>p.value===i).map(p=>marker(p.id)).join(''):i===value?'<i>●</i>':'')+'</span>').join('')+'</div></div>';
 const meeple=(id,x,y,kind='worker',size=20)=>{const color=sixPalette[id%sixPalette.length],scale=size/24,art=kind==='engineer'?'<path d="M12 1L23 22H1Z"/>':kind==='technician'?'<rect x="2" y="2" width="20" height="20" rx="3"/>':kind==='scientist'?'<circle cx="12" cy="12" r="11"/>':kind==='ship'?'<path d="M12 1L22 18 17 23H7L2 18Z"/><path d="M8 14L12 7 16 14Z" fill="#ffffff55"/>':profile.id==='galacticcruise'?'<path d="M6 5H18V20H6ZM3 8H6V17H3ZM18 8H21V17H18ZM8 20V24M16 20V24M12 1V5"/>':'<circle cx="12" cy="5" r="4"/><path d="M7 10H17L22 16 18 18 17 15 18 23H13L12 18 11 23H6L7 15 6 18 2 16Z"/>';return '<g transform="translate('+x+' '+y+')" aria-hidden="true"><g transform="translate('+(-size/2)+' '+(-size/2)+') scale('+scale+')" fill="'+color+'" stroke="var(--board-ink)" stroke-width="1">'+art+'</g><text x="0" y="'+(size*.2)+'" text-anchor="middle" font-size="12" style="fill:#fff;paint-order:stroke;stroke:#26343a;stroke-width:1.4px">'+sixShapes[id%sixShapes.length]+'</text></g>';};
 function card(model,size='standard',extra=''){
  const available=model.actions?.length>0;
  return '<button class="six-card six-card-'+size+' '+(available?'six-playable':'six-unavailable')+' '+extra+'" data-ui-card="'+esc(model.key)+'" title="'+esc(model.reason||model.effect||'내용과 가능한 행동 보기')+'" draggable="'+!!model.draggable+'" aria-label="'+esc(model.name)+' · '+esc(model.effect||'')+'"><span class="six-card-cost">'+(model.costText?esc(model.costText):typeof model.cost==='object'?cost(model.cost):model.cost!==undefined?resource(model.resource||'credit',model.cost):icon(model.kind||'card'))+'</span><strong>'+esc(model.name)+'</strong><span class="six-card-art" aria-hidden="true">'+icon(model.art||model.kind||'card')+'</span><span class="six-card-effect">'+esc(model.effect||'내용 보기')+'</span><span class="six-card-footer">'+esc(model.category||'')+(model.points!==undefined?resource('vp',model.points):'')+'</span></button>';
 }
 const svg=(w,h,contents,label)=>'<svg class="six-scene" width="100%" height="100%" viewBox="0 0 '+Math.max(1,w)+' '+Math.max(1,h)+'" role="group" aria-label="'+esc(label)+'"><defs><filter id="six-grain"><feTurbulence baseFrequency=".52" numOctaves="2" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="linear" slope=".08"/></feComponentTransfer></filter><marker id="six-arrow" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0 0L8 4L0 8Z" fill="var(--accent)"/></marker></defs>'+'<g class="six-scene-layer">'+contents+'</g></svg>';
 const hit=(key,label,content,extra='')=>'<g class="six-object '+extra+'" data-ui-target="'+esc(key)+'" role="button" tabindex="0" aria-label="'+esc(label)+'">'+content+'</g>';
 const text=(x,y,value,extra='')=>'<text x="'+x+'" y="'+y+'" '+extra+'>'+esc(value)+'</text>';
 const rect=(x,y,w,h,extra='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="8" '+extra+'/>';
 const badge=(x,y,label,fill='var(--paper)')=>rect(x-24,y-13,48,26,'fill="'+fill+'" stroke="var(--line)"')+text(x,y+4,label,'text-anchor="middle"');
 const hex=(x,y,r)=>Array.from({length:6},(_,i)=>{const a=(i*60-30)*Math.PI/180;return(x+Math.cos(a)*r).toFixed(2)+','+(y+Math.sin(a)*r).toFixed(2);}).join(' ');
 return{esc,icon,marker,resource,resources,cost,track,meeple,card,svg,hit,text,rect,badge,hex};
}
