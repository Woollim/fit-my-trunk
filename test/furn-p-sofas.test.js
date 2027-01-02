const test = require('node:test'), assert = require('node:assert/strict');
global.window = globalThis;
const T = global.THREE = require('../vendor/three-r128.min.js');
require('../js/core/shape.js'); require('../js/3d/furnmodel.js');

// 제품 전용 모형: 이케아 소파. 이름으로 알아보는지, 어떤 크기와 방향에서도 바깥 치수 안에 있는지 본다
const NAMES = {
  'ikea-landskrona': [['이케아', '란스크로나 3인용 소파'], ['IKEA', 'LANDSKRONA 2인용소파 그란/봄스타드 블랙'], ['', '란스크로나 가죽소파']],
  'ikea-soderhamn': [['이케아', '쇠데르함 3인용 섹션'], ['IKEA', 'SÖDERHAMN 4인용 소파 카우치'], ['', 'soderhamn 1인용']],
  'ikea-ektorp': [['이케아', '엑토르프 3인용 소파'], ['IKEA', 'EKTORP 2인용소파'], ['', '엑토프 소파']],
  'ikea-kivik': [['이케아', '쉬비크 3인용 소파'], ['IKEA', 'KIVIK 2인용소파'], ['', '키빅 카우치 소파']],
};
const OTHER = ['이케아 란스크로나 풋스툴', '이케아 쉬비크 발받침', 'IKEA EKTORP footstool', '이케아 쇠데르함 오토만', '이케아 클리판 2인용 소파', '3인 패브릭 소파', '이케아 프리헤텐 소파베드', '한샘 4인 가죽 소파'];
const SIZES = { 'ikea-landskrona': [[2040, 890, 780], [1640, 890, 780], [890, 890, 780]], 'ikea-soderhamn': [[1860, 990, 830], [930, 990, 830], [2910, 1510, 830], [1980, 990, 830], [930, 1510, 830], [4700, 990, 830]], 'ikea-ektorp': [[2180, 880, 880], [1790, 880, 880], [1040, 880, 880]], 'ikea-kivik': [[2280, 950, 830], [1900, 950, 830], [3180, 1630, 830], [900, 1630, 830]] };
const ODD = [[400, 400, 400], [900, 2000, 300], [60, 700, 1900], [2600, 1500, 850], [120, 90, 60]];

function inside(m, size, name) {
  m.updateMatrixWorld(true); const v = new T.Vector3(), hi = [0, 0, 0]; let n = 0;
  m.traverse(q => { if (!q.geometry) return; const P = q.geometry.attributes.position, N = q.geometry.attributes.normal; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(q.matrixWorld); [v.x, v.y, v.z].forEach((c, a) => { assert.ok(Number.isFinite(c), name + ' 숫자가 아님'); hi[a] = Math.max(hi[a], Math.abs(c) * 2000); }); assert.ok(Number.isFinite(N.getX(i)) && Number.isFinite(N.getY(i)) && Number.isFinite(N.getZ(i)), name + ' 법선'); n++; } });
  assert.ok(n > 0, name + ' 빈 모양'); size.forEach((s, a) => assert.ok(hi[a] <= s + .05, `${name}: ${hi} > ${size}`)); return hi;
}

test('이케아 소파를 이름으로 알아본다', () => {
  for (const [id, list] of Object.entries(NAMES)) for (const [brand, name] of list) { const s = Shape.of({ brand, name }, [2000, 900, 800]); assert.equal(s.model, id, name); assert.equal(s.type, 'sofa'); assert.equal(s.guessed, false); }
  for (const name of OTHER) assert.equal(Shape.of({ brand: '', name }, [2000, 900, 800]).model, undefined, name);
});
test('이케아 소파 모형이 바깥 치수를 넘지 않고 가볍다', () => {
  for (const [id, sizes] of Object.entries(SIZES)) for (const [w, d, h] of [...sizes, ...ODD]) for (const more of [{}, { chaise: 'left', color: '#2b3a5a', finish: 'leather', legs: 'taper' }]) {
    const shape = Shape.of({ shape: { type: 'sofa', source: 'photo', model: id, ...more } }, [w, d, h]), m = FurnModel.build(T, { shape }, w, d, h), hi = inside(m, [w, h, d], `${id} ${[w, d, h]}`);
    assert.ok(m.userData.tris < 15000, `${id} ${[w, d, h]} 삼각형 ${m.userData.tris}`); if (sizes.some(q => q[0] === w && q[1] === d)) hi.forEach((x, a) => assert.ok(x > [w, h, d][a] * .95, `${id} ${[w, d, h]} 너무 작음 ${hi}`));
  }
});
test('눕히거나 세워도 판정한 방향 그대로 놓인다', () => {
  for (const [id, [[w, d, h]]] of Object.entries(SIZES)) { const shape = Shape.of({ shape: { type: 'sofa', source: 'photo', model: id } }, [w, d, h]), e = [w, d, h];
    for (const axes of [[0, 1, 2], [1, 0, 2], [0, 2, 1], [2, 0, 1], [1, 2, 0], [2, 1, 0]]) { const o = { axes, w: e[axes[0]], l: e[axes[1]], h: e[axes[2]] }; inside(FurnModel.oriented(T, { shape }, o), [o.l, o.h, o.w], id + ' ' + axes); }
    inside(FurnModel.build(T, { shape, part: { name: '쿠션', w: 700, d: 600, h: 150 } }, 700, 600, 150), [700, 150, 600], id + ' 부품'); }
});
