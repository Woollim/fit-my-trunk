// 침대 묶음(shapes/bed.js, furn/bed.js)의 종류와 변수. 어떤 조합도 바깥 치수를 넘지 않고 휴대폰에서 무겁지 않은지 본다
const test = require('node:test'), assert = require('node:assert/strict');
global.window = globalThis;
const T = global.THREE = require('../vendor/three-r128.min.js');
require('../js/core/shape.js'); require('../js/3d/furnmodel.js');
const BEDS = ['bed', 'lowbed', 'platformbed', 'stonebed', 'motionbed', 'daybed', 'bunk', 'loftbed', 'crib', 'bumperbed', 'foldbed', 'campcot', 'bedhead', 'topper', 'mattress'];
// 종류마다 모양을 바꾸는 항목
const FRAME = ['headStyle', 'headTuft', 'headHeight', 'footboard', 'bedBase', 'bedGuard', 'mattressThick', 'bedding'];
const CHOICE = { bed: FRAME, lowbed: FRAME, platformbed: FRAME, stonebed: FRAME, daybed: FRAME, bedhead: ['headStyle', 'headTuft'], bunk: ['headStyle', 'bedLadder', 'bedding'], loftbed: ['headStyle', 'bedLadder', 'loftUnder'], motionbed: ['bedTilt', 'mattressThick'], crib: ['headStyle', 'bedBase'], topper: ['bedFold'], foldbed: ['bedFold'], bumperbed: ['bedding'], campcot: ['bedding'], mattress: ['bedding'] };

// 모양을 만들어 [가로, 높이, 세로] 안에 있는지 보고 삼각형 수를 돌려준다
function build(shape, w, d, h) {
  const s = Shape.of({ shape: { source: 'photo', ...shape } }, [w, d, h]), m = FurnModel.build(T, { shape: s }, w, d, h), v = new T.Vector3(), size = [w, h, d]; let n = 0;
  assert.deepEqual(Shape.check({ source: 'photo', ...shape }), [], JSON.stringify(shape));
  m.traverse(q => { if (!q.geometry) return; for (const A of [q.geometry.attributes.position, q.geometry.attributes.normal]) for (let i = 0; i < A.count; i++) { v.fromBufferAttribute(A, i); [v.x, v.y, v.z].forEach((c, a) => { assert.ok(Number.isFinite(c), `${shape.type} ${[w, d, h]} 숫자가 아님`); if (A === q.geometry.attributes.position) assert.ok(Math.abs(c) * 2000 <= size[a] + .05, `${JSON.stringify(shape)} ${[w, d, h]} 밖으로 나감`); }); n++; } });
  assert.ok(n > 0, shape.type + ' 빈 모양'); return m.userData.tris;
}

