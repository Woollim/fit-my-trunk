const test = require('node:test'), assert = require('node:assert/strict');
const { links, has, check, request, read } = require('../connect.js');
const U = 'https://www.example.com/p/desk-1', page = (content, o) => ({ type: 'openrouter:web_fetch', url: U, status: 'completed', content, ...o });
const item = (o = {}) => ({ id: 'a-b', name: '책상', brand: 'A', model: 'B', url: U, parts: [{ name: '', w: 1200, d: 600, h: 730 }], ...o });
const answer = (...items) => JSON.stringify({ furniture: { items } }), say = text => ({ type: 'message', content: [{ type: 'output_text', text }] });

test('글에서 https 주소만 골라낸다', () => {
  assert.deepEqual(links(`이 책상 ${U}, http://a.com javascript:alert(1) https://x`), [U]);
  assert.deepEqual(links('https://s.co.kr/p/1에 https://s.co.kr/소파'), ['https://s.co.kr/p/1', 'https://s.co.kr/소파']);
});
test('페이지에 적힌 길이를 단위를 바꿔 찾는다', () => {
  for (const [t, v] of [['폭 1200mm', 1200], ['폭 120 cm', 1200], ['1,200 x 600', 1200], ['80,5 cm', 805], ['1.2m', 1200], ['47.24"', 1200], ['47 1/4"', 1200], ['1200,600,730', 600], ['120,60,73', 600]]) assert.ok(has(t, v), t);
  for (const [t, v] of [['폭 1210mm', 1200], ['12개', 1200], ['47.24', 1200], ['높이 73', 600], ['899,000원', 899], ['1,200 mm', 200], ['80,5 cm', 800]]) assert.ok(!has(t, v), t);
});
test('무료 요청은 무료 모델과 무료 읽기만 쓰고, 웹 검색은 따로 요청할 때만 넣는다', () => {
  for (const o of [{}, { urls: [U] }]) { const r = request('x', o), s = JSON.stringify(r); assert.ok(r.models.every(m => /:free$|^openrouter\/free$/.test(m))); assert.deepEqual(r.provider.max_price, { prompt: 0, completion: 0 }); assert.ok(!r.model && !s.includes('web_search')); }
  assert.equal(request('x', { urls: [U] }).tools[0].parameters.engine, 'openrouter'); assert.deepEqual(request('x', { urls: [U] }).tools[0].parameters.allowed_domains, ['www.example.com']);
  const p = request('x', { search: true }); assert.equal(p.stop_server_tools_when[0].max_cost_in_dollars, 0.1); assert.equal(p.tools[1].parameters.engine, 'openrouter');
});
test('열어 본 페이지에 없는 치수와 출처는 버린다', () => {
  const run = (it, c = '폭 120cm 깊이 60cm 높이 73cm') => JSON.parse(read({ output: [page(c), say(answer(it))] }, { urls: [U] })).furniture;
  assert.equal(run(item()).items.length, 1);
  assert.equal(run(item(), '폭 120cm 깊이 60cm').items.length, 0); assert.match(run(item(), 'x').error, /확인하지 못해/);
  assert.equal(run(item({ url: 'https://other.com/' })).items[0].url, U); // 하나만 열었으면 그 주소가 출처
  const two = [page('x', { url: 'https://a.com/v?no=1&utm_source=z' }), page('120cm 60cm 73cm', { url: 'https://a.com/v?no=2' })], n = u => JSON.parse(check(answer(item({ url: u })), two)).furniture.items.length;
  assert.equal(n('https://a.com/v?no=2&gclid=1'), 1); assert.equal(n('https://a.com/v?no=1'), 0); assert.equal(n('https://a.com/v?no=3'), 0);
  assert.equal(run(item(), '').items.length, 0); // 글을 못 읽은 페이지
  const cite = { type: 'message', content: [{ type: 'output_text', text: answer(item()), annotations: [{ type: 'url_citation', url: U, content: '120 x 60 x 73 cm' }] }] };
  assert.equal(JSON.parse(read({ output: [cite] }, { search: true })).furniture.items.length, 1); assert.equal(JSON.parse(read({ output: [say(answer(item()))] }, { search: true })).furniture.items.length, 0);
  // 확인하지 못한 분해 정보는 추정으로 낮춘다. 따로 찾은 분해 정보(apart만 있는 답)도 같다
  const apart = { source: 'official', url: U, parts: [{ name: '다리', w: 50, d: 50, h: 700, source: 'official' }] }, state = a => [a.source, a.parts[0].source];
  assert.deepEqual(state(run(item({ apart })).items[0].apart), ['official', 'estimated']); assert.deepEqual(state(run(item({ apart }), '120cm 60cm 73cm 5cm 70cm').items[0].apart), ['official', 'official']);
  const lied = JSON.parse(check(JSON.stringify({ apart: { source: 'official', url: 'https://b.com/m', parts: [{ name: '다리', w: 1, d: 1, h: 1, source: 'estimated', url: 'https://b.com/n' }] } }), [page('x')])).apart; assert.deepEqual([lied.source, lied.url, lied.parts[0].url], ['estimated', '', '']);
  assert.deepEqual(state(JSON.parse(check(JSON.stringify({ apart }), [page('x', { url: 'https://a.com/' }), page('y', { url: 'https://b.com/' })])).apart), ['estimated', 'estimated']);
});
test('차 치수도 출처별로 거르고, 턱을 뺀 입구 높이는 숫자를 따지지 않는다', () => {
  const o = JSON.stringify({ maker: 'A', model: 'B', dims: { floorWidth: { value: 1000, url: U }, openingWidth: { value: 990, url: U }, openingHeight: { value: 655, url: U }, lengthUp: { value: 900, url: 'https://no.com/' } } });
  assert.deepEqual(Object.entries(JSON.parse(check(o, [page('100cm'), page('90cm', { url: 'https://b.com/' })])).dims).filter(x => x[1]).map(x => x[0]), ['floorWidth', 'openingHeight']);
});
test('페이지를 열지 못했거나 열지 않았으면 답을 쓰지 않는다', () => {
  assert.throws(() => read({ output: [page('', { status: 'failed', error: '403' }), say(answer(item()))] }, { urls: [U] }), /열지 못했어요/);
  assert.throws(() => read({ output: [page('', { httpStatus: 404 }), say(answer(item()))] }, { urls: [U] }), /열지 못했어요/);
  assert.throws(() => read({ output: [say(answer(item()))] }, { urls: [U] }), e => e.again && /열지 않았어요/.test(e.message));
  assert.throws(() => read({ output: [], usage: { cost: 0.11 } }, { search: true }), /요금/);
});
