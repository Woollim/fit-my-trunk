// 그 밖의 살림(shapes/misc.js, furn/misc.js): 이름으로 알아보기, 변수의 모든 값이 바깥 치수 안에 그려지는지, 휴대폰에서 무겁지 않은지 본다
const test = require('node:test'), assert = require('node:assert/strict');
global.window = globalThis;
const T = global.THREE = require('../vendor/three-r128.min.js');
require('../js/core/shape.js'); require('../js/3d/furnmodel.js');

const MINE = ['rack', 'mirror', 'box', 'lamp', 'plant', 'rug', 'picture', 'partition', 'dryrack', 'ironboard', 'suitcase', 'storagebox', 'carton', 'bin', 'ladder', 'pole', 'whiteboard', 'aquarium'];
const PICK = { outline: ['rect', 'arch', 'round', 'oval'], mirrorStand: ['lean', 'easel', 'wheels', 'wall'], rackStyle: ['single', 'double', 'twin', 'pole', 'a', 'cover'], rackShelf: ['none', 'bottom', 'both'], lampStyle: ['straight', 'arc', 'tripod', 'torch'], lampShade: ['drum', 'cone', 'globe', 'dome', 'none'], plantStyle: ['bush', 'palm', 'tree', 'cactus', 'snake', 'none'], dryStyle: ['x', 'wing', 'tower'], surface: ['solid', 'slat', 'mesh', 'rattan', 'glass'], boxLid: ['none', 'flat', 'hinged', 'dome', 'swing'] };
// 흔한 크기와, 얇거나 눕히거나 아주 크거나 아주 작은 크기
const SIZES = [[500, 40, 1600], [1000, 450, 1600], [450, 450, 450], [1400, 250, 250], [2000, 1400, 12], [40, 600, 900], [300, 1800, 80], [2600, 1500, 850], [120, 90, 60], [30, 30, 2000]];

function inside(m, size, name) {
  m.updateMatrixWorld(true); const v = new T.Vector3(), hi = [0, 0, 0]; let n = 0;
  m.traverse(q => { if (!q.geometry) return; const P = q.geometry.attributes.position, N = q.geometry.attributes.normal; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(q.matrixWorld); [v.x, v.y, v.z].forEach((c, a) => { assert.ok(Number.isFinite(c), name + ' 숫자가 아님'); hi[a] = Math.max(hi[a], Math.abs(c) * 2000); }); assert.ok(Number.isFinite(N.getX(i)) && Number.isFinite(N.getY(i)) && Number.isFinite(N.getZ(i)), name + ' 법선'); n++; } });
  assert.ok(n > 0, name + ' 빈 모양'); size.forEach((s, a) => assert.ok(hi[a] <= s + .05, `${name}: ${hi} > ${size}`)); return hi;
}
const draw = (shape, w, d, h) => { const s = Shape.of({ shape: { source: 'photo', ...shape } }, [w, d, h]), m = FurnModel.build(T, { shape: s }, w, d, h); inside(m, [w, h, d], `${JSON.stringify(shape)} ${[w, d, h]}`); assert.ok(m.userData.tris <= 12000, `${JSON.stringify(shape)} ${[w, d, h]} 삼각형 ${m.userData.tris}`); return m; };

test('종류와 항목이 등록돼 있다', () => {
  for (const t of MINE) { assert.ok(Shape.TYPES[t], t); assert.equal(typeof FurnModel.make[t], 'function', t); }
  for (const k in PICK) for (const v of PICK[k]) assert.deepEqual(Shape.check({ type: 'box', source: 'photo', [k]: v }), [], k + ' ' + v);
  assert.ok(Shape.check({ type: 'rack', source: 'photo', rackStyle: 'x' }).length); assert.ok(Shape.check({ type: 'partition', source: 'photo', panels: 9 }).length); assert.deepEqual(Shape.check({ type: 'storagebox', source: 'photo', clear: true, panels: 3 }), []);
  for (const k of [...Object.keys(PICK), 'panels', 'clear']) assert.ok(Shape.RULES.includes(k), k);
});

