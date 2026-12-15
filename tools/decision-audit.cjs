const fs=require('node:fs'),{run}=require('./native-r5-check.cjs');
const root='work/r5/'+(process.env.STAGE||'after');
fs.mkdirSync(root,{recursive:true});
process.env.REPORT='decisions-'+(process.env.STAGE||'after');
function audit(){
 const result={cut:[],small:[],low:[],edge:[]};
 const rect=e=>e.getBoundingClientRect(),css=e=>getComputedStyle(e);
 const label=e=>[e.closest('[id]')?.id,e.getAttribute('class')||e.tagName,e.textContent.trim().replace(/\s+/g,' ').slice(0,42)].join('/');
 const rgb=s=>s?.match(/^rgba?\((.*)\)/)?.[1].split(',').map(Number);
 const light=c=>c.slice(0,3).map(n=>n/255).reduce((a,v,i)=>a+[.2126,.7152,.0722][i]*(v<.04045?v/12.92:((v+.055)/1.055)**2.4),.05);
 const tree=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
 const seen=new Set();
 while(tree.nextNode()){
   const n=tree.currentNode,e=n.parentElement;
   if(!n.nodeValue.trim()||!e||seen.has(e)||!e.getClientRects().length)continue;
   seen.add(e);const b=rect(e),s=css(e);
   if(s.visibility!=='visible'||!b.width||!b.height||b.right<=0||b.bottom<=0||b.left>=innerWidth||b.top>=innerHeight)continue;
   let bg,cut=false,hidden=false;
   for(let p=e;p&&p!==document.documentElement;p=p.parentElement){
    const st=css(p),r=rect(p),col=rgb(st.backgroundColor);
    if(!bg&&col&&(col[3]??1)===1)bg=col;
    if(st.opacity==='0'||st.overflowX!=='visible'&&(b.left>=r.right||b.right<=r.left)||st.overflowY!=='visible'&&(b.top>=r.bottom||b.bottom<=r.top)){hidden=true;break}
    if(st.textOverflow==='ellipsis'&&p.scrollWidth>p.clientWidth+1||st.webkitLineClamp!=='none'&&p.scrollHeight>p.clientHeight+1)cut=p;
   }
   if(hidden)continue;
   const m=e.getScreenCTM?.(),px=parseFloat(s.fontSize)*(m?Math.hypot(m.c,m.d):1);
   if(px<(m?6:11.99))result.small.push(label(e)+' '+px.toFixed(1));
   if(cut)result.cut.push(label(cut));
   if(!m&&bg){const c=rgb(s.color),contrast=Math.max(light(c),light(bg))/Math.min(light(c),light(bg));if(contrast<4.5)result.low.push(label(e)+' '+contrast.toFixed(1))}
   if((b.x< -1||b.right>innerWidth+1)&&!m&&s.textOverflow==='ellipsis')result.edge.push(label(e));
 }
 return Object.fromEntries(Object.entries(result).map(([k,v])=>[k,[...new Set(v)]]))
}
run(async({page,entry,id,save,open,ready,site})=>{
 const file='work/r5/'+id+'-late.save';
 if(!process.env.REUSE||!fs.existsSync(file))await save('late');
 else await page.goto(site);
 const raw=fs.readFileSync(file,'utf8');
 for(const width of [412,360]){
   await page.setViewportSize({width,height:740});
   await page.evaluate(async([id,raw])=>{const a=SoloShelf;await a.store.flush();a.storage.setItem(a.catalog[id].key,raw);await a.store.flush()},[id,raw]);
   const f=await open();await ready(f);
   await f.evaluate(()=>document.fonts.ready);await page.waitForTimeout(360);
   await page.screenshot({path:root+'/'+id+'-'+width+'.png',scale:'css'});
   fs.writeFileSync(root+'/'+id+'-'+width+'.dom',await f.evaluate(()=>document.body.outerHTML.replace(/<(style|script)[^>]*>[\s\S]*?<\/\1>/g,'')));
   entry[width]=await f.evaluate(audit);
 }
},4);
