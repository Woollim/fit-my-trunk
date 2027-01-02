// 책상, 식탁, 화장대, 테이블. 종류, 변수, 이름으로 알아보는 말, 기본 모양을 담는다. 그리는 법은 furn/table.js에 있다.
// 브라우저, 검사, 서버가 함께 쓰므로 화면 코드(DOM)와 three.js를 넣지 않는다.
(function (g) {
const { rep } = g.Shape.lib;
g.Shape.family({
  types: { vanity: '화장대', desk: '책상', table: '식탁, 테이블' },
  // 이름에서 종류 알아보기. 가장 뒤에서 끝나는 말이 이긴다. 셋째 칸이 1이면 다른 말이 없을 때만 본다
  names: [
    ['vanity', /화장대|vanity/],
    ['desk', /책상|데스크|desk/],
    ['table', /식탁|테이블|table|탁자|밥상|좌탁|콘솔|받침대/],
  ],
  keys: { left: 'rows', right: 'rows', mid: 'row', screen: 'color', shelf: 'flag', midLeg: 'flag' },
  rules: "책상과 테이블: 책상 아래 서랍장은 left나 right에 front와 같은 방식으로, 상판 바로 밑 서랍은 mid에 \"D\". screen(책상 가림판 색 \"#rrggbb\"). shelf(상판 아래 선반), midLeg(가운데 다리)는 해당할 때만 true",
  fill(s, w, d, h, D, n) { // 빈 항목을 이 종류의 흔한 모양으로 채운다. D는 비어 있는 항목만 채운다
    const t = s.type;
    if (t === 'vanity') D({ mid: 'DD', handle: 'knob', legs: 'taper', color: '#efede7' });
    if (t === 'desk') D({ legs: 'metal', color: '#efede7', legColor: '#d7d9dc' });
    if (t === 'table') D({ legs: s.round && w < 1000 ? 'pedestal' : 'block', color: '#c79a66', finish: s.color ? 'paint' : 'wood' });
  },
  hint(s, q, num, w, d, h) { // 이름(q, 소문자)에서 읽을 수 있는 특징
    if (s.type === 'desk' && /서랍/.test(q)) s.right = ['D', 'D', 'D2'];
  },
});
})(typeof window === 'undefined' ? globalThis : window);
