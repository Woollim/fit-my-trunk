// 가전: 냉장고, 세탁기, TV, 그 밖의 가전. 종류, 변수, 이름으로 알아보는 말, 기본 모양을 담는다. 그리는 법은 furn/appliance.js에 있다.
// 브라우저, 검사, 서버가 함께 쓰므로 화면 코드(DOM)와 three.js를 넣지 않는다.
(function (g) {
const { rep } = g.Shape.lib;
g.Shape.family({
  types: { fridge: '냉장고', washer: '드럼 세탁기, 건조기', appliance: '그 밖의 가전', tv: 'TV, 모니터' },
  // 이름에서 종류 알아보기. 가장 뒤에서 끝나는 말이 이긴다. 셋째 칸이 1이면 다른 말이 없을 때만 본다
  names: [
    ['fridge', /냉장고|냉동고|fridge|refrigerator|와인셀러/],
    ['washer', /세탁기|건조기|washer|dryer/],
    ['appliance', /식기세척기|전자레인지|오븐|에어컨|공기청정기|제습기|가습기|스타일러|에어드레서|정수기|밥솥|청소기|스피커|복합기|프린터|컴퓨터\s?본체/],
    ['tv', /tv\b|티비|텔레비전|모니터|monitor/],
  ],
  keys: {  },
  rules: "",
  fill(s, w, d, h, D, n) { // 빈 항목을 이 종류의 흔한 모양으로 채운다. D는 비어 있는 항목만 채운다
    const t = s.type;
    if (t === 'fridge') D({ front: w > 750 ? ['PP3', 'PP2'] : h > 1200 ? ['P2', 'P3'] : ['P'], handle: 'gap', legs: 'plinth', color: '#dfe1e3', finish: 'metal' });
    if (t === 'washer') D({ color: '#f2f3f4', finish: 'paint' });
    if (t === 'appliance') D({ color: '#eceded', finish: 'paint' });
    if (t === 'tv') D({ color: '#17181b', finish: 'paint' });
  },
  hint(s, q, num, w, d, h) { // 이름(q, 소문자)에서 읽을 수 있는 특징
    const doors = num(/(\d)\s*(?:도어|문|door)/);
    if (s.type === 'fridge' && doors) s.front = doors >= 4 ? ['PP3', 'PP2'] : doors === 3 ? ['PP3', 'D2'] : w > 750 ? ['PP'] : doors === 2 ? ['P2', 'P3'] : ['P'];
  },
});
})(typeof window === 'undefined' ? globalThis : window);
