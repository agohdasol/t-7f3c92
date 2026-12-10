(function(){
 'use strict';
 const frame=document.getElementById('game-frame'),table=document.getElementById('table-view');
 if(!frame||!table||document.getElementById('table-tools-open'))return;
 const menu=document.createElement('dialog');menu.id='table-tools';menu.setAttribute('aria-labelledby','table-tools-title');
 menu.innerHTML='<header><h2 id="table-tools-title">게임 메뉴<small id="table-tools-game"></small></h2><button id="table-tools-close" aria-label="메뉴 닫기">×</button></header><div id="table-tools-content"></div>';
 const open=document.createElement('button');open.id='table-tools-open';open.type='button';open.hidden=true;open.setAttribute('aria-label','게임 메뉴');open.title='게임 메뉴';open.setAttribute('aria-haspopup','dialog');open.setAttribute('aria-expanded','false');open.setAttribute('aria-controls','table-tools');open.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 6h14M5 12h14M5 18h14"/></svg>';
 const popupClose=document.createElement('button');popupClose.id='table-popup-close';popupClose.type='button';popupClose.hidden=true;popupClose.textContent='닫기';popupClose.setAttribute('aria-label','팝업 닫기');
 document.body.append(open,popupClose,menu);
 let doc=null,win=null,observer=null,resizeObserver=null,hud=null,cornerRow=null,childUtility=[],speedSelects=[],pending=false,childModal=null,proxiedClose=null;
 const quickSelector='[data-ai-advice],#undo,[data-undo],#recommend,[data-cmd="undo"],[data-cmd="advice"]';
 const panels=new Set(['rules','records','history','playback','settings','menu']);
 const visible=el=>!!(el&&el.getClientRects().length&&!el.closest('[hidden]')&&win.getComputedStyle(el).visibility!=='hidden'&&win.getComputedStyle(el).display!=='none');
 const label=el=>(el.getAttribute('aria-label')||el.textContent||el.title||'게임 설정').replace(/[↗→←☰≡?✦⚙]/g,'').replace(/\s+/g,' ').trim();
 const inModal=el=>!!el.closest('dialog,[role="dialog"],.sheet-scrim,#modal-root');
 const utilityKey=el=>el.dataset.panel||el.dataset.cmd||el.dataset.act||el.id||label(el);
 function close(){if(menu.open)menu.close();open.setAttribute('aria-expanded','false');}
 function press(el){close();if(el&&!el.disabled){el.click();frame.focus();}}
 function position(){
  if(!doc||!win||table.hidden){open.hidden=true;popupClose.hidden=true;return;}
  // The launcher stays in the same viewport corner, including while a game dialog scrolls.
  open.hidden=false;
  childModal=[...doc.querySelectorAll('dialog[open],[role="dialog"],.sheet-scrim')].filter(visible).at(-1)||null;
  const candidate=childModal&&[...childModal.querySelectorAll('button,[role="button"]')].find(el=>!el.disabled&&el.getClientRects().length&&!el.closest('[hidden]')&&(el.hasAttribute('data-close')||[el.getAttribute('aria-label'),el.title,el.textContent].some(s=>s&&(/(?:닫기|close)[\s×✕✖]*$/i.test(s.trim())||/^[×✕✖]$/.test(s.trim())))));
  if(proxiedClose!==candidate){proxiedClose?.classList.remove('table-game-proxied-close');proxiedClose=candidate||null;proxiedClose?.classList.add('table-game-proxied-close');}
  popupClose.hidden=!proxiedClose;
  if(proxiedClose){const r=childModal.getBoundingClientRect(),f=frame.getBoundingClientRect();popupClose.style.top=Math.max(f.top+6,f.top+r.top+8)+'px';popupClose.style.right=Math.max(60,innerWidth-f.left-r.right+8)+'px';}
 }
 function prepare(){
  pending=false;if(!doc?.body||!win)return;
  const header=doc.querySelector('body > header.mast,body > header.masthead,body > header.top,body > header#topbar');
  const nativeTitle=doc.querySelector('.home > .app-header'),main=doc.querySelector('body > main');
  const rows=[...doc.querySelectorAll('#v-top,body > header.top-bar,#mobile-table > .mobile-status,main > .turnbar,main > .turn-bar,main > #turn-bar,main > #status,main > .status-bar,main > .table-workspace > .table-toolbar,.game > .table-top,#app > .top,.screen > .top')];
  // New game layouts may leave their original toolbar in the DOM but hidden.
  const next=rows.find(visible)||(frame.dataset.game==='marvelchampions'?[...doc.querySelectorAll('.top')].find(visible):null)||(main&&[...main.children].find(e=>visible(e)&&e.id!=='local-turn-bar'));
  hud=next||null;
  if(header){
   header.classList.add('table-game-titlebar');
   if(hud)for(const el of header.querySelectorAll(quickSelector)){
    if(el.matches('[data-ai-advice]')&&hud.querySelector('[data-ai-advice]'))continue;
    let quick=hud.querySelector('.table-game-quick');if(!quick){quick=doc.createElement('div');quick.className='table-game-quick';hud.append(quick);}quick.append(el);
   }
   if(!doc.body.classList.contains('table-game-immersive')){doc.body.classList.add('table-game-immersive');if(win.getComputedStyle(doc.body).display==='grid')doc.body.style.gridTemplateRows='minmax(0,1fr)';if(main){main.style.setProperty('height','100dvh','important');main.style.setProperty('min-height','0');}}
  }
  nativeTitle?.classList.add('table-game-titlebar');
  const corner=[hud,...(main?.children||[]),...rows].filter(el=>{if(!visible(el))return false;const r=el.getBoundingClientRect();return r.top<48&&r.bottom>0&&r.right>win.innerWidth-56;}).sort((a,b)=>a.getBoundingClientRect().top-b.getBoundingClientRect().top)[0]||null;
  if(cornerRow!==corner){cornerRow?.classList.remove('table-game-corner-row');cornerRow=corner;cornerRow?.classList.add('table-game-corner-row');}
  const candidates=new Set([...(header?.querySelectorAll('button')||[]),...(nativeTitle?.querySelectorAll('button')||[])]);
  // Discover semantic launchers everywhere outside dialogs, rather than relying on
  // a small list of toolbar layouts. Board tabs and game-specific actions stay put.
  for(const el of doc.querySelectorAll('button[data-panel],button[data-cmd],button[data-act="menu"],button[data-act="settings"]'))if(!inModal(el)&&(panels.has(el.dataset.panel)||['menu','log','settings'].includes(el.dataset.cmd)||['menu','settings'].includes(el.dataset.act)))candidates.add(el);
  if(frame.dataset.game==='marvelchampions'&&hud)for(const el of hud.querySelectorAll('button'))if(/메뉴|기록|로그|설정|☰/.test(el.getAttribute('aria-label')||el.textContent))candidates.add(el);
  childUtility=[...candidates].filter(el=>!el.matches(quickSelector)&&!inModal(el));
  for(const el of childUtility)el.classList.add('table-game-utility');
  speedSelects=[...doc.querySelectorAll('select#speed,select#ai-speed,select[aria-label="AI 속도"],select[aria-label="AI 진행 속도"]')].filter(el=>!inModal(el));
  for(const el of speedSelects){el.classList.add('table-game-utility');if(el.id)doc.querySelector('label[for="'+el.id+'"]')?.classList.add('table-game-utility');const wrapper=el.closest('label.speed');if(wrapper)wrapper.classList.add('table-game-utility');}
  for(const nav of doc.querySelectorAll('main > nav.bottom,main > nav.footer-nav,main > nav#bottom-nav,main > nav.mobile-nav'))if([...nav.querySelectorAll('button')].every(b=>b.classList.contains('table-game-utility')||b.hidden))nav.classList.add('table-game-titlebar');
  position();
 }
 function schedule(){if(!pending){pending=true;requestAnimationFrame(prepare);}}
 function attach(){
  observer?.disconnect();resizeObserver?.disconnect();doc?.removeEventListener('scroll',position,true);win?.removeEventListener('resize',position);proxiedClose?.classList.remove('table-game-proxied-close');proxiedClose=null;popupClose.hidden=true;doc=null;win=null;hud=null;cornerRow=null;childUtility=[];speedSelects=[];
  if(table.hidden)return;
  try{doc=frame.contentDocument;win=frame.contentWindow;if(!doc?.body)return;}catch{return;}
  let style=doc.getElementById('table-game-chrome-style');if(!style){style=doc.createElement('style');style.id='table-game-chrome-style';doc.head.append(style);}
  style.textContent='.table-game-titlebar,.table-game-utility{display:none!important}.table-game-immersive{height:100dvh!important;min-height:0!important}.table-game-corner-row{padding-right:calc(56px + env(safe-area-inset-right))!important;min-height:50px!important;box-sizing:border-box}.table-game-quick{display:flex;gap:4px;align-items:center;flex:none}.table-game-quick>button{min-height:40px;padding:4px 7px;font-size:12px;white-space:nowrap}main>nav.footer-nav,main>nav.bottom{grid-template-columns:repeat(auto-fit,minmax(80px,1fr))}.table-game-proxied-close{visibility:hidden!important;pointer-events:none!important}@media(max-width:1279px){body>header.top-bar #energy-top{padding-right:calc(56px + env(safe-area-inset-right))}#v-top #v-mobile-resources{min-width:0;flex:1;overflow-x:auto;scrollbar-width:none}#v-top #v-turn{flex:0 1 66px;min-width:56px}}';
  doc.addEventListener('scroll',position,true);win.addEventListener('resize',position);prepare();observer=new win.MutationObserver(schedule);observer.observe(doc.body,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','open']});
  if(win.ResizeObserver){resizeObserver=new win.ResizeObserver(position);resizeObserver.observe(doc.body);}
 }
 function sync(){const active=!table.hidden;document.body.classList.toggle('table-playing',active);if(!active){close();open.hidden=true;popupClose.hidden=true;observer?.disconnect();resizeObserver?.disconnect();}else{open.hidden=false;position();}}
 popupClose.addEventListener('click',()=>{if(proxiedClose&&!proxiedClose.disabled){proxiedClose.click();position();frame.focus();}});
 open.addEventListener('click',()=>{
  prepare();const list=document.getElementById('table-tools-content');list.replaceChildren();document.getElementById('table-tools-game').textContent=frame.title.replace(/ 게임$/,'');
  function button(title,el){if(!el)return;const b=document.createElement('button');b.type='button';b.textContent=title;b.disabled=el.disabled;b.addEventListener('click',()=>press(el));list.append(b);return b;}
  const section=title=>{const h=document.createElement('p');h.className='table-tools-section';h.textContent=title;list.append(h);};
  const seen=new Set();section('현재 게임');
  for(const el of childUtility){const key=utilityKey(el);if(!key||seen.has(key)||el.hidden)continue;seen.add(key);const b=button(['menu','settings'].includes(key)?'게임 설정·저장':label(el),el);if(b)b.dataset.gameUtility=key;}
  if(!seen.size){const note=document.createElement('p');note.className='table-tools-note';note.textContent='게임별 정보는 게임 화면에서 확인할 수 있습니다.';list.append(note);}
  if(speedSelects.length){section('AI 진행 속도');for(const select of speedSelects)for(const option of select.options){const b=document.createElement('button');b.type='button';b.textContent=option.textContent;b.disabled=select.disabled;b.setAttribute('aria-pressed',String(option.value===select.value));b.addEventListener('click',()=>{select.value=option.value;select.dispatchEvent(new win.Event('change',{bubbles:true}));close();frame.focus();});list.append(b);}}
  section('내 테이블');
  button('기기 간 이어하기',document.getElementById('progress-cloud-open'));button('게임 선택',document.getElementById('game-picker-open'));button('완료한 게임 기록',document.getElementById('history-open'));button('게임 목록으로',document.getElementById('home-button'));
  menu.showModal();open.setAttribute('aria-expanded','true');document.getElementById('table-tools-close').focus();
 });
 document.getElementById('table-tools-close').addEventListener('click',close);menu.addEventListener('close',()=>open.setAttribute('aria-expanded','false'));menu.addEventListener('click',e=>{if(e.target!==menu)return;const r=menu.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();});
 frame.addEventListener('load',()=>{sync();attach();});new MutationObserver(sync).observe(table,{attributes:true,attributeFilter:['hidden']});window.addEventListener('resize',position);sync();if(!table.hidden)attach();
})();
