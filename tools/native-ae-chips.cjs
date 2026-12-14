// Run from the checkout with node tools/native-ae-chips.cjs. No real browser profile or save is used.
const {run}=require('./native-r5-check.cjs'),fs=require('node:fs'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const id='andromedasedge',out='work/r5/ae-chips/',base='2c3f7c2',bundle='assets/2026-12-14-native-r52/'+id+'.js';
const previous=execFileSync('git',['show',base+':'+bundle],{maxBuffer:2500000});
fs.mkdirSync(out,{recursive:true});
process.argv.splice(2,Infinity,id);
process.env.REPORT='ae-chips';
run(async({page,entry,open,ready,site})=>{
  let before=false;
  await page.route('**/'+bundle+'*',route=>before?route.fulfill({body:previous,contentType:'text/javascript'}):route.continue());
  for(const phase of ['four','first','late']){
    const state=JSON.parse(fs.readFileSync('tools/table-r3-fixtures/'+id+'-'+phase+'.json','utf8'));
    if(phase==='four'){
      assert.deepEqual(state.players.map(p=>p.isAI),[false,true,true,true]);
      assert(state.turn>=2&&state.board.some(t=>t.leaders.every(n=>n>0)));
      assert(state.raiders.some(r=>state.players.filter(p=>p.ships.some(s=>s.status==='region'&&s.at===r.at)).length>=2));
    }
    for(const [width,height] of [[412,740],[375,812],[360,740],[320,740]]){
      await page.setViewportSize({width,height});
      const versions=['after'];
      if(phase!=='first')versions.push('depleted');
      if(phase==='four'&&width===412)versions.unshift('before');
      if(phase==='four'&&[360,412].includes(width))versions.push('mixed','overflow');
      for(const version of versions){
        before=version==='before';
        await page.goto(site);
        await page.evaluate(async ([id,state,version])=>{
          // Stress only disposable copies. Keep the legal four-player fixture intact.
          const place=(s,at)=>Object.assign(s,{status:'region',at});
          if(version==='depleted'){
            for(const t of state.board)if(t.kind==='planet'||t.kind==='nebula')t.moons=[];
            // Keep a single satellite for comparison on the same map.
            state.board.find(t=>t.id==='0:1').moons=['m33'];
          }
          if(version==='overflow')for(const p of state.players)for(const s of p.ships)place(s,'2:2');
          if(version==='mixed'){
            for(const [i,s] of state.players[0].ships.entries())if(i===1||i===2||i>=6)place(s,'0:3');
            for(const s of state.players[1].ships.slice(0,3))place(s,'2:3');
            state.raiders.push({...state.raiders[0],uid:90,at:'2:3',def:'r3'});
          }
          const a=SoloShelf,key=a.catalog[id].key;
          await a.store.flush();a.storage.setItem(key,JSON.stringify({format:id+'-save-v1',state,ui:{seenNotices:[]}}));await a.store.flush();
        },[id,state,version]);
        const f=await open();await ready(f);
        const tap=async sel=>{await f.locator(sel).first().tap({timeout:2500});await page.waitForTimeout(200)};
        for(let n=0;n<8&&await f.locator('#notice-dialog[open]').count();n++){
          await f.locator('#notice-dialog [data-notice-confirm]').last().tap({timeout:3000});await page.waitForTimeout(200);
        }
        const map=f.locator('#board .starmap');
        await map.waitFor({timeout:3500});await f.evaluate(()=>document.fonts.ready);await page.waitForTimeout(300);
        assert.equal(await f.evaluate(()=>ChoiceOverviewScope.read().turn),state.turn);
        const key=phase+'-'+width+'-'+version;
        const capture=name=>page.screenshot({path:out+key+name+'.png',scale:'css',animations:'disabled'});
        if(version==='depleted'){
          await capture('');
          const depleted=entry[key]=await map.evaluate(inspect,await f.evaluate(()=>ChoiceOverviewScope.read()));
          assert.deepEqual(depleted.errors,[]);
          assert.equal(await map.locator('.ae-instant').count(),state.board.filter(t=>t.kind==='planet').length-1);
          await tap(phase==='four'?'.starmap [data-region="2:2"]':'.starmap [data-region="0:3"]');
          assert.match(await f.locator('#panel-content').innerText(),/위성 소진 · 발사 즉시 보상/);
          continue;
        }
        if(version==='mixed'){
          await capture('');
          const mixed=await map.evaluate(inspect,await f.evaluate(()=>ChoiceOverviewScope.read()));
          assert.deepEqual(mixed.errors,[]);
          assert.equal(await map.locator('[data-region="0:3"] .fleet-piece').count(),4);
          assert.equal(await map.locator('[data-region="0:3"] [data-kind=transport] svg').count(),2);
          assert.equal(await map.locator('[data-region="2:3"] .fleet-piece b').innerText(),'3');
          await tap('#raider-legend');
          assert.match(await f.locator('#panel-content').innerText(),/츄파 뱀프라/);
          entry[key]=mixed;
          continue;
        }
        if(version==='overflow'){
          const selector='.starmap [data-region="2:2"]';
          const fleet=map.locator('[data-region="2:2"] .ae-ships');
          const hidden=Number(await fleet.locator('.ae-more').textContent());
          assert.equal(hidden+await fleet.locator('.piece').count(),17);
          assert.equal(await fleet.locator('.raider-piece:last-child').count(),1);
          await capture('');
          await tap(selector);
          const list=await f.locator('#panel-content').innerText();
          for(const p of state.players)assert(list.includes(p.name+' · 수송선'));
          entry[key]={hidden,playersInSheet:4,raiderLast:true};
          continue;
        }
        await capture('');
        if(before)continue;
        const audit=async title=>{
          const report=entry[key+title]=await map.evaluate(inspect,state);
          if(report.errors.length)console.error(key+title,JSON.stringify(report.errors.slice(0,8)));
        };
        await audit('');
        await tap(phase==='four'?'.starmap [data-region="2:2"]':'.starmap [data-region="2:1"]');
        await capture('-tile');await audit('-tile');
        const details=await f.locator('#panel-content').innerText();
        assert.match(details,/맨 위 위성 보상/);
        if(phase==='four'){
          assert.match(details,/나 · 수송선 1척/);assert.match(details,/AI 3 · 수송선 1척/);
          assert.match(details,/약탈자/);await tap('.starmap [data-region="1:1"]');
          assert.equal((await f.locator('#panel-content').innerText()).match(/지도자 1명/g)?.length,4);
        }
        await page.locator('#table-popup-close').tap();await page.waitForTimeout(200);
        await tap('.native-key');
        assert.match(await f.locator('.board-key').innerText(),/왼쪽 색 점 하나는 지도자 한 명/);
        assert.equal(await f.evaluate(()=>ChoiceOverviewScope.read().turn),state.turn);
      }
    }
  }
  for(const test of Object.values(entry))if(test?.errors)assert.deepEqual(test.errors,[]);
});

// Measure the actual dots, rewards, numbers and sloping tile boundaries.
function inspect(map,state){
  const rect=n=>n.getBoundingClientRect(),all=(el,q)=>[...el.querySelectorAll(q)];
  const errors=[],items=[],tiles=all(map,'.hex'),board=rect(map);
  const result={tiles:tiles.length,outside:0,collisions:0,missing:0,leaderRows:0,dots:0,moons:0,rewards:0,choices:0,errors};
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const overlap=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>.25&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>.25;
  const rows=new Map(),kinds=['transport','fighter','scienceVessel','cruiser'];
  const key=document.getElementById('raider-legend'),nav=key.parentElement;
  const icons=all(key,'.ae-ship-key svg').map(svg=>svg.firstChild.getAttribute('d'));
  if(new Set(icons).size!==4||!['수송선','전투기','과학선','중순양함'].every(label=>key.textContent.includes(label)))errors.push('ship key');
  if(nav.scrollWidth>nav.clientWidth+1||key.scrollWidth>key.clientWidth+1||key.scrollHeight>key.clientHeight+1)errors.push('clipped key');
  for(const r of state.raiders)if(!key.textContent.includes(AndromedasEdge.D.raiders[r.def].name))errors.push('raider name');
  for(const t of state.board){
    const tile=tiles.find(el=>el.dataset.region===t.id);
    const one=q=>tile.querySelector(q),many=q=>all(tile,q),box=rect(tile);
    const num=one('.tile-number').textContent,tip=parseFloat(tile.style.getPropertyValue('--tip'));
    const error=(why,note='')=>errors.push([num,why,note]);
    if(box.top<board.top-.5||box.bottom>board.bottom+.5||box.left<board.left-.5||box.right>board.right+.5)error('map edge');
    if(rows.has(t.r)&&rows.get(t.r)!==box.height)error('row height');
    rows.set(t.r,box.height);
    const check=(what,actual,expected)=>{
      if(!same(actual,expected)){result.missing++;error(what,[actual,expected])}
    };
    const expected=count=>state.players.map(p=>[p.id,count(p),p.color]).filter(x=>x[1]);
    check('leaders',many('.leader-piece').map(el=>[+el.dataset.player,el.children.length,el.style.getPropertyValue('--piece')]),expected(p=>t.leaders[p.id]));
    check('ships',many('.fleet-piece').map(el=>[+el.dataset.player,el.dataset.kind,+el.dataset.count,el.style.getPropertyValue('--piece')]),
      state.players.flatMap(p=>kinds.map(k=>[p.id,k,p.ships.filter(s=>s.status==='region'&&s.at===t.id&&s.kind===k).length,p.color]).filter(row=>row[2])));
    check('raiders',many('.raider-piece').reduce((a,b)=>a+Number(b.dataset.count),0),state.raiders.filter(r=>r.at===t.id).length);
    for(const piece of many('.ae-ships .piece')){
      const n=+piece.dataset.count,list=all(piece,'svg'),label=piece.querySelector('b');
      check('icons',list.length,n===2?2:1);
      check('count',label?.textContent,n>=3?String(n):undefined);
      if(rect(piece).bottom<box.top+box.height*.45)error('ship position');
      for(const [i,svg] of list.entries()){
        if(!rect(svg).width||!rect(svg).height||i&&rect(list[i-1]).right>=rect(svg).left||label&&rect(label).left<=rect(svg).right)error('ship overlap');
        if(piece.matches('.fleet-piece')){
          check('key symbol',svg.firstChild.getAttribute('d'),icons[kinds.indexOf(piece.dataset.kind)]);
          const rgb=state.players[+piece.dataset.player].color.slice(1).match(/../g).map(c=>parseInt(c,16));
          check('player color',getComputedStyle(svg).fill,'rgb('+rgb.join(', ')+')');
        }
      }
    }
    check('facility',!!one('.planet-building .ae-building-icon'),t.kind==='planet');
    const plan=one('.tile-development-plan');
    if(plan){
      const b=rect(one('.tile-development-plan .ae-building-icon'));
      if(b.left>box.left+7||b.bottom-b.height/2<=box.top+box.height/2)error('planned facility not at lower left');
    }
    if(t.development&&!one('.ae-center .tile-development'))error('built facility moved');
    if(t.bonus.credit)check('credit icon',!!one('.tile-bonus-resources .ae-resource-credit svg'),true);
    let prev;
    for(const row of many('.leader-piece')){
      const dots=all(row,'.ae-dot').map(rect);
      result.leaderRows++;result.dots+=dots.length;
      if(row.textContent.trim()||!dots.length||dots[0].left>box.left+7)error('not dots on left');
      if(dots.some((d,i)=>d.top!==dots[0].top||d.width>4||(dots.length<=3&&d.width!==4)||Math.abs(d.width-d.height)>.1||i&&dots[i-1].right>=d.left))error('leader row');
      if(prev&&(prev.bottom>=dots[0].top||prev.left!==dots[0].left))error('player rows');
      prev=dots[0];
    }
    const moon=one('.ae-top-moon'),top=window.AndromedasEdge.D.moons[t.moons[0]];
    const instant=one('.ae-instant');
    const resource=t.kind==='planet'&&!t.moons.length?AndromedasEdge.tileDef(t).resource:null;
    check('instant',instant?.textContent,resource?'즉시':undefined);
    if(instant){
      check('instant resource',all(instant,'[data-resource]').map(i=>i.dataset.resource),[resource]);
      const svg=instant.querySelector('svg');
      if(!svg||rect(svg).width<10||rect(svg).height<10||rect(one('.ae-instant-label')).right>rect(svg).left)error('instant icon');
    }
    check('top moon',!!moon,!!top);
    const reward=moon||instant;
    if(reward)for(const part of [reward,...all(reward,'span,svg')]){
      const css=getComputedStyle(part);
      if(css.backgroundColor!=='rgba(0, 0, 0, 0)'||css.backgroundImage!=='none'||css.boxShadow!=='none'||parseFloat(css.borderWidth)>0)error('reward background');
    }
    if(moon&&top){
      const icons=all(moon,'[data-resource]');
      result.moons++;result.rewards+=icons.length;
      if(top.choice)result.choices++;
      check('reward',icons.map(i=>i.dataset.resource),Object.entries(top.resources).flatMap(([k,n])=>Array(n).fill(k)));
      check('choice',moon.classList.contains('ae-either'),top.choice);
      if(moon.textContent.trim()||box.right-rect(moon).right>6||icons.some(i=>!i.querySelector('svg')))error('reward icons');
    }
    const title=one('.region-name'),number=rect(one('.tile-number'));
    if(title.scrollWidth>title.clientWidth||parseFloat(getComputedStyle(title).fontSize)<12)error('title truncated');
    if(number.left<box.left+box.width/2||number.top<box.top+box.height/2||number.width>14)error('number');
    if(one('.raider-piece')&&!one('.ae-ships').lastElementChild.matches('.raider-piece'))error('raider order');
    for(const badge of many('.tile-number,.region-name,.ae-dot,.fleet-piece,.raider-piece,.ae-top-moon,.ae-instant,.planet-building,.tile-damage,.tile-bonus-resources,.ae-ships>.ae-more')){
      const b=rect(badge);
      const margin=Math.min(b.left-box.left,box.right-b.right);
      const inset=Math.max(0,tip*(1-2*margin/box.width));
      const clipped=Math.min(b.top-box.top,box.bottom-b.bottom)<inset-.25||margin<-.25||!b.width||!b.height;
      if(clipped){result.outside++;error('outside',[badge.className,margin,b.top-box.top,box.bottom-b.bottom,inset])}
      items.push({num,b,label:badge.className});
    }
  }
  for(const [i,a] of items.entries())for(const b of items.slice(i+1)){
    if(overlap(a.b,b.b)){result.collisions++;errors.push(['overlap',a.num,a.label,b.num,b.label])}
  }
  if(!result.dots||!result.moons||tiles.length!==state.board.length)errors.push('missing data');
  return result;
}
