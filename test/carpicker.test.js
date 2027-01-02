const test = require('node:test'), assert = require('node:assert/strict');
require('../carpicker.js');
const C = globalThis.CarPicker;
const cars = [
  { id: 'mq4', maker: '기아', model: '쏘렌토', generation: 'MQ4 (2020~)', aliases: ['sorento'] },
  { id: 'um', maker: '기아', model: '쏘렌토', generation: 'UM (2014~2020)' },
  { id: 'ray', maker: '기아', model: '레이', generation: '' },
  { id: 'dm', maker: '현대', model: '싼타페', generation: 'DM (2012~2018)' },
  { id: 'own', maker: '', model: '직접 추가한 차' },
];
test('제조사와 차종을 중복 없이 탐색하고 최신 연식부터 정렬한다', () => {
  assert.deepEqual(C.makers(cars), ['기아', '현대', '제조사 미등록']);
  assert.deepEqual(C.models(cars, '기아'), ['쏘렌토', '레이']);
  assert.deepEqual(C.generations(cars.slice().reverse(), '기아', '쏘렌토').map(c => c.id), ['mq4', 'um']);
  assert.deepEqual(C.generations(cars, '제조사 미등록', '직접 추가한 차').map(c => c.id), ['own']);
});
test('텍스트와 연식 범위를 함께 검색한다', () => {
  assert.deepEqual(cars.filter(c => C.matches(c, '기아 쏘렌토 2021년식')).map(c => c.id), ['mq4']);
  assert.deepEqual(cars.filter(c => C.matches(c, '쏘렌토 2018')).map(c => c.id), ['um']);
  assert.ok(C.matches(cars[0], 'sorento mq4'));
  assert.ok(!C.matches(cars[2], '레이 2021'));
  assert.ok(!C.matches(cars[0], '쏘렌토 2099'));
});
