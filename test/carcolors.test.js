const test = require('node:test'), assert = require('node:assert');
const box = {}; globalThis.localStorage = { getItem: k => box[k] ?? null, setItem: (k, v) => { box[k] = String(v); } };
const PAINTS = { a: [{ id: 'snow', name: '스노우 화이트 펄', hex: '#fff', tone: 'white' }, { id: 'ink', name: '잉크 블랙', hex: '#000', tone: 'black' }, { id: 'sea', name: '바다 블루', hex: '#00f', tone: 'blue' }], b: [{ id: 'navy', name: '네이비', hex: '#008', tone: 'blue' }, { id: 'w', name: '화이트', hex: '#eee', tone: 'white' }], c: [{ id: 'r', name: '레드', hex: '#f00', tone: 'red' }] };
globalThis.CarPaints = { of: id => PAINTS[id] || null };
require('../js/cars/carcolors.js'); const { CarColors } = globalThis, clear = () => { for (const k in box) delete box[k]; };

test('확인한 차는 그 차의 색만, 확인하지 못한 차는 기본 색만 보여 준다', () => {
  assert.deepEqual(CarColors.list('a').map(c => c.id), ['snow', 'ink', 'sea']); assert.equal(CarColors.known('a'), true);
  assert.deepEqual(CarColors.list('z').map(c => c.tone), ['white', 'silver', 'gray', 'black']); assert.equal(CarColors.known('z'), false);
});
test('고르지 않았으면 밝은 가구일 때 어두운 색으로 시작한다', () => {
  clear(); assert.equal(CarColors.now('a', false).id, 'snow'); assert.equal(CarColors.now('a', true).id, 'ink'); assert.equal(CarColors.now('z', true).id, 'gray'); assert.equal(CarColors.now('c', false).id, 'r');
});
test('고른 색은 차마다 남고, 다른 차에는 비슷한 색으로 이어진다', () => {
  clear(); assert.equal(CarColors.pick('a', '없는색'), null); CarColors.pick('a', 'sea'); assert.equal(CarColors.now('b', false).id, 'navy'); CarColors.pick('b', 'w');
  assert.equal(CarColors.now('a', true).id, 'sea'); assert.equal(CarColors.now('c', true).id, 'r');
});
test('망가진 저장값과 예전 저장값을 견딘다', () => {
  clear(); box['fit.colors'] = '{'; box['fit.color'] = 'blue'; assert.equal(CarColors.now('a', false).id, 'sea');
});
