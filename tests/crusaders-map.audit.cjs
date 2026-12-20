// Compare the same six games on both revisions. Render the real app from a
// saved position before each human decision, without any test-only UI controls.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const root=path.resolve(__dirname,'../assets/crusaders');
const E=require(root+'/engine.js'),ai=require(root+'/ai.js'),out=process.env.CR_OUT;
const sources=['engine.js','ai.js','guide.js','app.js','style.css'].map(f=>fs.readFileSync(path.join(root,f),'utf8'));
function scenarios(){
 const cases=[];
 for(const count of [2,3,4])for(const exp of [false,true]){
  const seed=137*count+(exp?17:0);
  let s=E.create({count,exp,seed,first:0,noOrder:true,mode:'first'}),n=0;
  while(!s.result&&++n<2400){
   const list=E.choices(s),i=ai(s,list,'hard'),a=list[i];
   if(!s.current&&a.id!==undefined)cases.push({s,i});
   s=E.act(s,i)
  }
  assert.ok(s.result)
 }
 return cases
}
async function audit(page,{s,i}){
 return page.evaluate(({s,i})=>{
  // Re-open the same save just as on entering the game from the shelf.
  document.open();document.write('<!doctype html><html lang="ko"><meta charset="utf-8"><body><div id="app"></div><dialog id="detail"></dialog></body></html>');document.close();
  window.SoloStorage={getItem:k=>k==='crusaders-save-v1'?JSON.stringify({format:k,state:s}):null,setItem(){}};
  const css=document.createElement('style');css.textContent=window.src[4];document.head.append(css);
  for(const text of window.src.slice(0,4)){
   const el=document.createElement('script');el.textContent=text;document.body.append(el)
  }
  const $=q=>document.querySelector(q),list=Crusaders.choices(s),a=list[i],areas=[...new Set([a.from,a.id].filter(n=>n!=null))];
  const box=el=>el.getBoundingClientRect(),viewport=box($('.atlas'));
  const inside=r=>r.left>=viewport.left-1&&r.right<=viewport.right+1&&r.top>=viewport.top-1&&r.bottom<=viewport.bottom+1;
  const height=t=>parseFloat(getComputedStyle(t).fontSize)*Math.hypot(t.getScreenCTM().c,t.getScreenCTM().d);
  const rows=areas.map(id=>{
   const g=$('.atlas g[data-do="region:'+id+'"]'),target=box(g.querySelector('path')),labels=[...g.querySelectorAll('text')];
   const knight=[...g.querySelectorAll('circle')],minFont=Math.min(...labels.map(height)),minDot=Math.min(...knight.map(el=>Math.min(box(el).width,box(el).height)));
   const named=labels.map(t=>t.textContent).join('').includes(s.board[id].name);
   const visible=inside(target);
   return {id,visible,named,minFont,minDot:knight.length?minDot:null,readText:minFont>=12.99,readIcon:minDot>=11.99,tap:Math.min(target.width,target.height)>=43.99}
  });
  // Include every off-route tile. A clipped board can still show both ends of a move.
  const problems=[],atlas=$('.atlas');
  if(atlas.scrollHeight>atlas.clientHeight||atlas.scrollWidth>atlas.clientWidth||atlas.querySelectorAll('.land').length!==s.board.length)problems.push(['incomplete board']);
  for(const g of document.querySelectorAll('.atlas g[data-do]')){
   const id=Number(g.dataset.do.split(':')[1]),r=s.board[id];
   const tokens=Array.from(g.querySelectorAll('text,circle,path:not(.land)'));
   if(!inside(box(g.querySelector('.land'))))problems.push([id,'outside board']);
   if(tokens.some(t=>t.matches('text')&&height(t)<11.99))problems.push([id,'small text']);
   if(!!r.tile!==!!g.querySelector('.tileValue')||!!r.enemy!==!!g.querySelector('.enemy')||r.houses.length!==g.querySelectorAll('.structure').length)problems.push([id,'missing marker']);
   const knights=s.players.reduce((n,p)=>n+p.knights.filter(x=>x===id).length,0);
   const shown=Array.from(g.querySelectorAll('circle.knight')).reduce((n,t)=>n+(t.nextElementSibling?.matches('.count')?Number(t.nextElementSibling.textContent):1),0);
   if(knights!==shown)problems.push([id,'knight count']);
   if(Array.from(g.querySelectorAll('.placeName'),el=>el.textContent).join('')!==r.name)problems.push([id,'name']);
   const fullBox=box(g.querySelector('.land'));
   const rects=tokens.map(el=>[el,box(el)]);
   for(const [j,[el,b]] of rects.entries()){
    if(b.top<fullBox.top-0.5||b.bottom>fullBox.bottom+0.5||b.left<fullBox.left-0.5||b.right>fullBox.right+0.5)problems.push([id,'edge',el.tagName,el.textContent]);
    for(const [prev,c] of rects.slice(0,j)){
     if(el.classList.contains('count')&&prev.matches('circle'))continue;
     if(Math.min(b.right,c.right)-Math.max(b.left,c.left)>1.2&&Math.min(b.bottom,c.bottom)-Math.max(b.top,c.top)>1.2)
      problems.push([id,'overlap',prev.textContent||prev.tagName,el.textContent||el.tagName])
    }
   }
  }
  const opt=box($('.opts [data-do="act:'+i+'"]')),panel=box($('.scroll'));
  const scroll=Math.max(0,Math.ceil((opt.bottom-panel.bottom-1)/panel.height));
  const extra=rows.reduce((n,r)=>n+Number(!r.visible||!r.named||!r.readText||!r.readIcon),0);
  return {count:s.players.length,exp:s.exp,round:s.round,type:a.type,id:a.id,choice:i,options:list.length,problems,rows,scroll,cost:extra+scroll}
 },{s,i})
}
(async()=>{
 const cases=scenarios();
 const b=await chromium.launch({executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  for(const [width,height] of [[360,740],[412,740],[1440,900]]){
   const page=await b.newPage({viewport:{width,height}}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.evaluate(src=>window.src=src,sources);
   const records=[];const photos=new Set();
   for(const item of cases){
    const record=await audit(page,item);records.push(record);
    const label=record.count===4&&record.exp?record.type:record.count===2&&!record.exp&&record.type==='place'?'base':null;
    if(out&&label&&!photos.has(label)){
     photos.add(label);await page.screenshot({path:path.join(out,label+width+'.png')})
    }
   }
   assert.deepEqual(errors,[]);
   const rows=records.flatMap(r=>r.rows),sum=l=>l.reduce((a,b)=>a+b,0);
   const rate=k=>100*rows.filter(r=>r[k]).length/rows.length;
   const summary={width,height,decisions:records.length,regions:rows.length,points:100-6*sum(records.map(r=>r.cost))/records.length,
    minFont:Math.min(...rows.map(r=>r.minFont)),minDot:Math.min(...rows.flatMap(r=>r.minDot?[r.minDot]:[])),
    text:rate('readText'),icon:rate('readIcon'),target:rate('tap'),visible:rate('visible'),name:rate('named'),
    immediate:100*rows.filter(r=>r.visible&&r.named&&r.readText&&r.readIcon&&r.tap).length/rows.length,scroll:sum(records.map(r=>r.scroll))};
   const problems=records.flatMap(r=>r.problems);
   console.log(JSON.stringify(summary),'map errors',problems.length);
   if(!process.env.CR_BASELINE){
    assert.deepEqual(problems.slice(0,6),[],'region labels or markers overlap');
    for(const k of ['text','icon','target','name'])assert.equal(summary[k],100,k);
    assert.equal(summary.visible,100,'all regions in view');
    assert.ok(summary.points>=95,'map navigation regression')
   }
   if(out)fs.writeFileSync(path.join(out,'map-'+width+'.json'),JSON.stringify({summary,records}));
   await page.close()
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
