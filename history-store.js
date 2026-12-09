(function(root){'use strict';
const KEYS=['solo-completed-games-v1','solo-history-cloud-journal-v1','solo-history-cloud-connection-v1','solo-progress-cloud-v1','solo-progress-backup-v1','solo-progress-backup-recovery-v1'];
function storageError(e){return /quota|exceeded|storage.*full/i.test(e?.name+' '+e?.message)?Error('기기의 저장 공간이 가득 차 저장을 마치지 못했습니다. 기존 저장은 보존했습니다. 저장 관리에서 현재 진행을 파일로 보관해 주세요.'):e;}
function create({storage,indexedDB=root.indexedDB,notify=()=>{},database='board-table-history-v1',keys=[]}={}){
 const games=new Set(keys),managed=new Set([...KEYS,...keys]),cache=new Map([...managed].map(k=>[k,storage.getItem(k)])),initial=new Map(cache),dirty=new Map(),versions=new Map(),recoveries=new Map();
 const client=String(Date.now())+'-'+Math.random().toString(36).slice(2),metaKey=k=>'save-meta:'+k,receiptKey=k=>'save-legacy:'+k,recoveryKey=k=>'save-recovery:'+k;
 let db=null,lastError=null,chain=Promise.resolve(),loaded=false,active=null,closed=false,lastSavedAt=null;
 const special=k=>managed.has(k),emit=(type,error)=>notify({type,error,pending:dirty.size,lastSavedAt}),protectedBackup=k=>['legacy-window','concurrent-tab'].includes(recoveries.get(k)?.reason);
 function open(){return new Promise((resolve,reject)=>{const r=indexedDB.open(database,1);r.onupgradeneeded=()=>r.result.createObjectStore('records');r.onsuccess=()=>{const value=r.result;value.onversionchange=()=>{closed=true;value.close();lastError=Error('저장소가 다른 창에서 갱신되었습니다. 현재 진행을 파일로 보관한 뒤 새로고침해 주세요.');emit('error',lastError);};resolve(value);};r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('다른 게임 창이 저장소를 사용 중입니다. 해당 창을 닫고 다시 시도해 주세요.'));});}
 function transaction(mode){try{return db.transaction('records',mode,mode==='readwrite'?{durability:'strict'}:undefined);}catch{return db.transaction('records',mode);}}
 function readAll(){return new Promise((resolve,reject)=>{const tx=transaction('readonly'),s=tx.objectStore('records'),values=new Map();for(const k of managed)for(const id of [k,...(games.has(k)?[metaKey(k),receiptKey(k),recoveryKey(k)]:[])]){const r=s.get(id);r.onsuccess=()=>values.set(id,r.result??null);}tx.oncomplete=()=>resolve(values);tx.onabort=tx.onerror=()=>reject(tx.error||Error('저장된 게임을 읽을 수 없습니다. 기존 저장은 보존했습니다.'));});}
 function cleanup(k,value){try{if(value!==null&&storage.getItem(k)===value)storage.removeItem(k);}catch{}}
 function commit(){if(!db||!dirty.size)return Promise.resolve();if(closed)return Promise.reject(lastError);const values=new Map(dirty),committed=new Map(),newRecoveries=new Map();return new Promise((resolve,reject)=>{
  const tx=transaction('readwrite'),s=tx.objectStore('records');let conflict=null;
  for(const [k,item]of values){if(!games.has(k)){if(item.value===null)s.delete(k);else s.put(item.value,k);committed.set(k,{revision:0});continue;}
   const get=s.get(metaKey(k));get.onsuccess=()=>{const meta=get.result||{revision:0},old=s.get(k);old.onsuccess=()=>{
    const current=old.result??null,revision=meta.revision||0;
    if(revision!==(item.base??0)&&current!==item.value){
     // A stale tab cannot replace the newer game; preserve its own progress separately.
     const backup={value:item.value,savedAt:new Date().toISOString(),reason:'concurrent-tab',client};if(protectedBackup(k)&&recoveries.get(k).value!==item.value)s.put(recoveries.get(k),'legacy:'+Date.now()+':'+client+':'+k);s.put(backup,recoveryKey(k));newRecoveries.set(k,backup);conflict=Error('다른 창에 더 새로운 게임 진행이 있습니다. 덮어쓰기를 막았으며 이 창의 진행도 복구본으로 보관했습니다. 저장 관리에서 확인해 주세요.');return;
    }
    if(current!==null&&current!==item.value&&!item.migrate&&(!protectedBackup(k)||item.resolve)){const backup={value:current,savedAt:meta.savedAt||null,reason:'previous-save'};s.put(backup,recoveryKey(k));newRecoveries.set(k,backup);}
    if(item.value===null)s.delete(k);else s.put(item.value,k);
    const next={revision:revision+1,savedAt:new Date().toISOString(),client,deleted:item.value===null};s.put(next,metaKey(k));if(item.receipt!==undefined)s.put(item.receipt,receiptKey(k));committed.set(k,next);
   };};
  }
  tx.oncomplete=()=>{for(const [k,b]of newRecoveries)recoveries.set(k,b);for(const [k,meta]of committed){versions.set(k,meta.revision);const now=dirty.get(k);if(now===values.get(k))dirty.delete(k);else if(now)now.base=meta.revision;cleanup(k,initial.get(k));if(meta.savedAt)lastSavedAt=meta.savedAt;}if(conflict){lastError=conflict;emit('error',conflict);reject(conflict);return;}lastError=null;emit(dirty.size?'saving':'saved');resolve();};
  tx.onabort=tx.onerror=()=>reject(storageError(tx.error||Error('저장을 완료하지 못했습니다. 기존 게임은 보존했습니다.')));
 });}
 const ready=(async()=>{
  if(!indexedDB){loaded=true;emit('ready');return;}
  db=await open();const persisted=await readAll(),cleanupAfter=[];
  for(const k of managed){const old=initial.get(k),saved=persisted.get(k),early=dirty.get(k);if(games.has(k)){
    const meta=persisted.get(metaKey(k))||{revision:0},receipt=persisted.get(receiptKey(k)),recovery=persisted.get(recoveryKey(k));versions.set(k,meta.revision||0);if(recovery)recoveries.set(k,recovery);
    if(early){early.base=meta.revision||0;early.receipt=old;continue;}
    cache.set(k,saved===null?(meta.deleted?null:old):saved);
    if(saved===null&&old!==null&&!meta.deleted)dirty.set(k,{value:old,base:meta.revision||0,receipt:old,migrate:true});
    else if(old!==null){if(old===saved||old===receipt)cleanupAfter.push([k,old]);else{
      // Preserve an older app window's distinct save rather than guessing its age.
      const recovery={value:old,savedAt:null,reason:'legacy-window'};
      await new Promise((resolve,reject)=>{const tx=transaction('readwrite'),os=tx.objectStore('records');if(protectedBackup(k)&&recoveries.get(k).value!==old)os.put(recoveries.get(k),'legacy:'+Date.now()+':'+client+':'+k);os.put(recovery,recoveryKey(k));tx.oncomplete=resolve;tx.onabort=tx.onerror=()=>reject(tx.error);});recoveries.set(k,recovery);cleanupAfter.push([k,old]);
    }}
   }else{if(!early)cache.set(k,saved===null?old:saved);if(old!==null&&saved!==null&&old!==saved){await new Promise((resolve,reject)=>{const tx=transaction('readwrite');tx.objectStore('records').put(old,'legacy:'+Date.now()+':'+k);tx.oncomplete=resolve;tx.onabort=tx.onerror=()=>reject(tx.error);});cleanupAfter.push([k,old]);}if(saved===null&&cache.get(k)!==null&&!early)dirty.set(k,{value:cache.get(k)});else if(saved!==null&&old===saved)cleanupAfter.push([k,old]);}
  }
  loaded=true;await commit();for(const [k,value]of cleanupAfter)cleanup(k,value);emit('ready');
 })().catch(e=>{lastError=storageError(e);emit('error',lastError);throw lastError;});ready.catch(()=>{});
 function queue(){chain=chain.catch(()=>{}).then(()=>ready).then(commit).catch(e=>{lastError=storageError(e);emit('error',lastError);});}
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
  setActive(k){active=k;return active;},getActive:()=>active
 };return api;
}
let shared=null;
function get(storage){if(storage?.historyRecordStorage)return storage;if(!root.indexedDB)return storage;if(!shared)shared=create({storage:root.localStorage,keys:[...Object.values(root.GameHistory?.catalog||{}).map(c=>c[1]),'arkham-decks-v1','mc-decks-v1','mc-records-v1','mc-campaign-logs'],notify:e=>{if(root.dispatchEvent&&root.CustomEvent){root.dispatchEvent(new root.CustomEvent('game-save-store-changed',{detail:e}));if(e.type==='ready')root.dispatchEvent(new root.CustomEvent('completed-games-changed'));if(e.type==='error')root.dispatchEvent(new root.CustomEvent('history-record-store-error',{detail:e}));}}});return shared;}
const api={KEYS,create,get,storageError};root.HistoryStore=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window==='undefined'?globalThis:window);