test('이름으로 종류와 특징을 짐작한다', () => {
  const g = (name, ...size) => Shape.of({ name }, size.length ? size : [600, 400, 900]);
  for (const [n, t] of [['전신 거울', 'mirror'], ['이동식 행거', 'rack'], ['스탠드 옷걸이', 'rack'], ['장스탠드', 'lamp'], ['스탠드 조명', 'lamp'], ['무드등', 'lamp'], ['몬스테라 화분', 'plant'], ['화분 받침대', 'plant'], ['거실 러그', 'rug'], ['카페트', 'rug'], ['원목 액자', 'picture'], ['캔버스 그림', 'picture'], ['3폭 파티션', 'partition'], ['병풍', 'partition'], ['빨래 건조대', 'dryrack'], ['다리미판', 'ironboard'], ['28인치 캐리어', 'suitcase'], ['리빙박스 60L', 'storagebox'], ['이사 박스', 'carton'], ['쓰레기통', 'bin'], ['우산꽂이', 'bin'], ['라탄 빨래 바구니', 'bin'], ['접이식 사다리', 'ladder'], ['커튼 봉', 'pole'], ['롤스크린', 'pole'], ['화이트보드', 'whiteboard'], ['어항', 'aquarium'], ['주방 트롤리', 'trolley'], ['상자', 'box'],
    // 다른 묶음의 말이 뒤에 오면 그쪽이 이긴다
    ['TV 스탠드', 'tvbench'], ['화분 선반', 'shelf'], ['조명 거울', 'mirror'], ['사다리 선반', 'laddershelf'], ['캐리어 에어컨', 'aircon'], ['거울 화장대', 'vanity']]) { const s = g(n); assert.equal(s.type, t, n); assert.equal(s.guessed, true); }
  assert.equal(g('아치 전신 거울').outline, 'arch'); assert.equal(g('원형 벽걸이 거울').outline, 'round'); assert.equal(g('원형 벽걸이 거울').mirrorStand, 'wall'); assert.equal(g('전신 거울', 500, 400, 1600).mirrorStand, 'easel'); assert.equal(g('전신 거울', 500, 40, 1600).mirrorStand, 'lean');
  assert.equal(g('2단 행거').rackStyle, 'double'); assert.equal(g('코트 행거').rackStyle, 'pole'); assert.equal(g('행거', 1000, 450, 1600).rackStyle, 'single'); assert.equal(g('행거', 450, 450, 1700).rackStyle, 'pole');
  assert.equal(g('아치 장스탠드').lampStyle, 'arc'); assert.equal(g('야자 화분').plantStyle, 'palm'); assert.equal(g('화분 받침대').legs, 'taper'); assert.equal(g('고무나무 화분', 600, 600, 1700).plantStyle, 'tree');
  assert.equal(g('4폭 파티션').panels, 4); assert.equal(g('라탄 파티션').surface, 'rattan'); assert.equal(g('타워 건조대').dryStyle, 'tower'); assert.equal(g('투명 리빙박스').clear, true); assert.equal(g('각목').round, false); assert.equal(g('라탄 바구니').surface, 'rattan');
});

test('변수의 모든 값이 어떤 크기에서도 바깥 치수 안에 그려지고 무겁지 않다', () => {
  let most = 0;
  for (const type of MINE) for (const [w, d, h] of SIZES) {
    most = Math.max(most, draw({ type }, w, d, h).userData.tris);
    for (const k in PICK) for (const v of PICK[k]) most = Math.max(most, draw({ type, [k]: v }, w, d, h).userData.tris);
    for (const more of [{ round: false, legs: 'caster', clear: true, panels: 6, finish: 'fabric' }, { round: true, legs: 'taper', panels: 1, finish: 'wood', color: '#112233', topColor: '#ddeeff' }, { legs: 'none', finish: 'metal', surface: 'mesh', boxLid: 'flat' }]) draw({ type, ...more }, w, d, h);
  }
  assert.ok(most > 500 && most <= 12000, '가장 무거운 것 ' + most);
});

test('이름과 크기만으로 만든 모양도 그려지고, 다리를 뗀 부품으로도 그려진다', () => {
  for (const [n, w, d, h] of [['전신 거울', 500, 40, 1600], ['행거', 1000, 450, 1600], ['스탠드 조명', 400, 400, 1550], ['화분', 600, 600, 900], ['러그', 1400, 250, 250], ['액자', 600, 30, 800], ['파티션', 1350, 300, 1700], ['빨래 건조대', 1400, 550, 900], ['다리미판', 1200, 380, 850], ['캐리어', 480, 300, 750], ['리빙박스', 600, 420, 340], ['이사 박스', 500, 400, 400], ['쓰레기통', 300, 300, 550], ['사다리', 500, 1100, 1700], ['커튼 봉', 2000, 40, 40], ['화이트보드', 1200, 500, 1800], ['어항', 900, 450, 1300], ['트롤리', 450, 350, 780]]) {
    const s = Shape.of({ name: n }, [w, d, h]); inside(FurnModel.build(T, { shape: s }, w, d, h), [w, h, d], n);
    for (const p of [{ name: '몸통', w, d, h: Math.min(h, 90) }, { name: '다리', w: 40, d: 40, h }, { name: '알 수 없는 것', w: d, d: h, h: w }]) inside(FurnModel.build(T, { shape: s, part: p }, p.w, p.d, p.h), [p.w, p.h, p.d], n + ' ' + p.name);
  }
});
