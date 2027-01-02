// 픽업 적재함. 지붕이 없고 뒷문이 아래로 열리는 차의 판정, 여유, 싣는 순서, 기록 검사를 본다
const test = require('node:test'), assert = require('node:assert/strict');
for (const f of ['carmodel', 'shape', 'items', 'fit', 'clearance', 'loadplan']) require(`../js/${f === 'clearance' ? 'app' : 'core'}/${f}.js`);
const d = (value, tol = 10) => ({ value, tol, source: 'measured', url: 'https://example.com/a' });
const rec = { id: 'test-pickup', maker: '시험', model: '픽업', generation: '(2025~)', bodyType: 'pickup', foldType: 'full', dims: { floorWidth: d(1180), openingWidth: d(1380), ceilingHeight: d(540), lengthUp: d(1500), lengthFolded: d(2000), sillAboveGround: d(830) } };
const car = CarModel.complete(rec), judge = (size, mode, opt) => Fit.judge(car, size, mode, opt), end = o => o.pose.path[o.pose.path.length - 1];

test('뒷문을 닫으면 적재함 길이까지, 열면 뒷문 끝까지 실린다', () => {
  assert.equal(judge([800, 1400, 500], 'up').status, 'ok');
  assert.equal(judge([1900, 1100, 1900], 'up').status, 'no'); assert.equal(judge([1900, 1100, 1900], 'folded').status, 'ok');
  const no = judge([2300, 1100, 1600], 'folded'); assert.equal(no.status, 'ok'); assert.equal(no.options[0].h, 2300); // 세우면 높이는 막지 않는다
  assert.deepEqual([judge([2300, 1100, 2300], 'folded').status, judge([2300, 1100, 2300], 'folded').reason], ['no', 'length']);
  assert.deepEqual([judge([1600, 1600, 1600], 'folded').status, judge([1600, 1600, 1600], 'folded').reason], ['no', 'opening']);
  assert.equal(judge([1495, 1100, 1900], 'up', { upright: true }).status, 'tight'); // 오차 안쪽
});
test('바퀴집 사이보다 넓으면 걸쳐 놓는 것으로 보고 확실하다고 하지 않는다', () => {
  const r = judge([1300, 1300, 1300], 'up'), o = r.options[0]; assert.equal(r.status, 'tight'); assert.equal(o.pose.raised, true); assert.ok(end(o).z > 650);
  const m = Fit.details(car, 'up', o).list.map(x => x.id); assert.ok(!m.includes('floorW') && m.includes('openW') && !m.includes('height'));
});
test('길고 얇은 짐은 바닥에서 비스듬히 틀고, 기울이지는 않는다', () => {
  const r = judge([100, 1650, 1650], 'up', { upright: true }), o = r.options[0]; assert.notEqual(r.status, 'no'); assert.ok(o.pose.yaw > 0 && o.pose.L <= 1500);
  for (const mode of ['up', 'folded']) for (const size of [[800, 480, 1230], [100, 1650, 1650], [1300, 1300, 1300]]) for (const x of judge(size, mode).options) if (x.pose) assert.ok(x.pose.path.every(p => p.a === 0));
});
test('싣는 길이 바닥과 앞벽을 파고들지 않고 정한 길이 안에서 끝난다', () => {
  for (const mode of ['up', 'folded']) for (const size of [[800, 480, 1230], [1900, 600, 900], [1300, 1300, 1300]]) for (const o of judge(size, mode).options) {
    if (!o.pose) continue; const sp = Fit.space(car, mode, o.k), x = end(o).x; assert.ok(x + o.pose.L / 2 <= sp.L0 + .01 && x - o.pose.L / 2 >= sp.L0 - sp.L - .01);
    for (const p of o.pose.path) { const r = Fit.interval(sp, Fit.boxAt(o.pose.L, o.pose.H, 0), p.x); assert.ok(r && p.z >= r[0] - .01); }
  }
});
test('남는 공간은 좌우와 앞뒤이고, 옆벽 위로 올라온 높이를 알려 준다', () => {
  const o = judge([800, 480, 1230], 'up').options[0], c = Clearance.final(Fit.space(car, 'up', 0), o); assert.deepEqual([c.left, c.along, c.over], [190, 270, -60]);
});
test('뒷문을 연 채 싣는 계획에는 문을 닫는 단계가 없다', () => {
  const ids = (mode, keep) => LoadPlan.make(judge([800, 480, 1230], mode).options[0], { keep }).steps.map(s => s.id); assert.ok(ids('up', false).includes('shut')); assert.ok(!ids('folded', true).includes('shut'));
  const plan = LoadPlan.make(judge([800, 480, 1230], 'folded').options[0], { keep: true }); assert.equal(LoadPlan.at(plan, plan.done).gate, 1);
});
test('빈 치수는 픽업 평균으로 채우고, 재 볼 치수도 적재함 항목에서 고른다', () => {
  const v = CarModel.complete({ ...rec, dims: { floorWidth: d(1180) } }); assert.deepEqual(Object.keys(v.dims).sort(), Object.keys(CarModel.dimsOf('pickup')).sort()); assert.equal(v.dims.lengthUp.source, 'estimated');
  const remake = (k, value) => CarModel.complete({ ...rec, dims: { ...rec.dims, [k]: { value, tol: 5, source: 'user' } } }); assert.deepEqual(Fit.deciding(car, remake, [1000, 1495, 2200], 'up', { upright: true }), ['lengthUp']);
});
test('기록 검사는 픽업에 트렁크 항목을 받지 않고, 분해한 부품도 판정한다', () => {
  assert.deepEqual(Items.check('vehicles', rec, []), []); assert.ok(Items.check('vehicles', { ...rec, dims: { ...rec.dims, rake: d(200) } }, []).some(m => /rake/.test(m)));
  assert.equal(Fit.judgeParts(car, [{ w: 1900, d: 800, h: 30, count: 3, source: 'official' }], 'folded').status, 'ok');
  const r = CarModel.fromSearch({ ...rec, dims: { ...rec.dims, rake: d(200) } }); assert.ok(!r.rec.dims.rake && r.rec.dims.lengthUp);
});
test('PR의 증적 표는 적재함 이름으로 읽는다', () => {
  const { checkBody } = require('../scripts/check-pr.js'), one = { ...rec, dims: { floorWidth: d(1180) } }, body = n => `## 치수와 증적\n\n| 항목 | 이전 | 새 값 | 오차 | 출처 | 자료에 적힌 그대로 |\n| --- | --- | --- | --- | --- | --- |\n| ${n} |  | 1180 | 10 | https://example.com/a | 1,180 mm |\n`;
  const bad = n => checkBody('vehicles', null, one, body(n)).filter(m => /줄이 없음/.test(m)); assert.equal(bad('바퀴집 사이 폭').length, 0); assert.equal(bad('바닥 폭 (바퀴집 사이)').length, 1);
});
test('무료 AI는 바퀴집 사이라고 적힌 폭만 쓴다', async () => {
  const { grounded } = await import('../api/_car.mjs'), run = text => grounded({ maker: '기아', model: '타스만', generation: '(2025~)', bodyType: 'pickup', aliases: ['Tasman'], dims: { floorWidth: { value: 1186, url: '1', quote: text } } }, [{ url: 'https://a.example/x', title: '기아 타스만 적재함 크기', text }], '', (u, p) => p[0]).dims.floorWidth;
  assert.ok(run('적재함 휠하우스 사이 폭 1,186mm')); assert.ok(!run('적재함 폭 1,186mm'));
});
test('연결 서버가 만드는 PR 본문도 적재함 이름을 쓰고 검사를 통과한다', async () => {
  const { toRecord, evidence, describe } = await import('../worker/src/record.js'), { checkBody } = require('../scripts/check-pr.js'), dims = Object.fromEntries(Object.entries(rec.dims).map(([k, x]) => [k, { ...x, quote: `${x.value} mm` }])), input = { ...rec, dims }, r = toRecord('vehicles', input);
  const ok = { result: '확인함', why: '페이지를 봤다' }, pr = describe('vehicles', null, r, { ...evidence('vehicles', input), checks: { source: ok, target: ok, method: ok, estimate: ok, privacy: ok } }); assert.match(JSON.stringify(pr), /적재함 깊이/); assert.deepEqual(checkBody('vehicles', null, r, pr.body || String(pr)), []);
});
