// Isolated lesson states. A step names a real legal action, a view, or an automatic transition.
window.JohnCompanyTutorial = (function(E){
 const D=E.D,N=D.terms;
 const names={...N,...Object.fromEntries(D.regions.map(r=>[r.id,r.name])),
   ...Object.fromEntries(D.offices.map(o=>['office-'+o.id,o.name])),
   ...Object.fromEntries(Object.values(D.laws).map(c=>[c.id,c.name])),
   ...Object.fromEntries(D.alliances.map(a=>[a.id,a.name]))};
 const word=(k)=>names[k]||k;
 function format(s){
   return s.replace(/\{([^}]+)\}(은는|이가|을를|과와|으로로)?/g,(_,k,j)=>{
     const name=word(k),end=(name.charCodeAt(name.length-1)-44032)%28;
     return name+(!j?'':j==='으로로'?(end&&end!==8?'으로':'로'):j[end?0:1]);
   });
 }
 const book={},lessons=[];
 function unit(name,refs,focus,dict,steps){
   const n=lessons.length+1,terms=[];
   for(const [k,meaning] of Object.entries(dict)){const w=word(k);terms.push(w);book[w]={n,meaning:format(meaning)}}
   lessons.push({n,title:format(name),refs,focus:format(focus),terms,steps:steps.map(x=>({...x,text:format(x.text)}))});
 }
 const go=(type,match,text,focus,roll)=>({type,match,text,focus,roll});
 const observe=(op,text)=>({op,text}),ai=(type,match,text)=>({...go(type,match,text),ai:true});
 unit('목표와 화면','1, 6','최종 승점이 가장 높은 가문이 이깁니다. 우리 가문이 쓸 수 있는 돈부터 찾으세요. ‘내 판’의 {money}과와 ‘보드’의 {balance}을를 비교해 보세요.',{
   'office-director':'회사를 대표해 무역할 곳을 늘리고 서기나 선박을 옮기는 직책입니다.',family:'내가 운영하는 집안입니다.',vp:'마지막에 가장 많이 얻은 사람이 이깁니다.',company:'모든 가문이 함께 운영합니다.',
   관구장:'회사가 맡긴 지역의 무역을 관리하는 직책입니다. 벵골 관구장은 벵골의 무역에 쓸 금액과 담당자의 순서를 정합니다.',직책:'맡은 사람이 회사 운영에 참여하는 자리입니다.',money:'나만 지출할 수 있는 돈입니다.',officeMoney:'맡은 일의 비용으로만 쓰는 돈입니다.',balance:'모든 가문의 공동 장부에 표시되는 돈입니다.'
 },[
   {view:'personal',text:'여러 {family}이가 함께 {company}을를 운영하지만 {vp}은는 각자 얻습니다. ‘내 판’을 눌러 가문 이름 바로 아래의 ‘{money}’를 확인하세요.',
    afterFocus:'#personal .stats .money',note:'가문이 개인 재산을 사면 이 금고에서 비용을 냅니다. 회사 자금은 그대로입니다.',summary:s=>['내 가문이 쓸 수 있는 돈은 '+N.money+'의 £'+s.players[0].cash+'입니다.']},
   {view:'public',text:'무역 이사는 회사가 맡긴 돈으로 무역을 준비합니다. ‘시장’에서 무역 이사의 {officeMoney}를 확인하세요.',
    afterFocus:'#company [data-office=director]',note:'무역 이사는 무역을 준비할 때 이 금고에서 비용을 냅니다. 내 돈과 별개입니다.',summary:s=>['무역 이사의 업무에만 쓸 수 있는 돈은 직책 금고의 £'+s.treasuries.director+'입니다.']},
   {view:'board',text:'‘보드’를 눌러 표 아래쪽의 ‘{balance}’을 확인하세요. ‘내 판’에서 본 {money}과와 구분해 보세요.',
    afterFocus:'#company-strip',note:'회사 자금은 직책별 금고에 나눠 주는 공동 자금입니다. 내 가문이 직접 쓸 수는 없습니다.',summary:s=>['‘내 판’의 '+N.money+' £'+s.players[0].cash+' → 내 가문이 쓰는 돈','‘보드’의 '+N.balance+' £'+s.balance+' → 회사를 운영하는 공동 자금']}
 ]);
 unit('가문 행동 ① 사업체','13','1과에서 본 가문 금고 £9 중 £2로 조선소를 삽니다. 2~4과는 한 차례에 하나만 고를 수 있는 행동을 각각 연습합니다.',{
   'office-shipping':D.offices.find(x=>x.id==='shipping').role,사업체:'운송·제조·사교 세 종류가 있습니다.',편성:'조선소의 배를 무역에 쓸 수 있도록 바다에 놓습니다. 미편성은 아직 배를 보내지 않은 상태입니다.',shipyard:'운송 사업체로 배 한 척이 딸립니다. 보너스 단계에 배가 편성돼 있으면 £1을 받습니다.',workshop:'제조 사업체입니다. 보통 라운드마다 돈을 법니다.',luxury:'사교 사업체로 2점과 창문 하나를 줍니다.',
   opportunity:'어떤 가문 행동을 골랐는지 표시합니다. 다음 라운드에 같은 행동을 고르면 최대 두 번 할 수 있습니다.',창문:'창문세가 부과되면 하나마다 £1을 냅니다.'
 },[{...go('familyAct',{kind:'shipyard'},'운송 {shipyard}은는 £2에 1표, 배가 편성돼 있어야 정기 수입 £1을 받습니다. 제조 {workshop}은는 £5에 2표와 매 라운드 £1, 사교 {luxury}은는 £4에 2점과 창문 하나를 주고 표는 없습니다. {shipyard}을를 사서 {opportunity}을를 옮겨 보세요.','[data-info=opportunity]'),
    afterView:'personal',afterFocus:'#personal section:nth-of-type(2)',note:'배를 보내는 직책은 운송 관리관입니다. 정기 수입을 받는 보너스 단계에 이 배가 미편성이면 £0, 편성돼 있으면 내 가문이 £1을 받습니다.',afterHint:'새 선박은 아직 ‘미편성’입니다. 지금은 ‘다음’을 누르세요. 선박 편성은 8과에서 연습합니다.'}]);
 unit('가문 행동 ② 서기 선발','13','이번에는 조선소 대신 서기를 선발합니다. 관구는 회사가 무역을 관리하는 구역입니다. ‘보드’의 초록색 세 칸에 관구별 서기 수와 내 서기 수가 보입니다. 선택지 위 공석 직책은 담당자가 없는 자리입니다.',{
   member:'직책이나 일자리에 보내는 내 색의 말입니다.',writer:'무역에 참여하는 가문 구성원입니다. ‘보드’에서 관구마다 전체 인원과 내 가문 인원을 볼 수 있습니다.',presidency:'회사의 무역과 행정을 나누어 맡는 단위입니다. 봄베이, 마드라스, 벵골 세 관구가 있습니다.',vacancy:'담당자가 없는 직책입니다. ‘시장’에서 빈 직책을 볼 수 있습니다. 공석이 4개 이상이면 이번 라운드에 서기를 1명 더 선발할 수 있습니다. 기회 마커가 처음부터 서기 선발에 있었다면 기본 2명에 1명을 더해 최대 3명입니다. 서기를 선발해도 공석 수는 줄지 않습니다. 한국어 규칙서 13쪽을 참고하세요.',supply:'아직 쓰지 않는 가문 구성원을 둡니다.'
 },[go('familyAct',{kind:'writer',pres:0},'서기 선발은 기본 1명입니다. 이번에는 공석 직책이 4개여서 1명을 더 선발할 수 있습니다. 총 2명 중 첫 번째로 ‘봄베이 서기 선발’을 누르세요.','[data-info=vacancies]'),
 go('familyAct',{kind:'writer',pres:1},'봄베이에 기본 1명을 보냈습니다. 같은 가문 행동에서 남은 1명은 공석 직책 4개 덕분에 추가로 선발할 수 있는 서기입니다. ‘마드라스 서기 선발’을 누르세요.','[data-sea="1"]')]);
 unit('주식 주문과 신규 주식','14','이번에는 서기 대신 주식을 주문합니다. 다른 세 가문은 행동을 마쳤습니다. 내 행동이 끝나면 회사 부채 1칸당 거래소의 가문 구성원 토큰 1개를 오른쪽부터 이사회로 옮깁니다.',{
   '주식 주문':'빈칸에 가문 구성원 토큰을 놓고 가격을 냅니다. 이사회에 옮겨져야 회사 주식이 됩니다.',exchange:'발행을 기다리는 토큰을 놓습니다. 오른쪽 주문부터 처리하며, 남은 토큰은 차례를 유지한 채 오른쪽으로 밉니다.',이사회:'이곳에 놓인 가문 구성원 토큰 1개가 해당 가문의 회사 주식 1주입니다.',share:'의장 선출과 배당금, 최종 점수에 영향을 줍니다.',debt:'신규 주식이 한 주 발행되면 부채도 한 칸 줄어듭니다.'
 },[{...go('familyAct',{kind:'share',slot:0},'‘주식 거래소 1번 칸에 주문’을 눌러 £2를 내고 내 가문 구성원 1명을 놓으세요. 회사 부채가 1칸이고 다른 주문이 없어 내 토큰이 이사회로 옮겨져 회사 주식 1주가 됩니다.','[data-info=exchange]'),
    afterView:'personal',afterFocus:'#personal .jc-shares',afterHint:'이사회로 옮긴 내 가문 구성원 토큰이 주식 1주가 됐습니다. 기회 마커는 ‘주식 주문’ 칸에 남습니다.',
    note:'기회 마커는 선택한 행동을 기억하는 표시입니다. 다음 라운드에 주식 주문을 다시 고르면 최대 두 번 주문할 수 있습니다.'}]);
 unit('고용','14~16','4과의 주식 2주를 유지하고 고용을 연습합니다. 의장 선출은 생략하고 내 가문이 의장도 맡았다고 가정합니다. 무역 이사 자리가 비어 의장이 후임자를 고릅니다. 이 자리에 오를 수 있는 사람이 후보입니다.',{
   후보:'비어 있는 직책을 맡을 자격이 있는 가문 구성원입니다.',고용:'비어 있는 직책 카드의 번호 순으로 담당자가 후보를 고릅니다.',승진:'다른 직책을 맡던 사람을 고용합니다. 원래 자리는 비게 됩니다.',족벌주의:'자기 가문을 고용하려면 다른 후보 가문의 동의가 필요합니다.',피로:'직책에 쌓인 피로 토큰 수입니다. 인력 감소 판정 때 주사위 눈에 더하므로 쌓일수록 물러날 가능성이 커집니다. 승진할 때는 기존 피로 토큰을 새 직책 카드로 옮깁니다. 피로가 추가되지는 않습니다.', 'office-chair':'회사를 대표하고 주요 직책을 고용합니다.'
 },[go('hire',{owner:0},'1과부터 내 가문이 맡은 벵골 관구장을 무역 이사로 승진시켜 서기와 선박을 어디로 옮길지 직접 결정해 봅시다. 첫 후보 ‘나’를 누르세요. 내 가문 사람을 뽑으려면 다른 후보가 있는 두 가문의 동의가 필요합니다.','[data-info=role]'),
 ai('consent',{yes:true},'벤연 가문이 동의했습니다. 아직 라킨스 가문의 동의가 남아 있어 벵골 관구장은 그대로입니다.'),
 ai('consent',{yes:true},'라킨스 가문도 동의했습니다. 내 가문 구성원이 벵골 관구장에서 무역 이사로 승진했습니다. 원래 자리인 벵골 관구장은 이제 공석입니다.')]);
 unit('의장과 자금 할당','18','5과에서 뽑은 무역 이사와 선박을 준비할 운송 관리관에게 각각 £5를 더 줄 계획입니다. 회사 자금이 £0이라고 가정합니다. 두 직책에 £5씩 주는 것은 연습 목표이며 의무는 아닙니다.',{
   특사:'무역 이사가 직책 금고의 돈으로 시도합니다. 성공하면 폐쇄된 무역 거점 한 곳을 열거나 중국과 무역을 시작할 수 있습니다.',order:'지도에서 각 지역 이름 아래에 있는 작은 칸입니다. 관구장이 무역에 성공해 여기에 서기를 놓으면 회사가 표시 금액을 받습니다.', '부채 조달':'회사 부채 트랙의 숫자를 1 높이고 회사 자금 £5를 받습니다. 회사는 나중에 부채 수치만큼 경비를 냅니다.', '자금 할당':'회사 자금을 직책 금고에 나눕니다.'
 },[go('borrow',{},'회사 자금이 £0입니다. ‘부채 1 추가’를 누르세요. 부채 트랙에서 한 칸 이동은 0에서 1로 올린다는 뜻입니다. 회사가 £5를 빌립니다.','#company-strip'),
 go('borrow',{},'£10이 필요한데 회사에 £5만 있습니다. 한 번 더 빌리세요. 부채는 1에서 2로 오릅니다. 이 단계의 네 번째 대출부터는 매번 회사 주식 과반의 동의가 필요합니다.'),
 go('allocation',{},'목표액 £10을 마련했습니다. 더 빌리면 나중에 회사가 지불할 돈도 늘어납니다. ‘회사 자금 할당 시작’을 눌러 전액을 직책 금고로 나누세요.'),
 go('allocate',{office:'director',amount:5},'회사 자금에서 £5를 꺼내 무역 이사의 직책 금고에 넣으세요. 무역 이사가 나중에 특사를 보내 닫힌 무역 거점을 열 때 쓸 돈입니다.'),
 go('allocate',{office:'shipping',amount:5},'배가 있어야 무역할 수 있습니다. 남은 £5는 선박을 편성할 운송 관리관의 직책 금고에 넣으세요.')]);
 unit('판정과 특사','17~18','지도 왼쪽 가운데 봄베이를 보세요. 지역 이름 아래 작은 칸이 무역 거점입니다. 가운데 B1은 × 표시가 있어 폐쇄 상태입니다. 지금은 그곳에서 무역할 수 없습니다.',{
   판정:'굴린 주사위 중 가장 작은 눈을 봅니다.',성공:'최저 눈이 1~2입니다.',실패:'최저 눈이 3~4입니다. 자원이 남으면 재시도할 수 있습니다.',대실패:'최저 눈이 5~6이면 직책을 잃습니다.',폐쇄:'× 표시가 있는 무역 거점입니다. 이곳에서 무역할 수 없습니다.',개방:'×를 지워 무역할 수 있게 합니다. 돈은 나중에 관구장이 무역에 성공해 서기를 놓을 때 받습니다.'
 },[go('envoyRoll',{amount:2},'봄베이 B1을 열기 위해 무역 이사 금고에서 £2를 냅니다. £1당 주사위 1개를 굴립니다. 가장 작은 눈이 1이나 2면 성공합니다.','[data-info=treasury]','success'),
 go('openOrder',{order:'B1'},'지도 왼쪽 가운데 {bombay}에서 ‘B1 ×’를 누르세요. 폐쇄된 무역 거점을 열어 나중에 이곳에서 무역할 수 있게 합니다.','[data-order=B1]'),
 go('directorTransfer',{},'B1을 열었으니 특사를 더 보내지 않고 남은 돈을 아낍니다. ‘특사 마치기’를 눌러 무역 이사의 다음 업무를 시작하세요.'),
 go('transferWriter',{to:1,owner:0},'내 서기를 {bombay}에서 {madras}로 옮겨 보세요. 옮기면 {madras}에서 내 서기가 무역에 참여할 수 있지만, {bombay}에는 서기가 남지 않습니다.','[data-sea="1"]')]);
 unit('운송 관리관','19','이번 예시에서 내 가문은 조선소를 소유하고 운송 관리관도 맡았습니다. 편성은 조선소에 있는 배를 해양 구역에 놓아 무역에 쓸 수 있게 하는 일입니다.',{
   '조선소 보유자':'조선소를 소유한 가문입니다. 배를 편성해도 조선소 보유자는 바뀌지 않습니다.',sea:'관구가 무역에 쓸 배를 두는 바다입니다. 서쪽은 봄베이, 남쪽은 마드라스, 동쪽은 벵골 관구가 이용합니다.','추가 선박':'이번 라운드만 쓰는 임대 선박입니다.', '회사 선박':'회사가 구매하거나 건조하며 폭풍 피해를 입지 않습니다.'
 },[go('fitShip',{sea:0},'내 조선소의 배를 서쪽 해양 구역에 편성하세요. 운송 관리관이 회사를 대표해 결정하므로 다른 가문의 배를 골라도 그 가문의 동의를 받을 필요가 없습니다.','[data-sea="0"]'),
 go('leaseShip',{sea:0},'금고가 £2 이하라 이제 마쳐도 됩니다. 이번에는 서쪽에서 무역할 곳을 하나 더 늘리려고 남은 £2로 추가 선박을 빌려 보세요. 이 배는 라운드가 끝나면 돌려줍니다.')]);
 unit('관구 운영과 무역','20~21','새 예시입니다. 봄베이 관구에 서기 2명과 서쪽 선박 2척이 있어 두 곳까지 무역할 수 있습니다. 지도에서 봄베이 B2와 바로 아래 마이소르 Y0을 찾아보세요.',{
   '기반 지역':'다른 관구장이 무역하지 못하는 지역입니다.',모항:'이 관구의 무역이 시작되는 거점입니다.',해결:'무역 거점의 가치를 회사 자금에 더합니다.', '서기 보너스':'거점에 놓은 서기 한 명당 보통 £1입니다.'
 },[go('startTrade',{},'봄베이 관구장으로 무역을 시작하세요. 무역 거점에 서기를 놓고 회사가 수익을 받는 것을 ‘해결’이라고 부릅니다.'),
 go('declare',{length:2},'출발 지역인 {bombay}과와 이웃한 {mysore}을를 고르세요. 두 곳에서 무역하면 회사가 £4와 £3을 받을 수 있지만, 지역을 하나 늘려 주사위 1개를 덜 굴립니다.','[data-info=penalty]'),
 go('tradeRoll',{amount:3},'봄베이 관구장 금고에서 £3을 쓰세요. 기본 3개에서 추가 지역 때문에 1개를 빼고 주사위 2개로 성공 여부를 정합니다.',null,'success'),
 go('fillOrder',{order:'B2'},'봄베이 오른쪽 B2가 모항입니다. 무역을 시작할 이 거점을 누른 뒤 서기를 고르세요.','[data-order=B2]'),
 go('placeWriter',{owner:0},'내 서기를 B2에 놓으세요. £4는 회사가 받고, 내 가문은 무역을 마칠 때 서기 몫으로 £1을 받습니다.'),
 go('fillOrder',{order:'Y0'},'{mysore} 왼쪽 Y0을 누르세요. 두 번째 선박으로 이곳까지 무역을 이어 갑니다.','[data-order=Y0]'),
 go('placeWriter',{owner:1},'남은 AI 1의 서기를 Y0에 놓으세요. 내 가문은 관구장 몫 £2와 내 서기 몫 £1을, AI 1은 서기 몫 £1을 받습니다.')]);
 unit('사령관과 배치하기','22~23','내 가문이 맡은 직책 중 이번에 쓸 자리는 봄베이 사령관입니다. 지도에서 지역의 방어력을 나타내는 ‘타워’를 보세요. 우리 전력에서 상대 전력을 빼면 판정에 쓸 주사위 수가 됩니다.',{
   commander:'관구의 군대를 담당합니다.',officer:'배치에 참여하면 전력 1을 더하며 손실 판정을 합니다.', '현지 동맹':'관구장의 돈으로 이번 라운드에 매수합니다.',배치하기:'목표를 정하고 쓸 전력을 선택해 판정합니다.',약탈금:'성공하면 사령관부터 순서대로 나눕니다.',트로피:'제거한 타워 층수만큼 받습니다.', '회사 지배 지역':'회사가 운영하는 지역입니다.',전력:'판정에 쓸 주사위 수를 결정합니다.',제국:'수도와 종속 지역의 전력이 합쳐집니다.'
 },[go('buyAlliance',{alliance:'sikhs'},'내 장교의 전력 1만으로는 봄베이의 타워 1을 넘지 못합니다. {sikhs}의 전력 2를 빌리도록 봄베이 관구장에게 £3 지출을 요청하세요.','[data-sea="0"]'),
 ai('allianceConsent',{yes:true},'봄베이 관구장이 동의해 그 직책 금고에서 £3을 냈습니다. 이번 라운드에 시크 연맹을 선택할 수 있습니다.'),
 go('deploy',{region:'bombay'},'{bombay}을를 선택합니다. 목표와 같은 제국의 타워를 합한 만큼 주사위가 줄어듭니다.','[data-region=bombay]'),
 go('selectUnit',{kindOf:'officer'},'장교 한 명을 고릅니다. 배치 후에는 참여한 장교마다 손실 판정을 해 6이 나오면 잃습니다.'),
 go('selectUnit',{unit:'sikhs'},'현지 동맹도 고릅니다. 이 동맹은 손실 판정을 하지 않습니다.'),
 go('deployRoll',{},'장교 1과 동맹 2를 합한 전력 3에서 타워 1을 빼면 주사위는 2개입니다. 배치를 확정하고 성공하면 약탈금과 트로피를 확인하세요.',null,'success')]);
 unit('총독과 행정','24','회사가 봄베이를 지배해 내가 총독을 맡았습니다. 행정은 세금 등을 결정하는 일입니다. 무리하게 반복하면 주민의 불만이 늘어 반란 위험이 커집니다.',{
   총독:'회사 지배 지역의 행정을 맡습니다.',행정:'주사위 저장고로 판정해 세금 징수 등을 합니다.', '주사위 저장고':'행정 판정마다 한 개씩 줄어듭니다.',불만:'회사 지배 지역에 쌓여 반란 위험을 키웁니다.'
 },[go('administer',{},'선택지 위 ‘주사위 저장고’는 지금 굴릴 수 있는 개수입니다. 3개로 행정을 시도하세요. 성공하면 내 가문이 £1을 받고 세금 등을 정할 수 있습니다.','[data-info=gov]','success'),
 go('governorTax',{to:'balance'},'세금을 징수해 회사 자금을 늘립니다. 같은 라운드 두 번째 징수부터 불만이 쌓입니다.'),
 go('administer',{},'한 번 더 시도하세요. 주사위가 3개에서 2개로 줄었습니다. 이번에는 실패해도 불만이 1 늘어납니다. 실제로는 여기서 멈출 수도 있습니다.','[data-info=gov]','failure')]);
 unit('보너스와 수익','27','8과에서 편성한 배처럼 바다에 나가 있는 배는 조선소에 수입을 주지만 회사에는 비용입니다. 각 가문이 받는 돈과 회사에서 나가는 돈을 구별해 보세요.',{
   보너스:'편성된 조선소와 작업장마다 받는 정기 수입 등이 있습니다.',경비:'부채·연대·장교·선박에 드는 비용입니다.', '긴급 대출':'경비가 부족하면 £5 단위로 빌립니다. 잔액은 0이 됩니다.',기대치:'현재 평판에 따라 요구되는 회사 자금입니다.',reputation:'왼쪽 끝에 닿으면 회사가 파산합니다.',배당금:'한 번 지급할 때 회사 주식마다 £1씩 줍니다.'
 },[observe('bonusesStart','가문은 편성된 선박이 있는 조선소와 작업장마다 £1을 받습니다. 회사는 경비 £6을 냅니다. 남은 회사 자금이 기대치 £10보다 적으면 평판이 내려갑니다.'),
 go('dividends',{rounds:1},'배당금은 회사가 주주에게 나눠 주는 돈입니다. 1회 지급하면 1주당 £1입니다. 전체 6주라 회사는 £6을 쓰고, 의장 자리까지 2주인 내 가문은 £2를 받습니다.','#company-strip')]);
 unit('인도 이벤트','28~33','무역에 쓰던 배와 거점이 다음에도 멀쩡하다는 보장은 없습니다. 지도에서 마이소르의 Y0과 다음 사건의 방향을 표시하는 코끼리 화살표를 보세요.',{
   폭풍:'주사위로 피해를 받을 해양 구역과 이벤트 수를 정합니다.',손상:'손상된 선박이 다시 손상되면 침몰합니다.', '인도 이벤트':'인도 지역에서 일어나는 변화입니다.',코끼리:'꼬리에서 머리 쪽으로 사건이 진행됩니다.',반란:'종속 지역이나 회사 지배 지역이 저항합니다.',침공:'다른 지역에 대한 공격입니다.', '연쇄 작용':'더 닫을 곳이 없으면 연결된 이웃 거점까지 닫힐 수 있습니다.'
 },[observe('eventsStart','폭풍 주사위를 굴리면 어느 바다의 배가 위험한지, 사건이 몇 번 일어날지 정해집니다. 결과에서 서쪽 선박의 손상과 Y0의 폐쇄를 확인하세요.')]);
 unit('의회 소집','34~36','이번에는 총리로서 내 작업장에 유리한 법을 제안합니다. 지지도는 법안의 시작값에 찬성표를 더하고 반대표를 뺀 수입니다. 최종 0 이상이면 통과합니다.',{
   총리:'법을 제안하고 투표를 시작합니다.',법:'통과하면 즉시 또는 지속 효과를 냅니다.',딜레마:'공개하면 반드시 선택하는 법입니다.', '총리 다이얼':'선택한 방향에서 법의 아이콘과 처음 맞는 칸으로 움직입니다.', '정책 트랙':'세금·보너스·권력의 영향을 정합니다.',투표:'가문 금고의 돈이나 사업체의 표를 씁니다.',반대파:'한 번 반대하면 그 법에 다시 찬성할 수 없습니다.', '통과한 법':'총리가 얻는 토큰으로 권력 점수에 반영됩니다.'
 },[go('drawLaw',{},'총리가 법을 한 장 공개합니다. 최대 세 장까지 볼 수 있지만 딜레마는 바로 선택합니다.'),
 go('chooseLaw',{law:'calico'},'{calico}을를 고르세요. 지지도 1에서 시작하며, 통과하면 제조 사업체인 내 작업장 덕분에 법의 즉시 효과로 £2를 받습니다.'),
 go('choosePolicy',{policy:2},'시계 방향을 고르세요. 총리 다이얼이 처음 만나는 제조 칸에 멈춥니다. 법이 통과하면 법 자체의 £2와 별도로 정책 보너스 £1을 받습니다.'),
 go('castVote',{support:true,cashVotes:2},'반대표가 나와도 통과될 가능성을 높이려 합니다. ＋를 두 번 눌러 가문 금고에서 £2를 쓰고 찬성 2표를 보태세요. 지지도는 1에서 3으로 오릅니다.'),
 ai('votePass',{},'다음 가문이 돈을 아껴 지지도가 그대로입니다.'),
 ai('votePass',{},'이 가문도 표를 쓰지 않아 통과 가능성이 유지됩니다.'),
 ai('votePass',{},'마지막 가문이 넘겼습니다. 이제 내가 개표할 수 있습니다.'),
 go('resolveVote',{},'지지도가 0 이상이면 통과합니다. 정책 보너스와 법의 즉시 효과를 각각 확인하세요.','[data-info=support]')]);
 unit('유지와 다음 사교 시즌','11~12, 36','직책에서 물러난 사람은 연금 수령자가 됩니다. 새 라운드의 사교 시즌에 가문 금고에서 돈을 내고 이 사람을 은퇴시키면 승점을 얻습니다.',{
   '유지 비용':'은퇴 보상을 유지하기 위해 매 라운드 지불합니다.', '인력 감소':'주사위에 피로를 더해 5 이상이면 은퇴합니다. 의장은 1을 더합니다.',pensioner:'직책에서 물러나 은퇴 보상을 기다립니다.',은퇴:'비용을 내고 연금 수령자를 은퇴 보상에 놓습니다.',prize:'비용·승점·유지 비용·창문이 다릅니다.', '명성 카드':'은퇴에 많이 쓴 가문부터 명성 카드를 고릅니다. 첫 카드 ‘에스터 서머슨’은 승점 2점을 주지만 모략 카드를 보유하지 못하게 합니다.',배우자:'은퇴 할인을 주거나 가문에 제약을 둡니다.', '모략 카드':'숨겨 두었다가 조건에 맞으면 한 번 사용합니다.'
 },[go('upkeep',{},'기존 은퇴 보상 2점을 지키기 위해 £1을 내세요. 다음 라운드에는 직책마다 주사위 눈과 피로를 더합니다. 합이 5 이상이면 그 자리에서 물러납니다.'),
 go('retire',{prize:1},'벵골 관구장은 주사위 2에 피로 4를 더해 6이므로 물러났습니다. 가문 금고에서 £4를 내고 2점 은퇴 보상을 고르세요. 다음 유지 비용은 £1입니다.','[data-info=ranking]'),
 go('prestige',{slot:0,discard:false},'은퇴 지출이 많은 가문부터 명성 카드를 고릅니다. 동률이면 창문 수와 총리부터의 순서로 정합니다. 첫 카드를 받으세요.')]);
 unit('협상과 계약 증서','8','협상은 여러 단계에서 할 수 있습니다. 다음 의장 선거에서 AI 1의 지지를 얻으려 합니다. 말로 한 약속과 나중에 청구할 수 있는 계약 증서를 구별하세요.',{
   협상:'돈이나 양도 가능한 자산을 주고받습니다.', '계약 증서':'정해진 조건을 청구할 수 있으며 이행 후 원래 가문에 돌아갑니다.', '즉시 이전':'수락하면 자산을 바로 옮깁니다. 이전해도 같은 라운드에 두 번 활성화할 수 없습니다.'
 },[{deal:true,text:'협상에서 £1과 계약 증서 한 장을 건네고 지지를 요청합니다. 협상이 성사되면 돈과 계약 증서는 즉시 상대에게 넘어갑니다. 앞으로 나를 지지하겠다는 말은 강제할 수 없습니다.'},
 ai('dealAccept',{yes:true},'AI 1이 제안을 받아 £1과 증서를 받았습니다. AI 1은 나중에 내 가문에 족벌주의 동의를 요구할 수 있습니다. 선거에서 나를 지지할지는 여전히 AI 1이 정합니다.')]);
 unit('게임 종료와 최종 점수','9','1710년 시나리오의 5라운드가 끝났고 회사가 존속했습니다. 평판이 0이 되면 더 일찍 파산합니다. 결과표에서 내 가문의 점수가 어디서 나왔는지 찾아보세요.',{
   '권력 점수':'사업체와 주식, 총리와 법, 카드와 트로피에서 얻습니다.', '권력 보상':'권력 1·2위가 받는 승점입니다. 공동 1위는 각각 2위 점수를 받습니다.', '회사 파산':'주식은 원칙적으로 감점이고 작업장마다 1점을 받습니다. 파산 카드에 따라 달라집니다.'
 },[{result:true,text:'내 가문은 기본 0점에 권력 보상 5점과 회사 주식 1점을 더해 6점입니다. 동점이면 창문이 많은 가문이, 그래도 같으면 총리부터 시계 방향으로 앞선 가문이 이깁니다.'}]);

 // State the decision before showing its mechanics. Each closing line leads into the next lesson.
 // A self-contained introduction, before any in-game input. Examples use the 1710 practice scenario.
 const introduction=[
   {title:'우리 가문은 왜 회사를 돕나요?',lead:'여러 가문이 영국 동인도회사를 함께 운영합니다. 마지막에는 승점이 가장 높은 가문이 이깁니다.',
    rows:[
      ['나의 역할','나는 한 가문을 이끕니다. 가문 구성원을 회사에 보내 일을 맡기고, 그 사람이 번 돈을 가문을 위해 씁니다.'],
      ['함께하는 이유','무역하려면 선박과 서기가 필요합니다. 다른 가문이 배를 마련하고 내 서기를 써 주면 회사도 벌고 내 가문도 보너스를 받습니다.'],
      ['경쟁하는 이유','누구의 서기를 쓸지, 누구를 승진시킬지에 따라 혜택을 받는 가문이 달라집니다. 그래서 다른 가문과 협상합니다.']
    ],tip:'내 목표는 가문의 승점입니다. 가문 금고에 남은 돈이 그대로 점수가 되지는 않습니다.'},
   {title:'누구의 돈으로 무슨 일을 하나요?',lead:'직책은 회사에서 맡은 일입니다. 한 가문이 여러 직책을 맡아도 돈은 용도별로 분리합니다.',
    rows:[
      ['가문 금고','내 돈입니다. 조선소 같은 사업체를 사고, 회사에서 물러난 사람을 은퇴시킬 때 씁니다.'],
      ['회사 자금','무역 수익이 쌓이는 공동 자금입니다. 회사를 대표하는 의장이 업무별로 나누고 회사 경비도 여기서 냅니다.'],
      ['직책 금고','그 일을 맡은 사람이 업무에만 쓸 수 있습니다. 예를 들어 운송 관리관이 배를 바다로 보낼 때는 이 직책의 금고에서 냅니다.']
    ],tip:'회사 자금 £5를 무역 이사에게 할당하면 회사 자금은 £5 줄고 무역 이사 금고는 £5 늘어납니다. 내 돈은 그대로입니다.'},
   {title:'지도에서 무역할 곳 찾기',lead:'‘보드’의 지도에서 지역을 찾으세요. 아래는 왼쪽 가운데에 있는 봄베이의 예입니다.',
    map:true,rows:[
      ['무역 거점','지역 안의 작은 칸입니다. B1 같은 기호는 위치를 찾는 이름입니다. ×는 폐쇄되어 무역할 수 없다는 뜻입니다.'],
      ['관구와 관구장','회사는 무역을 봄베이, 마드라스, 벵골 세 관구로 나눠 관리합니다. 각 관구장이 자기 관구의 무역을 결정합니다.'],
      ['선박과 서기','배 한 척으로 한 곳을 이용합니다. 관구장이 무역에 성공하고 서기를 놓으면 회사가 그 칸에 적힌 금액을 받습니다.']
    ],tip:'예를 들어 B2에 서기를 놓으면 회사가 £4를 받습니다. 서기를 보낸 가문의 보너스는 따로 계산합니다.'},
   {title:'한 라운드는 어떻게 흐르나요?',lead:'라운드는 아래 절차를 한 번 도는 단위입니다. 단계는 그중 지금 하는 일이고, 차례는 지금 결정할 사람을 뜻합니다.',
    rows:[
      ['① 사교 시즌','직책에서 물러날 사람을 판정하고 은퇴 보상을 삽니다. 첫 라운드는 이 단계를 건너뜁니다.'],
      ['② 가문과 고용','가문마다 사업체 구매, 서기 선발 등 한 가지 행동을 고릅니다. 이후 빈 직책에 사람을 뽑습니다.'],
      ['③ 회사 운영','의장이 돈을 나눕니다. 각 직책을 맡은 가문이 차례로 무역을 준비하고 각 관구가 무역과 행정을 처리합니다.'],
      ['④ 보너스와 수익','가문은 사업체 수입을 받습니다. 회사는 경비를 내고, 남은 돈을 주주에게 나눌 수 있습니다.'],
      ['⑤ 인도 이벤트와 의회 소집','사건이 지도 상황을 바꿉니다. 의회에서는 법안을 놓고 투표합니다.'],
      ['⑥ 유지 및 재정비','은퇴 보상을 유지할 돈을 내고 다음 라운드를 준비합니다.']
    ],tip:'1710년 시나리오의 흐름입니다. 다른 시나리오에서 무역 독점이 해제되면 가문 단계 뒤에 별도 무역 회사인 상회를 운영합니다.'},
   {title:'어디서 승점을 얻나요?',lead:'가문 금고에 들어온 돈을 어떻게 쓸지, 회사에 얼마나 투자할지 결정하세요.',
    rows:[
      ['은퇴 보상','회사에서 물러난 사람을 연금 수령자라고 부릅니다. 가문이 돈을 내고 이 사람을 은퇴시키면 승점을 얻습니다. 이후 유지 비용도 남겨 두세요.'],
      ['사업체와 카드','사치품 한 장은 2점입니다. 일부 명성 카드에도 승점이 있습니다. 조선소와 작업장은 돈을 버는 데 유용합니다.'],
      ['권력 보상','사업체, 주식, 총리 직책 등은 권력 점수에 영향을 줍니다. 마지막에 권력 순위 1·2위에 따라 승점을 받습니다.'],
      ['회사 주식','회사가 살아남으면 주식마다 승점을 받습니다. 파산하면 원칙적으로 주식만큼 점수를 잃고 작업장마다 1점을 얻습니다. 파산 카드가 결과를 바꿀 수 있습니다.']
    ],tip:'15과에서는 £4를 내고 은퇴 보상 2점을 얻습니다. 회사가 번 돈을 내 가문의 돈으로 바꿔 둘 이유입니다.'},
   {title:'언제 끝나고 누가 이기나요?',lead:'이 연습의 배경인 1710년 시나리오는 5라운드가 끝나면 최종 점수를 계산합니다.',
    rows:[
      ['먼저 끝나는 경우','회사 평판은 회사에 대한 신뢰를 나타냅니다. 마커가 가장 왼쪽인 0에 닿으면 회사가 파산해 남은 라운드를 진행하지 않습니다.'],
      ['승리와 동점','최종 승점이 가장 높은 가문이 이깁니다. 동점이면 창문 아이콘이 많은 가문, 그래도 같으면 총리부터 시계 방향으로 앞선 가문이 이깁니다.'],
      ['화면 읽기','‘보드’에는 지도와 회사 자금, ‘내 판’에는 내 재산과 직책, ‘시장’에는 직책별 금고가 있습니다. ‘상대’에서 다른 가문의 재산을 봅니다.'],
      ['실습 방법','먼저 각 과의 목표와 예시를 읽으세요. ‘시작’을 누른 뒤 노란색으로 강조된 곳을 선택합니다. ‘이전’으로 다시 해 보고 밑줄 친 용어로 뜻을 확인할 수 있습니다.']
    ],tip:'17과는 한 판에서 일어날 수 있는 여러 상황을 나눠 연습합니다. 과마다 상황이 바뀔 수 있고 일반 게임 저장은 유지됩니다.'}
 ];
 const route=[
   ['가문의 목표', '내 돈과 회사 돈을 구별해야 내 가문이 쓸 수 있는 금액을 알 수 있습니다.',
    '내 돈은 £9입니다. 다음 세 과에서는 같은 돈과 사람으로 할 수 있는 가문 행동 세 가지를 비교합니다.'],
   ['가문 행동 1/3', '조선소를 사서 보너스 단계마다 선박 수입을 노립니다.',
    '배가 미편성이면 조선소 수입은 £0입니다. 3과는 구매 전으로 돌아가 돈을 쓰지 않고 서기를 선발해 봅니다.'],
   ['가문 행동 2/3', '서기가 무역 거점에 배치되면 내 가문이 보너스를 받을 수 있습니다.',
    '서기를 선발하면 무역에 참여할 기회가 늘어납니다. 4과에서는 같은 차례에 주식을 주문했다면 어떻게 될지 봅니다.'],
   ['가문 행동 3/3', '회사 주식을 늘리면 배당을 받을 수 있고 의장 선출 때 내 표가 늘어납니다.',
    '내 회사 주식은 2주입니다. 이것만으로 의장이 되지는 않습니다. 5과에서는 의장이 된 상황을 가정하고 후임자를 고릅니다.'],
   ['고용', '내 가문이 무역 이사를 맡으면 선박과 서기를 옮겨 무역을 준비할 수 있습니다.',
    '무역 이사를 맡는 대신 벵골 관구장 자리가 비었습니다. 6과에서는 의장이 직책에 자금을 나눠 주고, 7과에서는 무역 이사가 그 돈을 씁니다.'],
   ['의장', '무역을 준비할 회사 자금 £10을 마련하고 두 직책에 나눠 줍니다.', '회사 부채는 2입니다. 무역 이사는 기존 £3에 £5를 받아 금고에 £8이 있습니다. 7과에서 이 돈으로 특사를 보냅니다.'],
   ['무역 이사', '6과에서 마련한 £8 중 일부를 써서 봄베이에서 무역할 곳을 늘립니다.', '무역 거점을 열어도 서기와 선박이 있어야 수익을 얻습니다. 8과에서는 별도 예시로 선박을 준비합니다.'],
   ['운송 관리관', '2과의 조선소처럼 미편성인 배를 무역에 쓸 수 있게 만듭니다.', '편성한 배는 회사의 무역과 조선소 보유자의 수입에 모두 도움이 됩니다. 다음 과에서는 서기와 선박이 각각 2명과 2척인 별도 상황을 살펴봅니다.'],
   ['관구장', '선박과 서기를 함께 써서 회사 수익과 가문 보너스를 얻습니다.', '두 거점에서 회사는 £7을 벌었습니다. 내 가문은 관구장과 서기 몫을 합해 £3을 받았습니다. 다음 과에서는 사령관의 역할을 봅니다.'],
   ['사령관', '배치에 필요한 전력과 장교를 잃을 위험을 비교합니다.', '회사가 봄베이를 지배하게 됐고 봄베이 총독 자리가 생겼습니다. 11과에서는 그 자리를 내가 맡았다고 가정합니다.'],
   ['총독', '회사의 세금 수입을 늘리면 지역의 불만이 어떻게 바뀌는지 봅니다.', '회사 자금은 £2 늘었지만 재시도에 실패해 불만도 1 늘었습니다. 다음 과에서는 회사가 번 돈을 어디에 쓰는지 봅니다.'],
   ['수익', '회사에 남길 돈과 가문에 줄 배당금을 비교합니다.', '배당으로 내 가문은 £2를 받았고 회사는 £6을 썼습니다. 이어서 자동으로 일어난 폭풍과 사건은 13과에서 따로 살펴봅니다.'],
   ['인도 이벤트', '폭풍과 코끼리의 이동이 바꾼 무역 조건을 확인합니다.', '서쪽 배가 손상되고 마이소르 Y0이 닫혔습니다. 다음 무역 전에 사용할 수 있는 거점과 배를 다시 살펴야 합니다.'],
   ['총리', '법안과 정책이 내 사업체에 미칠 영향을 보고 투표합니다.', '찬성에 £2를 쓰고 법과 정책에서 £3을 받았습니다. 통과한 법 토큰도 얻었습니다. 다음 라운드에는 직책에서 물러나는 사람이 생길 수 있습니다.'],
   ['은퇴', '가문 금고의 돈을 승점으로 바꾸고 다음 유지 비용을 따져 봅니다.', '기존 보상 2점, 새 보상 2점, 카드 2점을 합쳐 6점입니다. 다음 과에서는 다른 가문과 거래할 때 지켜야 하는 약속을 구별합니다.'],
   ['협상', '지금 건넨 재산과 나중에 지키기로 한 약속을 구별합니다.', '£1과 증서는 즉시 넘어갔지만 지지표는 아직 얻지 못했습니다. 이제 한 판이 끝났을 때 승자를 가리는 방법을 봅니다.'],
   ['최종 승점', '가문별 승점을 비교하고 회사의 존속 여부가 주식 가치에 미치는 영향을 봅니다.', '이 판에서는 내 가문이 6점으로 이겼습니다. 실제 게임에서는 누구에게 수입이 생기고 그 돈을 어떻게 승점으로 바꿀지 생각하며 선택하세요.']
 ];
 function setup(n){
   // Lessons 2–4 compare alternative family actions. Carry the actual order from 4 into 5.
   const carry=n>=5&&n<=7;
   const s=carry?lessons[n-2].steps.reduce(play,setup(n-1)):E.newGame({scenario:'1710',players:4,humans:1,seed:'guide'});
   const free=p=>s.members.find(m=>m.owner===p&&m.loc==='supply');
   const post=(id,p=0)=>{E.vacate(s,id);E.fillOffice(s,id,free(p).id)};
   const add=(loc,extra,p=0)=>E.moveMember(s,free(p),loc,extra);
   const family={op:'family',actor:0,action:null,left:1,taken:[]};
   // Remove the random starting intrigue so its optional timing never interrupts a lesson.
   for(const c of s.cards.filter(x=>x.owner!==null)){c.owner=null;s.prestigeDeck.push(c.id)}
   if(!carry)s.players[0].cash=9;
   s.pm=0;s.q=[family];s.prompt=null;s.rng=94;s.log=[];
   const company=(op,props={})=>{s.phase='company';s.q=[{op,actor:0,...props}]};
   switch(n){
    case 2:s.q.push({...family,actor:1});break;
    case 3:s.q.push({...family,actor:1});for(const id of ['pres1','military','director','shipping'])E.vacate(s,id);break;
    case 4:s.debt=1;s.q.push({op:'sharesCreate'});break;
    case 5:
      // A chair election is assumed here. The chair token still counts as one of the two shares (p.15).
      E.vacate(s,'chair');E.fillOffice(s,'chair',E.shares(s,0)[0].id);E.vacate(s,'director');E.vacate(s,'military');E.office(s,'pres2').fatigue=1;
      s.phase='hiring';s.q=[{op:'hire',actor:0,office:'director'},family];break;
    case 6:s.balance=0;company('chair',{stage:'borrow',borrowed:0});break;
    case 7:company('director',{stage:'envoy',transfers:0});break;
    case 8:post('shipping');E.takeAsset(s,0,'shipyard');s.treasuries.shipping=5;company('shipping');break;
    case 9:post('pres0');s.ships.find(x=>x.sea===1).sea=0;add('writer',{pres:0},1);company('presidency',{pres:0});break;
    case 10:add('officer',{pres:0,exhausted:false});s.regions.find(r=>r.id==='bombay').tower=1;company('commander',{pres:0});break;
    case 11:Object.assign(s.regions.find(r=>r.id==='bombay'),{pres:0,loot:false,tower:0});
      s.orders.find(o=>o.id==='B1').closed=false;post('gov-bombay');s.rng=869;
      company('governor',{office:'gov-bombay',pool:3,previousSuccess:true,taxCount:0});break;
    case 12:case 13:
      post('chair');E.takeAsset(s,0,'workshop');s.balance=24;s.phase='revenue';
      s.q=[{op:'dividends',actor:0,expectations:D.expectations[s.standing]}];
      if(n===12){s.phase='company';s.q=[{op:'shipping',actor:1}];s.treasuries.shipping=0}
      else {
        s.rng=5426;
        const ids=['event1','event16','event2'];s.eventDeck=ids.concat(s.eventDeck.filter(id=>!ids.includes(id)));
        const m=s.members.find(x=>x.loc==='writer'&&x.pres===1);
        E.moveMember(s,m,'order',{pres:1,order:'Y0'});Object.assign(s.orders.find(o=>o.id==='Y0'),{writer:m.id,filled:['company0']});
      }break;
    case 14:s.phase='parliament';s.lawDeck=['calico',...s.lawDeck.filter(id=>id!=='calico')];
      E.takeAsset(s,0,'workshop');s.q=[{op:'lawDraw',actor:0,drawn:[]}];break;
    case 15:s.phase='upkeep';post('chair');E.office(s,'pres2').fatigue=4;
      add('prize',{prize:1});s.rng=396;s.q=[{op:'upkeepStart'}];break;
    case 17:s.turn=s.endTurn;s.rng=396;s.q=[];E.beginFinal(s);break;
   }
   E.advance(s);E.updateScores(s);
   return s;
 }
 function match(a,step,s){
   return a.type===step.type&&Object.entries(step.match).every(([k,v])=>{
     if(k==='owner')return E.member(s,a.piece)?.owner===v;
     if(k==='length')return a.regions?.length===v;
     if(k==='kindOf')return E.army(s,s.q[0].pres).find(u=>u.id===a.unit)?.kind===v;
     return a[k]===v;
   });
 }
 function choice(s,step){return step.type?E.legalActions(s).find(a=>match(a,step,s)):null}
 function play(s,step){
   if(step.deal)return E.offer(s,{to:1,give:{cash:1,items:['promise0-nepotism']},take:{cash:0,items:[]}});
   if(step.op){
     const next=E.copy(s);next.q=[{op:step.op}];E.advance(next);E.updateScores(next);return next;
   }
   if(!step.type)return E.copy(s);
   const a=choice(s,step);if(!a)throw Error('연습 선택 누락 '+step.type);
   return E.act(s,a);
 }
 function opportunityName(kind){
   const action={writer:'서기 선발',officer:'장교 선발',workshop:'작업장 구매',shipyard:'조선소 구매',luxury:'사치품 구매',share:'주식 주문'}[kind];
   return action?action+' 칸':kind==='removed'?'제거됨':'미배치';
 }
 function writerFeedback(prev,current,pres){
   const count=s=>s.members.filter(m=>m.loc==='writer'&&m.pres===pres);
   const openings=s=>s.offices.filter(o=>o.active&&!o.member).length;
   const assigned=s=>count(s).filter(m=>m.owner===0).length;
   return D.presidencies[pres].name+' 서기 '+count(prev).length+'명 → '+count(current).length+'명 (내 서기 '+assigned(prev)+'명 → '+assigned(current)+'명). '+
     '공석 직책 '+openings(prev)+'개 → '+openings(current)+'개. '+(prev.q[0].action==='writer'?'기본 1명과 추가 1명을 모두 보냈습니다. 빈 직책은 고용 단계에 채웁니다.':'서기는 관구에서 일합니다. 빈 직책을 맡지 않으므로 공석 수는 그대로입니다.');
 }
 function situation(s,n){
   const offices=D.offices.filter(o=>E.owner(s,o.id)===0).map(o=>o.name);
   for(const d of D.presidencies)if(E.commander(s,d.id)?.owner===0)offices.push(d.name+' 사령관');
   if(s.pm===0)offices.push('총리');
   return {round:s.turn,phase:D.phaseNames[s.phase],offices,balance:s.balance,debt:s.debt,standing:s.standing,focus:lessons[n-1].focus};
 }
 function diff(b,a){
   const rows=[],put=(label,x,y)=>{if(x!==y)rows.push(label+' '+x+' → '+y)};
   const office=id=>D.offices.find(o=>o.id===id)?.name;
   const loc=m=>office(m.office)||(m.loc==='order'?word(D.orders.find(o=>o.id===m.order).region)+' 무역 거점 '+m.order:'')||((D.presidencies[m.pres]?.name||'')+' '+(N[m.loc]||({order:'거점 '+m.order,office:'직책'})[m.loc]||m.loc)).trim();
   for(const p of a.players){
     const old=b.players[p.id],w=p.id?p.name+' ':'';
     put(w+'가문 금고','£'+old.cash,'£'+p.cash);put(w+'승점',old.vp,p.vp);
     put(w+'기회 마커 위치',opportunityName(old.opportunity),opportunityName(p.opportunity));
     put((w||'내 ')+'회사 주식',E.shares(b,p.id).length+'주',E.shares(a,p.id).length+'주');
     put(w+'트로피',old.trophies,p.trophies);put(w+'통과한 법',old.lawsPassed,p.lawsPassed);
     for(const k of ['workshop','shipyard','luxury'])put(w+N[k],E.assets(b,p.id,k).length,E.assets(a,p.id,k).length);
     put(w+'미편성 선박',...[b,a].map(s=>E.assets(s,p.id,'shipyard').filter(y=>s.ships.find(x=>x.id===y.ship).loc==='yard').length));
     for(const d of D.presidencies)put(d.name+' 관구 ('+(p.id?p.name+'의':'내')+' 서기)',...[b,a].map(s=>s.members.filter(m=>m.owner===p.id&&m.loc==='writer'&&m.pres===d.id).length));
     put(w+'공급처',...[b,a].map(s=>s.members.filter(m=>m.owner===p.id&&m.loc==='supply').length));
   }
   put('회사 자금','£'+b.balance,'£'+a.balance);put('회사 부채',b.debt+'칸',a.debt+'칸');put('평판',b.standing,a.standing);
   put('지지도',b.vote?.support??'미상정',a.vote?.support??(b.vote?a.laws.includes(b.vote.law)?'통과':'부결':'미상정'));
   put('정책 트랙',b.policy+1,a.policy+1);
   for(const k of Object.keys(a.treasuries))put(office(k)+' 금고','£'+b.treasuries[k],'£'+a.treasuries[k]);
   const sea=x=>x.loc==='sea'?(D.presidencies[x.sea]?.sea||'중국')+(x.fatigued?' 손상':' 편성'):x.loc==='yard'?'미편성':'공급처';
   a.ships.forEach((x,i)=>{
     const name=x.yard?a.assets.find(y=>y.id===x.yard)?.name:x.extra?'추가 선박':null;
     put(name||'회사 선박 '+(i+1),sea(b.ships[i]),sea(x));
   });
   a.members.forEach((m,i)=>{
     if(m.loc==='writer'&&b.members[i].loc==='writer')return;
     if(m.loc==='share'&&b.members[i].loc==='supply')return; // Already counted in the share total.
     put((m.owner?a.players[m.owner].name:'내')+' 가문 구성원',loc(b.members[i]),loc(m));
   });
   a.offices.forEach((o,i)=>{put(office(o.id)+' 피로',b.offices[i].fatigue,o.fatigue);if(!b.offices[i].active&&o.active)rows.push(office(o.id)+' 신설')});
   a.regions.forEach((r,i)=>{put(word(r.id)+' 불만',b.regions[i].unrest,r.unrest);put(word(r.id)+' 지배',b.regions[i].pres==null?'현지':'회사',r.pres==null?'현지':'회사')});
   a.orders.forEach((x,i)=>put(word(D.orders.find(o=>o.id===x.id).region)+' 무역 거점 '+x.id,b.orders[i].closed?'폐쇄':'개방',x.closed?'폐쇄':'개방'));
   const route=s=>'꼬리 '+word(s.elephant.from)+', 머리 '+word(s.elephant.to);put('코끼리',route(b),route(a));
   a.promises.forEach((x,i)=>put('계약 증서',b.players[b.promises[i].owner].name,a.players[x.owner].name));
   a.cards.forEach((c,i)=>{if(c.owner===0&&b.cards[i].owner!==0)rows.push(D.cards[c.id].name+' 획득')});
   if(b.q[0]?.selected&&a.q[0]?.selected)put('배치할 부대 수',b.q[0].selected.length,a.q[0].selected.length);
   if(a.result)for(const r of a.result.rows)rows.push(r.name+'의 최종 점수는 '+r.score+'점입니다. 기본 '+r.base+'점, 권력 보상 '+r.powerAward+'점, 회사 주식 '+r.companyShares+'점, 기타 '+(r.score-r.base-r.powerAward-r.companyShares)+'점');
   const logs=a.log.slice(b.log.length).filter(l=>/손실 판정|약탈금|인력 감소|폭풍|인도 이벤트|경비|관구장 무역|서기 보너스|세금|정기 보너스/.test(l.text));
   for(const l of logs)rows.push((a.players[l.player]?'['+a.players[l.player].name+'] ':'')+l.text.split(' · ').join(', '));
   if(b.prompt?.op==='hire'&&a.prompt?.op==='consent')rows.push('승진 보류 중. 다른 후보 가문의 동의를 기다립니다.');
   if(b.prompt?.op==='consent'&&a.prompt?.op==='consent')rows.push('동의한 가문 1곳, 남은 가문 1곳');
   // A change of prompt often just asks for another decision. Describe what is still pending.
   if(!rows.length){
     const t=a.q[0];
     switch(t?.op){
       case 'chair':rows.push('회사 자금 £'+a.balance+'를 마련했습니다. 아직 어느 직책에도 나눠 주지 않았습니다.');break;
       case 'director':rows.push('특사 업무가 끝났습니다. 아직 옮긴 서기나 선박은 없습니다. 무역 이사는 이제 한 번에 서기 1명 또는 선박 1척씩 최대 두 번 옮길 수 있습니다.');break;
       case 'tradeDeclare':rows.push(t.regions?'무역할 지역으로 '+t.regions.map(word).join(', ')+'를 골랐습니다. 이제 판정에 쓸 금액을 정합니다.':'무역할 지역을 고를 차례입니다. 아직 비용을 내지 않았습니다.');break;
       case 'chooseWriter':rows.push(word(D.orders.find(o=>o.id===t.order).region)+' '+t.order+'에서 무역하기로 했습니다. 여기에 놓을 서기를 고르면 회사가 수익을 받습니다.');break;
       case 'allianceConsent':rows.push('현지 동맹을 매수하려면 비용을 낼 관구장의 동의가 필요합니다. 아직 금고에서 돈이 나가지 않았습니다.');break;
       case 'deployUnits':rows.push('목표 지역은 '+word(t.target)+'입니다. 다음은 배치할 병력을 고릅니다.');break;
       case 'lawDraw':rows.push('공개한 법안은 '+t.drawn.map(id=>D.laws[id].name).join(', ')+'입니다. 아직 투표를 시작하지 않았습니다.');break;
       case 'voteRound':case 'voteContinue':rows.push('표를 쓰지 않아 지지도는 그대로 '+a.vote.support+'입니다. '+(t.op==='voteContinue'?'이제 개표할 수 있습니다.':'다음 가문이 투표할 차례입니다.'));break;
       case 'dealResponse':rows.push(a.players[t.to].name+'에게 제안했습니다. 상대가 수락해야 거래가 성립합니다.');break;
       default:rows.push('다음으로 할 일은 ‘'+(a.prompt?.title||'마무리')+'’입니다.');
     }
   }
   return rows;
 }
 return {lessons,introduction,route,book,setup,format,choice,play,diff,situation,writerFeedback,opportunityName};
})(window.JohnCompany);
