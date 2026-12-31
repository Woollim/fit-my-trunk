const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
globalThis.window = globalThis; require('../carmodel.js'); require('../fit.js');
const read = f => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', f), 'utf8'));
const car = read('vehicles/kia-sorento-mq4.json'), p = read('furniture/desker-dsad112m.json').parts[0], size = [p.w, p.d, p.h];
const remake = own => (k, value) => CarModel.complete(car, { ...own, [k]: { value, tol: 5, source: 'user' } });

test('재 볼 치수는 다시 계산했을 때 결과가 바뀌는 것만 고른다', () => {
  const v = CarModel.complete(car); assert.equal(Fit.judge(v, size, 'folded', {}).status, 'tight');
  assert.deepEqual(Fit.deciding(v, remake(), size, 'folded', {}), ['openingHeight']); // 추정값인 2열 위 통과 높이는 바꿔도 그대로다
});
test('이미 잰 치수는 다시 재라고 하지 않는다', () => {
  const own = { openingHeight: { value: car.dims.openingHeight.value, tol: 5, source: 'user' } };
  assert.ok(!Fit.deciding(CarModel.complete(car, own), remake(own), size, 'folded', {}).includes('openingHeight'));
});
