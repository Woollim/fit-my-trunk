// 수납 가구 묶음(shapes/storage.js, furn/storage.js): 이름으로 알아보는 종류, 변수 조합마다 바깥 치수와 삼각형 수
const test = require('node:test'), assert = require('node:assert/strict');
global.window = globalThis;
const T = global.THREE = require('../vendor/three-r128.min.js');
require('../js/core/shape.js'); require('../js/3d/furnmodel.js');

const NEW = ['shoecabinet', 'wirerack', 'laddershelf', 'display', 'sideboard', 'slimcabinet', 'openwardrobe', 'plasticdrawers', 'storagebench', 'trolley', 'locker', 'cornershelf'];
function extent(m) { m.updateMatrixWorld(true); const v = new T.Vector3(), hi = [0, 0, 0]; m.traverse(q => { if (!q.geometry) return; const P = q.geometry.attributes.position; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(q.matrixWorld); [v.x, v.y, v.z].forEach((c, a) => { assert.ok(Number.isFinite(c)); hi[a] = Math.max(hi[a], Math.abs(c) * 2000); }); } }); return hi; }

test('수납 가구를 이름으로 알아본다', () => {
  const g = (name, w = 800, d = 400, h = 1200) => Shape.of({ name }, [w, d, h]);
  for (const [n, t] of [['신발장', 'shoecabinet'], ['현관 신발 수납장', 'shoecabinet'], ['철제 선반 4단', 'wirerack'], ['스피드랙 5단', 'wirerack'], ['메탈랙', 'wirerack'], ['사다리 선반', 'laddershelf'], ['유리 장식장', 'display'], ['피규어 진열장', 'display'], ['월넛 사이드보드', 'sideboard'], ['틈새 수납장', 'slimcabinet'], ['오픈형 옷장', 'openwardrobe'], ['시스템 행거', 'openwardrobe'], ['플라스틱 서랍장 5단', 'plasticdrawers'], ['현관 수납 벤치', 'storagebench'], ['주방 트롤리', 'trolley'], ['이동식 선반', 'trolley'], ['철제 사물함', 'locker'], ['철제 캐비닛', 'locker'], ['코너 선반', 'cornershelf'],
    // 전부터 알아보던 것은 그대로
    ['세탁기 선반', 'shelf'], ['5단 책장', 'shelf'], ['침대 협탁', 'drawers'], ['전자레인지대', 'cabinet'], ['냉장고장', 'cabinet'], ['장식장', 'cabinet'], ['이불장', 'wardrobe'], ['미닫이 옷장', 'wardrobe'], ['거실장', 'tvbench'], ['사다리', null], ['캠핑 웨건', null]]) if (t) assert.equal(g(n).type, t, n); else assert.ok(!NEW.includes(g(n).type), n);
  assert.equal(g('철제 선반 4단').front.length, 4); assert.equal(g('스피드랙 5단').deck, 'board'); assert.equal(g('플라스틱 서랍장 5단').front.length, 5);
  assert.equal(g('미닫이 옷장', 1600, 600, 2000).doorStyle, 'sliding'); assert.equal(g('갤러리 신발장').doorStyle, 'louver'); assert.equal(g('템바 거실장').doorStyle, 'groove'); assert.equal(g('라탄 수납장').doorStyle, 'cane');
  assert.deepEqual(g('이불장', 1000, 600, 1950).front, ['PP3', 'DD1']); assert.deepEqual(g('원목 협탁', 450, 400, 550).front, ['D', 'O']); assert.ok(g('렌지대', 600, 400, 1700).front.some(r => /O/.test(r)));
  assert.equal(g('쿠션 수납 벤치').benchSeat, 'cushion'); assert.deepEqual(g('사이드보드', 1500, 420, 750).cols, ['P', 'DDD', 'P']);
});

