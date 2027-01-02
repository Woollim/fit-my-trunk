// 제품 전용 모형(그 밖의 의자): 이름으로 알아보는지, 어떤 크기와 방향으로도 바깥 치수를 넘지 않는지 본다
const test = require('node:test'), assert = require('node:assert/strict');
global.window = globalThis;
const T = global.THREE = require('../vendor/three-r128.min.js');
require('../js/core/shape.js'); require('../js/3d/furnmodel.js');

// [제품 id, 알아봐야 하는 이름, 브랜드, 표의 크기(가로, 세로, 높이 mm)]
const ITEMS = [
  ['eames-dsw', '임스 체어 DSW 화이트', '', [465, 550, 830]], ['eames-dsw', 'Eames Plastic Side Chair', 'Vitra', [465, 550, 830]], ['eames-dsr', '임스 체어 DSR 에펠', '', [465, 550, 830]],
  ['steelcase-think', '씽크 체어', '스틸케이스', [700, 620, 1010]], ['steelcase-think', 'Think V2', 'Steelcase', [700, 620, 1010]],
  ['steelcase-leap', '스틸케이스 립 V2', '', [690, 630, 1020]], ['steelcase-leap', 'Leap', 'Steelcase', [690, 630, 1020]],
  ['steelcase-gesture', '스틸케이스 제스처 의자', '', [740, 620, 1040]], ['steelcase-gesture', 'Gesture', 'Steelcase', [740, 620, 1040]],
  ['stokke-tripptrapp', '트립트랩 내추럴', '스토케', [460, 490, 790]], ['stokke-tripptrapp', 'Tripp Trapp', 'Stokke', [460, 490, 790]],
  ['ikea-jarvfjallet', '예르브피엘레트 사무용 팔걸이의자', 'IKEA', [680, 680, 1400]], ['ikea-jarvfjallet', 'JÄRVFJÄLLET', 'IKEA', [680, 680, 1400]],
  ['ikea-poang', '포엥 암체어', 'IKEA', [680, 830, 1000]], ['ikea-poang', 'POÄNG armchair', 'IKEA', [680, 830, 1000]],
];
// 비슷하지만 다른 제품. 전용 모형으로 그리면 안 된다
const OTHERS = ['임스 라운지 체어', 'Eames Lounge Chair and Ottoman', '임스 알루미늄 체어', '임스 행잇올', '스틸케이스 시리즈1', '스틸케이스 암스트립', '스틸케이스 리프트 데스크', '립 체어', '씽크웨이 의자', '제스처 의자', '이케아 포엥 풋스툴', '포엥 흔들의자', '어린이 포엥', '이케아 마르쿠스', '원목 의자', '사무용 의자'];

function inside(m, size, name) {
  m.updateMatrixWorld(true); const v = new T.Vector3(), hi = [0, 0, 0]; let n = 0;
  m.traverse(q => { if (!q.geometry) return; const P = q.geometry.attributes.position, N = q.geometry.attributes.normal; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(q.matrixWorld); [v.x, v.y, v.z].forEach((c, a) => { assert.ok(Number.isFinite(c), name + ' 숫자가 아님'); hi[a] = Math.max(hi[a], Math.abs(c) * 2000); }); assert.ok(Number.isFinite(N.getX(i)) && Number.isFinite(N.getY(i)) && Number.isFinite(N.getZ(i)), name + ' 법선'); n++; } });
  assert.ok(n > 0, name + ' 빈 모양'); size.forEach((s, a) => assert.ok(hi[a] <= s + .05, `${name}: ${hi} > ${size}`));
}

test('제품 이름으로 전용 모형을 고른다', () => {
  for (const [id, name, brand, size] of ITEMS) { const s = Shape.of({ name, brand }, size); assert.equal(s.model, id, `${brand} ${name}`); assert.equal(s.guessed, false); assert.deepEqual(Shape.check({ type: s.type, model: id, source: 'photo' }), []); }
  for (const name of OTHERS) assert.equal(Shape.of({ name }, [600, 600, 900]).model, undefined, name);
  const poang = Shape.of({ name: '포엥 암체어', brand: 'IKEA', shape: { type: 'armchair', bent: true, color: '#b9b0a4', finish: 'fabric', legColor: '#e2c48f', source: 'photo' } }, [680, 830, 1000]); assert.equal(poang.model, 'ikea-poang'); assert.equal(poang.legColor, '#e2c48f'); // 기록의 색은 그대로 둔다
});

test('어떤 크기와 방향으로도 바깥 치수를 넘지 않고, 휴대폰에서도 가볍다', () => {
  for (const [id, name, brand, [w, d, h]] of ITEMS) {
    for (const [a, b, c] of [[w, d, h], [w * .85, d * .9, h * .88], [w * 1.2, d * 1.15, h * 1.1], [1800, 900, 750], [400, 400, 400], [60, 700, 1900], [120, 90, 60]].map(q => q.map(Math.round))) {
      const shape = Shape.of({ name, brand }, [a, b, c]), m = FurnModel.build(T, { shape }, a, b, c); inside(m, [a, c, b], `${id} ${[a, b, c]}`); assert.ok(m.userData.tris <= 15000, `${id} 삼각형 ${m.userData.tris}`);
      for (const color of ['#f4f3ef', '#a63a32']) inside(FurnModel.build(T, { shape: Shape.of({ name, brand, shape: { type: shape.type, color, source: 'photo' } }, [a, b, c]) }, a, b, c), [a, c, b], `${id} ${color}`);
    }
    const shape = Shape.of({ name, brand }, [w, d, h]); for (const axes of [[0, 1, 2], [1, 0, 2], [0, 2, 1], [2, 0, 1], [1, 2, 0], [2, 1, 0]]) { const size = [w, d, h], o = { axes, w: size[axes[0]], l: size[axes[1]], h: size[axes[2]] }; inside(FurnModel.oriented(T, { shape }, o), [o.l, o.h, o.w], `${id} 방향 ${axes}`); }
  }
});
