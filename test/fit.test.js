// 판정을 따로 검산한다. fit.js의 space와 interval을 쓰지 않고, 기록의 치수로 만든 차 안에 실제 상자를 놓아 파고든 깊이를 잰다
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
require('../js/core/carmodel.js'); require('../js/core/fit.js');
const car = id => CarModel.complete(JSON.parse(fs.readFileSync(path.join(__dirname, '../data/vehicles', id + '.json'), 'utf8')));
const fits = s => s === 'ok' || s === 'tight';

function dig(v, mode, o) { // 판정이 찾은 길의 모든 자리에서 가장 깊이 파고든 길이(mm)와 그곳
  const g = n => v.dims[n].value + o.k * v.dims[n].tol, cut = o.k ? 10 : 0, fold = mode === 'folded', p = o.pose, sill = v.dims.sillAboveFloor.value, rake = v.dims.rake.value, L0 = g('lengthUp'), L = fold ? g('lengthFolded') : L0, step = fold ? v.dims.stepHeight.value : 0;
  const top = sill + g('openingHeight'), H = g('ceilingHeight'), pass = step + g('passHeight'), ow = g('openingWidth') / 2, fw = g('floorWidth') / 2, pw = g('passWidth') / 2, pts = [], N = 10, turn = (a, b, t) => [a * Math.cos(t) - b * Math.sin(t), a * Math.sin(t) + b * Math.cos(t)];
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) for (const s of [-.5, .5]) { const a = i / N - .5, b = j / N - .5; for (const [l, w, h] of [[a, b, s], [a, s, b], [s, a, b]]) { let x = l * (o.l - cut), y = w * (o.w - cut), z = h * (o.h - cut); [y, z] = turn(y, z, p.roll); [x, y] = turn(x, y, p.yaw); pts.push([x, y, z]); } }
  let deep = 0, where = ''; const hit = (n, d) => { if (d > deep) { deep = d; where = n; } };
  p.path.forEach((q, i) => { for (const [x0, y0, z0] of pts) {
    const [dx, dz] = turn(x0, z0, q.a), x = q.x + dx, z = q.z + dz, y = Math.abs(y0);
    if (x > -180 && x < 0) hit('턱', Math.min(sill - z, x + 180, -x)); if (x > 0) hit('바닥', -z); if (fold && x > L0 && x < L) hit('접은 등받이', Math.min(step - z, x - L0)); hit('앞쪽', x - L);
    if (x > rake && x < rake + 60) hit('입구 윗변', Math.min(z - top, x - rake)); if (x > rake + 60 && x < L0) hit('천장', Math.min(z - H, x - rake - 60)); if (fold && x > L0 - 150 && x < L0 + 80) hit('2열 위', Math.min(z - pass, x - L0 + 150));
    if (x >= 0 && x <= rake) hit('입구 폭', y - ow); if (x >= 0) hit('바닥 폭', y - fw); if (fold && x > L0) hit('통로 폭', Math.min(y - pw, x - L0)); if (i === p.path.length - 1) hit('문', -x);
  } });
  return [deep, where];
}
test('들어간다고 한 자세는 차 안쪽 어디도 파고들지 않는다', () => {
  let n = 0, rnd = 7; const R = () => (rnd = (rnd * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (const id of ['mercedes-e-class-w214', 'kia-k8', 'hyundai-i30-pd', 'kia-stonic', 'kia-carnival-ka4', 'kia-sorento-mq4', 'polestar-2']) { const v = car(id), d = v.dims;
    for (let i = 0; i < 12; i++) { const mode = i % 3 ? 'folded' : 'up', size = [d.floorWidth.value - R() * 250, 200 + R() * (d.lengthUp.value - 150), 200 + R() * (d.ceilingHeight.value - 150)].map(Math.round);
      for (const o of Fit.judge(v, size, mode, {}).options) if (o.pose) { n++; const [deep, where] = dig(v, mode, o); assert.ok(deep <= 9, `${id} ${size} ${mode}: ${where} ${Math.round(deep)}mm`); } } }
  assert.ok(n > 60, String(n));
});
test('트렁크 천장보다 큰 짐은 입구 윗변이 더 높아도 들어간다고 하지 않는다', () => {
  const v = car('mercedes-e-class-w214'), H = v.dims.ceilingHeight; assert.ok(v.dims.sillAboveFloor.value + v.dims.openingHeight.value > H.value + 100);
  for (const mode of ['up', 'folded']) assert.equal(Fit.judge(v, [800, 480, 1000], mode, {}).status, 'no', mode); // 가장 얇은 변이 48cm인 서랍장, 천장은 40cm
  assert.equal(Fit.judge(car('kia-k8'), [500, 300, 780], 'up', {}).status, 'ok'); // 28인치 여행 가방
});
test('접은 뒷좌석 통로보다 넓은 짐은 통로에 걸치지 않는 길만 쓴다', () => {
  const v = car('kia-carnival-ka4'), size = [1036, 1199, 891], L0 = v.dims.lengthUp; let n = 0;
  for (const o of Fit.judge(v, size, 'folded', {}).options) if (o.pose) { n++; const wide = o.pose.W > v.dims.passWidth.value + o.k * v.dims.passWidth.tol; if (wide) for (const p of o.pose.path) assert.ok(p.x + Math.max(...Fit.boxAt(o.pose.L, o.pose.H, p.a).map(q => q[0])) <= L0.value + o.k * L0.tol); }
  assert.ok(n);
});
test('눕히면 안 되는 짐은 기울어진 채로 실리지 않는다', () => {
  for (const id of ['hyundai-i30-pd', 'kia-stonic', 'kia-sorento-mq4']) for (const mode of ['up', 'folded']) for (const size of [[300, 300, 780], [400, 500, 600]]) for (const o of Fit.judge(car(id), size, mode, { upright: true }).options) if (o.pose) assert.ok(Math.abs(o.pose.path[o.pose.path.length - 1].a) <= 10.1 * Math.PI / 180, `${id} ${size}`);
});
test('추정한 높이는 차 지붕을 뚫지 않는다', () => {
  require('../js/cars/caryears.js'); const files = fs.readdirSync(path.join(__dirname, '../data/vehicles')), recs = [...files.map(f => JSON.parse(fs.readFileSync(path.join(__dirname, '../data/vehicles', f), 'utf8'))), ...globalThis.CarYears.more.map(m => m.rec)], guess = x => x.source === 'estimated';
  for (const [id, roof] of Object.entries(CarModel.ROOF)) {
    const rec = recs.find(r => r.id === id); assert.ok(rec, id); assert.ok(roof.height > 1300 && roof.height < 2000 && /^https:/.test(roof.url), id);
    const v = CarModel.complete(rec), d = v.dims, ground = d.sillAboveGround.value, bed = ground - d.sillAboveFloor.value; if (guess(d.sillAboveGround) && !guess(d.ceilingHeight)) continue; // 바닥 높이가 짐작이고 천장이 자료면 견줄 바닥이 없다
    if (guess(d.ceilingHeight)) assert.ok(bed + d.ceilingHeight.value <= roof.height - 160, id + ' 천장'); if (guess(d.openingHeight) && d.openingHeight.value > 250) assert.ok(ground + d.openingHeight.value <= roof.height - 240, id + ' 입구');
    if (guess(d.passHeight)) assert.ok(bed + d.stepHeight.value + d.passHeight.value <= roof.height - 60, id + ' 2열 위'); assert.ok(bed + d.stepHeight.value + v.seatModes[1].cabinHeight.value <= roof.height - 60, id + ' 실내');
  }
});
test('자료에 있거나 직접 잰 높이는 지붕 때문에 바꾸지 않는다', () => {
  assert.equal(car('hyundai-casper-ev').dims.ceilingHeight.value, 920); const rec = { id: 'porsche-panamera-971', bodyType: 'hatch', dims: {} }, own = { ceilingHeight: { value: 700, tol: 5, source: 'user' }, openingHeight: { value: 600, tol: 5, source: 'user' } }, d = CarModel.complete(rec, own).dims;
  assert.equal(d.ceilingHeight.value, 700); assert.equal(d.openingHeight.value, 600);
});
test('셈한 접은 단차는 추정치로 표시하고, 직접 잰 값이 있으면 그것을 쓴다', () => {
  const d = car('kia-ev3').dims.stepHeight; assert.equal(d.value, 160); assert.equal(d.source, 'estimated');
  assert.equal(CarModel.complete({ id: 'kia-ev3', bodyType: 'suv', dims: {} }, { stepHeight: { value: 100, tol: 5, source: 'user' } }).dims.stepHeight.value, 100);
});
test('지붕이 낮은 파나메라에 높이 65cm 짐은 들어간다고 하지 않는다', () => { for (const m of ['up', 'folded']) assert.ok(!fits(Fit.judge(car('porsche-panamera-971'), [700, 650, 650], m, {}).status), m); });
test('접은 등받이 단차가 높으면 추정한 2열 위 높이가 그만큼 준다', () => {
  const at = n => CarModel.complete({ id: 'x', bodyType: 'suv', dims: { ceilingHeight: { value: 800, tol: 10, source: 'measured' }, stepHeight: { value: n, tol: 10, source: 'measured' } } }); assert.equal(at(40).dims.passHeight.value, 760); assert.equal(at(160).dims.passHeight.value, 640); assert.equal(at(160).seatModes[1].cabinHeight.value, at(40).seatModes[1].cabinHeight.value - 120);
  for (const id of ['kia-morning-ja', 'hyundai-casper-ev']) { const d = car(id).dims; assert.ok(d.stepHeight.value + d.passHeight.value <= d.ceilingHeight.value, id); }
});
