// Checks real native UIs using isolated saves. Run from repository root.
const {run}=require('./native-r5-check.cjs'),assert=require('node:assert/strict'),fs=require('node:fs');
const games=['worldorder','nippon','redcathedral'];
if(!process.argv[2]) process.argv.push(...games);
process.env.REPORT=process.env.REPORT||'native-regions';
run(async({id,entry,save,page,open,ready})=>{
 await page.setViewportSize({width:412,height:740});
 const phase=id==='worldorder'?'first':'late';await save(phase);
 let f=await open();await ready(f);
 const sizes=[[360,740],[412,740],[1440,900]];
 const resize=async(width,height)=>{await page.setViewportSize({width,height});await page.waitForTimeout(90)};
 const tap=async sel=>{await f.locator(sel).first().click({timeout:2000});await page.waitForTimeout(120)};
 const data=JSON.parse(fs.readFileSync('work/r5/'+id+'-'+phase+'.save','utf8'));
 async function reload(){
   await page.evaluate(async ([id,raw])=>{
    const a=SoloShelf;await a.store.flush();a.storage.setItem(a.catalog[id].key,raw);await a.store.flush();
   },[id,JSON.stringify(data)]);
   f=await open();await ready(f);
 }
 if(id==='worldorder'){
   const expected=new Set(Object.values(data.state.board).flatMap(z=>z.countries.flat())),found=new Set();
   for(let draw=0;draw<Math.max(...Object.values(data.state.board).map(z=>z.countries[0].length));draw++){
    if(draw){
      for(const z of Object.values(data.state.board)){
       const deck=z.countries[0];if(deck.length>1)deck.push(deck.shift());
      }
      await reload();
    }
    for(const [w,h] of sizes){
     await resize(w,h);
     const result=await f.evaluate(()=>{
      const state=ChoiceOverviewScope.read(),E=WorldOrder,ids=[],errors=[],board=document.querySelector('#board');
      if(document.querySelector('#interest,[data-panel=interest]'))errors.push('interest');
      if(board.scrollWidth>board.clientWidth+1)errors.push('horizontal');
      for(const region of E.B.regions){
        const el=board.querySelector('[data-region="'+region.id+'"]'),cards=[...el.querySelectorAll('.wo-card')];
        const countries=E.visibleCountries(state,region.id);
        if(countries.length!==cards.length)errors.push(region.id);
        countries.forEach((id,i)=>{
          const c=E.COUNTRY[id],card=cards[i];ids.push(id);
          if(card.dataset.country!==id||card.querySelector('.wo-value').innerText!=c.value||card.querySelector('strong').textContent!==(c.label||c.name))errors.push(id);
          if(card.scrollWidth>card.clientWidth+1)errors.push('cut '+id);
          for(const field of ['exports','imports','bases','blocked']){
            const group=card.querySelector('[data-field="'+field+'"]'),v=c[field];
            if(!Object.keys(v).length){if(group)errors.push(id+field);continue}
            if(!group?.querySelector('svg')){errors.push(id+field);continue}
            const marks=[...group.querySelectorAll('i')];
            if(Array.isArray(v)){
              const abr={usa:'미',eu:'유',russia:'러',china:'중'};
              if(marks.map(m=>m.textContent).join()!==v.map(p=>abr[p]).join())errors.push([id,field,v,marks.map(m=>m.textContent)]);
            }else{
              const goods=Object.fromEntries(marks.map(m=>[m.dataset.good,Number(m.querySelector('b')?.textContent||1)]));
              if(JSON.stringify(v)!==JSON.stringify(goods))errors.push([id,field,v,goods]);
            }
          }
        });
      }
      return {ids,errors};
     });
     assert.deepEqual(result.errors,[]);for(const id of result.ids)found.add(id);
    }
   }
   entry.cards=found.size;assert.deepEqual(found,expected);
   await tap('#board [data-region=europe]');assert(await f.locator('#panel[open]').count());
 }else if(id==='nippon'){
   for(const [w,h] of sizes){
    await resize(w,h);
    const issues=await f.evaluate(()=>{
      const s=ChoiceOverviewScope.read(),D=NipponEngine.D,errors=[];
      for(const [r,z] of s.regions.entries()){
        const region=document.querySelector('#board [data-region="'+r+'"]');
        if(region.textContent.includes('확대'))errors.push('zoom');
        for(const [i,m] of z.markets.entries()){
          const market=region.querySelectorAll('.market')[i],h=market.querySelector('h4');
          if(!h.offsetWidth||h.textContent!=='시장 '+(i+1))errors.push(r+' label');
          for(const [j,t]of m.tokens.entries()){
            const cell=market.querySelectorAll('.market-cell')[j],n=cell.querySelector('.influence,.npc');
            if(!n.offsetWidth||Number(n.textContent)!==(t?t.value:D.npc[j])||n.dataset.owner!==t?.player.toString())errors.push([r,i,j]);
          }
        }
      }
      const stops=[...document.querySelectorAll('#board .mission-stop')];
      if(stops.length!==s.destinations.length)errors.push('mission');
      stops.forEach((el,i)=>{
        const z=s.destinations[i],ids=[...el.querySelectorAll('.mission-ship')].map(c=>Number(c.textContent)-1);
        if(!el.innerText.includes(D.departmentByColor[z.color].nameKo.split(' ')[0])||ids.join()!==z.ships.join())errors.push([i,ids]);
      });
      return errors;
    });
    assert.deepEqual(issues,[]);
    await tap('#views [data-view=hiring]');
    const q=await f.evaluate(()=>{
     const s=ChoiceOverviewScope.read(),queue=document.querySelector('#board .queue');
     return {rows:[...queue.querySelectorAll(':scope>span')].map(el=>[...el.querySelectorAll('.worker')].map(n=>n.getAttribute('aria-label'))),
      expected:s.queue.map(r=>r.workers.map(c=>NipponEngine.D.departmentByColor[c].nameKo+' 노동자')),
      visible:queue.getBoundingClientRect().bottom<=document.querySelector('#board').getBoundingClientRect().bottom+1};
    });
    assert.deepEqual(q.rows,q.expected);assert(q.visible);entry.rows=q.rows.length;
    await tap('#views [data-view=map]');
   }
   await tap('#board [data-region-panel]');assert.equal(await f.locator('.map-zoom .market-cell:visible').count(),8);
   // Stress the longest train track, shared destinations and all six rows of the queue.
   data.state=await f.evaluate(()=>{
     const s=NipponEngine.newGame({players:4,humans:1,seed:'ui',firstPlayer:1});
     s.destinations[0].ships=[0,1,2,3];
     for(const p of s.players)p.ships=1;
     return s;
   });
   await resize(360,740);await reload();
   entry.ships=await f.locator('#board .mission-stop').first().locator('.mission-ship').allTextContents();
   assert.deepEqual(entry.ships,['1','2','3','4']);
   assert(await f.evaluate(()=>[...document.querySelectorAll('#board .region')].every(el=>{
     const train=el.querySelector('.train-row'),label=el.querySelector('.region-heading');
     return label.getBoundingClientRect().right<=train.getBoundingClientRect().left;
   })));
   await tap('#views [data-view=hiring]');
   assert.equal(await f.locator('#board .queue>span').count(),6);
   assert(await f.evaluate(()=>document.querySelector('.queue').getBoundingClientRect().bottom<=document.querySelector('#board').getBoundingClientRect().bottom));
 }else if(id==='redcathedral'){
   for(const [w,h]of sizes){
    await resize(w,h);
    const stat=entry[w]=await f.evaluate(()=>{
      const box=q=>document.querySelector(q).getBoundingClientRect();
      return {width:box('#cathedral').width,height:box('#cathedral').height,mat:box('#personal-board').height,
       workshops:new Set([...document.querySelectorAll('#personal-board .mat-workshop')].map(el=>el.offsetTop)).size,
       hidden:!box('#market-view').width&&!box('#cities-view').width};
    });
    assert(stat.hidden&&stat.workshops===1&&stat.width>w*.4&&stat.mat<175);
    const costs=await f.evaluate(()=>{
      const G=RedCathedral;
      return G.cards(ChoiceOverviewScope.read()).map(card=>{
        const el=document.querySelector('#cathedral [data-card="'+card.id+'"] .cost');
        const shown=Object.fromEntries([...el.querySelectorAll('.resource')].map(item=>{
          const icon=item.querySelector('.cube'),count=item.querySelector('b');
          const r=icon.getBoundingClientRect(),n=count.getBoundingClientRect();
          if(getComputedStyle(icon).visibility!=='visible'||!r.width||!n.width||r.right>n.left+1)throw Error('Material icon or count hidden on '+card.id);
          return [G.R.find(k=>icon.classList.contains(k)),Number(count.textContent)];
        }));
        return {id:card.id,shown,expected:card.built?{}:G.remaining(card)};
      });
    });
    assert(costs.length);
    for(const c of costs)assert.deepEqual(c.shown,c.expected,c.id);
   }
   for(const view of ['market','cities','cathedral']){
    await tap('#board-tabs [data-view='+view+']');assert(await f.locator('#'+view+'-view:visible').count());
   }
   for(const [w,h]of sizes){
    await resize(w,h);
    const issues=await f.evaluate(()=>{
      const G=RedCathedral,s=ChoiceOverviewScope.read();
      return G.cards(s).filter(c=>{
        const el=document.querySelector('#cathedral [data-card="'+c.id+'"]');
        const reward=el.querySelector('.section-reward'),tile=el.querySelector('.section-workshop');
        const [p,m]=reward.querySelectorAll('b');
        const extra=Number(!c.built&&s.foreman===c.tower&&s.guilds.some(g=>g.id==='foremen'));
        if(!reward.offsetWidth||reward.querySelectorAll('svg').length!==2||+p.textContent!==c.rp+extra||+m.textContent!==c.money)return true;
        if(!c.workshop)return !!tile;
        return !tile?.offsetWidth||!tile.firstElementChild.getBoundingClientRect().width||
          !tile.title.includes(G.D.workshopName(c.workshop))||
          tile.getBoundingClientRect().bottom>reward.getBoundingClientRect().top+1;
      }).map(c=>c.id);
    });
    assert.deepEqual(issues,[]);
   }
   await resize(360,740);
   await tap('#cathedral .section:has(.section-workshop) .section-workshop');
   assert(await f.locator('#panel:visible').count());
   assert.match(await f.locator('#panel-content').innerText(),/공방/);
   await page.locator('#table-popup-close').click({timeout:2000});
   await tap('#board-tabs [data-view=overview]');
   assert.equal(await f.locator('#cathedral .section-reward:visible').count(),0);
   assert(await f.locator('#cathedral .section-workshop:visible').count());
 }
});
