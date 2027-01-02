// 기록 한 건의 검사(items.js, carmodel.js)가 이름처럼 보이는 엉뚱한 값과 주소, 연락처를 거르는지 본다
const test = require('node:test'), assert = require('node:assert/strict');
require('../js/core/carmodel.js'); require('../js/core/shape.js'); require('../js/core/items.js');
const car = { id: 'a-b', maker: '시험차', model: '원', bodyType: 'suv', foldType: 'full', dims: { floorWidth: { value: 1000, tol: 20, source: 'measured', url: 'https://a.com/1' } } };
const furn = { id: 'a-b', name: '책장', brand: '나무결', model: 'AB-12', url: 'https://a.com/1', source: 'auto', keepUpright: false, detachable: false, parts: [{ name: '', w: 800, d: 300, h: 1900 }] };

test('객체에 원래 있는 이름은 차급이나 생김새로 통하지 않는다', () => {
  assert.deepEqual(Items.check('vehicles', car, []), []);
  for (const k of ['constructor', 'toString', '__proto__']) {
    assert.ok(Items.check('vehicles', { ...car, bodyType: k }, []).includes('bodyType'), k); assert.equal(CarModel.fromSearch({ ...car, bodyType: k }).rec.bodyType, 'suv', k);
    assert.ok(Items.check('vehicles', { ...car, look: JSON.parse(`{"${k}":1}`) }, []).includes('look.' + k), k);
  }
});
test('주소 끝의 점으로 중고 거래 글 검사를 피하지 못하고, 이름 칸에는 주소를 적지 못한다', () => {
  assert.deepEqual(Items.check('furniture', furn, []), []);
  for (const u of ['https://www.daangn.com/a', 'https://www.daangn.com./a', 'https://m.bunjang.co.kr./1']) assert.ok(Items.badUrl(u), u);
  for (const name of ['https://a.com/1 책장', 'WWW.a.com 책장']) assert.ok(Items.check('furniture', { ...furn, name }, []).some(e => e.startsWith('name')), name);
});
test('개인 연락처는 알아보고 치수는 연락처로 보지 않는다', () => {
  for (const s of ['a@b.co', '010-1234-5678', '01012345678', 'https://a.com/?userId=1']) assert.ok(Items.personal({ s }), s);
  for (const s of ['W1800 1200 740mm', '1,800 x 1,200 x 740mm', 'https://a.com/p?no=12345678']) assert.ok(!Items.personal({ s }), s);
});
