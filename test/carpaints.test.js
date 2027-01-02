// 차마다 나온 외장 색 데이터: node --test test/carpaints.test.js
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
require('../js/cars/carpaints.js'); require('../js/core/items.js');
const cars = fs.readdirSync(path.join(__dirname, '../data/vehicles')).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5));

test('색을 확인하지 못한 차는 null이다', () => {
  assert.equal(CarPaints.of('vw-tiguan-g3'), null); // 국내 판매를 확인하지 못함
  assert.equal(CarPaints.of('없는 차'), null); assert.equal(CarPaints.of('constructor'), null);
});
test('없는 차의 색이나 아무 차도 안 쓰는 색이 없다', () => {
  assert.deepEqual(CarPaints.ids().filter(id => !cars.includes(id)), []);
  const used = new Set(CarPaints.ids().flatMap(id => CarPaints.of(id).map(c => c.name)));
  assert.deepEqual(CarPaints.names().filter(n => !used.has(n)), []);
});
test('색마다 그릴 값과 계열이 있고 차마다 출처가 있다', () => {
  for (const id of CarPaints.ids()) {
    const l = CarPaints.of(id); assert.ok(l.length >= 4, id);
    for (const c of l) { assert.match(c.hex, /^#[0-9a-f]{6}$/); assert.ok(CarPaints.TONES.includes(c.tone)); assert.ok(!(c.metal && c.matte)); assert.ok(c.name.length <= 20, c.name); }
    const from = CarPaints.from(id); assert.ok(from.length, id); for (const u of from) assert.equal(Items.badUrl(u), '', u);
  }
});
