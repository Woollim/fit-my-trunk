// 가전 묶음(shapes/appliance.js, furn/appliance.js): 종류와 변수를 어떻게 섞어도 그려지고, 판정한 바깥 치수를 넘지 않고, 휴대폰에서 무겁지 않은지 본다
const test = require('node:test'), assert = require('node:assert/strict');
global.window = globalThis;
const T = global.THREE = require('../vendor/three-r128.min.js');
require('../js/core/shape.js'); require('../js/3d/furnmodel.js');
const MINE = ['fridge', 'chestfreezer', 'washer', 'washtower', 'toploader', 'aircon', 'wallac', 'acunit', 'styler', 'dishwasher', 'oven', 'cooktop', 'ricecooker', 'airfryer', 'purifier', 'dehumid', 'fan', 'waterpurifier', 'tv', 'monitor', 'speaker', 'pc', 'printer', 'robovac', 'vacuum', 'appliance'];
// 고르는 항목과 값. shapes/appliance.js와 같아야 한다
const VALUES = { fridgeDoors: ['one', 'top', 'bottom', 'side', 'four', 'drawer', 'drawers', 'stack3'], doorExtra: ['dispenser', 'homebar', 'window'], washDoor: ['chrome', 'dark', 'white', 'square'], controls: ['top', 'front', 'side', 'bottom', 'none'], casing: ['box', 'soft', 'cylinder'], vent: ['grille', 'holes', 'round', 'none'], carry: ['none', 'handle', 'caster', 'both'], tvStand: ['feet', 'center', 'pole', 'wall'], fanHead: ['blade', 'circulator', 'tower'], burner: ['gas', 'glass'] }, PICK = Object.keys(VALUES);
// 종류마다 흔한 크기 [가로, 세로, 높이] mm
const USUAL = { fridge: [910, 920, 1790], chestfreezer: [900, 640, 900], washer: [600, 650, 850], washtower: [700, 770, 1890], toploader: [630, 670, 1020], aircon: [400, 400, 1850], wallac: [820, 215, 300], acunit: [870, 320, 650], styler: [445, 585, 1850], dishwasher: [600, 600, 850], oven: [490, 390, 280], cooktop: [590, 500, 130], ricecooker: [290, 390, 270], airfryer: [300, 380, 330], purifier: [380, 380, 700], dehumid: [380, 260, 620], fan: [400, 400, 1000], waterpurifier: [180, 500, 400], tv: [1450, 280, 900], monitor: [615, 220, 520], speaker: [230, 320, 1000], pc: [220, 450, 470], printer: [430, 370, 250], robovac: [420, 480, 500], vacuum: [260, 280, 1120], appliance: [400, 250, 600] };
const ODD = [[800, 400, 1200], [1800, 900, 750], [400, 400, 400], [900, 2000, 300], [60, 700, 1900], [2600, 1500, 850], [120, 90, 60], [300, 300, 2200], [30, 30, 30]];