test('수납 가구의 항목을 검사한다', () => {
  for (const s of [{ doorStyle: 'louver' }, { caseTop: 'crown' }, { caseSide: 'glass' }, { boards: 'thick' }, { frontFit: 'overlay' }, { baskets: 'rattan' }, { cols: ['P', 'DDD2', 'P'] }, { deck: 'wire' }, { ladder: 'aframe' }, { bays: 3 }, { hangUnder: 'drawers' }, { seeThrough: true }, { benchSeat: 'cushion' }, { legs: 'arch' }]) assert.deepEqual(Shape.check({ type: 'cabinet', source: 'photo', ...s }), [], JSON.stringify(s));
  for (const s of [{ doorStyle: 'x' }, { cols: ['X'] }, { bays: 9 }, { deck: true }]) assert.ok(Shape.check({ type: 'cabinet', source: 'photo', ...s }).length, JSON.stringify(s));
  for (const t of NEW) assert.ok(Shape.RULES.includes(t), t);
});

test('변수를 어떻게 골라도 바깥 치수를 넘지 않고 가볍다', () => {
  const SIZES = [[800, 400, 1200], [1800, 450, 500], [450, 400, 550], [200, 450, 850], [2400, 620, 2200], [60, 700, 1900], [120, 90, 60], [900, 2000, 300]];
  const MORE = [{}, { doorStyle: 'frame', caseTop: 'over', legs: 'arch', handle: 'knob' }, { doorStyle: 'louver', caseTop: 'crown', frontFit: 'overlay', front: ['PPPP'] }, { doorStyle: 'groove', caseSide: 'post', boards: 'thick', front: ['DD', 'PP'] }, { doorStyle: 'cane', caseSide: 'frame', legs: 'caster', front: ['PP', 'OO'], baskets: 'rattan' },
    { doorStyle: 'sliding', front: ['PMP'] }, { cols: ['P', 'DDD2', 'O', 'G'], caseSide: 'glass', handle: 'bar' }, { front: ['OOOO', 'OOOO', 'OOOO', 'OOOO'], baskets: 'fabric', boards: 'thin', openBack: true },
    { front: ['O', 'O', 'O', 'O', 'O', 'O', 'O', 'O'], deck: 'wire', ladder: 'aframe', bays: 4, hangUnder: 'drawers', caseSide: 'frame', seeThrough: false, benchSeat: 'cushion', legs: 'caster', round: true },
    { front: ['O', 'O'], deck: 'board', ladder: 'flat', bays: 1, hangUnder: 'none', caseSide: 'post', legs: 'none' }, { front: ['DD', 'DD', 'DD', 'DD', 'DD', 'DD'], deck: 'solid', ladder: 'lean', hangUnder: 'shelf', seeThrough: true }];
  let worst = 0;
  for (const type of ['shelf', 'drawers', 'cabinet', 'wardrobe', 'tvbench', ...NEW]) for (const [w, d, h] of SIZES) for (const more of MORE) {
    const shape = Shape.of({ shape: { type, source: 'photo', ...more } }, [w, d, h]), name = `${type} ${[w, d, h]} ${JSON.stringify(more)}`; assert.equal(shape.guessed, false, name);
    const m = FurnModel.build(T, { shape }, w, d, h), hi = extent(m); [w, h, d].forEach((s, a) => assert.ok(hi[a] <= s + .05, `${name}: ${hi}`));
    assert.ok(m.userData.tris > 0 && m.userData.tris <= (w > 2000 ? 20000 : 12000), `${name} 삼각형 ${m.userData.tris}`); worst = Math.max(worst, m.userData.tris); // 아주 큰 것은 공통 손잡이만으로 1만 2천을 넘는다
    if (Math.min(w, d, h) >= 200) [w, h, d].forEach((s, a) => assert.ok(hi[a] > s * .93, `${name} 너무 작음: ${hi}`)); // 판정한 상자를 거의 채운다
    const bare = FurnModel.build(T, { shape: { ...shape, legs: 'none', legHeight: undefined } }, w, d, h); extent(bare); // 분해한 몸통처럼 다리 없이도 그려진다
    FurnModel.dispose(m); FurnModel.dispose(bare);
  }
  console.log('가장 무거운 수납 가구 삼각형', worst);
});
