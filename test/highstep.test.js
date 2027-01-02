// 접은 2열의 단차가 높다고만 알려진 차는 접은 상태를 불리하게 계산하는지 본다
const test = require('node:test'), assert = require('node:assert/strict');
require('../js/core/carmodel.js'); require('../js/core/fit.js');
const dims = { floorWidth: { value: 1290, tol: 20, source: 'user' }, lengthUp: { value: 1240, tol: 71, source: 'user' } };
const car = (id, more) => CarModel.complete({ id, maker: '기아', model: 'PV5 패신저', bodyType: 'van', foldType: 'full', dims }, more), high = car('kia-pv5-passenger'), plain = car('other-van');
const folded = v => v.seatModes.find(m => m.id === 'folded');
test('단차는 높게, 그 위의 높이는 그만큼 낮게 잡고 추정치로 둔다', () => {
  assert.equal(high.dims.stepHeight.value, CarModel.DIMS.stepHeight[2]); assert.equal(high.dims.stepHeight.source, 'estimated');
  const up = high.dims.stepHeight.value - plain.dims.stepHeight.value;
  assert.equal(plain.dims.passHeight.value - high.dims.passHeight.value, up); assert.equal(folded(plain).cabinHeight.value - folded(high).cabinHeight.value, up);
  assert.deepEqual(high.seatModes[0], plain.seatModes[0]);
});
test('접었을 때 더 잘 실린다고 나오지 않고, 실제로 불리해지는 크기가 있다', () => {
  const rank = ['ok', 'tight', 'unknown', 'no']; let worse = 0;
  for (const l of [1300, 1600, 1900]) for (const d of [600, 1150]) for (const h of [500, 850, 1000]) {
    const a = rank.indexOf(Fit.judge(plain, [l, d, h], 'folded', {}).status), b = rank.indexOf(Fit.judge(high, [l, d, h], 'folded', {}).status);
    assert.ok(b >= a, [l, d, h].join('×')); worse += b > a;
  }
  assert.ok(worse > 0);
});
test('단차를 직접 재면 그 값을 쓴다', () => {
  const mine = car('kia-pv5-passenger', { stepHeight: { value: 120, tol: 5, source: 'user' } });
  assert.equal(mine.dims.stepHeight.value, 120); assert.equal(mine.dims.passHeight.value, plain.dims.passHeight.value - 100);
});