function inside(m, [w, d, h], name) {
  m.updateMatrixWorld(true); const v = new T.Vector3(), size = [w, h, d]; let n = 0;
  m.traverse(q => { if (!q.geometry) return; const P = q.geometry.attributes.position, N = q.geometry.attributes.normal; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(q.matrixWorld); [v.x, v.y, v.z].forEach((c, a) => { assert.ok(Number.isFinite(c), name + ' 숫자가 아님'); assert.ok(Math.abs(c) * 2000 <= size[a] + .05, `${name}: 축 ${a}에서 ${Math.abs(c) * 2000} > ${size[a]}`); }); assert.ok(Number.isFinite(N.getX(i)) && Number.isFinite(N.getY(i)) && Number.isFinite(N.getZ(i)), name + ' 법선'); n++; } });
  assert.ok(n > 0, name + ' 빈 모양'); return m.userData.tris;
}
const build = (shape, size) => { const s = Shape.of({ shape: { source: 'photo', ...shape } }, size); assert.equal(s.guessed, false, JSON.stringify(shape)); return FurnModel.build(T, { shape: s }, ...size); };
// 고르는 값을 한 번씩은 다 쓰도록 돌려 가며 섞는다
function* mixes() {
  yield {};
  for (let i = 0; i < 8; i++) { const s = {}; PICK.forEach((k, j) => { s[k] = VALUES[k][(i + j) % VALUES[k].length]; }); yield { ...s, glassFront: i % 2 === 0, drivers: 1 + i % 4, handle: ['bar', 'gap', 'none', 'knob'][i % 4], controlColor: '#335577', frontColor: '#aa8866', legs: 'none', ...(i % 3 ? {} : { front: ['DPGMO', 'O2', 'D'] }) }; }
}
test('가전 종류가 모두 있고 그리는 함수가 있다', () => {
  for (const t of MINE) { assert.ok(Shape.TYPES[t], t); assert.ok(USUAL[t], t + ' 흔한 크기'); }
  for (const k of PICK) { for (const v of VALUES[k]) assert.deepEqual(Shape.check({ type: 'appliance', source: 'photo', [k]: v }), [], k + ' ' + v); assert.ok(Shape.check({ type: 'appliance', source: 'photo', [k]: 'x' }).length, k); assert.ok(Shape.RULES.includes(VALUES[k].map(v => v + '(').slice(0, 1)[0]), k); }
  assert.deepEqual(Shape.check({ type: 'fridge', source: 'photo', fridgeDoors: 'four', doorExtra: 'dispenser', glassFront: true, controlColor: '#101010', drivers: 3 }), []);
  for (const bad of [{ fridgeDoors: 'five' }, { glassFront: 'yes' }, { drivers: 9 }, { controlColor: 'black' }, { casing: 'ball' }]) assert.ok(Shape.check({ type: 'fridge', source: 'photo', ...bad }).length, JSON.stringify(bad));
});
test('흔한 크기에서는 삼각형 1만 2천 개를 넘지 않는다', () => {
  for (const t of MINE) for (const more of mixes()) { const n = inside(build({ type: t, ...more }, USUAL[t]), USUAL[t], t); assert.ok(n <= 12000, `${t} ${JSON.stringify(more)} 삼각형 ${n}`); assert.ok(n >= 150, `${t} 너무 단순함 ${n}`); }
});
test('이상한 크기와 어떤 변수 조합에서도 바깥 치수를 넘지 않는다', () => {
  for (const t of MINE) for (const size of ODD) for (const more of mixes()) inside(build({ type: t, ...more }, size), size, `${t} ${size} ${JSON.stringify(more)}`);
});
test('분해한 몸통으로도 그려진다', () => {
  for (const t of MINE) for (const name of ['본체', '몸통', '문짝', '받침대']) { const s = Shape.of({ shape: { type: t, source: 'photo' } }, USUAL[t]), [w, d, h] = USUAL[t]; inside(FurnModel.build(T, { shape: s, part: { name, w, d, h: Math.round(h * .6) } }, w, d, Math.round(h * .6)), [w, d, Math.round(h * .6)], t + ' ' + name); }
});
test('이름으로 가전 종류와 특징을 알아본다', () => {
  const g = (name, ...size) => Shape.of({ name }, size.length ? size : [600, 600, 850]);
  for (const [n, t, size] of [['LG 드럼세탁기', 'washer'], ['비스포크 4도어 냉장고', 'fridge'], ['삼성 건조기 16kg', 'washer'], ['통돌이 세탁기 15kg', 'toploader'], ['일반세탁기', 'toploader'], ['트롬 워시타워', 'washtower'], ['세탁기 건조기 세트 타워', 'washtower', [700, 770, 1890]],
    ['뚜껑형 김치냉장고', 'chestfreezer'], ['딤채 김치냉장고 120L', 'chestfreezer', [660, 630, 880]], ['스탠드 김치냉장고 4도어', 'fridge', [800, 780, 1800]], ['업소용 냉동고', 'fridge', [640, 800, 1900]], ['스탠드 에어컨', 'aircon', [400, 400, 1850]], ['벽걸이 에어컨 6평', 'wallac'], ['에어컨', 'wallac', [820, 215, 300]], ['에어컨 실외기', 'acunit'],
    ['스타일러', 'styler'], ['에어드레서', 'styler'], ['12인용 식기세척기', 'dishwasher'], ['전자레인지', 'oven'], ['광파오븐', 'oven'], ['가스레인지 3구', 'cooktop'], ['인덕션', 'cooktop'], ['쿠쿠 밥솥 10인용', 'ricecooker'], ['에어프라이어 5L', 'airfryer'],
    ['공기청정기', 'purifier'], ['가습기', 'purifier'], ['위닉스 제습기', 'dehumid'], ['선풍기', 'fan'], ['서큘레이터', 'fan'], ['정수기', 'waterpurifier'], ['65인치 TV', 'tv'], ['27인치 모니터', 'monitor'], ['북쉘프 스피커', 'speaker'], ['사운드바', 'speaker'],
    ['컴퓨터 본체', 'pc'], ['데스크탑', 'pc'], ['레이저 프린터', 'printer'], ['복합기', 'printer'], ['로봇청소기', 'robovac'], ['무선 청소기', 'vacuum'], ['전기 히터', 'appliance'],
    ['전자레인지대', 'cabinet'], ['냉장고장', 'cabinet'], ['세탁기 선반', 'shelf'], ['모니터 받침대', 'table'], ['TV 스탠드', 'tvbench'], ['컴퓨터 책상', 'desk'], ['컴퓨터 의자', 'office']]) { const s = g(n, ...(size || [])); assert.equal(s.type, t, n); assert.equal(s.guessed, true); }
  assert.deepEqual(g('양문형 냉장고', 910, 920, 1790).front, ['PP']); assert.deepEqual(g('비스포크 4도어 냉장고', 910, 920, 1850).front, ['PP3', 'PP2']); assert.equal(g('비스포크 4도어 냉장고').glassFront, true);
  assert.deepEqual(g('스탠드 김치냉장고', 800, 780, 1800).front, ['PP5', 'D2', 'D2']); assert.equal(g('얼음정수기 냉장고', 910, 920, 1790).doorExtra, 'dispenser');
  assert.equal(g('서큘레이터').fanHead, 'circulator'); assert.equal(g('타워팬 선풍기').fanHead, 'tower'); assert.equal(g('가스레인지', 590, 500, 130).burner, 'gas'); assert.equal(g('인덕션', 590, 520, 60).burner, 'glass');
  assert.equal(g('벽걸이 TV', 1450, 300, 900).tvStand, 'wall'); assert.equal(g('65인치 TV', 1450, 280, 900).tvStand, 'feet'); assert.equal(g('27인치 모니터', 615, 220, 520).tvStand, 'center');
});
test('AI에 보내는 가전 설명은 세 줄을 넘지 않고 항목을 모두 담는다', () => {
  const mine = Shape.RULES.split('\n').filter(l => l.includes('가전:')); assert.ok(mine.length >= 1 && mine.length <= 3, '줄 수 ' + mine.length);
  for (const k of [...PICK, 'glassFront', 'controlColor', 'drivers']) assert.ok(mine.join('\n').includes(k + '('), k);
});
