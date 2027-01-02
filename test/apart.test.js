const test = require('node:test'), assert = require('node:assert/strict');
global.window = globalThis; // finder.js는 브라우저 파일이다
require('../js/core/carmodel.js'); require('../js/core/shape.js'); require('../js/core/items.js'); require('../js/core/fit.js'); require('../js/app/finder.js');
const U = 'https://example.com/a', part = (o = {}) => ({ name: '다리', w: 50, d: 50, h: 700, source: 'official', ...o });
const item = apart => ({ id: 'b-1', name: '책상', brand: '브랜드', model: 'M1', url: U, source: 'official', keepUpright: false, detachable: !!apart, parts: [{ name: '', w: 1200, d: 600, h: 720 }], ...(apart && { apart }) });
const errors = a => Items.check('furniture', item(a), []);

test('저장소에는 근거가 있는 분해 정보만 받는다', () => {
  assert.deepEqual(errors(null), []);
  assert.deepEqual(errors({ source: 'official', url: U, tools: '육각렌치', parts: [part({ count: 4 }), part({ name: '상판', url: U + '2' })] }), []);
  assert.deepEqual(errors({ source: 'official', url: U, parts: [] }), []);
  for (const a of [{ source: 'estimated', url: U, parts: [] }, { source: 'official', parts: [] }, { source: 'official', url: U, parts: [part({ source: 'estimated' })] }, { source: 'official', url: U, parts: [part({ w: 0 })] }, { source: 'official', url: U, parts: [part({ count: 0 })] }, { source: 'official', url: U, parts: [part(), part()] }, { source: 'official', url: U, parts: [part({ x: 1 })] }, { source: 'official', url: U, parts: [null] }, { source: 'official', url: 'https://www.daangn.com/1', parts: [] }, { source: 'official', url: U }, 'x']) assert.ok(errors(a).length, JSON.stringify(a));
  assert.ok(Items.check('furniture', { ...item(null), detachable: true }, []).length);
});
test('AI의 답에서 주소 없는 값은 추정으로 낮춘다', () => {
  const f = a => Finder.toApart(JSON.stringify({ apart: a }));
  assert.equal(f(null), null); assert.equal(f({ source: 'estimated', parts: [] }), null);
  const a = f({ source: 'official', url: '', parts: [part({ count: 4 })] }); assert.equal(a.source, 'estimated'); assert.equal(a.parts[0].source, 'estimated'); assert.equal(a.parts[0].count, 4);
  assert.deepEqual(f({ source: 'official', url: U, parts: [part(), part({ w: 'x' })] }).parts, []); // 하나라도 이상하면 빠진 부품이 생기지 않게 비운다
  assert.deepEqual(CarModel.checkFurniture(item(f({ source: 'official', url: U, parts: [part()] }))), []);
});
test('분해한 부품은 포갠 덩어리로도 판정한다', () => {
  const v = CarModel.complete({ id: 'x', maker: 'a', model: 'b', bodyType: 'suv', foldType: 'full', dims: {} }), j = (p, o) => Fit.judgeParts(v, p, 'folded', o);
  const flat = [part({ name: '판', w: 500, d: 1000, h: 40, count: 3 }), part({ name: '옆판', w: 400, d: 900, h: 30 })];
  assert.deepEqual(j(flat).box, [500, 1000, 150]); assert.equal(j(flat).status, 'ok');
  assert.equal(j([{ ...flat[0], source: 'estimated' }]).status, 'tight'); // 짐작한 치수로는 들어가요라고 하지 않는다
  assert.equal(j(flat, { estimated: true }).status, 'tight'); // 분해할 수 있는지부터 짐작이면
  assert.equal(j([part({ name: '통', w: 500, d: 500, h: 500, count: 6 })]).status, 'each');
  assert.equal(j(flat, { upright: true }).stack, null); assert.equal(j([part({ name: '큰 판', w: 3000, d: 3000, h: 40 }), flat[0]]).status, 'no');
  assert.equal(Fit.judgeParts({ ...v, foldType: 'none' }, flat, 'folded').status, 'nofold');
});
test('화면에 넣는 분해 정보는 모두 esc를 거친다', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '../js/app/app.js'), 'utf8');
  assert.ok(!/\$\{[^{}]*st\.apart\.tools \+/.test(src)); assert.match(src, /esc\(st\.apart\.tools\)/);
});
test('복사하는 요청문에 채우지 못한 자리가 남지 않고, 형식은 올바른 JSON이다', () => {
  const cars = [{ id: 'a-b', maker: '가', model: '나' }], bare = [{ id: 'c-d', maker: '다', model: '라', generation: undefined }], f = { ...item(null), url: U }, form = t => JSON.parse(t.slice(t.lastIndexOf('형식:') + 3));
  const all = { car: Finder.carPrompt('없는 차'), both: Finder.askPrompt('쏘렌토에 빌리', { car: true, furn: true }, [...cars, ...bare]), furn: Finder.askPrompt('빌리', { furn: true }, cars), onlyCar: Finder.askPrompt('포터', { car: true }, cars), apart: Finder.apartPrompt(f), noUrl: Finder.apartPrompt({ parts: f.parts, name: '책상' }) };
  for (const [k, t] of Object.entries(all)) { assert.ok(!/\$\{|undefined|\[object|NaN|\bfalse\b(?!,"|\})/.test(t.replace(/"(official|keepUpright)":false/g, '')), k + ': ' + t); form(t); }
  assert.deepEqual(Object.keys(form(all.furn).furniture.items[0].apart), ['source', 'url', 'tools', 'parts']); assert.deepEqual(Object.keys(form(all.both)), ['car', 'furniture']);
});

test('포갠 덩어리 속 부품은 덩어리 안에 있고 서로 겹치지 않는다', () => {
  const parts = [part({ name: '다리', w: 60, d: 680, h: 690, count: 2 }), part({ name: '상판', w: 1200, d: 700, h: 30 }), part({ name: '가로대', w: 40, d: 40, h: 600, count: 5 })];
  const { box, pieces } = Fit.pile(parts), lo = (q, i) => q.at[i] - q.size[i] / 2, hi = (q, i) => q.at[i] + q.size[i] / 2;
  assert.equal(pieces.length, 8); assert.equal(pieces[0].part, 1); // 가장 넓은 상판이 바닥
  for (const q of pieces) {
    const p = parts[q.part]; assert.deepEqual(q.size, q.axes.map(i => [p.w, p.d, p.h][i])); assert.equal(new Set(q.axes).size, 3);
    for (const i of [0, 1, 2]) assert.ok(lo(q, i) >= -box[i] / 2 - 1e-6 && hi(q, i) <= box[i] / 2 + 1e-6);
  }
  pieces.forEach((a, n) => pieces.slice(n + 1).forEach(b => assert.ok([0, 1, 2].some(i => hi(a, i) <= lo(b, i) + 1e-6 || hi(b, i) <= lo(a, i) + 1e-6))));
});

test('작은 부품은 한 층에 나란히 놓아 덩어리 높이를 잰다', () => {
  const parts = [part({ name: '상판', w: 920, d: 859, h: 44 }), part({ name: '다리', w: 89, d: 62, h: 648, count: 4 })];
  assert.deepEqual(Fit.pile(parts).box, [859, 920, 44 + 62]);
  assert.deepEqual(Fit.pile([part({ name: '다리', w: 60, d: 680, h: 690, count: 2 }), part({ name: '상판', w: 1200, d: 700, h: 30 })]).box, [700, 1200, 150]); // 나란히 놓을 자리가 없으면 겹친다
});
