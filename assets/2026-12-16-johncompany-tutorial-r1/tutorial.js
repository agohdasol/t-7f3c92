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
 unit('목표와 화면','1, 6','‘내 판’의 {money}과와 ‘보드’의 {balance}을를 비교해 보세요.',{
   family:'내가 운영하는 집안입니다.',vp:'마지막에 가장 많이 얻은 사람이 이깁니다.',company:'모든 가문이 함께 운영합니다.',
   직책:'맡은 사람이 회사 운영에 참여하는 자리입니다.',money:'나만 지출할 수 있는 돈입니다.',officeMoney:'맡은 일의 비용으로만 쓰는 돈입니다.',balance:'모든 가문의 공동 장부에 표시되는 돈입니다.'
 },[
   {view:'personal',text:'여러 {family}이가 함께 {company}을를 운영하지만 {vp}은는 각자 얻습니다. ‘내 판’을 눌러 가문 이름 바로 아래의 ‘{money}’를 확인하세요.',
    afterFocus:'#personal .stats .money',summary:s=>[N.money+' £'+s.players[0].cash+' · 내 가문이 쓰는 돈입니다. 그 옆은 내 승점입니다.']},
   {view:'public',text:'직책을 마치고 물러나거나 귀중품과 혼인 카드를 모으면 승점을 얻습니다. ‘시장’을 눌러 강조된 칸에서 {officeMoney}의 금액을 확인하세요.',
    afterFocus:'#company [data-office=director]',summary:s=>['직책 금고 £'+s.treasuries.director+' · 이 직책의 업무에만 쓸 수 있는 돈입니다.']},
   {view:'board',text:'‘보드’를 눌러 지도와 ‘가문 행동’ 사이의 ‘{balance}’을 확인하세요. ‘내 판’에서 본 {money}과와 구분해 보세요.',
    afterFocus:'#company-strip',summary:s=>['내 판 · '+N.money+' £'+s.players[0].cash+' → 내 가문이 쓰는 돈','보드 · '+N.balance+' £'+s.balance+' → 회사를 운영하는 공동 자금']}
 ]);
 unit('가문 행동 ① 사업체','13','선택지 위에 ‘기회 없음’이 보입니다. {shipyard}을를 사면 ‘내 판’이 열리고 새 선박이 표시됩니다.',{
   사업체:'운송·제조·사교 세 종류가 있습니다.',shipyard:'운송 사업체로 배 한 척이 딸립니다.',workshop:'제조 사업체입니다. 보통 라운드마다 돈을 법니다.',luxury:'사교 사업체로 2점과 창문 하나를 줍니다.',
   opportunity:'다음에 같은 행동을 고르면 그 행동을 두 번 할 기회가 생깁니다.',창문:'창문세가 부과되면 하나마다 £1을 냅니다.'
 },[{...go('familyAct',{kind:'shipyard'},'운송 {shipyard}은는 £2에 1표, 배가 일하면 £1을 얻습니다. 제조 {workshop}은는 £5에 2표와 매 라운드 £1, 사교 {luxury}은는 £4에 2점과 창문 하나를 주고 표는 없습니다. {shipyard}을를 사서 {opportunity}을를 옮겨 보세요.','[data-info=opportunity]'),
    afterView:'personal',afterFocus:'#personal section:nth-of-type(2)',afterHint:'‘내 판’의 ‘사업체 · 기회 마커’에서 선박 이름 옆의 ‘미편성’을 확인하세요.'}]);
 unit('가문 행동 ② 사람과 주식','13','세 관구의 서기 수와 공석을 보세요.',{
   member:'직책이나 일자리에 보내는 내 색의 말입니다.',writer:'관구에서 일하며 무역에 참여할 수 있습니다.',presidency:'지역을 담당하는 세 곳의 행정 단위입니다.',vacancy:'활성화됐지만 맡은 사람이 없는 자리입니다.',supply:'아직 쓰지 않는 가문 구성원을 둡니다.'
 },[go('familyAct',{kind:'writer',pres:0},'공급처에서 {member} 한 명을 {bombay} 관구로 보냅니다. {writer}이가 많아지면 무역에 참여할 기회가 늘어납니다.','[data-info=vacancies]'),
 go('familyAct',{kind:'writer',pres:1},'공석 직책이 네 개 이상이라 {writer} 한 명을 더 보낼 수 있습니다. 이번에는 {madras}을를 선택하세요.','[data-sea="1"]')]);
 unit('주식 주문과 신규 주식','14','거래소 가격과 회사 부채를 나란히 보세요.',{
   '주식 주문':'빈칸 가격을 내고 회사 주식을 기다립니다.',exchange:'오른쪽 주문부터 먼저 처리합니다.',이사회:'회사 주식을 둡니다.',share:'의장 선출과 배당금, 최종 점수에 영향을 줍니다.',debt:'신규 주식이 한 주 발행되면 부채도 한 칸 줄어듭니다.'
 },[go('familyAct',{kind:'share',slot:0},'주식 거래소의 £2 칸을 주문하세요. 이번에는 마지막 차례라 {debt} 한 칸에 대해 오른쪽부터 한 명이 바로 이사회로 갑니다.','[data-info=exchange]')]);
 unit('고용','14~16','후보의 현재 자리와 피로, 동의할 가문을 살펴보세요.',{
   고용:'비어 있는 직책 카드의 번호 순으로 담당자가 후보를 고릅니다.',승진:'다른 직책을 맡던 사람을 고용합니다. 원래 자리는 비게 됩니다.',족벌주의:'자기 가문을 고용하려면 다른 후보 가문의 동의가 필요합니다.',피로:'승진 때 따라갑니다. 쌓이면 직책에서 물러날 가능성이 커집니다.', 'office-chair':'회사를 대표하고 주요 직책을 고용합니다.', 'office-director':D.offices.find(x=>x.id==='director').role
 },[go('hire',{owner:0},'의장인 내가 우리 가문의 {bengal} 담당자를 {office-director}으로로 승진시킵니다. 족벌주의에 따라 다른 후보 가문에 동의를 구합니다.','[data-info=role]'),
 ai('consent',{yes:true},'첫 번째 후보 가문이 동의했습니다. 나머지 가문도 동의해야 승진합니다.'),
 ai('consent',{yes:true},'마지막 동의를 받으면 피로가 따라가고 이전 자리가 공석이 됩니다.')]);
 unit('의장과 자금 할당','18','부채와 회사 자금의 움직임을 살펴보세요.',{
   '부채 조달':'부채를 한 칸 늘리면 회사 자금이 £5 늘어납니다.', '자금 할당':'회사 자금을 직책 금고에 나눕니다.'
 },[go('borrow',{},'부채 조달로 공동 자금을 늘립니다. 한 칸마다 £5를 마련합니다.','#company-strip'),
 go('borrow',{},'한 칸 더 빌립니다. 이 단계에서 세 칸을 넘기려면 매번 주식 과반의 동의가 필요합니다.'),
 go('allocation',{},'이제 조달을 마칩니다. 남은 회사 자금을 모두 직책 금고에 넣어야 합니다.'),
 go('allocate',{office:'director',amount:5},'{office-director}에게 £5를 보냅니다. 내 가문 금고와는 무관한 지출입니다.'),
 go('allocate',{office:'shipping',amount:5},'남은 £5는 배를 준비할 금고에 넣습니다. 모든 금고에 반드시 같은 액수를 줄 필요는 없습니다.')]);
 unit('판정과 특사','17~18','특사 비용이 주사위 수를 정합니다.',{
   판정:'굴린 주사위 중 가장 작은 눈을 봅니다.',성공:'최저 눈이 1~2입니다.',실패:'최저 눈이 3~4입니다. 자원이 남으면 재시도할 수 있습니다.',대실패:'최저 눈이 5~6이면 직책을 잃습니다.',특사:'돈을 써서 닫힌 무역 거점을 엽니다.',order:'무역으로 회사에 돈을 가져오는 곳입니다.',폐쇄:'다시 열기 전까지 무역할 수 없습니다.'
 },[go('envoyRoll',{amount:2},'특사에 £2를 씁니다. 최저 눈 1~2는 성공, 3~4는 실패로 재시도 가능, 5~6은 대실패로 직책을 잃습니다. 성공률은 1개 33%, 2개 56%, 3개 70%입니다.','[data-info=treasury]','success'),
 go('openOrder',{order:'B1'},'성공했습니다. {bombay}의 폐쇄된 무역 거점을 엽니다.','[data-order=B1]'),
 go('directorTransfer',{},'특사를 마치고 이동으로 넘어갑니다. 서기 또는 배를 최대 두 번 옮길 수 있습니다.'),
 go('transferWriter',{to:1,owner:0},'내 서기 한 명을 {madras}로 옮깁니다. 관구별 숫자를 비교하세요.','[data-sea="1"]')]);
 unit('운송 관리관','19','미편성 선박과 해양 구역을 보세요.',{
   'office-shipping':D.offices.find(x=>x.id==='shipping').role,sea:'선박이 무역에 참여하는 바다입니다.',편성:'조선소의 배를 해양 구역에 놓습니다.', '추가 선박':'이번 라운드만 쓰는 임대 선박입니다.', '회사 선박':'회사가 구매하거나 건조하며 폭풍 피해를 입지 않습니다.'
 },[go('fitShip',{sea:0},'조선소 주인의 동의 없이 £3로 편성합니다. 나중에 수입을 받을 때에도 배가 편성되어 있으면 그 주인이 £1을 받습니다.','[data-sea="0"]'),
 go('leaseShip',{sea:0},'직책 금고가 £2 이하가 될 때까지 지출해야 합니다. 남은 £2로 이번 라운드에만 쓸 추가 선박을 임대합니다.')]);
 unit('관구 운영과 무역','20~21','서쪽 해양 구역에서 연결된 두 거점을 따라갑니다.',{
   관구장:'무역에 쓸 금액과 담당자들의 순서를 정합니다.', '기반 지역':'다른 관구장이 무역하지 못하는 지역입니다.',모항:'이 관구의 무역이 시작되는 거점입니다.',해결:'무역 거점의 가치를 회사 자금에 더합니다.', '서기 보너스':'거점에 놓은 서기 한 명당 보통 £1입니다.'
 },[go('startTrade',{},'관구장이 무역을 시작합니다. 선박 한 척마다 거점 한 곳을 해결할 수 있습니다.'),
 go('declare',{length:2},'기반 지역인 {bombay}과와 연결된 {mysore}을를 고릅니다. 추가 지역 한 곳마다 주사위가 하나 줄어듭니다.','[data-info=penalty]'),
 go('tradeRoll',{amount:3},'£3을 내면 한 개를 빼고 두 개를 굴립니다. 이번 판정은 성공합니다.',null,'success'),
 go('fillOrder',{order:'B2'},'첫 거점은 모항입니다. 여기에 첫 서기를 배치할 수 있습니다.','[data-order=B2]'),
 go('placeWriter',{owner:0},'내 서기를 선택합니다. 회사에는 거점의 가치가 들어갑니다.'),
 go('fillOrder',{order:'Y0'},'{mysore}으로로 연결합니다. 두 번째 선박을 사용합니다.','[data-order=Y0]'),
 go('placeWriter',{owner:1},'다른 가문 서기도 함께 일합니다. 관구장은 해결한 거점마다 £1, 서기 주인은 서기마다 £1을 받습니다.')]);
 unit('사령관과 배치하기','22~23','동맹과 장교가 만드는 전력을 비교하세요.',{
   commander:'관구의 군대를 담당합니다.',officer:'배치에 참여하면 전력 1을 더하며 손실 판정을 합니다.', '현지 동맹':'관구장의 돈으로 이번 라운드에 매수합니다.',배치하기:'목표를 정하고 쓸 전력을 선택해 판정합니다.',약탈금:'성공하면 사령관부터 순서대로 나눕니다.',트로피:'제거한 타워 층수만큼 받습니다.', '회사 지배 지역':'회사가 운영하는 지역입니다.',전력:'판정에 쓸 주사위 수를 결정합니다.',제국:'수도와 종속 지역의 전력이 합쳐집니다.'
 },[go('buyAlliance',{alliance:'sikhs'},'사령관의 요청으로 {sikhs}을를 매수합니다. 비용은 관구장 금고에서 지출합니다.','[data-sea="0"]'),
 ai('allianceConsent',{yes:true},'관구장이 비용에 동의했습니다. 이 라운드에 우리 전력이 늘어납니다.'),
 go('deploy',{region:'bombay'},'{bombay}을를 선택합니다. 목표와 같은 제국의 타워를 합한 만큼 주사위가 줄어듭니다.','[data-region=bombay]'),
 go('selectUnit',{kindOf:'officer'},'장교 한 명을 고릅니다. 배치 후에는 참여한 장교마다 손실 판정을 해 6이 나오면 잃습니다.'),
 go('selectUnit',{unit:'sikhs'},'현지 동맹도 고릅니다. 이 동맹은 손실 판정을 하지 않습니다.'),
 go('deployRoll',{},'배치하기를 확정합니다. 성공하면 약탈금을 나누고 트로피를 받으며 회사 지배 지역에 새 직책이 생깁니다.',null,'success')]);
 unit('총독과 행정','24','금고와 지역의 불만을 함께 보세요.',{
   총독:'회사 지배 지역의 행정을 맡습니다.',행정:'주사위 저장고로 판정해 세금 징수 등을 합니다.', '주사위 저장고':'행정 판정마다 한 개씩 줄어듭니다.',불만:'회사 지배 지역에 쌓여 반란 위험을 키웁니다.'
 },[go('administer',{},'저장고의 주사위를 모두 굴립니다. 첫 행정은 성공하고 다음 판정에는 한 개 적게 씁니다.','[data-info=gov]','success'),
 go('governorTax',{to:'balance'},'세금을 징수해 회사 자금을 늘립니다. 같은 라운드 두 번째 징수부터 불만이 쌓입니다.'),
 go('administer',{},'다시 행정 판정을 합니다. 이번에는 실패하므로 세금을 더 걷지 않아도 불만이 늘어납니다.','[data-info=gov]','failure')]);
 unit('보너스와 수익','27','정기 보너스와 지출한 경비를 대조하세요.',{
   보너스:'편성된 조선소와 작업장마다 받는 정기 수입 등이 있습니다.',경비:'부채·연대·장교·선박에 드는 비용입니다.', '긴급 대출':'경비가 부족하면 £5 단위로 빌립니다. 잔액은 0이 됩니다.',기대치:'현재 평판에 따라 요구되는 회사 자금입니다.',reputation:'왼쪽 끝에 닿으면 회사가 파산합니다.',배당금:'한 번 지급할 때 회사 주식마다 £1씩 줍니다.'
 },[observe('bonusesStart','정기 보너스를 받은 뒤 회사가 부채·연대·장교·선박마다 기본 £1을 냅니다. 모자라면 긴급 대출을 받고, 기대치 미달이면 평판이 한 칸 내려갑니다.'),
 go('dividends',{rounds:1},'의장으로 배당금을 한 번 지급합니다. 지출한 배당금 합계가 기대치를 넘으면 평판이 한 칸 오릅니다.','#company-strip')]);
 unit('인도 이벤트','28~33','선박과 무역 거점, 코끼리의 움직임을 봅니다.',{
   폭풍:'주사위로 피해를 받을 해양 구역과 이벤트 수를 정합니다.',손상:'손상된 선박이 다시 손상되면 침몰합니다.', '인도 이벤트':'인도 지역에서 일어나는 변화입니다.',코끼리:'꼬리에서 머리 쪽으로 사건이 진행됩니다.',반란:'종속 지역이나 회사 지배 지역이 저항합니다.',침공:'다른 지역에 대한 공격입니다.', '연쇄 작용':'더 닫을 곳이 없으면 연결된 이웃 거점까지 닫힐 수 있습니다.'
 },[observe('eventsStart','폭풍 주사위가 피해 구역과 이벤트 횟수를 정합니다. 다음 타일 뒷면의 지역과 코끼리의 꼬리에서 머리로 향하는 방향을 따로 살피세요. 두 사건의 결과를 확인합니다.')]);
 unit('의회 소집','34~36','법안의 초기 지지도와 정책을 구분하세요.',{
   총리:'법을 제안하고 투표를 시작합니다.',법:'통과하면 즉시 또는 지속 효과를 냅니다.',딜레마:'공개하면 반드시 선택하는 법입니다.', '총리 다이얼':'선택한 방향에서 법의 아이콘과 처음 맞는 칸으로 움직입니다.', '정책 트랙':'세금·보너스·권력의 영향을 정합니다.',투표:'가문 금고의 돈이나 사업체의 표를 씁니다.',반대파:'한 번 반대하면 그 법에 다시 찬성할 수 없습니다.', '통과한 법':'총리가 얻는 토큰으로 권력 점수에 반영됩니다.'
 },[go('drawLaw',{},'총리가 법을 한 장 공개합니다. 최대 세 장까지 볼 수 있지만 딜레마는 바로 선택합니다.'),
 go('chooseLaw',{law:'calico'},'{calico}을를 선택합니다. 지지도와 정책 트랙의 시작 위치를 봅니다.'),
 go('choosePolicy',{policy:2},'시계 방향에서 제조와 처음 맞는 칸으로 총리 다이얼을 옮깁니다. 내 작업장이 받을 정책 보너스를 보세요.'),
 go('castVote',{support:true,cashVotes:2},'＋로 현금 투표를 두 표로 맞추고 찬성합니다. 일반 법에 총리는 반대할 수 없고, 한 번 반대한 가문도 찬성으로 돌아설 수 없습니다.'),
 ai('votePass',{},'다음 가문이 돈을 아껴 지지도가 그대로입니다.'),
 ai('votePass',{},'이 가문도 표를 쓰지 않아 통과 가능성이 유지됩니다.'),
 ai('votePass',{},'마지막 가문이 넘겼습니다. 이제 내가 개표할 수 있습니다.'),
 go('resolveVote',{},'지지도가 0 이상이면 통과합니다. 정책 보너스와 법의 즉시 효과를 각각 확인하세요.','[data-info=support]')]);
 unit('유지와 다음 사교 시즌','11~12, 36','은퇴 지출이 명성 카드 순서를 결정합니다.',{
   '유지 비용':'은퇴 보상을 유지하기 위해 매 라운드 지불합니다.', '인력 감소':'주사위에 피로를 더해 5 이상이면 은퇴합니다. 의장은 1을 더합니다.',pensioner:'직책에서 물러나 은퇴 보상을 기다립니다.',은퇴:'비용을 내고 연금 수령자를 은퇴 보상에 놓습니다.',prize:'비용·승점·유지 비용·창문이 다릅니다.', '명성 카드':'은퇴 지출이 많은 가문부터 한 장을 받거나 버립니다.',배우자:'은퇴 할인을 주거나 가문에 제약을 둡니다.', '모략 카드':'숨겨 두었다가 조건에 맞으면 한 번 사용합니다.'
 },[go('upkeep',{},'유지 비용을 지불하고 다음 라운드 인력 감소 주사위를 확인합니다. 피로와 주사위 합이 5 이상이면 연금 수령자가 됩니다.'),
 go('retire',{prize:1},'비용과 점수, 창문과 다음 유지 비용을 비교합니다. 2점 은퇴 보상을 고르세요.','[data-info=ranking]'),
 go('prestige',{slot:0,discard:false},'은퇴 지출이 많은 가문부터 명성 카드를 고릅니다. 동률이면 창문 수와 총리부터의 순서로 정합니다. 첫 카드를 받으세요.')]);
 unit('협상과 계약 증서','8','제안 내용과 실제로 옮겨 가는 자산을 비교합니다.',{
   협상:'돈이나 양도 가능한 자산을 주고받습니다.', '계약 증서':'정해진 조건을 청구할 수 있으며 이행 후 원래 가문에 돌아갑니다.', '즉시 이전':'수락하면 자산을 바로 옮깁니다. 이전해도 같은 라운드에 두 번 활성화할 수 없습니다.'
 },[{deal:true,text:'협상에서 £1과 계약 증서 한 장을 건네고 지지를 요청합니다. 즉시 이전은 지켜야 하지만 나중에 지지한다는 말은 강제할 수 없습니다.'},
 ai('dealAccept',{yes:true},'상대가 제안을 받아들이고 지지를 약속했습니다. 건넨 사업체가 있더라도 이번 라운드에 두 번 활성화할 수는 없습니다.')]);
 unit('게임 종료와 최종 점수','9','결과표의 항목별 점수와 합계를 확인합니다.',{
   '권력 점수':'사업체와 주식, 총리와 법, 카드와 트로피에서 얻습니다.', '권력 보상':'권력 1·2위가 받는 승점입니다. 공동 1위는 각각 2위 점수를 받습니다.', '회사 파산':'주식은 원칙적으로 감점이고 작업장마다 1점을 받습니다. 파산 카드에 따라 달라집니다.'
 },[{result:true,text:'권력 1·2위의 보상과 회사 주식을 확인하세요. 회사가 존속하면 주식은 가점, 파산하면 원칙적으로 감점이며 작업장마다 1점입니다. 동점이면 창문 수, 다음은 총리부터 시계 방향입니다.'}]);

 function setup(n){
   const s=E.newGame({scenario:'1710',players:4,humans:1,seed:'guide'});
   const free=p=>s.members.find(m=>m.owner===p&&m.loc==='supply');
   const post=(id,p=0)=>{E.vacate(s,id);E.fillOffice(s,id,free(p).id)};
   const add=(loc,extra,p=0)=>E.moveMember(s,free(p),loc,extra);
   const family={op:'family',actor:0,action:null,left:1,taken:[]};
   // Remove the random starting intrigue so its optional timing never interrupts a lesson.
   for(const c of s.cards.filter(x=>x.owner!==null)){c.owner=null;s.prestigeDeck.push(c.id)}
   s.players[0].cash=9;s.pm=0;s.q=[family];s.rng=94;s.log=[];
   const company=(op,props={})=>{s.phase='company';s.q=[{op,actor:0,...props}]};
   switch(n){
    case 2:s.q.push({...family,actor:1});break;
    case 3:s.q.push({...family,actor:1});for(const id of ['pres1','military','director','shipping'])E.vacate(s,id);break;
    case 4:s.debt=1;s.q.push({op:'sharesCreate'});break;
    case 5:post('chair');E.vacate(s,'director');E.vacate(s,'military');E.office(s,'pres2').fatigue=1;
      s.phase='hiring';s.q=[{op:'hire',actor:0,office:'director'},family];break;
    case 6:post('chair');s.balance=0;company('chair',{stage:'borrow',borrowed:0});break;
    case 7:post('director');company('director',{stage:'envoy',transfers:0});break;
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
 function situation(s,n){
   return [s.turn+'라운드 · '+D.phaseNames[s.phase], '내 직책 · '+D.offices.filter(o=>E.owner(s,o.id)===0).map(o=>o.name).join(', '),
    '회사 자금 £'+s.balance+' · 부채 '+s.debt+' · 평판 '+s.standing,lessons[n-1].focus];
 }
 function diff(b,a){
   const rows=[],put=(label,x,y)=>{if(x!==y)rows.push(label+' '+x+' → '+y)};
   const office=id=>D.offices.find(o=>o.id===id)?.name;
   const loc=m=>office(m.office)||((D.presidencies[m.pres]?.name||'')+' '+(N[m.loc]||({order:'거점 '+m.order,office:'직책'})[m.loc]||m.loc)).trim();
   for(const p of a.players){
     const old=b.players[p.id],w=p.id?p.name+' ':'';
     put(w+'가문 금고','£'+old.cash,'£'+p.cash);put(w+'승점',old.vp,p.vp);
     put(w+'기회 마커',N[old.opportunity]||'없음',N[p.opportunity]||'없음');
     put(w+'트로피',old.trophies,p.trophies);put(w+'통과한 법',old.lawsPassed,p.lawsPassed);
     for(const k of ['workshop','shipyard','luxury'])put(w+N[k],E.assets(b,p.id,k).length,E.assets(a,p.id,k).length);
     put(w+'미편성 선박',...[b,a].map(s=>E.assets(s,p.id,'shipyard').filter(y=>s.ships.find(x=>x.id===y.ship).loc==='yard').length));
     for(const d of D.presidencies)put(w+d.name+' 서기',...[b,a].map(s=>s.members.filter(m=>m.owner===p.id&&m.loc==='writer'&&m.pres===d.id).length));
     put(w+'공급처',...[b,a].map(s=>s.members.filter(m=>m.owner===p.id&&m.loc==='supply').length));
   }
   put('회사 자금','£'+b.balance,'£'+a.balance);put('부채',b.debt,a.debt);put('평판',b.standing,a.standing);
   put('지지도',b.vote?.support??'미상정',a.vote?.support??(b.vote?a.laws.includes(b.vote.law)?'통과':'부결':'미상정'));
   put('정책 트랙',b.policy+1,a.policy+1);
   for(const k of Object.keys(a.treasuries))put(office(k)+' 금고','£'+b.treasuries[k],'£'+a.treasuries[k]);
   const sea=x=>x.loc==='sea'?(D.presidencies[x.sea]?.sea||'중국')+(x.fatigued?' 손상':' 편성'):x.loc==='yard'?'미편성':'공급처';
   a.ships.forEach((x,i)=>put('선박 '+(i+1),sea(b.ships[i]),sea(x)));
   a.members.forEach((m,i)=>put(a.players[m.owner].name,loc(b.members[i]),loc(m)));
   a.offices.forEach((o,i)=>{put(office(o.id)+' 피로',b.offices[i].fatigue,o.fatigue);if(!b.offices[i].active&&o.active)rows.push(office(o.id)+' 신설')});
   a.regions.forEach((r,i)=>{put(word(r.id)+' 불만',b.regions[i].unrest,r.unrest);put(word(r.id)+' 지배',b.regions[i].pres==null?'현지':'회사',r.pres==null?'현지':'회사')});
   a.orders.forEach((x,i)=>put(x.id,b.orders[i].closed?'폐쇄':'개방',x.closed?'폐쇄':'개방'));
   const route=s=>word(s.elephant.from)+' → '+word(s.elephant.to);put('코끼리',route(b),route(a));
   a.promises.forEach((x,i)=>put('계약 증서',b.players[b.promises[i].owner].name,a.players[x.owner].name));
   a.cards.forEach((c,i)=>{if(c.owner===0&&b.cards[i].owner!==0)rows.push(D.cards[c.id].name+' 획득')});
   if(b.q[0]?.selected&&a.q[0]?.selected)put('선택 수',b.q[0].selected.length,a.q[0].selected.length);
   if(a.result)for(const r of a.result.rows)rows.push(r.name+' · 기본 '+r.base+' / 권력 '+r.powerAward+' / 주식 '+r.companyShares+' / 합계 '+r.score);
   const logs=a.log.slice(b.log.length).filter(l=>/손실 판정|약탈금|인력 감소|폭풍|인도 이벤트|경비|관구장 무역|서기 보너스|주식 주문에 따라|세금|정기 보너스/.test(l.text));
   for(const l of logs)rows.push((a.players[l.player]?.name||'')+' '+l.text);
   if(!rows.length)rows.push(b.prompt?.title+' → '+(a.prompt?.title||'마침'));
   return rows;
 }
 return {lessons,book,setup,format,choice,play,diff,situation};
})(window.JohnCompany);
