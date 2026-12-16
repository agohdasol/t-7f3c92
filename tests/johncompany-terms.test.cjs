// Korean terms in the shipped game, including the v1 save/undo path.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const index = read('index.html');
const script = index.match(/<script src="([^"?]*\/johncompany\.js)(?:\?[^"]*)?"/)[1];
const spec = JSON.parse(read('tools/native-r5-source/games.json')).johncompany;
assert.equal(spec.name, '존 컴퍼니 제2판');
assert.match(spec.key, /무역 거점/);
assert.ok(read(script).startsWith(read(spec.source).trimEnd()));
const box = vm.createContext({window:{SOLO_GAMES:{}}});
vm.runInContext(read(script), box);
const html = box.window.SOLO_GAMES.johncompany;
const scripts = Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g), m => m[1]);
for (const c of scripts.slice(0, 3)) vm.runInContext(c, box);
const E = box.window.JohnCompany, D = E.D;
const names = list => Array.from(list, x => x.name);

// Rules pp. 10, 15, 25–26. Distinguish the Governor General from the regional governors.
assert.deepEqual(Object.values(D.phaseNames), [
  '게임 준비','사교 시즌','가문','상회','고용','회사 운영','보너스','수익','인도 이벤트','의회 소집','유지 및 재정비','최종 점수'
]);
for (const name of ['의장','운송 관리관','군사 담당관','중국 통상감독관','인도 총독','벵골 총독','무역 이사']) {
  assert.ok(names(D.offices).includes(name), name);
}
assert.deepEqual(names(D.alliances), ['시크 연맹','라지푸트 번왕','니잠국','아르콧 나왑국','아와드 나왑국','자갓 세스','오리사 왕국']);
assert.deepEqual(Array.from(D.presidencies, x => x.sea), ['서쪽 해양 구역','남쪽 해양 구역','동쪽 해양 구역']);
for (const name of ['총리의 귀','노동자 신문','레이디 글렌코라','하이게이트 경']) {
  assert.ok(names(Object.values(D.cards)).includes(name), name);
}
// Crown handbook p. 16. Deregulation uses its own special session (rules p. 36).
assert.deepEqual(names(Object.values(D.laws)), [
  '캘리코법','중국에 사절단 파견','군비 지출','관리 위원회','채무 조정','인클로저법','임기 제한',
  '세포이 징병','선박 보조금','무역 규정','자민다르 세금','재무 개혁','인도 총독','산업 보조금',
  '서기 특혜','창문세 폐지','군대 감시','서기 부패 개혁','회사의 정부 지원','왕실의 비호',
  '대중은 탄핵을 요구한다!','낡은 생각에 포장만 다시!','인도 기근 구호를 요구한다!',
  '대중은 참정권을 원한다!','프랑스와 전쟁!'
]);
const ui = scripts.find(c => c.includes('function restoreTerms('));
const restore = vm.runInContext('(function(D){' + ui.slice(ui.indexOf('const previousTerms='), ui.indexOf('let state=E.newGame')) +
  'return restoreTerms;})(window.JohnCompanyData)', box);
const active = html.replace(/const previousTerms=.*?;\r?\n/, '');
for (const term of ['주식 거래소','주식 주문','무역 거점','계약 증서','무역 독점 해제','모략 카드','인력 감소','장교 후보생','권력 트랙','은퇴 보상','회사 파산 카드','가문 금고','사교 시즌 진열대']) {
  assert.ok(active.includes(term), term);
}
assert.doesNotMatch(active,/존 컴퍼니 2판|총독부 총독|해운 책임자|민간 회사|가문원|함선|상여|채용|협박 카드|은퇴 저택|규제 완화|인도 사건|주식 매입 신청|무역 주문|권력 점수 트랙/);

const state = E.newGame({players:3,humans:1,scenario:'1710',seed:'기존 저장 · 함선'});
const old = E.copy(state);
old.alliances.find(a => a.id==='sikhs').name = '시크';
old.assets.find(a => a.name==='제임스').name = 'James';
old.players[0].name = '주문';
old.prompt.title = '해운 책임자 · 함선 배치';
old.log = [{text:'협박 카드 사용 · 주식 매입 신청 · 주문 개방 · 민간 회사 배당 · 저택 유지비'}];
const restored = restore(E.copy(old));
assert.equal(restored.prompt.title, '운송 관리관 · 선박 편성');
assert.equal(restored.log[0].text, '모략 카드 사용 · 주식 주문 · 무역 거점 개방 · 상회 배당금 · 은퇴 보상 유지 비용');
assert.equal(restored.seed, state.seed);
assert.equal(restored.players[0].name, '주문');
assert.deepEqual(restored.alliances, state.alliances);
assert.deepEqual(restored.assets, state.assets);
assert.deepEqual(restore(E.copy(restored)), restored);
assert.deepEqual(E.legalActions(restored).map(a=>a.key), E.legalActions(old).map(a=>a.key));
assert.ok(E.validate(restored).ok);
// The rules use 보너스 for the writer payment as well as office income.
// Renaming it must not consume a promise on the writer's next office bonus.
const probe = vm.createContext({window:{JohnCompanyData:D}});
vm.runInContext(scripts[1].replace('const API={','root.testTrade=finishTrade;const API={'),probe);
const game = E.copy(state);
game.laws = [];
game.bonusClaims = {0:2, 1:2};
const initial = game.players.map(p=>p.cash);
probe.window.testTrade(game, {company:true, actor:0, pres:0, generated:3, filled:['B0'],
  writers:[game.members.find(m=>m.owner===1).id]});
assert.deepEqual(game.players.map((p,i)=>p.cash-initial[i]),initial.map((_,i)=>[0,1,1][i]));
assert.equal(game.bonusClaims[0],undefined);
assert.equal(game.bonusClaims[1],2);
console.log('PASS John Company v1.1 Korean terms, 25 laws, special vote and legacy saves');
