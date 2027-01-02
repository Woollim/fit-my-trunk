// 제품 전용 모형의 목록: 시디즈 의자. 그리는 법은 furn/p-sidiz.js에 있다.
// 브라우저, 검사, 서버가 함께 쓰므로 화면 코드(DOM)와 three.js를 넣지 않는다.
(function (g) {
// 브랜드(시디즈, sidiz)가 함께 적혔을 때만 알아본다. "T50"만으로는 다른 물건일 수 있다. T500HLDA처럼 모델 번호가 이어지는 것은 받고, "T500"으로 끝나는 다른 이름은 받지 않는다
const B = '(?:시디즈|sidiz)[^,/]*?', T = n => new RegExp(B + '(?<![a-z0-9])t-?\\s?' + n + '(?:0[a-z]|(?![0-9]))');
g.Shape.family({
  // id: [부르는 이름, 브랜드와 이름과 모델명(소문자)에서 이 제품을 알아보는 정규식, 종류]
  models: {
    'sidiz-t50': ['시디즈 T50', T(50), 'office'],
    'sidiz-t80': ['시디즈 T80', T(80), 'office'],
    'sidiz-t60': ['시디즈 T60', T(60), 'office'],
    'sidiz-t40': ['시디즈 T40', T(40), 'office'],
    'sidiz-t20': ['시디즈 T20', T(20), 'office'],
    'sidiz-ringo': ['시디즈 링고', new RegExp(B + '(?:링고|ringo)'), 'office'],
  },
});
})(typeof window === 'undefined' ? globalThis : window);
