const assert=require('node:assert/strict'),http=require('http');
const fs=require('fs'),path=require('path'),repo=path.resolve(__dirname,'..');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const dir=process.env.QA_SCREENSHOTS;
const server=http.createServer((req,res)=>{let file=path.resolve(repo,'.'+new URL(req.url,'http://localhost').pathname.replace(/^\/$/,'/index.html'));if(!file.startsWith(repo+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end()}res.setHeader('content-type',file.endsWith('.js')?'application/javascript':file.endsWith('.css')?'text/css':'text/html; charset=utf-8');res.end(fs.readFileSync(file));});
(async()=>{if(!process.env.AUDIT_URL)await new Promise(r=>server.listen(0,'127.0.0.1',r));
const b=await chromium.launch({headless:true,executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{for(const [width,height] of [[360,740],[412,740],[1440,900]]){
const page=await b.newPage({viewport:{width,height}});page.setDefaultTimeout(15000);
const errors=[];page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});await page.addInitScript(()=>{if(window.parent!==window){const timer=setTimeout;window.setTimeout=(f,t,...a)=>timer(f,t===450?5:t,...a)}});await page.goto(process.env.AUDIT_URL||'http://127.0.0.1:'+server.address().port,{waitUntil:'domcontentloaded',timeout:30000});
assert.equal(await page.locator('.enter-game[data-game=queenalice]').count(),1);
await page.locator('#game-picker-open').click();
await page.locator('#game-picker-search').fill('퀸 앨리스');
assert.equal(await page.locator('#game-picker-list [data-game=queenalice]:visible').count(),1);
await page.locator('#game-picker-close').click();
const frame=page.frameLocator('#game-frame'),click=k=>frame.locator('button[data-do="'+k+'"]').first().click();
const open=()=>page.locator('.enter-game[data-game=queenalice]').click();
const snap=async x=>dir&&page.screenshot({path:path.join(dir,x+width+'.jpg'),quality:90});
const state=()=>page.evaluate(()=>document.getElementById('game-frame').contentWindow.QueenAliceApp.state());
const nav=k=>frame.locator('nav [data-do="'+k+'"]').click();
const close=async()=>{await page.locator('#table-popup-close').click();await frame.locator('#detail').waitFor({state:'hidden'})};
const pad=frame.locator('.pad');
const size=()=>pad.evaluate(el=>el.getBoundingClientRect().height);
const names=['garden','messenger','tree','wall'];
async function boards(phase){
 const x=await state(),height=await size();
 await nav('actions');assert.equal(await frame.locator('#detail[open]').count(),0);
 assert.equal(await frame.locator('nav [data-do="actions"]').innerText(),'체스판');
 assert.equal(await pad.locator('.board-tabs button').count(),4);
 for(const [i,name] of names.entries()){
   await pad.locator('.board-tab').nth(i).click();
   assert.equal(await pad.locator('.atlas[data-area="'+i+'"] .'+name+'-board').count(),1);
   assert.equal(await size(),height);
   await snap(phase+'-'+name);
   const geometry=await pad.evaluate(el=>{
     const r=el.getBoundingClientRect(),issues=[],labels=[];
     if(el.scrollHeight>el.clientHeight+1||el.scrollWidth>el.clientWidth+1)issues.push('pad scroll');
     for(const b of el.querySelectorAll('button,.atlas>div,.route,.zone,.book-line,.board-head,.egg-key')){
       if(b.closest('.bookmarks'))continue;
       const t=b.getBoundingClientRect();
       if(t.bottom>r.bottom+1||t.top<r.top-1||t.right>r.right+1||t.left<r.left-1||b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+1)issues.push([b.className,b.scrollHeight-b.clientHeight,b.scrollWidth-b.clientWidth])
     }
     const it=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
     for(let t=it.nextNode();t;t=it.nextNode()){
       if(!t.textContent.trim()||t.parentElement.closest('.bookmarks'))continue;
       const range=new Range();range.selectNodeContents(t);
       for(const box of range.getClientRects()){
         if(!box.width)continue;
         for(const [text,other] of labels){
           const dx=Math.min(box.right,other.right)-Math.max(box.left,other.left),dy=Math.min(box.bottom,other.bottom)-Math.max(box.top,other.top);
           if(dx>1.5&&dy>3)issues.push([text,t.textContent,dx,dy])
         }
         labels.push([t.textContent,box])
       }
     }
     return issues
   });
   assert.deepEqual(geometry,[],width+' '+phase+' '+name+' '+JSON.stringify(geometry.slice(0,5)));
   const data=await pad.evaluate((el,i)=>{
     const E=window.QueenAlice;
     const all=sel=>Array.from(el.querySelectorAll(sel)),positions=(sel,cb)=>all(sel).map(t=>[+t.dataset.player,...cb(t)]).sort();
     const missing=all('[data-do=inspect]').some(t=>!t.getAttribute('aria-label')||t.getAttribute('aria-label').includes('반대색'));
     if(missing)throw Error('칸 설명 또는 실제 색상 누락');
     if(!i)return all('.planted').map(t=>t.dataset.slot).sort();
     if(i===1)return positions('.msg-slot .token',t=>t.closest('.msg-slot').dataset.msg.split(',').map(Number));
     if(i===2){
       const graph=all('.tree-lines g');
       for(const l of E.treeLinks()){
         for(const start of l.from?[l.from]:l.side===2?['r','w']:[l.side?'w':'r']){
           const edge=graph.find(g=>g.dataset.link===start+'-'+l.to);
           if(!edge||edge.dataset.mini!==String(l.black)||+edge.dataset.cost!==(l.tea||l.resource)||edge.classList.contains('tea-edge')!==!!l.tea)throw Error('나무 경로 불일치')
         }
       }
       return positions('.twins .token',t=>[t.textContent==='빨'?0:1,+t.closest('.tree-node').dataset.node])
     }
     return all('.brick').map(t=>[t.dataset.brick,t.dataset.owner,t.classList.contains('next')]).sort()
   },i);
   let expected=[];
   if(i===0&&phase==='mid')assert.equal(await pad.locator('.planted:not(.claimed)').count(),0);
   if(i===0)x.garden.forEach((zones,c)=>zones.forEach((a,j)=>a.forEach((v,k)=>{if(v===null)expected.push([c,j,k].join(','))})));
   if(i===1)x.players.forEach(p=>p.msg.forEach((pos,c)=>expected.push([p.id,c,pos,[2,3,5,9,10].includes(pos)?p.branch?.[c]??0:0])));
   if(i===2)x.players.forEach(p=>p.tree.forEach((pos,c)=>expected.push([p.id,c,pos])));
   if(i===3)x.wall.forEach((rows,c)=>rows.forEach((a,r)=>a.forEach((v,k)=>expected.push([[c,r,k].join(','),String(v??''),rows.findIndex(row=>row[k]===null)===r]))));
   assert.deepEqual(data,expected.sort());
   const spot=pad.locator(['.beds .special','.msg-slot','.tree-node','.brick'][i]).first();
   await spot.click();assert.equal(await frame.locator('.feed').innerText(),await spot.getAttribute('aria-label'));
   assert.equal(await frame.locator('#detail[open]').count(),0);
 }
 assert.deepEqual(await state(),x);
 await nav('actions');assert.equal(await size(),height);assert.equal(await pad.locator('.chess').count(),1);
 await nav('actions');assert.equal(await pad.locator('.wall-board').count(),1);await nav('actions')
}
async function crowd(){
 await nav('actions');await pad.locator('.board-tab').nth(2).click();
 const issues=await pad.evaluate(()=>{
   const A=window.QueenAliceApp,x=A.state(),prev=x.players,errors=[];
   try{
     x.players=window.QueenAlice.newGame({players:4,seed:11}).players;
     for(let n=1;n<=14;n++){
       for(const p of x.players)p.tree=[n,n];
       A.render();
       const node=document.querySelector('.tree-node.crowded'),r=node.getBoundingClientRect();
       const tokens=Array.from(node.querySelectorAll('.token'),t=>t.getBoundingClientRect());
       if(tokens.length!==8||node.scrollWidth>node.clientWidth+1||node.scrollHeight>node.clientHeight+1)errors.push([n,'size']);
       for(const [idx,t] of tokens.entries()){
         if(t.left<r.left-1||t.right>r.right+1||t.top<r.top-1||t.bottom>r.bottom+1)errors.push([n,idx]);
         if(tokens.slice(idx+1).some(k=>Math.min(t.right,k.right)-Math.max(t.left,k.left)>1&&Math.min(t.bottom,k.bottom)-Math.max(t.top,k.top)>1))errors.push([n,idx,'overlap'])
       }
       node.click();
       const line=document.querySelector('.feed');
       if(line.scrollHeight>line.clientHeight+1)errors.push([n,'feed'])
     }
   }finally{x.players=prev;A.render()}
   return errors
 });
 assert.deepEqual(issues,[]);await nav('actions')
}
async function cardLines(sel){
 const good=await frame.locator(sel).evaluateAll(cards=>cards.length>0&&cards.every(card=>{
   const lines=Array.from(card.querySelectorAll('.card-line'));
   return lines.length===3&&lines.every((row,i)=>{
     const [label,value]=Array.from(row.children).map(n=>n.getBoundingClientRect());
     return row.firstElementChild.textContent===['내기','버리기','초대'][i]&&value.left>label.right&&Math.abs(value.top-label.top)<4&&row.clientWidth>=row.scrollWidth-1&&(!i||row.getBoundingClientRect().top>=lines[i-1].getBoundingClientRect().bottom-1)
   })
 }));
 assert(good,sel)
}
async function inspectDetails(){
 await nav('market');await cardLines('#detail .card');await snap('cards');await close();
 await nav('personal:0');await cardLines('#detail .card');await close();
 if(width===1440){await cardLines('aside:first-child .card');await frame.locator('aside [data-do="area:3"]').click();assert.equal(await pad.locator('.wall-board').count(),1);await nav('actions')}
 await nav('others');await frame.locator('#detail button[data-do="area:1"]').first().click();
 assert.equal(await frame.locator('#detail[open]').count(),0);assert.equal(await pad.locator('.messenger-board').count(),1);await nav('actions');
 assert.equal(await pad.locator('button.col').count(),4);
 for(const [i,name] of names.entries()){
   await pad.locator('button.col').nth(i).click();assert.equal(await pad.locator('.'+name+'-board').count(),1);await nav('actions')
 }
 await click('cell:3');await frame.locator('#detail button[data-do="area:2"]').click();
 assert.equal(await frame.locator('#detail[open]').count(),0);assert.equal(await pad.locator('.tree-board').count(),1);await nav('actions')
}
const liveState=async changes=>page.evaluate(changes=>{
 const f=document.getElementById('game-frame').contentWindow,A=f.QueenAliceApp,p=A.state().players[0];
 Object.assign(p,changes);A.render()
},changes);
async function information(){
 const orig=(await state()).players[0];
 await liveState({res:[1,3,3],black:5,time:10,flowers:[0,1,2,3],vp:158});
 const strip=frame.locator('#app>.res');
 assert.equal(await strip.locator('.capacity.near').innerText(),'7/8');
 assert((await strip.innerText()).includes('10/10'));
 await liveState({res:[1,4,3]});
 assert.equal(await strip.locator('.capacity.full').innerText(),'8/8');
 assert(await strip.evaluate(el=>el.scrollWidth<=el.clientWidth&&Array.from(el.children).filter(a=>a.clientWidth).every(a=>Math.abs(a.getBoundingClientRect().top+a.clientHeight/2-el.getBoundingClientRect().top-el.clientHeight/2)<3)));
 await nav('personal:0');
 assert.deepEqual(await frame.locator('#detail .flower-card').evaluateAll(a=>a.map(t=>t.querySelectorAll('.enabled em').length)),[0,1,2,2]);
 await frame.locator('.flowers').scrollIntoViewIfNeeded();await snap('flowers');await close();
 await nav('others');await frame.locator('#detail button[data-do="personal:1"]').click();
 assert.equal(await frame.locator('#detail .flower-effect').count(),8);await close();
 await liveState(orig)
}
await open();await frame.locator('#people').waitFor();await snap('start');
await frame.locator('#people').selectOption(width===360?'1':width===412?'4':'3');
await page.evaluate(()=>{
 const f=document.getElementById('game-frame').contentWindow,E=f.QueenAlice,original=E.newGame;
 E.newGame=options=>original({seed:69,...options})
});
await click('start');await snap('train');
await boards('start');await inspectDetails();await information();await crowd();
let back=false;
for(let i=0;i<16;i++){
 await frame.locator('button[data-do="take:0"]').first().waitFor();
 const q=(await state()).q[0].type;
 if(q==='discard'||q==='play'){
   await click('all');await cardLines('#detail .card');await snap(q);await close()
 }
 if(q!=='train'&&await pad.locator('.chess').count())await nav('actions');
 await click('take:0');
 await frame.locator('button[data-do="take:0"]').first().waitFor();
 const next=(await state()).q[0].type;
 if(next==='play'||next==='move'){assert.equal(await pad.locator('.chess').count(),1);if(next==='play')back=true}
 else if(q!=='train')assert.equal(await pad.locator('.atlas').count(),1);
 if(next==='move')break;
}
assert(back);
await snap('main');console.log(width,(await state()).q[0].type,await frame.locator('#app').evaluate(el=>[el.scrollWidth,el.scrollHeight,el.querySelector('.square').getBoundingClientRect().height]));
await click('all');await snap('all');await page.locator('#table-popup-close').click();await frame.locator('#detail').waitFor({state:'hidden'});
for(const k of ['personal:0','market','wishes','others']){await frame.locator('nav [data-do="'+k+'"]').click();await page.locator('#table-popup-close').click();await frame.locator('#detail').waitFor({state:'hidden'})}
const moved=await state();assert.equal(moved.q[0].type,'move');await click('undo');let before=await state();assert.notDeepEqual(moved,before);
// Show a reproducible midgame without writing it to the player's save.
await page.evaluate(()=>{
 const f=document.getElementById('game-frame').contentWindow,E=f.QueenAlice;
 let x=E.newGame({players:3,seed:4});
 for(let j=0;j<1000&&!x.result;j++){
   const p=x.players[0];
   if(!x.current&&x.q[0].type==='move'&&p.crowns.some(Boolean)&&x.alice.every(Boolean)&&p.cat.some(n=>n>=5&&n<10)&&x.wall[0][4][3]===null&&x.garden[0].some(a=>a.includes('O o'))&&new Set(x.crownOwners.flatMap(o=>Object.values(o))).size>1)break;
   x=E.act(x,E.suggest(x))
 }
 if(x.result||x.current)throw Error('3인 중간 상태를 찾지 못했습니다.');
 Object.assign(f.QueenAliceApp.state(),x);f.QueenAliceApp.render()
});
assert.equal(await frame.locator('.path .now').count(),2);
assert.equal(await frame.locator('.path .cover').count(),4);
assert.equal(await frame.locator('.path .throne').count(),2);
assert((await frame.locator('.path .placed .crown').count())>=2);
assert.equal(await frame.locator('.score-strip .wish-value').count(),4);
const strip=await frame.locator('.score-strip').evaluate(el=>[el.offsetWidth,el.offsetHeight,el.scrollWidth-el.clientWidth]);
console.log('score strip',strip);assert(strip[1]<=44&&strip[2]===0);await snap('track');
await boards('progress');
// Reload the pre-revision save shape, including undo history, in this isolated page.
const previous=await page.evaluate(()=>{
 const f=document.getElementById('game-frame').contentWindow,storage=f.SoloStorage||f.localStorage,key='queenalice-save-v1';
 const raw=JSON.parse(storage.getItem(key)),prev=structuredClone(raw.history.at(-1));
 for(const x of [raw.state,...raw.history]){
   delete x.crownOwners;x.market.forEach((row,i)=>row.push(x.stocks[i].shift()??null))
 }
 storage.setItem(key,JSON.stringify(raw));return prev
});
await page.evaluate(()=>SoloShelf.home());await open();await frame.locator('.square').first().waitFor();assert.deepEqual(await state(),before);
if(previous){await click('undo');assert.deepEqual(await state(),previous)}
// Continue through the real controls, so captures include each player's garden colours.
if(width===412){
 await page.evaluate(async()=>{
   const f=document.getElementById('game-frame').contentWindow,doc=f.document;
   for(let j=0;j<1200;j++){
     const x=f.QueenAliceApp.state();
     if(x.turn>=33&&!x.current)return;
     if(x.players[x.current].isAI){await new Promise(r=>setTimeout(r,20));continue}
     const i=x.turn===1?0:f.QueenAlice.suggest(x);
     doc.querySelector('.choices [data-do="take:'+i+'"]').click()
   }
   throw Error('중반 진행 실패')
 });
 await boards('mid')
}
const play=await page.evaluate(async()=>{
 let f=document.getElementById('game-frame').contentWindow,doc=f.document;
 const state=()=>f.QueenAliceApp.state();
 for(let i=0;i<2000&&!state().result;i++){
    const x=state();
    if(x.players[x.current].isAI){await new Promise(r=>setTimeout(r,24));continue}
    const option=f.QueenAlice.suggest(x),el=doc.querySelector('.choices [data-do="take:'+option+'"]');
    if(!el)throw Error('옵션 없음 '+JSON.stringify(x.q[0]));
    el.click();
    if(state()===x)throw Error('상태 유지 '+doc.querySelector('.feed').textContent);
 }
 if(!state().result)throw Error('game stalled');
 let rec=GameHistory.read(SoloShelf.store).filter(r=>r.game==='queenalice');
 return [state().turn,rec.length,rec[0]?.turns,state().result.rows.map(r=>r.total),rec[0]?.players.map(p=>p.score)]
});
console.log(JSON.stringify(play));assert.equal(play[0],play[2]);assert.equal(play[1],1);assert.deepEqual(play[3],play[4]);await snap('end');assert.deepEqual(errors,[]);await page.close();console.log('pass',width)
}}finally{await b.close();if(server.listening)server.close()}
})().catch(e=>{console.error(e);if(server.listening)server.close();process.exitCode=1})
