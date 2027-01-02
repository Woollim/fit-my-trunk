// 제조사 사이트, TinyFish, 저장해 둔 답으로 검색 횟수를 아끼는지 본다. 밖으로 나가는 요청은 모두 흉내 낸다
const test = require('node:test'), assert = require('node:assert/strict');
const env = { GEMINI_API_KEY: 'g-key', TAVILY_API_KEY: 't-key' }, NOW = Date.UTC(2027, 0, 15, 5);
const json = (o, status = 200) => new Response(JSON.stringify(o), { status }), html = t => new Response(t, { headers: { 'content-type': 'text/html' } }), gem = o => json({ candidates: [{ content: { parts: [{ text: JSON.stringify(o) }] } }] });
const row = (k, v) => `<li><span class="x__measurement-name">${k}</span><span class="x__measurement-value">${v}</span></li>`, pack = (w, h, l) => `<div class="x__package-measurement-card"><span>패키지</span><ul>${[['폭', w], ['높이', h], ['길이', l]].map(([k, v]) => `<li><span class="x__package-measurement-label">${k}:\u00a0</span>${v} cm</li>`).join('')}</ul></div>`;
const ikea = (title, dims, packs = '') => `<html><title>${title} - IKEA</title><meta property="og:image" content="https://www.ikea.com/a.jpg"/>${row('최대 하중', '50 kg')}${dims.map(d => row(...d)).join('')}${row('서랍폭(내부)', '32 cm')}${packs}<a>조립 방법</a></html>`;
const DESK = ikea('MALM 말름 책상, 화이트, 140x65 cm ', [['폭', '140 cm'], ['깊이', '65 cm'], ['높이', '73 cm']], pack(68, 9, 146) + pack(68, 6, 115));
const site = { 'malm-desk-white': DESK, 'malm-desk-with-pull': ikea('MALM 말름 패널인출식책상, 화이트, 151x65 cm', [['폭', '151 cm'], ['깊이', '65 cm'], ['높이', '73 cm']]) };
const req = (q, p = 'q') => new Request('https://fit.test/api/find?' + new URLSearchParams(typeof q === 'string' ? { [p]: q } : q), { headers: { 'sec-fetch-site': 'same-origin', 'x-vercel-ip-country': 'KR', 'x-real-ip': '1.1.1.1' } });
// on: 주소에 든 말 → 답. 없는 주소는 404
const net = on => { const seen = []; return { seen, get: async (url, o = {}) => { seen.push({ url: String(url), ...o }); for (const k in on) if (String(url).includes(k)) return on[k](String(url), o); return json({}, 404); } }; };
const malm = { 'ikea.com/kr/ko/p/': u => { const k = Object.keys(site).find(x => u.includes(x)); return k ? html(site[k]) : json({}, 404); } };
const run = async (n, r, e = env, box = null, now = NOW, keepMemo) => { const m = await import('../api/find.mjs'); if (!keepMemo) m.reset(0); const res = await m.handle(r, e, n.get, now, box); return { status: res.status, body: await res.json() }; };
const host = (n, h) => n.seen.filter(x => x.url.includes(h)).length;
const desk = { id: 'x', name: '말름 책상 140x65', brand: 'IKEA', model: 'MALM 말름 책상', url: '1', parts: [{ name: '본체', w: 1400, d: 650, h: 730 }] };

