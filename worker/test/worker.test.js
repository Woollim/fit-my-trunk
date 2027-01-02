import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { generateKeyPairSync } from 'node:crypto';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import pr from '../../scripts/check-pr.js';
import { handle } from '../src/index.js';
import vercel from '../api/mcp.js';

const heads = s => s.match(/^## .*/gm);
const template = n => fs.readFileSync(new URL(`../../.github/PULL_REQUEST_TEMPLATE/${n}.md`, import.meta.url), 'utf8');
const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const ENV = { GITHUB_REPO: 'Woollim/fit-my-trunk', GITHUB_APP_ID: '1', GITHUB_INSTALLATION_ID: '2', GITHUB_PRIVATE_KEY: privateKey.export({ type: 'pkcs1', format: 'pem' }) };
const URL_ = 'https://ridc.org.uk/x';
const car = { id: 'testcar-one-a1', maker: '시험차', model: '원', generation: 'A1', bodyType: 'suv', foldType: 'full', dims: { floorWidth: { value: 1000, source: 'measured', url: URL_, quote: 'Boot width 100cm' } } };

async function use(env, fn) {
  const client = new Client({ name: 'test', version: '1' });
  await client.connect(new StreamableHTTPClientTransport(new URL('https://w.test/mcp'), { fetch: (u, i) => handle(new Request(u, i), env) }));
  const call = async (name, args = {}) => { const r = await client.callTool({ name, arguments: args }); return { error: !!r.isError, text: r.content[0].text }; };
  try { return await fn(call, client); } finally { await client.close(); }
}
// GitHub 흉내. files: main에 있는 파일, pulls: 열린 PR
async function withGitHub({ files = {}, pulls = [] }, fn) {
  const real = globalThis.fetch, log = [];
  globalThis.fetch = async (u, i = {}) => {
    const url = new URL(u), m = i.method || 'GET', p = url.pathname.replace('/repos/Woollim/fit-my-trunk', ''), body = i.body && JSON.parse(i.body); log.push({ m, p, body });
    const res = (o, status = 200) => new Response(status === 204 ? null : JSON.stringify(o), { status });
    if (p.endsWith('/access_tokens')) return res({ token: 't' }, 201);
    if (p.startsWith('/contents/') && m === 'GET') { const f = files[p.slice(10)]; return f ? res({ sha: 'old', content: Buffer.from(JSON.stringify(f)).toString('base64') }) : res({}, 404); }
    if (p === '/pulls' && m === 'GET') { const h = url.searchParams.get('head'), all = url.searchParams.get('state') === 'all'; return res(pulls.filter(x => (all || !x.closed) && (!h || 'Woollim:' + x.head.ref === h))); }
    if (/^\/pulls\/\d+$/.test(p)) return res(pulls.find(x => x.number === +p.slice(7)));
    if (p === '/pulls') { const n = 100 + pulls.length; pulls.unshift({ number: n, html_url: 'https://github.com/pr/1', head: { ref: body.head, repo: { full_name: 'Woollim/fit-my-trunk' } }, created_at: new Date().toISOString() }); return res({ number: n, html_url: 'https://github.com/pr/1' }, 201); }
    if (m === 'PATCH') { pulls.find(x => x.number === +p.slice(7)).closed = true; return res({}); }
    if (p === '/git/ref/heads/main') return res({ object: { sha: 'base' } });
    if (m === 'DELETE') return res({}, 422);
    return res({}, 201);
  };
  try { return await fn(log); } finally { globalThis.fetch = real; }
}
const claim = { result: '확인함', why: '표에서 봤어요' }, checks = { source: claim, target: claim, method: claim, estimate: claim, privacy: { result: '해당 없음', why: '사진 없음' } };
const submit = (call, vehicle) => call('submit_item', { kind: 'vehicles', vehicle, checks, userApproved: true });

test('도구 목록과 안내문', () => use(ENV, async (call, client) => {
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map(t => t.name).sort(), ['check_fit', 'find_item', 'get_guide', 'submit_item']);
  assert.equal(tools.find(t => t.name === 'submit_item').annotations.readOnlyHint, false);
  assert.match((await call('get_guide', { kind: 'vehicles' })).text, /^# 차 추가하기[\s\S]*submit_item/);
  assert.match((await call('get_guide', { kind: 'furniture' })).text, /^# 가구 추가하기[\s\S]*submit_item/);
  assert.ok(client.getInstructions().length <= 512);
}));

test('찾기와 판정', () => use(ENV, async call => {
  assert.ok(JSON.parse((await call('find_item', { kind: 'vehicles', query: '테슬라 모델3' })).text).items.some(x => x.id === 'tesla-model-3-2024')); // 같은 모델의 다른 세대도 함께 나온다
  assert.ok(!/"value"|"dims"/.test((await call('find_item', { kind: 'vehicles', query: '테슬라 모델3' })).text));
  assert.equal((await vercel.fetch(new Request('https://w.test/api/mcp', { method: 'POST', body: '{}', headers: { 'content-type': 'application/json' } }))).status < 500, true);
  assert.match((await call('find_item', { kind: 'vehicles', query: '없는차' })).text, /목록에 없어요/);
  const r = JSON.parse((await call('check_fit', { vehicleId: 'tesla-model-3-2024', parts: [{ w: 1800, d: 850, h: 80 }] })).text).results[0];
  assert.equal(r['2열 세움'].status, 'no'); assert.ok(['ok', 'tight'].includes(r['2열 접음'].status));
  assert.ok(['ok', 'tight'].includes(JSON.parse((await call('check_fit', { vehicleId: 'tesla-model-3-2024', furnitureId: 'ikea-lack-tv-160' })).text).results[0]['2열 접음'].status));
  assert.equal((await call('check_fit', { vehicle: car, parts: [{ w: 300, d: 300, h: 300 }] })).error, false);
}));

test('판정 답의 3D 링크를 열면 같은 차와 가구가 나온다', () => use(ENV, async call => {
  const { ShareLink } = globalThis, ask = async a => JSON.parse((await call('check_fit', a)).text), open = (u, list = []) => { assert.match(u, /^https:\/\/fit-my-trunk\.vercel\.app\/#[^*\s()]+$/); return ShareLink.read(new URL(u).hash.slice(1), list); };
  const malm = JSON.parse(fs.readFileSync(new URL('../../data/furniture/ikea-malm-chest-6.json', import.meta.url)));
  const a = await ask({ vehicleId: 'kia-sorento-mq4', furnitureId: malm.id }), x = open(a.view3d, [malm]); assert.deepEqual([x.car, x.f.id, x.apart], ['kia-sorento-mq4', malm.id, malm.apart]);
  const b = open((await ask({ vehicleId: 'kia-sorento-mq4', parts: [{ w: 1800, d: 800, h: 720 }], furnitureName: '1800 책상', keepUpright: true, apartParts: [{ name: '상판', w: 1800, d: 800, h: 25, source: 'user' }, { name: '다리', w: 700, d: 600, h: 100, count: 2, source: 'estimated' }] })).view3d);
  assert.deepEqual([b.f.name, b.upright, b.f.parts.map(p => [p.w, p.d, p.h])], ['1800 책상', true, [[1800, 800, 720]]]); assert.deepEqual(b.apart.parts.map(p => [p.name, p.count || 1, p.source]), [['상판', 1, 'user'], ['다리', 2, 'estimated']]);
  const c = await ask({ vehicle: car, parts: [{ w: 300, d: 300, h: 300 }] }); assert.equal(c.view3d, undefined); assert.match(c.note3d, /목록에 없는 차/); // 사이트가 모르는 차는 열 수 없다
}));

test('새 차는 파일 하나짜리 PR이 된다', () => withGitHub({}, log => use(ENV, async call => {
  const r = await submit(call, car);
  assert.match(r.text, /pr\/1/);
  const put = log.find(x => x.m === 'PUT'), made = log.find(x => x.m === 'POST' && x.p === '/pulls').body;
  assert.equal(put.p, '/contents/data/vehicles/testcar-one-a1.json');
  assert.deepEqual(JSON.parse(Buffer.from(put.body.content, 'base64')), { id: car.id, maker: '시험차', model: '원', generation: 'A1', bodyType: 'suv', foldType: 'full', dims: { floorWidth: { value: 1000, tol: 20, source: 'measured', url: URL_ } }, aliases: [] });
  assert.equal(made.title, '차 추가: 시험차 원 A1');
  assert.deepEqual(heads(made.body), heads(template('vehicle')));
  assert.deepEqual(pr.checkBody('vehicles', null, JSON.parse(Buffer.from(put.body.content, 'base64')), made.body), []);
})));

test('가구도 올라간다', () => withGitHub({}, log => use(ENV, async call => {
  const f = { id: 'brand-desk', name: '책상', brand: '브랜드', model: 'AB-1200', url: 'https://example.com/desk_(1)', quote: 'W1200 | D600 @all H720mm', imageUrl: 'https://example.com/size.jpg', parts: [{ w: 1200, d: 600, h: 720 }] };
  assert.equal((await call('submit_item', { kind: 'furniture', furniture: f, checks, userApproved: true })).error, false);
  const body = log.find(x => x.p === '/pulls' && x.m === 'POST').body.body, rec = JSON.parse(Buffer.from(log.find(x => x.m === 'PUT').body.content, 'base64'));
  assert.match(body, /모델명: AB-1200/); assert.equal(rec.model, 'AB-1200');
  const { model, ...noModel } = f; assert.equal((await call('submit_item', { kind: 'furniture', furniture: noModel, checks, userApproved: true }).catch(() => ({ error: true }))).error, true);
  assert.equal(pr.checkBody('furniture', null, { ...rec, model: 'ZZ' }, body).length, 1);
  assert.match(body, /`W1200 \/ D600 @all H720mm`/); assert.match(body, /size\.jpg/); assert.ok(!('quote' in rec) && !('imageUrl' in rec));
  assert.deepEqual(heads(body), heads(template('furniture'))); assert.deepEqual(pr.checkBody('furniture', null, rec, body), []);
})));

test('분해 정보도 근거와 함께 올라가고, 분해한 상태도 판정한다', () => {
  const size = { w: 1200, d: 600, h: 720 }, apart = { source: 'official', url: 'https://example.com/manual', quote: '다리는 분리할 수 있습니다', parts: [{ name: '상판', w: 1200, d: 600, h: 30, source: 'official', quote: '상판 1200x600x30' }, { name: '다리', w: 50, d: 50, h: 690, count: 4, source: 'official', url: 'https://example.com/leg', quote: '다리 50x50x690' }] };
  const f = { id: 'brand-desk', name: '책상', brand: '브랜드', model: 'AB-1200', url: 'https://example.com/desk', quote: 'W1200 D600 H720', parts: [size], apart };
  const sent = log => ({ body: log.find(x => x.p === '/pulls' && x.m === 'POST').body.body, rec: JSON.parse(Buffer.from(log.find(x => x.m === 'PUT').body.content, 'base64')) });
  return withGitHub({}, log => use(ENV, async call => {
    assert.equal((await call('submit_item', { kind: 'furniture', furniture: f, checks, userApproved: true })).error, false);
    const { body, rec } = sent(log); assert.equal(rec.detachable, true); assert.ok(!JSON.stringify(rec).includes('quote')); assert.equal(rec.apart.parts[1].count, 4);
    assert.match(body, /\| 분해: 다리 \|  \| 50×50×690 ×4 \| \[example\.com\]\(https:\/\/example\.com\/leg\)/); assert.deepEqual(pr.checkBody('furniture', null, rec, body), []);
    assert.equal(pr.checkBody('furniture', null, { ...rec, apart: { ...rec.apart, parts: [{ ...rec.apart.parts[0], h: 40 }, rec.apart.parts[1]] } }, body).length, 1);
    assert.equal(pr.checkBody('furniture', { ...rec, detachable: false, apart: undefined }, rec, body.replace(/\| 분해 가능.*\n/, '')).length, 1);
    assert.equal((await call('submit_item', { kind: 'furniture', furniture: { ...f, apart: { ...apart, parts: [{ ...apart.parts[0], source: 'estimated' }] } }, checks, userApproved: true }).catch(() => ({ error: true }))).error, true);
    const out = JSON.parse((await call('check_fit', { vehicleId: 'tesla-model-3-2024', parts: [size], apartParts: apart.parts.map(({ quote, url, ...p }) => p) })).text);
    assert.deepEqual(out.apart['2열 접음'].blocked, []); assert.ok(out.apart['2열 접음'].verdict); assert.equal(out.results.length, 1);
  }));
});
test('분해 정보 없이 고쳐도 있던 분해 정보는 남는다', async () => {
  const { merge } = await import('../src/record.js'), old = { id: 'a', detachable: true, apart: { source: 'official', url: 'https://a.com', parts: [] } };
  assert.equal(merge('furniture', old, { id: 'a', detachable: false }).detachable, true); assert.equal(merge('furniture', { id: 'a', detachable: false }, { id: 'a', detachable: false }).detachable, false);
});

test('있는 차는 넣은 값만 고친다', () => {
  const old = { ...car, aliases: ['one'], dims: { floorWidth: { value: 990, tol: 15, source: 'measured', url: URL_ }, lengthUp: { value: 900, tol: 15, source: 'measured', url: URL_ } } };
  return withGitHub({ files: { 'data/vehicles/testcar-one-a1.json': old } }, log => use(ENV, async call => {
    await submit(call, car);
    const put = log.find(x => x.m === 'PUT'), rec = JSON.parse(Buffer.from(put.body.content, 'base64'));
    assert.equal(put.body.sha, 'old'); assert.equal(rec.dims.floorWidth.value, 1000); assert.equal(rec.dims.lengthUp.value, 900); assert.deepEqual(rec.aliases, ['one']);
    assert.match(log.find(x => x.p === '/pulls' && x.m === 'POST').body.body, /\| 990 \| 1000 \|/);
    log.length = 0;
    assert.match((await submit(call, { ...car, model: '투' })).text, /다른 항목/);
    assert.ok(!log.some(x => x.m === 'PUT'));
  }));
});

test('열린 PR이 있으면 의견으로 남기고, 너무 많으면 받지 않는다', async () => {
  const pr = ref => ({ number: 7, html_url: 'https://github.com/pr/7', head: { ref, repo: { full_name: 'Woollim/fit-my-trunk' } } });
  await withGitHub({ pulls: [pr('item/vehicles/testcar-one-a1')] }, log => use(ENV, async call => {
    assert.match((await submit(call, car)).text, /의견으로.*pr\/7/); assert.ok(!log.some(x => x.m === 'PUT'));
  }));
  await withGitHub({ pulls: [{ ...pr('item/vehicles/testcar-one-a1'), comments: 6 }] }, log => use(ENV, async call => {
    assert.match((await submit(call, car)).text, /의견이 많아/); assert.ok(!log.some(x => x.p.endsWith('/comments')));
  }));
  const past = (n, h) => Array.from({ length: n }, (_, i) => ({ ...pr('item/furniture/x' + i), closed: true, created_at: new Date(Date.now() - h * 36e5).toISOString() }));
  await withGitHub({ pulls: past(20, 1) }, log => use(ENV, async call => { assert.match((await submit(call, car)).text, /내일 다시/); assert.ok(!log.some(x => x.m === 'PUT')); }));
  await withGitHub({ pulls: past(20, 1).map(p => ({ ...p, head: { ...p.head, repo: { full_name: 'evil/fit-my-trunk' } } })) }, () => use(ENV, async call => assert.match((await submit(call, car)).text, /pr\/1/)));
  const many = []; await withGitHub({ pulls: many }, () => use({ ...ENV, MAX_DAILY: '3' }, async call => { // 한꺼번에 들어와도 하루 제한을 지킨다
    const r = await Promise.all(Array.from({ length: 9 }, (_, i) => submit(call, { ...car, id: 'testcar-n' + i, model: '원' + i }))); assert.equal(r.filter(x => !x.error).length, 3); assert.equal(many.length, 3);
    const over = await Promise.all(Array.from({ length: 12 }, (_, i) => submit(call, { ...car, id: 'testcar-m' + i, model: '투' + i }))); assert.ok(over.some(x => /몰려/.test(x.text)));
  }));
  await withGitHub({ pulls: past(20, 25) }, () => use(ENV, async call => assert.match((await submit(call, car)).text, /pr\/1/)));
  await withGitHub({ pulls: [pr('item/vehicles/other')] }, log => use({ ...ENV, MAX_OPEN_PRS: '1' }, async call => {
    assert.equal((await submit(call, car)).error, true); assert.ok(!log.some(x => x.m === 'PUT'));
  }));
});

test('잘못된 제출은 GitHub에 닿지 않는다', () => withGitHub({}, log => use(ENV, async call => {
  const dims = d => ({ ...car, dims: { floorWidth: { value: 1000, source: 'measured', url: URL_, ...d } } });
  const bad = [dims({ value: 100 }), dims({ url: undefined }), dims({ quote: undefined }), dims({ url: 'https://www.daangn.com/articles/1' }), dims({ url: 'http://a.com' }), { ...car, dims: {} }, { ...car, id: '../x' }, { ...car, model: '원 @someone' }, { ...car, maker: '테슬라', model: '모델 3', generation: '하이랜드' }];
  for (const v of bad) assert.equal((await submit(call, v)).error, true, JSON.stringify(v));
  const no = await call('submit_item', { kind: 'vehicles', vehicle: car, checks, userApproved: false }).catch(() => ({ error: true }));
  assert.equal(no.error, true);
  assert.equal(log.length, 0);
})));

test('설정 전에는 올렸다고 하지 않는다', () => withGitHub({}, async log => {
  await use({ GITHUB_REPO: 'a/b' }, async call => assert.match((await submit(call, car)).text, /아직 켜지지/));
  assert.equal(log.length, 0);
}));

test('PR 검사: 한 건만, 바뀐 치수마다 증적', () => {
  assert.deepEqual(pr.checkFiles(['app.js']), []);
  assert.deepEqual(pr.checkFiles(['data/vehicles/a.json']), []);
  assert.equal(pr.checkFiles(['data/vehicles/a.json', 'data/furniture/b.json']).length, 1);
  assert.equal(pr.checkFiles(['data/vehicles/a.json', 'app.js']).length, 1);
  const rec = { dims: { floorWidth: { value: 1000, tol: 20, source: 'measured', url: URL_ } } };
  const body = (v, u, q) => `## 치수와 증적\n\n| 항목 | 이전 | 새 값 | 오차 | 출처 | 그대로 |\n| --- | --- | --- | --- | --- | --- |\n| 바닥 폭 (바퀴집 사이) |  | ${v} | 20 | ${u} | ${q} |\n\n## 사진\n\n없음\n\n## 제출한 AI의 확인\n\n| 기준 | 할 것 | 결과 | 근거 |\n| --- | --- | --- | --- |\n${pr.CRITERIA.map(c => `| ${c} | x | 확인함 | 표에서 봄 |`).join('\n')}\n`;
  const n = (r, b, old = null) => pr.checkBody('vehicles', old, r, b).length;
  assert.equal(n(rec, body(1000, URL_, 'Width 100cm')), 0);
  assert.equal(n(rec, body(1000, URL_, 'Width 100cm').replace(/\n/g, '\r\n')), 0);
  assert.equal(n(rec, body(990, URL_, 'Width 100cm')), 1); assert.equal(n(rec, body(1000, '', 'Width 100cm')), 1); assert.equal(n(rec, body(1000, URL_, '')), 1);
  assert.equal(n(rec, template('vehicle')), 6); assert.equal(n(rec, body(1, '', ''), rec), 0);
  const ok = body(1000, URL_, 'Width 100cm'); assert.equal(n(rec, ok.replace('확인함', '아마도')), 1); assert.equal(n(rec, ok.replace('표에서 봄', '')), 1); assert.equal(n(rec, ok.replace('확인함', '확인 못 함')), 0);
  const mine = { dims: { floorWidth: { value: 1000, tol: 10, source: 'user' } } }, b = body(1000, '직접 잼', '바퀴집 사이를 줄자로');
  assert.equal(n(mine, b), 1); const shot = b.replace('없음', '![](https://github.com/user-attachments/assets/1)');
  assert.equal(n(mine, shot), 1); assert.equal(n(mine, shot.replace('assets/1)', 'assets/1)\n' + pr.PERMIT)), 0);
  assert.equal(n(rec, ok.replace('없음', '![](https://example.com/a.jpg)')), 1); assert.equal(n(rec, ok.replace('없음', '<img src="https://example.com/a.jpg">')), 1);
  assert.ok(template('vehicle').includes(pr.PERMIT));
  const up = 'https://github.com/user-attachments/assets/1', add = x => ok.replace('없음', x);
  for (const x of ['<img src = "https://e.com/a.jpg">', '<img alt=">" src="https://e.com/a.jpg">', '![a [b]](https://e.com/a.jpg)', '![foo]\n\n[foo]: https://e.com/a.jpg', '<picture><source srcset="https://e.com/a.jpg"></picture>', '`<!--` ![](https://e.com/a.jpg) `-->`']) assert.equal(n(rec, add(x)), 1, x);
  assert.equal(n(rec, add(`<img width="10" height="20" alt="image" src="${up}" />\n\n${pr.PERMIT}`)), 0); assert.ok(n(rec, ok + `\n![](${up})\n`) > 0); assert.equal(n(rec, add(up)), 1);
  assert.equal(n({ dims: { floorWidth: { value: 1000, tol: 60, source: 'estimated' } } }, b), 1);
});

test('한 요청에 호출을 많이 묶으면 처리하지 않는다', async () => {
  const send = n => handle(new Request('https://w.test/mcp', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' }, body: JSON.stringify(Array.from({ length: n }, (_, id) => ({ jsonrpc: '2.0', id, method: 'tools/call', params: { name: 'find_item', arguments: { kind: 'vehicles', query: '쏘렌토' } } }))) }), ENV);
  assert.equal((await send(6)).status, 400); const ok = await send(2); assert.equal(ok.status, 200); await ok.text();
});
test('연락처가 든 제출은 올리지 않는다', () => withGitHub({}, log => use(ENV, async call => {
  for (const x of [{ note: '문의 010-1234-5678' }, { dims: { floorWidth: { ...car.dims.floorWidth, quote: 'kim@example.com 100cm' } } }]) { const r = await submit(call, { ...car, ...x }); assert.ok(r.error); assert.match(r.text, /전화번호/); }
  assert.equal(log.length, 0);
})));
