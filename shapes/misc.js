// 그 밖의 살림: 거울, 행거, 상자. 종류, 변수, 이름으로 알아보는 말, 기본 모양을 담는다. 그리는 법은 furn/misc.js에 있다.
// 브라우저, 검사, 서버가 함께 쓰므로 화면 코드(DOM)와 three.js를 넣지 않는다.
(function (g) {
const { rep } = g.Shape.lib;
g.Shape.family({
  types: { rack: '행거', mirror: '거울', box: '그 밖의 상자 모양' },
  // 이름에서 종류 알아보기. 가장 뒤에서 끝나는 말이 이긴다. 셋째 칸이 1이면 다른 말이 없을 때만 본다
  names: [
    ['rack', /행거|옷걸이|헹거|스탠드\s?옷/],
    ['mirror', /거울|mirror/],
    ['box', /상자|박스|리빙박스|캐리어|유모차|box/, 1],
  ],
  keys: {  },
  rules: "",
  fill(s, w, d, h, D, n) { // 빈 항목을 이 종류의 흔한 모양으로 채운다. D는 비어 있는 항목만 채운다
    const t = s.type;
    if (t === 'rack') D({ color: '#2d2e31', finish: 'metal' });
    if (t === 'mirror') D({ color: '#c79a66', finish: s.color ? 'paint' : 'wood' });
  },
  hint(s, q, num, w, d, h) { // 이름(q, 소문자)에서 읽을 수 있는 특징

  },
});
})(typeof window === 'undefined' ? globalThis : window);
