// 제품 전용 모형의 목록: 허먼밀러 의자. 그리는 법은 furn/p-herman.js에 있다.
// 브라우저, 검사, 서버가 함께 쓰므로 화면 코드(DOM)와 three.js를 넣지 않는다.
(function (g) {
g.Shape.family({
  // id: [부르는 이름, 브랜드와 이름과 모델명(소문자)에서 이 제품을 알아보는 정규식, 종류]
  // 알아보는 순서대로 본다. '세일'은 할인이라는 뜻으로도 쓰이므로 브랜드 바로 뒤에 올 때만 잡고 맨 뒤에 둔다
  models: {
    'hm-aeron': ['허먼밀러 에어론', /에어론|\baeron\b/, 'office'],
    'hm-embody': ['허먼밀러 엠바디', /엠바디|\bembody\b/, 'office'],
    'hm-mirra': ['허먼밀러 미라', /(?:허먼\s?밀러|herman\s?miller).*미라(?!클|지)|미라\s?2?\s?(?:체어|의자)|\bmirra\s?2?\b/, 'office'],
    'hm-cosm': ['허먼밀러 코즘', /(?:허먼\s?밀러|herman\s?miller).*(?:코즘|\bcosm\b)|코즘\s?(?:체어|의자)|\bcosm\s?chair/, 'office'],
    'hm-sayl': ['허먼밀러 세일', /(?:허먼\s?밀러|herman\s?miller)\s?(?:뉴\s?)?세일(?!\s?(?:중|가|특가|행사|상품))|\bsayl\b/, 'office'],
  },
});
})(typeof window === 'undefined' ? globalThis : window);
