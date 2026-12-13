// Public comparison definitions. First group appears on the table, the rest in the comparison sheet.
const r4Spec={
 seti:['score credit energy data publicity hand','tech probes played signalToken','카드 사용|탐사선 이동·착륙','◎ 행성 · 원판 경계는 이동 칸|☄ 혜성 · 조각 무리는 소행성|신호는 채운 칸 수, 우세는 최다 신호 소유자|굵은 외곽선은 내 탐사선'],
 andromedasedge:['score energy titanium ice nanocarbon credit','leaders hand ships modules moons','함선 발사·건설|전투','⬡ 행성·성운 · 색 표식은 함대|괄호는 타일 추가 자원 · 별은 승점'],
 shackleton:['score credit titanium rareEarth reputation workers','buildings staff projects goals','크레이터 배치|기지 건설','○ 바깥 고리는 크레이터 일꾼 배치 줄|선은 선택한 줄에서 채굴할 구역|돔 옆 숫자는 구조물 크기, 색은 소유자|■ 기업 토큰 · 밝은 구역은 전력 연결'],
 nippon:['score money coal silk iron workers','factories ships machines contracts','노동자 고용|지역 영향력','색 표식은 노동자 · 지역의 수치는 영향력|지역 아래는 첫 시장의 수요와 열차 현황'],
 stupormundi:['score coins stone grain','hand discard specialists allies keeps','도시 이동|전문가 고용','항로는 연결 도시 · 배는 현재 위치|원은 전문가 단계, 성벽은 건설 구역'],
 galacticcruise:['score money ads reputation workers ships','food oxygen fuel developed hand','일꾼 배치|우주선 개발','구역별 표식은 일꾼 · 선은 인접 행동|우주선 칸은 조종석과 구획'],
 gaia:['score credits ores knowledge qics power','area1 area2 area3 gaia terra nav int eco sci','행성 건설|연구','무늬와 글자는 행성 종류 · 건물은 소유 색|숫자는 연구 단계 · 파워는 I / II / III'],
 container:['cash loans machines warehouses island cargo','factory harbor','항구 가격·구매|경매','가격별 색 큐브는 판매 화물|배는 선적 화물 · 섬은 낙찰 화물'],
 redcathedral:['score money wood brick stone gold','ornaments green purple diamond permit','시장 주사위|대성당 건설','색 주사위는 시장 위치 · 깃발은 건설권|구역 아이콘은 필요 자원과 장식'],
 hellas:['marble rings house palace','square markers builtHouses builtPalaces','건설|채석장','인접 칸은 도시 연결 · 색은 소유자|집·광장·궁전은 건설된 건물'],
 barcelona:['score coin cloth stone hand','cerda intersections passengers cobbles','교차로 배치|트램 이동','교차로 원은 시민 · 블록은 건물|선은 도로와 트램 이동 경로'],
 cm:['castles court0 court1 court2 court3 court4','discs reserve crowns','순서 원반|영지 배치','색별 수치는 가문 기사 수 · 성은 지배자|궁정은 색별 영향력 · 원반은 차례 순서'],
 tkid:['support court0 court1 court2 hand','court majorities lastPlayed','카드 사용|추종자 소집','파랑 스코틀랜드 · 빨강 웨일스 · 노랑 잉글랜드|색 큐브는 지역 세력 · 순서는 권력 투쟁'],
 sweetlands:['score wheat wood iron gold diamond','food cp ip roads hand','지형 배치|왕국 발전','육각형은 지형 · 연결선은 도로|자원 기호는 생산 보너스'],
 worldorder:['score money energy materials diplomacy army','food goods services allies hand','지역 활동|카드 사용','지역별 색과 수는 세력별 영향력|카드의 자원 기호는 비용과 효과'],
 ostia:['gold wood wheat stone permit','ships ports amphora built','항해|항구 거래','작은 점은 경유지 · 항로는 이동 경로|배는 각 항구의 선박'],
 greenwood:['score aurora energy spy strength wf','storage rescued hand team','숲 탐사|구출','연결선은 숲길 · 원은 경유지|큰 칸은 구출·타워 · 색 표식은 위치'],
 teotihuacan:['score cocoa wood stone gold pyramid','blue red green workers technologies','일꾼 이동|피라미드 건설','색 주사위는 일꾼과 힘 · 계단은 신전|중앙은 건설한 피라미드 타일'],
 johncompany:['cash power share office prize score','writer officer pensioner','지역 명령|직책 운영','탑은 지역 방어 · 선은 인접 지역|직책 연결은 회사 조직 구조'],
 kanban:['score cars parts training vouchers','books bank certificates designs','부서 배치|회의','각 방은 부서 · 칸은 시프트|차량과 색 표식은 생산·교육 진행'],
 northamericanrailways:['cash shares dividend director','share0 share1 share2 share3 share4','주식 거래|도시 매입','위쪽은 주식과 도시의 공개 열|회사 색은 주식 종류 · 금액은 회사 자금'],
 whitecastle:['score coin seal food iron pearl','stamp time courtiers warriors gardeners','다리 주사위|훈련장','다리 색은 주사위 색 · 눈은 행동값|성 안은 가신, 정원은 정원사, 훈련장은 무사'],
 marcopolo:['score coins camel pepper silk gold','contracts completed posts dice','주사위 놓기|여행','도시는 교역소 후보 · 선은 여행 경로|동전·낙타는 추가 통행 비용'],
 barrage:['score credit excavator mixer energy workers','tech fulfilled contracts','건설|발전','파란 물길은 하류 방향 · 실선은 도관|번개는 도관 생산력 · 회색은 중립'],
 manila:['cash shares remaining loans','crew port yard pirates','조력자 배치|선박 수익','선박 수치는 항해 거리 · 색은 화물|자리 숫자는 배치 비용과 조건부 수익'],
 undaunted:['score hand deck discard units suppressed','removed supply scouted','카드 사용|부대 행동','초록은 미군 · 회색은 독일군|부대 표식은 위치 · 제압 표식은 행동 제한']
};
const r4Names={score:'점수',hand:'손패',credit:'크레딧',energy:'에너지',data:'데이터',publicity:'홍보',signalToken:'신호',tech:'기술',played:'사용 카드',probes:'탐사선',leaders:'지도자',ships:'함선',modules:'모듈',moons:'위성',buildings:'건물',staff:'직원',projects:'프로젝트',goals:'목표',factories:'공장',machines:'기계',contracts:'계약',discard:'버림',specialists:'전문가',allies:'동맹',keeps:'성채',developed:'개발',power:'파워',area1:'파워Ⅰ',area2:'파워Ⅱ',area3:'파워Ⅲ',gaia:'가이아',terra:'테라포밍',nav:'항법',int:'인공지능',eco:'경제',sci:'과학',loans:'대출',warehouses:'창고',island:'섬 화물',cargo:'선적',factory:'공장 화물',harbor:'항구 화물',ornaments:'장식',house:'남은 집',square:'광장',palace:'남은 궁전',markers:'표식',builtHouses:'지은 집',cerda:'세르다',intersections:'교차로',passengers:'승객',cobbles:'자갈',castles:'성',discs:'원반',reserve:'예비 기사',crowns:'지배 가문',support:'지지 지역',court:'추종자 합',majorities:'우세 세력',lastPlayed:'최근 행동',cp:'문화',ip:'산업',roads:'도로',ports:'항구',amphora:'암포라',built:'건설',rescued:'구출',team:'구조팀',pyramid:'피라미드',blue:'파랑 신전',green:'초록 신전',red:'빨강 신전',technologies:'기술',share:'주식',office:'직책',prize:'저택 점수',writer:'서기',officer:'장교',pensioner:'연금',cars:'자동차',parts:'부품',training:'교육 합계',certificates:'인증',designs:'설계',dividend:'예상 배당',shares:'주식',director:'사장',stamp:'영향력',time:'시간',courtiers:'가신',warriors:'무사',gardeners:'정원사',completed:'완료 계약',posts:'교역소',dice:'주사위',fulfilled:'이행 계약',remaining:'조력자',crew:'선원',port:'항구',yard:'조선소',pirates:'해적',deck:'덱',units:'부대',suppressed:'제압',removed:'손실',supply:'보급',scouted:'정찰'};
const r4Sum=a=>Array.isArray(a)?a.reduce((n,x)=>n+(Number(x)||0),0):0;
function r4Label(ctx,k){
 const g=ctx.profile.id;
 if(/^court\d/.test(k))return (g==='tkid'?['스코틀랜드','웨일스','잉글랜드']:['붉은 가문','푸른 가문','초록 가문','노란 가문','분홍 가문'])[+k.at(-1)];
 if(/^share\d/.test(k))return ctx.D.companies[+k.at(-1)].name;
 if(g==='whitecastle'&&k==='stamp')return '가문 인장';if(g==='whitecastle'&&k==='time')return '영향력';if(g==='johncompany'&&k==='power')return '권력';
 if(k==='builtPalaces')return '지은 궁전';
 if(k==='ships'&&g!=='andromedasedge')return g==='galacticcruise'?'우주선':'선박';
 if(g==='marcopolo'&&k==='coins')return '동전';
 if(g==='redcathedral'&&k==='green')return '녹색 보석';
 if(g==='shackleton'&&k==='workers')return '우주인';
 if(g==='container'&&k==='machines')return '공장';
 if(g==='seti'&&k==='credit')return '크레딧';
 return r4Names[k]||ctx.profile.resourceLabels?.[k]||r3Words[k]||sixLabels[k]||'수량';
}
function r4Measure(ctx,p,i,k,visible){
 const {s,E,profile,viewer}=ctx,g=profile.id,own=i===viewer&&ctx.B.privateVisible();
 if(!own&&profile.resources.includes(k)&&!visible.includes(k))return '?';
 if(g==='shackleton'&&k==='workers')return r4Sum(p.astronauts);
 if(g==='hellas'&&k==='builtPalaces')return p.stats?.built?.palace??0;
 if(g==='gaia'&&k==='gaia')return p.data?.research?.gaia??0;
 if(k==='score')return r3PublicScore(ctx,p,i)??'?';
 if(k==='hand')return p.hand?.length??0;
 if(g==='gaia'&&k==='power')return ['area1','area2','area3'].map(n=>p.data?.power?.[n]??0).join('/');
 if(g==='gaia')return p.data?.power?.[k]??p.data?.research?.[k]??sixRes(p,k);
 if(g==='northamericanrailways'){
 if(k==='dividend')return E.money(s.companies.reduce((n,c,j)=>n+E.distribution(s,j,!!s.finalReasons.length).payouts[i],0));
 if(k==='cash')return E.money(p.cash);
 if(k==='director')return s.companies.filter(c=>c.director===i).length;
 if(k.startsWith('share')&&k!=='shares')return p.shares[+k.at(-1)];
 }
 if(g==='johncompany'&&['prize','office','writer','share','officer','pensioner'].includes(k))return s.members.filter(m=>m.owner===i&&m.loc===k).reduce((n,m)=>n+(k==='prize'?m.prize:1),0);
 if(k==='castles')return s.territories.reduce((n,t)=>n+(t.owner===i?t.castles:0),0);
 if(k==='crowns')return s.clanOwners.filter(x=>x===i).length;
 if(/^court\d/.test(k))return p.court[+k.at(-1)];
 if(k==='majorities')return p.court.filter((v,j)=>v>0&&s.players.every(x=>x.court[j]<=v)).length;
 if(k==='support')return s.regions.filter(r=>Number.isInteger(r.control)&&p.court[r.control]>0).length;
 if(k==='cargo')return p.ship.cargo.length;
 if(g==='manila'&&k==='crew')return s.boats.flatMap(x=>x.crew).filter(x=>x?.owner===i).length;
 if(g==='manila'&&['port','yard','pirates'].includes(k))return (s[k+'Workers']||s[k]||[]).flat().filter(x=>x?.owner===i).length;
 if(k==='cars')return p.garages.filter(x=>x.model!=null).length;
 if(k==='units'||k==='suppressed')return Object.values(p.units).filter(u=>u&&u.tile!=null&&(k==='units'||u.suppressed)).length;
 if(g==='hellas'&&k==='builtHouses')return p.stats?.built?.house??0;
 if(k==='workers'&&g==='teotihuacan')return p.workers.filter(w=>w.pos!=null).length;
 if(g==='whitecastle'&&['courtiers','warriors','gardeners'].includes(k))return p[k].filter(x=>x!=null).length;
 if(['shares','reserve','island','parts','training','court','ornaments'].includes(k)||k==='loans'&&Array.isArray(p.loans))return r4Sum(p[k]);
 if(g==='hellas'&&k in p.pieces)return p.pieces[k];
 if(g==='teotihuacan'&&k in p.temples)return p.temples[k];
 if(p[k]&&typeof p[k]==='object'&&!Array.isArray(p[k])&&k!=='data')return Object.keys(p[k]).length;
 return sixRes(p,k);
}
for(const [id,[strip,more,bundles,legend]] of Object.entries(r4Spec)){
 const a=tableAdapters[id];a.stripCols=strip.split(' ');a.compareRows=[...a.stripCols,...more.split(' ')];a.bundles=bundles.split('|');a.legend=legend.split('|');
}
function r4Short(s){return s.replace('플레이어 ','P').replace('사람 ','P').replace('AI ','AI')}
function r4Player(ctx,i){return i===ctx.viewer?'나':r4Short(ctx.s.players[i]?.name||'중립')}
