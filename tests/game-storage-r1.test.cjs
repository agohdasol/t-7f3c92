const {test}=require('node:test'),assert=require('node:assert/strict'),Store=require('../history-store.js');
function native(initial={},quota=false){const data=new Map(Object.entries(initial));return{data,writes:0,get length(){return data.size;},key:i=>[...data.keys()][i]??null,getItem:k=>data.get(k)??null,setItem(k,v){this.writes++;if(quota)throw Object.assign(Error('quota'),{name:'QuotaExceededError'});data.set(k,String(v));},removeItem:k=>data.delete(k)};}
function idb(){const data=new Map(),waiting=[];let active=false;const api={data,fail:()=>false,open(){const r={};setImmediate(()=>{r.result=db;r.onupgradeneeded?.();r.onsuccess?.();});return r;}};const db={createObjectStore(){},close(){},transaction(name,mode){let pending=0,started=false,ended=false,aborted=false;const writes=[],jobs=[],tx={error:null,abort(){aborted=true;finish();},objectStore:()=>({get(k){const r={};pending++;const job=()=>setImmediate(()=>{r.result=data.get(k);r.onsuccess?.();pending--;finish();});if(started)job();else jobs.push(job);return r;},getAllKeys(){const r={};pending++;const job=()=>setImmediate(()=>{r.result=[...data.keys()];r.onsuccess?.();pending--;finish();});if(started)job();else jobs.push(job);return r;},put(v,k){writes.push([k,v]);},delete(k){writes.push([k,null]);}})};function finish(){setImmediate(()=>{if(ended||!started||pending)return;ended=true;if(aborted||mode==='readwrite'&&api.fail(writes)){tx.error=Object.assign(Error('quota'),{name:'QuotaExceededError'});tx.onabort?.();}else{for(const[k,v]of writes)v===null?data.delete(k):data.set(k,v);tx.oncomplete?.();}active=false;next();});}function start(){started=true;jobs.forEach(j=>j());finish();}waiting.push(start);next();return tx;}};function next(){if(active||!waiting.length)return;active=true;setImmediate(waiting.shift());}return api;}
const key='northamericanrailways-save-v1',payload=(turn,pad='')=>JSON.stringify({format:key,state:{version:1,turn,seed:'KEEP SEED',cards:['비공개 손패'],queue:[{type:'choose'}],pad},undo:[{private:'되돌리기 정보'}]}),make=(local,db,keys=[key])=>Store.create({storage:local,indexedDB:db,keys});
test('full legacy storage migrates exact games, undo, history and cloud metadata without needing free space',async()=>{const value=payload(12,'x'.repeat(600000)),other='greenwood-save-v1',local=native({[key]:value,[other]:payload(7),[Store.KEYS[0]]:'ARCHIVE',[Store.KEYS[3]]:'CLOUD BASELINE','unrelated-app':'KEEP'},true),db=idb(),s=make(local,db,[key,other]);assert.equal(local.getItem(key),value);await s.ready;assert.equal(s.getItem(key),value);assert.equal(s.getItem(other),payload(7));assert.equal(s.getItem(Store.KEYS[3]),'CLOUD BASELINE');assert.equal(local.getItem(key),null);assert.equal(local.getItem(other),null);assert.equal(local.getItem('unrelated-app'),'KEEP');assert.equal(local.writes,0);const reload=make(local,db,[key,other]);await reload.ready;assert.equal(reload.getItem(key),value);});
test('40 games exceeding the Web Storage quota all survive reload without localStorage writes',async()=>{const keys=Array.from({length:40},(_,i)=>'game-'+i+'-save-v1'),local=native({},true),db=idb(),s=make(local,db,keys);await s.ready;const values=keys.map((k,i)=>payload(i,'文'.repeat(180000)));keys.forEach((k,i)=>s.setItem(k,values[i]));await s.flush();const reload=make(local,db,keys);await reload.ready;keys.forEach((k,i)=>assert.equal(reload.getItem(k),values[i]));assert.equal(local.writes,0);assert.equal(reload.length,40);});
test('a failed migration leaves every original game and metadata untouched',async()=>{const initial={[key]:payload(5),[Store.KEYS[3]]:'BASELINE'},local=native(initial,true),db=idb();db.fail=()=>true;const s=make(local,db);await assert.rejects(s.ready);for(const[k,v]of Object.entries(initial))assert.equal(local.getItem(k),v);assert.equal(db.data.has(key),false);});
test('a failed asynchronous write retains the last durable game and exposes the latest in-memory game for export',async()=>{const local=native({[key]:payload(1)}),db=idb(),s=make(local,db);await s.ready;db.fail=()=>true;s.setItem(key,payload(2));await assert.rejects(s.flush());assert.equal(db.data.get(key),payload(1));assert.equal(s.getItem(key),payload(2));db.fail=()=>false;await s.flush();assert.equal(db.data.get(key),payload(2));assert.equal(s.recovery(key).value,payload(1));});
test('a crash before legacy cleanup cannot resurrect the older game over a newer IDB save',async()=>{const local=native({[key]:payload(1)}),remove=local.removeItem;local.removeItem=()=>{throw Error('interrupted');};const db=idb(),s=make(local,db);await s.ready;s.setItem(key,payload(3));await s.flush();assert.equal(local.getItem(key),payload(1));local.removeItem=remove;const reload=make(local,db);await reload.ready;assert.equal(reload.getItem(key),payload(3));assert.equal(local.getItem(key),null);});
test('a distinct save from an old app window is preserved and remains recoverable after further saves',async()=>{const local=native({[key]:payload(1)}),db=idb(),s=make(local,db);await s.ready;s.setItem(key,payload(3));await s.flush();local.setItem(key,payload(2));const reload=make(local,db);await reload.ready;assert.equal(reload.getItem(key),payload(3));assert.equal(reload.recovery(key).value,payload(2));reload.setItem(key,payload(4));await reload.flush();assert.equal(reload.recovery(key).value,payload(2));await reload.restore(key);assert.equal(reload.getItem(key),payload(2));assert.equal(db.data.get(key),payload(2));assert.equal(reload.recovery(key).value,payload(4));});
test('two tabs cannot silently overwrite one another and either branch can be restored',async()=>{const local=native({[key]:payload(1)}),db=idb(),a=make(local,db);await a.ready;const b=make(local,db);await b.ready;a.setItem(key,payload(2));await a.flush();b.setItem(key,payload(9));await assert.rejects(b.flush(),/다른 창/);assert.equal(db.data.get(key),payload(2));assert.equal(b.recovery(key).value,payload(9));const reload=make(local,db);await reload.ready;assert.equal(reload.getItem(key),payload(2));assert.equal(reload.recovery(key).value,payload(9));await reload.restore(key);assert.equal(db.data.get(key),payload(9));assert.equal(reload.recovery(key).value,payload(2));});
test('rapid consecutive saves retain the last update and durable deletion never resurrects a legacy value',async()=>{const local=native({[key]:payload(1)}),db=idb(),s=make(local,db);await s.ready;for(let i=2;i<30;i++)s.setItem(key,payload(i));await s.flush();assert.equal(db.data.get(key),payload(29));s.removeItem(key);await s.flush();local.setItem(key,payload(1));const reload=make(local,db);await reload.ready;assert.equal(reload.getItem(key),null);assert.equal(reload.recovery(key).value,payload(29));});
test('storage without IndexedDB preserves the existing synchronous save behavior',async()=>{const local=native({[key]:payload(1)}),s=Store.create({storage:local,indexedDB:null,keys:[key]});await s.ready;s.setItem(key,payload(2));await s.flush();assert.equal(local.getItem(key),payload(2));});
test('restoring an older local game cannot overwrite a newer Google save',async()=>{const C=require('../progress-sync.js'),endpoint='test-cloud',local=native({[key]:payload(3),[Store.KEYS[3]]:JSON.stringify({version:1,games:{rail:{endpoint,revision:7}}})}),db=idb(),storage=make(local,db);await storage.ready;let offered=null;const cloud={getConnection:()=>({endpoint}),getStatus:()=>({connected:true}),async requestProgress(r){offered=r.baseVersion;return{kind:'progress',version:1,status:'conflict',item:{game:'rail',revision:7,savedAt:new Date().toISOString(),device:'PC',summary:{name:'철도',detail:'최신 진행',finished:false}}};}};const api=C.create({storage,cloud,catalog:{rail:{key,format:key,name:'철도'}},stop(){},resume(){},uuid:()=> 'restore-attempt',notify(){}});await api.ready;await api.restored(key);assert.equal(api.list()[0].baseVersion,0);assert.equal(api.list()[0].dirty,true);await assert.rejects(api.save('rail'),/차단/);assert.equal(offered,0);});

