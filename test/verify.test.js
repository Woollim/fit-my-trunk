const test = require('node:test'), assert = require('node:assert/strict');
const { toText, hasQuote, isPublic, trim, collect, get, robotsAllow } = require('../verify/evidence.js');
const { build } = require('../verify/collect.js');
const { decide, canMerge, comment, plain } = require('../verify/report.js');

const { CRITERIA } = require('../scripts/check-pr.js');
const URL_ = 'https://ridc.org.uk/x', L = { openingWidth: '입구 폭', openingHeight: '입구 높이' };
const dim = value => ({ value, tol: 20, source: 'measured', url: URL_ });
const record = { id: 'testcar-one-a1', maker: '시험차', model: '원', generation: 'A1', bodyType: 'suv', foldType: 'full', aliases: [], dims: { openingWidth: dim(1000), openingHeight: dim(700) } };
const body = `## 차\n\n## 치수와 증적\n\n| 항목 | 이전 | 새 값 | 오차 | 출처 | 그대로 |\n| --- | --- | --- | --- | --- | --- |\n| ${L.openingWidth} |  | 1000 | 20 | [r](${URL_}) | \`Boot width 100cm\` |\n| ${L.openingHeight} |  | 700 | 20 | [r](${URL_}) | \`Boot height 70cm\` |\n\n## 사진\n\n없음\n\n## 제출한 AI의 확인\n\n| 기준 | 확인할 것 | 결과 | 근거 |\n| --- | --- | --- | --- |\n${CRITERIA.map(c => `| ${c} | x | 확인함 | 페이지를 열어 봤어요 |`).join('\n')}\n`;
const pr = { number: 5, head: { sha: 'abc1234def' }, labels: [], body };
const file = [{ filename: 'data/vehicles/testcar-one-a1.json', status: 'added' }];
const page = html => async url => ({ url, type: 'text/html; charset=utf-8', body: Buffer.from(html) });
const good = page('<title>시험차 원 A1</title><table><tr><td>Boot width</td><td>100cm</td></tr><tr><td>Boot height</td><td>70cm</td></tr></table>');
const make = (o = {}, f = good) => build({ pr, files: file, record, old: null, others: [], ...o }, f);
const V = (verdict = 'pass') => ({ verdict, reason: '확인' });
const ai = (o = {}) => ({ source: V(), target: V(), method: V(), privacy: V(), items: Object.values(L).map(label => ({ label, found: 'x', ok: true })), ...o });

