// Isolated SETI save. Compare all eight SVG tracks to the order of play, including owner zero.
const {run}=require('./native-r5-check.cjs'),assert=require('node:assert/strict'),fs=require('node:fs');
if(!process.argv[2])process.argv.push('seti');
process.env.REPORT='signals54';
run(async({page,id,open,ready,entry,site})=>{
  const state=JSON.parse(fs.readFileSync('tools/table-r3-fixtures/seti-late.json','utf8'));
  [state.stars[0],state.stars[2]]=[state.stars[2],state.stars[0]];
  state.stars[0].markers=[1,2,0,1,2];
  state.stars[5].markers=[0,2,0,1];
  state.stars[6].markers=[0,1,0];
  const raw=JSON.stringify({format:id+'-save-v1',state,ui:{}});
  for(const [width,height] of [[412,740],[375,812],[360,740],[320,640],[1440,900]]){
    await page.setViewportSize({width,height});
    await page.goto(site);
    await page.evaluate(async ([id,raw])=>{const a=SoloShelf;await a.store.flush();a.storage.setItem(a.catalog[id].key,raw);await a.store.flush()},[id,raw]);
    const f=await open();await ready(f);
    async function check(mode){
      await page.waitForTimeout(200);
      await page.screenshot({path:'work/r5/seti-54-'+mode+width+'.png',scale:'css'});
      const result=await f.evaluate(mode=>{
        const port=document.querySelector('#v-map-viewport').getBoundingClientRect();
        const rect=node=>node.getBoundingClientRect();
        const legend=document.querySelector('#v-disc-key')?.getBoundingClientRect();
        return [...document.querySelectorAll('#v-solar [data-v-star]')].map(g=>{
          const box=rect(g.querySelector('rect:not([opacity])')),dots=[...g.querySelectorAll('circle')];
          const names=[...g.querySelectorAll('.v-star-name')];
          const inside=b=>b.left>=box.left-1&&b.right<=box.right+1&&b.top>=box.top-1&&b.bottom<=box.bottom+1;
          return {label:g.textContent,colors:dots.map(n=>n.getAttribute('fill')),
            outlined:dots.every(n=>n.getAttribute('fill')!=='none'||getComputedStyle(n).stroke!=='none'),
            fit:dots.every((n,i)=>inside(rect(n))&&(!i||rect(dots[i-1]).right<rect(n).left)),
            titled:names.length>0&&names.every(n=>rect(n).bottom<=rect(dots[0]).top+1),
            visible:mode==='zoom'&&g.dataset.vStar!=='0'||dots.every(n=>{
              const r=rect(n);return r.left>=port.left&&r.right<=port.right&&r.top>=port.top&&r.bottom<=port.bottom&&
                (!legend||r.left>=legend.right||r.bottom<=legend.top);
            })};
        });
      },mode);
      entry[mode+width]=result.length;
      assert.equal(result.length,8);
      for(const [k,track] of result.entries()){
        const star=state.stars[k];
        const expected=Array.from({length:Math.max(star.capacity,star.markers.length)},(_,i)=>state.players[star.markers[i]]?.color||'none');
        assert.deepEqual(track.colors,expected);
        assert.doesNotMatch(track.label,/구역|남은 신호/);
        assert(track.outlined&&track.fit&&track.titled&&track.visible,mode+width+' '+JSON.stringify(track));
      }
    }
    await check('main');
    if(width<=760){
      await f.locator('[data-v-star="0"]').tap();
      await check('zoom');
      assert.match(await f.locator('[data-v-star="0"]').textContent(),/우세/);
      assert.match(await f.locator('#v-sheet-content').innerText(),/처녀자리 61 · 구역 1/);
      await f.locator('[data-v-fit]').tap();
      await f.locator('[data-v-tab=personal]').tap();
      await check('sheet');
    }
    assert.deepEqual(await f.evaluate(()=>ChoiceOverviewScope.read().stars),state.stars);
  }
});
