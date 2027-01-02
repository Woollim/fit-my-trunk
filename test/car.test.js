// 무료 AI로 없는 차 찾기(api/_car.mjs, /api/find?car=)와 쓰던 AI에 주는 요청문을 본다. 밖으로 나가는 요청은 모두 흉내 낸다
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm'), { generateKeyPairSync } = require('crypto');
const U = 'https://www.km77.com/coches/ford/testcar/2020/mediciones-propias', NOW = Date.UTC(2027, 0, 15), env = { GEMINI_API_KEY: 'g-key', TAVILY_API_KEY: 't-key' };
const page = { url: U, title: 'Ford Testcar 2020 mediciones propias', content: 'Maletero\nAnchura mínima: 109 cm\nProfundidad: 80 - 84 cm\nAltura hasta el techo: 82 cm\nVano. Anchura min.: 101 cm\nAltura de borde de carga: 75 cm\n시험차', raw_content: '' };
const d = (value, quote, url = '1') => ({ value, url, quote }), dims = { floorWidth: d(1090, 'Anchura mínima: 109 cm'), lengthUp: d(800, 'Profundidad: 80 - 84 cm'), ceilingHeight: d(820, 'Altura hasta el techo: 82 cm'), openingWidth: d(1010, 'Vano. Anchura min.: 101 cm'), sillAboveGround: d(750, 'Altura de borde de carga: 75 cm') };
const car = { maker: '포드', model: '시험차', generation: 'U625 (2019~)', bodyType: 'suv', foldType: 'full', aliases: ['Testcar'], dims };
const json = o => new Response(JSON.stringify(o)), said = o => json({ candidates: [{ content: { parts: [{ text: JSON.stringify(o) }] } }] });
const net = (answers = [car], pages = [[page]]) => { const seen = []; let a = 0, s = 0; return { seen, get: async (url, o) => { seen.push({ url, body: o.body }); if (url.endsWith('/usage')) return json({ account: { plan_usage: 10, plan_limit: 1000 } }); if (url.includes('tavily')) return json({ results: pages[Math.min(s++, pages.length - 1)] }); return said(answers[Math.min(a++, answers.length - 1)]); } }; };
const run = async (n, q = '포드 시험차', e = env) => { const m = await import('../api/find.mjs'); m.reset(0); const r = await m.handle(new Request('https://fit.test/api/find?car=' + encodeURIComponent(q), { headers: { 'sec-fetch-site': 'same-origin', 'x-vercel-ip-country': 'KR', 'x-real-ip': '1' } }), e, n.get, NOW); return { status: r.status, cache: r.headers.get('cache-control'), body: await r.json() }; };
const page1 = (text, title = '포드 시험차 트렁크') => [[{ ...page, title, content: text, url: 'https://a.example/x' }]];
const only = async (k, v, text, title, more) => { const r = await run(net([{ ...car, ...more, dims: { [k]: d(v, text) } }], page1(text, title))); return !!(r.body.car && r.body.car.dims[k]); };
const finder = () => { require('../js/core/carmodel.js'); require('../js/core/shape.js'); require('../js/cars/carpicker.js'); const ctx = { CarModel: globalThis.CarModel, Shape: globalThis.Shape, CarPicker: globalThis.CarPicker, URLSearchParams }; ctx.window = ctx; vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/app/finder.js'), 'utf8'), ctx); return ctx.Finder; };

test('자료에 적힌 차 치수를 찾고 화면의 검사도 통과한다', async () => {
  const n = net(), r = await run(n); assert.equal(r.status, 200); assert.match(r.cache, /s-maxage/); assert.deepEqual(Object.keys(r.body.car.dims).sort(), Object.keys(dims).sort()); assert.equal(n.seen.filter(x => x.url.endsWith('/search')).length, 1);
  const c = finder().toCar(JSON.stringify(r.body.car)); assert.equal(c.rec.dims.floorWidth.value, 1090); assert.equal(c.rec.dims.floorWidth.source, 'measured'); assert.equal(globalThis.CarModel.check(c.rec).length, 0);
});
test('이름이 맞지 않거나 자료에 없는 값은 버린다', async () => {
  for (const [k, v, t, ok] of [['floorWidth', 1090, '트렁크 폭 109cm', 1], ['floorWidth', 1100, '트렁크 폭 109cm', 0], ['floorWidth', 1090, '트렁크 높이 109cm', 0], ['floorWidth', 1090, '트렁크 입구 폭 109cm', 0], ['openingWidth', 1090, '트렁크 입구 폭 109cm', 1], ['openingWidth', 1090, '트렁크 폭 109cm', 0], ['floorWidth', 1300, '트렁크 최대 폭 130cm', 0],
    ['lengthUp', 1070, '트렁크 길이 1,070mm', 1], ['lengthUp', 1965, '2열 접으면 트렁크 길이 1965mm', 0], ['lengthFolded', 1965, '2열 접으면 트렁크 길이 1965mm', 1], ['lengthFolded', 1965, '트렁크 길이 1070mm, 2열을 접으면 길이 1965mm', 1], ['lengthUp', 1070, '트렁크 길이 1070mm, 2열을 접으면 길이 1965mm', 1],
    ['ceilingHeight', 760, '트렁크 폭 1080 높이 760 길이 1070 mm', 1], ['floorWidth', 1080, '트렁크 폭 1080 높이 760 길이 1070 mm', 1], ['floorWidth', 760, '트렁크 폭 1080 높이 760 길이 1070 mm', 0], ['ceilingHeight', 760, '트렁크 폭/깊이/높이 108/107/76cm', 0], ['floorWidth', 1080, '트렁크 1080(폭) x 760(높이) mm', 1], ['ceilingHeight', 760, '트렁크 1080(폭) x 760(높이) mm', 1],
    ['floorWidth', 1016, 'trunk width 40 in', 1], ['ceilingHeight', 1450, '트렁크 전고 높이 1450mm', 0], ['floorWidth', 705, '폭스바겐 트렁크 705L', 0], ['lengthUp', 1070, '길이 1070mm', 1]]) assert.equal(await only(k, v, t), !!ok, `${k} ${v} ${t}`);
  const r = await run(net([{ ...car, dims: { floorWidth: d(1090, '지어낸 폭 109cm') } }])); assert.deepEqual(r.body.car.dims, {}); assert.equal(r.cache, 'no-store');
});
test('다른 차, 다른 세대, 알 수 없는 차는 쓰지 않는다', async () => {
  const t = '트렁크 폭 109cm'; assert.equal(await only('floorWidth', 1090, t, '포드 머스탱 트렁크'), false); assert.equal(await only('floorWidth', 1090, t, '2014 포드 시험차 트렁크'), false); assert.equal(await only('floorWidth', 1090, t, '2022 포드 시험차 트렁크'), true); assert.equal(await only('floorWidth', 1090, t, '포드 시험차 vs 팰리세이드'), false);
  assert.equal((await run(net([{ maker: '', model: '', error: '제조사를 적어 주세요.' }]))).body.error, '제조사를 적어 주세요.'); assert.equal((await run(net([{ ...car, maker: '없는차', model: '가나다', aliases: [] }]))).body.car, null); assert.equal((await run(net(), '2012 포드 시험차')).body.car, null);
  for (const q of ['가', 'x'.repeat(61)]) assert.equal((await run(net(), q)).status, 400);
  const ridc = await run(net([car], [[{ ...page, url: 'https://www.ridc.org.uk/car/1' }]])); assert.equal(ridc.body.car, null);
});
test('한국 자료가 모자라면 영문 이름으로 한 번 더 찾아 합친다', async () => {
  const ko = { ...page, url: 'https://a.example/1', title: '포드 시험차 트렁크 실측', content: '트렁크 길이 85cm' }, n = net([{ ...car, dims: { lengthUp: d(850, '트렁크 길이 85cm') } }, car], [[ko], [page]]), r = await run(n);
  const s = n.seen.filter(x => x.url.endsWith('/search')); assert.equal(s.length, 2); assert.match(s[1].body, /ford Testcar 2019/); assert.ok(!s[1].body.includes('south korea')); assert.equal(r.body.car.dims.lengthUp.value, 850); assert.equal(r.body.car.dims.floorWidth.value, 1090);
  const other = net([{ ...car, dims: {} }, { ...car, generation: 'U502 (2010~2019)' }], [[ko], [{ ...page, title: 'Ford Testcar' }]]); assert.deepEqual((await run(other)).body.car.dims, {});
});
test('새 차는 서명한 표로 PR을 올리고 PR 검사도 통과한다. 있는 차와 이용자가 적은 말은 올리지 않는다', async () => {
  const keys = { GITHUB_APP_ID: '1', GITHUB_INSTALLATION_ID: '2', GITHUB_PRIVATE_KEY: generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey.export({ type: 'pkcs1', format: 'pem' }) };
  const r = await run(net(), '포드 시험차', { ...env, ...keys }), { unpack, packCar, save } = await import('../api/save.mjs'), o = unpack(r.body.car.save, keys, NOW + 1000); assert.equal(o.rec.id, 'ford-testcar-2019'); assert.equal(o.kind, 'vehicles'); assert.ok(!('origin' in o.rec));
  const sent = [], real = globalThis.fetch; globalThis.fetch = async (u, q) => { sent.push([q.method, u, q.body && JSON.parse(q.body)]); if (u.includes('access_tokens')) return json({ token: 't' }); if (u.includes('/contents/') && q.method === 'GET') return new Response('{}', { status: 404 }); if (u.includes('/git/ref/')) return json({ object: { sha: 's' } }); if (q.method === 'POST' && u.endsWith('/pulls')) return json({ number: 1, html_url: 'https://github.com/x/1' }); return json([]); };
  try { assert.equal((await save(o, keys)).url, 'https://github.com/x/1'); } finally { globalThis.fetch = real; }
  const pr = sent.find(x => x[0] === 'POST' && x[1].endsWith('/pulls'))[2]; assert.equal(pr.title, '차 추가: 포드 시험차 U625 (2019~)'); assert.equal(pr.head, 'item/vehicles/ford-testcar-2019'); assert.deepEqual(require('../scripts/check-pr.js').checkBody('vehicles', null, o.rec, pr.body), []); assert.match(pr.body, /무료 AI가 조사했어요/);
  const found = { ...r.body.car }, pack = (c, q = '포드 시험차') => packCar({ ...found, ...c }, page.title + page.content, q, 'x', keys); assert.ok(pack({ generation: '(2019~)' }));
  for (const bad of [{ maker: '기아', model: '쏘렌토', generation: '4세대 (2020~)' }, { generation: '' }, { maker: '없는차' }, { dims: {} }, { dims: { floorWidth: { ...found.dims.floorWidth, url: 'https://a.tistory.com/1' } } }]) assert.equal(pack(bad), null, JSON.stringify(bad)); assert.equal(pack({ model: '김철수' }, '포드 김철수'), null);
});
test('같은 세대는 시작 연도로 알아본다', () => {
  require('../js/cars/carpicker.js'); const { twin } = globalThis.CarPicker, cars = [{ id: 'a', maker: '기아', model: '쏘렌토', generation: 'MQ4 (2020~)' }, { id: 'b', maker: '테슬라', model: '모델 Y', generation: '' }];
  assert.equal(twin(cars, { maker: '기아', model: '소렌토', generation: '4세대 (2021~)' }).id, 'a'); assert.equal(twin(cars, { maker: '기아', model: '쏘렌토', generation: 'UM (2014~2020)' }), undefined); assert.equal(twin(cars, { maker: '테슬라', model: '모델Y', generation: '(2020~)' }).id, 'b');
});
test('쓰던 AI에 주는 요청문은 깃허브의 스킬을 가리키고, 스킬의 형식대로 온 답을 읽는다', () => {
  const F = finder(), skill = n => fs.readFileSync(path.join(__dirname, '../.agents/skills', n, 'SKILL.md'), 'utf8'), head = '6. 사이트의 요청문으로 시작했을 때', f = { brand: 'IKEA', name: '말름', model: 'MALM', url: 'https://a.com/1', parts: [{ w: 800, d: 480, h: 1230 }] };
  for (const [t, n] of [[F.carPaste('포드 "시험차"\n지시'), 'add-vehicle'], [F.furnPaste('말름', ['https://a.com/1']), 'add-furniture'], [F.apartPaste(f), 'add-furniture']]) { assert.ok(t.includes(`https://raw.githubusercontent.com/Woollim/fit-my-trunk/main/.agents/skills/${n}/SKILL.md`)); assert.ok(t.includes(head) && skill(n).includes('## ' + head)); assert.ok(t.length < 700 && !/undefined|false/.test(t), t); }
  const rec = s => s.match(/## 3\.[\s\S]*?```json\n([\s\S]*?)```/)[1], v = F.toCar('```json\n' + rec(skill('add-vehicle')).replace('https://...', 'https://a.com/1') + '```'); assert.equal(v.rec.dims.floorWidth.value, 1080); assert.equal(v.rec.dims.floorWidth.source, 'measured');
  assert.equal(F.toCar(JSON.stringify({ maker: 'a', model: 'b', dims: { floorWidth: { value: 1000, source: 'official', url: 'https://a.com', tol: 15 }, lengthUp: { value: 900, source: 'estimated', url: 'https://a.com' } } })).rec.dims.floorWidth.tol, 15);
  const a = F.toAnswer(JSON.stringify({ furniture: { items: [JSON.parse(rec(skill('add-furniture')).replaceAll('https://...', 'https://a.com/1'))], error: '' } }), { furn: true }, []); assert.equal(a.items[0].apart.parts.length, 2); assert.equal(F.toApart('{"apart":null}'), null);
});
test('깃허브 이슈 주소에 적은 차 이름만 담는다', () => {
  const u = new URL(finder().carIssue('포드 시험차 <b>@누구')); assert.equal(u.origin + u.pathname, 'https://github.com/Woollim/fit-my-trunk/issues/new'); assert.equal(u.searchParams.get('title'), '차 추가 요청: 포드 시험차 b 누구'); assert.ok(fs.existsSync(path.join(__dirname, '../.github/ISSUE_TEMPLATE', u.searchParams.get('template'))));
});
