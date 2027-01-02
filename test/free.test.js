// 무료 AI(api/find.mjs)가 자료에 없는 값을 걸러 내고, 정해진 요청만 받고, 한도에서 멈추는지 본다. 밖으로 나가는 요청은 모두 흉내 낸다
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const env = { ZAI_API_KEY: 'z-key', TAVILY_API_KEY: 't-key' }, U = 'https://www.hansam.com/p/1', NOW = Date.UTC(2027, 0, 15);
const page = { url: U, title: '한샘 샘책장 SB-100', content: '크기 가로 80cm 세로 30cm 높이 1,990mm', raw_content: '품번 SB-100 조립식 가구입니다.' + ' '.repeat(3) + '설명 '.repeat(80) + '\n선반 764 x 280 x 18mm 5개', images: ['https://cdn.hansam.com/logo.png', 'https://cdn.hansam.com/a.jpg', { url: 'https://cdn.hansam.com/b.png' }, 'http://x.com/c.jpg', 'https://x.com/d.svg', 'https://x.com/e.webp'] };
const apart = { source: 'official', url: U, tools: '드라이버', parts: [{ name: '선반', w: 764, d: 280, h: 18, count: 5, source: 'official', url: U }, { name: '옆판', w: 18, d: 300, h: 1990, count: 2, source: 'official', url: U }] };
const item = { id: 'hansam-sb-100', name: '샘책장', brand: '한샘', model: 'SB-100', url: U, parts: [{ name: '본체', w: 800, d: 300, h: 1990 }], apart }, look = { type: 'shelf', front: ['O', 'O'], color: '#ffffff', source: 'photo' };
const json = (o, status = 200) => new Response(JSON.stringify(o), { status }), said = o => json({ choices: [{ message: { content: '```json\n' + JSON.stringify(o) + '\n```' } }] });
function net({ items = [item], error = '', used = 10, glm, tavily, pages = [page], shape = look, photo = said } = {}) {
  const seen = [], get = async (url, o) => {
    seen.push({ url, ...o });
    if (url.endsWith('/usage')) return json({ account: { plan_usage: used, plan_limit: 1000 } });
    if (url.includes('tavily')) return tavily || json({ results: pages });
    if (o.body.includes('image_url')) return photo({ shapes: [{ i: 0, shape }] });
    if (glm) { const r = typeof glm === 'function' ? glm(JSON.parse(o.body).model) : glm.clone(); if (r) return r; }
    return said(o.body.includes('조립한 크기') ? { apart } : { items, error });
  };
  return { seen, get };
}
const req = (q = 'q=' + encodeURIComponent('한샘 샘책장'), h = {}, method = 'GET') => new Request('https://fit.test/api/find?' + q, { method, headers: { 'sec-fetch-site': 'same-origin', 'x-vercel-ip-country': 'KR', 'x-real-ip': '1.1.1.1', ...h } });
const run = async (n, r = req(), e = env) => { const m = await import('../api/find.mjs'); m.reset(0); const res = await m.handle(r, e, n.get, NOW); return { status: res.status, cache: res.headers.get('cache-control'), body: await res.json() }; };
const items = async (over, text) => (await run(net({ items: [{ ...item, ...over }], pages: [{ ...page, ...(text && { content: text, raw_content: 'SB-100' }) }] }))).body.furniture.items;
const size = (w, d, h) => ({ parts: [{ name: '본체', w, d, h }] });

