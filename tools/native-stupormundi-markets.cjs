// Run against the compiled game in isolated browser storage.
const {run}=require('./native-r5-check.cjs');
const assert=require('node:assert/strict');
process.argv.splice(2,Infinity,'stupormundi');
process.env.REPORT='stupormundi-markets';

function checkPorts(){
  const state=ChoiceOverviewScope.read(),D=SMData,E=SMEngine;
  const goods=r=>Object.entries(r).map(([k,n])=>({stone:'▰',grain:'🌾'})[k]+n).join('');
  const board=document.querySelector('#board-area').getBoundingClientRect();
  return state.cities.map((c,i)=>{
    const m=D.markets.find(x=>x.id===c.market)[c.side],name=D.board.navigation.cities[i].name;
    const port=document.querySelector('.sea-board [data-city="'+i+'"]');
    const info=document.querySelector('.sea-board [data-city-info="'+i+'"]');
    const rows=[...port.querySelectorAll('.port-trade')];
    const actual=rows.map(r=>r.innerText.replace(/\s/g,''));
    const expected=['판매'+goods(m.sell)+'→◉'+m.earn,'구입◉'+m.pay+'→'+goods(m.buy)];
    if(actual.join()!==expected.join())throw Error(name+' '+actual+' vs '+expected);
    if(info.closest('[data-city]')||info.offsetWidth<44||info.offsetHeight<44)throw Error('detail target '+name);
    const button=port.getBoundingClientRect();
    for(const el of [port,info,port.querySelector('strong'),...rows,...port.querySelectorAll('.boat,.port-trade span')]){
      const b=el.getBoundingClientRect();
      if(!b.width||!b.height||b.left<Math.max(board.left,button.left)-1||b.top<Math.max(board.top,button.top)-1||
        b.right>Math.min(board.right,button.right)+1||b.bottom>Math.min(board.bottom,button.bottom)+1||el.scrollWidth>el.clientWidth+1)
        throw Error(innerWidth+'px clipped '+el.className+' '+name+' '+el.innerText);
    }
    return {name,market:c.market+'-'+c.side,allies:c.allies.map(a=>a.face?E.ally(a.face).name:'비어 있음'),
      cards:c.cards.map(id=>id?[id,E.effectText(E.card(id).effects)]:['비어 있음'])};
  });
}

run(async({id,entry,page,open,ready,save})=>{
  await page.setViewportSize({width:412,height:740});
  await save('first');
  let f=await open();await ready(f);
  const snapshot=()=>f.evaluate(()=>JSON.stringify(ChoiceOverviewScope.read()));
  const checked=new Set();
  async function details(ports){
    const before=await snapshot();
    for(const [i,p] of ports.entries()){
      await f.locator('.sea-board [data-city-info="'+i+'"]').tap();
      const panel=f.locator('#panel[open]');
      await panel.waitFor({state:'visible'});
      assert.equal(await panel.locator('#panel-title').innerText(),p.name);
      const parts=panel.locator('.detail-box');
      for(const [index,expected] of [[1,p.allies],[2,p.cards]]){
        const lines=await parts.nth(index).locator('p').allInnerTexts();
        assert.equal(lines.length,expected.length,p.name);
        expected.forEach((item,j)=>{
          for(const text of [item].flat())assert(lines[j].includes(text),p.name+' '+text);
        });
      }
      await page.keyboard.press('Escape');
      await panel.waitFor({state:'hidden'});
      assert.equal(await snapshot(),before,'inspecting '+p.name+' changed the game');
      entry.inspections++;
    }
  }
  entry.inspections=0;
  await details(await f.evaluate(checkPorts));
  for(const [width,height,market,seed] of [[412,740,'easy','s1'],[360,740,'hard','s1'],[375,812,'easy','s2'],[1440,900,'hard','s2'],[320,640,'normal','s1']]){
    await page.setViewportSize({width,height});
    const raw=await f.evaluate(({market,seed})=>{
      const state=SMEngine.create({players:3,humans:1,firstPlayer:0,market,seed});
      if(market==='normal'){
        state.cities[4].allies[0].face=null;
        state.cities[4].cards[0]=null;
      }
      return JSON.stringify({format:'stupormundi-save-v1',state,history:[],prefs:{paused:true}});
    },{market,seed});
    await page.evaluate(async({id,raw})=>{
      const a=SoloShelf;await a.store.flush();a.storage.setItem(a.catalog[id].key,raw);await a.store.flush();
    },{id,raw});
    f=await open();await ready(f);
    const ports=await f.evaluate(checkPorts);
    assert.equal(ports.length,5);
    ports.forEach(p=>checked.add(p.market));
    await details(ports);
    const before=JSON.parse(await snapshot());
    await f.locator('.port[data-city="2"]').tap();
    const after=JSON.parse(await snapshot());
    assert.equal(after.players[0].city,2);
    assert.equal(after.players[0].coins,before.players[0].coins-1);
    assert.equal(after.phase,'card');
    await f.evaluate(checkPorts);
  }
  entry.marketSides=checked.size;
  assert.equal(checked.size,12);
});
