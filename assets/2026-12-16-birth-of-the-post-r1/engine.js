(function(root){
'use strict';
const node=typeof module==='object' && module.exports;
const D=node?require('./data.js'):root.PostData;
const names=D.cities.map(c=>c.name), region=id=>D.cities[id].region;
const edges=D.edges.map(pair=>pair.map(n=>names.indexOf(n)));
const roads=names.map(()=>[]);
for(const [u,v] of edges){roads[u].push(v);roads[v].push(u)}
const groups=Object.fromEntries(Object.keys(D.bonus).filter(k=>k.split('/').every(r=>D.regions[r]))
  .map(k=>[k,k.split('/').flatMap(r=>D.regions[r].map(n=>names.indexOf(n)))]));
// Keep original city IDs, province keys and player names for saved games and scoring.
const placeNames={
  Innsbruck:'인스브루크',Zürich:'취리히',Basel:'바젤',Freiburg:'프라이부르크',
  Sigmaringen:'지크마링겐',Carlsruhe:'카를스루에',Mannheim:'만하임',Würzburg:'뷔르츠부르크',
  Stuttgart:'슈투트가르트',Ulm:'울름',Augsburg:'아우크스부르크',Kempten:'켐프텐',
  München:'뮌헨',Salzburg:'잘츠부르크',Linz:'린츠',Budweis:'부트바이스',
  Pilsen:'플젠',Lodz:'우치',Regensburg:'레겐스부르크',Nürnberg:'뉘른베르크',
  Ingolstadt:'잉골슈타트',Passau:'파사우',
  Baden:'바덴',Württemberg:'뷔르템베르크',Hohenzollern:'호엔촐레른',Baiern:'바이에른',
  Böhmen:'보헤미아',Polen:'폴란드',Tyrol:'티롤',Schweiz:'스위스'
};
const cityNames=names.map(n=>placeNames[n]),regionName=id=>placeNames[region(id)];
const playerName=p=>p.isAI?'컴퓨터 '+p.id:'나';
const legacyPlaces=new RegExp([...Object.keys(groups),...Object.keys(placeNames)].join('|'),'g');
// Older saves contain already-formatted log entries and end-of-game messages.
function localizeRecord(line){
  return String(line).replace(legacyPlaces,k=>bonusNames[k]||placeNames[k]).replace(/^(\d+)R\b/,'$1라운드').replace(/\bAI (\d+)\b/g,'컴퓨터 $1')
}
const bonusNames={...Object.fromEntries(Object.keys(groups).map(k=>[k,k.split('/').map(r=>placeNames[r]).join(' · ')])),
  route5:'긴 경로 5',route6:'긴 경로 6',route7:'긴 경로 7+',allProvinces:'모든 지역',gameEnd:'게임 종료'};
const helpers={master:'우편국장',admin:'행정관',carrier:'우편 배달부',maker:'마차 제작자'};
const who=s=>s.players[s.current],left=p=>D.housesPerPlayer-p.offices.length;
const next=p=>p.carriage?p.carriage+1:3;
const tileScore=tiles=>tiles.reduce((a,t)=>a+t.value,0);
const unique=arr=>[...new Set(arr)];
function shuffle(s,arr){
  for(let i=arr.length-1;i>0;i--){
    s.rng=(Math.imul(1664525,s.rng)+1013904223)>>>0;
    const j=Math.floor((i+1)*s.rng/4294967296);
    [arr[i],arr[j]]=[arr[j],arr[i]]
  }
  return arr
}
function draw(s){
  if(!s.deck.length){s.deck=shuffle(s,s.discard);s.discard=[]}
  return s.deck.pop()??null
}
function refill(s){
  for(let i=0;i<6;i++)if(s.market[i]==null)s.market[i]=draw(s)
}
function log(s,text){
  s.log.unshift(s.round+'라운드 · '+playerName(who(s))+' · '+text);
  if(s.log.length>120)s.log.length=120
}
function begin(s){
  refill(s);
  s.drawn=0;s.helper=who(s).hand.length?null:'master';s.phase='draw';
  // A prolonged stock lock can only happen when all 66 cards are in use.
  if(!s.market.some(id=>id!==null)&&!who(s).hand.length){
    s.discard.push(...who(s).route.splice(0));refill(s)
  }
  if(!s.market.some(id=>id!==null))s.phase='play'
}
function newGame({count=3,seed=Date.now()>>>0,first=0,difficulty='normal'}={}){
  if(![2,3,4].includes(count)||!Number.isInteger(first)||first<0||first>=count||!['normal','hard','easy'].includes(difficulty))throw Error('게임 설정 오류');
  const players=Array.from({length:count},(_,id)=>({id,name:id?'AI '+id:'나',isAI:id>0,hand:[],route:[],offices:[],tiles:[],carriage:0,turns:0}));
  const s={version:1,players,seed:seed>>>0,rng:seed>>>0,difficulty,first,current:first,round:1,turn:1,
    market:[],deck:[],discard:[],stacks:JSON.parse(JSON.stringify(D.bonus)),log:[],trigger:null,result:null};
  s.deck=shuffle(s,names.flatMap((_,i)=>Array(D.cityCardCopies).fill(i)));
  begin(s);return s
}
function sides(route,id){
  if(route.includes(id))return [];
  if(!route.length)return ['start'];
  const result=[];
  if(route.length>1&&roads[route[0]].includes(id))result.push('left');
  if(roads[route[route.length-1]].includes(id))result.push('right');
  return result
}
function plays(p){
  return unique(p.hand).flatMap(id=>sides(p.route,id).map(side=>({type:'play',id,side})))
}
function progress(offices,key){
  return key==='allProvinces'?[unique(offices.map(region)).length,Object.keys(D.regions).length]:
    [groups[key].filter(id=>offices.includes(id)).length,groups[key].length]
}
// Enumerate distinct deliveries, including the choice of cities when the supply runs out.
function plans(p){
  const byRegion=new Map(),limit=left(p),out=new Map();
  if(limit<0)throw Error("우체국 수 초과");
  for(const id of p.route)if(!p.offices.includes(id)){
    const r=region(id);if(!byRegion.has(r))byRegion.set(r,[]);
    byRegion.get(r).push(id)
  }
  function add(ids,mode){
    if(ids.length>limit){
      subset(ids,0,limit,[],mode);
      return
    }
    const key=ids.slice().sort((a,b)=>a-b).join(',');
    if(!out.has(key))out.set(key,{type:'place',ids,mode})
  }
  function subset(ids,i,n,chosen,mode){
    if(!n){add(chosen,mode);return}
    if(ids.length-i<n)return;
    for(let j=i;j<ids.length-n+1;j++)subset(ids,j+1,n-1,[...chosen,ids[j]],mode)
  }
  let cross=[[]];
  for(const cities of byRegion.values())cross=cross.flatMap(a=>cities.map(id=>[...a,id]));
  for(const ids of cross)add(ids,'each');
  for(const [r,ids] of byRegion)add(ids,r);
  return [...out.values()]
}
function preview(s,p,ids,maker=s.helper==='maker'){
  const offices=p.offices.concat(ids),tiles=[],len=p.route.length;
  const earn=key=>{const value=s.stacks[key][0];if(value)tiles.push({key,value})};
  for(let i=Math.min(len,7);i>=5;i--)if(s.stacks['route'+i].length){earn('route'+i);break}
  for(const key of [...Object.keys(groups),'allProvinces']){
    const [a,b]=progress(offices,key);
    if(a===b&&!p.tiles.some(t=>t.key===key))earn(key)
  }
  const carriage=len+(maker?2:0)>=next(p)?next(p):p.carriage;
  const trigger=s.trigger===null&&(carriage===7||offices.length===D.housesPerPlayer);
  if(trigger)earn('gameEnd');
  const gain=ids.length+tileScore(tiles)+(D.carriages[carriage]||0)-(D.carriages[p.carriage]||0);
  return {tiles,carriage,trigger,gain}
}
function score(p){
  const carriage=D.carriages[p.carriage]||0,bonus=tileScore(p.tiles),unplaced=left(p);
  return {id:p.id,carriage,bonus,unplaced,total:carriage+bonus-unplaced}
}
function results(s){
  const rows=s.players.map(score),n=rows.length,order=id=>(id-s.trigger+n)%n;
  rows.sort((a,b)=>b.total-a.total||order(a.id)-order(b.id));
  const t=s.players[s.trigger];
  return {rows,winners:[rows[0].id],reason:t.name+' · '+(t.carriage===7?'7번 마차 획득':'마지막 우체국 배치')}
}
function end(s){
  const p=who(s);p.turns++;
  const id=(s.current+1)%s.players.length;
  if(id===s.first&&s.trigger!==null){
    s.phase='finished';s.result=results(s);return
  }
  s.current=id;s.turn++;if(id===s.first)s.round++;
  begin(s)
}
function legal(s){
  if(s.result)return [];
  const p=who(s),a=[];
  switch(s.phase){
    case 'draw':
      s.market.forEach((id,slot)=>{if(id!==null)a.push({type:'draw',slot,id})});
      if(s.deck.length+s.discard.length)a.push({type:'blind'});
      if(!s.helper&&!s.drawn)a.push({type:'admin'});
      break;
    case 'play':
      a.push(...plays(p));
      if(!s.helper&&s.drawn&&s.market.some(id=>id!==null))a.push({type:'master'});
      if(p.route.length)for(const id of unique(p.hand))a.push({type:'restart',id});
      break;
    case 'close':
      if(!s.helper)for(const m of plays(p))a.push({...m,type:'carrier'});
      if(p.route.length>=3){
        a.push({type:'close'});
        const diff=next(p)-p.route.length;
        if(!s.helper&&diff>0&&diff<=2)a.push({type:'maker'})
      }
      a.push({type:'end'});break;
    case 'place':return plans(p);
    case 'trim':return unique(p.hand).map(id=>({type:'discard',id}))
  }
  return a
}
function act(before,choice){
  const actions=legal(before);
  const a=Number.isInteger(choice)?actions[choice]:actions.find(x=>JSON.stringify(x)===JSON.stringify(choice));
  if(!a)throw Error('지금 할 수 없는 행동입니다.');
  const s=JSON.parse(JSON.stringify(before)),p=who(s);
  switch(a.type){
    case 'admin':
      s.helper='admin';s.discard.push(...s.market.filter(id=>id!==null));s.market=[];refill(s);
      log(s,'행정관 · 공개 카드 교체');break;
    case 'master':
      s.helper='master';s.phase='draw';break;
    case 'draw':case 'blind':{
      const id=a.type==='blind'?draw(s):a.id;
      if(a.type==='draw')s.market[a.slot]=draw(s);
      p.hand.push(id);s.drawn++;
      log(s,(s.helper==='master'?'우편국장 · ':'')+(a.type==='blind'?'더미에서 1장':cityNames[id]+' 가져오기'));
      if(s.helper!=='master'||s.drawn===2||!s.market.some(i=>i!==null))s.phase='play';
      break
    }
    case 'restart':case 'play':case 'carrier':
      if(a.type==='restart')s.discard.push(...p.route.splice(0));
      if(a.type==='carrier')s.helper='carrier';
      p.hand.splice(p.hand.indexOf(a.id),1);
      if(a.side==='left')p.route.unshift(a.id);else p.route.push(a.id);
      log(s,(a.type==='restart'?'기존 경로 폐기 · ':a.type==='carrier'?'우편 배달부 · ':'')+cityNames[a.id]+(p.route.length===1?' 시작':a.side==='left'?' 왼쪽 연결':' 오른쪽 연결'));
      s.phase='close';
      if(p.route.length<3&&(s.helper||!plays(p).length))end(s);
      break;
    case 'maker':case 'close':
      if(a.type==='maker')s.helper='maker';
      s.phase='place';break;
    case 'place':{
      const v=preview(s,p,a.ids);
      if(v.trigger)s.trigger=p.id;
      p.offices.push(...a.ids);p.tiles.push(...v.tiles);
      const message=['경로 '+p.route.length+'장 마감',a.ids.length?'우체국 '+a.ids.map(i=>cityNames[i]).join(' · '):'추가 우체국 없음'];
      if(v.carriage!==p.carriage)message.push((s.helper==='maker'?'마차 제작자 · ':'')+v.carriage+'번 마차');
      for(const t of v.tiles){s.stacks[t.key].shift();message.push(bonusNames[t.key]+' +'+t.value)}
      log(s,message.join(' / '));p.carriage=v.carriage;
      s.discard.push(...p.route.splice(0));
      if(p.hand.length>3)s.phase='trim';else end(s);
      break
    }
    case 'discard':
      s.discard.push(...p.hand.splice(p.hand.indexOf(a.id),1));if(p.hand.length<=3)end(s);
      break;
    case 'end':log(s,'경로 '+p.route.length+'장 유지');end(s);break
  }
  return s
}
function validate(s){
  const fail=error=>({ok:false,error});
  try{
    if(s.version!==1||![2,3,4].includes(s.players.length)||!who(s)||!s.players[s.first]||s.market.length!==6)return fail('게임 구성');
    const cards=[...s.market.filter(i=>i!==null),...s.deck,...s.discard];
    for(const [i,p] of s.players.entries()){
      if(p.id!==i||p.isAI!==(i!==0)||p.name!==(i?'AI '+i:'나')||!(p.carriage===0||D.carriages[p.carriage]))return fail('플레이어');
      if(left(p)<0||unique(p.offices).length!==p.offices.length||p.offices.some(id=>!D.cities[id]))return fail('우체국');
      if(unique(p.route).length!==p.route.length||p.route.some((v,j)=>j&&!roads[p.route[j-1]].includes(v)))return fail('경로');
      cards.push(...p.hand,...p.route);
      const once=p.tiles.filter(t=>!t.key.startsWith('route')).map(t=>t.key);
      if(once.length!==unique(once).length||p.tiles.some(t=>!D.bonus[t.key]))return fail('보너스 중복')
    }
    const counts=Array(names.length).fill(0);
    for(const id of cards){if(!Number.isInteger(id)||!names[id])return fail('도시');counts[id]++}
    if(counts.some(n=>n!==D.cityCardCopies))return fail('도시 카드 수');
    for(const [key,stack] of Object.entries(D.bonus)){
      const taken=s.players.flatMap(p=>p.tiles.filter(t=>t.key===key).map(t=>t.value)).sort((a,b)=>b-a);
      if(JSON.stringify([...taken,...s.stacks[key]])!==JSON.stringify(stack))return fail('보너스 수량')
    }
    if(s.trigger!==null&&!s.players[s.trigger].tiles.some(t=>t.key==='gameEnd'))return fail('게임 종료 타일');
    if(s.result){
      if(s.phase!=='finished'||s.players.some(p=>p.turns!==s.round)||JSON.stringify(results(s))!==JSON.stringify(s.result))return fail('최종 점수')
    }else if(!legal(s).length)return fail('선택지');
    return {ok:true}
  }catch{return fail('저장 형식')}
}
const api={D,names,region,cityNames,regionName,placeNames,playerName,localizeRecord,edges,roads,groups,bonusNames,helpers,who,left,next,progress,plans,preview,sides,score,results,legal,act,newGame,validate};
if(node)module.exports=api;else root.BirthOfThePost=api
})(globalThis);
