const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const repo=path.resolve(__dirname,'..'),box={window:{SOLO_GAMES:{}}};
const file=fs.readFileSync(path.join(repo,'index.html'),'utf8').match(/src="([^"?]*\/johncompany\.js)/)[1];
vm.runInNewContext(fs.readFileSync(path.join(repo,file),'utf8'),box);
const scripts=[...box.window.SOLO_GAMES.johncompany.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const g={};g.window=g;
for(const c of scripts.slice(0,3))vm.runInNewContext(c,g);
const E=g.JohnCompany,D=E.D,AI=g.JohnCompanyAI;
const http=require('node:http');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const dir=process.env.JO_OUT;if(dir)fs.mkdirSync(dir,{recursive:true});
const server=http.createServer((req,res)=>{let file=path.resolve(repo,'.'+new URL(req.url,'http://localhost').pathname.replace(/^\/$/,'/index.html'));if(!file.startsWith(repo+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end()}res.setHeader('content-type',file.endsWith('.js')?'application/javascript':file.endsWith('.css')?'text/css':'text/html; charset=utf-8');res.end(fs.readFileSync(file));});
(async()=>{if(!process.env.AUDIT_URL)await new Promise(r=>server.listen(0,'127.0.0.1',r));
const b=await chromium.launch({headless:true,executablePath:process.env.CHROME||(process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':undefined)});
try{const page=await b.newPage({viewport:{width:412,height:740}});page.setDefaultTimeout(process.env.AUDIT_URL?15000:3500);page.setDefaultNavigationTimeout(60000);
const errors=[];page.on('pageerror',e=>{errors.push(e.message); console.log('error',e.message)});
await page.goto(process.env.AUDIT_URL||'http://127.0.0.1:'+server.address().port);
const frame=page.frameLocator('#game-frame'),snap=async name=>{if(dir)await page.screenshot({scale:'css',path:path.join(dir,name+'.png')})};
const click=async sel=>frame.locator(sel+':visible').first().click(),wait=async sel=>frame.locator(sel).first().waitFor();
await page.locator('.enter-game[data-game=johncompany]').click();
await wait('#setup-dialog[open]');
 // Reopen each snapshot through the ordinary save importer, with the full shelf UI installed.
 const out=[],failures=[];
 for(const seed of (process.env.SEEDS||'a1,a2,a3').split(',')){
   let s=E.newGame({players:4,humans:1,scenario:'1710',seed}),step=0;
   while(!s.result){
     assert(++step<5000);
     const action=AI.choose(s).action;
     if(!s.current){
       const row=await frame.locator('body').evaluate(async(_, [s,action])=>{
         const $=q=>document.querySelector(q),all=q=>Array.from(document.querySelectorAll(q));
         const data=new DataTransfer(),key='johncompany-save-v1';
         data.items.add(new File([JSON.stringify({format:key,state:s,undo:[],settings:{paused:true,quick:false}})],'audit.json',{type:'application/json'}));
         const input=$('#import-file');input.files=data.files;$('#status').textContent='';input.dispatchEvent(new Event('change'));
         for(let i=0;i<100&&!$('#status').textContent;i++)await new Promise(r=>setTimeout(r,1));
         if(!$('#status').textContent.includes('불러왔습니다'))throw Error($('#status').textContent);
         $('#status').textContent='';
         const nav=q=>$('#mobile-nav [data-view='+q+']').click();
         nav('board');
         // The next frame also applies host controls (overview, menu).
         await new Promise(r=>requestAnimationFrame(r));
         const op=s.prompt.op,rect=e=>e.getBoundingClientRect(),issues=[],items=[];
         function measure(e,taps=0){
           if(!e||!e.textContent.trim())return null;
           const r=rect(e);if(!r.width||!r.height)return null;
           let top=0,bot=rect($('#mobile-nav')).top;
           for(let p=e.parentElement;p;p=p.parentElement){
             if(['auto','scroll','hidden'].includes(getComputedStyle(p).overflowY)){
               const c=rect(p);top=Math.max(top,c.top);bot=Math.min(bot,c.bottom);
             }
           }
           const scroll=Math.ceil(Math.max(0,r.bottom-bot-2,top-r.top-2)/Math.max(80,bot-top));
           const fs=parseFloat(getComputedStyle(e).fontSize),off=r.left < -2||r.right>innerWidth+2;
           return {cost:taps+Number(taps>0)+scroll+Number(fs<11)+Number(off),fs,off};
         }
         function check(id,sel,re,view){
           if(view)nav(view);
           const opts=all(sel).filter(el=>!re||re.test(el.textContent)).map(el=>measure(el,view?1:0)).filter(Boolean);
           const best=opts.sort((a,b)=>a.cost-b.cost)[0];
           if(!best||best.fs<11||best.off)issues.push(id+(!best?' 없음':best.off?' 잘림':' 작은 글자'));
           items.push({id,...best,cost:best?.cost??3});
           if(view)nav('board');
         }
         const info=(key,re)=>check(key,'[data-info="'+key+'"]',re),dock=(key,re)=>check(key,'#dock #choices button,#dock #choices small,#dock #prompt',re);
         const army=(label,re)=>{for(let i=0;i<3;i++)check(label+i,'#armies [data-sea="'+i+'"] span',re)};
         const cash=()=>check('cash','#phase-title',/가문 금고 £/);
         const orders=()=>check('orders','[data-order]',/£\d/);
         const mine=()=>check('personal','#personal h2,#personal h3,#personal .card,#personal p',/명성|모략/,'personal');
         switch(op){
           case 'family':cash();info('opportunity',/기회/);info('vacancies',/공석/);info('exchange',/거래소/);info('debt',/부채.*전환/);info('power',/권력/);army('writers',/서기/);break;
           case 'hire':dock('office',/고용/);info('role');info('pool');info('hirer');dock('fatigue',/피로/);dock('where',/고용|승진/);break;
           case 'director':info('treasury',/금고/);check('closed','#map [data-order]',/×|£/);army('fleet',/선박/);army('writers',/서기/);break;
           case 'voteRound':case 'voteContinue':cash();info('law');info('effect');info('support',/지지도/);info('pm',/총리.+반대파/);if(!s.vote.special)info('policy',/나/);break;
           case 'policyPick':check('dial','#jc-policy-board .jc-dial',/총리 다이얼/);info('wheel');info('effect');dock('direction',/방향/);dock('mine',/나 /);break;
           case 'lawDraw':info('draw',/딜레마/);info('wheel');break;
           case 'tradeDeclare':info('treasury');info('penalty',/주사위/);info('fleet');orders();break;
           case 'presidency':info('treasury');info('fleet');army('army',/전력/);break;
           case 'fillTrade':orders();dock('left',/남은/);break;
           case 'chooseWriter':dock('reward',/서기 보너스/);dock('owner',/서기 배치/);break;
           case 'retire':cash();dock('prize',/유지.*창문|은퇴 마치기|은퇴.*개/);info('discount');info('display');info('ranking');break;
           case 'prestige':dock('display',/명성/);mine();break;
           case 'military':info('cadets'); // fall through
           case 'militaryReview':case 'hireCommander':case 'commanderReview':army('army',/전력/);army('cmd',/사령관/);break;
           case 'electionVote':info('candidate');info('shares');info('majority');info('fallback');break;
           case 'consent':dock('who',/→/);break;
           case 'governor':case 'governorBenefit':info('gov',/주사위.*불만.*세금/);break;
           case 'commander':army('army',/전력/);army('president',/관구장/);check('target','#map small',/타워.*약탈금/);break;
           case 'blackmailWindow':case 'restriction':mine();break;
           case 'tax':case 'upkeep':cash();dock('payment',/세금|창문세|유지/);break;
           case 'shipping':info('limit',/£2 이하/);info('treasury');break;
           default:dock(op,/./);
         }
         const fields=sel=>all(sel+' .jc-fact').map(e=>[e.firstElementChild.textContent,e.lastElementChild.textContent]);
         const header=fields('#turn-title');
         const expected=[['라운드',s.turn+'/'+s.endTurn],['단계',window.JohnCompany.D.phaseNames[s.phase]],['차례',s.players[s.current].name]];
         if(JSON.stringify(header)!==JSON.stringify(expected))issues.push('라운드, 단계, 차례 구분');
         for(const sel of ['#turn-title','#phase-title','#company-strip','#personal','#public','#dock']){
           if(/ · |undefined|NaN/.test($(sel).textContent))issues.push('표시 확인 '+sel);
         }
         const context=$('#jc-context');
         // The separate bill card includes full effect text and can use more than two lines.
         const table=$('#jc-election');
         if(!context.classList.contains('jc-law')&&rect(context).height-(table?rect(table).height+1:0)>38)issues.push('맥락 2줄 초과 '+context.textContent);
         if(table&&(rect(table).height>83||rect(table).bottom>rect($('#choices')).top+1||table.scrollWidth>table.clientWidth+1||rect($('#choices')).height<42))issues.push('의장 선출표 크기 또는 선택지 겹침');
         const actual=window.JohnCompany.legalActions(s);
         const idx=actual.findIndex(a=>a.key===action.key);
         let extra=0;
         const cat=all('#choices [data-category]').find(b=>b.dataset.category===(action.category||'일반 선택'));
         if(cat){extra++;cat.click()}
         const button=()=>$('#choices [data-action="'+idx+'"]');
         if(action.type==='castVote'){
           const cur=+$('#choices strong').textContent.match(/\d+/)[0];
           const times=action.cashVotes-cur;
           for(let i=0;i<Math.abs(times);i++)$('#choices [data-vote="'+Math.sign(times)+'"]').click();
           extra+=Math.abs(times);
         }
         const el=button()||all('#choices [data-action]').find(b=>actual[+b.dataset.action].title===action.title&&actual[+b.dataset.action].detail===action.detail);
         if(!el)issues.push('선택 없음 '+action.title);
         extra+=(measure(el)?.cost||0)+Number(window.JohnCompanyApp.needsConfirm(s,action));
         if(cat)$('#choice-path [data-back]').click();
         for(const v of ['personal','public','board']){
           nav(v);
           if(v==='personal'){
             const sizes=all('#personal .stats .jc-fact strong').map(e=>getComputedStyle(e).fontSize);
             if(sizes.length!==4||new Set(sizes).size!==1)issues.push('가문 금고 글자 크기');
           }
           if(rect($('#dock')).bottom>rect($('#mobile-nav')).top+1||rect($('#table')).bottom>rect($('#dock')).top+1)issues.push('겹침 '+v);
           for(const e of all('#app :is(small,button,span,b,strong,i)'))if(e.textContent.trim()&&e.getClientRects().length&&parseFloat(getComputedStyle(e).fontSize)<11)issues.push('작은 글자 '+e.textContent.slice(0,16));
         }
         return {op,issues:[...new Set(issues)],items,extra,total:items.reduce((a,v)=>a+v.cost,extra)};
       },[s,action]);
       if(!out.length){
         // Exercise details through the same panel renderer used by map and menu buttons.
         const checks=await frame.locator('body').evaluate(()=>{
           const app=window.JohnCompanyApp,s=app.getState(),D=window.JohnCompany.D;
           const panel=document.getElementById('panel'),content=document.getElementById('panel-content');
           const errors=[],before=JSON.stringify(s);
           for(const [kind,arg,expected] of [
             ['player',0,'가문 금고'],['opponents',null,'권력 점수'],['choices',null,s.prompt.title.split(' · ')[0]],
             ['office','director','직책 금고'],['region','bombay','지배 상태'],['order',s.orders[0].id,'무역 거점 수익'],
             ['sea',0,'사령관'],['sea',0,'관구장 금고'],['sea',0,'시크 연맹'],['region','bombay','방어력'],['law','calico','독립 상회'],['policies',null,'총리 다이얼'],['policies',null,'대상'],['law',Object.keys(D.laws)[0],null],['card',s.display.find(Boolean),null],
             ['records',null,'시나리오'],['playback',null,'모든 선택 확인하기'],['rules',null,'라운드와 단계'],['deal',null,'내가 받을 것']
           ]){
             app.showPanel(kind,arg);
             const text=content.textContent;
             if(!text||expected&&!text.includes(expected)||/ · |undefined|NaN/.test(text))errors.push([kind,text.slice(0,130)]);
             panel.close();
           }
           if(before!==JSON.stringify(app.getState()))errors.push('열람 중 게임 변경');
           return errors;
         });
         assert.deepEqual(checks,[]);
       }
       row.seed=seed;row.step=step;out.push(row);
       if(row.issues.length)failures.push([seed,step,row.op,row.issues]);
       if(dir&&out.findIndex(a=>a.op===row.op)===out.length-1)await snap('audit-'+row.op);
     }
     s=E.act(s,action);
   }
 }
 const avg=rows=>rows.reduce((n,r)=>n+r.total,0)/rows.length;
 const groups=Array.from(new Set(out.map(r=>r.op)),op=>{const rows=out.filter(r=>r.op===op);return [op,rows.length,+avg(rows).toFixed(3)]});
 const mean=avg(out);
 console.log(JSON.stringify({points:out.length,mean,score:100-6*mean,groups,issues:failures.length,examples:failures.slice(0,8)}));
 if(dir)fs.writeFileSync(path.join(dir,'access.json'),JSON.stringify(out));
 assert.equal(failures.length,0);assert(mean<=3&&groups.every(g=>g[2]<=6));assert.deepEqual(errors,[]);
}finally{await b.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
