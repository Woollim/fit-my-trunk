// 의자: 식탁 의자, 스툴, 바퀴 달린 의자. 종류, 변수, 이름으로 알아보는 말, 기본 모양을 담는다. 그리는 법은 furn/chair.js에 있다.
// 브라우저, 검사, 서버가 함께 쓰므로 화면 코드(DOM)와 three.js를 넣지 않는다.
(function (g) {
const { rep } = g.Shape.lib;
g.Shape.family({
  types: { office: '바퀴 달린 의자', stool: '등받이 없는 의자', chair: '의자' },
  // 이름에서 종류 알아보기. 가장 뒤에서 끝나는 말이 이긴다. 셋째 칸이 1이면 다른 말이 없을 때만 본다
  names: [
    ['office', /(?:시디즈|허먼밀러|에어론|듀오백|게이밍|사무(?:용)?|컴퓨터).*(?:의자|체어)|사무(용)?\s?의자|게이밍\s?의자|컴퓨터\s?의자|오피스\s?체어|office\s?chair|회전\s?의자|시디즈|허먼밀러|에어론|바퀴\s?의자|학생\s?의자/],
    ['stool', /스툴|stool|벤치\s?의자|화장대\s?의자|발받침|오토만/],
    ['chair', /의자|체어|chair/],
  ],
  keys: { bent: 'flag' },
  rules: "의자: bent(얇은 나무를 휘어 만든 다리와 틀)이면 true",
  fill(s, w, d, h, D, n) { // 빈 항목을 이 종류의 흔한 모양으로 채운다. D는 비어 있는 항목만 채운다
    const t = s.type;
    if (t === 'office') D({ legs: 'caster', color: '#33363c', legColor: '#2b2d31', arms: w > 560, finish: 'fabric' });
    if (t === 'stool') D({ legs: 'taper', color: '#c79a66', finish: s.color ? 'paint' : 'wood' });
    if (t === 'chair') D({ legs: 'taper', color: '#c79a66', finish: s.color ? 'paint' : 'wood', seatColor: s.color || '#c79a66' });
  },
  hint(s, q, num, w, d, h) { // 이름(q, 소문자)에서 읽을 수 있는 특징

  },
});
})(typeof window === 'undefined' ? globalThis : window);
