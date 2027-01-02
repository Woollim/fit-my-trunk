// 수납 가구: 책장, 서랍장, 수납장, 옷장, 거실장, 신발장, 철제 선반, 사다리 선반, 유리 장식장, 사이드보드, 틈새 수납장, 오픈 옷장, 플라스틱 서랍장, 수납 벤치, 트롤리, 사물함, 코너 선반.
// 종류, 변수, 이름으로 알아보는 말, 기본 모양을 담는다. 그리는 법은 furn/storage.js에 있다.
// 브라우저, 검사, 서버가 함께 쓰므로 화면 코드(DOM)와 three.js를 넣지 않는다.
(function (g) {
const { rep, list } = g.Shape.lib, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
// 고르는 값. 사진에서 눈에 띄는 것만 둔다
const DOOR = { flat: '민무늬', frame: '테두리 몰딩', louver: '가로 빗살(갤러리)', groove: '세로 홈(템바)', cane: '라탄 망', sliding: '미닫이' };
const TOP = { flush: '옆판과 같은 면', over: '상판이 밖으로 나옴', crown: '위에 갓 몰딩' };
const SIDE = { panel: '판', post: '나무 기둥', frame: '가는 철제 틀', glass: '유리' };
const BOARDS = { thin: '얇음', normal: '보통', thick: '두꺼움' };
const FIT = { inset: '문이 옆판 안쪽', overlay: '문이 옆판을 덮음' };
const BASKET = { none: '없음', fabric: '천 상자', rattan: '라탄 바구니' };
const DECK = { wire: '철망', board: '나무판', solid: '철판' };
const LADDER = { lean: '벽에 기댐', aframe: 'A자로 섬', flat: '수직 틀에 가로살' };
const UNDER = { none: '비어 있음', shelf: '선반', drawers: '서랍' };
const SEAT = { board: '나무판', cushion: '쿠션' };
const CASE = ['shelf', 'drawers', 'cabinet', 'wardrobe', 'tvbench', 'shoecabinet', 'display', 'sideboard', 'slimcabinet', 'locker', 'storagebench']; // 상자에 앞면을 붙여 그리는 종류
const TIERS = ['wirerack', 'laddershelf', 'trolley', 'cornershelf']; // front의 줄 수가 단 수인 종류
g.Shape.family({
  types: {
    tvbench: '거실장', wardrobe: '옷장', drawers: '서랍장, 협탁', shelf: '책장, 선반', cabinet: '수납장, 장식장',
    shoecabinet: '신발장', wirerack: '철제 선반(네 기둥에 철망이나 판)', laddershelf: '사다리 선반', display: '유리 장식장', sideboard: '다리 달린 낮고 긴 사이드보드',
    slimcabinet: '폭이 좁은 틈새 수납장', openwardrobe: '문 없이 봉이 보이는 옷장', plasticdrawers: '플라스틱 서랍장', storagebench: '앉을 수 있는 수납 벤치', trolley: '바퀴 달린 트롤리', locker: '철제 사물함, 캐비닛', cornershelf: '코너 선반',
  },
  // 이름에서 종류 알아보기. 가장 뒤에서 끝나는 말이 이기고, 같은 자리에서 끝나면 앞에 적은 것이 이긴다. 셋째 칸이 1이면 다른 말이 없을 때만 본다
  names: [
    ['shoecabinet', /신발장|슈즈\s?랙|신발\s?(?:정리대|수납장|선반)|shoe\s?(?:cabinet|rack)/],
    ['wirerack', /철제\s?(?:선반|랙|렉|앵글)|메탈\s?(?:랙|렉|선반)|스피드\s?(?:랙|렉)|앵글\s?(?:선반|랙)|무볼트\s?(?:선반|랙|앵글)?|조립식\s?(?:선반|앵글)|와이어\s?(?:선반|랙)|경량\s?랙|wire\s?(?:rack|shelf|shelving)/],
    ['laddershelf', /사다리(?:형|식)?\s?(?:선반|책장)|ladder\s?shel(?:f|ving)/],
    ['display', /유리\s?(?:장식장|진열장|수납장|장)|피규어\s?(?:장식장|진열장|장)|display\s?cabinet|vitrine/],
    ['sideboard', /사이드보드|뷔페장|콘솔장|sideboard|credenza/],
    ['slimcabinet', /틈새\s?(?:수납장|서랍장|선반|수납|장)/],
    ['openwardrobe', /오픈\s?(?:형\s?)?(?:옷장|장롱|드레스룸)|시스템\s?(?:옷장|행거)|드레스룸\s?행거|open\s?wardrobe/],
    ['plasticdrawers', /플라스틱\s?(?:서랍장|서랍|수납장)|리빙\s?서랍장|서랍\s?수납함/],
    ['storagebench', /수납\s?벤치|벤치\s?(?:수납장|신발장)|현관\s?벤치|storage\s?bench/],
    ['trolley', /트롤리|(?:주방|수납|이동식)\s?(?:왜건|웨건|카트)|이동식\s?(?:선반|수납장)|trolley|utility\s?cart/],
    ['locker', /사물함|락커|로커|철제\s?(?:캐비닛|캐비넷|옷장)|locker/],
    ['cornershelf', /코너\s?(?:선반|책장|수납장|장식장|장)|corner\s?shel(?:f|ving)/],
    ['tvbench', /거실장|tv\s?장|티비장|tv\s?bench|tv\s?다이|티비다이|(?:tv|티비)\s?(?:선반|받침대|스탠드)/],
    ['wardrobe', /옷장|장롱|붙박이|드레스룸|이불장|자개장|wardrobe|캐비닛장/],
    ['drawers', /서랍장|협탁|chest|drawer/],
    ['drawers', /서랍/, 1],
    ['shelf', /책장|책꽂이|선반|선반유닛|수납\s?선반|bookcase|shel(f|ving)|진열대|렉\b/],
    ['cabinet', /수납장|장식장|찬장|렌지대|레인지대|주방장|그릇장|캐비닛|캐비넷|냉장고\s?장|cabinet|진열장/],
  ],
  keys: { openBack: 'flag', doorStyle: DOOR, caseTop: TOP, caseSide: SIDE, boards: BOARDS, frontFit: FIT, baskets: BASKET, cols: 'rows', deck: DECK, ladder: LADDER, bays: [1, 4, 'int'], hangUnder: UNDER, seeThrough: 'flag', benchSeat: SEAT },
  legs: { arch: '가운데가 아치로 파인 받침' },
  rules: `수납 가구: doorStyle 문과 서랍의 앞판: ${list(DOOR)} / caseTop: ${list(TOP)} / caseSide 옆면: ${list(SIDE)} / boards 판 두께: ${list(BOARDS)} / frontFit: ${list(FIT)} / baskets 뚫린 칸에 든 것: ${list(BASKET)} / openBack 뒤가 뚫렸으면 true
  - cols: 서랍 줄과 문이 좌우로 나란하면 front 대신 왼쪽부터 세로 한 줄씩 적고 글자는 위에서 아래. 예: 문, 서랍 3개, 문이면 ["P","DDD","P"]. wirerack, laddershelf, trolley, cornershelf는 front의 줄 수가 단 수(3단이면 ["O","O","O"])
  - deck 선반 바닥: ${list(DECK)} / ladder: ${list(LADDER)} / openwardrobe는 bays 칸 수 1~4, hangUnder 봉 아래: ${list(UNDER)} / seeThrough 속이 비치는 서랍이면 true / benchSeat 앉는 면: ${list(SEAT)}`,
  fill(s, w, d, h, D, n) { // 빈 항목을 이 종류의 흔한 모양으로 채운다. D는 비어 있는 항목만 채운다
    const t = s.type, doors = (unit, max) => 'P'.repeat(Math.min(max, n(w, unit)));
    if (s.caseSide === 'frame' && (CASE.includes(t) || t === 'openwardrobe')) D({ legColor: '#2b2b2e', legFinish: 'metal' });
    if (t === 'tvbench') D({ front: [w > 1500 ? 'DOOD' : 'DOD'], handle: 'gap', legs: h > 420 ? 'taper' : 'plinth', color: '#c79a66', finish: 'wood' });
    if (t === 'wardrobe') D({ front: [s.doorStyle === 'sliding' ? 'P'.repeat(clamp(n(w, 800), 2, 4)) : doors(480, 8)], handle: s.doorStyle === 'sliding' ? 'none' : 'bar', legs: 'plinth', color: '#efede7', frontFit: 'overlay' });
    if (t === 'drawers') D({ front: rep(w > 1100 ? 'DD' : 'D', Math.max(2, n(h, 210))), handle: 'bar', legs: 'plinth', color: '#efede7' });
    if (t === 'shelf') D({ front: rep('O'.repeat(Math.min(6, n(w, 800))), n(h, 340)), legs: h > 900 ? 'plinth' : 'none', color: '#f1efe9' });
    if (t === 'cabinet') D({ front: h > 1400 ? ['G'.repeat(Math.min(4, n(w, 450))) + '3', doors(450, 4) + '2'] : [doors(450, 5)], handle: 'knob', legs: 'plinth', color: '#efede7' });
    if (t === 'shoecabinet') { // 얇으면 앞으로 젖히는 칸, 높으면 가운데에 뚫린 칸, 그 사이는 다리 위에 문
      if (d <= 280) D({ front: rep(w > 900 ? 'DD' : 'D', clamp(n(h, 400), 2, 4)), handle: 'gap', legs: h > 700 ? 'block' : 'plinth', legHeight: h > 700 ? Math.min(120, h * .1) : undefined });
      else if (h > 1500) D({ front: [doors(450, 4) + '5', 'O1', doors(450, 4) + '4'], handle: 'bar', legs: 'plinth' });
      else D({ front: [doors(450, 4)], handle: 'bar', legs: h > 700 ? 'block' : 'plinth', legHeight: h > 700 ? Math.min(150, h * .14) : undefined });
      D({ color: '#efede7' });
    }
    if (t === 'wirerack') { D({ front: rep('O', clamp(n(h, 400) + 1, 2, 6)), deck: 'wire' }); D(s.deck === 'board' ? { color: '#2d2e31', topColor: '#d9bd8e', topFinish: 'wood' } : { color: '#c4c7cb' }); D({ finish: 'metal', legs: 'none' }); }
    if (t === 'laddershelf') D({ front: rep('O', clamp(n(h, 380), 3, 6)), ladder: 'lean', finish: s.color ? 'paint' : 'wood', color: '#c79a66', legs: 'none' });
    if (t === 'display') D({ front: ['G'.repeat(Math.min(3, n(w, 500)))], caseSide: 'glass', handle: 'knob', legs: 'plinth', color: '#efede7' });
    if (t === 'sideboard') { if (!s.front && !s.cols && w >= 1100) s.cols = w >= 1700 ? ['P', 'P', 'DDD', 'P'] : ['P', 'DDD', 'P']; D({ front: [doors(480, 4)], handle: 'knob', legs: 'taper', finish: s.color ? 'paint' : 'wood', color: '#c79a66' }); }
    if (t === 'slimcabinet') D({ front: rep('D', clamp(n(h, 210), 2, 6)), handle: 'gap', legs: 'caster', color: '#f4f3ef' });
    if (t === 'openwardrobe') D({ front: ['O'], bays: clamp(n(w, 800), 1, 4), hangUnder: 'shelf', caseSide: 'panel', legs: 'none', color: '#efede7' });
    if (t === 'plasticdrawers') { D({ front: rep('D', clamp(n(h, 210), 2, 7)), seeThrough: true, legs: h > 500 ? 'caster' : 'none', color: '#f2f2f0', handle: 'none' }); D({ frontColor: s.seeThrough ? '#d3e2ea' : '#e6e4de' }); }
    if (t === 'storagebench') { D({ front: ['O'.repeat(clamp(n(w, 330), 1, 4))], benchSeat: 'board', handle: 'none', legs: 'none', finish: s.color ? 'paint' : 'wood', color: '#c79a66' }); if (s.benchSeat === 'cushion') D({ seatColor: '#a9a59c' }); }
    if (t === 'trolley') D({ front: rep('O', 3), deck: 'solid', legs: 'caster', color: '#e9e7e1', finish: 'metal' });
    if (t === 'locker') D({ front: [doors(380, 4)], handle: 'none', legs: 'none', color: '#b9bec4', finish: 'metal' });
    if (t === 'cornershelf') D({ front: rep('O', clamp(n(h, 350), 2, 6)), legs: 'none', finish: s.color ? 'paint' : 'wood', color: '#c79a66' });
  },
  hint(s, q, num, w, d, h) { // 이름(q, 소문자)에서 읽을 수 있는 특징
    const tier = num(/(\d)\s*단/), cell = num(/(\d{1,2})\s*칸/), pair = q.match(/(?:^|[^\d])([1-6])\s*[x×*]\s*([1-6])(?!\d)/), doors = num(/(\d)\s*(?:도어|문|door)/), t = s.type;
    if (t === 'drawers' && (tier || cell)) { const k = tier || cell; s.front = w > 1100 && !tier && k % 2 === 0 ? rep('DD', k / 2) : rep(w > 1100 ? 'DD' : 'D', k); }
    else if (t === 'drawers' && /협탁|나이트\s?스탠드/.test(q) && h >= 380 && h < 640) { s.front = ['D', 'O']; s.legs = 'taper'; } // 서랍 하나에 뚫린 칸, 짧은 다리
    if (t === 'shelf' && pair) { const a = +pair[1], b = +pair[2], c = w >= h ? Math.max(a, b) : Math.min(a, b); s.front = rep('O'.repeat(c), a * b / c); }
    else if (t === 'shelf' && tier) s.front = rep('O'.repeat(Math.min(6, Math.max(1, Math.round(w / 800)))), tier);
    if (['wardrobe', 'cabinet', 'shoecabinet', 'locker', 'display'].includes(t) && doors) s.front = [(t === 'display' ? 'G' : 'P').repeat(Math.min(8, doors))];
    if (CASE.includes(t)) {
      if (/갤러리|루버/.test(q)) s.doorStyle = 'louver'; else if (/템바/.test(q)) s.doorStyle = 'groove'; else if (/라탄|케인/.test(q) && !/바구니/.test(q)) s.doorStyle = 'cane'; else if (/미닫이|슬라이딩/.test(q)) s.doorStyle = 'sliding'; else if (/몰딩|셰이커|쉐이커/.test(q)) s.doorStyle = 'frame';
      if (/바구니/.test(q)) s.baskets = /라탄/.test(q) ? 'rattan' : 'fabric';
    }
    if (t === 'wardrobe' && !doors) {
      if (/이불장/.test(q)) { const c = Math.min(4, Math.max(1, Math.round(w / 500))); s.front = ['P'.repeat(c) + '3', 'D'.repeat(Math.min(2, c)) + '1']; } // 큰 문 아래에 서랍
      if (/거울/.test(q)) { const c = Math.min(8, Math.max(2, Math.round(w / (s.doorStyle === 'sliding' ? 800 : 480)))); s.front = ['M' + 'P'.repeat(c - 1)]; }
    }
    if (t === 'cabinet' && /렌지대|레인지대/.test(q)) { const c = w > 500 ? 'PP' : 'P'; s.front = h > 1300 ? [c + '3', 'O3', w > 500 ? 'DD1' : 'D1', c + '3'] : ['O2', c + '3']; } // 가운데에 전자레인지를 놓는 뚫린 칸
    if (TIERS.includes(t) && tier) s.front = rep('O', tier);
    if (t === 'plasticdrawers' && (tier || cell)) s.front = rep('D', tier || cell);
    if (t === 'wirerack') { if (/스피드|앵글|무볼트|경량|조립식/.test(q)) s.deck = 'board'; if (/바퀴|이동식/.test(q)) s.legs = 'caster'; }
    if (t === 'laddershelf' && /a\s?자|a형|접이/.test(q)) s.ladder = 'aframe';
    if (t === 'locker') { const c = num(/(\d)\s*인/); if (c) s.front = rep('P'.repeat(Math.min(6, Math.max(1, Math.round(w / 380)))), Math.max(1, Math.round(c / Math.max(1, Math.round(w / 380))))); else if (tier) s.front = rep('P'.repeat(Math.min(6, Math.max(1, Math.round(w / 380)))), tier); }
    if (t === 'storagebench' && /쿠션|방석/.test(q)) s.benchSeat = 'cushion';
    if (t === 'openwardrobe') { if (/서랍/.test(q)) s.hangUnder = 'drawers'; if (/철제|스틸|파이프|시스템/.test(q)) s.caseSide = 'frame'; }
  },
});
})(typeof window === 'undefined' ? globalThis : window);
