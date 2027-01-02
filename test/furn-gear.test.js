// 가구가 아닌 짐(shapes/gear.js, furn/gear.js): 이름으로 알아보기, 변수마다 그려지는지, 바깥 치수와 삼각형 수
const test = require('node:test'), assert = require('node:assert/strict');
global.window = globalThis;
const T = global.THREE = require('../vendor/three-r128.min.js');
require('../js/core/shape.js'); require('../js/3d/furnmodel.js');
const GEAR = ['stroller', 'wagon', 'bike', 'kickboard', 'babywalker', 'carseat', 'toycar', 'slide', 'cattower', 'petcarrier', 'piano', 'guitar', 'treadmill', 'exbike', 'weightbench', 'dumbbell', 'golfbag', 'cooler', 'longbag', 'sportboard', 'tire'];
const PICK = { bikeKind: 'bike', strollerKind: 'stroller', carseatKind: 'carseat', petKind: 'petcarrier', pianoStand: 'piano', caseKind: 'guitar', boardKind: 'sportboard' };

// 그린 모양이 [가로, 높이, 세로] mm 안에 있고 숫자가 온전한지 본다. 실제로 차지한 크기를 돌려준다
function inside(m, size, name) {
  m.updateMatrixWorld(true); const v = new T.Vector3(), hi = [0, 0, 0]; let n = 0;
  m.traverse(q => { if (!q.geometry) return; const P = q.geometry.attributes.position, N = q.geometry.attributes.normal; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(q.matrixWorld); [v.x, v.y, v.z].forEach((c, a) => { assert.ok(Number.isFinite(c), name + ' 숫자가 아님'); hi[a] = Math.max(hi[a], Math.abs(c) * 2000); }); assert.ok(Number.isFinite(N.getX(i) + N.getY(i) + N.getZ(i)), name + ' 법선'); n++; } });
  assert.ok(n > 0, name + ' 빈 모양'); size.forEach((s, a) => assert.ok(hi[a] <= s + .05, `${name}: ${hi} > ${size}`)); return hi;
}
const build = (shape, w, d, h) => { const s = Shape.of({ shape: { source: 'photo', ...shape } }, [w, d, h]); return [FurnModel.build(T, { shape: s }, w, d, h), s]; };