test('이케아 제품은 웹 검색 없이 공식 페이지의 치수로 답하고, 포장 크기를 제품 크기로 보지 않는다', async () => {
  const n = net({ ...malm, google: (u, o) => gem(o.body.includes('file_uri') ? { shapes: [] } : { items: [desk] }) }), r = await run(n, req('이케아 말름 책상 140'));
  assert.deepEqual(r.body.furniture.items[0].parts, desk.parts); assert.match(r.body.furniture.items[0].url, /^https:\/\/www\.ikea\.com\/kr\/ko\/p\/malm-desk-white/); assert.equal(host(n, 'tavily'), 0);
  const { ikeaPage } = await import('../api/_maker.mjs'), p = ikeaPage('https://www.ikea.com/kr/ko/p/malm-desk-white-1/', DESK); assert.deepEqual(p.size, { w: 1400, d: 650, h: 730 }); assert.equal(p.packs, 2); assert.match(p.text, /포장 크기 68 x 146 x 9 cm/); assert.ok(p.text.indexOf('폭 140') < p.text.indexOf('포장'));
  const box = net({ ...malm, google: () => gem({ items: [{ ...desk, parts: [{ name: '본체', w: 680, d: 1460, h: 90 }] }] }) }), b = await run(box, req('이케아 말름 책상 140')); assert.deepEqual(b.body.furniture.items[0].parts, desk.parts); // AI가 포장 크기를 고르면 표의 크기를 쓴다
});
test('AI가 막혀도 공식 페이지의 표에 적힌 크기로 답한다', async () => {
  const n = net({ ...malm, google: () => json({}, 429) }), r = await run(n, req('이케아 말름 책상 140')); assert.equal(r.status, 200); assert.equal(r.body.furniture.items.length, 1); assert.deepEqual(r.body.furniture.items[0].parts, desk.parts); assert.equal(r.body.ai, undefined); assert.equal(host(n, 'tavily'), 0);
  const again = await run(n, req('이케아 말름 책상 151'), env, null, NOW + 1000, true); assert.equal(again.body.furniture.items[0].parts[0].w, 1510); // 쉬는 동안에는 AI를 부르지 않는다
});
test('공식 사이트에 없거나 막히거나 찾는 제품이 아니면 웹 검색으로 넘어간다', async () => {
  const web = { 'tavily.com/usage': () => json({}), 'tavily.com': () => json({ results: [] }) };
  for (const [q, on] of [['이케아 말름 책상', {}], ['이케아 말름 6칸 서랍장', malm], ['이케아 말름 책상', { ...malm, google: () => gem({ items: [], error: '없음' }) }], ['한샘 빌리 책장', malm]]) { const n = net({ ...on, ...web }); await run(n, req(q)); assert.ok(host(n, 'tavily.com/search'), q); }
  const { ikeaLinks } = await import('../api/_maker.mjs'); assert.ok(ikeaLinks('빌리 책장').length && ikeaLinks('IKEA billy 책장').length); assert.deepEqual(ikeaLinks('한샘 빌리 책장'), []); assert.deepEqual(ikeaLinks(''), []);
});
test('일룸과 LG전자의 페이지를 읽는다', async () => {
  const { direct, forget } = await import('../api/_maker.mjs'); forget();
  const n = net({ 'searchList.do': () => html(`<img alt="일룸 쿠시노 라운드 스툴" onClick='goDetail(this.id)' id='HA20S04E' /><img alt="일룸 다른 의자" onClick='goDetail(this.id)' id='HA99' />`), 'productCd=HA20S04E': () => html('<title>일룸 쿠시노 라운드 스툴 | 일룸</title><dt>크기(mm) / 중량(kg)</dt><dd>440*440*430</dd>'),
    'sitemap_product': () => html('<loc>https://www.lge.co.kr/product/refrigerators/S831S30E</loc>'), 'refrigerators/S831S30E': () => html('<title>LG DIOS | S831S30E | 냉장고</title><dt>제품 크기 (WxHxD, mm)</dt><dd>912 X 1,790 X 927</dd>') });
  assert.deepEqual((await direct('일룸 쿠시노 스툴', '', n.get)).map(p => p.size), [{ w: 440, d: 440, h: 430 }]); assert.deepEqual((await direct('LG S831S30E', '', n.get))[0].size, { w: 912, d: 927, h: 1790 }); assert.deepEqual(await direct('LG 냉장고', '', n.get), []);
  const no = net({ 'searchList.do': () => html(`<img alt="일룸 링키 책상" onClick='goDetail(this.id)' id='HSK1' />`), 'productCd=': () => html('<title>일룸 링키 책상</title><dt>크기(mm)</dt><dd>*상세페이지 참조</dd>') }); assert.deepEqual(await direct('일룸 링키 책상', '', no.get), []);
  for (const bad of ['https://www.ikea.com.evil.com/kr/ko/p/a-1/', 'https://www.ikea.com/kr/ko/search/?q=a', 'https://www.iloom.com/mypage/a.do']) { const x = net({}); assert.deepEqual(await direct('', bad, x.get), []); assert.equal(x.seen.length, 0, bad); }
});
test('분해 부품은 공식 페이지의 포장 크기를 먼저 쓴다', async () => {
  const a = { source: 'official', url: '1', parts: [{ name: '판재 묶음 1(포장 크기)', w: 680, d: 1460, h: 90, count: 1, source: 'official', url: '1' }] }, n = net({ ...malm, google: () => gem({ apart: a }) });
  const r = await run(n, req({ q: '이케아 말름 책상', size: '1400x650x730' })); assert.equal(r.body.apart.source, 'official'); assert.equal(r.body.apart.parts[0].source, 'official'); assert.equal(host(n, 'tavily'), 0);
});
const tinyEnv = { ...env, TINYFISH_API_KEY: 'tf-key' }, U = 'https://shop.example.com/1', item = { id: 'x', name: '샘책장', brand: '한샘', model: 'SB-100', url: '1', parts: [{ name: '본체', w: 800, d: 300, h: 1990 }] };
const tiny = { 'search.tinyfish': () => json({ results: [{ url: U, title: '한샘 샘책장 SB-100', snippet: '책장' }] }), 'fetch.tinyfish': () => json({ results: [{ url: U, title: '한샘 샘책장 SB-100', text: 'SB-100 80x30x199cm', image_links: ['https://shop.example.com/a.jpg'] }], errors: [] }), google: (u, o) => gem(o.body.includes('file_uri') ? { shapes: [] } : { items: [item] }) };
test('TinyFish 키가 있으면 먼저 쓰고, 막히면 쉬는 동안 Tavily를 쓴다', async () => {
  const n = net(tiny), r = await run(n, req('한샘 샘책장'), tinyEnv); assert.deepEqual(r.body.furniture.items[0].parts, item.parts); assert.equal(host(n, 'tavily'), 0); assert.ok(n.seen.every(x => !x.url.includes('tf-key'))); assert.match(n.seen[0].url, /location=KR/);
  assert.equal((await run(net(tiny), req('한샘 샘책장'), { GEMINI_API_KEY: 'g', TINYFISH_API_KEY: 't' })).body.furniture.items.length, 1); // Tavily 키가 없어도 된다
  const used = { ...tiny, 'search.tinyfish': () => json({ error: { code: 'RATE_LIMIT_EXCEEDED', details: { reason: 'free_allowance_exhausted' } } }, 429), 'tavily.com/usage': () => json({}), 'tavily.com': () => json({ results: [{ url: U, title: '한샘 샘책장 SB-100', content: '80x30x199cm' }] }) }, b = net(used);
  assert.equal((await run(b, req('한샘 샘책장'), tinyEnv)).body.furniture.items.length, 1); await run(b, req('한샘 샘책장 5단'), tinyEnv, null, NOW + 36e5, true); assert.equal(host(b, 'search.tinyfish'), 1); await run(b, req('한샘 샘책장'), tinyEnv, null, NOW + 20 * 36e5, true); assert.equal(host(b, 'search.tinyfish'), 2); // 다음 날 0시(UTC)에 다시 쓴다
  const out = await run(net({ ...used, 'tavily.com/usage': () => json({ account: { plan_usage: 1000, plan_limit: 1000 } }) }), req('한샘 샘책장'), tinyEnv); assert.equal(out.status, 503); assert.equal(out.body.code, 'limit');
  const spent = net({ ...tiny, 'tavily.com/usage': () => json({ account: { plan_usage: 1000, plan_limit: 1000 } }) }); assert.equal((await run(spent, req('한샘 샘책장'), tinyEnv)).status, 200); // Tavily를 다 써도 찾는다
});
test('찾은 답을 저장해 낱말 순서가 달라도 다시 쓰고, 못 찾은 것과 지난 서명은 쓰지 않는다', async () => {
  const map = new Map(), box = { get: async k => map.get(k) ?? null, set: async (k, v, o) => { assert.ok(!k.includes('샘')); assert.equal(o.ttl, 30 * 86400); map.set(k, structuredClone(v)); } }, n = net(tiny);
  await run(n, req('한샘 샘책장'), tinyEnv, box); const was = n.seen.length, two = await run(n, req('샘책장  한샘'), tinyEnv, box, NOW + 9 * 864e5); assert.equal(n.seen.length, was); assert.deepEqual(two.body.furniture.items[0].parts, item.parts);
  await run(n, req('한샘 샘책장'), tinyEnv, box, NOW + 31 * 864e5); assert.ok(n.seen.length > was);
  const none = net({ ...tiny, google: () => gem({ items: [] }) }), size = map.size; await run(none, req('없는 가구'), tinyEnv, box); assert.equal(map.size, size);
  const { recall, keep } = await import('../api/_shelf.mjs'); await keep(box, 'k', { furniture: { items: [{ save: 's' }] } }, NOW); assert.equal((await recall(box, 'k', NOW + 864e5, () => null)).furniture.items[0].save, 's'); assert.equal((await recall(box, 'k', NOW + 3 * 864e5, () => null)).furniture.items[0].save, undefined);
  await keep(box, 'e', { furniture: { items: [{ id: 'a', existing: true, parts: 1 }] } }, NOW); assert.equal((await recall(box, 'e', NOW, id => ({ id, parts: 2 }))).furniture.items[0].parts, 2); assert.equal(await recall(box, 'e', NOW, () => undefined), null);
  const broken = { get: async () => { throw new Error('x'); }, set: async () => { throw new Error('x'); } }; assert.equal((await run(net(tiny), req('한샘 샘책장'), tinyEnv, broken)).status, 200);
});
