const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path'),root=path.resolve(__dirname,'..');
function load(file){
 const ctx={};ctx.window=ctx;vm.createContext(ctx);
 vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),ctx);
 const scripts=Array.from(ctx.SOLO_GAMES.teotihuacan.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g),m=>m[1]);
 for(const i of [1,2,3,6,7,8])vm.runInContext(scripts[i],ctx);
 return {G:ctx.Teotihuacan,T:ctx.TeotihuacanTutorial,scripts};
}
const legacy=load('assets/2026-11-16-ai-advice/teotihuacan.js');
const {G,T,scripts}=load('assets/2026-12-14-native-r52/teotihuacan.js');
for(const i of [1,2,3,6])assert.equal(scripts[i],legacy.scripts[i],'data/engine/AI/beginner book drift');
assert.match(scripts[9],/teotihuacan-save-v1/);
assert.match(scripts[9],/teotihuacan-tutorial-v1/);
const oldStart=legacy.T.setup(),fresh=T.setup();
assert.equal(oldStart.tutorial.version,1);
const withoutUI=s=>{const {tutorial,...rest}=s;return JSON.stringify(rest)};
assert.equal(withoutUI(fresh),withoutUI(oldStart));
let old=oldStart,s=fresh,count=0,others=0;
// Load the real version 1 format at every scripted decision, including AI and settlement.
while(legacy.T.active(old)){
 const restored=JSON.parse(JSON.stringify(old));
 assert.ok(G.validate(restored));assert.ok(T.active(restored));
 const a=legacy.T.recommend(old);
 for(const item of [restored,s]){
  assert.equal(JSON.stringify(T.recommend(item)),JSON.stringify(a));
  assert.equal(T.legal(item).length,1);
  assert.ok(T.guide(item).focus.length);
 }
 if(!G.player(s).isAI){
  count++;
  assert.equal(T.scene(restored).stage,'before');
  let t=restored;
  while(T.scene(t).stage==='before')t=T.advance(t);
  assert.equal(T.scene(t).stage,'after');
  assert.equal(withoutUI(t),withoutUI(legacy.T.act(old,a)));
 }else others++;
 old=legacy.T.act(old,a);s=T.act(s,T.recommend(s));
 assert.ok(G.validate(s));assert.equal(withoutUI(s),withoutUI(old));
}
assert.equal(count,56);assert.ok(T.complete(s));
const terms={
 1:['일꾼','힘','행동판','이동','주요 행동','카카오 모으기','색 수'],
 2:['생산','보상 표','성장'],3:['힘 구간'],4:['기술','연구','윗줄','아랫줄'],
 5:['타일','문양','신전','피라미드 트랙','회전'],6:['조각상','뒤집기'],
 7:['건물','죽은 자의 거리','공급','배율'],8:['숭배','잠긴','발견 타일'],
 9:['잠금','자유 행동','승천'],10:['일식','임금']
};
const forbidden=/도착 전 \d+색|\d+색이 있어|\(\d+점·신전\)|주요 행동카카오|이 단계의 말부터 알아봐요|번 타일을 \d+°로 돌려 밝은 칸/;
const found=new Set(),seen=new Set(),recaps=new Set(),intros=new Set();
let cues=0,feedback=0,opponents=0,frames=0;
s=fresh;
while(frames++<220){
 assert.ok(G.validate(s));
 const q=T.scene(s);
 if(q.stage==='done')break;
 if(q.stage==='intro'){intros.add(q.n);assert.ok(q.lines.length)}
 if(q.stage==='ai')opponents++;
 if(q.stage==='before'){
  const text=[q.title,q.why,q.rule,q.term].join(' ');
  for(const part of [q.title,q.why,q.rule])assert.ok(part?.trim());
  assert.ok(text.length<=120,text);
  assert.doesNotMatch(text,forbidden);
  if(q.n===1&&q.action.type==='move')assert.doesNotMatch(text,/색 수|\d+색/);
  for(const [n,words]of Object.entries(terms))for(const word of words){
   if(!text.includes(word))continue;
   if(!found.has(word))assert.equal(q.n,+n,word+' in '+text);
   found.add(word);
  }
  if(q.target!=='read')cues++;
  if(q.action.type==='construction'&&q.target==='cell')assert.match(q.why,/문양 일치 \d쌍 = \d점/);
 }
 if(q.stage==='after'){
  assert.ok(q.changes.length&&q.meaning.trim());
  if(q.tag!=='ai')feedback++;
  if(q.summary){recaps.add(q.n);assert.ok(q.summary.length>=2&&q.summary.length<=3)}
 }
 if(!seen.has(q.n)&&q.stage==='after'){
  seen.add(q.n);
  assert.equal(JSON.stringify(T.advance(T.revisit(s))),JSON.stringify(s),'back and replay turn '+q.n);
 }
 const next=T.advance(s);
 s=JSON.parse(JSON.stringify(next));
}
assert.equal(T.scene(s).stage,'done');
assert.equal(T.scene(s).n,10);
assert.equal(withoutUI(s),withoutUI(old));
assert.equal(feedback,56);assert.equal(opponents,11);assert.equal(intros.size,10);assert.equal(recaps.size,10);
assert.deepEqual(Object.values(terms).flat().filter(k=>!found.has(k)),[]);
assert.doesNotMatch(scripts.slice(7).join(''),forbidden);
console.log({count,others,cues,feedback,opponents,terms:found.size,frames,score:s.players[0].vp});
