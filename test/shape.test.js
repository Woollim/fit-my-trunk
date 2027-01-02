const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
global.window = globalThis;
const T = global.THREE = require('../vendor/three-r128.min.js');
require('../js/core/carmodel.js'); require('../js/core/shape.js'); require('../js/core/items.js'); require('../js/core/fit.js'); require('../js/3d/furnmodel.js'); require('../js/app/finder.js');
const dir = path.join(__dirname, '../data/furniture'), items = fs.readdirSync(dir).map(f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));

// 그린 모양이 [x, y, z] mm 안에 있고 숫자가 온전한지 본다. 크기를 돌려준다
function inside(m, size, name) {
  m.updateMatrixWorld(true); const v = new T.Vector3(), hi = [0, 0, 0]; let n = 0;
  m.traverse(q => { if (!q.geometry) return; const P = q.geometry.attributes.position, N = q.geometry.attributes.normal; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(q.matrixWorld); [v.x, v.y, v.z].forEach((c, a) => { assert.ok(Number.isFinite(c), name + ' 숫자가 아님'); hi[a] = Math.max(hi[a], Math.abs(c) * 2000); }); assert.ok(Number.isFinite(N.getX(i)), name + ' 법선'); n++; } });
  assert.ok(n > 0, name + ' 빈 모양'); size.forEach((s, a) => assert.ok(hi[a] <= s + .05, `${name}: ${hi} > ${size}`)); return hi;
}
const SIZES = [[800, 400, 1200], [1800, 900, 750], [400, 400, 400], [900, 2000, 300], [60, 700, 1900], [2600, 1500, 850], [120, 90, 60]];