test('이름으로 짐의 종류와 특징을 알아본다', () => {
  const g = (name, ...size) => Shape.of({ name }, size.length ? size : [1000, 500, 800]);
  for (const [n, t] of [['디럭스 유모차', 'stroller'], ['캠핑 웨건', 'wagon'], ['접이식 자전거', 'bike'], ['실내 자전거', 'exbike'], ['스핀바이크', 'exbike'], ['전동 킥보드', 'kickboard'], ['아기 보행기', 'babywalker'], ['바구니 카시트', 'carseat'], ['붕붕카', 'toycar'], ['유아 미끄럼틀', 'slide'],
    ['캣타워', 'cattower'], ['강아지 이동장', 'petcarrier'], ['디지털 피아노', 'piano'], ['기타 케이스', 'guitar'], ['통기타', 'guitar'], ['러닝머신', 'treadmill'], ['벤치프레스', 'weightbench'], ['덤벨 거치대', 'dumbbell'], ['골프백', 'golfbag'], ['아이스박스', 'cooler'], ['텐트 가방', 'longbag'], ['스노우보드', 'sportboard'], ['겨울 타이어 4개', 'tire']]) assert.equal(g(n).type, t, n);
  // 가구 이름은 그대로다
  for (const [n, t] of [['피아노 의자', 'bench'], ['자전거 거치 선반', 'shelf'], ['기타 수납장', 'cabinet'], ['리빙박스', 'storagebox']]) assert.equal(g(n).type, t, n);
  assert.equal(g('로드 자전거').bikeKind, 'road'); assert.equal(g('어린이 자전거').bikeKind, 'kids'); assert.equal(g('쌍둥이 유모차').strollerKind, 'twin'); assert.equal(g('부스터 카시트').carseatKind, 'booster'); assert.equal(g('강아지 철제 케이지').petKind, 'cage');
  assert.equal(g('서핑보드').boardKind, 'surf'); assert.equal(g('스키').boardKind, 'ski'); assert.equal(g('겨울 타이어 4개').stack, 4); assert.equal(g('기타 가방').caseKind, 'soft'); assert.equal(g('통기타').caseKind, 'bare'); assert.equal(g('전동 킥보드').wheelSize, 'big');
  assert.equal(g('접은 유모차').stowed, true); assert.equal(g('유모차', 550, 900, 1050).stowed, false); assert.equal(g('유모차', 480, 560, 250).stowed, true); assert.equal(g('러닝머신', 800, 750, 1500).stowed, true);
  assert.equal(g('자전거', 1750, 600, 1050).bikeKind, 'city'); assert.equal(g('자전거', 850, 400, 500).bikeKind, 'balance'); assert.equal(g('피아노', 1300, 300, 150).pianoStand, 'none');
  for (const t of GEAR) assert.ok(g('이름 없음', 700, 500, 600).type !== t, '크기만으로는 짐으로 보지 않는다');
});
test('종류와 변수를 어떻게 골라도 그려지고 바깥 치수와 삼각형 수를 지킨다', () => {
  const spec = {}; for (const f of ['stowed', 'canopy']) spec[f] = [true, false];
  const sizes = [[1700, 600, 1000], [600, 1700, 1000], [500, 450, 1400], [900, 900, 300], [400, 300, 250], [2400, 550, 90], [60, 700, 1900], [120, 90, 60], [2600, 1500, 850]];
  let most = 0;
  for (const type of GEAR) {
    const key = Object.keys(PICK).find(q => PICK[q] === type), kinds = key ? Object.keys({ bikeKind: { road: 1, mtb: 1, city: 1, folding: 1, kids: 1, balance: 1 }, strollerKind: { compact: 1, full: 1, twin: 1 }, carseatKind: { basket: 1, convertible: 1, booster: 1 }, petKind: { carrier: 1, cage: 1, house: 1 }, pianoStand: { console: 1, x: 1, none: 1 }, caseKind: { hard: 1, soft: 1, bare: 1 }, boardKind: { ski: 1, snowboard: 1, surf: 1, skate: 1 } }[key]) : [undefined];
    for (const kind of kinds) for (const more of [{}, { stowed: true, canopy: true, wheelSize: 'small', stack: 1, accent: '#c9ccd0' }, { stowed: false, canopy: true, wheelSize: 'big', stack: 8, color: '#a63a32', finish: 'metal', legs: 'none' }]) for (const [w, d, h] of sizes) {
      const shape = { type, ...(key && { [key]: kind }), ...more }; assert.deepEqual(Shape.check({ source: 'photo', ...shape }), [], JSON.stringify(shape));
      const [m, s] = build(shape, w, d, h), name = `${type} ${kind || ''} ${JSON.stringify(more)} ${[w, d, h]}`; inside(m, [w, h, d], name); assert.equal(s.guessed, false);
      assert.ok(m.userData.tris <= 12000, `${name} 삼각형 ${m.userData.tris}`); most = Math.max(most, m.userData.tris); FurnModel.dispose(m);
    }
  }
  assert.ok(most > 3000);
});
test('긴 짐은 가로와 세로를 바꿔 적어도 같은 모양으로 상자를 채운다', () => {
  for (const [type, w, d, h] of [['bike', 1750, 600, 1050], ['stroller', 550, 900, 1050], ['treadmill', 1600, 750, 1300], ['kickboard', 1100, 450, 1150], ['slide', 1500, 550, 900], ['exbike', 1100, 520, 1150], ['sportboard', 1550, 300, 120], ['tire', 660, 660, 900]]) {
    const a = inside(build({ type }, w, d, h)[0], [w, h, d], type), b = inside(build({ type }, d, w, h)[0], [d, h, w], type + ' 돌림');
    assert.ok(Math.abs(a[0] - b[2]) < 4 && Math.abs(a[2] - b[0]) < 4 && Math.abs(a[1] - b[1]) < 4, `${type} ${a} / ${b}`);
    [w, h, d].forEach((q, i) => assert.ok(a[i] > q * .9, `${type} 너무 작음 ${a}`));
  }
});
test('분해한 부품으로도 그려진다', () => {
  for (const type of GEAR) for (const name of ['프레임', '바퀴', '몸통', '알 수 없는 것']) inside(FurnModel.build(T, { shape: Shape.of({ shape: { type, source: 'photo' } }, [1200, 600, 900]), part: { name, w: 700, d: 300, h: 200 }, index: 1 }, 700, 300, 200), [700, 200, 300], type + ' ' + name);
});
