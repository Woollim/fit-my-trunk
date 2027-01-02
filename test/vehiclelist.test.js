// 지원 차종 표: 지원하는 차가 빠지거나 겹치지 않는지, 등록된 차를 "없음"으로 적지 않는지 본다
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { build, page } = require('../tools/vehicle-list.js');
const root = path.join(__dirname, '..'), dir = path.join(root, 'data/vehicles');
const records = fs.readdirSync(dir).filter(f => f.endsWith('.json')).map(f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))), text = fs.readFileSync(path.join(root, 'tools/vehicle-list.txt'), 'utf8');
test('지원하는 차가 모두 한 번씩 들어가고, 이름이 겹치지 않는다', () => {
  const t = build(records, text), shown = [...t.now, ...t.old, ...t.rest].flatMap(g => g.gens);
  assert.equal(shown.length, t.rows.length); assert.equal(shown.filter(r => r.ok).length, CarYears.apply(Items.publishable(records)).length);
  assert.equal(new Set(shown.map(r => [r.maker, r.model, r.name].join('|'))).size, shown.length);
  assert.equal(page(t).match(/ \| ✅ \| (?:출처|추정)/g).length, shown.filter(r => r.ok).length);
});
test('없는 차로 적어 둔 차가 등록되면 지원으로 바뀐다', () => {
  const nx5 = { id: 'hyundai-tucson-nx5', maker: '현대', model: '투싼', generation: 'NX5 (2026~)', bodyType: 'suv', foldType: 'full', dims: {} }, rest = records.filter(r => r.id !== nx5.id);
  assert.deepEqual(build([...rest, nx5], text).rows.filter(r => r.model === '투싼' && /2026/.test(r.name)).map(r => r.ok), [true]);
});
test('국내 판매 기간으로 바뀐 차를 생산 연식 때문에 "없음"으로 한 번 더 적지 않는다', () => {
  const ex30 = { id: 'volvo-ex30', maker: '볼보', model: 'EX30', generation: '2023~', bodyType: 'suv', foldType: 'full', dims: {} };
  assert.deepEqual(build([...records.filter(r => r.id !== ex30.id), ex30], text).rows.filter(r => r.model === 'EX30').map(r => r.ok), [true]);
});
