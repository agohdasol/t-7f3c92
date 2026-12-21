(function(root){'use strict';
const META='solo-progress-cloud-v1',BACKUP='solo-progress-backup-v1',RECOVERY='solo-progress-backup-recovery-v1',MAX=2000000,copy=x=>JSON.parse(JSON.stringify(x));
const storageError=e=>/quota|exceeded|storage.*full/i.test(e?.name+' '+e?.message)?Error('기기의 저장 공간이 부족해 요청을 완료하지 못했습니다. 기존 기기 저장과 구글 저장은 보존했습니다. 이 기기 파일을 보관한 뒤 다시 시도해 주세요.'):e;
function create({storage=root.localStorage,cloud=root.CompletedHistoryCloud,catalog=root.SoloShelf?.catalog||{},stop=()=>root.SoloShelf?.home(),resume=g=>root.SoloShelf?.open(g),uuid=()=>root.crypto.randomUUID(),now=()=>new Date().toISOString(),notify=()=>root.dispatchEvent?.(new root.CustomEvent('progress-cloud-changed'))}={}){
 storage=root.HistoryStore?.get(storage)||storage;
 let meta={version:1,games:{}},items=[],busy=false,error='',loaded=false,itemsEndpoint='';
 let initialized=!storage.ready,initializing=null;const earlyChanges=new Map();
 function restoreMeta(){try{const saved=JSON.parse(storage.getItem(META));if(saved?.version===1&&saved.games&&typeof saved.games==='object'&&!Array.isArray(saved.games))meta=saved;}catch{}}
 const persist=()=>storage.setItem(META,JSON.stringify(meta)),config=()=>cloud.getConnection()?.endpoint||'',entry=g=>meta.games[g]||(meta.games[g]={}),validGame=g=>Object.hasOwn(catalog,g);
 if(storage.ready){initializing=storage.ready.then(()=>{restoreMeta();initialized=true;if(earlyChanges.size){for(const [game,at]of earlyChanges)Object.assign(entry(game),{localAt:at,dirty:true});persist();earlyChanges.clear();}notify();}).catch(e=>{error=storageError(e).message;notify();throw e;});initializing.catch(()=>{});}else restoreMeta();
 function payload(g,value=storage.getItem(catalog[g]?.key)){if(!validGame(g)||typeof value!=='string'||!value.length||value.length>MAX)throw Error('이 게임의 진행 저장 파일을 읽을 수 없거나 크기가 너무 큽니다.');const s=JSON.parse(value),c=catalog[g];if(g==='marvelchampions'){if(!s||!s.cards||!(Array.isArray(s.ps)||s.p))throw Error('마블 챔피언스 저장 형식이 올바르지 않습니다.');}else if(!s||s.format!==c.format||s.state?.version!==1||typeof s.state!=='object'||Array.isArray(s.state))throw Error('이 게임과 맞는 진행 저장 파일이 아닙니다.');return s;}
 function summary(g,value){const data=payload(g,value),s=data.state||data,round=s.round,turn=s.turn??s.turnNumber,phase=s.phase,detail=[Number.isInteger(round)?round+'라운드':null,Number.isInteger(turn)?turn+'턴':null,Number.isInteger(s.current)&&s.players?.[s.current]?.name?s.players[s.current].name:null].filter(Boolean).join(' · ');return {name:catalog[g].name,detail:detail||'진행 상태 보관',finished:!!(s.result||s.over||s.finished||phase==='finished')};}
 function changed(key){const g=Object.keys(catalog).find(g=>catalog[g].key===key);if(!g)return;if(!initialized){earlyChanges.set(g,now());return;}const m=entry(g);m.localAt=now();m.dirty=true;try{persist();error='';}catch{error='기기의 저장 시각을 기록하지 못했습니다. 게임 파일은 기기에 남아 있습니다.';}notify();}
 root.addEventListener?.('game-save-store-changed',e=>{if(e.detail?.type==='expired'){restoreMeta();notify();}});
 async function restored(key){await initializing;const game=Object.keys(catalog).find(g=>catalog[g].key===key);if(!game)return;Object.assign(entry(game),{endpoint:config(),revision:0,localAt:now(),dirty:true});delete entry(game).pending;persist();await storage.flush?.();notify();}
 function list(){return Object.keys(catalog).flatMap(game=>{const remote=itemsEndpoint===config()?items.find(x=>x.game===game):null;let local=null;try{const value=storage.getItem(catalog[game].key);if(value)local={...summary(game,value),savedAt:entry(game).localAt||null};}catch{}if(!remote&&!local)return [];return [{game,name:catalog[game].name,local,remote:remote?copy(remote):null,baseVersion:entry(game).endpoint===config()?entry(game).revision||0:0,dirty:!!entry(game).dirty}];});}
 function validateResponse(r){if(r?.kind!=='progress'||r.version!==1)throw Error('기록장 연결 코드를 최신 버전으로 업데이트해야 진행 게임을 옮길 수 있습니다. 완료한 기록은 그대로 유지됩니다.');return r;}
 function validItem(x,withPayload=false){return x&&validGame(x.game)&&Number.isInteger(x.revision)&&x.revision>0&&typeof x.savedAt==='string'&&Number.isFinite(Date.parse(x.savedAt))&&typeof x.device==='string'&&x.summary&&typeof x.summary.name==='string'&&typeof x.summary.detail==='string'&&typeof x.summary.finished==='boolean'&&(!withPayload||typeof x.payload==='string');}
 async function run(fn){if(busy)throw Error('저장 확인 중입니다. 잠시 후 다시 눌러 주세요.');busy=true;error='';notify();try{await initializing;await storage.flush?.();return await fn();}catch(e){const failure=storageError(e);error=failure.message;throw failure;}finally{busy=false;notify();}}
 async function refresh(){return run(async()=>{const r=validateResponse(await cloud.requestProgress({action:'list'}));const current=Array.isArray(r.items)?r.items.filter(x=>x?.game!=='arkham'):null;if(!current||!current.every(x=>validItem(x))||new Set(current.map(x=>x.game)).size!==current.length)throw Error('구글 진행 게임 목록을 확인할 수 없습니다.');items=copy(current);itemsEndpoint=config();loaded=true;return list();});}
 async function save(game,device='이 기기'){
  return run(async()=>{if(!validGame(game))throw Error('지원하지 않는 게임입니다.');await stop();await storage.flush?.();const value=storage.getItem(catalog[game].key),info=summary(game,value),m=entry(game),endpoint=config();if(!endpoint)throw Error('먼저 기존 구글 기록장을 연결해 주세요.');const baseVersion=m.endpoint===endpoint?m.revision||0:0;
   // Keep the same operation ID on retries when the exact save has not changed.
   const hash=await digest(value),pending=m.pending?.hash===hash&&m.pending.endpoint===endpoint?m.pending:{hash,endpoint,operationId:uuid(),baseVersion};m.pending=pending;persist();await storage.flush?.();
   const r=validateResponse(await cloud.requestProgress({action:'save',game,device:String(device).slice(0,80),baseVersion:pending.baseVersion,operationId:pending.operationId,payload:value,summary:info}));
   if(r.status==='conflict'){if(r.item&&validItem(r.item))items=items.filter(x=>x.game!==game).concat([r.item]);throw Error('다른 기기에 더 새로운 진행이 있습니다. 오래된 저장의 덮어쓰기를 차단했습니다. 구글 저장을 불러오거나 이 기기 파일을 따로 보관해 주세요.');}
   if(r.status!=='saved'||r.acceptedOperation!==pending.operationId||!validItem(r.item)||r.item.game!==game)throw Error('구글 저장 완료를 확인할 수 없습니다. 이 기기 저장은 보존했습니다.');
   m.endpoint=endpoint;m.revision=r.item.revision;m.cloudAt=r.item.savedAt;delete m.pending;m.dirty=storage.getItem(catalog[game].key)!==value;persist();await storage.flush?.();items=items.filter(x=>x.game!==game).concat([r.item]);itemsEndpoint=endpoint;loaded=true;return copy(r.item);
  });
 }
 async function load(game){return run(async()=>{if(!validGame(game))throw Error('지원하지 않는 게임입니다.');await stop();await storage.flush?.();const endpoint=config(),r=validateResponse(await cloud.requestProgress({action:'get',game}));if(!validItem(r.item,true)||r.item.game!==game)throw Error('구글에 이 게임의 진행 저장이 없습니다.');payload(game,r.item.payload);if(config()!==endpoint)throw Error('기록장 연결이 바뀌었습니다. 다시 확인해 주세요.');
  const previous=storage.getItem(catalog[game].key);if(previous!==null&&previous!==r.item.payload){const oldMeta=copy(entry(game));storage.setItem(BACKUP,JSON.stringify({version:1,game,payload:previous,meta:oldMeta,backedUpAt:now()}));await storage.flush?.();}
  // Persist the old baseline first: a crash can cause a safe conflict, never a stale overwrite.
  const m=entry(game);m.endpoint=endpoint;m.revision=0;m.dirty=true;delete m.pending;persist();await storage.flush?.();storage.setItem(catalog[game].key,r.item.payload);m.revision=r.item.revision;m.cloudAt=r.item.savedAt;m.localAt=r.item.savedAt;m.dirty=false;persist();await storage.flush?.();const {payload:value,...remote}=r.item;items=items.filter(x=>x.game!==game).concat([remote]);itemsEndpoint=endpoint;loaded=true;resume(game);return copy(remote);
 });}
 function readBackup(key){try{const b=JSON.parse(storage.getItem(key));return b?.version===1&&validGame(b.game)&&typeof b.payload==='string'?b:null;}catch{return null;}}
 function backup(){const b=readBackup(BACKUP),recovery=readBackup(RECOVERY);return b&&recovery&&b.game===recovery.game&&storage.getItem(catalog[b.game].key)===b.payload?recovery:b;}
 async function restoreBackup(){return run(async()=>{
  const b=backup();if(!b)throw Error('불러오기 전 백업이 없습니다.');payload(b.game,b.payload);await stop();await storage.flush?.();const key=catalog[b.game].key,previous=storage.getItem(key),old=copy(entry(b.game)),replacement={version:1,game:b.game,payload:previous,meta:old,backedUpAt:now()};
  // Preserve both sides of the restore until the new game and its baseline are durable.
  if(previous!==null){storage.setItem(RECOVERY,JSON.stringify(replacement));await storage.flush?.();}
  meta.games[b.game]={endpoint:config(),revision:0,dirty:true};persist();await storage.flush?.();storage.setItem(key,b.payload);meta.games[b.game]={...(b.meta||{}),dirty:true};persist();await storage.flush?.();
  if(previous===null)storage.removeItem(BACKUP);else storage.setItem(BACKUP,JSON.stringify(replacement));storage.removeItem(RECOVERY);await storage.flush?.();resume(b.game);
 });}
 return {ready:initializing||Promise.resolve(),changed,restored,list,refresh,save,load,backup,restoreBackup,exportGame:g=>({name:catalog[g].name,payload:storage.getItem(catalog[g].key)}),status:()=>({busy,error,loaded,connected:cloud.getStatus().connected}),summary};
}
async function digest(s){const bytes=await root.crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('');}
root.ProgressCloud={create,digest};if(typeof module==='object'&&module.exports)module.exports=root.ProgressCloud;
})(typeof window==='undefined'?globalThis:window);
