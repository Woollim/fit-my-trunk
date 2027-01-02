// 침대와 매트리스. 종류, 변수, 이름으로 알아보는 말, 기본 모양을 담는다. 그리는 법은 furn/bed.js에 있다.
// 브라우저, 검사, 서버가 함께 쓰므로 화면 코드(DOM)와 three.js를 넣지 않는다.
(function (g) {
const { rep } = g.Shape.lib;
g.Shape.family({
  types: { mattress: '매트리스', bed: '침대' },
  // 이름에서 종류 알아보기. 가장 뒤에서 끝나는 말이 이긴다. 셋째 칸이 1이면 다른 말이 없을 때만 본다
  names: [
    ['mattress', /매트리스|mattress|토퍼/],
    ['bed', /(?:^|[^받])침대|bed\b|벙커/],
  ],
  keys: { mattress: 'flag', headboard: 'flag' },
  rules: "침대: mattress(매트리스가 올라가 있음), headboard(머리판이 있음). 해당할 때만 true",
  fill(s, w, d, h, D, n) { // 빈 항목을 이 종류의 흔한 모양으로 채운다. D는 비어 있는 항목만 채운다
    const t = s.type;
    if (t === 'mattress') D({ color: '#f3f1ec', finish: 'fabric' });
    if (t === 'bed') D({ headboard: true, mattress: h > 380, color: '#c79a66', finish: s.color ? 'paint' : 'wood', legs: 'block' });
  },
  hint(s, q, num, w, d, h) { // 이름(q, 소문자)에서 읽을 수 있는 특징

  },
});
})(typeof window === 'undefined' ? globalThis : window);
