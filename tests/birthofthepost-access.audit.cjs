const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const http=require('http'),fs=require('fs'),path=require('path');const repo=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{let f=path.join(repo,decodeURIComponent(new URL(req.url,'http://x').pathname).replace(/^\/$/,'/index.html'));if(!f.startsWith(repo+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end()}res.setHeader('content-type',{'.html':'text/html','.js':'text/javascript','.css':'text/css'}[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)});
const GAMES=[[2,11],[2,22],[3,33],[4,44],[3,55]];
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));
const b=await chromium.launch({executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const W=+process.env.W||412,H=+process.env.H||740;
const page=await b.newPage({viewport:{width:W,height:H}});
await page.addInitScript(()=>{if(parent===window)return;const t=window.setTimeout;window.setTimeout=(fn,ms,...a)=>t(fn,ms>=300?5:ms,...a)});
await page.goto('http://127.0.0.1:'+server.address().port+'/');
const frame=page.frameLocator('#game-frame');
await page.locator('.enter-game[data-game=birthofthepost]').click();await frame.locator('#app button:visible').first().waitFor();
const fr=()=>page.frames().find(f=>f!==page.mainFrame());
const records=[];
for(const [count,seed] of GAMES){
  const f=fr();
  await f.evaluate(([count,seed])=>{const E=window.BirthOfThePost;const s=E.newGame({count,seed,first:0,difficulty:'normal'});(window.SoloStorage||localStorage).setItem('birthofthepost-save-v1',JSON.stringify({format:'birthofthepost-save-v1',state:s,history:[],speed:300}))},[count,seed]);
  await page.evaluate(()=>SoloShelf.home());await page.locator('.enter-game[data-game=birthofthepost]').click();await frame.locator('.map').waitFor();
  for(let step=0;step<400;step++){
    const g=fr();
    await g.waitForFunction(()=>{const s=BirthOfThePostApp.state();return s.result||(!s.players[s.current].isAI)},null,{timeout:20000});
    const done=await g.evaluate(()=>!!BirthOfThePostApp.state().result);if(done)break;
    await page.waitForTimeout(30);
    const rec=await g.evaluate(()=>{
      const E=BirthOfThePost,A=PostAI,s=BirthOfThePostApp.state(),p=s.players[0],d=document,vw=innerWidth,vh=innerHeight;
      const full=el=>{if(!el)return false;const r=el.getBoundingClientRect();if(r.width===0||r.height===0)return false;if(r.left<-1||r.right>vw+1||r.top<-1||r.bottom>vh+1)return false;
        for(let a=el.parentElement;a&&a!==d.body;a=a.parentElement){const cs=getComputedStyle(a);if(/(hidden|auto|scroll|clip)/.test(cs.overflow+cs.overflowX+cs.overflowY)){const q=a.getBoundingClientRect();if(r.left<q.left-1||r.right>q.right+1||r.top<q.top-1||r.bottom>q.bottom+1)return false}}
        if(getComputedStyle(el).visibility==='hidden'||el.closest('[hidden],aside')&&getComputedStyle(el.closest('aside')||el).display==='none')return false;return true};
      const all=sel=>[...d.querySelectorAll(sel)];
      const txt=sel=>all(sel).filter(full).map(e=>e.innerText).join(' ');
      const strips=all('.personal .strip');
      const routeEls=strips[0]?[...strips[0].querySelectorAll('.rail button')]:[];
      const handEls=strips[1]?[...strips[1].querySelectorAll('.rail button')]:[];
      const marketEls=all('.market button');
      const hasMark=el=>full(el)&&/[←→↔＋×]/.test(el.innerText);
      const legal=E.legal(s);const type=s.phase+(s.helper?':'+s.helper:'');
      const late=s.trigger!==null;
      const o={phase:s.phase,type,round:s.round,route:p.route.length,hand:p.hand.length,options:legal.length,late};
      const info={};
      info.route_all=routeEls.length===0||routeEls.every(full);
      info.hand_all=handEls.length===0||handEls.every(full);
      info.hand_marks=!p.route.length||handEls.every(hasMark);
      info.market_marks=!p.route.length||marketEls.every(hasMark);
      info.route_regions=!p.route.length||p.route.every(i=>txt('.region-counts').includes(E.regionName(i)));
      info.next_carriage=/다음 마차|최고 마차/.test(txt('.status')+' '+(d.querySelector('.carriage')?.getAttribute('aria-label')||''));
      info.my_score=/점수/.test(txt('.seat:first-child strong'));
      info.bonus_progress=all('.status .chip').length===11&&all('.status .chip').every(full);
      // A horizontal/vertical SVG line has a zero-height/width bounding box. Verify its
      // length and the visible colored marker at every stop, including singletons.
      info.opp_route=s.players.slice(1).every(q=>{
        const path=d.querySelector('.opp-route[data-route-owner="'+q.id+'"]');
        return q.route.every(id=>full(d.querySelector('[data-do="city:'+id+'"] [data-owner="'+q.id+'"]')))&&
          (q.route.length<2||path&&getComputedStyle(path).stroke!=='none'&&path.getTotalLength()>0&&full(d.querySelector('.map')))
      });
      info.opp_counts=all('.seat').slice(1).every(el=>full(el)&&/경로.*손패/.test(el.innerText));
      info.last_round=!late||/마지막 라운드/.test(txt('.top, .decision'));
      const decision=all('.decision .move');info.options_all=decision.length>=legal.length?decision.every(full):false;
      const placeBtns=all('.decision .move.place');
      info.place_all=s.phase!=='place'||placeBtns.length===legal.length&&placeBtns.every(full);
      info.place_detail=s.phase!=='place'||placeBtns.length>0&&placeBtns.every(e=>/마차/.test(e.innerText)&&/우체국/.test(e.innerText)&&/남은 우체국/.test(e.innerText)&&/\+\d+점/.test(e.innerText));
      info.close_preview=s.phase!=='close'||!legal.some(a=>a.type==='close')||/긴 경로|타일|\+\d+점/.test(txt('.decision'));
      const extMarket=s.market.filter(id=>id!==null&&E.sides(p.route,id).length).length;
      o.extMarket=extMarket;o.extHand=p.hand.filter(id=>E.sides(p.route,id).length).length;
      o.info=info;
      const a=A.suggest(s);o.pick=Number.isInteger(a)?a:legal.findIndex(x=>JSON.stringify(x)===JSON.stringify(a));o.pickType=legal[o.pick]?.type;
      o.missing=handEls.concat(marketEls).filter(e=>!hasMark(e)).length;
      o.scroll=d.documentElement.scrollHeight>vh||d.documentElement.scrollWidth>vw;
      return o});
    // popup costs
    const pop=async key=>{const g=fr();return g.evaluate(async key=>{const b=document.createElement('button');b.dataset.do=key;b.hidden=true;document.body.append(b);b.click();b.remove();await new Promise(r=>setTimeout(r,20));const sh=document.querySelector('#detail .sheet');const v=sh?{pages:Math.max(1,Math.ceil(sh.scrollHeight/sh.clientHeight)),items:document.querySelectorAll('#detail .move').length}:null;document.querySelector('#detail')?.open&&document.querySelector('#detail').close();return v},key)};
    if(rec.phase==='place'||rec.phase==='draw'&&step%3===0){rec.popAll=await pop('all');rec.popBonus=await pop('bonus');rec.popSeat=await pop('seat:1')}
    // Count actual expansion and extra scrolls needed to compare every layout.
    let compare=0;
    if(rec.phase==='place')compare=await fr().evaluate(()=>{
      const expand=document.querySelector('[data-do=expand]');if(expand)expand.click();
      const list=document.querySelector('.compare'),rows=[...list.querySelectorAll('[data-plan]')];
      if(rows.length!==BirthOfThePost.legal(BirthOfThePostApp.state()).length||rows.some(b=>!/마차/.test(b.innerText)||!/점/.test(b.innerText)||!/남은 우체국/.test(b.innerText)||!/우체국/.test(b.innerText)))throw Error('incomplete comparisons');
      return Number(!!expand)+Math.max(0,Math.ceil(list.scrollHeight/list.clientHeight)-1)
    });
    const x=rec.info;
    const costs={connections:rec.route&&rec.phase!=='place'?rec.missing:0,regions:['close','place'].includes(rec.phase)&&!x.route_regions?rec.route:0,
      bonus:x.bonus_progress?0:2,opponents:x.opp_counts&&x.opp_route?0:count-1,score:['close','place'].includes(rec.phase)&&!x.my_score?1:0,
      close:x.close_preview?0:3,compare,detail:x.place_detail?0:2*rec.options,overflow:Number(!x.route_all)+Number(!x.hand_all)};
    records.push({count,seed,...rec,costs,cost:Object.values(costs).reduce((a,b)=>a+b,0)});
    const g2=fr();
    await g2.evaluate(i=>{const b=document.createElement('button');b.dataset.do='take:'+i;b.hidden=true;document.body.append(b);b.click();b.remove()},rec.pick);
  }
  const res=await fr().evaluate(()=>BirthOfThePostApp.state().result?.rows);console.log('game',count,seed,JSON.stringify(res));
}
if(process.env.POST_OUT){fs.mkdirSync(process.env.POST_OUT,{recursive:true});fs.writeFileSync(path.join(process.env.POST_OUT,'audit-'+W+'.json'),JSON.stringify(records,null,2))}
let bad=false;
for(const k of ['draw','play','close','place','all']){
 const rows=records.filter(r=>k==='all'||r.phase===k),avg=rows.reduce((sum,r)=>sum+r.cost,0)/rows.length;
 console.log(k,rows.length,avg.toFixed(3),'score',Math.max(0,100-6*avg).toFixed(2),'max',Math.max(...rows.map(x=>x.cost)),'scroll',rows.filter(r=>r.scroll).length);
 if(avg>1||!rows.length||rows.some(r=>r.scroll))bad=true
}
if(records.length!==380||bad)process.exitCode=1;
console.log('decisions',records.length);
await b.close();server.close()})().catch(e=>{console.error(e);process.exit(1)});
