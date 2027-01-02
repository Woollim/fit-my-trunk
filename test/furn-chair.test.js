// 의자 묶음(shapes/chair.js, furn/chair.js): 종류와 변수를 어떻게 섞어도 그려지고, 판정한 바깥 치수를 넘지 않으며, 휴대폰에서 무겁지 않은지 본다
const test = require('node:test'), assert = require('node:assert/strict');
global.window = globalThis;
const T = global.THREE = require('../vendor/three-r128.min.js');
require('../js/core/shape.js'); require('../js/3d/furnmodel.js');
const TYPES = ['office', 'stool', 'chair', 'barstool', 'bench', 'folding', 'shell', 'floor', 'highchair', 'rocker', 'camping', 'papasan'];
const PICK = { chairBack: ['none', 'slat', 'spindle', 'panel', 'rattan', 'cushion', 'cross', 'mesh', 'racing', 'rail'], chairSeat: ['flat', 'cushion', 'saddle', 'woven'], chairArm: ['post', 'loop', 'pad', 't'], campStyle: ['quad', 'director', 'relax', 'moon'], legs: Object.keys(Shape.LEGS) };
const SIZES = [[450, 520, 850], [1500, 500, 800], [400, 400, 400], [450, 80, 900], [900, 450, 90], [60, 700, 1900], [2600, 1500, 850], [120, 90, 60]];

function look(shape, w, d, h, name) {
  assert.deepEqual(Shape.check(shape), [], name); const s = Shape.of({ shape }, [w, d, h]), m = FurnModel.build(T, { shape: s }, w, d, h), hi = [0, 0, 0], size = [w, h, d]; let n = 0;
  m.traverse(q => { if (!q.geometry) return; for (const a of [q.geometry.attributes.position, q.geometry.attributes.normal]) for (let i = 0; i < a.count; i++) [a.getX(i), a.getY(i), a.getZ(i)].forEach((c, e) => { assert.ok(Number.isFinite(c), name + ' 숫자가 아님'); if (a === q.geometry.attributes.position) { hi[e] = Math.max(hi[e], Math.abs(c) * 2000); n++; } }); });
  assert.ok(n > 0, name + ' 빈 모양'); size.forEach((v, a) => assert.ok(hi[a] <= v + .05, `${name}: ${hi} > ${size}`)); assert.ok(m.userData.tris <= 12000, `${name} 삼각형 ${m.userData.tris}`);
  FurnModel.dispose(m); return hi;
}
test('의자의 종류, 변수, 다리를 하나씩 바꿔도 바깥 치수 안에서 그려진다', () => {
  for (const type of TYPES) for (const [w, d, h] of SIZES) {
    look({ type, source: 'photo' }, w, d, h, `${type} ${[w, d, h]}`);
    for (const key in PICK) for (const v of PICK[key]) look({ type, source: 'photo', [key]: v, arms: true }, w, d, h, `${type} ${key}=${v} ${[w, d, h]}`);
    for (const more of [{ folded: true }, { folded: false, headrest: true, footRing: true, babyTray: true, round: true }, { headrest: false, footRing: false, babyTray: false, round: false, legs: 'none' }, { chairBack: 'cushion', chairSeat: 'cushion', chairArm: 'pad', seatColor: '#aa3322', color: '#223344', finish: 'leather', legs: 'cantilever' }]) look({ type, source: 'photo', ...more }, w, d, h, `${type} ${JSON.stringify(more)} ${[w, d, h]}`);
  }
});
test('보통 크기의 의자는 상자를 거의 채운다', () => {
  for (const [type, w, d, h] of [['chair', 450, 520, 850], ['barstool', 400, 400, 750], ['bench', 1200, 350, 450], ['folding', 450, 480, 800], ['shell', 470, 530, 820], ['floor', 450, 560, 520], ['highchair', 560, 620, 900], ['rocker', 620, 850, 1000], ['camping', 560, 560, 850], ['papasan', 1000, 950, 850], ['office', 650, 650, 1150]])
    look({ type, source: 'photo' }, w, d, h, type).forEach((v, a) => assert.ok(v > [w, h, d][a] * .9, `${type} 너무 작음 ${a}`));
});
test('의자 이름으로 종류와 특징을 알아본다', () => {
  const g = (name, ...size) => Shape.of({ name }, size.length ? size : [450, 500, 850]);
  for (const [n, t] of [['바 스툴', 'barstool'], ['홈바 의자', 'barstool'], ['아일랜드 식탁 의자', 'barstool'], ['원목 벤치', 'bench'], ['벤치 의자', 'bench'], ['식탁 벤치', 'bench'], ['피아노 의자', 'bench'], ['접이식 의자', 'folding'], ['폴딩 체어', 'folding'], ['쉘 체어', 'shell'], ['에펠 의자', 'shell'], ['좌식 의자', 'floor'], ['유아 식탁 의자', 'highchair'], ['아기 의자', 'highchair'], ['하이체어', 'highchair'], ['캠핑 의자', 'camping'], ['접이식 캠핑 의자', 'camping'], ['릴렉스 체어', 'camping'], ['파파산 라탄 의자', 'papasan'], ['로킹 체어', 'rocker'],
    ['게이밍의자', 'office'], ['시디즈 T50 의자', 'office'], ['화장대 의자', 'stool'], ['소파 스툴', 'stool'], ['받침대 의자', 'chair'], ['식탁 의자', 'chair'], ['식탁 의자 세트', 'table'], ['책상 의자 별도', 'desk']]) assert.equal(g(n).type, t, n);
  assert.notEqual(g('벤치프레스').type, 'bench');
  assert.equal(g('게이밍 의자').chairBack, 'racing'); assert.equal(g('게이밍 의자').headrest, true); assert.equal(g('메쉬 사무용 의자').chairBack, 'mesh'); assert.equal(g('사무용 의자').chairBack, 'cushion');
  assert.equal(g('라탄 의자').chairBack, 'rattan'); assert.equal(g('피아노 의자', 750, 350, 500).chairSeat, 'cushion'); assert.equal(g('원목 벤치', 1200, 350, 450).chairBack, 'none'); assert.equal(g('등받이 벤치', 1500, 550, 850).chairBack, 'slat');
  assert.equal(g('캠핑 감독 의자').campStyle, 'director'); assert.equal(g('접이식 의자', 450, 80, 900).folded, true); assert.equal(g('접이식 의자', 450, 480, 800).folded, false); assert.equal(g('캠핑 의자', 160, 160, 900).folded, true);
  assert.equal(g('바 스툴', 400, 400, 750).chairBack, 'none'); assert.equal(g('회전 바 스툴').legs, 'pedestal');
});
test('의자 변수의 형식을 검사한다', () => {
  for (const s of [{ chairBack: 'x' }, { chairSeat: 1 }, { chairArm: 'arm' }, { campStyle: 'tent' }, { headrest: 'yes' }, { folded: 1 }, { legs: 'rocking' }]) assert.ok(Shape.check({ type: 'chair', source: 'photo', ...s }).length, JSON.stringify(s));
  assert.deepEqual(Shape.clean({ type: 'barstool', chairBack: 'rail', chairSeat: 'bad', legs: 'star', footRing: true, source: 'photo' }), { type: 'barstool', source: 'photo', legs: 'star', chairBack: 'rail', footRing: true });
  for (const k of ['chairBack', 'chairSeat', 'chairArm', 'campStyle', 'headrest', 'footRing', 'babyTray', 'folded', 'cantilever', 'barstool', 'papasan']) assert.ok(Shape.RULES.includes(k), k);
});
