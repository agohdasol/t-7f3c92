// CAPTURE_R52=1 REPORT=verified52 node tools/native-r5-games.cjs, then node tools/native-r52-gallery.cjs
const fs=require('node:fs'),assert=require('node:assert/strict');
const games=require('./native-r5-source/games.json'),dir='docs/native-r52/';
const report=JSON.parse(fs.readFileSync('work/r5/'+(process.env.REPORT||'verified52')+'.json','utf8'));
const ids=Object.keys(games).sort((a,b)=>games[a].name.localeCompare(games[b].name,'ko'));
const titles={board:'기본 판',personal:'개인판',zoom:'확대',target:'대상 선택',choices:'전체보기',preview:'확정 전',actions:'알림 후 행동',category:'카테고리',executed:'선택 직후'};
const phases={first:'첫 차례',late:'중반'};
const table=[['게임','상태','화면','측정 글자 요소','12px 미만','SVG 12px 미만','터치 대상','44px 미만','겹침','좌우 경계 걸침 후보','상태별 브라우저 대화창','선택지 수','묶음 수','캡처']];
let total=0;
const gallery={};
const dockRows=[['게임','상태','구간','제목 높이(px)','첫 선택지까지(px)','카드 최대 높이(px)','보이는 수','카드 수','가능한 행동 수','캡처']];
for(const id of ids){
 const r=report[id];assert(r&&!r.failure&&!r.errors.length&&!r.dialogs.length,id+' incomplete');
 const g=gallery[id]={name:games[id].name};
 for(const [phase,label] of Object.entries(phases)){
   const row=r[phase];assert(row.board&&row.personal&&row.target&&row.choices&&row.list.open&&(!row.list.rows||row.preview||row.executed));
   assert(!Object.keys(row).some(k=>k.endsWith('Miss')||k==='mutated'));
   assert(row.list.rows<=12||row.list.groups>0);
   for(const key of ['dock','inner']){
     const m=row[key];if(!m)continue;
     assert(m.header<=44&&m.gap<=48&&m.card<=64&&m.shown>=Math.min(m.total,4)&&(m.total||!m.legal),id+' '+key);
     const scene=key==='inner'?'category':row.actions?'actions':'board';
     dockRows.push([g.name,phase,key==='inner'?'카테고리':'기본',m.header,m.gap,m.card,m.shown,m.total,m.legal,id+'/'+phase+'-'+scene+'.png']);
   }
   const scenes=g[phase]={};
   for(const [scene,title]of Object.entries(titles)){
     const m=row[scene];if(!m)continue;
     const url=id+'/'+phase+'-'+scene+'.png',file=fs.readFileSync(dir+url);
     assert(file.readUInt32BE(16)===412&&file.readUInt32BE(20)===740,url);
     const stats=[m.texts,m.small.length,m.svg.length,m.targets,m.tiny.length,m.overlaps.length,m.edge.length];
     assert(m.texts&&!m.small.length&&!m.tiny.length&&!m.overlaps.length,url);
     table.push([g.name,phase,title,...stats,row.dialogs,row.list.rows,row.list.groups,url]);
     const metrics=scene==='category'?row.inner:scene==='board'&&!row.actions||scene==='actions'?row.dock:null;
     if(metrics)stats.push(metrics);scenes[scene]=stats;total++;
   }
 }
}
assert.equal(dockRows.length-1,60);
fs.writeFileSync(dir+'actions.csv','\ufeff'+dockRows.map(r=>r.join(',')).join('\n')+'\n');
fs.writeFileSync(dir+'metrics.csv','\ufeff'+table.map(row=>row.join(',')).join('\n')+'\n');
fs.writeFileSync(dir+'metrics.json',JSON.stringify(report,null,2)+'\n');
const html=`<!doctype html>
<html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>모바일 화면 검수 · R5.2</title>
<style>
*{box-sizing:border-box}body{margin:0;color:#efefe9;background:#101922;font:15px/1.6 system-ui,sans-serif;word-break:keep-all}
main{width:min(100%,940px);margin:auto;padding:24px 16px 60px}h1{font-size:clamp(24px,5vw,36px);margin:3px 0 8px;letter-spacing:-.04em}
b, a{color:#79decb}a{text-underline-offset:4px}p{margin:4px 0;color:#b7c7d4}
nav,.bar,.buttons{display:flex;gap:7px;align-items:center;flex-wrap:wrap}.bar{justify-content:space-between;margin-top:18px}.buttons{margin:9px 0}
select,button{font:inherit;min-height:44px;border:1px solid #3d5168;color:inherit;background:#1c2938;border-radius:8px;padding:4px 12px;cursor:pointer}
select{min-width:245px;max-width:100%;font-weight:700}button[aria-pressed=true]{background:#79decb;color:#081e20;font-weight:bold}
figure{margin:0;min-width:0}figcaption{font-size:14px;padding:8px 0}figcaption span{display:block;color:#becdda;font-size:13px}img{display:block;width:100%;max-width:412px;height:auto;outline:1px solid #344355;border-radius:10px}
#shots{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:24px}details{margin-top:22px;border-top:1px solid #3d5168;padding:14px 0}summary{cursor:pointer;color:#79decb;padding:6px 0}#files{display:flex;flex-wrap:wrap;gap:16px;margin:10px 0}strong{color:#ffcb77}
</style>
<main><b>R5.2　/　412 × 740</b><h1>보드게임 모바일 화면 검수</h1>
<p>게임 ${ids.length}개 · 저장 상태 ${ids.length*2}개 · 캡처 ${total}장</p>
<p>첫 차례와 중반의 같은 화면을 비교합니다. 이미지를 누르면 원본이 열립니다.</p>
<div id="files"><a href="actions.csv" download>행동 패널 측정표</a><a href="metrics.csv" download>측정표 내려받기</a><a href="metrics.json">세부 측정값</a><a href="../../?debug=viewport">기기 화면 확인</a></div>
<div class="bar"><select aria-label="게임 선택" id="games"></select><nav><button id="prev">이전 게임</button><button id="next">다음 게임</button></nav></div>
<div class="buttons" id="views"></div><div id="shots" aria-live="polite"></div>
<details><summary>검사 방법과 범위</summary>
<p>Chrome 모바일 터치 환경에서 기기 픽셀 비율 3.5를 적용했습니다. 실제 삼성 인터넷의 글자 크기 130% 설정은 별도 확인이 필요합니다.</p>
<p>화면에서 보이는 글자와 조작 영역을 검사했습니다. 겹침은 최상단에 보이는 글자의 경계 상자를 기준으로 판정합니다. 대화창이 열리면 뒤쪽의 비활성 요소는 자동 측정에서 빠집니다. 이미지에 포함된 글자는 측정 대상에서 제외됩니다.</p>
<p>측정표의 좌우 경계 걸침 후보는 스크롤 영역과 확대 상태의 일부 노출을 포함합니다. 대화창 횟수는 해당 저장 상태의 전체 검사값입니다. 규칙 선택 창과 앱 안의 시트는 브라우저 대화창에 포함되지 않습니다.</p>
<p>행동 패널은 제목 높이 44px 이하, 첫 선택지까지 48px 이하, 카드 높이 64px 이하를 기준으로 검사했습니다. 접힌 목록은 카테고리 버튼을 세며, 스크롤 없이 버튼 네 개까지 모두 보이는지 확인했습니다. 존 컴퍼니와 안드로메다 엣지는 카테고리 안에서도 검사했습니다.</p>
<p>기본 판과 개인판, 판 대상 선택, 전체보기를 점검했습니다. 확대 단계가 있는 게임은 확대 화면을, 선택지가 있는 경우에는 검색 후 확정 전 화면도 담았습니다. 세티는 선택 직후 화면을 보여 줍니다. 중반은 검수용 저장이며 게임 종료 직전과 결산 화면은 포함하지 않습니다.</p></details></main>
<script>
const games=${JSON.stringify(gallery)},titles=${JSON.stringify(titles)},phases=${JSON.stringify(phases)};
const select=document.querySelector('#games'),views=document.querySelector('#views'),shots=document.querySelector('#shots');
const ids=Object.keys(games);for(const id of ids)select.add(new Option(games[id].name,id));
let [game,scene]=location.hash.slice(1).split('/');
select.value=ids.includes(game)?game:'shackleton';
function draw(){
 const id=select.value,g=games[id];views.replaceChildren();shots.replaceChildren();
 if(!g.first[scene]&&!g.late[scene])scene='board';
 history.replaceState(null,'','#'+id+'/'+scene);
 for(const [key,label]of Object.entries(titles)){
  if(!g.first[key]&&!g.late[key])continue;
  const b=document.createElement('button');b.textContent=label;b.setAttribute('aria-pressed',key===scene);
  b.onclick=()=>{scene=key;draw()};views.append(b);
 }
 for(const [phase,label]of Object.entries(phases)){
   const stats=g[phase][scene],figure=document.createElement('figure');shots.append(figure);
   if(!stats){figure.textContent=label+' · 해당 단계 없음';continue}
   const [texts,small,svg,touch,tiny,overlap]=stats;
   const caption=document.createElement('figcaption');caption.textContent=label+' · '+g.name;
   const m=document.createElement('span');m.textContent='12px 미만 '+small+'/'+texts+'　44px 미만 '+tiny+'/'+touch+'　겹침 '+overlap+'건';caption.append(m);
   const dock=stats[7];
   if(dock){
     const label=document.createElement('span');
     label.textContent='제목 '+dock.header+'px · 첫 선택지 '+dock.gap+'px · 카드 '+dock.card+'px · '+dock.shown+'/'+dock.total+'개 표시';
     caption.append(label);
   }
   const a=document.createElement('a'),img=new Image();a.href=img.src=id+'/'+phase+'-'+scene+'.png';
   img.alt=g.name+' '+label+' '+titles[scene];a.append(img);figure.append(caption,a);
 }
}
select.onchange=draw;
function change(dir){select.selectedIndex=(select.selectedIndex+dir+ids.length)%ids.length;draw()}
document.querySelector('#prev').onclick=()=>change(-1);
document.querySelector('#next').onclick=()=>change(1);draw();
</script></html>`;
fs.writeFileSync(dir+'index.html',html+'\n');
console.log(ids.length+' games, '+total+' captures');
