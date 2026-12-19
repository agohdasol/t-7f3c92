(function(root){
'use strict';
const actions=['여행','성전','영향력','건설','모집'], pairs=[[0,3],[1,3],[2,0],[0,1],[3,2],[4,2]];
const buildings=['성','교회','농장','은행','망루','예배당','방앗간','금고'], enemies=['프로이센','슬라브','사라센'];
const levels=['Ⅰ','Ⅱ','Ⅲ','Ⅳ','Ⅴ','Ⅵ','Ⅶ'];
const orders=[
 ['알칸타라','원하는 쐐기에 토큰 1개를 더 놓고, 쐐기 하나를 향상시킵니다.'],
 ['아비즈','토큰 1개를 더 놓습니다. 사용한 쐐기부터 분배할 수도 있습니다.'],
 ['칼라트라바','쐐기마다 토큰 1개로 시작하며 모든 행동에 +1을 받습니다. 숙련자용입니다.'],
 ['성묘','두 여행 쐐기에 토큰을 1개씩 더 놓습니다. 여행할 때 이동값이 1 줄어듭니다.'],
 ['구호','토큰 1개를 뺍니다. 분배할 때 쐐기 하나를 한 번 건너뛸 수 있습니다.'],
 ['몬테사','흑기사를 함께 놓고 내 기사로 씁니다. 여행할 때 이동값을 1 더합니다.'],
 ['산티아고','쐐기 하나를 향상합니다. 사용한 쐐기부터 분배할 수도 있습니다.'],
 ['성 라자루스','토큰 1개를 빼고, 쐐기 3개를 향상시킵니다.'],
 ['성전','서로 다른 쐐기 두 곳에서 토큰을 1개씩 뺍니다. 분배할 때 한 번은 한 곳에 2개를 놓을 수 있습니다.'],
 ['튜턴','분배할 때마다 시계 방향과 반시계 방향 중 하나를 고릅니다.'],
 ['띠 여성','토큰 2개를 거대 토큰으로 바꿉니다. 행동할 때는 2개, 분배할 때는 1개로 셉니다.'],
 ['브란덴부르크 관구','내 기사가 있는 지역과 바로 이웃한 지역에서도 영향력 타일을 가져옵니다.'],
 ['용','빈 지역이나 건물 1개가 있는 곳에 확장 건물을 지을 때 기본 비용을 1 낮춥니다. 짝 건물 할인과 중복되지 않습니다.'],
 ['리보니아 검의 형제','확장 건물을 지은 차례가 끝날 때 원하는 쐐기 하나를 추가로 분배할 수 있습니다.']
];
const effects=[
 ['기사 1명 배치','여행 +1','기사 1명 배치, 성전 +1','적 3종 한 세트마다 4점'],
 ['영향력 +1','영향력 +1','영향력 +1, 여행 +1','6점'],
 ['모집 +1','모집 +1','모집 +1, 영향력 +1','지도 위 내 기사와 모집한 부대마다 1점'],
 ['건설 +1','건설 +1','건설 +1, 영향력 +1','지도에 지은 내 Ⅳ 건물마다 4점'],
 ['다음 부대 무료 모집','다음 부대 무료 모집','다음 부대 무료 모집','모집한 부대마다 1점'],
 ['행동 토큰 1개 추가','행동 토큰 1개 추가','행동 토큰 1개 추가','토큰이 2개 이상인 쐐기마다 2점'],
 ['Ⅰ 건물 제거 가능','Ⅰ~Ⅱ 건물 제거 가능','Ⅰ~Ⅲ 건물 제거 가능','Ⅰ~Ⅳ 건물 제거 가능 (은행 Ⅳ 제외)'],
 ['즉시 향상, 종료 시 1점','즉시 향상, 종료 시 1점','즉시 향상, 종료 시 2점','향상된 쐐기마다 1점']
];
const range=n=>Array.from({length:n},(_,i)=>i), sum=a=>a.reduce((x,y)=>x+y,0);
const copy=s=>JSON.parse(JSON.stringify(s));
function random(s){s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return s.rng/4294967296}
function shuffle(s,a){for(let i=a.length-1;i>0;i--){const j=Math.floor(random(s)*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const cur=s=>s.players[s.current];
const wedge=(p,i)=>pairs[p.wheel[i]], title=(p,i)=>wedge(p,i).map(a=>actions[a]).join(' + ');
const available=(p,i)=>wedge(p,i).slice(0,p.up[i]?2:1);
const power=(p,i)=>p.tokens[i]+Number(p.giant===i);
const next=(p,b)=>p.built[b].indexOf(0);
const cost=(b,l)=>3+l+(b===3?l:b>=4?2:0);
const troopMax=s=>s.exp?7:5;
const strength=(s,f)=>f===2?6:s.exp?3+s.track[f]:[3,4,5,6,7,8,8,9,9,10][Math.min(9,s.track[f])];
const orderName=p=>p.order<0?'기사단 능력 없음':orders[p.order][0]+' 기사단';
// 각 열의 세로 반 칸 단위 좌표. 같은 열은 두 칸, 옆 열은 한 칸 차이가 이웃이다.
const cols=[[1,7,9],[0,2,4,6,8],[3,5,7],[0,2,4,6,8,10],[1,3,5,7],[0,2,4,6,8,10],[1,3,5,7,9],[0,2,4,6,8,10],[1,3,5,7,9]];
const places='아일랜드 레온 카스티야 스코틀랜드 잉글랜드 노르망디 가스코뉴 아라곤 파리 클레르몽 랑그도크 덴마크 작센 로렌 부르고뉴 코르시카 사르데냐 스웨덴남부 보헤미아 바이에른 로마냐 프로이센서부 폴란드 23번 아드리아해북부 나폴리 시칠리아 프로이센 28번 헝가리 세르비아 31번 32번 33번 34번 불가리아 36번 에게해서부 38번 39번 흑해서부 콘스탄티노폴리스 에게해동부'.split(' ');
const starts=[5,6,8,10];
// 숫자는 건물 종류, -는 비용 할인, +는 추가 영향력. 분할 타일은 각 효과를 별도로 계산한다.
const tiles=['20-1','10+1','1+2','3+2','2-1 2+1','2+2','12+1','23+1','13-1','13+1','1-2','3-1 3+1','0-1 1+1','12-1','2-2','2-1 1+1','3-1 1+1','03+1','3-2','23-1','3-1 0+1','0+2','2-1 0+1','0-1 0+1','03-1','20+1','2-1 3+1','0-2','1-1 1+1','10-1'];
const fixed={5:'03-1',6:'13-1',8:'12-1',9:'12-1 03-1',10:'20-1'};
function discounts(r,b){
 const d={cut:0,extra:0};
 for(const t of r.bonus)for(const c of t.split(' '))if(c.slice(0,-2).includes(String(b)))d[c.at(-2)==='-'?'cut':'extra']+=Number(c.at(-1));
 return d
}
function bonusText(r){
 return r.bonus.map(t=>t.split(' ').map(c=>Array.from(c.slice(0,-2),v=>buildings[v]).join(' 또는 ')+(c.at(-2)==='-'?' 비용 −':' 영향력 +')+c.at(-1)).join(', ')).join(' / ')||'건설 보너스 없음'
}
function influenceDeck(){
 const deck=[];
 for(let i=1;i<=3;i++)for(let j=0;j<2;j++)for(const a of ['sow','up',1,2,3,4])deck.push({a,l:i,cost:i+2});
 for(const a of range(5))deck.push({a,l:4,cost:6});
 for(let j=0;j<2;j++)deck.push({a:'end',l:0,cost:7});
 return deck
}
const tileText=t=>t.a==='up'?'즉시 쐐기 향상':t.a==='sow'?'추가 분배':t.a==='end'?'종료 시 내 타일당 1점':actions[t.a]+' +1 '+(t.l===4?'영구':t.used?'사용 완료':'1회');
function map(s){
 const two=s.players.length===2,bag=shuffle(s,tiles.slice()),inf=shuffle(s,influenceDeck());
 const foes=shuffle(s,range(30).map(i=>({f:Math.floor(i/10),reward:i<20?-1:i%5})));
 const regions=cols.flatMap((ys,x)=>ys.map(y=>({x,y}))).slice(0,two?36:43);
 regions.forEach((r,id)=>{
  const enemy=two?id>=11&&id!==26:id===11||id===16||id>=17&&![29,32,37].includes(id);
  // 한글 규칙서 3쪽과 게임판의 동쪽 끝 열에는 위아래로 보너스 두 칸이 있다.
  const n=[0,2,3].includes(id)?1:two?([11,16,17,22,23,24,25].includes(id)?1:id===21||id>=27?2:0):id>=38?2:id>=21?1:0;
  const near=regions.flatMap(({x,y},j)=>Math.abs(r.x-x)<=1&&Math.abs(r.y-y)+Math.abs(r.x-x)===2?[j]:[]);
  Object.assign(r,{id,near,name:places[id],enemy:enemy?foes.pop():null,bonus:fixed[id]?[fixed[id]]:range(n).map(()=>bag.pop()),tile:s.exp?inf.pop():null,coat:-1,houses:[]});
 });
 if(bag.length)throw Error('건설 보너스 수량');
 return regions
}
function create({count=3,exp=false,seed=Date.now(),first=-1,mode='standard',difficulty='normal',noOrder=false}={}){
 if(![2,3,4].includes(count))throw Error('인원');
 const s={version:1,seed,rng:seed>>>0,exp,difficulty,mode,round:1,turn:1,track:[0,0],supply:20+60*count,extra:0,result:null,phase:'setup',log:[]};
 s.first=first>=0&&first<count?first:Math.floor(random(s)*count);s.current=0;
 const deck=shuffle(s,range(exp?14:10)),common=mode==='standard'?shuffle(s,range(6)):range(6);
 s.players=range(count).map(i=>({id:i,name:i?'컴퓨터 '+i:'나',isAI:i!==0,order:-1,offer:mode==='custom'?range(exp?14:10):deck.splice(0,2),wheel:mode==='random'?shuffle(s,range(6)):common.slice(),up:range(6).map(j=>mode==='learn'&&(j===0||j===3)),tokens:Array(6).fill(2),giant:-1,built:range(8).map(()=>[0,0,0,0]),troops:0,knights:[],enemies:[0,0,0],tiles:[],vp:0}));
 s.board=map(s);s.noOrder=noOrder&&!['standard','custom'].includes(mode);
 s.setup=s.noOrder?[]:['order'];if(s.noOrder)startPlacement(s);
 return s
}
function startPlacement(s){s.phase='setupPlace';s.current=(s.first+s.players.length-1)%s.players.length}
function setup(s,a){
 const p=cur(s),step=s.setup.shift(),i=a.i;
 if(step==='order'){
  p.order=i;p.offer=[];
  if(i===2)p.tokens.fill(1);
  if(i===3)p.wheel.forEach((w,k)=>{if(!pairs[w][0])p.tokens[k]++});
  s.setup=({0:['add','flip'],1:['add'],4:['remove'],6:['flip'],7:['remove','flip','flip','flip'],8:['remove','remove'],10:['giant']})[i]||[];
  if(s.mode==='custom'){p.wheel=[];s.setup.unshift(...Array(6).fill('wheel'))}
 }else if(step==='wheel'){p.wheel.push(i);if(p.order===3)p.tokens[p.wheel.length-1]=pairs[i][0]===0?3:2}
 else if(step==='flip')p.up[i]=true;
 else if(step==='giant'){p.giant=i;p.tokens[i]=1}
 else p.tokens[i]+=step==='add'?1:-1;
 if(!s.setup.length){if(++s.current===s.players.length)startPlacement(s);else s.setup=['order']}
}
function bonus(p,a){
 const [c,h,f,b]=p.built,yes=x=>Number(!!x);
 return [yes(c[1])+yes(h[2])+(p.order===5?1:p.order===3?-1:0),p.troops+yes(c[2]),h.slice(0,3).filter(Boolean).length+yes(f[2])+yes(b[2]),b.slice(0,3).filter(Boolean).length,f.slice(0,3).filter(Boolean).length][a]+yes(p.order===2)+p.tiles.filter(t=>t.l===4&&t.a===a).length
}
const boosts=(p,a)=>p.tiles.filter(t=>t.a===a&&t.l<4&&!t.used);
function buildInfo(s,p,r,b){
 const l=next(p,b);if(l<0||r.enemy||r.houses.length>1||!s.exp&&b>3)return null;
 let {cut,extra}=discounts(r,b);
 if(b<4){if(r.houses.length)return null}
 else if(r.houses[0]?.b===b-4)cut=2;
 else if(p.order===12)cut=1;
 else if(r.houses.length)return null;
 const base=cost(b,l);return {b,l,base,cut,need:Math.max(0,base-cut),gain:l+1+extra}
}
// Dijkstra uses the departure region. A coat can make a whole chain cost zero.
function routes(s,p,start,limit){
 const d=new Map([[start,0]]),q=[start];
 while(q.length){
  q.sort((a,b)=>d.get(b)-d.get(a));const id=q.pop(),r=s.board[id],v=d.get(id)+1+Number(!!r.enemy)-Number(r.coat===p.id);
  if(v<=limit)for(const n of r.near)if(!d.has(n)||v<d.get(n)){d.set(n,v);q.push(n)}
 }
 d.delete(start);return d
}
function targets(s,p,a,x){
 const value=x+bonus(p,a),extra=boosts(p,a).length,out=[];
 function add(t){const use=Math.max(0,t.need-value);if(use<=extra)out.push({...t,use})}
 if(a===0){if(value>=0&&p.knights.some(n=>routes(s,p,n,value).size))add({type:'travel',need:value,gain:0})}
 if(a===4&&p.troops<troopMax(s))add({type:'muster',need:p.troops+3,gain:p.troops+1});
 if(a===2&&!s.exp)add({type:'influence',need:value,gain:value});
 const here=new Set(p.knights);
 if(a===2&&p.order===11)for(const n of p.knights)for(const j of s.board[n].near)here.add(j);
 for(const id of here){
  const r=s.board[id];
  if(a===1&&r.enemy){
   const {f,reward}=r.enemy,need=strength(s,f);
   add({type:'battle',id,f,need,gain:f===2?3:need});
   if(f===2&&(reward===4?p.troops<troopMax(s):next(p,reward)>=0))add({type:'battle',id,f,need,reward,gain:reward===4?p.troops+1:next(p,reward)+1})
  }
  if(a===2&&s.exp&&r.tile&&p.tiles.length<16)add({type:'influence',id,need:r.tile.cost,gain:r.tile.l});
  if(a===3)for(const b of range(s.exp?8:4)){const info=buildInfo(s,p,r,b);if(info)add({type:'build',id,...info})}
 }
 return out
}
function plans(s,i){
 const p=cur(s),v=power(p,i),arr=available(p,i),out=[];
 for(const a of arr)for(let x=v;x>=(arr.length===1?v:1)&&x>0;x--){
  if(!targets(s,p,a,x).length)continue;
  const parts=[[a,x]];if(x<v)parts.push([arr.find(j=>j!==a),v-x]);
  out.push({type:'plan',i,parts})
 }
 return out
}
function distributions(p,i){
 const n=p.tokens[i];if(!n)return [];
 const out=[],o=p.order,seen=new Set();
 function add(label,start=1,dir=1,skip=-1,dbl=-1,g=0){
  const tokens=p.tokens.slice(),path=[];let k=i+start,giant=p.giant;
  tokens[i]=0;
  for(let j=0;j<n;j++){
   if(j===skip)k++;const pos=(k+60)%6;
   path.push(pos);tokens[pos]++;if(i===p.giant&&j===g)giant=pos;
   if(j!==dbl)k+=dir
  }
  const key=tokens.join()+':'+giant;
  if(!seen.has(key)){seen.add(key);out.push({type:'sow',i,tokens,giant,path,label})}
 }
 if(i===p.giant){for(let j=0;j<n;j++)add('거대 토큰을 '+(j+1)+'번째로',1,1,-1,-1,j)}
 else add('시계 방향');
 if([1,6].includes(o))add('원래 쐐기부터',0);
 if(o===9)add('반시계 방향',-1,-1);
 if(o===4)for(let j=0;j<n;j++)add(((i+j+1)%6+1)+'번 건너뛰기',1,1,j);
 if(o===8)for(let j=0;j<n-1;j++)add(((i+j+1)%6+1)+'번에 2개',1,1,-1,j);
 return out
}
function choices(s){
 if(s.result)return [];
 const p=cur(s),all=range(6),out=[],skip={type:'skip'},up=all.filter(i=>!p.up[i]).map(i=>({type:'up',i}));
 switch(s.phase){
 case 'setup':{
  const step=s.setup[0];
  return (step==='order'?p.offer:all.filter(i=>step==='wheel'?!p.wheel.includes(i):step==='flip'?!p.up[i]:step==='remove'?p.tokens[i]>1:true)).map(i=>({type:step,i}))
 }
 case 'setupPlace':return starts.filter(id=>!s.players.some(t=>t.knights.includes(id))).map(id=>({type:'place',id}));
 case 'main':
  for(const i of all)if(p.tokens[i]&&plans(s,i).length)out.push({type:'pick',i});
  if(s.mode!=='learn'&&up.length)out.push(...up);else out.push({type:'pass'});
  return out;
 case 'plan':return plans(s,s.chosen);
 case 'action':{
  const [a,x]=s.parts[0],opts=targets(s,p,a,x);
  return opts.length?opts:[skip]
 }
 case 'move':
  for(const from of new Set(p.knights))for(const [id,need] of routes(s,p,from,s.left))out.push({type:'move',from,id,need});
  if(s.moved||!out.length)out.push({type:'stop'});
  return out;
 case 'flip':return [...up,skip];
 case 'mill':
  for(const b of range(8))for(const l of range(s.mill+1))if(!p.built[b][l]&&!(l===3&&b===3))out.push({type:'removeHouse',b,l});
  return [...out,skip];
 case 'sow':return distributions(p,s.chosen);
 case 'optional':case 'extra':case 'pass':return [...all.flatMap(i=>distributions(p,i)),...s.phase==='pass'?[]:[skip]];
 default:throw Error('단계 오류 '+s.phase)
 }
}
function score(s){
 const majority=(i,v)=>{const a=v[i];if(!a)return 0;const higher=v.filter(t=>t>a).length,tie=v.filter(t=>t===a).length>1;
  return higher===0?tie?3:5:higher===1?tie?1:2:0};
 const rows=s.players.map((p,id)=>{
  const rewards=p.enemies.map((_,f)=>majority(id,s.players.map(q=>q.enemies[f])));
  const final=[4*Math.min(...p.enemies),6,p.troops+p.knights.length,4*p.built.filter(row=>row[3]===1).length,p.troops,2*p.tokens.filter(n=>n>=2).length,0,p.up.filter(Boolean).length];
  const breakdown={'모은 영향력':p.vp};
  rewards.forEach((v,i)=>breakdown[enemies[i]+' 퇴치']=v);
  for(const b of range(s.exp?8:4))if(p.built[b][3])breakdown[buildings[b]+' Ⅳ']=final[b];
  if(s.exp){
   breakdown['영향력 타일 순위']=majority(id,s.players.map(q=>q.tiles.length));
   breakdown['비용 7 타일']=p.tiles.filter(t=>t.a==='end').length*p.tiles.length;
   breakdown['금고 Ⅰ~Ⅲ']=sum(p.built[7].slice(0,3).map((v,i)=>v?(i===2?2:1):0))
  }
  return {id,breakdown,total:sum(Object.values(breakdown))}
 });
 const hi=Math.max(...rows.map(r=>r.total));
 const winners=range(rows.length).map(i=>(s.first+i)%rows.length).filter(i=>rows[i].total===hi);
 return {rows,winners:s.exp?winners.slice(0,1):winners}
}
function log(s,message){
 s.log.unshift({round:s.round,turn:s.turn,player:s.current,message});if(s.log.length>90)s.log.pop()
}
function endTurn(s){
 const p=cur(s);if(s.chapel){p.tokens[s.chosen]++;s.chapel=false;log(s,'예배당으로 사용한 쐐기에 토큰 1개 추가')}
 if(s.extra){s.extra--;s.phase='extra';return}
 s.current=(s.current+1)%s.players.length;
 delete s.chosen;delete s.parts;
 if(s.current===s.first){
  if(!s.supply){s.result=score(s);s.phase='end';return}
  s.round++
 }
 s.turn++;s.phase='main'
}
function finishPart(s){
 s.parts.shift();
 if(s.parts.length){s.phase='action';return}
 s.phase='sow'
}
function uncover(s,b,l,id){
 const p=cur(s);p.built[b][l]=id===undefined?2:1;
 if(id!==undefined)s.board[id].houses.push({b,l,player:p.id});
 if(b===0&&(l===0||l===2))p.knights.push(id??s.millAt);
 if(b===4&&l<3)p.troops=Math.min(troopMax(s),p.troops+1);
 if(b===5&&l<3)s.chapel=true;
 if(b===7&&l<3&&p.up.includes(false))s.phase='flip';
 if(b===6&&id!==undefined){s.mill=l;s.millAt=id;s.phase='mill'}
 if(b>=4&&id!==undefined&&p.order===13)s.extra++
}
function label(s,a){
 const p=cur(s),r=s.board[a.id],i=a.i;
 switch(a.type){
 case 'order':return orders[i][0]+' 기사단';
 case 'place':return r.name+' 출발';
 case 'wheel':return pairs[i].map(k=>actions[k]).join(' + ');
 case 'add':case 'remove':case 'giant':case 'flip':case 'up':case 'pick':return (i+1)+'번 '+title(p,i);
 case 'plan':return a.parts.map(([k,x])=>actions[k]+' '+x).join(' → ');
 case 'travel':return '여행 시작';
 case 'move':return s.board[a.from].name+' → '+r.name;
 case 'stop':return '여행 마치기';
 case 'muster':return '부대 '+levels[p.troops]+' 모집';
 case 'battle':return r.name+' '+enemies[a.f]+' 퇴치'+(a.reward===4?' 및 부대 모집':a.reward!=null?' 및 '+buildings[a.reward]+' 건설':'');
 case 'influence':return r?r.name+' · '+tileText(r.tile):'영향력 얻기';
 case 'build':return r.name+' '+buildings[a.b]+' '+levels[a.l]+' 건설';
 case 'removeHouse':return buildings[a.b]+' '+levels[a.l]+' 제거';
 case 'pass':return '행동 없이 분배';
 case 'sow':return (i+1)+'번 '+a.label;
 case 'skip':return s.phase==='action'?'실행할 수 없어 생략':'건너뛰기';
 }
}
function apply(s,a){
 const p=cur(s),r=s.board[a.id],i=a.i,phase=s.phase;
 if(phase==='setup')return setup(s,a);
 if(phase==='setupPlace'){
  p.knights.push(a.id);if(p.order===5)p.knights.push(a.id);
  if(s.current===s.first)s.phase='main';else s.current=(s.current-1+s.players.length)%s.players.length;
  return
 }
 if(a.type==='pick'){s.chosen=i;s.phase='plan';return}
 if(a.type==='plan'){s.parts=copy(a.parts);s.phase='action';return}
 if(a.type==='pass'){s.phase='pass';return}
 if(a.type==='skip'){
  if(['optional','extra'].includes(phase))return endTurn(s);
  return finishPart(s)
 }
 if(a.type==='up'){
  log(s,label(s,a)+' 향상');p.up[i]=true;
  if(phase==='main')s.phase='optional';else finishPart(s);
  return
 }
 if(a.type==='sow'){
  p.tokens=a.tokens.slice();p.giant=a.giant;
  log(s,label(s,a)+' 분배 → '+p.tokens.join(' '));return endTurn(s)
 }
 if(a.type==='move'){
  log(s,label(s,a)+' (이동값 '+a.need+' 사용)');p.knights[p.knights.indexOf(a.from)]=a.id;s.moved=true;s.left-=a.need;
  if(!s.left&&!p.knights.some(k=>s.board[k].coat===p.id&&!s.board[k].enemy))finishPart(s);
  return
 }
 if(a.type==='stop')return finishPart(s);
 if(a.type==='removeHouse'){
  log(s,'방앗간으로 '+label(s,a));s.phase='action';uncover(s,a.b,a.l);
  if(s.phase!=='flip')finishPart(s);return
 }
 const [action,x]=s.parts[0];
 boosts(p,action).slice(0,a.use).forEach(t=>t.used=true);
 if(a.type==='travel'){s.left=x+bonus(p,0);s.moved=false;s.phase='move';return}
 log(s,label(s,a)+' / 영향력 +'+a.gain+(a.use?' / 1회 타일 '+a.use+'장 사용':''));
 p.vp+=a.gain;s.supply=Math.max(0,s.supply-a.gain);
 if(a.type==='build')uncover(s,a.b,a.l,a.id);
 if(a.type==='muster')p.troops++;
 if(a.type==='battle'){
  p.enemies[a.f]++;r.enemy=null;
  if(a.f!==2)s.track[a.f]++;
  if(a.reward===4)p.troops++;else if(a.reward!=null)uncover(s,a.reward,next(p,a.reward),r.id)
 }
 if(a.type==='influence'&&s.exp){
  const t=r.tile;r.tile=null;r.coat=p.id;p.tiles.push(t);
  if(t.a==='up'&&p.up.includes(false))s.phase='flip';
  if(t.a==='sow')s.extra++
 }
 if(s.phase==='action')finishPart(s)
}
function act(state,option){
 const list=choices(state),a=typeof option==='number'?list[option]:list.find(t=>JSON.stringify(t)===JSON.stringify(option));
 if(!a)throw Error('선택할 수 없는 행동입니다.');
 const s=copy(state);apply(s,a);return s
}
function validate(s){
 return !!(s&&s.version===1&&[2,3,4].includes(s.players?.length)&&s.players.every(p=>p.tokens?.length===6&&p.tokens.every(n=>Number.isInteger(n)&&n>=0)&&p.knights.every(id=>s.board[id]))&&s.board?.length===(s.players.length===2?36:43)&&cur(s)&&(s.result||choices(s).length))
}
const api={create,choices,act,validate,cur,score,label,plans,targets,bonus,boosts,available,cost,next,orderName,distributions,power,strength,bonusText,discounts,buildInfo,routes,tileText,influenceDeck,buildings,levels,orders,actions,enemies,effects,starts,range,title,pairs,wedge,troopMax};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Crusaders=api
})(globalThis);
