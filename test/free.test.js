const test = require('node:test'), assert = require('node:assert/strict');
const env = { GEMINI_API_KEY: 'g-key', TAVILY_API_KEY: 't-key' }, U = 'https://www.hansam.com/p/1', NOW = Date.UTC(2027, 0, 15);
const page = { url: U, title: '한샘 샘책장 SB-100', content: '크기 가로 80cm 세로 30cm 높이 1,990mm', raw_content: '품번 SB-100\n포장 820x320' };
const item = { id: 'hansam-sb-100', name: '샘책장', brand: '한샘', model: 'SB-100', url: U, parts: [{ name: '본체', w: 800, d: 300, h: 1990 }] };
const json = (o, status = 200) => new Response(JSON.stringify(o), { status });
// 밖으로 나가는 요청을 흉내 낸다
function net({ items = [item], error = '', used = 10, gemini, tavily, pages = [page] } = {}) {
  const seen = [], get = async (url, o) => {
    seen.push({ url, ...o });
    if (url.endsWith('/usage')) return json({ account: { plan_usage: used, plan_limit: 1000 } });
    if (url.includes('tavily')) return tavily || json({ results: pages });
    return gemini || json({ candidates: [{ content: { parts: [{ text: JSON.stringify({ items, error }) }] } }] });
  };
  return { seen, get };
}
const req = (q = 'q=' + encodeURIComponent('한샘 샘책장'), h = {}, method = 'GET') => new Request('https://fit.test/api/find?' + q, { method, headers: { 'sec-fetch-site': 'same-origin', 'x-vercel-ip-country': 'KR', 'x-real-ip': '1.1.1.1', ...h } });
const run = async (n, r = req(), e = env) => { const m = await import('../api/find.mjs'); m.reset(); const res = await m.handle(r, e, n.get, NOW); return { status: res.status, cache: res.headers.get('cache-control'), body: await res.json() }; };

test('자료에 적힌 제품과 치수를 돌려주고 화면의 검사도 통과한다', async () => {
  const n = net(), r = await run(n);
  assert.equal(r.status, 200); assert.deepEqual(r.body.furniture.items[0].parts, item.parts); assert.match(r.cache, /s-maxage/);
  assert.ok(!JSON.stringify(r.body).includes('-key')); assert.ok(n.seen.every(x => !x.url.includes('-key')));
  const vm = require('vm'), fs = require('fs'), path = require('path'), ctx = (require('../carmodel.js'), require('../shape.js'), { CarModel: globalThis.CarModel, Shape: globalThis.Shape }); ctx.window = ctx; vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../finder.js'), 'utf8'), ctx);
  const a = ctx.Finder.toAnswer(JSON.stringify(r.body), { furn: true }, []); assert.equal(a.items.length, 1); assert.equal(a.items[0].url, U);
});
test('자료에 없는 치수, 모델, 주소는 버린다', async () => {
  for (const bad of [{ parts: [{ w: 810, d: 300, h: 1990 }] }, { model: 'SB-200' }, { url: 'https://evil.example/p' }, { parts: [] }, { model: '' }]) { const r = await run(net({ items: [{ ...item, ...bad }] })); assert.equal(r.status, 200); assert.equal(r.body.furniture.items.length, 0, JSON.stringify(bad)); assert.ok(r.body.furniture.error); assert.equal(r.cache, 'no-store'); }
});
test('우리 사이트에서 한국으로 부른 짧은 요청만 받는다', async () => {
  for (const [r, s] of [[req(undefined, { 'sec-fetch-site': 'cross-site' }), 403], [req(undefined, { 'x-vercel-ip-country': 'DE' }), 403], [req('q=a'), 400], [req('q=' + 'a'.repeat(121)), 400], [req('url=' + encodeURIComponent('http://a.com')), 400], [req('url=' + encodeURIComponent('https://127.0.0.1/x')), 400], [req('url=' + encodeURIComponent('https://localhost/x')), 400], [req(undefined, {}, 'POST'), 405]]) { const n = net(); assert.equal((await run(n, r)).status, s); assert.equal(n.seen.length, 0); }
  const n = net(); assert.equal((await run(n, req(), {})).status, 503); assert.equal(n.seen.length, 0);
});
test('한도를 넘으면 멈추고 검색량을 헛되이 쓰지 않는다', async () => {
  const over = net({ used: 600 }); assert.equal((await run(over)).status, 503); assert.equal(over.seen.length, 1);
  assert.equal((await run(net({ tavily: json({}, 432) }))).status, 503);
  const m = await import('../api/find.mjs'), n = net({ gemini: json({}, 429) }); m.reset();
  assert.equal((await m.handle(req(), env, n.get, NOW)).status, 503); const was = n.seen.length; assert.equal((await m.handle(req(), env, n.get, NOW + 1000)).status, 503); assert.equal(n.seen.length, was);
  m.reset(); const ok = net(), s = []; for (let i = 0; i < 6; i++) s.push((await m.handle(req(), env, ok.get, NOW + i)).status); assert.deepEqual(s, [200, 200, 200, 200, 200, 429]);
  assert.ok(m.paced(0, 1000, Date.UTC(2027, 0, 1))); assert.ok(!m.paced(90, 1000, Date.UTC(2027, 0, 1))); assert.ok(!m.paced(996, 1000, Date.UTC(2027, 0, 31)));
});
test('제품 주소를 주면 그 페이지만 읽는다', async () => { const n = net(); assert.equal((await run(n, req('url=' + encodeURIComponent(U)))).status, 200); assert.ok(n.seen.some(x => x.url.endsWith('/extract') && x.body.includes(U))); });
test('긴 페이지는 치수가 적힌 둘레를 남긴다', async () => { const { excerpt } = await import('../api/find.mjs'), t = excerpt('가'.repeat(9000) + ' 가로 80cm ' + '나'.repeat(9000)); assert.ok(t.length <= 5000); assert.match(t, /가로 80cm/); });
