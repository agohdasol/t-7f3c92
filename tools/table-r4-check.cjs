const {run,restore}=require('./table-r4-dialogs.cjs'),fs=require('fs');
const dir='work/table-ui-r4/'+(process.env.BEFORE?'before':'after');fs.mkdirSync(dir,{recursive:true});
const profiles=[[412,740],[412,915],[375,812],[360,740],[740,412],[1440,900]];
async function test({page,f,id,start,r}){
 const before=!!process.env.BEFORE;
 await page.waitForTimeout(80);
 r.setup=await f.evaluate(()=>{const colors=[...document.querySelectorAll('.r3-setup label:has(input:checked),.r3-setup label:has(input:checked) span,.r3-setup button.selected')].filter(e=>e.getClientRects().length);return colors.map(e=>[getComputedStyle(e).color,getComputedStyle(e).backgroundColor])});
 await start(f);
 const settle=()=>f.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))));
 for(const [width,height]of profiles.slice(0,process.env.QUICK||before?1:6)){
 await page.setViewportSize({width,height});
 const mobile=width<1000,portrait=width<height;
 for(const phase of before?['late']:['first','late']){
 await restore(f,id,phase);await settle();
 const shot=async(name)=>{if(phase==='late'&&(width===412&&height===740||width===360||process.env.EXTRA))await page.screenshot({path:dir+'/'+id+'-'+width+'x'+height+'-'+name+'.jpg',quality:82,scale:'css'})};
 if(before)await f.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(e=>e.close()));
 const sample=r[width+'x'+height+phase]={};
 const inspect=()=>f.evaluate(()=>{
 const el=s=>document.querySelector(s),rect=e=>e.getBoundingClientRect(),view=(e)=>{const b=rect(e),s=getComputedStyle(e);return b.width>0&&b.height>0&&s.visibility!=='hidden'&&s.display!=='none'&&b.left<innerWidth&&b.top<innerHeight&&b.bottom>0&&b.right>0},body=el('.six-sheet-body'),board=el('.six-board'),p=rect(body),frame=rect(board),U=SixTableShell;
 const overlap=(a,b)=>Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
 const bad=[],labels=[],icons=[...board.querySelectorAll('svg.six-icon,use,image,.six-meeple,.piece,.pawn,.worker,.unit,.token,circle:not(.six-hit),rect:not(.six-hit)')].filter(e=>view(e)&&!e.closest('defs')&&!e.matches('[fill="none"],[fill="transparent"],.six-available,.r4-base')).map(rect).filter(b=>b.width>=6&&b.width<=38&&b.height>=6&&b.height<=38);
 for(const t of board.querySelectorAll('text'))if(view(t)&&t.textContent&&overlap(frame,rect(t))>0){
 const b=rect(t);if(/…$/.test(t.textContent))bad.push(t.textContent);
 for(const [r,n] of labels)if(overlap(b,r)>.1*Math.min(b.width*b.height,r.width*r.height))bad.push(t.textContent+'|'+n);
 if(icons.some(r=>overlap(b,r)>.2*b.width*b.height))bad.push('말 '+t.textContent);
 labels.push([b,t.textContent])
 }
 const texts=[],walker=document.createTreeWalker(body,4);
 while(walker.nextNode()){
 const t=walker.currentNode;if(!t.textContent.trim()||!view(t.parentElement)||t.parentElement.closest('details:not([open])')&&!t.parentElement.closest('summary'))continue;
 const range=document.createRange();range.selectNodeContents(t);
 for(const b of range.getClientRects()){if(!overlap(b,p)||!b.width)continue;
 // Chromium can report the unabridged and ellipsized run for the same text node.
 for(const [r,x,node] of texts)if(!(node===t&&r.y===b.y)&&overlap(b,r)>.1*Math.min(b.width*b.height,r.width*r.height))bad.push('시트 '+t.textContent.trim().slice(0,16)+'|'+x);
 texts.push([b,t.textContent.trim().slice(0,16),t])}
 }
 const steps=[...body.querySelectorAll('[data-step]')],clipped=steps.filter(e=>{const n=e.querySelector('button')||e;return n.scrollHeight>n.clientHeight+2||n.scrollWidth>n.clientWidth+2});
 const leaks=(body.innerText.match(/(?:[a-z]+ (?:op|res|side|color) \+|[a-z]+ [a-z]+ \+|\bid p\d+-\d+|\bundefined\b|\bNaN\b|\[object Object\]|_before|_after|_fork)/g)||[]);
 return {hud:rect(el('.six-hud')).height,board:frame.height,body:p.height,scroll:body.scrollHeight,steps:steps.length,inView:steps.every(e=>{let b=rect(e);return b.top>=p.top-1&&b.bottom<=p.bottom+1&&b.left>=0&&b.right<=innerWidth+1&&b.width&&b.height})&&!body.scrollTop,clipped:clipped.map(t=>t.dataset.step),text:body.innerText.slice(0,450),decision:steps.map(e=>e.innerText),rows:body.querySelectorAll('.r4-table tbody tr').length,actions:view(el('.six-mobile-sheet .six-action-bar')),labels:labels.length,bad:bad.slice(0,8),leaks,dialogs:[...document.querySelectorAll('dialog[open]')].map(e=>e.id||e.querySelector('h2')?.textContent||'패널'),decor:board.querySelectorAll('.r3-piece,.six-theme-art').length};
 });
 sample.board=await inspect();await shot('board');
 const keys=await f.evaluate(()=>{const ms=SixTableShell.models(),dom=[...document.querySelectorAll('.six-board [data-ui-target]')].map(e=>ms.get(e.dataset.uiTarget)).filter(Boolean);
 const sorted=dom.filter(m=>!m.title?.startsWith('우주 ')).sort((a,b)=>Number(!!b.actions?.length)-Number(!!a.actions?.length)),k=sorted[0]||dom[0],kind=m=>m.key.split(/[:=]/).slice(0,m.key.startsWith('board:')?2:1).join(':');
 const byGame={seti:[/^star:/,/^planet:(?!earth)/],shackleton:[/^row:/,/^sector:/],whitecastle:[/^location:yard/,/^die:/],northamericanrailways:[/^shareColumn:/,/^cityColumn:/],cm:[/data-territory/,/data-court/],barrage:[/data-basin/,/data-source/],gaia:[/data-hex=/,/data-hex=/]};
 const patterns=byGame[SixTableShell.profile.id],pair=patterns?.map(re=>sorted.find(m=>re.test(m.key)));
 if(pair?.every(Boolean)&&pair[0]!==pair[1])return pair.map(m=>m.key);
 return [k,sorted.find(m=>kind(m)!==kind(k))||sorted.find(m=>m.key!==k.key)||dom[1]].filter(Boolean).map(m=>m.key)});
 if(!keys.length)throw Error('no board targets');
 for(let i=0;i<(before?1:keys.length);i++){
 await f.evaluate(k=>{const e=[...document.querySelectorAll('.six-board [data-ui-target]')].find(t=>t.dataset.uiTarget===k);e.dispatchEvent(new MouseEvent('click',{bubbles:true}))},keys[i]);await settle();
 sample['target'+i]={key:keys[i],...await inspect()};if(!i)await shot('target');
 }
 if(!before&&mobile){
  // Also open actual legal choices. Unlike a read-only map tile these go through the engine's preview.
  const legal=await f.evaluate(()=>{const xs=TableShellBridge.legal(),a=xs[0],b=xs.find(x=>x.type!==a.type)||xs[1];return [a,b].filter(Boolean)});
  for(const [j,a] of legal.entries()){
    const ready=await f.evaluate(a=>{const u=SixTableShell;u.open('board');u.select(a);document.querySelector('dialog[open] [data-twenty-input]')?.click();return !!u.preview()},a);
    await settle();if(ready)sample['action'+j]={action:a.type,...await inspect()};
    await f.evaluate(()=>{document.querySelectorAll('.six-dialog[open]').forEach(d=>d.close());SixTableShell.open('board')})
  }
 }
 if(mobile)for(const v of ['personal','market','opponents','records']){
 await f.evaluate(v=>SixTableShell.open(v),v);await settle();sample[v]=await inspect();if(v!=='records')await shot(v)
 }
 sample.save=await f.evaluate(json=>JSON.stringify(TableShellBridge.read())===json,JSON.stringify(JSON.parse(fs.readFileSync('tools/table-r3-fixtures/'+id+'-'+phase+'.json'))));
 if(!before&&width===412&&height===740){await page.emulateMedia({colorScheme:'dark'});await f.addStyleTag({content:'html,body,#six-table-shell,#six-table-shell *{-webkit-text-size-adjust:130%!important}'}).then(async style=>{for(const view of ['board','target','personal','market','opponents']){await f.evaluate(([v,key])=>v==='target'?SixTableShell.target(key):SixTableShell.open(v),[view,keys[0]]);await settle();sample[view+'Large']=await inspect()}await style.evaluate(e=>e.remove())});await page.emulateMedia({colorScheme:'light'})}
 await f.evaluate(()=>SixTableShell.open('board'))
 fs.writeFileSync(dir+'/'+id+'.json',JSON.stringify(r,null,1));
 }
 }
}
run(test,4).then(report=>{fs.writeFileSync(dir+'/run.json',JSON.stringify(report));if(report.failed.length)process.exitCode=1});
