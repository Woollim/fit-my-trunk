// 새로 조사한 가구를 PR로 올리는 길(api/save.mjs): 서버가 만든 것만 받고, 이용자가 적은 글은 넣지 않는지 본다
const test = require('node:test'), assert = require('node:assert/strict'), { generateKeyPairSync } = require('crypto');
const env = { GITHUB_APP_ID: '1', GITHUB_INSTALLATION_ID: '2', GITHUB_PRIVATE_KEY: generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey.export({ type: 'pkcs1', format: 'pem' }) }, NOW = Date.now(), U = 'https://www.example-furniture.co.kr/p/1';
const text = '나무결 오름책장 NB-100 5단 책장\n크기 800 x 300 x 1990mm\n조립식 가구입니다.\n선반 764 x 280 x 18mm';
const item = { id: 'x', name: '오름책장 5단', brand: '나무결', model: 'NB-100', aliases: ['오름책장', '김철수 010-1234-5678'], url: U, keepUpright: false, quote: '크기 800 x 300 x 1990mm', parts: [{ name: '본체', w: 800, d: 300, h: 1990 }], shape: { type: 'shelf', front: ['O'], source: 'photo' },
  apart: { source: 'official', url: U, tools: '', quote: '조립식 가구입니다', parts: [{ name: '선반', w: 764, d: 280, h: 18, count: 5, source: 'official', url: U, quote: '764 x 280 x 18mm' }] } };
const mod = () => import('../api/save.mjs'), post = (body, h = {}, method = 'POST') => new Request('https://fit.test/api/save', { method, headers: { 'sec-fetch-site': 'same-origin', 'x-real-ip': String(Math.random()), ...h }, ...(method === 'POST' && { body }) });