test('침대 종류가 모두 있고 그리는 함수가 있다', () => {
  for (const t of BEDS) { assert.ok(Shape.TYPES[t], t); assert.ok(build({ type: t }, 1500, 2000, 900) > 0); }
});
test('고르는 값을 하나씩 바꿔도 바깥 치수를 넘지 않고 가볍다', () => {
  const sizes = [[1600, 2100, 1100], [2100, 1100, 1700], [1000, 2000, 400], [700, 300, 1100], [90, 1500, 1000], [300, 300, 1100], [2700, 2150, 700]]; let worst = 0, turn = 0; // 값마다 크기를 돌아가며 본다
  for (const t of BEDS) for (const key of CHOICE[t]) for (const v of Object.keys(valuesOf(key))) for (const [w, d, h] of [sizes[turn++ % sizes.length]])
    for (const more of [{}, { mattress: true, headboard: true, pillows: 4, bedDrawers: 4, finish: 'fabric', headTuft: 'button', bedGuard: 'both', footboard: 'high' }, { mattress: false, pillows: 0, legs: 'taper', finish: 'metal' }]) {
      const tris = build({ type: t, ...more, [key]: v }, w, d, h); worst = Math.max(worst, tris); assert.ok(tris <= 12000, `${t} ${key}=${v} ${JSON.stringify(more)} ${[w, d, h]} 삼각형 ${tris}`);
    }
  assert.ok(worst > 3000);
});
function valuesOf(key) { const out = {}; for (const v of ['panel', 'cushion', 'slat', 'rail', 'rattan', 'shelf', 'arch', 'wing', 'metal', 'none', 'plain', 'button', 'channel', 'grid', 'low', 'mid', 'high', 'legs', 'box', 'drawers', 'float', 'one', 'both', 'thin', 'thick', 'bare', 'duvet', 'throw', 'left', 'right', 'end', 'open', 'desk', 'storage', 'flat', 'head', 'folded', 'rolled']) if (!Shape.check({ type: 'bed', source: 'photo', [key]: v }).length) out[v] = 1; return out; }
test('이름으로 침대 종류와 특징을 알아본다', () => {
  const g = (name, ...size) => Shape.of({ name }, size.length ? size : [1500, 2000, 900]);
  for (const [n, t] of [['퀸 침대', 'bed'], ['퀸 침대 프레임', 'bed'], ['수납 침대 서랍형', 'bed'], ['퀸 침대 (매트리스 포함)', 'bed'], ['퀸 매트리스', 'mattress'], ['토퍼 슈퍼싱글', 'topper'], ['3단 접이식 매트리스', 'topper'], ['저상형 패밀리 침대', 'lowbed'], ['저상형 침대 프레임', 'lowbed'], ['평상형 침대', 'platformbed'], ['원목 평상', 'platformbed'], ['돌침대', 'stonebed'], ['흙침대 퀸', 'stonebed'], ['모션베드', 'motionbed'], ['모션베드 슈퍼싱글 침대', 'motionbed'], ['전동 침대', 'motionbed'], ['데이베드', 'daybed'], ['2층 침대', 'bunk'], ['이층침대', 'bunk'], ['벙커 침대', 'loftbed'], ['벙커 침대 책상형', 'loftbed'], ['아기 침대', 'crib'], ['범퍼 침대', 'bumperbed'], ['접이식 침대', 'foldbed'], ['라꾸라꾸', 'foldbed'], ['야전 침대', 'campcot'], ['침대 헤드보드', 'bedhead'], ['침대 협탁', 'drawers'], ['침대 사이드 테이블', 'table']]) assert.equal(g(n).type, t, n);
  assert.equal(g('수납 침대 서랍형').bedBase, 'drawers'); assert.equal(g('퀸 침대 프레임').mattress, false); assert.equal(g('퀸 침대 (매트리스 포함)').mattress, true); assert.equal(g('퀸 침대 매트리스 제외').mattress, false);
  assert.equal(g('철제 침대').headStyle, 'metal'); assert.equal(g('라탄 침대').headStyle, 'rattan'); assert.equal(g('패브릭 침대').headStyle, 'cushion'); assert.equal(g('벙커 침대 책상형').loftUnder, 'desk');
  assert.equal(g('토퍼', 320, 320, 1100).bedFold, 'rolled'); assert.equal(g('3단 접이식 매트리스', 1000, 670, 300).bedFold, 'folded'); assert.equal(g('토퍼', 1100, 2000, 70).bedFold, 'flat'); assert.equal(g('접이식 침대', 800, 360, 1100).bedFold, 'folded');
});
test('AI에 보내는 설명에 침대 항목이 들어 있고 형식이 틀리면 거른다', () => {
  for (const k of ['headStyle', 'bedBase', 'bedLadder', 'bedTilt', 'bedFold']) assert.ok(Shape.RULES.includes(k), k);
  assert.deepEqual(Shape.clean({ type: 'bed', headStyle: 'round', bedBase: 'drawers', bedDrawers: 9, pillows: 2, source: 'photo' }), { type: 'bed', source: 'photo', bedBase: 'drawers', pillows: 2 });
});
