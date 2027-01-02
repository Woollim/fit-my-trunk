// 차 선택 목록이 많이 타는 차부터 나오는지 본다
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
require('../js/core/carmodel.js'); require('../js/core/items.js'); require('../js/cars/caryears.js'); require('../js/cars/carpicker.js'); require('../js/cars/carsales.js');
const dir = path.join(__dirname, '../data/vehicles'), cars = CarYears.apply(fs.readdirSync(dir).filter(f => f.endsWith('.json')).map(f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')))).sort(CarSales.compare);
const top = (m, n) => CarPicker.models(cars, m).slice(0, n);
test('제조사와 모델을 많이 타는 순으로 보여 준다', () => {
  assert.deepEqual(CarPicker.makers(cars).slice(0, 2), ['현대', '기아']);
  assert.deepEqual(top('현대', 5), ['그랜저', '아반떼', '쏘나타', '싼타페', '투싼']);
  assert.deepEqual(top('기아', 2), ['모닝', '쏘렌토']);
  assert.equal(top('쉐보레', 1)[0], '스파크'); // 단종된 차도 많이 팔렸으면 앞에 둔다
});
test('판매량을 모르는 차와 제조사는 뒤에 가나다순으로 둔다', () => {
  const c = (maker, model) => ({ maker, model }), list = [c('현대', '하차'), c('', '내 차'), c('없는회사', '나'), c('현대', '가차'), c('폴스타', '폴스타 2'), c('현대', '쏘나타')].sort(CarSales.compare);
  assert.deepEqual(list.map(x => x.model), ['쏘나타', '가차', '하차', '폴스타 2', '내 차', '나']);
});
test('판매량은 숫자이고 이름이 겹치지 않는다', () => {
  const s = fs.readFileSync(path.join(__dirname, '../js/cars/carsales.js'), 'utf8');
  for (const [, body] of s.matchAll(/const (?:STOCK|NOW|PEAK) = `\n([^`]+)`/g)) { const r = body.trim().split('\n').map(l => l.split('|')); assert.equal(new Set(r.map(x => x[0])).size, r.length); for (const x of r) assert.match(x[1], /^\d+\+?$/, x[0]); }
});
