// Preserve game-specific action handling, including staged decisions and numeric inputs.
// Use the original buttons as delegates. For map-only games open the original choice review.
module.exports=function compact(id){
 const one=(s,p=document)=>p.querySelector(s),many=(s,p=document)=>[...p.querySelectorAll(s)];
 const mk=(tag,cls,text)=>{const n=document.createElement(tag);n.className=cls;if(text)n.textContent=text;return n};
 const txt=(n,t)=>{if(n.textContent!==t)n.textContent=t};
 const media=matchMedia('(max-width:760px)');
 const btn=(s,t,fn)=>{const n=mk('button',s,t);n.type='button';n.onclick=e=>{e.stopPropagation();fn()};return n};
 const head=mk('div','compact-bar'),grid=mk('div','compact-actions');
 const title=btn('compact-title','',()=>details(title.title));
 const back=btn('compact-back','‹',()=>back.source.click());back.setAttribute('aria-label','이전 카테고리');
 const expand=btn('compact-expand','펼치기',()=>{panel.classList.toggle('compact-open');update()});
 const undo=btn('compact-undo','↶',()=>one('#undo',panel)?.click());undo.setAttribute('aria-label','직전 선택 취소');
 const home=btn('compact-personal','⌂',()=>home.source?.click());
 const help=btn('compact-help','?',()=>help.source?.click());
 const info=mk('dialog','compact-info');
 const message=mk('p','');
 info.append(btn('','닫기',()=>info.close()),message);
 function details(text){txt(message,text);if(!info.isConnected)document.body.append(info);if(!info.open)info.showModal()}
 let panel,overview,signature,apiState,links=[],lastPrompt,cache=[],timer,origin;
 head.append(back,title,undo,expand,home,help);
 function hold(e){
   const b=e.target.closest('.compact-card,.choices-list button,#choices button');if(!b)return;
   delete b.dataset.held;clearTimeout(timer);origin=e;
   timer=setTimeout(()=>{
     if(!b.isConnected)return;
     b.dataset.held='1';
     const i=b.more||one('.choice-info,.action-inspect',b.parentNode);
     if(i&&!i.disabled)i.click();else details(b.title||b.textContent.trim());
   },480);
 }
 function stop(){clearTimeout(timer);origin=null}
 function interact(el){
   el.addEventListener('pointerdown',hold);
   el.addEventListener('pointermove',e=>{if(origin&&Math.hypot(e.clientX-origin.clientX,e.clientY-origin.clientY)>9)stop()});
   for(const k of ['pointerup','pointercancel','scroll'])el.addEventListener(k,stop);
   el.addEventListener('contextmenu',e=>{if(e.target.closest('.compact-card,.choices-list button'))e.preventDefault()});
   el.addEventListener('click',e=>{const b=e.target.closest('[data-held]');if(b){delete b.dataset.held;e.stopImmediatePropagation();e.preventDefault()}},true);
 }
 let setUp=false;
 function category(){
   const p=one('#panel[open]'),b=p&&one('.choices-list .category-back',p);
   for(const old of many('#panel header .category-back')){
     if(!p||b||!one('.choices-list',p)||!one('#panel-title',p)?.textContent.includes(' › '))old.remove();
   }
   if(!b)return;
   const h=one('header',p);if(!h)return;
   h.prepend(b);b.title=b.textContent;b.textContent='‹';b.setAttribute('aria-label',b.title);
   p.classList.add('compact-category');
   const t=one('#panel-title',p);t.title=title.title+' › '+t.textContent;txt(t,t.title.replace('발사 또는 정거장 복귀','행동'));
   if(!p.dataset.hold){interact(p);p.dataset.hold='1'}
 }
 function showAction(row){
   const api=window.ChoiceOverviewScope;
   if(!api?.allowed())return;
   if(id==='seti')return api.run(row);
   overview.click();
   const index=api.all().findIndex(x=>JSON.stringify(x)===JSON.stringify(row));
   const b=one('[data-overview-row="'+index+'"]');
   if(!b)return;
   const group=b.closest('details');if(group)group.open=true;
   b.click();b.scrollIntoView({block:'center'});
 }
 const normalized=s=>s.replace(/\s+/g,' ').trim();
 const names=n=>normalized(n?.textContent||'');
 function readButtons(){
   let buttons=many('#actions button,#choices button,#choice-actions button,#primary-actions button,#quick-actions button,#mobile-actions button,#workers button,#selected-commands button,#finish-action,#step,[data-step],#ai-controls[data-pause],#reverse,#pawn,#cancel,#cancel-choice,#confirm,#primary-action',panel)
    .filter(n=>!n.closest('[hidden],.choice-info,.action-inspect,.action-navigation,.choice-overview-native,.category-back,#choice-path')&&n!==back.source&&names(n)&&!/^행동 (선택|보기)/.test(names(n)));
   if(id==='seti')buttons=[];
   const api=window.ChoiceOverviewScope;
   if(!api)return [];
   const state=api.read();
   if(apiState!==state){
     apiState=state;cache=[];
   }
   const entries=buttons.map(n=>{
     const lead=one('strong,b,.title,.choice-title',n);
     const sub=one('small,.detail,.choice-detail',n);
     const text=names(n),detail=names(sub);
     let label=names(lead)||text.replace(detail,'').trim()||text;
     if(n.hasAttribute('data-worker'))label=n.getAttribute('aria-label')||text;
     const more=one('.choice-info,.action-inspect',n.parentNode);
     const tip=[label,detail||text.replace(label,'').trim(),n.title].filter((s,i,a)=>s&&a.indexOf(s)===i).join('\n');
     return {label,detail:detail||text.replace(label,'').trim(),tip,more,n};
   });
   if((!entries.length||['barcelona','manila'].includes(id)&&entries.length===1)&&api.allowed()){
     if(!cache.length)cache=api.all().map(a=>{
       const r=api.describe(a);
       if(id==='whitecastle'&&r.title.includes('→')){
         const [from,to]=r.title.split('→');
         r.title=to.trim()+' · '+from.split('·')[0].trim();r.detail=from.split('·').slice(1).join('·').trim()+' · '+r.detail;
       }
       return {a,label:r.title,detail:r.detail||'',tip:[r.title,r.detail].filter(Boolean).join('\n')};
     });
     entries.push(...cache);
   }
   return entries;
 }
 function paint(rows){
   const sig=JSON.stringify(rows.map(r=>[r.tip,r.n?.disabled,r.n?.getAttribute('aria-pressed')]));
   if(sig===signature&&links.length===rows.length&&links.every((n,i)=>rows[i].n===n))return;
   const diff=signature!==sig;signature=sig;links=rows.map(x=>x.n);
   const fragment=document.createDocumentFragment();
   rows.forEach(({a,n,tip,label,detail,more})=>{
     const b=btn('compact-card','',()=>{
       if(n){if(n.isConnected)n.click()}else showAction(a);
     });
     b.title=tip;b.setAttribute('aria-label',tip);b.more=more;
     if(n){
       b.disabled=n.disabled;
       if(n.hasAttribute('aria-pressed'))b.setAttribute('aria-pressed',n.getAttribute('aria-pressed'));
       if(n.hasAttribute('data-worker')&&id==='shackleton')b.style.setProperty('--worker',n.style.getPropertyValue('--worker'));
       if(n.draggable){b.draggable=true;b.ondragstart=e=>n.dispatchEvent(new DragEvent('dragstart',{bubbles:true,dataTransfer:e.dataTransfer}))}
       if(n.dataset.category)b.dataset.compactGroup=n.dataset.category;
       if(n.dataset.actionGroup)b.dataset.compactGroup=n.dataset.actionGroup;
     }
     if(a)b.dataset.compactType=a.type;
     const line=mk('b','',label);
     if(id==='seti'&&/^(공개 )?카드 버리기/.test(label)){
       const [prefix,...rest]=label.split(' · ');line.replaceChildren(mk('span','discard-label',prefix),' '+rest.join(' · '));
     }
     b.append(line);if(detail)b.append(mk('small','',detail));
     fragment.append(b);
   });
   grid.replaceChildren(fragment);if(diff)grid.scrollTop=0;
 }
 const merged=new Set(['nippon','galacticcruise','stupormundi','redcathedral','worldorder','whitecastle','ostia','teotihuacan','barcelona','gaia','kanban','shackleton']);
 function navigation(){
   const nav=one('.bottom.key-row,#bottom-nav.key-row,.footer-nav.key-row,.bottom-nav');
   if(!merged.has(id)||!nav){if(!home.hidden)home.hidden=true;if(!help.hidden)help.hidden=true;return}
   home.source=one('[data-panel=personal]',nav);help.source=one('.native-key',nav);
   if(!home.source)return;
   nav.classList.add('compact-nav');
   if(home.hidden)home.hidden=false;home.setAttribute('data-panel','personal');home.title=names(home.source);
   home.setAttribute('aria-label',home.title);if(help.hidden===!!help.source)help.hidden=!help.source;help.setAttribute('aria-label','판 범례');
   if(id==='shackleton')txt(home,'⌂ 플레이어 보드');
 }
 function update(){
   const seti=id==='seti';
   const prompt=one('#prompt,#action-title,#phone-prompt,#mobile-prompt,#prompt-title',panel);
   const summary=[...new Set([prompt,...many('#selected-info,#cause,#prompt-cause,#selection,#source',panel)].filter(n=>n&&!n.hidden).map(names))].filter(Boolean).join(' · ');
   back.source=one('#choice-path [data-back],.action-navigation [data-action-back],#back-choice:not([hidden]),.category-back',panel);
   if(back.hidden===!!back.source)back.hidden=!back.source;
   const group=names(one('#choice-path',panel)).replace(/^‹\s*카테고리\s*/,'')||names(one('.action-navigation b',panel));
   const label=(names(prompt)||'행동 선택')+(group?' › '+group:'');
   if(label!==lastPrompt){lastPrompt=label;panel.classList.remove('compact-open')}
   title.title=summary||label;txt(title,label);
   if(undo.hidden===!!one('#undo',panel))undo.hidden=!undo.hidden;undo.disabled=!!one('#undo',panel)?.disabled;
   const needsInput=one('#choices input:not([type=hidden]),#choices select,#choices textarea,#confirm-action,.nf-build-preview,#choices [data-objective]',panel);
   if(needsInput&&panel.stage!==needsInput)panel.classList.add('compact-open');
   panel.stage=needsInput;
   const open=panel.classList.contains('compact-open');
   txt(expand,open?'접기':'펼치기');expand.setAttribute('aria-expanded',String(open));
   navigation();
   if(id==='andromedasedge'){
     if(!one('#panel[open] header .category-back'))one('#panel.compact-category')?.classList.remove('compact-category');
     category();
   }
   if(seti)return paint(readButtons());
   const rows=readButtons();
   panel.classList.toggle('compact-workers',id==='shackleton'&&panel.classList.contains('crater-main')&&rows.length<=4);
   panel.classList.toggle('compact-aux',!!needsInput);
   panel.classList.toggle('compact-solo',rows.length<=2);
   panel.classList.toggle('compact-none',!rows.length);
   paint(rows);
 }
 window.compactDock=(dock,button)=>{
   panel=dock;overview=button;
   if(!media.matches){panel.classList.remove('compact-dock','compact-open');grid.remove();head.remove();return}
   document.body.dataset.compactGame=id;
   if(!grid.isConnected){
     if(!setUp){setUp=true;interact(panel)}
     if(id!=='seti')panel.prepend(head);
     panel.append(grid);
   }
   if(id!=='seti'&&button.parentNode!==head)head.append(button);
   panel.classList.add('compact-dock');
   update();
 };
};
