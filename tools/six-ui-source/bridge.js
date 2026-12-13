function installTableBridge(profile){
  const win=window;
  if(win.TableShellBridge){win.TableShellBridge.sync();win.dispatchEvent(new win.CustomEvent('table-shell-render'));return;}
  const get=name=>{try{return eval(name);}catch{return undefined;}},set=(name,value)=>{try{eval(name+'=value');return true;}catch{return false;}};
  const bridgeRead=()=>get('state'),bridgeEngine=()=>win[profile.engine],bridgeData=()=>win[profile.data]||bridgeEngine()?.D||get('D');
  const bridgeSession=()=>get('local'),bridgeViewer=()=>bridgeSession()?.viewer?.()??bridgeRead()?.players?.findIndex(p=>!p.isAI)??0;
  function bridgePauseNative(){
    for(const name of ['timer','aiTimer']){const t=get(name);if(t)win.clearTimeout(t);set(name,null);}
    for(const name of ['paused','aiPaused'])if(typeof get(name)==='boolean')set(name,true);
    for(const name of ['prefs','settings']){const p=get(name);if(p&&typeof p==='object')p.paused=true;}
    if(typeof get('speed')==='number')set('speed',0);
  }
  function bridgeReady(){if(!bridgeRead()?.players?.length)return false;if(profile.ready&&get(profile.ready)===false)return false;return !win.document.querySelector('#setup-dialog[open],#setup[open]');}
  function bridgeLegal(){const s=bridgeRead();return s&&!s.result?(bridgeEngine()[profile.legal](s)||[]):[];}
  function bridgeDescribe(a){
    const E=bridgeEngine(),s=bridgeRead();let value;
    for(const f of ['describe','label','actionInfo'])if(typeof E[f]==='function')try{value=E[f](s,a);if(value)break;}catch{}
    if(!value)for(const f of ['detailAction','actionLabel','aLabel','describe'])if(typeof get(f)==='function')try{value=get(f)(a);if(value)break;}catch{}
    if(Array.isArray(value))value={title:value[0],detail:value[1]};if(typeof value==='string')value={title:value};value=value||{};
    return{title:String(a.label||a.title||value.title||value.label||a.type),detail:String(a.detail||value.detail||'')};
  }
  function bridgePreview(a){const E=bridgeEngine(),s=bridgeRead(),copy=E.copy||E.clone||E.cloneState||((s)=>JSON.parse(JSON.stringify(s)));return E[profile.apply](copy(s),a);}
  function bridgeSave(){const f=get('persist')||get('save');if(typeof f==='function')f();}
  function bridgeRestore(snapshot){
    bridgePauseNative();set('state',JSON.parse(JSON.stringify(snapshot)));
    for(const name of ['branch','branchUI','preview','pending','selectedCard','selectedSlot','chosenShip','chosenTile','chosenModule','worker','buildingChoice','selectedStaff','selectedRow','selectionStart','actionCheckpoint'])if(get(name)!==undefined)set(name,null);
    for(const name of ['path','selected','helpers'])if(Array.isArray(get(name)))set(name,[]);
    for(const name of ['page','choicePage','boardPage'])if(typeof get(name)==='number')set(name,0);
    bridgeSession()?.reset?.();bridgeSave();get('render')?.();bridgePauseNative();
  }
  function bridgeCommit(a,isAI=false){
    bridgePauseNative();const before=JSON.stringify(bridgeRead()),f=get(profile.runner);if(typeof f!=='function')throw Error('행동 연결을 찾지 못했습니다.');
    if(['shackleton','nippon','galacticcruise'].includes(profile.id))f(a,isAI,a.reason||'');else f(a);
    bridgePauseNative();
    // A native confirmation is acknowledged only after the new UI's confirmation.
    if(JSON.stringify(bridgeRead())===before){const d=win.document.querySelector('dialog[open]');const b=d?.querySelector('[data-confirm],button[data-v-confirm],button[data-map-confirm]');if(b&&!b.disabled)b.click();}
    bridgePauseNative();return JSON.stringify(bridgeRead())!==before;
  }
  function bridgeAi(recommend=false){const s=bridgeRead(),id=s.current??s.active??0,p=s.players[id];if(!p||!recommend&&!p.isAI)return null;const policy=win[profile.ai],difficulty=p.difficulty||s.options?.difficulty||s.difficulty||'normal',input=JSON.parse(JSON.stringify(s)),choice=profile.id==='andromedasedge'?policy.pick(input,difficulty):profile.id==='stupormundi'?policy.choose(input,difficulty):policy.choose(input,{difficulty});const value=choice?.action||choice;if(!value)return null;const clean=o=>o&&typeof o==='object'?(Array.isArray(o)?o.map(clean):Object.fromEntries(Object.keys(o).sort().filter(k=>!['title','label','detail','reason','score','group'].includes(k)).map(k=>[k,clean(o[k])]))):o;return bridgeLegal().find(a=>a.id&&value.id&&a.id===value.id||JSON.stringify(clean(a))===JSON.stringify(clean(value)))||value;}
  function bridgeSync(){bridgeSession()?.sync?.();const xs=bridgeLegal();for(const name of ['actions','legal','choices'])if(Array.isArray(get(name)))set(name,xs);bridgePauseNative();}
  win.TableShellBridge={profile,read:bridgeRead,engine:bridgeEngine,data:bridgeData,legal:bridgeLegal,describe:bridgeDescribe,preview:bridgePreview,commit:bridgeCommit,ai:bridgeAi,restore:bridgeRestore,save:bridgeSave,pauseNative:bridgePauseNative,ready:bridgeReady,viewer:bridgeViewer,sync:bridgeSync,privateVisible:()=>bridgeSession()?.privateVisible?.()??true,canPlay:()=>{const f=get('canPlay')||get('canAct')||get('human')||get('isHuman');return typeof f==='function'?!!f():!bridgeRead()?.players?.[bridgeRead()?.current??0]?.isAI;},native:(name,...args)=>{const f=get(name);return typeof f==='function'?f(...args):undefined;},lookup:name=>get(name),refresh:()=>get('render')?.()};
  win.dispatchEvent(new win.CustomEvent('table-shell-ready'));
}
