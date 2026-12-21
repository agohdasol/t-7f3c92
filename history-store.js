(function(root){'use strict';
const KEYS=['solo-completed-games-v1','solo-history-cloud-journal-v1','solo-history-cloud-connection-v1','solo-progress-cloud-v1','solo-progress-backup-v1','solo-progress-backup-recovery-v1'];
const RETENTION_MS=5*24*60*60*1000,LEASE_MS=3*60*1000;
// The removed title shared both an archive and a sync journal with the
// remaining games. Strip only its entries, without generating cloud deletes.
const obsoleteKeys=new Set(['arkham-save-v1','arkham-decks-v1','arkham-setup-v2','arkham-ai-delay']);
const retired=record=>record?.game==='arkham';
function cleanShared(key,raw){
 if(typeof raw!=='string'||!raw.includes('arkham'))return raw;
 let value;
 try{value=JSON.parse(raw);}catch{return raw;}
 if(key===KEYS[4]||key===KEYS[5])return retired(value)?null:raw;
 if(key===KEYS[0]&&value?.format===key&&Array.isArray(value.records)){
  if(!value.records.some(retired))return raw;
  value.records=value.records.filter(r=>!retired(r));
 }else if(key===KEYS[3]&&value?.games?.arkham!==undefined){
  delete value.games.arkham;
 }else if(key===KEYS[1]&&value?.version===1){
  const ids=new Set();
  for(const [id,snapshot] of Object.entries(value.observed||{})){
   try{if(retired(JSON.parse(snapshot)))ids.add(id);}catch{}
  }
  for(const field of ['pending','conflicts']){
   for(const [id,item] of Object.entries(value[field]||{}))if(retired(item?.record))ids.add(id);
  }
  if(!ids.size)return raw;
  for(const id of ids)for(const field of ['observed','pending','conflicts','versions'])delete value[field]?.[id];
 }else return raw;
 return JSON.stringify(value);
}
function cleanLocal(storage){
 for(const k of obsoleteKeys)if(storage.getItem(k)!==null)storage.removeItem(k);
 for(const k of KEYS){
  const old=storage.getItem(k),next=cleanShared(k,old);
  if(next===old)continue;
  if(next===null)storage.removeItem(k);else storage.setItem(k,next);
 }
}
function storageError(e){return /quota|exceeded|storage.*full/i.test(e?.name+' '+e?.message)?Error('기기의 저장 공간이 가득 차 저장을 마치지 못했습니다. 기존 저장은 보존했습니다. 저장 관리에서 현재 진행을 파일로 보관해 주세요.'):e;}
function create({storage,indexedDB=root.indexedDB,notify=()=>{},database='board-table-history-v1',keys=[],expiringKeys=keys,gameIds={},now=()=>Date.now()}={}){
 cleanLocal(storage);
 const games=new Set(keys),managed=new Set([...KEYS,...keys]),cache=new Map([...managed].map(k=>[k,storage.getItem(k)])),initial=new Map(cache),dirty=new Map(),versions=new Map(),recoveries=new Map();
 const expiring=new Set(expiringKeys.filter(k=>games.has(k))),activities=new Map(),activityKey=k=>'save-activity:'+k;
 const client=String(Date.now())+'-'+Math.random().toString(36).slice(2),metaKey=k=>'save-meta:'+k,receiptKey=k=>'save-legacy:'+k,recoveryKey=k=>'save-recovery:'+k;
 let db=null,lastError=null,chain=Promise.resolve(),loaded=false,active=null,closed=false,lastSavedAt=null;
 const special=k=>managed.has(k),emit=(type,error,detail={})=>notify({type,error,pending:dirty.size,lastSavedAt,...detail}),protectedBackup=k=>['legacy-window','concurrent-tab'].includes(recoveries.get(k)?.reason);
 const stamp=()=>new Date(now()).toISOString(),liveLeases=a=>Object.fromEntries(Object.entries(a?.leases||{}).filter(([,until])=>until>now()));
 function updateActivity(s,k,played,leased,updated){const r=s.get(activityKey(k));r.onsuccess=()=>{const a=r.result||{},leases=liveLeases(a);if(leased)leases[client]=now()+LEASE_MS;else delete leases[client];const next={lastPlayedAt:Math.max(Number(a.lastPlayedAt)||0,played?now():0)||now(),leases};s.put(next,activityKey(k));updated.set(k,next);};}
 function open(){return new Promise((resolve,reject)=>{const r=indexedDB.open(database,1);r.onupgradeneeded=()=>r.result.createObjectStore('records');r.onsuccess=()=>{const value=r.result;value.onversionchange=()=>{closed=true;value.close();lastError=Error('저장소가 다른 창에서 갱신되었습니다. 현재 진행을 파일로 보관한 뒤 새로고침해 주세요.');emit('error',lastError);};resolve(value);};r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('다른 게임 창이 저장소를 사용 중입니다. 해당 창을 닫고 다시 시도해 주세요.'));});}
 function transaction(mode){try{return db.transaction('records',mode,mode==='readwrite'?{durability:'strict'}:undefined);}catch{return db.transaction('records',mode);}}
 // Clean older recovery copies as well as the active record before caching.
 function cleanDatabase(){return new Promise((resolve,reject)=>{
  const tx=transaction('readwrite'),records=tx.objectStore('records'),keys=records.getAllKeys();
  keys.onsuccess=()=>{
   for(const id of keys.result){
    if(typeof id!=='string')continue;
    const key=id.slice(id.lastIndexOf(':')+1);
    if(obsoleteKeys.has(key)&&(id===key||/^(?:save-(?:meta|activity|legacy|recovery)|legacy):/.test(id))){
     records.delete(id);
    }else if(KEYS.includes(key)&&(id===key||id.startsWith('legacy:'))){
     const r=records.get(id);
     r.onsuccess=()=>{
      const value=cleanShared(key,r.result);
      if(value===r.result)return;
      if(value===null)records.delete(id);else records.put(value,id);
     };
    }
   }
  };
  tx.oncomplete=resolve;tx.onabort=tx.onerror=()=>reject(tx.error);
 });}
 function readAll(){return new Promise((resolve,reject)=>{const tx=transaction('readonly'),s=tx.objectStore('records'),values=new Map();for(const k of managed)for(const id of [k,...(games.has(k)?[metaKey(k),receiptKey(k),recoveryKey(k)]:[]),...(expiring.has(k)?[activityKey(k)]:[])]){const r=s.get(id);r.onsuccess=()=>values.set(id,r.result??null);}tx.oncomplete=()=>resolve(values);tx.onabort=tx.onerror=()=>reject(tx.error||Error('저장된 게임을 읽을 수 없습니다. 기존 저장은 보존했습니다.'));});}
 function cleanup(k,value){try{if(value!==null&&storage.getItem(k)===value)storage.removeItem(k);}catch{}}
 function commit(){if(!db||!dirty.size)return Promise.resolve();if(closed)return Promise.reject(lastError);const values=new Map(dirty),committed=new Map(),newRecoveries=new Map(),newActivities=new Map();return new Promise((resolve,reject)=>{
  const tx=transaction('readwrite'),s=tx.objectStore('records');let conflict=null;
  for(const [k,item]of values){if(!games.has(k)){if(item.value===null)s.delete(k);else s.put(item.value,k);committed.set(k,{revision:0});continue;}
   const get=s.get(metaKey(k));get.onsuccess=()=>{const meta=get.result||{revision:0},old=s.get(k);old.onsuccess=()=>{
    const current=old.result??null,revision=meta.revision||0;
    if(revision!==(item.base??0)&&current!==item.value){
     if(meta.expired){conflict=Error('5일간 플레이하지 않은 이 기기의 저장이 자동 정리되었습니다. 현재 화면의 진행은 파일로 보관한 뒤 게임을 다시 열어 주세요.');return;}
     // A stale tab cannot replace the newer game; preserve its own progress separately.
     const backup={value:item.value,savedAt:new Date().toISOString(),reason:'concurrent-tab',client};if(protectedBackup(k)&&recoveries.get(k).value!==item.value)s.put(recoveries.get(k),'legacy:'+Date.now()+':'+client+':'+k);s.put(backup,recoveryKey(k));newRecoveries.set(k,backup);conflict=Error('다른 창에 더 새로운 게임 진행이 있습니다. 덮어쓰기를 막았으며 이 창의 진행도 복구본으로 보관했습니다. 저장 관리에서 확인해 주세요.');return;
    }
    if(current!==null&&current!==item.value&&!item.migrate&&(!protectedBackup(k)||item.resolve)){const backup={value:current,savedAt:meta.savedAt||null,reason:'previous-save'};s.put(backup,recoveryKey(k));newRecoveries.set(k,backup);}
    if(item.value===null)s.delete(k);else s.put(item.value,k);
    const next={revision:revision+1,savedAt:stamp(),client,deleted:item.value===null};s.put(next,metaKey(k));if(item.receipt!==undefined)s.put(item.receipt,receiptKey(k));committed.set(k,next);if(expiring.has(k)&&!item.migrate&&item.value!==null)updateActivity(s,k,true,active===k,newActivities);
   };};
  }
  tx.oncomplete=()=>{for(const [k,a]of newActivities)activities.set(k,a);for(const [k,b]of newRecoveries)recoveries.set(k,b);for(const [k,meta]of committed){versions.set(k,meta.revision);const currentDirty=dirty.get(k);if(currentDirty===values.get(k))dirty.delete(k);else if(currentDirty)currentDirty.base=meta.revision;cleanup(k,initial.get(k));if(meta.savedAt)lastSavedAt=meta.savedAt;}if(conflict){lastError=conflict;emit('error',conflict);reject(conflict);return;}lastError=null;emit(dirty.size?'saving':'saved');resolve();};
  tx.onabort=tx.onerror=()=>reject(storageError(tx.error||Error('저장을 완료하지 못했습니다. 기존 게임은 보존했습니다.')));
 });}
 // Activity has its own record: another tab's heartbeat must not change the save revision.
 function activity(k,played=true,leased=active===k){if(!db||!expiring.has(k))return Promise.resolve();return new Promise((resolve,reject)=>{const tx=transaction('readwrite'),updated=new Map();updateActivity(tx.objectStore('records'),k,played,leased,updated);tx.oncomplete=()=>{for(const [key,a]of updated)activities.set(key,a);emit('activity');resolve();};tx.onabort=tx.onerror=()=>reject(tx.error||Error('마지막 플레이 시각을 기록하지 못했습니다.'));});}
 function initializeActivities(){return new Promise((resolve,reject)=>{const tx=transaction('readwrite'),s=tx.objectStore('records'),updated=new Map();for(const k of expiring){const r=s.get(activityKey(k));r.onsuccess=()=>{const a=r.result||{lastPlayedAt:now(),leases:{}};if(!r.result)s.put(a,activityKey(k));updated.set(k,a);};}tx.oncomplete=()=>{for(const [k,a]of updated)activities.set(k,a);resolve();};tx.onabort=tx.onerror=()=>reject(tx.error);});}
 function prune(){if(!db||closed||!expiring.size)return Promise.resolve([]);return new Promise((resolve,reject)=>{
  const tx=transaction('readwrite'),s=tx.objectStore('records'),removed=new Map(),updates=new Map(),all=s.getAllKeys();all.onsuccess=()=>{
   let pending=expiring.size;const finish=()=>{if(--pending>0)return;if(!removed.size)return;
    const backupKeys=[KEYS[4],KEYS[5],...all.result.filter(id=>typeof id==='string'&&id.startsWith('legacy:')&&[KEYS[4],KEYS[5]].some(k=>id.endsWith(':'+k)))];
    for(const key of backupKeys){const r=s.get(key);r.onsuccess=()=>{try{const backup=JSON.parse(r.result);if(typeof backup?.game==='string'&&[...removed.keys()].some(k=>gameIds[k]===backup.game)){s.delete(key);if(managed.has(key))updates.set(key,null);}}catch{}};}
    const r=s.get(KEYS[3]);r.onsuccess=()=>{try{const meta=JSON.parse(r.result);if(!meta?.games)return;for(const k of removed.keys()){const m=meta.games[gameIds[k]];if(m){m.revision=0;m.dirty=false;delete m.localAt;delete m.pending;}}const value=JSON.stringify(meta);s.put(value,KEYS[3]);updates.set(KEYS[3],value);}catch{}};
   };
   if(!pending)return;for(const k of expiring){const a=s.get(activityKey(k));a.onsuccess=()=>{const m=s.get(metaKey(k));m.onsuccess=()=>{
    const activity=a.result,meta=m.result||{revision:0},at=Math.max(Number(activity?.lastPlayedAt)||0,Date.parse(meta.savedAt)||0);if(activity)activities.set(k,activity);
    if(k===active||dirty.has(k)||!at||now()-at<RETENTION_MS||Object.keys(liveLeases(activity)).length){finish();return;}
    const ids=[k,receiptKey(k),recoveryKey(k),...all.result.filter(id=>typeof id==='string'&&id.startsWith('legacy:')&&id.endsWith(':'+k))];
    for(const id of ids)s.delete(id);const tombstone=meta.expired?meta:{revision:(meta.revision||0)+1,deleted:true,expired:true,client};s.put(tombstone,metaKey(k));removed.set(k,tombstone);finish();
   };};}
  };
  tx.oncomplete=()=>{for(const [k,meta]of removed){const pending=dirty.get(k);if(pending)pending.base=meta.revision;else cache.set(k,null);recoveries.delete(k);versions.set(k,meta.revision);cleanup(k,initial.get(k));initial.set(k,null);}for(const [k,value]of updates)if(!dirty.has(k))cache.set(k,value);lastError=null;const keys=[...removed.keys()];if(keys.length)emit('expired',null,{keys});resolve(keys);};tx.onabort=tx.onerror=()=>reject(storageError(tx.error||Error('오래된 기기 저장을 정리하지 못했습니다.')));
 });}
 const ready=(async()=>{
  if(!indexedDB){loaded=true;emit('ready');return;}
  db=await open();await cleanDatabase();const persisted=await readAll(),cleanupAfter=[];
  for(const k of managed){const old=initial.get(k),saved=persisted.get(k),early=dirty.get(k);if(games.has(k)){
    const meta=persisted.get(metaKey(k))||{revision:0},receipt=persisted.get(receiptKey(k)),recovery=persisted.get(recoveryKey(k));versions.set(k,meta.revision||0);if(recovery)recoveries.set(k,recovery);
    if(meta.expired&&!early){cache.set(k,null);if(old!==null)cleanupAfter.push([k,old]);continue;}
    if(early){early.base=meta.revision||0;early.receipt=old;continue;}
    cache.set(k,saved===null?(meta.deleted?null:old):saved);
    if(saved===null&&old!==null&&!meta.deleted)dirty.set(k,{value:old,base:meta.revision||0,receipt:old,migrate:true});
    else if(old!==null){if(old===saved||old===receipt)cleanupAfter.push([k,old]);else{
      // Preserve an older app window's distinct save rather than guessing its age.
      const recovery={value:old,savedAt:null,reason:'legacy-window'};
      await new Promise((resolve,reject)=>{const tx=transaction('readwrite'),os=tx.objectStore('records');if(protectedBackup(k)&&recoveries.get(k).value!==old)os.put(recoveries.get(k),'legacy:'+Date.now()+':'+client+':'+k);os.put(recovery,recoveryKey(k));if(expiring.has(k)){const a={lastPlayedAt:now(),leases:{}};os.put(a,activityKey(k));persisted.set(activityKey(k),a);}tx.oncomplete=resolve;tx.onabort=tx.onerror=()=>reject(tx.error);});recoveries.set(k,recovery);cleanupAfter.push([k,old]);
    }}
   }else{if(!early)cache.set(k,saved===null?old:saved);if(old!==null&&saved!==null&&old!==saved){await new Promise((resolve,reject)=>{const tx=transaction('readwrite');tx.objectStore('records').put(old,'legacy:'+Date.now()+':'+k);tx.oncomplete=resolve;tx.onabort=tx.onerror=()=>reject(tx.error);});cleanupAfter.push([k,old]);}if(saved===null&&cache.get(k)!==null&&!early)dirty.set(k,{value:cache.get(k)});else if(saved!==null&&old===saved)cleanupAfter.push([k,old]);}
  }
  loaded=true;await commit();for(const [k,value]of cleanupAfter)cleanup(k,value);await initializeActivities();await prune();emit('ready');
 })().catch(e=>{lastError=storageError(e);emit('error',lastError);throw lastError;});ready.catch(()=>{});
 function queue(){chain=chain.catch(()=>{}).then(()=>ready).then(commit).catch(e=>{lastError=storageError(e);emit('error',lastError);});}
 function schedule(fn){const task=chain.catch(()=>{}).then(()=>ready).then(commit).then(fn);chain=task.catch(e=>{lastError=storageError(e);emit('error',lastError);});return task;}
 const api={historyRecordStorage:true,ready,managedKeys:[...managed],gameKeys:[...games],
  getItem(k){return special(k)?cache.get(k)??null:storage.getItem(k);},
  setItem(k,v){v=String(v);if(!special(k))return storage.setItem(k,v);if(!indexedDB){storage.setItem(k,v);cache.set(k,v);return;}if(cache.get(k)===v)return;const old=dirty.get(k);cache.set(k,v);dirty.set(k,{value:v,base:old?.base??versions.get(k)??0});emit('saving');if(loaded)queue();},
  removeItem(k){if(!special(k))return storage.removeItem(k);if(!indexedDB){storage.removeItem(k);cache.set(k,null);return;}const old=dirty.get(k);cache.set(k,null);dirty.set(k,{value:null,base:old?.base??versions.get(k)??0});emit('saving');if(loaded)queue();},
  key(i){return [...new Set([...managed,...Array.from({length:storage.length||0},(_,i)=>storage.key(i))])].filter(k=>api.getItem(k)!==null)[i]??null;},
  get length(){return [...new Set([...managed,...Array.from({length:storage.length||0},(_,i)=>storage.key(i))])].filter(k=>api.getItem(k)!==null).length;},
  async flush(){await ready;await chain;if(dirty.size)await commit();if(lastError)throw lastError;},
  getError:()=>lastError,status:()=>({loaded,pending:dirty.size,error:lastError?.message||'',lastSavedAt,largeStorage:!!indexedDB}),
  recovery(k){return recoveries.get(k)||null;},
  async restore(k){await ready;const backup=recoveries.get(k);if(!backup||typeof backup.value!=='string')throw Error('복원할 이전 저장이 없습니다.');const persisted=await readAll(),meta=persisted.get(metaKey(k));versions.set(k,meta?.revision||0);cache.set(k,backup.value);dirty.set(k,{value:backup.value,base:meta?.revision||0,resolve:true});await api.flush();},
  async reload(k){await ready;const data=await readAll(),meta=data.get(metaKey(k));cache.set(k,data.get(k));versions.set(k,meta?.revision||0);dirty.delete(k);lastError=null;emit('saved');},
  activity(k){const a=activities.get(k);return a?{lastPlayedAt:new Date(a.lastPlayedAt).toISOString(),expiresAt:new Date(a.lastPlayedAt+RETENTION_MS).toISOString()}:null;},
  touch(k){return schedule(()=>activity(k));},keepAlive(){return active?schedule(()=>activity(active,false,true)):Promise.resolve();},pruneExpired(){return schedule(prune);},
  setActive(k){const previous=active;active=k;if(previous&&previous!==k)schedule(()=>activity(previous,true,false)).catch(()=>{});if(k)schedule(()=>activity(k)).catch(()=>{});return active;},getActive:()=>active
 };return api;
}
let shared=null;
function get(storage){if(storage?.historyRecordStorage)return storage;if(!root.indexedDB){if(storage===root.localStorage&&!shared){cleanLocal(storage);shared=storage;}return storage;}if(!shared){const catalog=Object.entries(root.GameHistory?.catalog||{}),expiringKeys=catalog.map(([,c])=>c[1]);shared=create({storage:root.localStorage,keys:[...expiringKeys,'mc-decks-v1','mc-records-v1','mc-campaign-logs'],expiringKeys,gameIds:Object.fromEntries(catalog.map(([id,c])=>[c[1],id])),notify:e=>{if(root.dispatchEvent&&root.CustomEvent){root.dispatchEvent(new root.CustomEvent('game-save-store-changed',{detail:e}));if(e.type==='ready')root.dispatchEvent(new root.CustomEvent('completed-games-changed'));if(e.type==='error')root.dispatchEvent(new root.CustomEvent('history-record-store-error',{detail:e}));}}});}return shared;}
const api={KEYS,RETENTION_MS,create,get,storageError};root.HistoryStore=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window==='undefined'?globalThis:window);
