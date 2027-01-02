// 이용 기록(logrules.js, api/log.mjs)이 아는 것만 남기고, 개인정보를 지우고, 정해진 요청만 받는지 본다. PostHog로 가는 요청은 흉내 낸다
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = require('../js/core/logrules.js'), NOW = Date.UTC(2027, 0, 15), SID = 'abc123def456';
const req = (body, h = {}, method = 'POST') => new Request('https://fit.test/api/log', { method, headers: { 'sec-fetch-site': 'same-origin', 'user-agent': 'Mozilla/5.0 (iPhone)', 'x-real-ip': '1.1.1.1', ...h }, body: method === 'POST' ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined });
const one = (e, p) => ({ sid: SID, events: [{ e, p, t: NOW - 1000 }] });
async function run(r, env = { POSTHOG_KEY: 'phc_test' }, keep) {
  const m = await import('../api/log.mjs'), seen = []; if (!keep) m.reset();
  const res = await m.handle(r, env, async (url, o) => { seen.push({ url, ...o, body: JSON.parse(o.body) }); return new Response('{}'); }, NOW);
  return { status: res.status, seen };
}

test('적은 글에서 전화번호, 이메일, 주소(URL)를 지우고 60자로 자른다', () => {
  assert.equal(R.clean('말름 6칸 010-1234-5678 연락 주세요'), '말름 6칸 연락 주세요');
  assert.equal(R.clean('소파 01012345678'), '소파'); assert.equal(R.clean('책상 02)123-4567 +82 10-1234-5678'), '책상');
  assert.equal(R.clean('의자 me@example.com https://example.com/p?x=1 팝니다'), '의자 팝니다');
  assert.equal(R.clean('900101-1234567 식탁'), '식탁'); assert.equal(R.clean('계좌 110-123-456789 장롱'), '계좌 장롱');
  assert.equal(R.clean('가'.repeat(100)).length, 60); assert.equal(R.clean(123), ''); assert.equal(R.clean('<b>침대</b>'), 'b 침대 /b');
});
test('크기와 품번은 지우지 않는다', () => {
  for (const t of ['80x48x123', '1200 600 740', '말름 6칸 서랍장 403.546.45', '이케아 90525273', '데스커 DSAD112M 1200', '가로 120 세로 60 높이 74', '쏘렌토 2020', '아이오닉 5']) assert.equal(R.clean(t), t);
});
test('주소가 적힌 글은 통째로 버린다', () => {
  for (const t of ['테헤란로 123 앞에서 소파', '강남대로 12-3', '101동 1203호 책장', '래미안아파트 3동 옷장']) assert.equal(R.clean(t), '', t);
});
test('아는 이벤트의 아는 속성만 남긴다', () => {
  assert.equal(R.event('hack', { a: 1 }), null); assert.equal(R.event('constructor', {}), null);
  assert.deepEqual(R.event('car_miss', { q: '포터 2  010-1111-2222', ip: '1.2.3.4' }), { q: '포터 2' });
  assert.deepEqual(R.event('result', { car: 'kia-sorento-mq4', item: '<script>', size: '800x480x1230', status: 'ok', seat: 'up', form: 'whole', basis: 'known', extra: 1 }), { car: 'kia-sorento-mq4', size: '800x480x1230', status: 'ok', seat: 'up', form: 'whole', basis: 'known' });
  assert.deepEqual(R.event('click', { name: '말름' }), {}); assert.deepEqual(R.event('measure', { car: 'a', dim: 'openingWidth', value: 1023.4 }), { car: 'a', dim: 'openingWidth', value: 1023 });
  assert.deepEqual(R.event('visit', { device: 'phone', ref: 'search.naver.com', shared: 'yes', back: true }), { device: 'phone', ref: 'search.naver.com', back: true });
});
test('검사한 이벤트를 IP 없이 PostHog로 넘긴다', async () => {
  const r = await run(req({ sid: SID, events: [{ e: 'visit', p: { device: 'phone', ref: 'm.search.naver.com' }, t: NOW }, { e: 'car_miss', p: { q: '포터 2 010-1234-5678' }, t: NOW - 5000 }, { e: 'nope', p: {} }] }));
  assert.equal(r.status, 204); assert.equal(r.seen.length, 1); const s = r.seen[0];
  assert.equal(s.url, 'https://eu.i.posthog.com/batch/'); assert.equal(s.body.api_key, 'phc_test'); assert.equal(s.body.batch.length, 2);
  const [v, m] = s.body.batch; assert.equal(v.event, '$pageview'); assert.equal(v.properties.$device_type, 'Mobile'); assert.equal(v.properties.$referring_domain, 'm.search.naver.com');
  assert.equal(m.event, 'car_miss'); assert.equal(m.properties.q, '포터 2'); assert.equal(m.distinct_id, 'v_' + SID); assert.equal(m.timestamp, new Date(NOW - 5000).toISOString());
  for (const x of s.body.batch) { assert.equal(x.properties.$geoip_disable, true); assert.equal(x.properties.$process_person_profile, false); }
  const sent = JSON.stringify(s); assert.ok(!sent.includes('1.1.1.1') && !sent.includes('iPhone') && !sent.includes('010-1234'));
});
test('키가 없거나 로봇이면 받은 척만 하고 보내지 않는다', async () => {
  for (const env of [{}, { POSTHOG_KEY: ' ' }, { POSTHOG_KEY: 'PASTE_KEY_HERE' }]) { const r = await run(req(one('click', { name: 'share' })), env); assert.equal(r.status, 204); assert.equal(r.seen.length, 0); }
  for (const ua of ['Googlebot/2.1', 'kakaotalk-scrap/1.0', '']) { const r = await run(req(one('click', { name: 'share' }), { 'user-agent': ua })); assert.equal(r.status, 204); assert.equal(r.seen.length, 0, ua); }
});
test('다른 사이트, 다른 방식, 큰 요청, 틀린 형식은 거절한다', async () => {
  assert.equal((await run(req(one('click', { name: 'share' }), { 'sec-fetch-site': 'cross-site' }))).status, 403);
  assert.equal((await run(req(one('click', { name: 'share' }), { 'sec-fetch-site': '', referer: 'https://evil.example/' }))).status, 403);
  assert.equal((await run(req(one('click', { name: 'share' }), { 'sec-fetch-site': '', referer: 'https://fit.test/' }))).status, 204);
  assert.equal((await run(req(null, {}, 'GET'))).status, 405);
  assert.equal((await run(req(one('car_miss', { q: '가'.repeat(9000) })))).status, 413);
  for (const bad of ['{', '[]', { sid: 'x', events: [] }, { sid: SID, events: [] }, { sid: SID, events: Array(21).fill({ e: 'click', p: { name: 'a' } }) }, { sid: SID + '!', events: [{ e: 'click', p: { name: 'a' } }] }, one('nope', {})]) { const r = await run(req(bad)); assert.equal(r.status, 400, JSON.stringify(bad)); assert.equal(r.seen.length, 0); }
});
test('먼 과거나 미래의 시각은 서버 시각으로 바꾼다', async () => {
  for (const t of [NOW - 2 * 3600000, NOW + 3600000, 'x']) { const r = await run(req({ sid: SID, events: [{ e: 'click', p: { name: 'a' }, t }] })); assert.equal(r.seen[0].body.batch[0].timestamp, new Date(NOW).toISOString()); }
});
test('한 사람은 10분에 60번까지, 하루에 3만 건까지만 받는다', async () => {
  let last; for (let i = 0; i < 61; i++) last = await run(req(one('click', { name: 'a' })), undefined, i > 0); assert.equal(last.status, 429);
  assert.equal((await run(req(one('click', { name: 'a' }), { 'x-real-ip': '2.2.2.2' }), undefined, true)).status, 204);
  const m = await import('../api/log.mjs'); m.reset(); let sent = 0; const full = { sid: SID, events: Array(20).fill({ e: 'click', p: { name: 'a' } }) };
  for (let i = 0; i < 1501; i++) { const res = await m.handle(req(full, { 'x-real-ip': 'ip' + (i % 100) + '-' + Math.floor(i / 5000) }), { POSTHOG_KEY: 'k' }, async () => { sent++; return new Response('{}'); }, NOW + i); assert.equal(res.status, 204); }
  assert.equal(sent, 1500);
});
test('PostHog가 고장 나도 화면에는 오류를 돌려주지 않는다', async () => {
  const m = await import('../api/log.mjs'); m.reset(); const quiet = console.error; console.error = () => {};
  try { for (const get of [async () => new Response('', { status: 500 }), async () => { throw new Error('down'); }]) assert.equal((await m.handle(req(one('click', { name: 'a' })), { POSTHOG_KEY: 'k' }, get, NOW)).status, 204); } finally { console.error = quiet; }
});
test('화면의 log.js는 메타 태그가 없으면 아무것도 보내지 않고, 있으면 모아서 보낸다', () => {
  const code = fs.readFileSync(path.join(__dirname, '../js/app/log.js'), 'utf8');
  const make = (on, nav = {}) => { const sent = [], handlers = {}, w = { LogRules: R, crypto: globalThis.crypto, Uint8Array, location: { hostname: 'fit.test', hash: '#car=kia-ray&item=x' }, innerWidth: 390, innerHeight: 800, localStorage: { getItem: () => null }, navigator: { sendBeacon: (u, b) => { sent.push(JSON.parse(b)); return true; }, ...nav }, matchMedia: () => ({ matches: true }), addEventListener: (k, f) => { handlers[k] = f; }, setTimeout: () => 1, clearTimeout() {}, fetch: async (u, o) => { sent.push(JSON.parse(o.body)); }, URL, Date, JSON, Math, String, Array, Set,
    document: { referrer: 'https://m.search.naver.com/search?q=secret', visibilityState: 'hidden', querySelector: () => on ? {} : null, addEventListener: (k, f) => { handlers['doc:' + k] = f; } } }; w.window = w; vm.runInNewContext(code, w); return { w, sent, handlers }; };
  const off = make(false); off.w.Log.send('click', { name: 'a' }); off.w.Log.flush(true); assert.equal(off.sent.length, 0); assert.equal(off.handlers.pagehide, undefined);
  const dnt = make(true, { doNotTrack: '1' }); dnt.w.Log.send('click', { name: 'a' }); dnt.w.Log.flush(true); assert.equal(dnt.sent.length, 0);
  const x = make(true); x.w.Log.send('result', { car: 'kia-ray', status: 'ok' }, true); x.w.Log.send('result', { car: 'kia-ray', status: 'ok' }, true); x.w.Log.send('car_miss', { q: '포터 010-1234-5678' }); x.w.Log.send('nope', {});
  x.handlers['doc:click']({ target: { closest: () => ({ id: 'share', dataset: {}, classList: { contains: () => false }, closest: () => null }) } });
  x.handlers.pagehide(); assert.equal(x.sent.length, 1); const b = x.sent[0]; assert.match(b.sid, /^[a-z0-9]{12}$/);
  assert.deepEqual(b.events.map(e => e.e), ['visit', 'result', 'car_miss', 'click']); assert.deepEqual(b.events[0].p, { device: 'phone', ref: 'm.search.naver.com', shared: true, back: false }); assert.equal(b.events[2].p.q, '포터'); assert.equal(b.events[3].p.name, 'share');
  assert.ok(R.batch(b, Date.now())); assert.ok(!JSON.stringify(b).includes('secret'));
});
test('index.html이 규칙과 보내는 코드를 app.js보다 먼저 부르고, 개인정보 안내가 이용 기록을 알린다', () => {
  const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8'), at = f => html.indexOf(`src="${f}"`);
  assert.ok(at('js/core/logrules.js') > 0 && at('js/core/logrules.js') < at('js/app/log.js') && at('js/app/log.js') < at('js/app/app.js'));
  const p = fs.readFileSync(path.join(__dirname, '../privacy.html'), 'utf8'); assert.match(p, /이용 기록/); assert.match(p, /PostHog/); assert.doesNotMatch(p, /방문 분석 도구도 쓰지 않아요/);
});
test('중고 거래 글의 제목은 남기지 않는다', () => {
  // app.js를 화면 없이 돌릴 수 없어, 가구를 정하는 곳과 못 찾은 곳의 기록을 떼어 내 돌려 본다
  const src = fs.readFileSync(path.join(__dirname, '../js/app/app.js'), 'utf8'), pick = src.match(/log\('furn_pick', (\{.*?\})\);/)[1], miss = src.match(/log\('furn_miss', (\{.*?\})\);/)[1];
  const picked = f => R.event('furn_pick', new Function('f', 'sizes', 'return ' + pick)(f, () => '800x400x1200')), missed = h => R.event('furn_miss', new Function('h', 'code', 'link', 'return ' + miss)(h, 'none', undefined));
  assert.deepEqual(picked({ market: '당근', name: '이사 가서 급처합니다 원목 책장', source: 'user' }), { source: 'user', market: '당근', size: '800x400x1200' });
  assert.equal(picked({ name: '직접 넣은 가구', source: 'user' }).name, '직접 넣은 가구'); assert.equal(picked({ id: 'ikea-billy', brand: 'IKEA', name: '빌리', source: 'official' }).name, 'IKEA 빌리');
  assert.deepEqual(missed({ q: '급처 원목 책장', sold: '번개장터' }), { code: 'none', market: '번개장터' }); assert.deepEqual(missed({ q: '당근 글', deal: true }), { code: 'none' });
  assert.deepEqual(missed({ q: '한샘 샘책장' }), { q: '한샘 샘책장', code: 'none' });
  assert.match(src, /\.\.\.\(seen && \{ sold: seen\.site \}\)/); // 판매 글에서 시작한 찾기라는 표시
  assert.equal(picked({ name: '급처 원목 책장', source: 'user', shared: true }).name, undefined); // 공유 주소로 받은 이름도 판매 글의 제목일 수 있다
});
