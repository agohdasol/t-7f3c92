// Isolated saves only. Validate touch, drawer layout, and project/technology bindings.
const {run}=require('./native-r5-check.cjs'),assert=require('node:assert/strict'),fs=require('node:fs');
if(!process.argv[2])process.argv.push('shackleton','seti');
process.env.REPORT='panels53';
run(async({page,id,open,ready,entry,site})=>{
  const pause=ms=>page.waitForTimeout(ms);
  let f;
  const snap=async label=>page.screenshot({path:'work/r5/'+id+'-53-'+label+'.png',scale:'css'});
  async function load(phase,w,h,change){
    const state=JSON.parse(fs.readFileSync('tools/table-r3-fixtures/'+id+'-'+phase+'.json','utf8'));
    change?.(state);
    const raw=JSON.stringify({format:id+'-save-v1',state,...(id==='shackleton'?{version:1,checkpoints:[],branch:null}:{ui:{}})});
    await page.setViewportSize({width:w,height:h});
    await page.goto(site);
    await page.evaluate(async ([id,raw])=>{const a=SoloShelf;await a.store.flush();a.storage.setItem(a.catalog[id].key,raw);await a.store.flush()},[id,raw]);
    f=await open();await ready(f);return state;
  }
  async function tap(sel){await f.locator(sel).first().tap({timeout:3000});await pause(150)}
  const current=()=>f.evaluate(()=>window.ChoiceOverviewScope.read());
  const sizes=[[412,740],[375,812],[1440,900]];
  for(const [w,h] of sizes){
    const phone=w<=760;
    const state=await load('late',w,h);
    if(id==='seti'){
      const box=phone?'#v-sheet-content':'#v-left';
      if(phone)await tap('[data-v-tab=personal]');
      const group=box+' .v-slot-group',list=f.locator(group);
      assert.equal(await list.count(),3);
      const who=state.players[state.current],mine=who.tech.slice().sort();
      const owned=await f.locator(box+' .v-tech-slot.owned').evaluateAll(nodes=>nodes.map(n=>n.dataset.vTech).sort());
      const names=await f.locator(box+' .v-tech-slot.owned').evaluateAll(ns=>ns.map(n=>n.firstChild.textContent).sort());
      const fonts=await f.locator(box).evaluate(el=>['.v-personal-heading h2','.v-resource-grid span','h3'].map(sel=>getComputedStyle(el.querySelector(sel)).fontSize));
      entry['tech'+w]={owned,fonts};
      assert.deepEqual(fonts,['13px','13px','13px']);
      assert.deepEqual(owned,mine);
      assert.equal(await f.locator(box+' .v-tech-slot').count(),12);
      await list.first().evaluate(el=>el.scrollIntoView({block:'start'}));await pause(120);await snap('tech'+w);
      if(phone){
        await tap('[data-v-tab=board]');await tap('[data-v-boardtab=tech]');
        assert(!await f.locator(box).innerText().then(s=>s.includes('공전 예정')));
        assert.equal(await f.locator(box+' .v-technology').count(),12);
        await f.locator(box+' s.v-known-tech').first().evaluate(el=>el.scrollIntoView({block:'center'}));
        await snap('board'+w);
      }
      const known=f.locator((phone?box:'#v-tech')+' s.v-known-tech');
      assert.deepEqual((await known.allInnerTexts()).sort(),names);
      continue;
    }
    const box=phone?'#moon-body':'#board';
    await tap('#views [data-view=projects]');
    await snap('projects'+w);
    const grid=f.locator(box+' .project-catalog');
    const check=await grid.evaluate(el=>{
      const rect=el.getBoundingClientRect();
      const pairs=[...el.querySelectorAll('.project-pair')];
      return {scroll:el.scrollHeight-el.clientHeight,width:el.scrollWidth-el.clientWidth,
        visible:pairs.every(x=>{const b=x.getBoundingClientRect();return b.top>=rect.top-1&&b.bottom<=Math.min(innerHeight,rect.bottom)+1}),
        cards:pairs.map(g=>[...g.querySelectorAll('[data-card]')].map(c=>c.dataset.card)),
        sameRow:pairs.every(g=>{const [a,b]=[...g.querySelectorAll('.project-offer')].map(x=>x.getBoundingClientRect());return a.y===b.y&&a.right<=b.left}),
        titles:[...el.querySelectorAll('.offer-heading b')].map(b=>[getComputedStyle(b).color,b.scrollWidth-b.clientWidth])};
    });
    entry['grid'+w]=check;
    assert.deepEqual(check.cards,state.selectedCorporations.map(k=>state.corporations[k].row));
    assert(check.sameRow&&check.visible&&check.width<=1&&check.scroll<=1);
    assert.equal(await f.locator('[data-board-page]').count(),0);
    await tap(box+' .offer-details');
    assert(await f.locator('#panel[open] .project-card').isVisible());
    await page.locator('#table-popup-close').tap();await pause(150);
    if(phone)await tap('#moon-drawer header >button');
    await tap('#views [data-view=corporations]');
    assert.equal(await f.locator(box+' .corporation-board').count(),3);
    assert.equal(await f.locator('[data-board-page]').count(),0);
    const scroller=f.locator(phone?'#moon-body':'#board .corporation-stream');
    const scrolled=await scroller.evaluate(el=>{el.scrollTop=el.scrollHeight;return el.scrollTop});
    if(phone)assert(scrolled>0);
    await pause(120);await snap('companies'+w);
    assert.deepEqual((await current()).players,state.players);
  }
  if(id==='seti'){
    const st=await load('late',412,740,s=>{
      const from=s.players[0],to=s.players[s.current],installed=from.computerTech.pop();
      from.tech.splice(from.tech.indexOf(installed.id),1);
      to.tech.push(installed.id);to.computerTech.push(installed);
    });
    await tap('[data-v-tab=personal]');
    const box='#v-sheet-content';
    assert.equal(await f.locator(box+' .v-computer-slots>*').count(),4);
    const installed=st.players[st.current].computerTech[0];
    assert.equal(await f.locator(box+' .v-computer-slots button').evaluate(b=>b.style.gridColumn),String(installed.slot+1));
    assert.equal(await f.locator(box+' .v-tech-slot.owned').count(),st.players[st.current].tech.length);
    await snap('installed');
    await tap(box+' .v-tech-slot[data-v-tech="'+installed.id+'"]');
    assert((await f.locator(box).innerText()).includes('컴퓨터'));
    await tap('[data-v-tab=board]');await tap('[data-v-boardtab=tech]');
    assert.equal(await f.locator(box+' .v-technology s').count(),st.players[st.current].tech.length);
    assert(!await f.locator(box+' .v-rotation').count());
    assert.deepEqual((await current()).players,st.players);
  }
  if(id==='shackleton'){
    const original=await load('first',412,740);
    for(const target of ['[data-row]','.hex-sector']){
      const map=f.locator('#board .crater-svg');
      const unit=Number(await map.getAttribute('data-unit'));
      await tap('#board '+target);
      assert(await f.locator('#panel.moon-sheet[open]').isVisible());
      assert(Number(await map.getAttribute('data-unit'))<=unit);
      assert.deepEqual((await current()).players,original.players);
      await page.locator('#table-popup-close').tap();await pause(180);
    }
    await load('first',412,740,s=>s.queue=[{op:'PROJECT',owner:s.current,free:true}]);
    await snap('fund');
    const funding=f.locator('#moon-body .project-fund');
    assert.equal(await funding.count(),6);
    assert(await funding.evaluateAll(nodes=>nodes.every(n=>n.getBoundingClientRect().bottom<=innerHeight)));
    const card=await funding.first().evaluate(b=>b.parentElement.querySelector('[data-card]').dataset.card);
    await funding.first().tap();await pause(250);
    assert((await current()).players[0].projects.includes(card),'funding must choose the displayed card');
  }
});
