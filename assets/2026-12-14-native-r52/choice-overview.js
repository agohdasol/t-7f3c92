(function(root){'use strict';
const frame=document.getElementById('game-frame');if(!frame||!root.GameHistory)return;
const diagnostics=[],profiles={redcathedral:{state:'s',label:'redcathedral'},etchinstone:{state:'s'},tkid:{special:'tkid'},cm:{runner:'humanAct'},andromedasedge:{runner:'perform'},worldorder:{runner:'perform'},northamericanrailways:{runner:'price'},seti:{runner:'seti'},container:{runner:'apply'},manila:{runner:'execute'},hellas:{runner:'execute'},stupormundi:{runner:'act'},greatlibrary:{runner:'execute'},deckers:{selection:true}};
function scope(profile){
 if(window.ChoiceOverviewScope)return;
 const read=()=>eval(profile.state||'state');
 const engine=()=>{try{if(typeof E!=='undefined')return E;if(typeof G!=='undefined')return G;}catch{}return null;};
 const byName=n=>{try{return eval(n);}catch{return null;}};
 function allowed(){const s=read();if(!s||s.result||s.over)return false;if(document.body.dataset.seatLocked==='true'||document.querySelector('#handoff-dialog[open],#handoff[open],#setup-dialog[open],#setup[open]'))return false;for(const name of ['canPlay','canAct','humanTurn','human','isHuman']){const f=byName(name);if(typeof f==='function')return !!f();}for(const name of ['local','seats']){const q=byName(name);if(q?.canPlay)return !!q.canPlay();if(q?.locked)return false;}return !s.players?.[s.decisionPlayer??s.current]?.isAI;}
 function all(){if(!allowed())return[];const s=read(),e=engine();if(profile.special==='tkid'){const d=byName('draft');if(!d)return [{type:'pass'},...s.players[s.current].hand.map(card=>({type:'overviewCard',card}))];if(d.preview){if(d.summon)return[{type:'overviewConfirm',card:d.card}];const xs=e.summonChoices(d.preview);return xs.length?xs.map(summon=>({type:'overviewSummon',card:d.card,summon})):[{type:'overviewConfirm',card:d.card}];}return byName('candidates')().map(effect=>({type:'overviewEffect',card:d.card,effect}));}
  let a=(e.legalActions||e.legal||e.actions).call(e,s,...(profile.selection?[byName('selection')()]:[]));const can=byName('canChoose');if(typeof can==='function')a=a.filter(can);return a;}
 function rowInfo(a){if(profile.runner==='seti'&&window.setiChoiceText)return {title:window.setiChoiceText(a),detail:window.setiChoiceText(a).includes(a.detail)?'':a.detail};const s=read(),e=engine();if(a.type==='bid'&&a.value!=null&&profile.runner==='humanAct')return {title:a.value+'번 원반 입찰'};if(profile.special==='tkid'){if(a.type==='pass')return {title:'패스',detail:'행동하지 않고 차례를 마칩니다.'};const c=e.CARDS[a.card],summon=a.summon;return {title:a.type==='overviewSummon'?'추종자 소환 · '+(e.REGIONS.find?.(r=>r.id===summon.region)?.name||summon.region):a.type==='overviewConfirm'?'선택 확정':c.name||c.title||a.card,detail:a.effect?e.describeEffect(a.effect):summon?(e.FACTIONS[summon.faction]?.name||summon.faction):c.description||'현재 단계의 선택지를 펼쳐 봅니다.'};}
  if(profile.runner==='execute'&&a.type==='bid'&&a.amount!=null)return {title:'항구 관리자 경매 · '+a.amount+'페소 입찰',detail:'현재 최고 입찰가 '+s.bid+'페소'};
  if(profile.runner==='apply'){const names={buyMachine:'기계 구입',buyWarehouse:'창고 구입',produce:'화물 생산',buyFactory:'공장 화물 구입',sail:'배 이동',reprice:'판매가 조정',harborPurchase:'항구 화물 구입',harborLoad:'항구 화물 선적',callBank:'은행 경매',bankReturn:'은행 화물 반환',settleBank:'은행 경매 정산',distributeBankSeizure:'압류 화물 배분',bid:'밀봉 입찰',rebid:'추가 입찰',resolveAuction:'경매 낙찰 확정',seize:'화물 압류',discard:'최종 폐기 색 선택',pass:'패스',loan:'대출',repay:'대출 상환'};const color=a.color===undefined?'':e.COLORS[a.color]?.name||'',location=a.target!==undefined?byName('locationName')(a.target):'',draftTypes=['produce','buyFactory','sail','reprice','harborPurchase','harborLoad','callBank','bankReturn','settleBank','distributeBankSeizure'];return {title:(names[a.type]||'화물 처리')+(color?' · '+color:'')+(location?' · '+location:'')+(a.amount!==undefined?' · $'+a.amount:''),detail:a.type==='produce'?a.colors.map(c=>e.COLORS[c].name).join(' · ')+' · 선택 후 판매가를 정합니다.':a.type==='buyFactory'?(a.seller===null?'항구 판매가 조정 또는 구입할 화물을 고릅니다.':s.players[a.seller].name+'의 화물 '+a.items.length+'개 · 구입 후 판매가를 정합니다.'):draftTypes.includes(a.type)?'선택 후 원래 화면에서 화물·수량·가격을 확인합니다.':a.type==='resolveAuction'?(a.keep?'선주가 최고 입찰액을 지불하고 보유':s.players[a.winner].name+'에게 낙찰'):''};}
  if(e.ACTIONS&&Array.isArray(e.ACTIONS)){const v=e.ACTIONS.find(x=>x.id===a.id);if(v)return {title:v.name,detail:v.cost?'비용 대리석 '+v.cost:'공동 행동 여부와 배치 칸을 이어서 고릅니다.'};}
  let d=null;if(profile.label==='redcathedral')d=e.label(a,s);else if(typeof e.describe==='function')try{d=e.describe(s,a);}catch{}if(!d&&typeof e.label==='function')try{d=e.label(s,a);}catch{}if(!d&&typeof byName('describe')==='function')try{d=byName('describe')(a);}catch{}if(!d&&typeof byName('aLabel')==='function')try{d={title:byName('aLabel')(a)};}catch{}
  if(!d&&typeof byName('actionLabel')==='function')try{d=byName('actionLabel')(a);}catch{}if(Array.isArray(d))d={title:d[0],detail:d[1]};if(typeof d==='string')d={title:d};d=d||{};
  let title=d.title||a.title||a.label||a.text||'',detail=d.detail||a.detail||'';if(!title){const names={pass:'패스',end:'차례 마치기',place:'배치',move:'이동',bid:'입찰',confirm:'확정',roll:'주사위 굴리기',crown:'왕관 선택',color:'색상 선택',produce:'생산',buy:'구입',sell:'판매',sail:'출항',loan:'대출',repay:'대출 상환',build:'건설',discard:'버리기',keep:'가져오기',take:'획득',support:'지원',resolve:'효과 처리',structure:'성채 행동',regroup:'재정비',divert:'우회',upgrade:'강화',fuse:'융합',recruit:'모집',deliver:'운송',collect:'회수',choose:'선택'};title=names[a.type]||'선택';}
  if(!detail&&typeof e.actionInfo==='function')try{detail=e.actionInfo(s,a);}catch{}if(!detail&&typeof byName('detailAction')==='function')try{detail=byName('detailAction')(a);}catch{}if(!detail&&typeof byName('aHelp')==='function')try{detail=byName('aHelp')(a);}catch{}
  return {title:String(title),detail:String(detail||'')};}
 function run(a){if(!allowed())return false;const s=read(),key=JSON.stringify(a),candidate=all().find(x=>JSON.stringify(x)===key);if(!candidate)return false;
  if(profile.special==='tkid'){const d=byName('draft');if(a.type==='overviewCard')byName('startCard')(a.card);else if(a.type==='overviewEffect'){d.effect=a.effect;d.preview=engine().previewEffect(s,d.card,a.effect);d.summon=null;byName('render')();}else if(a.type==='overviewSummon')byName('selectSummon')(a.summon.region,a.summon.faction);else byName('commitHuman')(a.type==='pass'?engine().pass(s):engine().play(s,d.card,d.effect,d.summon));return true;}
  if(profile.runner==='apply'&&['produce','buyFactory','sail','reprice','harborPurchase','harborLoad','callBank','bankReturn','settleBank','distributeBankSeizure'].includes(a.type)){const type=a.type==='reprice'?(a.area==='factory'?'repriceFactory':'repriceHarbor'):a.type==='settleBank'?'bankSettle':a.type==='distributeBankSeizure'?'bankDistribute':a.type;byName('resetDraft')();const next=byName('makeDraft')(s,type);if(a.colors)next.colors=a.colors.slice();if(a.target!==undefined)next.target=a.target;if(a.seller!==undefined)next.seller=a.seller;if(a.items)next.items=a.items.slice();if(a.kind)next.kind=a.kind;if(a.lot!==undefined)next.lot=a.lot;if(a.amount!==undefined)next.amount=a.amount;eval('draft=next');byName('render')();return true;}
  if(profile.runner==='price'&&a.type==='share'&&a.price===null){byName('openPrice')(candidate);return true;}
  if(profile.runner==='seti'){if(window.setiChooseAction){window.setiChooseAction(candidate);return true}const b=document.createElement('button');b.dataset.act=engine().actions(s).findIndex(x=>x.id===candidate.id);document.body.append(b);b.click();b.remove();return true;}
  const names=profile.runner&&profile.runner!=='price'?[profile.runner]:['commit','perform','execute','act','humanAct','apply'];for(const n of names){const f=byName(n);if(typeof f==='function'){f(candidate);return true;}}return false;}
 window.ChoiceOverviewScope={read,allowed,all,describe:rowInfo,run,refresh:()=>byName('render')()};
}
function decorate(game,html){const p=profiles[game]||{},matches=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].filter(m=>m[1].includes('document')&&/function\s+render\([^)]*\)\s*\{/.test(m[1])),target=matches.at(-1)?.index;return html.replace(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g,(tag,code,offset)=>{if(offset!==target)return tag;return '<script>'+code.replace(/(function\s+render\([^)]*\)\s*\{)/,(match,opening)=>opening+'('+scope.toString()+')('+JSON.stringify(p)+');')+'</script>';});}
const original=root.GameHistory.decorate;root.GameHistory.decorate=function(game,html){return original.call(this,game,decorate(game,html));};
const css=`
.choice-overview-open{min-height:44px!important;min-width:84px!important;padding:5px 9px!important;font-size:13px!important;line-height:1.3!important;white-space:nowrap!important;flex:none!important;border:1px solid currentColor!important;border-radius:8px!important;background:var(--av-bg,var(--panel,#17343b))!important;color:inherit!important;cursor:pointer}.choice-overview-open[disabled]{opacity:.5}.choice-overview-toolbar{display:flex;justify-content:flex-end;gap:6px;margin:0 0 4px;flex:none}.choice-overview-native{display:none!important}
#choice-overview{width:min(1080px,calc(100vw - 16px));max-width:none;max-height:calc(100dvh - 16px);padding:12px;border:1px solid currentColor;border-radius:12px;box-sizing:border-box;background:var(--av-bg,var(--panel,#17343b));color:inherit;font:14px/1.5 'Malgun Gothic',sans-serif;overflow:auto}#choice-overview::backdrop{background:#03121bd9}#choice-overview>header{position:sticky;top:-12px;z-index:2;display:flex;align-items:center;gap:8px;padding:5px 0;background:inherit}#choice-overview h2{flex:1;font:700 19px/1.4 'Malgun Gothic',sans-serif;margin:0}#choice-overview [data-overview-close]{min-width:54px;min-height:44px;font-size:14px;padding:6px}#choice-overview label{display:block;font-size:13px}#choice-overview input{display:block;box-sizing:border-box;width:100%;min-height:44px;font:inherit;padding:7px;margin:4px 0 8px;border:1px solid #8c9b92;border-radius:6px;background:inherit;color:inherit}#choice-overview-count{font-size:13px;margin:6px 0 10px}#choice-overview-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));align-items:start;gap:8px}#choice-overview-list button{display:block;min-height:60px;width:100%;height:auto;text-align:left;white-space:normal;overflow-wrap:anywhere;font:14px/1.5 'Malgun Gothic',sans-serif;box-sizing:border-box;padding:10px;border:1px solid #8c9b92;border-radius:8px;color:inherit;background:transparent;cursor:pointer}#choice-overview-list button>b{display:block;font-size:15px;white-space:normal!important}#choice-overview-list button>small{display:block;font-size:13px!important;white-space:normal;line-height:1.5;margin-top:6px;color:inherit;opacity:.9}#choice-overview-list button[hidden]{display:none!important}#choice-overview-status{font-size:13px;color:#e6b67d}#choice-overview [data-overview-actions]{display:flex;gap:6px}#choice-overview .overview-confirm{position:sticky;bottom:-12px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:10px 0;background:inherit;border-top:1px solid #8c9b92}#choice-overview .overview-confirm p{flex:1;margin:0;min-width:160px}#choice-overview .overview-confirm button{min-height:44px;padding:7px 12px;font:inherit}#choice-overview .overview-selected{outline:3px solid #c79e4d;outline-offset:-3px}
@media(max-width:600px){#choice-overview{padding:10px}#choice-overview>header{top:-10px}#choice-overview-list{grid-template-columns:1fr}#choice-overview h2{font-size:17px}}
@media(max-width:760px){
body.overview-peek #choice-overview[open]{position:fixed!important;inset:45dvh 0 0!important;margin:0!important;max-width:none!important;width:100%!important;box-sizing:border-box;height:55dvh!important;max-height:55dvh!important;display:flex!important;flex-direction:column;gap:4px;border-radius:15px 15px 0 0;overflow:hidden;padding:6px 10px max(6px,env(safe-area-inset-bottom));backdrop-filter:none}
body.overview-peek #choice-overview::backdrop{background:transparent;backdrop-filter:none}
#choice-overview>header{position:static;padding:0;flex:none}
#choice-overview label{display:flex;align-items:center;gap:8px;flex:none}
#choice-overview input{width:0;flex:1;margin:0}
#choice-overview :is(#choice-overview-count,#choice-overview-status){margin:0;font-size:13px}
#choice-overview-status:empty{display:none}
#choice-overview-list{display:flex;flex-direction:column;gap:5px;min-height:0;overflow:auto;overscroll-behavior:contain;flex:1;align-items:stretch}
#choice-overview-list>*{flex:none}
#choice-overview-list details{width:100%;padding:0;margin:0;background:none;color:inherit}
#choice-overview-list details[hidden],#choice-overview-list button[hidden]{display:none!important}
#choice-overview-list details:not([open])>button{display:none!important}
#choice-overview-list details>summary{display:list-item;box-sizing:border-box;min-height:44px;padding:10px;border:1px solid #80979b;border-radius:8px;font-size:14px;cursor:pointer}
#choice-overview-list details button{margin:3px 0}
#choice-overview .overview-confirm{position:static;flex:none;padding:5px 0}
#choice-overview .overview-confirm p{min-width:120px;font-size:13px;max-height:60px;overflow:auto}
#r51-track{position:fixed;z-index:80;top:64px;left:8px;display:grid;gap:4px;background:#112d3e;color:white;padding:7px;border-radius:8px;border:1px solid #62889a;font-size:13px;pointer-events:none}
#r51-track b{text-align:center;padding:2px 4px;border-radius:4px}
#r51-track b.current{background:#2b6177}
#r51-track b.next{background:#ffcf49;color:#122132}
.r51-location{outline:3px solid #ffcf49!important;outline-offset:-3px!important;box-shadow:inset 0 0 0 5px #b26200!important;filter:drop-shadow(0 0 4px #ffd754)!important}
svg .r51-location>:is(circle,rect,polygon,path),svg .r51-location:is(circle,rect,polygon,path){stroke:#ffcf49!important;stroke-width:4!important;vector-effect:non-scaling-stroke;fill:#c16100!important;fill-opacity:.85}
#v-sheet .choice-overview-open{position:absolute;right:6px;top:1px;z-index:5}
#v-sheet:has(.choice-overview-open) #v-sheet-handle{width:calc(100% - 96px)}
.mobile-dock{position:relative}
.mobile-dock .choice-overview-open{position:absolute;top:0;right:0;z-index:3}
.mobile-dock #mobile-prompt{padding-right:90px;min-height:44px}
}
`;
let dispose=null;
function attach(){dispose?.();dispose=null;let win,doc;try{win=frame.contentWindow;doc=win.document;}catch{return;}if(!doc.body)return;const game=frame.dataset.game;if(!game)return;
 const style=doc.createElement('style');style.textContent=css+'#choice-overview .overview-confirm[hidden]{display:none!important}.choice-overview-open{background:transparent!important}';style.dataset.choiceOverview='style';doc.head.append(style);const modal=doc.createElement('dialog');modal.id='choice-overview';modal.setAttribute('aria-labelledby','choice-overview-title');modal.innerHTML='<header><h2 id="choice-overview-title">선택지 전체보기</h2><button data-overview-close>닫기</button></header><label>선택지 검색<input type="search" autocomplete="off" placeholder="이름·효과·비용으로 찾기"></label><p id="choice-overview-count"></p><p id="choice-overview-status" role="status"></p><div id="choice-overview-list"></div><div class="overview-confirm" hidden><p></p><button data-overview-confirm>선택 실행</button><button data-overview-clear>다시 고르기</button></div>';const color=win.getComputedStyle(doc.body).color;let bg=win.getComputedStyle(doc.querySelector('main')||doc.body).backgroundColor;if(bg==='rgba(0, 0, 0, 0)')bg=win.getComputedStyle(doc.body).backgroundColor;if(bg==='rgba(0, 0, 0, 0)')bg=(color.match(/\d+/g)||[]).slice(0,3).reduce((n,x)=>n+Number(x),0)<384?'#f5f1e5':'#17343b';modal.style.setProperty('--av-bg',bg);modal.style.color=color;doc.body.append(modal);
 let rows=[],selected=null,signature='',pending=false,button=null,heading=null;
 const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function hook(){return win.ChoiceOverviewScope;}
 const mobile=()=>win.matchMedia('(max-width:760px)').matches;
 const list=doc.getElementById('choice-overview-list');
 function ensure(){pending=false;const special=mobile()&&doc.querySelector('#v-sheet,.mobile-dock');
 const dock=special||doc.querySelector('#v-context,.dock,#dock,.choices-panel,.action-panel,#action-panel,#action-dock,#phone-dock,.action-dock,#choices-panel');if(!dock)return;const target=special||dock.querySelector('.dock-heading,.dock-head,.choices-heading,.action-heading,header')||dock;
  if(!button||!button.isConnected||!target.contains(button)&&!button.closest(".compact-bar")){heading=doc.createElement('div');heading.className='choice-overview-toolbar';button=doc.createElement('button');button.className='choice-overview-open';button.dataset.overviewOpen='';button.type='button';button.textContent='전체보기';button.setAttribute('aria-haspopup','dialog');heading.append(button);if(special)target.append(button);else if(target===dock)target.prepend(heading);else target.append(button);}
  const available=hook();button.disabled=false;
  for(const el of dock.querySelectorAll('button'))if(el!==button&&!el.closest('#choice-overview')&&(el.id==='all-choices'||el.dataset.panel==='actions'||el.dataset.panel==='choices'||/^(전체\s*(행동|선택지|선택|보기)|모든\s*선택지)$/.test(el.textContent.trim())))el.classList.add('choice-overview-native');
  win.compactDock?.(dock,button);
 }
 function schedule(){if(pending)return;pending=true;win.requestAnimationFrame(ensure);}

 const family={launch:'함선 발사',return:'정거장 복귀',nomads:'지도자 이동',bonus:'추가 자원',tactic:'전술 카드',reorderModules:'모듈 순서',up:'연구 트랙',spend:'자원 교환',special:'특수 행동',pass:'패스',spaceshipAction:'함선 행동',market:'시장 이동',hire:'계약자 파견',claim:'구역 확보',build:'건설',buyFactory:'공장 화물',sail:'선박 이동',play:'카드 사용',corner:'카드 효과',exchange:'교환',place:'배치',move:'이동',worker:'일꾼 행동'};
 function group(row){
   const {a,title}=row;
   if(game==='shackleton'&&a.type==='crater')return '크레이터 · '+title.split(' · ')[0];
   if(game==='whitecastle'&&a.args?.die)return title.split(' → ')[0];
   if(game==='barcelona'&&a.board==='node')return '교차 지점 '+(1+Math.floor(a.target/5))+'행';
   if(game==='redcathedral'&&a.type==='claim')return title.split('탑')[0]+'탑 · 확보';
   if(game==='redcathedral'&&a.type==='market')return title.split(' → ')[0];
   return a.group||a.category||family[a.type]||title.split(/ · | → | [0-9]/)[0]||'기타 행동';
 }
 function clearLocation(){doc.getElementById('r51-track')?.remove();doc.body.classList.remove('preview-work');for(const el of doc.querySelectorAll('.r51-location'))el.classList.remove('r51-location')}
 function preview(a){
   clearLocation();if(!mobile())return;
   const params={...a,...a.args};
   const mark=selector=>{
     const nodes=Array.from(doc.querySelectorAll(selector)).filter(n=>n.getClientRects().length&&!n.closest('#choice-overview,.dock,#dock,.mobile-dock'));
     for(const n of nodes)n.classList.add('r51-location');
     return nodes.length;
   };
   const attr=(k,v)=>v!=null&&mark('[data-'+k+'="'+win.CSS.escape(String(v))+'"]');
   if(params.board&&params.target!=null)mark('[data-target-kind="'+win.CSS.escape(params.board)+'"][data-target-id="'+win.CSS.escape(String(params.target))+'"]');
   for(const k of ['region','hex','location','node','planet','city','sector','department','slot','basin','company','card','space','territory','die','field','track','shuttle','building','player'])if(params[k]!=null)attr(k,params[k]);
   if(game==='seti'){
     attr('v-planet',params.planet??(a.type==='launch'?'earth':null));attr('v-star',params.star??params.sector);
     if(a.type==='play')attr('v-card',params.id);
   }
   if(game==='shackleton')attr('row',params.row);
   if(game==='barrage'){attr('site',a.target);attr('pipe',a.target);attr('source',a.source)}
   if(game==='northamericanrailways'&&Number.isInteger(a.col)){
     mark('.market-columns > .stock.available[data-stock="'+a.col+'"]');
   }
   if(game==='nusfjord'){
     if(a.space){
       doc.body.classList.add('preview-work');
       if(!attr('nf-space',a.space))attr('view','actions');
     }
     attr('building',a.building);attr('cell',a.cell);
   }
   if(game==='nippon')attr('region-panel',params.region);
   if(game==='hellas')attr('cell',a.cell??a.to);
   if(game==='tkid')attr('region',a.effect?.region??a.summon?.region);
   if(game==='deckers')for(const target of a.targets||[])attr('node',target?.node??target);
   if(game==='undaunted'){attr('map-tile',params.tile??params.to);attr('map-unit',params.unit)}
   if(game==='marcopolo')attr('city',a.to??a.path?.at(-1));
   if(game==='johncompany')attr('office',a.office);
   if(game==='greenwood')attr('node',a.to??a.dest);
   if(game==='sweetlands'){
     attr('hex',a.hex??a.to);
     if(a.area)attr('view','table');
     if(a.type==='prosperity')attr('view','public');
   }
   if(game==='redcathedral'&&a.type==='market')attr('space',a.to);
   if(game==='teotihuacan')attr('board',a.to);
   if(game==='container')attr('mobile-destination',a.target??a.to??a.destination??a.seller??a.player);
   if(game==='andromedasedge'){attr('region',a.tile);attr('region',a.from);if(a.type==='return'||a.mod)attr('view','station')}
   if(game==='gaia'){
     const hex=params.coordinates??params.coord??params.location;
     if(hex)for(const coord of [hex].flat())attr('hex',coord);
     if(a.field&&!attr('research',a.field)){
       attr('view','research');
       if(a.type==='up'&&Number.isInteger(a.to)){
         const track=doc.createElement('div');track.id='r51-track';
         track.textContent=win.GaiaData.tracks[a.field]||'연구';
         for(let i=5;i>=0;i--){
           const level=doc.createElement('b');level.textContent=i+'레벨';
           if(i===a.to)level.className='next r51-location';
           if(i===a.to-1)level.className='current';
           track.append(level);
         }
         doc.body.append(track);
       }
     }
     if(a.type==='spaceshipAction')attr('view','ships');
   }
 }
 function refresh(){
   const api=hook();if(!api){doc.getElementById('choice-overview-status').textContent='이 화면의 전체 선택지는 기본 정보 창에서 확인할 수 있습니다.';return}
   const actions=api.all();rows=actions.map(a=>({...api.describe(a),a}));signature=JSON.stringify(actions);selected=null;
   clearLocation();modal.querySelector('.overview-confirm').hidden=true;
   doc.getElementById('choice-overview-status').textContent=actions.length?'':'현재 선택할 행동이 없습니다. 차례 또는 현재 입력을 확인해 주세요.';
   list.replaceChildren();const groups=new Map();
   rows.forEach((row,i)=>{
     let parent=list;
     if(mobile()&&rows.length>12){
       const label=group(row);
       parent=groups.get(label);
       if(!parent){
         parent=doc.createElement('details');parent.dataset.label=label;
         parent.append(doc.createElement('summary'));list.append(parent);groups.set(label,parent);
       }
     }
     const button=doc.createElement('button');button.type='button';button.dataset.overviewRow=i;
     button.innerHTML='<b>'+(win.setiChoiceText?escape(row.title).replace(/^(공개 카드 버리기|카드 버리기)/,'<span class="discard-label">$1</span>'):escape(row.title))+'</b>'+(row.detail?'<small>'+escape(row.detail)+'</small>':'');parent.append(button);
   });
   list.scrollTop=0;filter();
 }
 function filter(){
   if(selected!==null){
     selected=null;clearLocation();list.querySelector('.overview-selected')?.classList.remove('overview-selected');
     modal.querySelector('.overview-confirm').hidden=true;
   }
   const q=modal.querySelector('input').value.normalize('NFKC').toLocaleLowerCase('ko').trim();let shown=0;
   for(const b of list.querySelectorAll('[data-overview-row]')){
     const row=rows[+b.dataset.overviewRow];
     b.hidden=!!q&&!(row.title+' '+row.detail+' '+(b.parentNode.dataset.label||'')).normalize('NFKC').toLocaleLowerCase('ko').includes(q);
     if(!b.hidden)shown++;
   }
   for(const group of list.querySelectorAll('details')){
     const count=group.querySelectorAll('button:not([hidden])').length;group.hidden=!count;group.open=!!q&&!!count;
     group.querySelector('summary').textContent=group.dataset.label+' · '+count+'개';
   }
   doc.getElementById('choice-overview-count').textContent=q?shown+' / 전체 '+rows.length+'개':'전체 '+rows.length+'개';
   list.scrollTop=0;
 }
 function fit(){
   doc.body.classList.toggle('overview-peek',modal.open&&mobile());
   win.nativeMap?.schedule();
   win.dispatchEvent(new win.Event('resize'));
 }
 function show(){if(!modal.open)modal.showModal();fit()}
 modal.addEventListener('close',()=>{clearLocation();fit()});
 const click=e=>{const b=e.target.closest('[data-overview-open],[data-overview-close],[data-overview-row],[data-overview-confirm],[data-overview-clear]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();if(b.hasAttribute('data-overview-open')){modal.querySelector('input').value='';refresh();show();return;}if(b.hasAttribute('data-overview-close')){modal.close();return;}if(b.dataset.overviewRow!==undefined){selected=+b.dataset.overviewRow;if(!win.setiChooseAction){for(const x of list.querySelectorAll('[data-overview-row]'))x.classList.toggle('overview-selected',+x.dataset.overviewRow===selected);preview(rows[selected].a);const c=modal.querySelector('.overview-confirm');c.hidden=false;c.querySelector('p').textContent=rows[selected].title;return;}}if(b.hasAttribute('data-overview-clear')){selected=null;clearLocation();list.querySelector('.overview-selected')?.classList.remove('overview-selected');modal.querySelector('.overview-confirm').hidden=true;return;}if(selected!==null){const a=rows[selected]?.a,api=hook();if(!api||signature!==JSON.stringify(api.all())){refresh();doc.getElementById('choice-overview-status').textContent='상황이 바뀌어 선택지를 갱신했습니다. 다시 골라 주세요.';return;}modal.close();try{if(!api.run(a))throw Error('선택지를 다시 확인해 주세요.');}catch(err){diagnostics.push({game,error:err.message});doc.getElementById('choice-overview-status').textContent=err.message;refresh();show();}}};
 win.addEventListener('click',click,true);modal.querySelector('input').addEventListener('input',filter);const observer=new win.MutationObserver(rs=>{if(rs.every(r=>r.target.nodeType===1&&r.target.closest?.('#choice-overview,.choice-overview-toolbar')))return;schedule();});observer.observe(doc.body,{subtree:true,childList:true});ensure();dispose=()=>{observer.disconnect();win.removeEventListener('click',click,true);};root.ChoiceOverview.current={game,open:()=>button?.click(),rows:()=>rows.map(({title,detail})=>({title,detail})),hook:()=>hook()};
}
root.ChoiceOverview={decorate,attach,diagnostics,current:null};frame.addEventListener('load',()=>root.setTimeout(attach,0));
})(window);
