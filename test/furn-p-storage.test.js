// 제품 전용 모형(이케아 수납 가구): 이름으로 알아보는지, 비슷한 이름은 잡지 않는지, 어떤 크기와 방향에서도 바깥 치수를 넘지 않는지 본다
const test = require('node:test'), assert = require('node:assert/strict');
global.window = globalThis;
const T = global.THREE = require('../vendor/three-r128.min.js');
require('../js/core/shape.js'); require('../js/3d/furnmodel.js');

function inside(m, size, name) {
  m.updateMatrixWorld(true); const v = new T.Vector3(), hi = [0, 0, 0]; let n = 0;
  m.traverse(q => { if (!q.geometry) return; const P = q.geometry.attributes.position, N = q.geometry.attributes.normal; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(q.matrixWorld); [v.x, v.y, v.z].forEach((c, a) => { assert.ok(Number.isFinite(c), name + ' 숫자가 아님'); hi[a] = Math.max(hi[a], Math.abs(c) * 2000); }); assert.ok(Number.isFinite(N.getX(i)), name + ' 법선'); n++; } });
  assert.ok(n > 0, name + ' 빈 모양'); size.forEach((s, a) => assert.ok(hi[a] <= s + .05, `${name}: ${hi} > ${size}`)); return hi;
}
// id: [알아봐야 하는 이름들, 흔한 크기 [가로, 세로, 높이]]
const PRODUCTS = {
  'ikea-kallax': [['이케아 칼락스 2x4', 'IKEA KALLAX 77x147', '칼락스 선반유닛'], [765, 390, 1465]],
  'ikea-billy': [['이케아 빌리 책장', 'billy bookcase', '빌리 80x28x202'], [800, 280, 2020]],
  'ikea-malm-chest': [['이케아 말름 6칸 서랍장', 'malm chest of 4 drawers', '말름 4칸'], [800, 480, 1230]],
  'ikea-hemnes-tv': [['이케아 헴네스 TV 장식장', 'hemnes tv bench', '헴네스 거실장'], [1480, 470, 570]],
  'ikea-lack-tv': [['이케아 라크 TV 장식장', 'lack tv bench'], [1600, 350, 360]],
  'ikea-lack-side': [['이케아 라크 보조테이블', 'lack side table', '라크 커피테이블'], [550, 550, 450]],
  'ikea-pax': [['이케아 팍스 옷장', 'IKEA PAX', '팍스 옷장 100x60x201'], [1000, 600, 2010]],
  'ikea-platsa': [['이케아 플랏사 옷장', 'platsa wardrobe'], [1800, 570, 1230]],
  'ikea-idasen': [['이케아 이도센 서랍장', 'IDÅSEN 이동식서랍유닛', 'idasen drawer unit', '이도센 도어수납장'], [420, 470, 610]],
  'ikea-nordli': [['이케아 노르들리 6칸 서랍장', 'nordli chest of 6 drawers'], [1600, 470, 540]],
  'ikea-besta': [['이케아 베스토 TV장식장', 'BESTÅ tv bench', '베스토 수납장'], [1200, 400, 380]],
};
test('이름으로 제품을 알아보고 짐작이 아니라고 알린다', () => {
  for (const id in PRODUCTS) for (const name of PRODUCTS[id][0]) { const s = Shape.of({ name }, PRODUCTS[id][1]); assert.equal(s.model, id, name); assert.equal(s.guessed, false, name); assert.deepEqual(Shape.check({ type: s.type, source: 'photo', model: id }), []); }
  assert.equal(Shape.of({ brand: 'IKEA', name: '말름 6칸 서랍장 80×123', model: 'MALM 403.546.45', aliases: ['말름 80x123'] }).model, 'ikea-malm-chest');
});
test('비슷한 다른 이름은 잡지 않는다', () => {
  for (const name of ['말름 책상', '말름 침대 서랍형', '말름 화장대', '헴네스 서랍장', '헴네스 침대', '클라크 테이블', 'black side table', '블랙 TV 장식장', '이도센 책상', '이도센 책상 서랍 포함', '노르들리 침대', '베스토피아 수납장', '빌리프 책장', '팍스넷 옷장', '칼라 선반', '수납장', '6칸 서랍장'])
    assert.ok(!Object.keys(PRODUCTS).includes(Shape.of({ name }, [800, 400, 1000]).model), name);
});
test('어떤 크기와 방향에서도 바깥 치수를 넘지 않고 가볍다', () => {
  for (const id in PRODUCTS) { const [names, [w, d, h]] = PRODUCTS[id];
    for (const [a, b, c] of [[w, d, h], [w * 1.8, d * 1.1, h * .6], [w * .5, d * .8, h * 1.7], [120, 90, 60], [2600, 700, 2400], [60, 700, 1900]]) for (const more of [{}, { front: ['DPGMO', 'O2'], handle: 'bar', color: '#112233', topColor: '#445566', frontColor: '#778899' }, { front: ['P'], openBack: true, legs: 'taper' }]) {
      const shape = Shape.of({ name: names[0], shape: more.front ? { type: Shape.of({ name: names[0] }, [a, b, c]).type, source: 'photo', ...more } : undefined }, [a, b, c]); assert.equal(shape.model, id);
      const m = FurnModel.build(T, { shape }, a, b, c); inside(m, [a, c, b], `${id} ${[a, b, c]}`); assert.ok(m.userData.tris < 15000, `${id} 삼각형 ${m.userData.tris}`); FurnModel.dispose(m);
    }
    const shape = Shape.of({ name: names[0] }, [w, d, h]); for (const axes of [[0, 1, 2], [1, 0, 2], [0, 2, 1], [2, 0, 1], [1, 2, 0], [2, 1, 0]]) { const e = [w, d, h], o = { axes, w: e[axes[0]], l: e[axes[1]], h: e[axes[2]] }, hi = inside(FurnModel.oriented(T, { shape }, o), [o.l, o.h, o.w], id); hi.forEach((x, i) => assert.ok(x > [o.l, o.h, o.w][i] * .93, `${id} ${axes} 너무 작음`)); }
  }
});
test('칸 수가 크기와 앞면에 맞는다', () => {
  const tris = (name, w, d, h, shape) => FurnModel.build(T, { shape: Shape.of({ name, shape }, [w, d, h]) }, w, d, h).userData.tris;
  assert.ok(tris('칼락스', 1470, 390, 1465) > tris('칼락스', 765, 390, 1465)); assert.ok(tris('칼락스', 765, 390, 1465) > tris('칼락스', 765, 390, 765));
  assert.ok(tris('칼락스', 765, 390, 765, { type: 'shelf', source: 'photo', front: ['OD', 'PO'] }) > tris('칼락스', 765, 390, 765)); // 끼우는 문과 서랍
  assert.ok(tris('말름 6칸 서랍장', 800, 480, 1230) > tris('말름 4칸 서랍장', 800, 480, 1000)); assert.ok(tris('팍스 옷장', 2000, 600, 2360) > tris('팍스 옷장', 1000, 600, 2360));
});
