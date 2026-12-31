const test = require('node:test'), assert = require('node:assert/strict');
global.window = globalThis; // finder.js는 브라우저 파일이다
require('../carmodel.js'); require('../items.js'); require('../fit.js'); require('../finder.js');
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
  assert.equal(j([part({ name: '통', w: 500, d: 500, h: 500, count: 6 })]).status, 'each');
  assert.equal(j(flat, { upright: true }).stack, null); assert.equal(j([part({ name: '큰 판', w: 3000, d: 3000, h: 40 }), flat[0]]).status, 'no');
  assert.equal(Fit.judgeParts({ ...v, foldType: 'none' }, flat, 'folded').status, 'nofold');
});