test('치수, 분해 부품, 생김새를 한 번에 돌려주고 화면의 검사도 통과한다', async () => {
  const n = net(), r = await run(n), o = r.body.furniture.items[0];
  assert.equal(r.status, 200); assert.deepEqual(o.parts, item.parts); assert.match(r.cache, /s-maxage/);
  assert.equal(o.apart.source, 'official'); assert.equal(o.apart.parts[0].source, 'official'); assert.equal(o.apart.parts[1].source, 'estimated'); // 옆판은 세 변이 한자리에 적혀 있지 않다
  assert.equal(o.shape.source, 'photo'); assert.ok(!JSON.stringify(r.body).includes('-key')); assert.ok(n.seen.every(x => !x.url.includes('-key')));
  const sent = n.seen.find(x => x.body && x.body.includes('image_url')).body; assert.ok(sent.includes('a.jpg') && sent.includes('b.png')); for (const no of ['logo.png', 'c.jpg', 'd.svg', 'e.webp']) assert.ok(!sent.includes(no), no);
  require('../js/core/carmodel.js'); const ctx = { CarModel: globalThis.CarModel, Shape: globalThis.Shape }; ctx.window = ctx; vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/app/finder.js'), 'utf8'), ctx);
  const a = ctx.Finder.toAnswer(JSON.stringify(r.body), { furn: true }, []).items; assert.equal(a.length, 1); assert.equal(a[0].url, U); assert.equal(a[0].detachable, true); assert.equal(a[0].shape.type, 'shelf');
});
test('자료에 없는 치수, 모델, 주소는 버린다', async () => {
  for (const bad of [size(810, 300, 1990), { model: 'SB-200' }, { url: 'https://evil.example/p' }, { parts: [] }, { model: '' }]) { const r = await run(net({ items: [{ ...item, ...bad }] })); assert.equal(r.status, 200); assert.equal(r.body.furniture.items.length, 0, JSON.stringify(bad)); assert.ok(r.body.furniture.error); assert.equal(r.cache, 'no-store'); }
});
test('단위를 맞춰 보고, 여러 표기를 읽는다', async () => {
  for (const t of ['W1200 x D600 x H740', '1,200mm 600mm 740mm', '120×60×74', '120x60x74cm', '1200,600,740', '가로 1.2m 세로 60cm 높이 74cm', '1200(W) x 600(D) x 740(H)mm', '120 * 60 * 74 센티']) assert.equal((await items(size(1200, 600, 740), t)).length, 1, t);
  assert.equal((await items(size('1,200', '600mm', 740), '1200x600x740mm')).length, 1); assert.equal((await items(size(805, 400, 740), '80.5x40x74cm')).length, 1);
  for (const [s, t] of [[[120, 60, 74], '120x60x74cm'], [[120, 60, 74], '120x60x74'], [[4500, 4000, 4800], '450x400x480mm'], [[4500, 4000, 4800], '450x400x480'], [[2000, 3000, 1000], '2인용 3단 1개'], [[3000, 3000, 3000], '300x300x300mm']]) assert.equal((await items(size(...s), t)).length, 0, t);
});
test('뒤에 적힌 다른 치수, 포장 크기, 흩어진 수를 제품 크기로 보지 않는다', async () => {
  const desk = '160 x 60 x 74, 상판 두께 18mm', mm = '1600 x 600 x 740, 다리 3cm', box = '포장 크기 1700x700x150mm, 제품 160x60x74cm', far = '가로 1200mm' + ' 설명'.repeat(300) + ' 세로 600mm 높이 740mm';
  for (const [s, t, ok] of [[[1600, 600, 740], '[무료배송] 책상 1600x600x740mm', 1], [[1600, 600, 740], '배송비 3,000원 가로 1600mm 세로 600mm 높이 740mm', 1], [[1600, 600, 740], '포장 상태 양호 160x60x74cm', 1], [[1700, 700, 150], '포장 크기\n1700x700x150mm', 0], [[1700, 700, 150], '패키지 크기 1700x700x150mm', 0], [[160, 60, 74], '160x60x74\n18mm 상판', 0], [[1600, 600, 740], '160x60x74\n18mm 상판', 1], [[400, 120, 350], '400x120x350(mm)', 1], [[1600, 600, 740], desk, 1], [[160, 60, 74], desk, 0], [[200, 90, 45], '200x90x45 매트리스 두께 10mm', 0], [[1600, 600, 740], mm, 1], [[1600, 600, 740], 'W1600 D600 H740 / 선반 간격 30cm', 1], [[1600, 600, 740], box, 1], [[1700, 700, 150], box, 0], [[1200, 600, 740], far, 0], [[350, 300, 380], '350x300x380', 1], [[3500, 3000, 3800], '350x300x380', 0], [[350, 100, 380], '단위 mm 350x100x380', 1], [[1600, 600, 740], '가'.repeat(198) + ' 1600 x 600 x 740mm ' + '나'.repeat(900), 1], [[1600, 600, 740], '| 가로 | 1600mm |\n| 세로 | 600mm |\n| 높이 | 740mm |', 1]]) assert.equal((await items(size(...s), t)).length, ok, s + ' / ' + t.slice(0, 40));
});
test('실제로 틀렸던 답: 옵션 목록이나 여러 제품의 수를 모아 한 제품의 크기로 보지 않는다', async () => {
  for (const [s, t, ok] of [[[800, 400, 800], '폭 선택 800/600/400/300', 0], [[800, 400, 1200], '3단 책장 W400 × D295 H800 mm 3단 책장 W800 × D295 H800 mm 10칸 책장 W1200 × D295 H800 mm', 0], [[800, 295, 800], '3단 책장 W400 × D295 H800 mm 3단 책장 W800 × D295 H800 mm', 1], [[800, 480, 1230], '폭: 80 cm\n깊이: 48 cm\n높이: 123 cm', 1], [[1050, 500, 750], '제품 크기 폭: 105 cm 깊이: 50 cm 높이: 75 cm 최대 하중 50 kg', 1], [[560, 830, 1000], '폭: 68 cm 깊이: 83 cm 높이: 100 cm 좌석 폭: 56 cm', 0], [[1200, 700, 720], '| 가로 | 세로 | 높이 |\n|---|---|---|\n| 1200 | 700 | 720 |', 1], [[1200, 700, 720], '사이즈(W/D/H) 1200/700/720', 1], [[600, 600, 740], '지름 60cm 높이 74cm', 1], [[800, 800, 740], '가로 80cm 세로 60cm 높이 74cm', 0], [[1200, 600, 740], '1200x600x740x18', 0], [[1200, 600, 740], '1200W x 600D x 740H', 1], [[800, 400, 600], '폭 선택 800mm / 600mm / 400mm / 300mm', 0], [[800, 400, 600], '폭 80cm, 60cm, 40cm 세 가지', 0], [[800, 400, 600], '폭 선택 800,600,400', 0], [[800, 400, 1200], '책상 폭 80cm 상세보기\nNB-200 책장 깊이 40cm 높이 120cm', 0], [[560, 500, 900], '폭 56cm 높이 90cm, 다리 길이 50cm', 0], [[1, 800, 400], '|번호|가로|세로|높이|\n|1|800|400|1200|', 0], [[800, 400, 1200], '| 모델 | 가로 | 세로 | 높이 |\n|---|---|---|---|\n| SB-100 | 800 | 400 | 1200 |', 1], [[1600, 600, 740], '1600✕600✕740mm', 1], [[1600, 600, 740], '160cm(폭) 60cm(깊이) 74cm(높이)', 1], [[900, 500, 150], '| 모델 | 가로 | 세로 | 높이 |\n|---|---|---|---|\n| SB-100 | 800 | 400 | 1200 |\n| 포장 박스 | 900 | 500 | 150 |', 0], [[500, 450, 400], '| 모델 | 가로 | 세로 | 높이 |\n|---|---|---|---|\n| SB-100 | 800 | 400 | 1200 |\n| 좌석 | 500 | 450 | 400 |', 0], [[700, 300, 600], '| 모델 | 가로 | 세로 | 높이 |\n|---|---|---|---|\n| SB-100 | 800 | 400 | 1200 |\n| 구분 | 무게 | 하중 | 수량 |\n|---|---|---|---|\n| A | 700 | 300 | 600 |', 0], [[1000, 400, 1200], '| 모델 | 가로 | 세로 | 높이 |\n|---|---|---|---|\n| SB-100 | 800 | 400 | 1200 |\n| NB-200 | 1000 | 400 | 1200 |', 0], [[800, 400, 1200], 'SB-100 책장 상세보기\nNB-200 책장 80x40x120cm', 0]]) assert.equal((await items(size(...s), t)).length, ok, s + ' / ' + t);
  const list = { url: 'https://shop.example.com/list', title: '인기 가구 모음', content: 'SB-100 샘책장 ' + '설명 '.repeat(400) + ' 다른 책장 80x30x199cm', raw_content: '' };
  assert.equal((await run(net({ items: [{ ...item, url: '1' }], pages: [list] }))).body.furniture.items.length, 0); assert.equal((await run(net({ items: [{ ...item, url: '1' }], pages: [{ ...list, content: '샘책장 SB-100 크기 80x30x199cm' }] }))).body.furniture.items.length, 1);
  assert.equal((await run(net({ items: [{ ...item, model: '데임플러스 3단 800 반문장', url: '1' }], pages: [{ ...list, title: '여백가구 쁘띠 3단 800', content: '80x30x199cm' }] }))).body.furniture.items.length, 0);
});
test('판매 페이지에서 흔한 표기를 읽고, 조절되는 높이는 가장 큰 값만 받는다', async () => {
  for (const t of ['가로 길이 1200mm, 세로 길이 600mm, 높이 720mm', 'W. 1200 D. 600 H. 720', 'W=1200 D=600 H=720', '1200＊600＊720', '1200Ⅹ600Ⅹ720', '너비(W) 1200mm / 깊이(D) 600mm / 높이(H) 720mm', '(가로)1200mm (세로)600mm (높이)720mm', '가로×세로×높이(cm) 120×60×72']) assert.equal((await items(size(1200, 600, 720), t)).length, 1, t);
  for (const t of ['W660 x D600 x H1090~1190', '가로 660mm 세로 600mm 높이 1,090~1,190mm', '660 x 600 x 1090-1190mm', '너비 66cm 깊이 60cm 높이 109 ~ 119cm', '660x600x(1090～1190)mm']) { assert.equal((await items(size(660, 600, 1190), t)).length, 1, t); assert.equal((await items(size(660, 600, 1090), t)).length, 0, t); }
  assert.equal((await items(size(1200, 600, 720), '폭 600~1200 깊이 선택 600 720')).length, 0);
});
test('글에 치수가 없으면 상세 사진을 두 번 읽어 똑같이 적힌 값만 쓰고, PR로는 올리지 않는다', async () => {
  const { shotsOf } = await import('../api/find.mjs'), both = { ...env, GEMINI_API_KEY: 'g-key' }, I = 'https://image.shop.com/editor/', q = '한샘 샘책장 5단 80cm', ask = req('q=' + encodeURIComponent(q));
  const raw = `![라인업](${I}1.jpg)\n사이즈\n![](${I}2.jpg)\n배송과 설치 안내를 확인해 주세요. 지역에 따라 배송비가 다를 수 있습니다.\n![](${I}3.jpg)`, shop = { url: 'https://store.hanssem.com/goods/1', title: '샘 책장 5단 80cm 시공 | 한샘몰', content: '너비는 65, 80, 120cm', raw_content: raw };
  assert.deepEqual(shotsOf(shop).map(x => [x.url.slice(-5), x.sized]), [['2.jpg', true], ['3.jpg', false], ['1.jpg', false]]); assert.deepEqual(shotsOf({}), []);
  const S = (w, o) => ({ photo: 0, label: '', w, d: 300, h: 1990, unit: 'mm', ...o });
  const go = async (reads, pages = [shop], r = ask, e = both) => { const seen = []; let i = 0; const out = await run({ get: async (url, o) => {
    seen.push({ url, body: o.body }); if (url.endsWith('/usage')) return json({}); if (url.includes('tavily')) return json({ results: url.endsWith('/extract') ? pages.map(p => ({ url: p.url, raw_content: '# ' + p.title + '\n' + p.raw_content })) : pages });
    const a = o.body.includes('완제품의 바깥 치수를 그대로') ? { brand: '한샘', model: '샘 책장 5단 80cm', sizes: reads[i++] || [] } : o.body.includes('image') ? { shapes: [] } : { items: [], error: '없음' };
    return url.includes('google') ? json({ candidates: [{ content: { parts: [{ text: JSON.stringify(a) }] } }] }) : said(a); } }, r, e);
    return { got: out.body.furniture.items, reads: seen.filter(x => x.body && x.body.includes('완제품의 바깥 치수를 그대로')), seen }; };
  const ok = await go([[S(800)], [S(80, { d: 30, h: 199, unit: 'cm' })]]); assert.deepEqual(ok.got[0].parts, [{ name: '본체', w: 800, d: 300, h: 1990 }]); assert.equal(ok.got[0].photo, true); assert.equal(ok.got[0].save, undefined); assert.equal(ok.got[0].url, shop.url);
  assert.ok(ok.reads[0].url.includes('google') && ok.reads[1].url.includes('z.ai')); assert.ok(ok.reads[0].body.includes('2.jpg') && !ok.reads[0].body.includes('1.jpg')); // 크기 사진만, 서로 다른 회사의 모델로 읽는다
  assert.equal(ok.seen.filter(x => x.url.endsWith('/search')).length, 1); // 검색량을 더 쓰지 않는다
  assert.equal((await go([[S(800)], [S(800)]], [shop], ask, env)).got.length, 1); // 회사가 하나뿐이어도 두 번 읽는다
  for (const [why, ...reads] of [['두 값이 다르다', [S(800)], [S(810)]], ['두 번째에 없다', [S(800)], []], ['찾는 너비가 아니다', [S(1200)], [S(1200)]], ['한 변이 없다', [S(800, { h: null })], [S(800, { h: null })]], ['칸 수가 다르다', [S(800, { label: '3단' })], [S(800)]], ['없는 사진이다', [S(800, { photo: 9 })], [S(800, { photo: 9 })]]]) assert.equal((await go(reads)).got.length, 0, why);
  const other = await go([[S(800)], [S(800)]], [{ ...shop, title: '다른 책장 | 한샘몰' }]); assert.equal(other.got.length, 0); assert.equal(other.reads.length, 0); // 제목이 찾는 제품이 아니면 사진을 보지 않는다
  const link = await go([[S(800)], [S(800)]], [shop], req('url=' + encodeURIComponent(shop.url))); assert.equal(link.got.length, 1); // 제품 주소를 준 경우
});
test('검색 결과를 넉넉히 받아 찾는 제품의 페이지를 AI에 먼저 준다', async () => {
  const junk = Array.from({ length: 9 }, (_, i) => ({ url: 'https://junk.example.com/' + i, title: '가구 고르는 법 ' + i, content: '글' })), n = net({ pages: [...junk, page] }), r = await run(n);
  assert.equal(JSON.parse(n.seen.find(x => x.url.endsWith('/search')).body).max_results, 12); const sent = n.seen.find(x => x.url.includes('z.ai')).body; assert.ok(sent.includes('<자료 1>\\n주소: ' + U)); assert.ok(!sent.includes('<자료 7>')); assert.equal(r.body.furniture.items.length, 1);
  const { about } = await import('../api/find.mjs'), at = (title, url = 'https://a.com/1') => ({ title, url });
  for (const [q, p, ok] of [['이케아 말름 6칸', at('MALM 말름 6칸서랍장', 'https://www.ikea.com/kr/ko/p/malm'), true], ['데스커 DSAD112M', at('데스커 1200x700 책상 DSAD112M'), true], ['데스커 책상 1400', at('데스커 1400x700 책상'), true], ['데스커 책상 1400', at('데스커 1200x700 책상'), false], ['이케아 책상', at('IKEA 책상', 'https://www.ikea.com/1'), false]]) assert.equal(about(q, p), ok, q);
});
test('근거 없는 분해 정보는 추정으로 낮추고, 가구보다 큰 부품은 받지 않는다', async () => {
  const of = async (a, text) => { const [o] = await items({ apart: { ...apart, ...a } }, text); return o.apart; }, plain = '80x30x199cm';
  assert.equal((await of({}, plain)).source, 'estimated'); assert.equal((await of({ url: 'https://evil.example/' })).source, 'estimated');
  assert.equal(await of({ source: 'estimated', parts: [{ name: '판', w: 3000, d: 300, h: 18 }] }), undefined); assert.deepEqual((await of({ parts: [{ name: '판', w: 3000, d: 300, h: 18 }] })).parts, []);
});
test('사진을 못 읽거나 없어도 치수는 돌려준다', async () => {
  const bad = net({ photo: () => json({}, 400) }), r = await run(bad); assert.equal(r.status, 200); assert.equal(r.body.furniture.items[0].shape, undefined); assert.equal(bad.seen.filter(x => x.body && x.body.includes('image_url')).length, 2);
  assert.equal((await run(net({ pages: [{ ...page, images: undefined }] }))).status, 200); assert.equal((await run(net({ shape: { type: 'nope' } }))).body.furniture.items[0].shape, undefined);
});
test('분해 부품만 따로 찾는다', async () => {
  const n = net(), r = await run(n, req('size=800x300x1990&q=' + encodeURIComponent('한샘 샘책장 SB-100'))); assert.equal(r.body.apart.parts.length, 2); assert.ok(n.seen.some(x => x.body && x.body.includes('조립 설명서')));
  for (const s of ['1x2', '800x300x99999', '800x300xa']) assert.equal((await run(net(), req('q=abc&size=' + s))).status, 400);
});
test('우리 사이트에서 한국으로 부른 짧은 요청만 받는다', async () => {
  const link = u => req('url=' + encodeURIComponent(u));
  for (const [r, s] of [[req(undefined, { 'sec-fetch-site': 'cross-site' }), 403], [req(undefined, { 'sec-fetch-site': '' }), 403], [req(undefined, { 'sec-fetch-site': '', referer: 'https://fit.test.evil.com/' }), 403], [req(undefined, { 'x-vercel-ip-country': 'DE' }), 403], [req('q=a'), 400], [req('q=' + 'a'.repeat(121)), 400], [link('http://a.com'), 400], [link('https://127.0.0.1/x'), 400], [link('https://localhost/x'), 400], [req(undefined, {}, 'POST'), 405]]) { const n = net(); assert.equal((await run(n, r)).status, s); assert.equal(n.seen.length, 0); }
  assert.equal((await run(net(), req(undefined, { 'sec-fetch-site': '', referer: 'https://fit.test/' }))).status, 200);
  const n = net(); assert.equal((await run(n, req(), {})).status, 503); assert.equal(n.seen.length, 0);
});
test('한도를 넘으면 멈추고 검색량을 헛되이 쓰지 않는다', async () => {
  const over = net({ used: 996 }); assert.equal((await run(over)).status, 503); assert.equal(over.seen.length, 1);
  assert.equal((await run(net({ tavily: json({}, 432) }))).status, 503);
  assert.equal((await run(net({ used: 600 }))).status, 200); // 날짜별 몫은 FIND_PACE를 켰을 때만 본다
  const say = async (n, e) => { const r = await run(n, req(), { ...env, ...e }); return [r.status, r.body.code, /이번 달/.test(r.body.error), /오늘 몫/.test(r.body.error)]; };
  assert.deepEqual(await say(net({ used: 600 }), { FIND_PACE: '1' }), [503, 'limit', false, true]); assert.deepEqual(await say(net({ used: 996 }), { FIND_PACE: '1' }), [503, 'limit', true, false]);
  assert.deepEqual(await say(net({ tavily: json({}, 432) })), [503, 'limit', true, false]); assert.deepEqual(await say(net({ tavily: json({}, 429) })), [503, 'down', false, false]); // 429는 잠깐 몰린 것이다
  const m = await import('../api/find.mjs'), n = net({ glm: json({}, 429) }); m.reset(0);
  assert.equal((await m.handle(req(), env, n.get, NOW)).status, 503); const was = n.seen.length; assert.equal((await m.handle(req(), env, n.get, NOW + 1000)).status, 503); assert.equal(n.seen.length, was);
  const many = async given => { m.reset(0); const ok = net(), s = []; for (let i = 0; i < 11; i++) s.push((await m.handle(req(), { ...env, ...given }, ok.get, NOW + i)).status); return [s.filter(x => x === 200).length, s[10]]; };
  assert.deepEqual(await many({ FIND_LIMIT: '10' }), [10, 429]); assert.deepEqual(await many({}), [11, 200]); // 사람마다의 제한은 FIND_LIMIT을 넣었을 때만 켜진다
  assert.ok(m.paced(0, 1000, Date.UTC(2027, 0, 1))); assert.ok(!m.paced(90, 1000, Date.UTC(2027, 0, 1))); assert.ok(!m.paced(996, 1000, Date.UTC(2027, 0, 31)));
});
test('무료 GLM이 막히면 다른 무료 모델로 바꾸고, 유료 모델은 부르지 않는다', async () => {
  const models = n => n.seen.filter(x => x.url.includes('z.ai')).map(x => JSON.parse(x.body).model), busy = json({ error: { code: '1305' } }, 429);
  const a = net(); await run(a); assert.deepEqual(models(a), ['glm-4.7-flash', 'glm-4.6v-flash']);
  const b = net({ glm: m => m === 'glm-4.7-flash' && busy.clone() }); assert.equal((await run(b)).status, 200); assert.deepEqual(models(b), ['glm-4.7-flash', 'glm-4.6v-flash', 'glm-4.6v-flash']);
  const c = net({ glm: busy }); assert.equal((await run(c)).status, 503); assert.deepEqual(models(c), ['glm-4.7-flash', 'glm-4.6v-flash', 'glm-4.7-flash']);
  const d = net({ glm: json({}, 500) }); assert.equal((await run(d)).status, 502); assert.equal(models(d).length, 2);
  const late = net({ glm: m => { if (m === 'glm-4.7-flash') throw new DOMException('', 'TimeoutError'); } }); assert.equal((await run(late)).status, 200);
  const torn = net({ glm: m => m === 'glm-4.7-flash' && json({ choices: [{ message: { content: '{"items":[' } }] }) }); assert.equal((await run(torn)).status, 200);
  const poor = net({ glm: json({ error: { code: '1113' } }, 429) }); assert.equal((await run(poor)).status, 502); assert.equal(models(poor).length, 1);
  const bad = net({ glm: json({ error: { code: '1211' } }, 400) }); assert.equal((await run(bad)).status, 502); assert.equal(models(bad).length, 1);
  const f = JSON.parse(a.seen.find(x => x.url.includes('z.ai')).body); assert.equal(typeof f.messages[0].content, 'string'); assert.equal(f.response_format.type, 'json_object');
});
test('키를 둘 다 넣으면 Gemini부터, FREE_AI가 glm이면 GLM부터 부르고 막히면 서로 넘어간다', async () => {
  const both = { ...env, GEMINI_API_KEY: 'g-key' }, { order } = await import('../api/find.mjs'), T = 'glm-4.7-flash', L = 'glm-4.6v-flash', G = 'gemini-3.5-flash-lite';
  assert.deepEqual(order(env), [T, L, T]); assert.deepEqual(order(both), [G, T, L]); assert.deepEqual(order({ ...both, FREE_AI: 'glm' }), [T, G, L]); assert.deepEqual(order({ GEMINI_API_KEY: 'x' }), [G, G]);
  assert.deepEqual(order(both, 'glm'), [T, L, T]); assert.deepEqual(order(both, 'gemini'), [G, G]); assert.deepEqual(order(both, '', true), [G, L]); assert.deepEqual(order(env, 'gemini'), []);
  const mix = busy => { const n = net(); return { seen: n.seen, get: async (u, o) => { if (!u.includes('google')) return u.includes('z.ai') && busy ? (n.seen.push({ url: u, ...o }), json({}, busy)) : n.get(u, o);
    n.seen.push({ url: u, ...o }); return json({ candidates: [{ content: { parts: [{ text: JSON.stringify(o.body.includes('file_uri') ? { shapes: [{ i: 0, shape: look }] } : { items: [item], error: '' }) }] } }] }); } }; };
  const d = mix(0), rd = await run(d, req(), both); assert.equal(rd.body.ai, G); assert.ok(!d.seen.some(x => x.url.includes('z.ai')));
  const first = { ...both, FREE_AI: 'glm' }, a = mix(0), ra = await run(a, req(), first); assert.equal(ra.body.ai, T); assert.ok(!a.seen.some(x => x.url.includes('google')));
  for (const s of [429, 401, 500]) { const b = mix(s), rb = await run(b, req(), first); assert.equal(rb.status, 200, s); assert.equal(rb.body.ai, G); assert.equal(rb.body.furniture.items[0].shape.source, 'photo'); assert.ok(b.seen.every(x => !x.url.includes('-key'))); }
  const cmp = { ...both, FREE_AI_COMPARE: '1' }, c = mix(0), rc = await run(c, req('ai=gemini&q=' + encodeURIComponent('한샘 샘책장')), cmp); assert.equal(rc.body.ai, G); assert.ok(!c.seen.some(x => x.url.includes('z.ai')));
  assert.equal((await run(net(), req('ai=gemini&q=abc'))).status, 400); assert.equal((await run(net(), req('ai=gpt&q=abc'), cmp)).status, 400);
  const off = mix(0); assert.equal((await run(off, req('ai=gemini&q=abc'), both)).status, 400); assert.equal(off.seen.length, 0); // 비교는 켜 둔 때만 된다
});
test('빈 값과 임시 글자는 키로 보지 않는다', async () => {
  const P = 'PASTE_KEY_HERE', { keys } = await import('../api/find.mjs'), { execFileSync } = require('child_process');
  assert.deepEqual(keys({ ZAI_API_KEY: P, GEMINI_API_KEY: ' ', TAVILY_API_KEY: ' t-key\n' }), { TAVILY_API_KEY: 't-key' });
  for (const e of [{ ...env, TAVILY_API_KEY: P }, { ...env, ZAI_API_KEY: P, GEMINI_API_KEY: P }]) { const n = net(), r = await run(n, req(), e); assert.equal(r.status, 503); assert.equal(n.seen.length, 0); }
  const n = net(); await run(n, req(), { ...env, GEMINI_API_KEY: P }); assert.ok(n.seen.every(x => !x.url.includes('google')));
  const build = e => execFileSync(process.execPath, [path.join(__dirname, '../scripts/build-site.js')], { env: { PATH: process.env.PATH, ...e }, cwd: path.join(__dirname, '..') }).toString();
  assert.match(build({ ZAI_API_KEY: 'z', GEMINI_API_KEY: P, TAVILY_API_KEY: 't' }), /켬\(glm tavily\)/); assert.match(build({ ZAI_API_KEY: P, GEMINI_API_KEY: P, TAVILY_API_KEY: P }), /무료 AI 끔/);
});
test('자료 번호와 덧붙인 모델명을 알아듣고, 없는 품번은 버린다', async () => {
  assert.equal((await items({ url: '1' }))[0].url, U); assert.equal((await items({ url: 1 })).length, 1); assert.equal((await items({ url: '9' })).length, 0);
  assert.equal((await items({ model: 'SB-100 5단 화이트' })).length, 1); assert.equal((await items({ model: 'SB-100 SB-20099' })).length, 0); assert.equal((await items({ model: '1200 책상' })).length, 0);
  for (const u of ['자료 1', '1번', '[1]', '<자료 1>']) assert.equal((await items({ url: u })).length, 1, u);
  const as = async (model, title) => (await run(net({ items: [{ ...item, model }], pages: [{ ...page, title, raw_content: '' }] }))).body.furniture.items.length, H = '한샘 샘책장 SB-100 화이트 책상';
  for (const [m, t, ok] of [['이즈마인 책상', H, 0], ['M200 화이트', H, 0], ['SB 200 화이트', H, 0], ['B-20 책상', H, 0], ['한샘 X9', H, 0], ['KALLAX 화이트', 'IKEA BILLY 화이트 책장', 0], ['말름 6칸', '이케아 말름 4칸 서랍장', 0], ['MALM 6칸', 'MALM 말름 4칸 서랍장', 0], ['MALM 6 drawer', 'IKEA MALM 4 drawer', 0], ['MALM 6칸 403.546.45', 'MALM 말름 서랍장 403.546.45', 1], ['MALM 말름 6칸 서랍장', 'MALM 말름 6칸서랍장', 1], ['MALM (6 drawers)', 'MALM 말름 6칸서랍장, 화이트', 1], ['MALM (6 drawers)', 'MALM 말름 4칸서랍장', 0], ['MALM chest of 6 drawers', 'MALM 6단 서랍장', 1], ['하이 3단', '하이 3단계 조절 5단 책장', 0]]) assert.equal(await as(m, t), ok, m);
});
test('오류마다 화면이 쓸 종류를 붙인다', async () => {
  const code = async (n, r) => (await run(n, r)).body.code;
  assert.equal(await code(net({ used: 996 })), 'limit'); assert.equal(await code(net({ tavily: json({}, 432) })), 'limit'); assert.equal(await code(net({ glm: json({}, 429) })), 'down'); assert.equal(await code(net(), req('q=a')), 'none');
  const m = await import('../api/find.mjs'), n = net(); m.reset(0); let r; for (let i = 0; i < 11; i++) r = await m.handle(req(), { ...env, FIND_LIMIT: '10' }, n.get, NOW + i); assert.equal((await r.json()).code, 'wait');
});
test('고른 자료에 세 변이 없으면 다른 자료를 보고, 그래도 없으면 그 페이지를 깊게 읽는다', async () => {
  const thin = { ...page, content: '한샘 샘책장 SB-100 80x199 cm', raw_content: '' }, full = { ...page, url: 'https://shop.example.com/2' }, list = { ...full, title: '인기 상품 모음', content: 'SB-100 샘책장도 있어요 ' + '설명 '.repeat(200) + ' 다른 책장 80x30x199cm', raw_content: '' };
  assert.equal((await run(net({ items: [{ ...item, url: '1' }], pages: [thin, list] }))).body.furniture.items.length, 0); assert.equal((await run(net({ items: '없음' }))).status, 200);
  const a = await run(net({ items: [{ ...item, url: '1' }], pages: [thin, full] })); assert.equal(a.body.furniture.items[0].url, full.url);
  const other = await run(net({ items: [{ ...item, url: '1' }], pages: [thin, { ...full, title: '다른 책장 NB-1', raw_content: '' }] })); assert.equal(other.body.furniture.items.length, 0);
  const n = net({ items: [{ ...item, url: '1' }], pages: [thin] }), get = (u, o) => u.endsWith('/extract') ? (n.seen.push({ url: u, ...o }), json({ results: [{ url: U, raw_content: '폭80 cm\n깊이30 cm\n높이199 cm' }] })) : n.get(u, o);
  const b = await run({ get }); assert.deepEqual(b.body.furniture.items[0].parts, item.parts); assert.ok(n.seen.some(x => x.url.endsWith('/extract') && x.body.includes('advanced')));
  let asked = 0; const again = (u, o) => u.includes('z.ai') && !o.body.includes('image_url') && !asked++ ? said({ items: [{ ...item, url: '1', ...size(800, 310, 1990) }] }) : get(u, o), c = await run({ get: again }); assert.deepEqual(c.body.furniture.items[0].parts, item.parts); assert.equal(asked, 2); // 처음 짐작이 틀리면 깊게 읽은 글로 다시 묻는다
});
test('저장소에 있는 가구는 페이지에 치수가 다 없어도 저장된 기록으로 답한다', async () => {
  const desk = { id: 'x', name: '미케 책상 105x50', brand: 'IKEA', model: 'MICKE', url: '1', ...size(1050, 500, 750) }, pages = [{ ...page, title: 'MICKE 미케 책상', content: '105x50 cm', raw_content: '' }];
  const n = net({ items: [desk], pages }), [o] = (await run(n)).body.furniture.items; assert.equal(o.id, 'ikea-micke-desk-105'); assert.equal(o.existing, true); assert.ok(!n.seen.some(x => x.url.endsWith('/extract')));
  for (const bad of [size(1400, 500, 750), { brand: '데스커' }, { name: '책상', model: 'XQ-77' }, { parts: [null] }, { parts: 'x' }]) assert.equal((await run(net({ items: [{ ...desk, ...bad }], pages }))).body.furniture.items.length, 0, JSON.stringify(bad));
});
test('칸 수나 품번이 찾는 말과 다르면 버리고, 못 찾으면 말을 바꿔 한 번 더 찾는다', async () => {
  const { asked } = await import('../api/find.mjs');
  for (const [q, model, ok] of [['데임플러스 3단 800', '데임플러스 6단 800', 0], ['데스커 DSAD112M', 'DSAD112D', 0], ['데스커 DSAD112', 'DSAD112M', 1], ['데스커 DSAD112M-WH', 'DSAD112M', 1], ['책상 NB-100', 'NB-1000', 0], ['말름 서랍장', 'MALM 6칸', 1], ['말름 6단 서랍장', 'MALM 6 drawers', 1], ['이케아 미케 105', 'MICKE 803.542.76', 1]]) assert.equal(asked(q, { model, name: '' }), !!ok, q + ' / ' + model);
  assert.equal(asked('데임플러스 3단 800', { model: '데임플러스 6단 800', name: '데임플러스 3단 800' }), false); // 이름만 찾는 말에 맞춰 적은 답
  assert.equal(asked('데스커 DSAD112M', { model: 'DSAD112D', name: 'DSAD112M 책상' }), false); assert.equal(asked('데스커 DSAD112M', { model: '베이직 책상', name: 'DSAD112M 책상' }), true);
  const thin = { ...page, content: 'SB-100 80x199 cm', raw_content: '' }, n = net({ items: [{ ...item, url: '1' }] }), get = (u, o) => u.endsWith('/extract') ? json({ results: [] }) : u.endsWith('/search') && !o.body.includes('advanced') ? (n.seen.push({ url: u, ...o }), json({ results: [thin] })) : n.get(u, o);
  const same = await run({ get }); assert.equal(same.body.furniture.items.length, 0); // 같은 페이지만 또 나오면 다시 묻지 않는다
  const n2 = net({ items: [{ ...item, url: '1' }], pages: [{ ...page, url: 'https://shop.example.com/3' }] }), two = await run({ get: (u, o) => u.endsWith('/extract') ? json({ results: [] }) : u.endsWith('/search') && !o.body.includes('advanced') ? json({ results: [thin] }) : n2.get(u, o) });
  assert.equal(two.body.furniture.items[0].url, 'https://shop.example.com/3');
});
test('세워서만 실어야 하는 것은 가전뿐이다', async () => {
  for (const [name, model, said, up] of [['샘책장', 'SB-100', true, false], ['데임플러스 3단 800 반문장', 'SB-100', true, false], ['냉장고 수납장', 'SB-100', true, false], ['세탁기 선반', 'SB-100', true, false], ['냉장고 용량 300L', 'SB-100', false, true], ['드럼 세탁기', 'SB-100', true, true], ['비스포크 4도어', 'SB-100', true, true], ['무언가', 'SB-100', false, false]]) assert.equal((await items({ name, model, keepUpright: said }))[0].keepUpright, up, name);
});
test('방화벽이 우리 형식이 아닌 429를 보내도 잠시 뒤에 찾으라고 알린다', async () => {
  let given; const ctx = { Connect: { add: x => { given = x; } }, document: { querySelector: () => ({ content: 'glm gemini' }) }, URLSearchParams, AbortSignal, fetch: null, Error, Object, JSON }; ctx.window = ctx; vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/app/free.js'), 'utf8'), ctx);
  const code = async (res) => { ctx.fetch = async () => res; try { await given.ask('', { q: '책상' }); return 'ok'; } catch (e) { return e.code; } };
  assert.equal(await code(new Response('Too Many Requests', { status: 429 })), 'wait'); assert.equal(await code(json({ error: { code: '429', message: 'x' } }, 429)), 'wait'); assert.equal(await code(json({ error: '한도', code: 'limit' }, 429)), 'limit');
  assert.equal(await code(new Response('<html>', { status: 502 })), 'down'); assert.equal(await code(new Response('<html>')), 'down'); assert.equal(await code(json({ furniture: { items: [{}] } })), 'ok');
});
test('제품 주소를 주면 그 페이지만 읽는다', async () => { const n = net(); assert.equal((await run(n, req('url=' + encodeURIComponent(U)))).status, 200); assert.ok(n.seen.some(x => x.url.endsWith('/extract') && x.body.includes(U))); });
test('긴 페이지는 치수가 적힌 둘레를 남기고, 괴롭히는 글에도 금방 끝난다', async () => {
  const { excerpt } = await import('../api/find.mjs'), t = excerpt('가'.repeat(9000) + ' 가로 80cm ' + '나'.repeat(9000)); assert.ok(t.length <= 6000); assert.match(t, /가로 80cm/);
  const at = Date.now(); for (const x of ['![', '](', '\n ', '1,111', '1 ']) excerpt(x.repeat(200000)); assert.ok(Date.now() - at < 3000);
});
