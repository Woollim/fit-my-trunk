const test = require('node:test'), assert = require('node:assert/strict');
require('../carmodel.js'); require('../fit.js'); require('../basis.js');
const d = (value, source = 'measured') => ({ value, tol: 5, source });
const car = dims => CarModel.complete({ id: 'x', bodyType: 'sedan', foldType: 'full', dims });
const FULL = { openingWidth: d(1000), openingHeight: d(450), floorWidth: d(1000), ceilingHeight: d(500), lengthUp: d(1000) };
const list = (v, mode = 'up') => { const r = Fit.judge(v, [500, 400, 300], mode, {}); return Fit.details(v, mode, r.options[0], false).list; };
test('자료가 하나도 없는 차는 통째로 추정이다', () => {
  const v = car({}); for (const m of ['up', 'folded']) assert.deepEqual(Basis.of(v, m, list(v, m)), { level: 'guess', axes: ['폭', '높이', '길이'] });
});
test('쓰는 치수가 모두 자료에 있으면 추정이 아니다', () => {
  const v = car(FULL); assert.deepEqual(Basis.of(v, 'up', list(v)), { level: 'known', axes: [] });
});
test('추정치가 결과를 가르는 방향만 이름을 댄다', () => {
  const { openingHeight, ...rest } = FULL, v = car(rest); assert.deepEqual(Basis.of(v, 'up', list(v)), { level: 'some', axes: ['높이'] });
});
test('접은 길이만 모르면 접었을 때만 길이가 추정이다', () => {
  const v = car(FULL); assert.ok(Basis.of(v, 'folded', list(v, 'folded')).axes.includes('길이')); assert.ok(!Basis.of(v, 'up', list(v)).axes.length);
});
test('직접 잰 값을 넣으면 통째로 추정인 상태에서 벗어난다', () => {
  const v = car({ openingWidth: d(1000, 'user') }); assert.equal(Basis.of(v, 'up', list(v)).level, 'some');
  const all = car(Object.fromEntries(Object.entries(FULL).map(([k, x]) => [k, { ...x, source: 'user' }]))); assert.equal(Basis.of(all, 'up', list(all)).level, 'mine');
});
test('Fit이 비교하는 치수는 모두 차 치수 이름으로 이어진다', () => {
  const v = car(FULL); for (const m of ['up', 'folded']) for (const x of list(v, m)) assert.ok(v.dims[Basis.keyOf(x.id, m)], x.id);
});
