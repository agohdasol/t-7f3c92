const terms = {
  writer:'서기',officer:'장교',luxury:'사치품',shipyard:'조선소',workshop:'작업장',share:'회사 주식',
  shipping:'운송',manufacturing:'제조',social:'사교',power:'권력',tax:'세금',bonus:'보너스',
  family:'가문',money:'가문 금고',officeMoney:'직책 금고',company:'회사',balance:'회사 자금',vp:'승점',
  debt:'회사 부채',reputation:'평판',member:'가문 구성원',order:'무역 거점',sea:'해양 구역',
  training:'장교 후보생',supply:'공급처',exchange:'주식 거래소',prize:'은퇴 보상',pensioner:'연금 수령자',
  firm:'상회',prison:'채무자의 감옥',commander:'사령관',opportunity:'기회 마커',presidency:'관구',vacancy:'공석 직책'
};
const duties={
 chair:'회사 부채 조달과 직책별 자금 할당, 배당금 결정',
 director:'특사 판정 후 서기·선박 이동 최대 2회',
 shipping:'금고가 £2 이하가 될 때까지 선박 편성·임대·구매',
 military:'군대 이동과 장교 임명, 사령관 결정',
 china:'중국으로 수출해 회사 자금과 보너스 확보',
 general:'회사 지배 지역을 통치하고 세금·선박·연대를 관리'
};
for(const d of offices)d.role=duties[d.id]||(d.region?'행정 판정으로 세금 징수·선박 건조·연대 배치':'무역과 사령관·총독의 행동 순서 결정');
const failures=['회사 주식은 존속 때처럼 가점','조선소마다 1점 감점','작업장과 상회 주식 및 채무자의 감옥 점수 제외','통과한 법마다 1점 감점, 총리 2점 추가 감점','장교·사령관·트로피 합계 2개당 1점 감점','총독과 이번 라운드에 잃은 총독직마다 2점, 인도 총독 4점 감점'];
