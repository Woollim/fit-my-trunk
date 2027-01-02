const test = require('node:test'), assert = require('node:assert/strict');
global.window = globalThis;
const T = global.THREE = require('../vendor/three-r128.min.js');
require('../js/core/shape.js'); require('../js/3d/furnmodel.js');

// 소파 묶음의 종류와 고르는 값
const TYPES = ['armchair', 'sofa', 'cornersofa', 'recliner', 'wingchair', 'sofabed', 'sofamodule', 'sofabench', 'floorsofa', 'daysofa', 'chaiselongue', 'ottoman', 'beanbag', 'massagechair'];
const PICK = { sofaArm: ['square', 'round', 'slim', 'slope', 'pillow', 'wood', 'none'], backCushion: ['seat', 'loose', 'tight'], seatCushion: ['split', 'bench', 'tight'], backHeight: ['low', 'mid', 'high'], tufting: ['none', 'button', 'channel', 'grid'], bagShape: ['round', 'pear', 'chair', 'flat'], chaise: ['left', 'right'], legs: Object.keys(Shape.LEGS), finish: Object.keys(Shape.FINISH) };
const SIZES = [[2100, 900, 820], [2900, 2000, 850], [900, 850, 1000], [700, 600, 420], [60, 700, 1900], [3200, 400, 300], [120, 90, 60]];

// 그린 모양이 [x, y, z] mm 안에 있고 숫자가 온전한지 본다
function inside(m, size, name) {
  m.updateMatrixWorld(true); const v = new T.Vector3(), hi = [0, 0, 0]; let n = 0;
  m.traverse(q => { if (!q.geometry) return; const P = q.geometry.attributes.position, N = q.geometry.attributes.normal; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(q.matrixWorld); [v.x, v.y, v.z].forEach((c, a) => { assert.ok(Number.isFinite(c), name + ' 숫자가 아님'); hi[a] = Math.max(hi[a], Math.abs(c) * 2000); }); assert.ok(Number.isFinite(N.getX(i)) && Number.isFinite(N.getY(i)) && Number.isFinite(N.getZ(i)), name + ' 법선'); n++; } });
  assert.ok(n > 0, name + ' 빈 모양'); size.forEach((s, a) => assert.ok(hi[a] <= s + .05, `${name}: ${hi} > ${size}`)); return hi;
}
const draw = (more, w, d, h) => { const shape = Shape.of({ shape: { source: 'photo', ...more } }, [w, d, h]); assert.deepEqual(Shape.check({ source: 'photo', ...more }), [], JSON.stringify(more)); return FurnModel.build(T, { shape }, w, d, h); };