test('찾은 가구를 저장소 기록으로 바꾸고, 이용자가 적은 말은 넣지 않는다', async () => {
  const { pack, unpack } = await mod(), o = unpack(pack(item, text, '나무결 오름책장 김철수 010-1234-5678', 'glm', env), env);
  assert.match(o.rec.id, /^nb-100-[0-9a-f]{6}-800x300x1990$/); assert.deepEqual(o.rec.aliases, ['오름책장']); assert.ok(!JSON.stringify(o).includes('김철수')); assert.ok(!('save' in o.rec)); assert.equal(o.rec.apart.parts.length, 1); assert.equal(o.rec.shape.type, 'shelf');
  assert.equal(unpack(pack({ ...item, name: '김철수 오름책장' }, text, '김철수 오름책장', 'glm', env), env).rec.name, '오름책장');
  const part = unpack(pack({ ...item, apart: { ...item.apart, parts: [{ ...item.apart.parts[0], source: 'estimated', quote: undefined }] } }, text, '', 'glm', env), env); assert.deepEqual(part.rec.apart.parts, []); // 추정한 부품은 저장하지 않는다
  for (const bad of [{ ...item, url: 'https://m.blog.naver.com/a/1' }, { ...item, url: 'https://www.youtube.com/watch?v=1' }, { ...item, quote: '' }, { ...item, existing: true }, { ...item, model: '<b>x</b>' }]) assert.equal(pack(bad, text, '', 'glm', env), null);
  assert.equal(pack({ ...item, brand: '김철수' }, text, '김철수', 'glm', env), null); assert.equal(pack(item, text, '', 'glm', {}), null); assert.equal(pack(item, text, '', 'glm', { ...env, GITHUB_PRIVATE_KEY: 'PASTE_KEY_HERE' }), null);
});
test('연락처나 이용자가 적은 말이 남으면 올리지 않는다', async () => {
  const { pack, unpack } = await mod(), none = (o, t = text, q = '책장 김철수') => assert.equal(pack({ ...item, ...o }, t, q, 'glm', env), null);
  none({ url: U + '?userId=1' }); none({ url: U + '?m=kim@example.com' }); none({ parts: [{ ...item.parts[0], name: '김철수' }] }); none({ name: 'https://a.com/1' }, text + 'https://a.com/1'); none({ quote: '문의 010-1234-5678 800 x 300 x 1990mm' }); none({ quote: 'x'.repeat(201) });
  for (const n of ['0507-1234-5678', '1588-1234', '(02) 123-4567', '+82 10-1234-5678', '010 - 1234 - 5678', '01012345678']) none({ quote: '800 x 300 x 1990mm ' + n });
  assert.ok(pack({ ...item, quote: '1600 x 1500 x 1990mm' }, text, '', 'glm', env));
  const o = unpack(pack({ ...item, apart: { ...item.apart, quote: '조립 문의 010-1234-5678' }, aliases: '오름' }, text, '', 'glm', env), env); assert.equal(o.rec.apart, undefined); assert.equal(o.rec.detachable, false); assert.deepEqual(o.rec.aliases || [], []);
  const k = unpack(pack({ ...item, id: 'kim-chulsoo', model: '오름책장' }, text, 'kim-chulsoo 책장', 'glm', env), env); assert.match(k.rec.id, /^[0-9a-f]{6}-800x300x1990$/);
});
test('서버가 서명한 것만 사흘 동안 받는다', async () => {
  const { pack, handle } = await mod(), t = pack(item, text, '', 'glm', env, NOW), seen = [], put = async o => { seen.push(o.rec.id); return { url: 'https://github.com/x/pull/1' }; };
  const ok = await handle(post(t), env, NOW, put); assert.deepEqual(await ok.json(), { saved: true, url: 'https://github.com/x/pull/1' });
  const [b, m] = t.split('.'), forged = Buffer.from(Buffer.from(b, 'base64url').toString().replace('800', '900')).toString('base64url') + '.' + m;
  for (const [r, s, at] of [[post(forged), 400], [post('a.b'), 400], [post(''), 400], [post('x'.repeat(20000)), 400], [post(t), 400, NOW + 4 * 864e5], [post(t, { 'sec-fetch-site': 'cross-site' }), 403], [post('', {}, 'GET'), 405]]) assert.equal((await handle(r, env, at || NOW, put)).status, s);
  assert.equal((await handle(post(t), {}, NOW, put)).status, 503); assert.equal(seen.length, 1);
  let last; for (let i = 0; i < 6; i++) last = await handle(post(t, { 'x-real-ip': 'same' }), env, NOW, put); assert.equal(last.status, 429);
});
test('PR을 한 번만 올리고, 본문에 무엇이 조사했는지 적는다', async () => {
  const { pack, unpack, save } = await mod(), o = unpack(pack(item, text, '', 'glm-4.7-flash', env), env), real = globalThis.fetch, calls = []; let was = [];
  globalThis.fetch = async (u, q) => { const p = new URL(u).pathname + new URL(u).search; calls.push([q.method, p, q.body && JSON.parse(q.body)]);
    if (p.includes('access_tokens')) return Response.json({ token: 't' }); if (p.includes('/contents/') && q.method === 'GET') return Response.json({}, { status: 404 }); if (p.includes('state=all&head=')) return Response.json(was); if (p.includes('/pulls?')) return Response.json([]); if (p.includes('/git/ref/')) return Response.json({ object: { sha: 's' } }); if (p.endsWith('/pulls')) return Response.json({ html_url: 'https://github.com/x/pull/9', number: 9 }); return Response.json({}); };
  try {
    assert.equal((await save(o, env)).url, 'https://github.com/x/pull/9'); const pr = calls.find(c => c[0] === 'POST' && c[1].endsWith('/pulls'))[2];
    assert.match(pr.title, /^가구 추가: 나무결/); assert.match(pr.body, /사이트의 무료 AI/); assert.match(pr.body, /glm-4\.7-flash/); assert.match(pr.body, /크기 800 x 300 x 1990mm/); assert.doesNotMatch(pr.body, /연결 서버|자기 AI/);
    was = [{ html_url: 'https://github.com/x/pull/9', state: 'closed' }]; calls.length = 0; assert.equal((await save(o, env)).same, true); assert.ok(calls.filter(c => c[0] !== 'GET').every(c => c[1].includes('access_tokens')));
  } finally { globalThis.fetch = real; }
  const { excerptQuote } = await import('../api/find.mjs'); assert.equal(excerptQuote([1600, 600, 740], '제품 정보\n너비: 160 cm, 깊이: 60 cm, 높이: 74 cm 색상 화이트'), '너비: 160 cm, 깊이: 60 cm, 높이: 74 cm');
});
test('조사한 가구가 이미 있으면 저장된 기록을 알아본다', async () => {
  const { known } = await import('../api/find.mjs'), at = (model, name, w, d, h, brand = /DSAD/.test(model) ? '데스커' : '이케아') => (known({ brand, model, name, parts: [{ w, d, h }] }) || {}).id;
  assert.equal(at('MALM (6 drawers)', '이케아 말름 6칸 서랍장', 800, 480, 1230), 'ikea-malm-chest-6'); assert.equal(at('KALLAX', '칼락스 선반', 770, 390, 1470), 'ikea-kallax-2x4'); assert.equal(at('DSAD112M', '책상', 1200, 700, 720), 'desker-dsad112m');
  assert.equal(at('MALM', '말름', 800, 480, 1230, '이케아(IKEA)'), 'ikea-malm-chest-6'); assert.equal(at('MALM', '말름', 800, 480, 780), undefined); assert.equal(at('NB-1', '다른 책상', 1200, 700, 720), undefined);
  for (const a of [['원목', '원목 보조테이블', 550, 550, 450, '한샘'], ['P1', '하부가림판 책상', 1200, 700, 720, '퍼시스'], ['L1', '라운지 암체어', 680, 830, 1000, '시디즈'], ['LACKA', '보조테이블', 550, 550, 450, 'IKEA']]) assert.equal(at(...a), undefined, a[1]);
});
