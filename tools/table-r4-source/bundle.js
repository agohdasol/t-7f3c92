// Keep hidden player state out of previews. Compute changes only from the viewer's legal action.
function r4Facts(ctx,m,a){
 const {s,E,D,player:p,viewer:v,profile}=ctx,g=profile.id,key=m?.key||'',slot=key.split(':').at(-1),ref=m?.ref??slot,players=s.players;
 const list=(f)=>players.map((pl,i)=>[pl,i]).filter(([,i])=>i!==v).map(([pl,i])=>{const value=f(pl,i);return value==null?'':r4Player(ctx,i)+' '+value}).filter(Boolean).join(' · ');
 const price=k=>r4Label(ctx,k)+' '+sixRes(p,k),names=x=>x.filter(Boolean).join(' · ');
 const spec=tableAdapters[g],why=spec.bundles,others=(k)=>list((pl,i)=>r4Measure(ctx,pl,i,k,r3PublicKeys(profile,ctx)));
 let shared='',rival='',occupied='',cost={},mode=0,reference='',estimate='',tip='';
 switch(g){
 case 'seti':{
 const planet=s.planets[ref],star=s.stars[ref];mode=+(!!planet||m?.kind==='probe'||/move|land|orbit/.test(a?.type));
 if(a?.type==='scan'&&!star){
  const counts=s.stars.map(t=>t.capacity-t.markers.length);
  shared='남은 신호 칸 '+counts.join('/');rival=list((pl,i)=>'신호 '+s.stars.reduce((n,t)=>n+t.markers.filter(x=>x===i).length,0)+'개');occupied='신호 스캔';break
 }
 if(planet&&!a&&ref!=='earth'){
    reference='궤도 기본';cost={credit:1,energy:1};
    estimate='궤도선 '+planet.orbiters.length+'→'+(planet.orbiters.length+1);
    tip='착륙 기본 에너지 '+(planet.orbiters.length?2:3)+' · 궤도선이 있으면 할인';
   }
 if(ref==='earth'){mode=1;shared='탐사선 발사 · 크레딧 2 · '+price('energy');rival=list(pl=>'탐사선 '+pl.probes.length+'대');if(!a){cost.credit=2;reference="발사 기본";estimate="탐사선 "+p.probes.length+"→"+(p.probes.length+1)+"대"}}
 else if(planet){shared='궤도 '+planet.orbiters.length+' · 착륙 '+planet.landers.length+' · '+price('energy');rival=list(pl=>pl.probes.filter(x=>E.cell(s,x.ring,x.sector)?.planet===ref).length+'대');occupied=planet.orbiters.length+planet.landers.length+'대'}
 else if(star&&m?.kind==='star'){
 const own=star.markers.filter(n=>n===v).length,lead=Math.max(0,...players.map((_,i)=>star.markers.filter(n=>n===i).length));
 occupied='신호 스캔';if(!a){cost={credit:1,energy:2};reference='스캔 기본';tip='내 신호 '+own+'개 · 최다 신호 '+lead+'개';estimate='신호 1개 추가 시 '+own+'→'+(own+1)+'개 · '+(own+1>=lead?'우세':'우세 불가')}
 shared='신호 '+star.markers.length+'/'+star.capacity+' · '+D.rewardText(star.winners?.length?D.sectors[star.name].repeatWinBonus:D.sectors[star.name].firstWinBonus);rival=list((pl,i)=>star.markers.filter(n=>n===i).length+'개')}
 else {shared='공개 카드 · '+s.row.map(k=>sixCardModel(ctx,k,'row')?.name).filter(Boolean).join(' / ');rival='사용 카드 · '+others('played')}
 break}
 case 'andromedasedge':{
 const t=s.board.find(x=>x.id===(a?.tile??a?.to??ref)||x.id===key.slice(4));mode=+!!s.battle;
 const fleet=pl=>pl.ships.filter(u=>u.at===t?.id&&t).length;
 if(t){const def=D.regions[t.ref];if(def?.cost&&!t.development&&!a){reference='개발 기본';cost={...def.cost};tip='건설에 지도자 '+def.leaders+'명 필요 · 내 지도자 '+(t.leaders[v]||0)+'명';estimate=(sixLabels[def.track]||'해당')+' 진보 트랙 전진'}
 occupied='함선 '+players.reduce((n,q)=>n+fleet(q),0)+'대';shared=(t.development?'개발 시설 있음':'미개발')+' · 지도자 '+r4Sum(t.leaders)+' · 위성 '+t.moons.length+(s.raiders.some(x=>x.at===t.id)?' · 약탈자 있음':'');rival=list(pl=>fleet(pl)+'대 / 인접 '+pl.ships.filter(u=>{const b=s.board.find(y=>y.id===u.at);return b&&Math.max(Math.abs(b.q-t.q),Math.abs(b.r-t.r),Math.abs(b.r+b.q-t.q-t.r))===1}).length+'대')}
 else {shared='이벤트 '+s.eventPos+'/'+s.eventLimit+' · '+price('leaders');rival='함선 · '+others('ships')}
 break}
 case 'shackleton':{
 if(a?.type==='shuttle'){occupied='우주선 선택';shared='공학자 '+p.astronauts.engineer+' · 기술자 '+p.astronauts.technician+' · 과학자 '+p.astronauts.scientist;rival='우주인 · '+others('workers');break}
 const row=D.rows.find(x=>x.id===ref),w=s.crater[ref],zone=s.sectors[ref];mode=+!!zone;
 occupied=w?r4Player(ctx,w.owner)+' 배치':zone?'구조물 '+zone.structures.length:'빈 줄';
 shared=row?'타 기지 통과 '+(row.fee??row.costPerForeignSector)+' 크레딧 · 목표 '+p.goals.length:'평판 '+p.reputation+' · 프로젝트 '+p.projects.length;
 rival=list((pl,i)=>pl.buildings.filter(b=>row?row.sectors?.includes(b.sector):b.sector===ref).length+'개 기지');break}
 case 'nippon':{
 if(a?.type==='consolidate'){occupied='결산';shared='노동자 '+p.workers.length+'명 · 보유 석탄 '+p.coal;rival='노동자 · '+others('workers');break}
 mode=+(m?.kind==='region');const n=mode?+ref:0,inf=E.influence(s,n);
 const influence=i=>inf.find(x=>x.id===i)?.value??0;
 shared=D.regions[n].name+' 영향력 '+influence(v)+' · 계약 '+p.contracts.length;
 rival=list((pl,i)=>'영향력 '+influence(i));break}
 case 'stupormundi':mode=+(m?.kind==='expert');shared='동맹 '+p.allies.length+' · 손패 '+p.hand.length+'장';rival=list(pl=>pl.city==ref?'같은 도시':'은화 '+pl.coins);break;
 case 'galacticcruise':mode=+!!a?.type?.match(/ship|build/i);shared=['food','oxygen','fuel'].map(price).join(' · ');rival=list(pl=>pl.workers.filter(w=>w.location==ref).length+'명 · 평판 '+pl.reputation);break;
 case 'gaia':{
 const field=a?.field||slot;mode=+!!D.tracks[field];if(mode&&a?.cost==='4k')cost.knowledge=4;
 const track=pl=>Object.keys(D.tracks).map(k=>pl.data?.research?.[k]??0).join('/');
 shared=mode?'연구 '+track(p)+' · 지식 '+p.data.knowledge:'테라포밍 '+p.data.research.terra+' · 항법 '+p.data.research.nav+' · QIC '+p.data.qics;
 rival=mode?list(pl=>D.tracks[field]+' '+pl.data.research[field]):list(pl=>'항법 '+pl.data.research.nav);break}
 case 'container':mode=+['bid','rebid','auction','accept'].includes(s.phase);
 shared='공장 '+p.factory.length+' / 창고 '+p.harbor.length+' · 선적 '+p.ship.cargo.length+'/5';
 rival=list(pl=>mode?'대출 '+pl.loans:'$2~6 '+[2,3,4,5,6].map(x=>pl.harbor.filter(c=>c.price===x).length).join('/'));break;
 case 'redcathedral':mode=+(!/market|die/.test(key));shared='주사위 '+s.dice.map(d=>d.face).join(' · ');rival=list(pl=>'명성 '+E.prestige(pl.rp));break;
 case 'hellas':mode=+!!a?.type?.match(/quarry/);shared='집 '+p.pieces.house+' · 궁전 '+p.pieces.palace+' · 반지 '+p.rings;rival=list(pl=>'지은 집 '+pl.stats.built.house);break;
 case 'barcelona':mode=+!!a?.type?.match(/tram/);shared='세르다 '+p.cerda+' · 교차로 '+p.intersections+' · 승객 '+p.passengers;rival='세르다 · '+others('cerda');break;
 case 'cm':{
 const t=s.territories.find(t=>key.endsWith('='+t.id));mode=+!!t;
 shared='원반 '+p.discs.join('/')+(t?' · 기사 '+t.cubes.join('/'):' · 궁정 '+p.court.join('/'));rival=list(pl=>'궁정 '+pl.court.join('/'));occupied=t?.owner!=null?r4Player(ctx,t.owner)+' 성 '+t.castles:'';break}
 case 'tkid':{
 const reg=s.regions.find(t=>key.includes('='+t.id));mode=+!!reg;const next=E.REGIONS.find(t=>t.id===s.order[s.struggle]);
 shared=(reg?'세력 '+reg.cubes.join('/')+' · ':'')+(next?'투쟁 '+next.name+' · ':'')+'연속 패스 '+s.passes;rival=list(pl=>'궁정 '+pl.court.join('/'));break}
 case 'sweetlands':mode=+(a?.type==='prosperity');shared='문화 '+p.cp+' · 산업 '+p.ip+' · 식량 '+p.food;rival=list(pl=>'문화 '+pl.cp+' / 산업 '+pl.ip);break;
 case 'worldorder':{const b=s.board[ref];mode=+!b;shared='시장 '+s.market.length+'장 · 동맹 '+p.allies.length;rival=list(pl=>b?'영향력 '+[...b.permanent,...b.temporary].filter(x=>x===pl.power).length:'동맹 '+pl.allies.length);break}
 case 'ostia':mode=+(key.startsWith('node:'));shared='선박 '+p.ships.length+' · 항구 '+p.ports.length+' · '+price('permit');rival=list(pl=>pl.ships.filter(b=>b.node===ref).length+'척 정박');break;
 case 'greenwood':mode=+!!m?.title?.includes('구출');shared='힘 '+p.strength+' · 숲지식 '+p.wf+' · 위협 '+s.threats.join('/');rival=list(pl=>pl.position===ref?'같은 칸':'숲지식 '+pl.wf);break;
 case 'teotihuacan':mode=+(/pyramid|temple/.test(key));shared='신전 파랑/빨강/초록 '+[p.temples.blue,p.temples.red,p.temples.green].join('/')+' · 카카오 '+p.resources.cocoa;rival=list(pl=>mode?Object.values(pl.temples).join('/'):'일꾼 '+pl.workers.filter(w=>w.pos==ref).length);break;
 case 'johncompany':mode=+(a?.type!=='order');shared='잔고 £'+s.balance+' · 부채 '+s.debt+' · 평판 '+s.standing;rival='직책 · '+others('office');break;
 case 'kanban':mode=+!!a?.type?.match(/meet|sandra/);shared='부품 '+r4Sum(p.parts)+' · 교육 '+r4Sum(p.training)+' · 목표 '+s.goals.length;rival=list(pl=>'교육 '+r4Sum(pl.training));break;
 case 'northamericanrailways':{
 mode=+key.startsWith('cityColumn');if(a?.type==='share'&&a.price>0){cost.cash=a.price;reference='구입 시'}const n=a?.company??(mode?null:s.shareColumns[+slot]?.at(-1)),c=s.companies[n],city=D.cities[s.cityColumns[+slot]?.at(-1)];
 if(mode&&city){shared=city.name+' '+E.money(city.cost)+' · 수입 '+E.money(city.income);rival=s.companies.map((x,i)=>D.companies[i].name.replace(' 회사','')+' '+E.money(x.cash)).join(' ')}
 else if(c){const d=E.distribution(s,n,!!s.finalReasons.length);shared=D.companies[n].name+' · '+(c.director==null?'사장 없음':'사장 '+r4Player(ctx,c.director))+' · 주당 '+E.money(d.per);rival=list(pl=>pl.shares[n]+'주')}
 break}
 case 'whitecastle':{
 mode=+key.startsWith('location:yard');shared=Object.entries(s.bridges).map(([k,b])=>(D.colors.find(c=>c.id===k)?.name||'다리')+' '+b.dice.map(d=>d.value).join('')).join(' · ');
 rival=list(pl=>mode?'무사 '+pl.warriors.filter(n=>n==+slot.split('-')[1]).length:'인장 '+pl.seal);
 if(mode&&!a){const yard=s.yards[+slot.split('-')[1]];cost.iron=yard?.cost;estimate='무사 배치 · 점수 배수 ×'+yard?.multiplier;reference='배치'}break}
 case 'marcopolo':{mode=+key.includes('city');if(a?.type==='task'&&!key){occupied='보상 선택';shared='내 주사위 '+p.dice.map(d=>d.value||'–').join('/');rival='주사위 · '+others('dice');break}const city=key.split('=')[1],goal=p.goals.some(id=>D.goals.find(g=>g.id===id)?.cities?.includes(city));
 shared='주사위 '+p.dice.map(d=>d.value||'–').join('/')+' · '+(goal?'목표 도시':'교역소 '+p.posts.length);rival=list(pl=>pl.posts.includes(city)?'교역소 있음':'주사위 '+pl.dice.length);break}
 case 'barrage':{const basin=key.split('data-basin=')[1],dams=Object.entries(s.dams).filter(([k])=>!basin||k.startsWith(basin+'-')).map(([,d])=>d);
 mode=+!!(a?.type?.match(/produc/i)||key.includes('data-source'));if(basin){occupied=dams.length?'댐 '+dams.length+'개':'댐 없음';tip=dams.map(d=>(d.owner===-1?'중립':r4Player(ctx,d.owner))+' '+d.level+'층 · 물 '+d.water).join(' / ')||'아직 저수된 물 없음'}
 shared='기술 '+p.tech.length+' · 계약 '+p.contracts.length+' · '+(basin?'유역':'전체')+' 저수량 '+dams.reduce((n,d)=>n+(d?.water||0),0);rival=list((pl,i)=>'댐 '+Object.values(s.dams).filter(d=>d?.owner===i).length+' · 발전 '+pl.energy);break}
 case 'manila':mode=+!!key.includes('boat');shared=(s.boats.length?'입항까지 '+s.boats.map(b=>Math.max(0,14-b.pos)).join('/')+'칸':'선박 선택 전')+' · 주가 '+s.market.join('/');if(!a&&/비용 (\d+)/.test(m?.title))cost.cash=Number(m.title.match(/비용 (\d+)/)[1]);rival='남은 조력자 · '+others('remaining');break;
 case 'undaunted':mode=+key.includes('unit');shared='손패 '+p.hand.map(id=>E.name(E.code(id))).join(' · ');rival=list(pl=>'제압 '+Object.values(pl.units).filter(u=>u.suppressed).length+' · 점령 '+pl.score);break;
 }
 return {reference,estimate,tip,mode:why[mode],shared:shared||why.join(' · '),rival:rival||list(pl=>'손패 '+(pl.hand?.length??0)),occupied,cost};
}
