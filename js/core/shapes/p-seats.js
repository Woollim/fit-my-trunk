// 제품 전용 모형의 목록: 그 밖의 의자 제품. 그리는 법은 furn/p-seats.js에 있다.
// 브라우저, 검사, 서버가 함께 쓰므로 화면 코드(DOM)와 three.js를 넣지 않는다.
(function (g) {
g.Shape.family({
  // id: [부르는 이름, 브랜드와 이름과 모델명(소문자)에서 이 제품을 알아보는 정규식, 종류]
  // 앞에 적은 것이 먼저 잡힌다. 같은 이름을 쓰는 다른 제품(임스 라운지 체어, 포엥 풋스툴과 흔들의자)은 잡지 않는다
  models: {
    'eames-dsr': ['임스 체어(철제 다리)', /^(?!.*(?:라운지|lounge|오토만|ottoman|알루미늄|소프트\s?패드)).*(?:(?:임스|eames).*(?:dsr|에펠|eiffel|철제|와이어)|(?:dsr|에펠|eiffel).*(?:임스|eames))/, 'chair'],
    'eames-dsw': ['임스 체어', /^(?!.*(?:라운지|lounge|오토만|ottoman|알루미늄|소프트\s?패드|테이블|책상|행거|행잇올|옷걸이|hang)).*(?:임스|eames)/, 'chair'],
    'steelcase-think': ['스틸케이스 씽크', /(?:스틸케이스|steelcase).*(?:씽크|띵크|싱크|think)/, 'office'],
    'steelcase-gesture': ['스틸케이스 제스처', /(?:스틸케이스|steelcase).*(?:제스처|제스쳐|gesture)/, 'office'],
    'steelcase-leap': ['스틸케이스 립', /(?:스틸케이스|steelcase)\s?(?:체어\s?|의자\s?)?(?:립|리프|leap)(?![가-힣a-z])/, 'office'],
    'stokke-tripptrapp': ['스토케 트립트랩', /^(?!.*(?:베이비\s?세트|쿠션|트레이|하네스|뉴본|newborn)\s*$).*(?:트립\s?트랩|tripp\s?trapp)/, 'chair'],
    'ikea-jarvfjallet': ['이케아 예르브피엘레트', /예르브\s?피엘레트|예르브\s?피엘렛|j[aä]rvfj[aä]llet|jaervfjaellet/, 'office'],
    'ikea-poang': ['이케아 포엥', /^(?!.*(?:풋\s?스툴|발\s?받침|footstool|흔들|rocking|어린이|유아|children)).*(?:포엥|포앙|po[aä]ng|poaeng)/, 'armchair'],
  },
});
})(typeof window === 'undefined' ? globalThis : window);
