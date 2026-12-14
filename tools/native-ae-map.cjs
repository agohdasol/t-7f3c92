// Touch checks against the game's native board data, without modifying real saves.
const {run}=require('./native-r5-check.cjs'),assert=require('node:assert/strict');
if(!process.argv[2])process.argv.push('andromedasedge');
process.env.REPORT='galaxy';
run(async({page,entry,save,open,ready,context})=>{
  const pause=()=>page.waitForTimeout(180);
  for(const phase of ['first','late']){
    const state=await save(phase),f=await open();await ready(f);
    const tap=async sel=>{await f.locator(sel).first().tap({timeout:2200});await pause()};
    const map=f.locator('#board .starmap');
    const scene=entry[phase]={};
    const inspect=async key=>{
      const result=await map.evaluate(map=>{
        const rect=n=>n.getBoundingClientRect(),box=rect(map);
        const tiles={};let height=Infinity,size=Infinity,icons=Infinity;
        const errors=[];
        for(const tile of map.querySelectorAll('.hex')){
          const id=tile.dataset.region,one=q=>tile.querySelector(q),all=q=>[...tile.querySelectorAll(q)];
          const r=rect(tile);
          if(r.top<box.top-1||r.bottom>box.bottom+1||r.left<box.left-1||r.right>box.right+1)errors.push([id,'edge']);
          if(!tile.classList.contains('empty'))height=Math.min(height,r.height);
          const badges=all('.ae-band>:not(.ae-ships),.ae-ships>*');
          const data=q=>all(q).map(b=>[+b.dataset.player,q==='.leader-piece'?b.children.length:+b.dataset.count,b.style.getPropertyValue('--piece')]);
          tiles[id]={leaders:data('.leader-piece'),fleet:data('.fleet-piece'),
            raiders:all('.raider-piece').reduce((n,b)=>n+Number(b.dataset.count),0),
            reward:one('.ae-top-moon')?.title||'',building:!!one('.ae-building-icon'),
            owner:tile.style.getPropertyValue('--owner'),bonus:all('.tile-bonus-item').length,damage:!!one('.tile-damage')};
          for(const badge of [one('.region-name'),one('.tile-number'),...badges]){
            const b=rect(badge);
            if(!b.width||!b.height||b.left<r.left-1||b.right>r.right+1)errors.push([id,'bounds',badge.className]);
            for(const other of badges)if(other!==badge){
              const o=rect(other);
              if(b.right>o.left+.5&&b.left<o.right-.5&&b.top<o.bottom-.5&&b.bottom>o.top+.5)errors.push([id,'overlap',badge.className,other.className]);
            }
            for(const n of [badge,...badge.querySelectorAll('span,b')]){
              if(n.getClientRects().length)size=Math.min(size,parseFloat(getComputedStyle(n).fontSize));
            }
          }
          for(const icon of all('.ae-band svg,.ae-resource-icon'))icons=Math.min(icons,rect(icon).height,rect(icon).width);
        }
        return {width:box.width,h:box.height,height,size,icons,errors,tiles};
      });
      const {tiles,...numbers}=result;scene[key]=numbers;
      assert.deepEqual(numbers.errors,[]);
      assert(numbers.width>=391&&numbers.h>=264&&numbers.height>=72&&numbers.size>=12&&numbers.icons>=10,JSON.stringify(numbers));
      assert.equal(Object.keys(tiles).length,state.board.length);
      for(const t of state.board){
        const parts=fn=>state.players.map(p=>[p.id,fn(p),p.color]).filter(([,n])=>n);
        assert.deepEqual(tiles[t.id],{
          leaders:parts(p=>t.leaders[p.id]),fleet:parts(p=>p.ships.filter(s=>s.status==='region'&&s.at===t.id).length),
          raiders:state.raiders.filter(s=>s.at===t.id).length,reward:t.moons.length?await f.evaluate(m=>AndromedasEdge.moonHelp(m),t.moons[0]):'',building:t.kind==='planet',
          owner:t.development?state.players[t.development.owner].color:'',
          bonus:Object.values(t.bonus).filter(n=>n>0).length,damage:!!t.damage
        },t.id);
      }
    };
    await inspect('board');
    if(phase==='late'){
      for(let n=0;n<8&&await f.locator('#notice-dialog[open]').count();n++){
        await f.locator('#notice-dialog [data-notice-confirm]').last().tap();await pause();
      }
      await inspect('actions');
    }
    await tap('.native-key');
    assert.equal(await f.locator('.board-key .ae-building-icon').count(),5);
    await page.locator('#table-popup-close').tap();await pause();
    const snap=()=>f.evaluate(()=>JSON.stringify(ChoiceOverviewScope.read()));
    const before=await snap();
    await tap('.starmap [data-region="2:1"]');
    await inspect('tile');
    assert.match(await f.locator('#panel-content').innerText(),/건설 비용[\s\S]+맨 위 위성 보상/);
    assert.equal(await snap(),before);
    assert.equal(await f.locator('.hex.viewed[data-region="2:1"]').count(),1);
    assert.equal(await f.locator('#panel.native-sheet[open]').count(),1);
    assert.match(await map.evaluate(m=>m.style.transform),/scale\(1\)/);
    await tap('.starmap [data-region="1:1"]');
    assert.match(await f.locator('#panel-content').innerText(),/지도자/);
    await page.locator('#table-popup-close').tap();await pause();
    const cdp=await context.newCDPSession(page);
    const touch=(type,w)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:w?[{id:0,x:206-w,y:340},{id:1,x:206+w,y:340}]:[]});
    await touch('touchStart',40);await touch('touchMove',62);await touch('touchMove',84);await touch('touchEnd');await pause();
    assert((await map.boundingBox()).width>550);
    await touch('touchStart',94);await touch('touchMove',50);await touch('touchMove',24);await touch('touchEnd');
    await cdp.detach();await page.waitForTimeout(320);
    assert((await map.boundingBox()).width<=412);
    assert.equal(await snap(),before);
    if(phase==='late'){
      await tap('.starmap [data-region="2:1"]');
      await tap('#panel-content [data-action]');
      assert.notEqual(await snap(),before);
    }
  }
});
