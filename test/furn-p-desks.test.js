// 제품 전용 모형(일룸과 이케아 책상): 이름으로 알아보는지, 비슷한 이름은 잡지 않는지, 어떤 크기와 방향에서도 바깥 치수를 넘지 않는지 본다
const test = require('node:test'), assert = require('node:assert/strict');
global.window = globalThis;
const T = global.THREE = require('../vendor/three-r128.min.js');
require('../js/core/shape.js'); require('../js/3d/furnmodel.js');

const NAMES = {
  'iloom-linki': [['링키플러스 책상', '일룸'], ['링키 플러스 1200 모션 책상', '일룸'], ['iloom linki plus desk']],
  'iloom-roy': [['로이 책상 1200', '일룸'], ['일룸 로이 컴팩트 책상']],
  'iloom-peanut': [['땅콩책상', '일룸'], ['일룸 팅클팝 땅콩 책상']],
  'iloom-ithaca': [['이타카네오 책상', '일룸'], ['일룸 이타카 네오 1200 책상 책장 세트']],
  'ikea-trotten': [['트로텐 책상 120x70', '이케아'], ['TROTTEN desk', 'IKEA']],
  'ikea-trotten-sit': [['트로텐 높이조절 책상', '이케아'], ['이케아 트로텐 스탠딩 데스크'], ['TROTTEN desk sit/stand', 'IKEA']],
  'ikea-trotten-electric': [['트로텐 전동 높이조절 책상', '이케아'], ['TROTTEN desk sit/stand electric', 'IKEA']],
  'ikea-malm-desk': [['말름 책상', '이케아'], ['MALM desk 140x65', 'IKEA']],
  'ikea-bekant': [['베칸트 책상 160x80', '이케아'], ['BEKANT desk', 'IKEA']],
  'ikea-bekant-sit': [['베칸트 높이조절 책상', '이케아'], ['BEKANT desk sit/stand', 'IKEA']],
  'ikea-utespelare': [['우테스펠라레 게이밍 책상', '이케아'], ['UTESPELARE gaming desk', 'IKEA']],
};
const OTHERS = [['말름 6칸 서랍장', '이케아'], ['말름 침대 프레임', '이케아'], ['말름 화장대', '이케아'], ['트로텐 서랍유닛', '이케아'], ['트로텐 수납장 책상 옆', '이케아'], ['우테스펠라레 게이밍 의자', '이케아'], ['베칸트 수납유닛', '이케아'], ['베칸트 책상 가림막', '이케아'], ['로이 침대', '일룸'], ['로이 책장 5단', '일룸'], ['링키 책장', '일룸'], ['링키플러스 의자', '일룸'], ['로이드 책상', '일룸'], ['데스커 책상 1200', '데스커'], ['미케 책상', '이케아'], ['땅콩 의자', '일룸'], ['원목 책상']];
const SIZES = [[1200, 700, 720], [1600, 800, 1180], [800, 500, 460], [1800, 900, 750], [400, 400, 400], [900, 2000, 300], [60, 700, 1900], [120, 90, 60]];

function inside(m, size, name) {
  m.updateMatrixWorld(true); const v = new T.Vector3(), hi = [0, 0, 0]; let n = 0;
  m.traverse(q => { if (!q.geometry) return; const P = q.geometry.attributes.position, N = q.geometry.attributes.normal; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(q.matrixWorld); [v.x, v.y, v.z].forEach((c, a) => { assert.ok(Number.isFinite(c), name + ' 숫자가 아님'); hi[a] = Math.max(hi[a], Math.abs(c) * 2000); }); assert.ok(Number.isFinite(N.getX(i)) && Number.isFinite(N.getY(i)) && Number.isFinite(N.getZ(i)), name + ' 법선'); n++; } });
  assert.ok(n > 0, name + ' 빈 모양'); size.forEach((s, a) => assert.ok(hi[a] <= s + .05, `${name}: ${hi} > ${size}`)); return hi;
}

test('이름으로 제품을 알아보고 짐작이 아니라고 알린다', () => {
  for (const id in NAMES) for (const [name, brand] of NAMES[id]) { const s = Shape.of({ name, brand }, [1200, 700, 730]); assert.equal(s.model, id, `${brand || ''} ${name}`); assert.equal(s.type, 'desk'); assert.equal(s.guessed, false); }
});
test('비슷한 다른 제품은 잡지 않는다', () => {
  for (const [name, brand] of OTHERS) { const m = Shape.of({ name, brand }, [1200, 700, 730]).model; assert.ok(!Object.keys(NAMES).includes(m), `${brand || ''} ${name} -> ${m}`); }
});
test('어떤 크기와 방향, 색으로도 바깥 치수를 넘지 않는다', () => {
  for (const id in NAMES) for (const [w, d, h] of SIZES) for (const more of [{}, { color: '#26262a', legColor: '#333333', topColor: '#c49a68', topFinish: 'wood', left: ['D'], screen: '#aabbcc', edgeColor: '#112233', frontColor: '#445566' }]) {
    const shape = Shape.of({ name: NAMES[id][0][0], brand: NAMES[id][0][1], shape: undefined }, [w, d, h]); Object.assign(shape, more);
    const m = FurnModel.build(T, { shape }, w, d, h); inside(m, [w, h, d], `${id} ${[w, d, h]}`); assert.ok(m.userData.tris < 15000, `${id} 삼각형 ${m.userData.tris}`);
    for (const axes of [[1, 0, 2], [2, 0, 1], [1, 2, 0]]) { const e = [w, d, h], o = { axes, w: e[axes[0]], l: e[axes[1]], h: e[axes[2]] }; inside(FurnModel.oriented(T, { shape }, o), [o.l, o.h, o.w], `${id} ${axes}`); }
  }
});
test('표의 크기에서는 바깥 치수를 거의 채운다', () => {
  for (const id in NAMES) { const [w, d, h] = id === 'iloom-peanut' ? [1200, 700, 600] : [1400, 700, 730], shape = Shape.of({ name: NAMES[id][0][0], brand: NAMES[id][0][1] }, [w, d, h]), hi = inside(FurnModel.build(T, { shape }, w, d, h), [w, h, d], id); hi.forEach((x, a) => assert.ok(x > [w, h, d][a] * .95, `${id} 너무 작음 ${hi}`)); }
});