test('remove only retired title data from mixed saves, archives and the sync queue',async()=>{
 const [archive,journal,connection,progress,backup,recovery]=Store.KEYS;
 const gone={id:'old-game',game:'arkham'},keep={id:'still-here',game:'crusaders'};
 const current='crusaders-save-v1',old='arkham-save-v1';
 const baseline={
  [archive]:JSON.stringify({format:archive,version:1,records:[gone,keep],deleted:['existing']}),
  [journal]:JSON.stringify({version:1,observed:{a:JSON.stringify(gone),b:JSON.stringify(keep)},pending:{a:{record:gone},b:{record:keep}},conflicts:{c:{record:gone}},versions:{a:4,b:3,c:5}}),
  [progress]:JSON.stringify({version:1,games:{arkham:{revision:1},crusaders:{revision:2}}}),
  [backup]:JSON.stringify({game:'arkham',payload:'retired'}),
  [recovery]:JSON.stringify({game:'crusaders',payload:'protected'}),
  [old]:'campaign','arkham-decks-v1':'deck','arkham-setup-v2':'setup','arkham-ai-delay':'500',
  [current]:'existing','mc-decks-v1':'other deck',[connection]:'connection'
 };
 for(const db of [null,idb()]){
  const local=native(baseline);
  if(db){
   for(const [k,v] of Object.entries(baseline))db.data.set(k,v);
   for(const prefix of ['save-meta:','save-activity:','save-recovery:','save-legacy:','legacy:123:tab:'])db.data.set(prefix+old,{value:'old'});
   db.data.set('legacy:123:'+archive,baseline[archive]);
   db.data.set('legacy:123:'+backup,baseline[backup]);
   db.data.set('save-recovery:'+current,{value:'keep me'});
   db.data.set('legacy:123:'+recovery,baseline[recovery]);
  }
  for(let i=0;i<2;i++){
   const storage=make(local,db,[current,'mc-decks-v1']);await storage.ready;
   for(const k of [old,'arkham-decks-v1','arkham-setup-v2','arkham-ai-delay',backup])assert.equal(storage.getItem(k),null);
   for(const k of [current,'mc-decks-v1',connection,recovery])assert.equal(storage.getItem(k),baseline[k]);
   assert.deepEqual(JSON.parse(storage.getItem(archive)),{format:archive,version:1,records:[keep],deleted:['existing']});
   assert.deepEqual(JSON.parse(storage.getItem(journal)),{version:1,observed:{b:JSON.stringify(keep)},pending:{b:{record:keep}},conflicts:{},versions:{b:3}});
   assert.deepEqual(JSON.parse(storage.getItem(progress)).games,{crusaders:{revision:2}});
   if(db){
    assert.ok([...db.data.keys()].every(k=>!k.includes('arkham')));
    assert.equal(db.data.has('legacy:123:'+backup),false);
    assert.deepEqual(JSON.parse(db.data.get('legacy:123:'+archive)).records,[keep]);
    assert.equal(db.data.get('legacy:123:'+recovery),baseline[recovery]);
    assert.equal(storage.recovery(current).value,'keep me');
   }
  }
 }
});
test('retired title in a remote progress list does not block other games',async()=>{
 const P=require('../progress-sync.js');
 const items=['arkham','crusaders'].map(game=>({game,revision:2,savedAt:new Date().toISOString(),device:'test',summary:{name:game,detail:'',finished:false}}));
 const cloud={getConnection:()=>({endpoint:'mock'}),getStatus:()=>({connected:true}),requestProgress:async()=>({version:1,kind:'progress',items})};
 const sync=P.create({storage:native(),cloud,catalog:{crusaders:{key:'crusaders-save-v1',name:'크루세이더'}}});
 assert.deepEqual((await sync.refresh()).map(x=>x.game),['crusaders']);
});
