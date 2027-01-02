const test = require('node:test'), assert = require('node:assert/strict');
require('../js/cars/carpicker.js');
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
test('흔히 다르게 적는 이름과 두 자리 연식도 찾는다', () => {
  const list = [...cars, { id: 'gn7', maker: '현대', model: '그랜저', generation: 'GN7 (2022~)' }, { id: 'y', maker: '테슬라', model: '모델 Y', generation: '' }, { id: 'k5', maker: '기아', model: 'K5', generation: 'DL3 (2019~)' }, { id: 'sm6', maker: '르노코리아', model: 'SM6' }];
  for (const [q, id] of [['그랜져', 'gn7'], ['현대차 그렌저 23년식', 'gn7'], ['모델와이', 'y'], ['모델 와이', 'y'], ['케이5', 'k5'], ['기아 케이 5', 'k5'], ['르노삼성 sm6', 'sm6'], ['소렌토 22년형', 'mq4'], ['쏘렌토 2016 년식', 'um'], ['산타페', 'dm']]) assert.deepEqual(list.filter(c => C.matches(c, q)).map(c => c.id), [id], q);
});
