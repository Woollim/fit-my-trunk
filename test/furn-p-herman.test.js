// 허먼밀러 의자 전용 모형: 이름으로 맞는 제품을 알아보는지, 어떤 크기와 방향으로도 바깥 치수를 넘지 않는지 본다
const test = require('node:test'), assert = require('node:assert/strict');
global.window = globalThis;
const T = global.THREE = require('../vendor/three-r128.min.js');
require('../js/core/shape.js'); require('../js/3d/furnmodel.js');

const NAMES = {
  'hm-aeron': [{ brand: '허먼밀러', name: '에어론 체어 B사이즈' }, { name: 'Herman Miller Aeron Remastered' }, { name: '에어론 풀옵션 세일' }],
  'hm-sayl': [{ brand: '허먼밀러', name: '세일 체어' }, { name: '허먼밀러 세일 의자 블랙' }, { name: 'Herman Miller Sayl' }],
  'hm-mirra': [{ brand: '허먼밀러', name: '미라 2 체어' }, { name: 'Herman Miller Mirra 2' }, { name: '미라2 체어' }],
  'hm-cosm': [{ brand: '허먼밀러', name: '코즘 체어 미드백' }, { name: 'Herman Miller Cosm High Back' }],
  'hm-embody': [{ brand: '허먼밀러', name: '엠바디 체어' }, { name: 'Herman Miller Embody' }, { brand: '로지텍', name: '엠바디 게이밍 체어' }],
};
const OTHERS = ['시디즈 T50', '겨울 세일 사무용 의자', '미라클 의자', '코스모스 의자', 'cosmetic chair', '에어로 메쉬 의자', '허먼밀러 임스 체어', '사무용 의자'];

function inside(m, size, name) {
  m.updateMatrixWorld(true); const v = new T.Vector3(), hi = [0, 0, 0]; let n = 0;
  m.traverse(q => { if (!q.geometry) return; const P = q.geometry.attributes.position, N = q.geometry.attributes.normal; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(q.matrixWorld); [v.x, v.y, v.z].forEach((c, a) => { assert.ok(Number.isFinite(c), name + ' 숫자가 아님'); hi[a] = Math.max(hi[a], Math.abs(c) * 2000); }); assert.ok(Number.isFinite(N.getX(i)), name + ' 법선'); n++; } });
  assert.ok(n > 0, name + ' 빈 모양'); size.forEach((s, a) => assert.ok(hi[a] <= s + .05, `${name}: ${hi} > ${size}`)); return hi;
}

test('이름으로 허먼밀러 의자를 알아본다', () => {
  for (const id in NAMES) for (const item of NAMES[id]) { const s = Shape.of(item, [680, 660, 1050]); assert.equal(s.model, id, JSON.stringify(item)); assert.equal(s.type, 'office'); assert.equal(s.guessed, false); assert.ok(FurnModel.build, id); }
  for (const name of OTHERS) { const m = Shape.of({ name }, [680, 660, 1050]).model; assert.ok(!NAMES[m], `${name} → ${m}`); }
});

test('어떤 크기와 방향으로도 바깥 치수를 넘지 않고 가볍다', () => {
  for (const id in NAMES) for (const [w, d, h] of [[685, 685, 1040], [600, 560, 940], [760, 740, 1360], [400, 900, 600], [120, 90, 60]]) for (const more of [{}, { color: '#c9ccd0', legColor: '#e8e8e6', seatColor: '#a63a32', arms: false }]) {
    const shape = Shape.of({ ...NAMES[id][0], shape: { type: 'office', source: 'photo', ...more } }, [w, d, h]); shape.model = id;
    const m = FurnModel.build(T, { shape }, w, d, h), hi = inside(m, [w, h, d], `${id} ${[w, d, h]}`); assert.ok(m.userData.tris < 15000, `${id} 삼각형 ${m.userData.tris}`);
    if (w > 500 && h > 900 && more.arms !== false) hi.forEach((x, a) => assert.ok(x > [w, h, d][a] * .9, `${id} ${[w, d, h]} 너무 작음 ${hi}`));
    for (const axes of [[1, 0, 2], [0, 2, 1], [2, 1, 0]]) { const e = [w, d, h], o = { axes, w: e[axes[0]], l: e[axes[1]], h: e[axes[2]] }; inside(FurnModel.oriented(T, { shape }, o), [o.l, o.h, o.w], `${id} ${axes}`); }
  }
});
