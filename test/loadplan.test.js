const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
require('../js/core/carmodel.js'); require('../js/core/fit.js'); require('../js/core/loadplan.js');
const read = (dir, id) => JSON.parse(fs.readFileSync(path.join(__dirname, '../data', dir, id + '.json'), 'utf8')), car = id => CarModel.complete(read('vehicles', id)), size = id => { const p = read('furniture', id).parts[0]; return [p.w, p.d, p.h]; };
const ids = p => p.steps.map(s => s.id), TOL = 10; // TOL은 fit.js의 가구 오차

// 움직이는 동안의 모든 자리가 판정에 쓴 차 안쪽(바닥, 턱, 입구 윗변, 천장, 앞좌석)을 얼마나 파고드는지
function dig(v, mode, o, plan) {
  const sp = Fit.space(v, mode, o.k), cut = o.k ? TOL : 0, c = Math.cos(o.pose.roll), s = Math.sin(o.pose.roll), y = o.pose.yaw, L = y ? o.pose.L : o.l - cut, H = o.pose.roll ? (o.w - cut) * s + (o.h - cut) * c : o.h - cut; let worst = 0;
  for (let t = 0; t <= plan.steps.length; t += .01) for (const b of LoadPlan.at(plan, t).bits) {
    if (b.up < 1) continue; let d = 0; for (; d < 60; d += 2) { const r = Fit.interval(sp, Fit.boxAt(L - d, H - d, b.at.a), b.at.x); if (r && b.at.z >= r[0] - d / 2 && b.at.z <= r[1] + d / 2) break; } // 상자를 d만큼 줄이면 들어맞는지 worst = Math.max(worst, d);
  }
  return worst;
}
test('움직임이 판정이 찾은 길의 처음부터 끝까지를 지나고 차 안쪽을 파고들지 않는다', () => {
  let n = 0, deep = 0;
  for (const c of ['kia-sorento-mq4', 'hyundai-avante-cn7', 'kia-morning-ja', 'tesla-model-3-2024', 'hyundai-grand-starex-van', 'bmw-5series-g60', 'bmw-5series-g30', 'bmw-x3-g45']) for (const f of ['ikea-malm-chest-4', 'ikea-lack-side-55', 'ikea-lack-tv-160', 'ikea-kallax-2x4']) for (const mode of ['up', 'folded']) {
    const v = car(c); for (const o of Fit.judge(v, size(f), mode, {}).options) {
      if (!o.pose) continue; n++; const plan = LoadPlan.make(o, { seat: mode === 'folded' }), name = [c, f, mode, o.axes.join('')].join(' '), move = plan.steps.filter(s => s.i1 !== undefined), end = o.pose.path[o.pose.path.length - 1];
      assert.equal(move[0].i0, 0, name); assert.equal(move[move.length - 1].i1, plan.path.length - 1, name); assert.ok(o.pose.path.every(q => plan.path.includes(q)), name); move.forEach((s, i) => { if (i) assert.equal(s.i0, move[i - 1].i1, name); });
      const last = LoadPlan.at(plan, plan.done).bits[0].at; for (const k of ['x', 'z', 'a']) assert.ok(Math.abs(last[k] - end[k]) < 1e-6, name);
      const d = dig(v, mode, o, plan); deep = Math.max(deep, d); assert.ok(d <= 8, `${name}: ${d}mm`);
    }
  }
  assert.ok(n > 40, String(n)); if (process.env.SHOW) console.log(n, deep);
});
test('단계가 이어지는 곳에서 짐과 문과 좌석이 튀지 않는다', () => {
  const v = car('hyundai-avante-cn7'), o = Fit.judge(v, size('ikea-lack-side-55'), 'folded', {}).options[0], plan = LoadPlan.make(o, { seat: true }); assert.deepEqual(ids(plan), ['open', 'rest', 'tilt', 'level', 'shut']);
  let was = LoadPlan.at(plan, 0); assert.equal(was.gate, 0); assert.equal(was.seat, 0);
  for (let t = .002; t <= plan.steps.length; t += .002) { const now = LoadPlan.at(plan, t), a = was.bits[0], b = now.bits[0]; for (const k of ['gate', 'seat']) assert.ok(Math.abs(now[k] - was[k]) < .02, k + t); assert.ok(Math.abs(a.at.x - b.at.x) < 20 && Math.abs(a.at.z - b.at.z) < 20 && Math.abs(a.at.a - b.at.a) < .03 && Math.abs(a.up - b.up) < .02, String(t)); was = now; }
  assert.equal(LoadPlan.at(plan, plan.done).gate, 1); assert.equal(LoadPlan.at(plan, plan.steps.length).gate, 0); assert.equal(was.seat, 1);
});
test('눕히거나 돌려야 할 때만 그 단계를 둔다', () => {
  const o = (axes, w, l, h) => ({ axes, w, l, h, pose: { L: l, H: h, roll: 0, yaw: 0, path: [{ x: -l / 2 - 300, z: 300, a: 0 }, { x: 0, z: 300, a: 0 }, { x: l / 2, z: 300, a: 0 }] } });
  assert.deepEqual(ids(LoadPlan.make(o([0, 1, 2], 800, 400, 900), {})), ['open', 'rest', 'push', 'shut']);
  assert.equal(LoadPlan.make(o([1, 0, 2], 400, 800, 900), {}).turn, 'yaw'); assert.equal(LoadPlan.make(o([0, 2, 1], 800, 900, 400), {}).turn, 'tip');
  assert.equal(LoadPlan.make(o([0, 2, 1], 800, 900, 40), { flat: true }).turn, ''); assert.equal(LoadPlan.make(o([1, 0, 2], 40, 800, 900), { flat: true }).turn, 'tip');
  assert.equal(LoadPlan.make(o([0, 1, 2], 700, 450, 900), { flat: true, upright: true }).turn, '');
  assert.ok(!ids(LoadPlan.make(o([0, 1, 2], 1, 1, 1), { left: true })).includes('shut')); // 바닥에 부품이 남았으면 문을 닫지 않는다
});
test('포갠 부품은 아래층 안쪽부터 하나씩 싣고, 종류가 많으면 한 단계로 묶는다', () => {
  const pile = Fit.pile([{ w: 400, d: 900, h: 40 }, { w: 60, d: 60, h: 600, count: 4 }]), o = { axes: [0, 1, 2], w: pile.box[0], l: pile.box[1], h: pile.box[2], pose: { L: 900, H: 100, roll: 0, yaw: 0, path: [{ x: -750, z: 300, a: 0 }, { x: 450, z: 300, a: 0 }] } };
  const q = LoadPlan.order(o, pile.pieces); q.forEach((x, i) => { if (i) assert.ok(x.layer >= q[i - 1].layer); });
  const plan = LoadPlan.make(o, { bits: q.map(x => x.part), detach: 5 }); assert.deepEqual(ids(plan), ['detach', 'open', 'load', 'load', 'shut']);
  const mid = LoadPlan.at(plan, 2.5).bits; assert.equal(mid.filter(b => b.up > 0 && b.at.x < 449).length, 1); // 한 번에 하나만 움직인다
  assert.deepEqual(LoadPlan.at(plan, plan.done).bits.map(b => b.at.x), Array(5).fill(450));
  assert.deepEqual(ids(LoadPlan.make(o, { bits: [0, 1, 2, 3, 4, 5] })), ['open', 'load', 'shut']);
});
