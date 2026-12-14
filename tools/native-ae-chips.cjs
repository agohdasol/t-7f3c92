// Run from the checkout with node tools/native-ae-chips.cjs. No real browser profile or save is used.
const {run}=require('./native-r5-check.cjs'),fs=require('node:fs'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const id='andromedasedge',out='work/r5/ae-chips/',base='4c8c81b',bundle='assets/2026-12-14-native-r52/'+id+'.js';
const previous=execFileSync('git',['show',base+':'+bundle],{maxBuffer:2500000});
fs.mkdirSync(out,{recursive:true});
process.argv.splice(2,Infinity,id);
process.env.REPORT='ae-chips';
run(async({page,entry,open,ready,site})=>{
  let before=false;
  await page.route('**/'+bundle+'*',route=>before?route.fulfill({body:previous,contentType:'text/javascript'}):route.continue());
  for(const phase of ['four','late']){
    const state=JSON.parse(fs.readFileSync('tools/table-r3-fixtures/'+id+'-'+phase+'.json','utf8'));
    if(phase==='four'){
      assert.deepEqual(state.players.map(p=>p.isAI),[false,true,true,true]);
      assert(state.turn>=2&&state.board.some(t=>t.leaders.every(n=>n>0)));
      assert(state.raiders.some(r=>state.players.filter(p=>p.ships.some(s=>s.status==='region'&&s.at===r.at)).length>=2));
    }
    for(const width of [412,360]){
      await page.setViewportSize({width,height:740});
      const versions=['after'];
      if(phase==='four'&&width===412)versions.unshift('before');
      if(phase==='four'&&width===360)versions.push('overflow');
      for(const version of versions){
        before=version==='before';
        await page.goto(site);
        await page.evaluate(async ([id,state,version])=>{
          // Only this disposable copy exceeds four fleet chips. The fixture uses legal actions.
          if(version==='overflow')for(const p of state.players.slice(1,3)){
            Object.assign(p.ships.find(s=>s.status==='ready'),{status:'region',at:'2:2'});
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
        if(version==='overflow'){
          const selector='.starmap [data-region="2:2"]';
          const fleet=map.locator('[data-region="2:2"] .ae-ships');
          assert.equal(await fleet.locator('.ae-more').textContent(),'+2');
          assert.equal(await fleet.locator('.raider-piece:last-child').count(),1);
          assert.equal((await fleet.boundingBox()).height,28);
          await tap(selector);
          const list=await f.locator('#panel-content').innerText();
          for(const p of state.players)assert(list.includes(p.name+' · 수송선'));
          entry.overflow={hidden:2,playersInSheet:4,raiderLast:true};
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
        assert.match(await f.locator('.board-key').innerText(),/둥근 색 칩 = 지도자 수/);
        assert.equal(await f.evaluate(()=>ChoiceOverviewScope.read().turn),state.turn);
      }
    }
  }
  for(const test of Object.values(entry))if(test?.errors)assert.deepEqual(test.errors,[]);
});

// Measure against the sloping edges as well as the rectangle of each tile.
function inspect(map,state){
  const rect=n=>n.getBoundingClientRect(),all=(el,q)=>[...el.querySelectorAll(q)];
  const errors=[],items=[],tiles=all(map,'.hex'),board=rect(map);
  const result={tiles:tiles.length,outside:0,collisions:0,missing:0,minFont:99,maxLeaders:[0,0],maxFleetHeight:0,moons:0,minContrast:99,svgMoons:0,errors};
  const rgb=s=>s.match(/\d+/g).slice(0,3).map(Number);
  function luminance(color){
    const [r,g,b]=rgb(color).map(n=>n/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
    return .2126*r+.7152*g+.0722*b;
  }
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const overlap=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>.25&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>.25;
  const rows=new Map();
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
    const chips=q=>many(q).map(el=>[+el.dataset.player,+el.textContent,el.style.getPropertyValue('--piece')]);
    check('leaders',chips('.leader-piece'),expected(p=>t.leaders[p.id]));
    check('ships',chips('.fleet-piece'),expected(p=>p.ships.filter(s=>s.status==='region'&&s.at===t.id).length));
    check('raiders',many('.raider-piece b').reduce((a,b)=>a+Number(b.textContent),0),state.raiders.filter(r=>r.at===t.id).length);
    check('facility',!!one('.planet-building .ae-building-icon'),t.kind==='planet');
    check('moon count',+(one('.moon-stack b')?.textContent||0),t.moons.length);
    if(t.bonus.credit)check('credit icon',!!one('.tile-bonus-resources .ae-resource-credit svg'),true);
    for(const chip of many('.piece')){
      const {width,height}=rect(chip);
      if(width!==14||height!==14)error('chip size',[width,height]);
      if(chip.classList.contains('leader-piece')!== (getComputedStyle(chip).borderRadius==='50%'))error('shape');
    }
    if(one('.ae-leaders')){
      const {width,height}=rect(one('.ae-leaders'));
      result.maxLeaders=[Math.max(width,result.maxLeaders[0]),Math.max(height,result.maxLeaders[1])];
      if(height>28||width>28||height!==Math.ceil(many('.leader-piece').length/2)*14)error('leader grid');
    }
    if(one('.ae-ships')){
      const h=rect(one('.ae-ships')).height;
      result.maxFleetHeight=Math.max(h,result.maxFleetHeight);
      if(h>28||one('.raider-piece')&&!one('.ae-ships').lastElementChild.matches('.raider-piece'))error('ship grid');
    }
    const moon=one('.moon-stack');
    if(moon){
      result.moons++;
      const svg=moon.querySelector('svg'),style=getComputedStyle(moon),fg=getComputedStyle(moon.querySelector('b')).color;
      if(!svg||rect(svg).width!==12||rect(svg).height!==12||moon.textContent.includes('◔'))error('moon svg');
      if(svg)result.svgMoons++;
      const contrast=(luminance(fg)+.05)/(luminance(style.backgroundColor)+.05);
      result.minContrast=Math.min(result.minContrast,+contrast.toFixed(2));
      if(contrast<4.5||!same(rgb(fg),[203,234,254])||!same(rgb(style.backgroundColor),[8,23,42])||!same(rgb(style.borderTopColor),[127,182,220]))error('moon color');
    }
    const name=rect(one('.region-name')),number=rect(one('.tile-number'));
    if(!tile.classList.contains('empty')&&box.height>=70&&one('.ae-name').scrollWidth>one('.ae-name').clientWidth)error('title truncated');
    for(const n of many('.tile-number,.ae-name'))if(parseFloat(getComputedStyle(n).fontSize)<12)error('title font');
    if(number.top<box.top-1||number.bottom>box.bottom||number.width<4||number.left<name.left-1||number.right>name.right+1)error('number');
    // Ignore the blank shoulders beside a centered tile number on a two-line label.
    items.push({num,b:number,label:'number'},{num,b:rect(one('.ae-name')),label:'name'});
    for(const badge of many('.piece,.moon-stack,.planet-building,.tile-damage,.tile-bonus-resources,.ae-chips>.ae-more')){
      const b=rect(badge);
      const margin=Math.min(b.left-box.left,box.right-b.right);
      const inset=Math.max(0,tip*(1-2*margin/box.width));
      let clipped=Math.min(b.top-box.top,box.bottom-b.bottom)<inset-.25||margin<-.25||!b.width||!b.height;
      for(let p=badge.parentElement;p!==tile;p=p.parentElement){
        if(getComputedStyle(p).overflow!=='hidden')continue;
        const r=rect(p);
        if(b.left<r.left-.25||b.right>r.right+.25||b.top<r.top-.25||b.bottom>r.bottom+.25)clipped=true;
      }
      if(clipped){result.outside++;error('outside',[badge.className,margin,b.top-box.top,box.bottom-b.bottom,inset])}
      for(const n of [badge,...all(badge,'b,span')]){
        if(!n.getClientRects().length)continue;
        result.minFont=Math.min(result.minFont,parseFloat(getComputedStyle(n).fontSize));
      }
      items.push({num,b,label:badge.className});
    }
  }
  for(const [i,a] of items.entries())for(const b of items.slice(i+1)){
    if(overlap(a.b,b.b)){result.collisions++;errors.push(['overlap',a.num,a.label,b.num,b.label])}
  }
  if(result.minFont<12||!result.moons||tiles.length!==state.board.length)errors.push('size or missing data');
  return result;
}
