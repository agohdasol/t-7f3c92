// Test the actual mobile game frames with fresh storage and deterministic fixtures.
const {run}=require('./native-r5-check.cjs'),assert=require('node:assert/strict');
if(!process.argv[2])process.argv.push('greenwood','northamericanrailways');
const stage='board-info';
process.env.REPORT=stage;
run(async({id,save,entry,page,open,ready})=>{
 let f;
 const wait=async()=>page.waitForTimeout(280);
 const shot=async name=>{await wait();await page.screenshot({path:'work/r5/'+stage+'-'+name+'.png',scale:'css'})};
 const tap=async sel=>{await f.locator(sel).first().click({timeout:2500});await wait()};
 const set=async(width,height=740)=>{await page.setViewportSize({width,height});await wait()};
 const restore=async data=>{await page.evaluate(async([id,raw])=>{const a=SoloShelf;await a.store.flush();a.storage.setItem(a.catalog[id].key,raw);await a.store.flush()},[id,JSON.stringify(data)]);f=await open();await ready(f)};
 const close=async()=>{await page.keyboard.press('Escape');await wait()};
 await set(412);
 if(id==='northamericanrailways'){
   await save('first');f=await open();await ready(f);
   for(const n of [3,4]){
    const fixture=await f.evaluate(n=>{
      const E=NorthAmericanRailways;
      let s=E.newGame({players:n,humans:1,seed:'offer'+n,first:1});
      const c=s.shareColumns[1].at(-1),other=(c+1)%5;
      for(const [company,player,num]of [[c,0,n===3?2:3],[c,1,1],[other,0,1]]){
       for(let j=0;j<num;j++){
        const pile=s.shareColumns.find((a,k)=>a.slice(0,k===1?-1:a.length).includes(company));
        pile.splice(pile.indexOf(company),1);s.players[player].shares[company]++;s.companies[company].director=0;
       }
      }
      const share=E.legalActions(s).find(a=>a.col===1);
      s=E.act(s,{...share,price:700});if(!E.validate(s).ok)throw Error(E.validate(s).errors);
      return {format:E.D.format,state:s,undo:[],paused:true,speed:'normal'}
    },n);
    await restore(fixture);
    await shot('rail-'+n);
    assert(await f.locator('.offer-column .offer-badge').first().evaluate(el=>{
      const r=el.getBoundingClientRect();
      return r.top>=0&&r.bottom<document.querySelector('.dock').getBoundingClientRect().top&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===el;
    }),'highlight visible in market');
    assert.equal(await f.locator('.compact-title').innerText(),await f.locator('#prompt').textContent());
    assert.equal(await f.locator('.compact-card').evaluateAll(cards=>cards.length===2&&cards.every(el=>{
      const b=el.querySelector('b').getBoundingClientRect(),s=el.querySelector('small').getBoundingClientRect();
      return b.bottom<=s.top+1&&s.bottom<=el.getBoundingClientRect().bottom+1&&el.innerText.includes('사장')&&el.innerText.includes('2열')
    })),true,'readable dock');
    await tap('[data-overview-open]:visible');
    await shot('rail-'+n+'-sheet');
    const company=await f.evaluate(s=>{
      const E=NorthAmericanRailways,o=s.offer,c=o.company,name=E.D.companies[c].name;
      const title=document.querySelector('#choice-overview-title'),r=title.getBoundingClientRect();
      const check=(ok,why)=>{if(!ok)throw Error(why)};
      check(title.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)), 'hidden proposal');
      const badge=document.querySelector('.stock.offer-column .offer-badge');
      check(badge.innerText==='제안 중'&&badge.parentElement.innerText.includes('2열')&&[...document.querySelectorAll('.offer-column')].every(x=>x.dataset.stock==='1'),'market column');
      check(title.innerText==='AI 1 → '+name+'(2열) 주식 $7 제안','summary');
      const rows=document.querySelectorAll('[data-overview-row]');
      check(rows.length===2,'two options');
      for(const [i,a]of E.legalActions(s).entries()){
        const after=E.act(s,a),label=rows[i].querySelector('b').innerText,info=rows[i].querySelector('small').innerText;
        check(label===E.label(s,a)&&label.includes(name)&&label.includes('(2열)'),label);
        const director=after.companies[c].director;
        check(director===Number(s.players.length===3&&a.type==='allow'),'director change');
        check(info.includes('나 '+after.players[0].shares[c]+' / AI 1 '+after.players[1].shares[c])&&info.includes(director?'사장 AI 1로 교체':'사장 유지'),info);
        check(info.startsWith('$7 → 회사 $4 / '+(a.type==='allow'?'은행':'AI 1')+' $3'),info);
      }
      return name;
    },fixture.state);
    await f.locator('#choice-overview input').fill(company);
    assert.equal(await f.locator('[data-overview-row]:visible').count(),2);
    console.log(n+'인',company,'제안 · 사장 · 주식 · 검색 통과');
    await page.locator('#table-popup-close').click();
    await set(360);
    await shot('rail-narrow-'+n);
    assert(await f.locator('.compact-title').evaluate(el=>el.clientWidth>=el.scrollWidth&&el.clientHeight>=el.scrollHeight),'narrow summary');
    await set(412);
    await tap('button.native-key');
    assert.match(await f.locator('dialog[open]').last().innerText(),/사장과 같/);
    await close();
   }
 }else{
  const fit=async(p,width)=>{
    const report=await f.evaluate(p=>{
      const el=q=>document.querySelector(q),rect=q=>el(q).getBoundingClientRect();
      const ensure=(ok,msg)=>{if(!ok)throw Error(msg)};
      const res=el('#resources'),svg=rect('.forest-scroll svg'),map=el('.forest-scroll');
      ensure(!el('#hand-access,#ai-speed-status,.hand-access'),'duplicate header');
      ensure(!/힘|숲지식|저장소/.test(res.innerText)&&rect('#resources').height<=36&&res.scrollWidth<=res.clientWidth+1,'resource row '+res.scrollWidth+'/'+res.clientWidth);
      for(const item of res.children)ensure(item.scrollWidth<=item.clientWidth+1&&item.scrollHeight<=item.clientHeight+1&&parseFloat(getComputedStyle(item).fontSize)>=12,'chip '+item.innerText);
      for(const [k,v]of Object.entries(GreenwoodData.colors)){
       const chip=el('[data-knowledge='+k+']');
       ensure(chip.title===v+' '+p.knowledge.filter(c=>c===k).length,'wrong '+v);
      }
      ensure(rect('.turnbar').height<=52&&rect('#seats').height<=44&&rect('#views').height===44,'header');
      ensure(rect('#local-cover').width===44&&rect('#local-cover').height===44,'cover size');
      ensure(!/내 대정령|힘 트랙|숲지식 트랙/.test(el('#board').innerText),'personal info on map');
      ensure(svg.left>=0&&svg.top>=rect('#views').bottom&&svg.right<=innerWidth&&svg.bottom<=Math.min(rect('#board').bottom,rect('.dock').top,innerHeight)+1,'map cut '+JSON.stringify(svg));
      ensure(rect('.forest-toolbar').bottom<=svg.top+1,'zoom buttons over nodes');
      ensure(map.scrollHeight===map.clientHeight&&map.scrollWidth===map.clientWidth,'map scroll');
      ensure(svg.width>=innerWidth-19&&svg.height>=svg.width*1600/1900-1,'shrunken map');
      ensure(el('.bottom [data-panel=hand]').textContent==='손패 '+p.hand.length,'hand');
      const hits=[...document.querySelectorAll('.forest-node')].map(el=>el.getBoundingClientRect());
      ensure(hits.length===GreenwoodData.board.forest.nodes.length&&hits.every(r=>Math.min(r.width,r.height)>=44),'node size');
      ensure(hits.every((r,i)=>hits.slice(i+1).every(t=>r.right<=t.left||r.left>=t.right||r.bottom<=t.top||r.top>=t.bottom)),'overlapping nodes');
      return [svg.width,svg.height,svg.bottom,rect('.dock').top].map(Math.round);
    },p);
    console.log(width+'px 지도 크기/아래/선택지 위',report.join(' '));
  };
  for(const phase of ['late','first']){
    await set(412);
    const s=await save(phase),p=s.players[s.current];f=await open();await ready(f);
    for(const width of [412,360]){
      await set(width);
      await shot('forest-'+phase+(width===412?'':'-'+width));
      await fit(p,width);
      await tap('[data-forest-zoom=in]');
      assert(await f.locator('.forest-scroll').evaluate(el=>el.scrollWidth>el.clientWidth&&el.scrollHeight>el.clientHeight));
      await f.locator('.forest-scroll').evaluate(el=>{el.scrollTop=265;el.scrollLeft=300});
      await tap('[data-forest-zoom=fit]');
      await fit(p,width);
      await tap('[data-node=a_n]');
      assert(await f.locator('#panel[open]').isVisible());
      await page.locator('#table-popup-close').click();
      await tap('details.threat summary');
      assert(await f.locator('details.threat[open] .threat-effect').first().isVisible());
      await tap('[data-seat="'+s.current+'"]');
      assert.match(await f.locator('#board').innerText(),/내 대정령[\s\S]*지식 저장소[\s\S]*힘 트랙[\s\S]*숲지식 트랙/);
      assert.equal(await f.locator('#board .knowledge').count(),p.knowledge.length);
      if(phase==='late'&&width===412)await shot('personal-own');
      await tap('#seats [data-seat="0"]');
      if(phase==='late'&&width===412)await shot('personal');
      assert((await f.locator('#board').innerText()).includes(s.players[0].name));
      await tap('[data-view=forest]');
      await fit(p,width);
    }
    await set(412);
    if(phase==='late'){
      await page.locator('#table-tools-open').click();
      await page.getByRole('button',{name:'AI 진행',exact:true}).click();
      await shot('speed');
      assert.match(await f.locator('.playback-status').innerText(),/현재 AI 속도.*보통/);
      await tap('#pause-ai');
      assert.match(await f.locator('.playback-status').innerText(),/일시 정지 중/);
      await close();
    }else{
      const night={...s,phase:'night',q:[]};
      const restoreNight=async state=>restore({format:'greenwood-save-v1',state});
      await restoreNight(night);
      await shot('night');
      assert.match(await f.locator('.compact-card').first().innerText(),/대정령/);
      await tap('.compact-card');
      await shot('activated');
      assert.equal(await f.evaluate(()=>ChoiceOverviewScope.read().players[0].energy),p.energy-1);
      await restoreNight({...night,q:[{type:'study',n:1,free:true}]});
      await shot('study');
      assert.match(await f.locator('.compact-actions').innerText(),/(함정 탐지|환영 간파|저주 해제) → 저장소 [12]/);
      await set(1440,900);await shot('desktop');
      assert.equal(await f.locator('.hand-access,#hand-access,#ai-speed-status').count(),0);
      assert(await f.locator('.bottom [data-panel=hand]').isVisible());
    }
  }
 }
});