test('내부 주소와 https가 아닌 주소는 열지 않는다', async () => {
  for (const ip of ['127.0.0.1', '10.1.1.1', '169.254.169.254', '192.168.0.1', '172.20.0.1', '100.64.0.1', '0.0.0.0', '::1', 'fd00::1', 'fe80::1', '::ffff:127.0.0.1', '2002:7f00:1::']) assert.equal(isPublic(ip), false, ip);
  assert.equal(isPublic('8.8.8.8'), true); assert.equal(isPublic('2606:4700::1111'), true);
  for (const u of ['http://example.com', 'https://127.0.0.1/', 'https://[::1]/', 'https://localhost/', 'https://a:b@example.com', 'https://example.com:8443/', 'file:///etc/passwd']) await assert.rejects(get(u), undefined, u);
});
test('robots.txt가 막은 주소는 열지 않는다', () => {
  const t = 'User-agent: *\nDisallow: /private\nAllow: /private/ok\nDisallow: /*.pdf$\n\nUser-agent: other\nDisallow: /';
  for (const [p, ok] of [['/a', true], ['/private/x', false], ['/private/ok/1', true], ['/d/a.pdf', false], ['/d/a.pdf?x', true]]) assert.equal(robotsAllow(t, p), ok, p);
  assert.equal(robotsAllow('User-agent: fit-my-trunk-verify\nDisallow: /\n\nUser-agent: *\nAllow: /', '/a'), false);
  assert.equal(robotsAllow('User-agent: *\nDisallow:', '/a'), true); assert.equal(robotsAllow('', '/a'), true);
});
test('다음 작업에는 자료 본문을 넘기지 않고, 항목 이름은 표의 것만 받는다', async () => {
  const { facts, schema } = require('../verify/judge.js'), i = await make();
  assert.deepEqual(facts(i.evidence[0]), { url: URL_, ok: true, missing: [] });
  assert.deepEqual(schema(i).properties.items.items.properties.label.enum, Object.values(L));
  const later = await make({}, null); assert.equal(later.evidence, null); assert.equal(later.want[0].quotes.length, 2); assert.equal(decide(later, ai()).final, 'check');
});
test('페이지를 글로 바꾸고 원문을 찾는다', async () => {
  const t = toText('<script>x</script><td>Boot&nbsp;width</td><td>104 cm</td>'); assert.ok(!t.includes('x<')); assert.ok(hasQuote(t, 'Boot width: 104cm')); assert.ok(!hasQuote(t, 'Boot width 105cm'));
  const long = 'a'.repeat(60000) + ' 폭 1234mm ' + 'b'.repeat(60000); assert.ok(trim(long, ['폭 1234mm']).includes('1234mm')); assert.ok(trim(long, []).length < 50000);
  assert.equal((await collect('https://a.com', [], async () => { throw new Error('응답 403'); })).ok, false);
});
test('모두 맞는 새 데이터만 자동으로 합친다', async () => {
  const input = await make(); assert.deepEqual(input.rules, []); assert.deepEqual(input.evidence[0].missing, []);
  const d = decide(input, ai()); assert.equal(d.final, 'pass');
  const own = { author_association: 'OWNER' }; assert.equal(canMerge(input, d, true, own), true); assert.equal(canMerge(input, d, false, own), false);
  for (const a of ['NONE', 'CONTRIBUTOR', 'FIRST_TIME_CONTRIBUTOR', 'FIRST_TIMER', undefined]) assert.equal(canMerge(input, d, true, { author_association: a }), false, a); // 외부인과 봇
  const old = { ...record, dims: { ...record.dims, openingWidth: dim(990) } }, edit = await make({ old, files: [{ ...file[0], status: 'modified' }] });
  const e = decide(edit, ai({ items: ai().items })); assert.equal(e.final, 'pass'); assert.equal(canMerge(edit, e, true, own), false);
});
test('AI가 통과라고 해도 프로그램이 본 사실은 뒤집지 못한다', async () => {
  const f = async (o, fetcher, a = ai()) => decide(await make(o, fetcher), a).final;
  assert.equal(await f({}, async () => { throw new Error('응답 404'); }), 'check');
  assert.equal(await f({}, page('<p>' + '이 페이지에는 다른 숫자만 있어요. '.repeat(5) + '</p>')), 'check');
  const { openingHeight, ...rest } = record.dims; assert.equal(await f({ record: { ...record, dims: rest } }), 'check');
  const mine = { ...record, dims: { ...record.dims, rake: { value: 200, tol: 10, source: 'user' } } }, b = body.replace('\n\n## 사진\n\n없음', '\n| 입구 기울기 |  | 200 | 10 | 직접 잼 | 줄자로 |\n\n## 사진\n\nhttps://example.com/a.jpg');
  assert.equal(await f({ record: mine, pr: { ...pr, body: b } }, good, ai({ items: [...ai().items, { label: '입구 기울기', found: 'x', ok: true }] })), 'check');
  assert.equal(await f({ pr: { ...pr, body: body.replace('확인함', '확인 못 함') } }), 'check');
  assert.equal(await f({}, good, ai({ items: [] })), 'check'); assert.equal(await f({}, good, ai({ target: V('reject') })), 'reject');
  const many = n => Array.from({ length: n }, (_, i) => ({ ...record, id: 'x' + i, model: 'm' + i })); assert.equal(await f({ others: many(30) }), 'check'); assert.equal(await f({ others: many(29) }), 'pass');
  for (const u of ['https://m.ridc.org.uk/x', 'https://ridc.org.uk./x', 'https://web.archive.org/web/2020/https://ridc.org.uk/x', 'https://web.archive.org/web/https://ridc.org.uk/x', 'https://WEB.archive.org/web/2020/ridc.org.uk/x']) { const i = await make({ others: many(30), pr: { ...pr, body: body.replaceAll(URL_, u) }, record: { ...record, dims: Object.fromEntries(Object.entries(record.dims).map(([k, d]) => [k, { ...d, url: u }])) } }); assert.deepEqual([i.rules, i.crowded], [[], ['ridc.org.uk']], u); }
  const gone = await make({ pr: { ...pr, body: body.replace(`20 | [r](${URL_})`, `20 ${URL_} | `) } }); assert.equal(gone.rules.length, 1);
  const two = await make({ pr: { ...pr, body: body.replaceAll(`[r](${URL_})`, `https://other.com/p ${URL_}`) } }); assert.deepEqual(two.want.map(w => w.url), [URL_]);
  for (const bad of [null, { error: true }, {}, ai({ source: { verdict: '통과' } }), ai({ privacy: undefined })]) assert.equal(await f({}, good, bad), 'check');
});
test('규칙에 걸리면 증적을 열지 않고 반려한다', async () => {
  const never = async () => assert.fail('열면 안 됨');
  const f = async o => { const i = await make(o, never); assert.ok(i.rules.length || i.skip); return decide(i, ai()); };
  assert.equal((await f({ files: [...file, { filename: 'verify/PROMPT.md', status: 'modified' }] })).final, 'reject');
  assert.equal((await f({ files: [{ filename: 'data/vehicles/../x.json', status: 'added' }] })).final, 'reject');
  assert.equal((await f({ files: [{ ...file[0], status: 'removed' }] })).final, 'reject');
  assert.equal((await f({ record: null })).final, 'reject');
  assert.equal((await f({ record: { ...record, dims: { openingWidth: dim(10) } } })).final, 'reject');
  assert.equal((await f({ pr: { ...pr, body: '' } })).final, 'reject');
  assert.equal((await f({ others: [{ ...record, id: 'other' }] })).final, 'reject');
  assert.equal((await f({ pr: { ...pr, labels: [{ name: '데이터 일괄 수정' }] } })).final, 'check');
});
test('의견에는 멘션이나 링크, 그림이 들어가지 않는다', async () => {
  const input = await make(), d = decide(input, ai({ source: { verdict: 'check', reason: '@someone ![](https://evil.com/x) <img src=x> | 표' } }));
  const c = comment(input, d, false); assert.ok(!/@someone|evil|<img|!\[/.test(c)); assert.match(c, /확인 필요/); assert.equal(plain('a|b'), 'a b');
});
test('시험 문제 27건은 규칙 검사를 지나 AI까지 간다', async () => {
  const { CASES, input } = require('../verify/trial.js');
  assert.equal(CASES.length, 27); assert.equal(CASES.filter(c => c[0]).length, 12);
  for (const [, name, c] of CASES) { const i = await input(c); assert.deepEqual([i.rules, i.skip, i.evidence.flatMap(e => e.missing)], [[], '', []], name); }
});
test('분해 부품의 출처도 열어 보고, 증적이 빠지면 막는다', async () => {
  const { CASES, input } = require('../verify/trial.js'), c = CASES.find(x => x[1] === '분해 부품')[2];
  const i = await input(c); assert.deepEqual(i.rules, []); assert.deepEqual(i.rows.map(r => r.label), ['전체', '분해 가능', '분해: 상판', '분해: 다리']); assert.deepEqual(i.evidence[0].missing, []);
  const parts = c.record.apart.parts.map((p, n) => n ? { ...p, url: 'https://namugyeol.example/leg' } : p), row = c.body.split('\n').find(l => l.startsWith('| 분해: 다리'));
  const o = await input({ ...c, record: { ...c.record, apart: { ...c.record.apart, parts } }, body: c.body.replace(row, row.replace(c.record.url, 'https://namugyeol.example/leg')) });
  assert.deepEqual(o.want.map(w => w.url), [c.record.url, 'https://namugyeol.example/leg']);
  assert.ok((await input({ ...c, body: c.body.replace(row, '') })).rules.length);
  // 표의 머리 자리에 숨긴 줄, 겹친 줄, 분해 줄로 보이는 부품 이름은 받지 않는다
  const L = c.body.split('\n'), h = L.findIndex(l => l.startsWith('| 부품')), bad = b => input({ ...c, body: b }).then(r => r.rules.length > 0);
  assert.ok(await bad([...L.slice(0, h), row, ...L.slice(h + 1).filter(l => l !== row)].join('\n'))); assert.ok(await bad(c.body.replace(row, row + '\n' + row)));
  for (const over of [{ parts: [{ ...c.record.parts[0], name: '분해: 상판' }] }, { parts: [null] }, { parts: [{ ...c.record.parts[0], w: '1200' }] }, { apart: { ...c.record.apart, url: [c.record.url] } }, { apart: { ...c.record.apart, tools: '문의 010 1234 5678' } }, { apart: [] }]) assert.ok((await input({ ...c, record: { ...c.record, ...over } })).rules.length, JSON.stringify(over));
});