test('소파 묶음의 종류가 모두 있고 그리는 함수가 있다', () => {
  for (const t of TYPES) { assert.ok(Shape.TYPES[t], t); assert.equal(typeof FurnModel.make[t], 'function', t); }
});
test('고르는 값을 하나씩 바꿔도 바깥 치수와 삼각형 한도를 넘지 않는다', () => {
  for (const type of TYPES) for (const [w, d, h] of SIZES.slice(0, 5)) {
    inside(draw({ type }, w, d, h), [w, h, d], `${type} ${[w, d, h]}`);
    for (const key in PICK) for (const v of PICK[key]) { const m = draw({ type, [key]: v }, w, d, h); inside(m, [w, h, d], `${type} ${key}=${v} ${[w, d, h]}`); assert.ok(m.userData.tris <= 12000, `${type} ${key}=${v} ${[w, d, h]} 삼각형 ${m.userData.tris}`); }
  }
});
test('값을 한꺼번에 가장 무겁게 줘도 삼각형 한도 안이다', () => {
  for (const type of TYPES) for (const [w, d, h] of SIZES) for (const tufting of PICK.tufting) for (const backCushion of PICK.backCushion) for (const chaise of PICK.chaise) {
    const more = { type, seats: 5, chaise, tufting, backCushion, sofaArm: 'pillow', pillows: 4, piping: true, skirt: true, headrests: true, footrest: true, round: tufting === 'button' }, m = draw(more, w, d, h);
    inside(m, [w, h, d], `${type} ${[w, d, h]}`); assert.ok(m.userData.tris <= 12000, `${type} ${tufting} ${backCushion} ${[w, d, h]} 삼각형 ${m.userData.tris}`);
  }
  for (const type of TYPES) for (const [w, d, h] of SIZES) inside(draw({ type, unfolded: true, legs: 'none', seatCushion: 'tight', sofaArm: 'none' }, w, d, h), [w, h, d], `${type} 펼침 ${[w, d, h]}`);
});
test('분해한 몸통과 부품도 그려진다', () => {
  for (const type of TYPES) for (const name of ['몸통', '프레임', '쿠션', '등받이', '다리']) for (const [w, d, h] of [[1800, 800, 500], [600, 500, 90]]) inside(FurnModel.build(T, { shape: Shape.of({ shape: { type, source: 'photo' } }, [2000, 900, 800]), part: { name, w, d, h } }, w, d, h), [w, h, d], `${type} ${name}`);
});
test('이름으로 종류와 특징을 알아본다', () => {
  const g = (name, ...size) => Shape.of({ name }, size.length ? size : [2000, 900, 800]);
  for (const [n, t] of [['1인용 소파', 'armchair'], ['1인 리클라이너 소파', 'armchair'], ['1인용 패브릭 소파', 'armchair'], ['3인 소파', 'sofa'], ['3인 패브릭 소파', 'sofa'], ['3인 소파+스툴', 'sofa'], ['카우치 소파 4인', 'sofa'], ['소파 스툴', 'stool'], ['소파 테이블', 'table'],
    ['리클라이너', 'recliner'], ['3인 리클라이너 소파', 'recliner'], ['전동 리클라이너 체어', 'recliner'], ['ㄱ자 코너 소파 5인', 'cornersofa'], ['코너형 패브릭 소파', 'cornersofa'], ['윙체어', 'wingchair'], ['윙백 체어', 'wingchair'], ['소파베드', 'sofabed'], ['접이식 소파', 'sofabed'], ['3인 소파 베드', 'sofabed'],
    ['모듈 소파', 'sofamodule'], ['모듈형 패브릭 소파 1인', 'sofamodule'], ['벤치 소파', 'sofabench'], ['카페 소파', 'sofabench'], ['좌식 소파', 'floorsofa'], ['1인 좌식 소파', 'floorsofa'], ['데이베드 소파', 'daysofa'], ['셰이즈 롱', 'chaiselongue'], ['오토만', 'ottoman'], ['풋스툴', 'ottoman'],
    ['빈백', 'beanbag'], ['1인 빈백 소파', 'beanbag'], ['안마의자', 'massagechair'], ['마사지 체어', 'massagechair']]) { const s = g(n); assert.equal(s.type, t, n); assert.equal(s.guessed, true); }
  assert.equal(g('3인 소파').seats, 3); assert.equal(g('4인 리클라이너 소파', 2800, 1000, 1000).seats, 4); assert.equal(g('카우치 소파 좌측형', 2800, 1600, 850).chaise, 'left'); assert.equal(g('ㄱ자 코너 소파', 2900, 2000, 850).chaise, 'right');
  assert.equal(g('체스터필드 소파').tufting, 'button'); assert.equal(g('1인 리클라이너 소파').headrests, true); assert.equal(g('하이백 소파').backHeight, 'high'); assert.equal(g('원목 소파 2인').sofaArm, 'wood');
  assert.equal(g('소파베드', 1900, 1100, 400).unfolded, true); assert.equal(g('소파베드', 1900, 900, 820).unfolded, false); assert.equal(g('빈백', 800, 800, 1100).bagShape, 'pear'); assert.equal(g('빈백', 1300, 1300, 350).bagShape, 'flat');
});
test('AI가 준 값에서 쓸 수 있는 것만 남기고, 설명에 소파 항목이 있다', () => {
  assert.deepEqual(Shape.clean({ type: 'sofa', sofaArm: 'round', backCushion: 'x', tufting: 'button', pillows: 9, piping: true, source: 'photo' }), { type: 'sofa', source: 'photo', sofaArm: 'round', tufting: 'button', piping: true });
  for (const k of ['sofaArm', 'backCushion', 'seatCushion', 'backHeight', 'tufting', 'bagShape', 'pillows', 'piping', 'skirt', 'headrests', 'footrest', 'unfolded']) assert.ok(Shape.RULES.includes(k), k);
});
