// 수납 가구: 책장, 서랍장, 수납장, 옷장, 거실장. 종류, 변수, 이름으로 알아보는 말, 기본 모양을 담는다. 그리는 법은 furn/storage.js에 있다.
// 브라우저, 검사, 서버가 함께 쓰므로 화면 코드(DOM)와 three.js를 넣지 않는다.
(function (g) {
const { rep } = g.Shape.lib;
g.Shape.family({
  types: { tvbench: '거실장', wardrobe: '옷장', drawers: '서랍장, 협탁', shelf: '책장, 선반', cabinet: '수납장, 장식장' },
  // 이름에서 종류 알아보기. 가장 뒤에서 끝나는 말이 이긴다. 셋째 칸이 1이면 다른 말이 없을 때만 본다
  names: [
    ['tvbench', /거실장|tv\s?장|티비장|tv\s?bench|tv\s?다이|티비다이|(?:tv|티비)\s?(?:선반|받침대|스탠드)/],
    ['wardrobe', /옷장|장롱|붙박이|드레스룸|이불장|자개장|wardrobe|캐비닛장/],
    ['drawers', /서랍장|협탁|chest|drawer|사이드보드/],
    ['drawers', /서랍/, 1],
    ['shelf', /책장|책꽂이|선반|선반유닛|수납\s?선반|bookcase|shel(f|ving)|진열대|렉\b/],
    ['cabinet', /수납장|장식장|찬장|신발장|렌지대|레인지대|주방장|그릇장|캐비닛|캐비넷|냉장고\s?장|cabinet|사물함|진열장/],
  ],
  keys: { openBack: 'flag' },
  rules: "수납 가구: openBack(뒤가 뚫린 책장)이면 true",
  fill(s, w, d, h, D, n) { // 빈 항목을 이 종류의 흔한 모양으로 채운다. D는 비어 있는 항목만 채운다
    const t = s.type;
    if (t === 'tvbench') D({ front: [w > 1500 ? 'DOOD' : 'DOD'], handle: 'gap', legs: h > 420 ? 'taper' : 'plinth', color: '#c79a66', finish: 'wood' });
    if (t === 'wardrobe') D({ front: ['P'.repeat(Math.min(8, n(w, 480)))], handle: 'bar', legs: 'plinth', color: '#efede7' });
    if (t === 'drawers') D({ front: rep(w > 1100 ? 'DD' : 'D', Math.max(2, n(h, 210))), handle: 'bar', legs: 'plinth', color: '#efede7' });
    if (t === 'shelf') D({ front: rep('O'.repeat(Math.min(6, n(w, 800))), n(h, 340)), legs: h > 900 ? 'plinth' : 'none', color: '#f1efe9' });
    if (t === 'cabinet') D({ front: h > 1400 ? ['G'.repeat(Math.min(4, n(w, 450))) + '3', 'P'.repeat(Math.min(4, n(w, 450))) + '2'] : ['P'.repeat(Math.min(5, n(w, 450)))], handle: 'knob', legs: 'plinth', color: '#efede7' });
  },
  hint(s, q, num, w, d, h) { // 이름(q, 소문자)에서 읽을 수 있는 특징
    const tier = num(/(\d)\s*단/), cell = num(/(\d{1,2})\s*칸/), pair = q.match(/(?:^|[^\d])([1-6])\s*[x×*]\s*([1-6])(?!\d)/), doors = num(/(\d)\s*(?:도어|문|door)/);
    if (s.type === 'drawers' && (tier || cell)) { const k = tier || cell; s.front = w > 1100 && !tier && k % 2 === 0 ? rep('DD', k / 2) : rep(w > 1100 ? 'DD' : 'D', k); }
    if (s.type === 'shelf' && pair) { const a = +pair[1], b = +pair[2], c = w >= h ? Math.max(a, b) : Math.min(a, b); s.front = rep('O'.repeat(c), a * b / c); }
    else if (s.type === 'shelf' && tier) s.front = rep('O'.repeat(Math.min(6, Math.max(1, Math.round(w / 800)))), tier);
    if (['wardrobe', 'cabinet'].includes(s.type) && doors) s.front = ['P'.repeat(Math.min(8, doors))];
  },
});
})(typeof window === 'undefined' ? globalThis : window);
