const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
globalThis.window = globalThis; require('../js/core/carmodel.js'); require('../js/core/fit.js');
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
test('너무 긴 가구는 높이가 아니라 길이가 모자란다고 한다', () => {
  const load = f => read('furniture/' + f).parts.map(q => [q.w, q.d, q.h])[0], why = (c, f, mode) => { const v = CarModel.complete(read('vehicles/' + c)), r = Fit.judge(v, load(f), mode, {}), o = r.options[0]; assert.equal(r.status, 'no'); return [Fit.shortfall(Fit.details(v, mode, o, false).list, o), o, Fit.space(v, mode, 0)]; };
  for (const mode of ['up', 'folded']) {
    const [m, o, sp] = why('kia-morning-ja.json', 'ikea-billy-80x28x202.json', mode);
    assert.equal(m.id, 'length'); assert.ok(-m.gap >= o.l - sp.L - 10, `${mode} ${m.gap}`); // 모자란 길이를 실제보다 짧게 말하지 않는다
  }
});
test('높이를 조금 줄이면 들어갈 때는 높이를 이유로 든다', () => {
  const o = { l: 1200, h: 700 }, L = (h, l) => [{ id: 'openW', gap: -50 }, { id: 'height', gap: h }, { id: 'length', gap: l }];
  assert.equal(Fit.shortfall(L(-80, -300), o).id, 'height'); assert.equal(Fit.shortfall(L(-690, -900), o).id, 'length'); assert.equal(Fit.shortfall(L(20, 30), o), undefined);
});
