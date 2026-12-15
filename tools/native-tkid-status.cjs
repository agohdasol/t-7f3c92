// Run with node tools/native-tkid-status.cjs. Use a separate browser profile and real game saves.
const {run}=require('./native-r5-check.cjs'),assert=require('node:assert/strict');
process.argv.splice(2,Infinity,'tkid');
process.env.REPORT='tkid-status';

function scenarios(){
  const g=window.TKID;
  function play(s,card){
    const effect=g.legalEffects(s,card)[0];
    return g.play(s,card,effect,g.summonChoices(g.previewEffect(s,card,effect))[0]);
  }
  const first=g.newGame({playerCount:3,seed:'king57'});
  const mixed=g.pass(play(play(first,'support0'),'negotiate'));
  mixed.log.push({kind:'ai',text:'판단 · 테스트'});
  function beforeEnd(seed){
    let s=g.newGame({playerCount:2,humanCount:2,seed}),prev;
    while(!s.result){prev=s;s=g.pass(s)}
    return prev;
  }
  return {first,mixed,last:beforeEnd('last0'),early:beforeEnd('last4')};
}

function readTable(){
  const s=ChoiceOverviewScope.read(),phone=document.documentElement.classList.contains('phone-table');
  const root=document.querySelector(phone?'#mobile-table':'#app');
  const all=sel=>Array.from(root.querySelectorAll(sel)),box=sel=>root.querySelector(sel).getBoundingClientRect();
  const top=box('.tk-overview'),map=box(phone?'#mobile-board':'#britain-map'),bottom=box('.tk-courts');
  const cut=all('.tk-player,.tk-counts,.tk-order').some(el=>el.scrollWidth>el.clientWidth+1);
  return {
    fits:!cut&&top.height>0&&top.top>=0&&top.bottom<=map.top+1&&map.height>170&&map.bottom<=bottom.top+1&&bottom.height>0&&bottom.bottom<=innerHeight+1,
    order:root.querySelector('.tk-order').textContent,
    actions:all('.tk-overview .tk-player b').map(el=>el.textContent),
    names:all('.tk-name').map(el=>el.textContent),
    courts:all('.tk-counts .follower').map(el=>[el.firstElementChild.className,Number(el.textContent)]),
    expected:s.players.flatMap(p=>p.court.map((n,i)=>['cube f'+i,n])),
    seats:s.players.map(p=>p.name)
  };
}

function readDeltas(){
  const svg=document.querySelector(document.documentElement.classList.contains('phone-table')?'#mobile-board svg':'#map svg');
  const view=svg.getBoundingClientRect(),regions=svg.querySelectorAll('.map-region'),boxes=[];
  return Array.from(svg.querySelectorAll('.ai-region-deltas [data-ai-delta]'),badge=>{
    const row=badge.parentNode,text=badge.querySelector('text'),style=getComputedStyle(text);
    const r=badge.querySelector('rect').getBoundingClientRect(),t=text.getBoundingClientRect();
    const inside=(a,b)=>a.left>=b.left&&a.right<=b.right&&a.top>=b.top&&a.bottom<=b.bottom;
    if(style.visibility!=='visible'||!t.width||!inside(t,r)||!inside(r,view))throw Error('Hidden or clipped change');
    if(parseFloat(style.fontSize)*text.getScreenCTM().d<12)throw Error('Tiny change');
    if(!(regions[regions.length-1].compareDocumentPosition(row)&Node.DOCUMENT_POSITION_FOLLOWING))throw Error('Land above change');
    if(boxes.some(b=>r.left<b.right&&r.right>b.left&&r.top<b.bottom&&r.bottom>b.top))throw Error('Overlapping changes');
    boxes.push(r);
    return row.dataset.deltaRegion+text.textContent;
  });
}

run(async({entry,id,page,open,ready,save})=>{
  await save('late');
  let f=await open();await ready(f);
  const cases=await f.evaluate(scenarios);
  async function load(state){
    await page.evaluate(async({id,state})=>{
      const a=SoloShelf;await a.store.flush();
      a.storage.setItem(a.catalog[id].key,JSON.stringify({format:'tkid-solo',version:1,state,checkpoint:null}));
      await a.store.flush();
    },{id,state});
    f=await open();await ready(f);
  }
  async function check(actions,order){
    const t=await f.evaluate(readTable);
    assert(t.fits,'Clipped status or court at '+JSON.stringify(page.viewportSize()));
    assert.deepEqual(t.names,[...t.seats,...t.seats]);
    assert.deepEqual(t.courts,t.expected);
    if(actions)assert.deepEqual(t.actions,actions);
    if(order)assert.equal(t.order,order);
    return t;
  }
  // Both players have an earlier card on record but subsequently passed to resolve Devon.
  await check(['패스','패스'],'현재 판정 4번째 귀네드→다음 5번째 워릭');
  await load(cases.first);
  await check(Array(3).fill('행동 전'),'현재 판정 1번째 워릭→다음 2번째 노섬브리아');
  await load(cases.mixed);
  const actions=['스코틀랜드의 지원','협상','패스'],order='현재 판정 1번째 노섬브리아→다음 2번째 워릭';
  entry.sizes=[];
  for(const [width,height] of [[1440,900],[1280,800],[740,360],[320,640],[360,740],[412,740],[375,812]]){
    await page.setViewportSize({width,height});
    await f.waitForFunction(phone=>document.documentElement.classList.contains('phone-table')===phone,width<=740);
    await check(actions,order);
    entry.sizes.push([width,height]);
  }
  const before=await check();
  const pass=()=>f.locator('.compact-card:has-text("패스")').click();
  await pass();
  await f.waitForFunction(()=>ChoiceOverviewScope.read().current===0);
  assert.equal((await check()).actions[0],'패스');
  await f.locator('[data-mobile-open=menu]').click();
  await f.locator('#mobile-panel button:has-text("내 턴 되돌리기")').click();
  assert.deepEqual(await check(),before);
  for(const state of [cases.last,cases.early]){
    await load(state);
    const t=await check();
    assert.equal(t.order.includes('다음 없음'),state===cases.last);
    await pass();
    await f.waitForFunction(()=>!!ChoiceOverviewScope.read().result);
    await check(['패스','패스'],'판정 종료');
  }

  // Fix only the test opponent's choice. The engine validates and applies the move.
  const start=await f.evaluate(()=>TKID.newGame({seed:'deltas1'}));
  for(const [move,expected] of [
    [{card:'assemble1',effect:{type:'assemble',placements:['moray','devon','northumbria'].map((region,faction)=>({region,faction}))},summon:{region:'essex',faction:1}},
      ['moray+1','northumbria+1','essex−1','devon+1']],
    [{card:'outmanoeuvre',effect:{type:'swap',a:'lancaster',b:'northumbria',fromA:[1],fromB:[0,2]},summon:{region:'northumbria',faction:2}},
      ['northumbria−1','northumbria+1','northumbria−2','lancaster+1','lancaster−1','lancaster+1']]
  ]){
    await page.setViewportSize({width:412,height:740});
    await load(start);
    await f.evaluate(move=>{TKID_AI.chooseMove=()=>({type:'play',...move})},move);
    await pass();
    await f.waitForFunction(()=>ChoiceOverviewScope.read().actionCount===1);
    for(const [width,height] of [[412,740],[360,740],[320,640],[375,812],[1440,900]]){
      await page.setViewportSize({width,height});
      await f.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
      assert.deepEqual(await f.evaluate(readDeltas),expected);
    }
  }
});
