// Isolated SETI save. Compare all eight SVG tracks to the order of play, including owner zero.
const {run}=require('./native-r5-check.cjs'),assert=require('node:assert/strict'),fs=require('node:fs');
if(!process.argv[2])process.argv.push('seti');
process.env.REPORT='signals54';
run(async({page,id,open,ready,entry,site})=>{
  const state=JSON.parse(fs.readFileSync('tools/table-r3-fixtures/seti-late.json','utf8'));
  const order=['61-virginis','beta-pictoris','kepler-22','proxima-centauri','sirius-a','barnards-star','procyon','vega'];
  state.stars=order.map(key=>state.stars.find(star=>star.name===key));
  for(const star of state.stars)star.markers=[];
  state.stars[1].markers=[2,1];
  state.stars[2].markers=[1];
  state.stars[3].markers=[0,0];
  state.stars[6].winners=[2];
  state.stars[7].markers=[0,1,2];
  state.stars[0].markers=[1,2,0,1,2];
  state.stars[5].markers=[0,2,0,1];

  const raw=JSON.stringify({format:id+'-save-v1',state,ui:{}});
  for(const [width,height] of [[412,740],[375,812],[360,740],[320,640],[1440,900]]){
    await page.setViewportSize({width,height});
    await page.goto(site);
    await page.evaluate(async ([id,raw])=>{const a=SoloShelf;await a.store.flush();a.storage.setItem(a.catalog[id].key,raw);await a.store.flush()},[id,raw]);
    const f=await open();await ready(f);
    async function check(mode){
      await page.waitForTimeout(200);
      await page.screenshot({path:'work/r5/seti-55-'+mode+width+'.png',scale:'css'});
      const result=await f.evaluate(()=>{
        const port=document.querySelector('#v-map-viewport').getBoundingClientRect();
        const rect=node=>node.getBoundingClientRect();
        const legend=document.querySelector('#v-disc-key')?.getBoundingClientRect();
        return [...document.querySelectorAll('#v-solar [data-v-star]')].map(g=>{
          const box=rect(g.querySelector('rect:not([opacity])')),dots=[...g.querySelectorAll('circle')];
          const reward=g.querySelector('.v-sector-reward');
          const names=[...g.querySelectorAll('.v-star-name')];
          const inside=b=>b.left>=box.left-1&&b.right<=box.right+1&&b.top>=box.top-1&&b.bottom<=box.bottom+1;
          return {label:g.textContent,reward:reward.textContent,description:g.getAttribute('aria-label').split('승리 보상 ').at(-1),
            edges:g.querySelectorAll('.v-slot-edge').length,colors:dots.map(n=>n.getAttribute('fill')),
            outlined:dots.every(n=>n.getAttribute('fill')!=='none'||getComputedStyle(n).stroke!=='none'),
            fit:rect(reward).top>=rect(dots[0]).bottom-1&&dots.every((n,i)=>inside(rect(n))&&(!i||rect(dots[i-1]).right<rect(n).left)),
            titled:names.length>0&&names.every(n=>rect(n).bottom<=rect(dots[0]).top+1),
            visible:[...dots,reward].every(n=>{
              const r=rect(n);return r.left>=port.left&&r.right<=port.right&&r.top>=port.top&&r.bottom<=port.bottom&&
                (!legend||r.left>=legend.right||r.bottom<=legend.top);
            })};
        });
      });
      entry[mode+width]=result.length;
      assert.equal(result.length,8);
      for(const [k,track] of result.entries()){
        const star=state.stars[k];
        const expected=Array.from({length:Math.max(star.capacity,star.markers.length)},(_,i)=>state.players[star.markers[i]]?.color||'none');
        assert.deepEqual(track.colors,expected);
        const full=['보라색 흔적 1','보라색 흔적 1 · 승점 3','보라색 흔적 1','보라색 흔적 1','보라색 흔적 1','보라색 흔적 1','승점 3','보라색 흔적 1 · 승점 2'][k];
        assert.equal(track.description,full);
        const short=full.replace('승점 ','★').replace('보라색 흔적','흔적');
        assert([full,short,short.replace(' · ',' ')].includes(track.reward));
        assert.equal(track.edges,expected.filter(c=>c==='none').length);
        assert.doesNotMatch(track.label,/구역|남은 신호/);
        assert(track.outlined&&track.fit&&track.titled&&track.visible,mode+width+' '+JSON.stringify(track));
      }
    }
    await check('main');
    if(width<=760){
      const scale=()=>f.locator('#v-map').evaluate(map=>Number((Number.parseFloat(map.style.width)/Number(map.dataset.size)).toFixed(3)));
      assert.equal(await scale(),1);
      if(width===412){
        await f.addStyleTag({content:'#v-solar .v-star:is([data-v-star="2"],[data-v-star="6"]) rect{fill:#798fa0!important}'});
        await check('light');
      }
      await f.locator('[data-v-star="0"]').tap();
      await check('selected');
      assert.equal(await scale(),1);
      assert.match(await f.locator('#v-sheet-content').innerText(),/처녀자리 61 · 구역 1/);
      await f.locator('[data-v-star="6"]').tap();
      await page.waitForTimeout(150);
      assert.equal(await scale(),1);
      assert.match(await f.locator('#v-sheet-content').innerText(),/프로키온 · 구역 7/);
      await f.locator('[data-v-zoom="1"]').tap();
      await page.waitForTimeout(120);
      assert.equal(await scale(),1.5);
      await f.locator('[data-v-star="2"]').tap();
      await page.waitForTimeout(120);
      assert.equal(await scale(),1.5);
      assert.match(await f.locator('#v-sheet-content').innerText(),/케플러 22 · 구역 3/);
      await f.locator('[data-v-fit]').tap();
      await f.locator('[data-v-tab=personal]').tap();
      await check('sheet');
    }
    assert.deepEqual(await f.evaluate(()=>ChoiceOverviewScope.read().stars),state.stars);
  }
});
