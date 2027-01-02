// 소파와 1인 안락의자. 종류, 변수, 이름으로 알아보는 말, 기본 모양을 담는다. 그리는 법은 furn/sofa.js에 있다.
// 브라우저, 검사, 서버가 함께 쓰므로 화면 코드(DOM)와 three.js를 넣지 않는다.
(function (g) {
const { rep } = g.Shape.lib;
g.Shape.family({
  types: { armchair: '1인 안락의자', sofa: '소파' },
  // 이름에서 종류 알아보기. 가장 뒤에서 끝나는 말이 이긴다. 셋째 칸이 1이면 다른 말이 없을 때만 본다
  names: [
    ['armchair', /(?:^|[^\d])1인\s?(?:용)?\s?(?:[^\d+]*\s)?소파|리클라이너\s?소파|암체어|안락의자|리클라이너|라운지\s?체어|흔들\s?의자|arm\s?chair/],
    ['sofa', /소파|쇼파|sofa|couch|카우치/],
  ],
  keys: { seats: [1, 5, 'int'], chaise: { left: '왼쪽', right: '오른쪽' } },
  rules: "소파: seats(좌석 수), chaise(길게 뻗은 쪽. 앞에서 볼 때 left나 right)",
  fill(s, w, d, h, D, n) { // 빈 항목을 이 종류의 흔한 모양으로 채운다. D는 비어 있는 항목만 채운다
    const t = s.type;
    if (t === 'armchair') D({ seats: 1, legs: 'taper', color: '#b9b1a4', finish: 'fabric', legColor: '#b98a5a' });
    if (t === 'sofa') D({ seats: Math.min(5, Math.max(1, n(w - 300, 680))), legs: 'block', color: '#a9a59c', finish: 'fabric', legColor: '#4a3a30' });
  },
  hint(s, q, num, w, d, h) { // 이름(q, 소문자)에서 읽을 수 있는 특징
    const seats = num(/(\d)\s*인/);
    if (s.type === 'sofa' && seats) s.seats = Math.max(1, Math.min(5, seats)); if (/카우치|코너|ㄱ자/.test(q) && s.type === 'sofa') s.chaise = 'right';
  },
});
})(typeof window === 'undefined' ? globalThis : window);