test('어떤 종류와 크기도 판정한 바깥 치수를 넘지 않는다', () => {
  for (const type of Object.keys(Shape.TYPES)) for (const [w, d, h] of SIZES) for (const more of [{}, { legs: 'taper', handle: 'knob', topColor: '#112233', round: true, arms: true }, { legs: 'sled', handle: 'bar', front: ['DPGMO', 'O2'], left: ['D', 'P3'], mid: 'DD', shelf: true, screen: '#aabbcc', edgeColor: '#c79a66', chaise: 'left', bent: true }]) {
    const shape = Shape.of({ shape: { type, source: 'photo', ...more } }, [w, d, h]), m = FurnModel.build(T, { shape }, w, d, h); assert.equal(shape.guessed, false);
    inside(m, [w, h, d], `${type} ${[w, d, h]}`); assert.ok(m.userData.tris < 20000, `${type} 삼각형 ${m.userData.tris}`);
  }
});
test('판정한 방향 그대로 놓는다', () => {
  for (const f of items) { const p = f.parts[0], shape = Shape.of(f); for (const axes of [[0, 1, 2], [1, 0, 2], [0, 2, 1], [2, 0, 1], [1, 2, 0], [2, 1, 0]]) {
    const e = [p.w, p.d, p.h], o = { axes, w: e[axes[0]], l: e[axes[1]], h: e[axes[2]] }, m = FurnModel.oriented(T, { shape }, o), hi = inside(m, [o.l, o.h, o.w], f.id); hi.forEach((x, a) => assert.ok(x > [o.l, o.h, o.w][a] * .93, `${f.id} ${axes} 너무 작음`));
  } }
});
test('분해한 부품도 부품 치수를 넘지 않는다', () => {
  for (const f of items) for (const p of (f.apart && f.apart.parts) || []) inside(FurnModel.oriented(T, { shape: Shape.of(f), part: p, index: 1 }, { axes: [1, 0, 2], w: p.d, l: p.w, h: p.h }), [p.w, p.h, p.d], f.id + ' ' + p.name);
  for (const name of ['상판', '다리', '다리 틀', '문짝', '서랍', '등받이', '쿠션', '매트리스', '프레임', '몸통', '옆판', '판재 묶음 1(포장 크기)', '알 수 없는 것']) for (const n of ['식탁', '원목 의자', '3인 소파', '옷장', '침대', '사무용 의자']) for (const [w, d, h] of SIZES) inside(FurnModel.build(T, { shape: Shape.of({ name: n }, [1200, 700, 740]), part: { name, w, d, h } }, w, d, h), [w, h, d], `${n} ${name} ${[w, d, h]}`);
});
test('이름으로 종류와 특징을 짐작하고 추정이라고 알린다', () => {
  const g = (name, ...size) => Shape.of({ name }, size.length ? size : [800, 400, 1200]);
  for (const [n, t] of [['월넛 5단 서랍장', 'drawers'], ['책상서랍장', 'drawers'], ['서랍 책상', 'desk'], ['4인용 식탁', 'table'], ['1인용 소파', 'armchair'], ['3인 소파', 'sofa'], ['게이밍의자', 'office'], ['퀸 침대 프레임', 'bed'], ['LG 드럼세탁기', 'washer'], ['비스포크 4도어 냉장고', 'fridge'], ['화장대', 'vanity'], ['5단 책장', 'shelf'], ['소파 테이블', 'table'], ['소파테이블', 'table'], ['모니터 받침대', 'table'], ['받침대 의자', 'chair'], ['침대 협탁', 'drawers'], ['침대 사이드 테이블', 'table'], ['세탁기 선반', 'shelf'], ['전자레인지대', 'cabinet'], ['냉장고 옆 수납장', 'cabinet'], ['소파 스툴', 'stool'], ['TV 스탠드', 'tvbench'], ['책상 서랍', 'desk'], ['수납 침대 서랍형', 'bed'], ['퀸 침대 (매트리스 포함)', 'bed'], ['화장대 의자', 'stool'], ['받침대', 'table'], ['시디즈 T50 의자', 'office'], ['허먼밀러 에어론 체어', 'office'], ['게이밍 체어', 'office'], ['1인 리클라이너 소파', 'armchair'], ['1인용 패브릭 소파', 'armchair'], ['3인 패브릭 소파', 'sofa'], ['식탁 의자 세트', 'table'], ['3인 소파+스툴', 'sofa'], ['책상 의자 별도', 'desk'], ['냉장고장', 'cabinet'], ['이불장', 'wardrobe'], ['컴퓨터 책상', 'desk']]) { const s = g(n); assert.equal(s.type, t, n); assert.equal(s.guessed, !s.model, n); }
  assert.equal(g('월넛 5단 서랍장').front.length, 5); assert.deepEqual(g('책장 2x4', 770, 390, 1470).front, ['OO', 'OO', 'OO', 'OO']); assert.equal(g('3인 소파', 2000, 900, 800).seats, 3); assert.equal(g('화이트 책장').color, '#f4f3ef');
  assert.equal(g('직접 넣은 가구', 800, 300, 1800).type, 'shelf');
});
test('생김새 형식을 검사하고, AI의 답에서는 쓸 수 있는 것만 남긴다', () => {
  for (const f of items) if (f.shape) assert.deepEqual(Shape.check(f.shape), [], f.id);
  for (const s of [null, 'x', {}, { type: 'x', source: 'photo' }, { type: 'constructor', source: 'photo' }, { type: 'desk' }, { type: 'desk', source: 'photo', color: 'red' }, { type: 'desk', source: 'photo', front: ['X'] }, { type: 'desk', source: 'photo', a: 1 }, { type: 'desk', source: 'photo', seats: 99 }]) assert.ok(Shape.check(s).length, JSON.stringify(s));
  assert.deepEqual(Shape.clean({ type: 'desk', color: 'red', legs: 'metal', front: null, x: 1, source: 'photo' }), { type: 'desk', source: 'photo', legs: 'metal' }); assert.equal(Shape.clean({ type: '책상' }), null); assert.equal(Shape.clean({ type: 'desk' }).source, 'estimated');
  const a = Finder.toAnswer(JSON.stringify({ furniture: { items: [{ name: '책상', brand: 'b', model: 'm', url: 'https://example.com/a', parts: [{ w: 1200, d: 600, h: 720 }], shape: { type: 'desk', legs: 'bad', color: '#ffffff' } }] } }), { furn: true }, []); assert.deepEqual(a.items[0].shape, { type: 'desk', source: 'estimated', color: '#ffffff' });
  assert.ok(Finder.askPrompt('책상', { furn: true }, []).includes('"shape"'));
});
