// 연식 목록이 등록된 차와 맞는지, 더한 세대가 모르는 치수를 적지 않는지 본다
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
require('../js/core/carmodel.js'); require('../js/core/items.js'); require('../js/cars/carpicker.js'); require('../js/cars/caryears.js');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8'), cars = JSON.parse(read('data/vehicles.json')), all = CarYears.apply(cars), P = CarPicker;
const when = /^(19|20)\d{2}~((19|20)\d{2})?$/;
test('등록된 차는 모두 연식이 있고, 확인한 문서가 있다', () => {
  for (const [id, y] of CarYears.years) { assert.ok(all.some(c => c.id === id), id + ': 등록되지 않은 차'); assert.match(y.when, when, id); assert.match(y.url, /^https?:\/\/\S+$/, id); }
  assert.deepEqual(all.filter(c => !P.range(c.generation)).map(c => c.id), []);
  for (const c of cars) if (P.range(c.generation) && !CarYears.years.get(c.id)?.made) assert.equal(all.find(x => x.id === c.id).generation, c.generation);
});
test('더한 세대는 형식이 맞고 이름이 겹치지 않으며 치수를 적지 않는다', () => {
  assert.equal(new Set(all.map(c => c.id)).size, all.length);
  const key = c => [c.maker, c.model, c.generation].join('|'); assert.equal(new Set(all.map(key)).size, all.length);
  for (const { rec, url } of CarYears.more) {
    assert.deepEqual(CarModel.check(rec), [], rec.id); assert.deepEqual(rec.dims, {}); assert.match(url, /^https:\/\/\S+$/, rec.id);
    const [a, b] = P.range(rec.generation); assert.ok(a >= 2000 && a <= b, rec.id); assert.ok(Object.values(CarModel.complete(rec).dims).every(d => d.source === 'estimated'), rec.id);
  }
});
test('같은 id가 등록되면 그 기록을 쓰고, 원래 목록은 바꾸지 않는다', () => {
  const id = CarYears.more[0].rec.id, mine = { ...CarYears.more[0].rec, dims: { floorWidth: { value: 1000, tol: 20, source: 'user' } } }, out = CarYears.apply([mine]);
  assert.equal(out.filter(c => c.id === id).length, 1); assert.equal(out.find(c => c.id === id), mine);
});
test('더한 세대의 이름을 함께 적어도 가구를 찾는다', () => {
  const ctx = { CarModel, CarPicker }, furniture = JSON.parse(read('data/furniture.json')); ctx.window = ctx; vm.runInNewContext(read('js/app/finder.js'), ctx);
  for (const { rec } of CarYears.more) for (const f of furniture) { const q = `${rec.model} ${rec.generation}에 ${f.aliases[0]}`, r = ctx.Finder.split(q, all, furniture); assert.equal(r.furn && r.furn.id, f.id, q); assert.ok(r.cars.some(c => c.id === rec.id), q); }
});
test('세대와 연식을 적으면 그 차를 찾는다', () => {
  const ctx = { CarModel, CarPicker }; ctx.window = ctx; vm.runInNewContext(read('js/app/finder.js'), ctx);
  for (const [q, id] of [['쏘나타 2016년식', 'hyundai-sonata-lf'], ['LF 쏘나타', 'hyundai-sonata-lf'], ['그랜져 HG', 'hyundai-grandeur-hg'], ['쏘렌토 R', 'kia-sorento-xm'], ['카니발 2017년식', 'kia-carnival-yp']]) {
    assert.deepEqual(all.filter(c => P.matches(c, q)).map(c => c.id), [id], q); assert.deepEqual([...ctx.Finder.split(q + '에 말름 6칸 서랍장', all, JSON.parse(read('data/furniture.json'))).cars].map(c => c.id), [id], q);
  }
});
test('수입차는 기록이나 목록의 생산 기간 대신 국내 판매 기간을 보여 준다', () => {
  const gen = id => all.find(c => c.id === id).generation, abroad = [...CarYears.years].filter(([, y]) => y.made);
  for (const [id, y] of abroad) { assert.equal(gen(id).match(/\d{4}~/g).length, 1, id); assert.ok(gen(id).endsWith(`(${y.when})`), id); assert.ok(y.made <= P.range(gen(id))[0], id); }
  assert.equal(gen('tesla-model-s-2012'), '(2017~2021)'); assert.equal(gen('bmw-x3-f25'), 'F25 (2011~2017)'); assert.equal(gen('vw-golf-g6'), '6세대 (2009~2013)'); assert.equal(gen('byd-dolphin'), '1세대 (2026~)');
});
test('다른 AI가 생산 연도로 답해도 목록에 있는 수입차로 알아본다', () => {
  for (const when of ['2015~2021', '2018~']) assert.equal(P.twin(all, { maker: '테슬라', model: '모델 X', generation: `(${when})` }).id, 'tesla-model-x-2015');
});
