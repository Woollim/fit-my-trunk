// 책상과 테이블 묶음(shapes/table.js, furn/table.js). 모든 종류와 변수 조합이 바깥 치수 안에, 휴대폰이 감당할 만큼 가볍게 그려지는지 본다
const test = require('node:test'), assert = require('node:assert/strict');
global.window = globalThis;
const T = global.THREE = require('../vendor/three-r128.min.js');
require('../js/core/shape.js'); require('../js/3d/furnmodel.js');
const TYPES = ['vanity', 'desk', 'table', 'lowtable', 'foldtable', 'standdesk', 'ldesk', 'hdesk', 'carrel', 'pcdesk', 'consoletable', 'sidetable', 'extable', 'bartable', 'camptable', 'islandtable', 'nesttable'];
const PICK = ['topShape', 'topLook', 'topEdge', 'tableBase', 'stretcher', 'apron', 'hutch', 'deskSide', 'leaf', 'vanityMirror'];
const SIZES = [[1200, 600, 740], [1800, 1500, 750], [900, 450, 1500], [450, 450, 550], [1800, 740, 60], [60, 700, 1900], [120, 90, 60], [2600, 1500, 850], [1000, 600, 320]];
const spec = k => { const s = Shape.check({ type: 'desk', source: 'photo', [k]: '없는 값' }); assert.deepEqual(s, ['shape.' + k], k + '는 고르는 값이어야 한다'); };
function inside(m, size, name) {
  m.updateMatrixWorld(true); const v = new T.Vector3(); let n = 0;
  m.traverse(q => { if (!q.geometry) return; const P = q.geometry.attributes.position, N = q.geometry.attributes.normal; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(q.matrixWorld); [v.x, v.y, v.z].forEach((c, a) => { assert.ok(Number.isFinite(c) && Math.abs(c) * 2000 <= size[a] + .05, `${name}: ${c * 2000} > ${size[a]}`); }); assert.ok(Number.isFinite(N.getX(i)) && Number.isFinite(N.getY(i)) && Number.isFinite(N.getZ(i)), name + ' 법선'); n++; } });
  assert.ok(n > 0, name + ' 빈 모양');
}
const values = k => { const out = []; for (const v of ['rect', 'soft', 'capsule', 'oval', 'half', 'glass', 'darkglass', 'marble', 'stone', 'slat', 'thin', 'thick', 'bevel', 'corner', 'slab', 'aframe', 'xframe', 'trestle', 'tframe', 'zframe', 'uframe', 'column', 'cross', 'double', 'cbase', 'none', 'side', 'h', 'box', 'slim', 'deep', 'monitor', 'shelf', 'book', 'peg', 'carrel', 'left', 'right', 'mid', 'drop', 'round', 'arch', 'triple']) if (!Shape.check({ type: 'desk', source: 'photo', [k]: v }).length) out.push(v); return out; };

