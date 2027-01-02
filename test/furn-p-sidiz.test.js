// 시디즈 의자의 제품 전용 모형: 이름으로 알아보는지, 어떤 크기와 방향에도 바깥 치수를 넘지 않는지 본다
const test = require('node:test'), assert = require('node:assert/strict');
global.window = globalThis;
const T = global.THREE = require('../vendor/three-r128.min.js');
require('../js/core/shape.js'); require('../js/3d/furnmodel.js');

function inside(m, size, name) {
  m.updateMatrixWorld(true); const v = new T.Vector3(), hi = [0, 0, 0]; let n = 0;
  m.traverse(q => { if (!q.geometry) return; const P = q.geometry.attributes.position, N = q.geometry.attributes.normal; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(q.matrixWorld); [v.x, v.y, v.z].forEach((c, a) => { assert.ok(Number.isFinite(c), name + ' 숫자가 아님'); hi[a] = Math.max(hi[a], Math.abs(c) * 2000); }); assert.ok(Number.isFinite(N.getX(i)) && Number.isFinite(N.getY(i)) && Number.isFinite(N.getZ(i)), name + ' 법선'); n++; } });
  assert.ok(n > 0, name + ' 빈 모양'); size.forEach((s, a) => assert.ok(hi[a] <= s + .05, `${name}: ${hi} > ${size}`)); return hi;
}
const model = o => Shape.of({ parts: [{ w: 680, d: 650, h: 1200 }], ...o }).model;
const NAMES = { 'sidiz-t50': ['시디즈 T50', '시디즈 T50 AIR 메쉬 의자', 'SIDIZ T500HLDA', '시디즈 t-50 화이트쉘'], 'sidiz-t80': ['시디즈 T80', '시디즈 T800HLDA'], 'sidiz-t60': ['시디즈 T60 에어', 'sidiz t60'], 'sidiz-t40': ['시디즈 T40', '시디즈 T400HLDA'], 'sidiz-t20': ['시디즈 T20 탭', '시디즈 T20 TIDE'], 'sidiz-ringo': ['시디즈 링고', '시디즈 링고 의자 핑크', 'SIDIZ RINGO'] };

test('이름으로 시디즈 의자를 알아본다', () => {
  for (const id in NAMES) for (const name of NAMES[id]) assert.equal(model({ name }), id, name);
  assert.equal(model({ brand: '시디즈', name: 'T50' }), 'sidiz-t50'); assert.equal(model({ brand: '시디즈', name: '의자', model: 'T500HLDA' }), 'sidiz-t50');
  assert.equal(model({ brand: '시디즈', name: '학생 의자', aliases: ['링고'] }), 'sidiz-ringo');
  assert.equal(Shape.of({ name: '시디즈 T50', parts: [{ w: 680, d: 650, h: 1200 }] }).guessed, false);
});
test('비슷한 다른 이름은 잡지 않는다', () => {
  for (const name of ['시디즈 T500', '시디즈 T55', '시디즈 T25', '시디즈 T90', 'T50 의자', '듀오백 T50', '링고 의자', '시디즈 GC PRO', '시디즈 아띠', '시디즈 ST50', '시디즈 T5000', '시디즈 T800']) assert.equal(model({ name }), undefined, name);
  assert.equal(model({ name: '시디즈 T50', shape: { type: 'office', source: 'photo', model: 'sidiz-t80' } }), 'sidiz-t80'); // 기록이 정한 것은 바꾸지 않는다
});
test('어떤 크기와 방향에도 바깥 치수를 넘지 않고 가볍다', () => {
  const SIZES = [[680, 650, 1210], [640, 620, 980], [720, 700, 1290], [590, 580, 860], [400, 400, 400], [60, 700, 1900], [2600, 1500, 850], [120, 90, 60]];
  for (const id in NAMES) for (const more of [{}, { arms: false, color: '#d94f4f', legColor: '#e8e6e0' }]) for (const [w, d, h] of SIZES) {
    const shape = Shape.of({ shape: { type: 'office', source: 'photo', model: id, ...more } }, [w, d, h]), m = FurnModel.build(T, { shape }, w, d, h);
    inside(m, [w, h, d], `${id} ${[w, d, h]}`); assert.ok(m.userData.tris <= 15000, `${id} 삼각형 ${m.userData.tris}`);
    for (const axes of [[0, 1, 2], [1, 0, 2], [0, 2, 1], [2, 0, 1], [1, 2, 0], [2, 1, 0]]) { const e = [w, d, h], o = { axes, w: e[axes[0]], l: e[axes[1]], h: e[axes[2]] }, hi = inside(FurnModel.oriented(T, { shape }, o), [o.l, o.h, o.w], `${id} ${axes}`); if (more.arms !== false && w > 500 && w < 800 && h > 800) hi.forEach((x, a) => assert.ok(x > [o.l, o.h, o.w][a] * .93, `${id} ${[w, d, h]} ${axes} 너무 작음 ${hi}`)); }
  }
});