test('책상과 테이블의 종류가 모두 있고 새 항목은 고르는 값이다', () => {
  for (const t of TYPES) assert.ok(Shape.TYPES[t], t); for (const k of PICK) { spec(k); assert.ok(values(k).length >= 2, k); }
  assert.ok(Shape.RULES.includes('tableBase') && Shape.RULES.includes('lowtable'));
});
test('종류마다 변수를 하나씩 바꿔도 바깥 치수 안에 가볍게 그려진다', () => {
  let heavy = 0;
  for (const type of TYPES) for (const [w, d, h] of SIZES) {
    const sets = [{}, { legs: 'none' }, { round: true, shelf: true, midLeg: true }, { left: ['D', 'D', 'D2'], mid: 'D', handle: 'bar', keyTray: true, screen: '#d9d6d2' }, { left: ['D', 'P3'], right: ['P'], hutch: 'book', legs: 'sled' }, { legsFolded: true }];
    if (SIZES.indexOf(SIZES.find(e => e[0] === w && e[2] === h)) < 3) for (const k of PICK) for (const v of values(k)) sets.push({ [k]: v }, { [k]: v, legs: 'taper', legFinish: 'wood', stretcher: 'box', apron: 'deep', edgeColor: '#c79a66', shelf: true }, { [k]: v, legs: 'metal', topShape: k === 'topShape' ? v : 'oval', mid: 'DD', handle: 'knob' });
    for (const more of sets) {
      const shape = Shape.of({ shape: { type, source: 'photo', ...more } }, [w, d, h]), t0 = Date.now(), m = FurnModel.build(T, { shape }, w, d, h), name = `${type} ${[w, d, h]} ${JSON.stringify(more)}`;
      assert.equal(shape.guessed, false, name); inside(m, [w, h, d], name); assert.ok(m.userData.tris <= 12000, `${name} 삼각형 ${m.userData.tris}`); heavy = Math.max(heavy, m.userData.tris); assert.ok(Date.now() - t0 < 200, name + ' 느림'); FurnModel.dispose(m);
    }
  }
  assert.ok(heavy > 2000);
});
test('분해한 부품과 눕힌 방향으로도 그려진다', () => {
  for (const type of TYPES) { const shape = Shape.of({ shape: { type, source: 'photo' } }, [1200, 600, 740]);
    for (const name of ['상판', '다리', '다리 틀', '서랍', '몸통', '프레임', '판재 묶음 1(포장 크기)']) for (const [w, d, h] of [[1200, 600, 40], [700, 60, 60], [1100, 550, 700], [300, 300, 90]]) inside(FurnModel.build(T, { shape, part: { name, w, d, h } }, w, d, h), [w, h, d], `${type} ${name}`);
    for (const axes of [[0, 1, 2], [2, 0, 1], [1, 2, 0]]) { const e = [1200, 600, 740], o = { axes, w: e[axes[0]], l: e[axes[1]], h: e[axes[2]] }; inside(FurnModel.oriented(T, { shape }, o), [o.l, o.h, o.w], `${type} ${axes}`); }
  }
});
test('이름으로 새 종류를 알아보고, 전에 알아보던 이름은 그대로다', () => {
  const g = (name, size = [1200, 600, 740]) => Shape.of({ name }, size);
  for (const [n, t] of [['좌식 테이블', 'lowtable'], ['접이식 좌식 테이블', 'lowtable'], ['원목 밥상', 'lowtable'], ['교자상', 'lowtable'], ['접이식 테이블', 'foldtable'], ['폴딩 테이블 1800', 'foldtable'], ['모션데스크', 'standdesk'], ['전동 높이조절 책상', 'standdesk'], ['스탠딩 책상', 'standdesk'], ['ㄱ자 책상', 'ldesk'], ['L자형 책상', 'ldesk'], ['코너 책상', 'ldesk'], ['H형 책상', 'hdesk'], ['h형책상 세트', 'hdesk'], ['독서실 책상', 'carrel'], ['게이밍 책상', 'pcdesk'], ['게이밍 데스크', 'pcdesk'], ['콘솔', 'consoletable'], ['현관 콘솔 테이블', 'consoletable'], ['보조 테이블', 'sidetable'], ['티테이블', 'sidetable'], ['확장형 식탁', 'extable'], ['바 테이블', 'bartable'], ['홈바 테이블', 'bartable'], ['캠핑 테이블', 'camptable'], ['캠핑용 롤테이블', 'camptable'], ['아일랜드 식탁', 'islandtable'], ['네스팅 테이블', 'nesttable'],
    ['서랍 책상', 'desk'], ['4인용 식탁', 'table'], ['화장대', 'vanity'], ['소파 테이블', 'table'], ['소파테이블', 'table'], ['모니터 받침대', 'table'], ['침대 사이드 테이블', 'table'], ['책상 서랍', 'desk'], ['받침대', 'table'], ['식탁 의자 세트', 'table'], ['책상 의자 별도', 'desk'], ['컴퓨터 책상', 'desk'], ['화장대 의자', 'stool'], ['책상서랍장', 'drawers'], ['받침대 의자', 'chair']]) { const s = g(n); assert.equal(s.type, t, n); assert.equal(s.guessed, true); assert.deepEqual(Shape.check({ ...Object.fromEntries(Object.entries(s).filter(([k]) => k !== 'guessed')), source: 'estimated' }), [], n); }
  assert.equal(g('강화유리 테이블').topLook, 'glass'); assert.equal(g('블랙 유리 책상').topLook, 'darkglass'); assert.equal(g('대리석 식탁').topLook, 'marble'); assert.equal(g('타원형 식탁').topShape, 'oval'); assert.equal(g('반달 콘솔').topShape, 'half'); assert.equal(g('ㄱ자 책상 좌측').deskSide, 'left');
  assert.equal(g('원형 테이블', [900, 900, 730]).legs, 'pedestal'); assert.equal(g('소파 3인').topLook, undefined);
});
