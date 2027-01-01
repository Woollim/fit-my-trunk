// 사진에 맞춘 차체가 판정과 어긋나 보이지 않는지 확인한다
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
for (const f of ['carmodel', 'fit', 'carform', 'carshapes']) require(path.join(R, f + '.js'));
const { CarModel, Fit, CarForm, CarShapes } = globalThis, LIP = .16; // carbody.js의 LIP

for (const id in CarShapes) test(id + ': 차체 값이 정상이고, 문을 닫았을 때 가구가 놓일 수 있는 자리가 차체 안이다', () => {
  const v = CarModel.complete(JSON.parse(fs.readFileSync(path.join(R, 'data/vehicles', id + '.json'), 'utf8')));
  const { F, M } = CarForm.build(CarShapes[id], .08, [[.06], [.04]]);
  assert.ok(M.pos.length > 3000 && M.pos.every(Number.isFinite) && M.nor.every(Number.isFinite));
  for (const mode of v.seatModes) {
    const sp = Fit.space(v, mode.id, 0), E = CarForm.inset(F, sp, LIP); assert.ok(E < .45, '차체를 너무 많이 물림 ' + E);
    for (let i = 1; i < 3; i++) for (let t = 0; t <= 1; t += .1) for (const z of [0, .3, .6, .95]) {
      const [a, b] = [sp.lid[i - 1], sp.lid[i]], x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, q = F.cast([-1, (sp.ground + y) / 1e3, z * sp.openW / 2e3], [1, 0, 0], 3);
      if (q) assert.ok(q[0] - LIP - E <= x / 1e3 + .005, `높이 ${y | 0}, 옆 ${z}: ${((q[0] - LIP - E) * 1000 - x) | 0}mm 밖`);
    }
  }
});

for (const id in CarShapes) test(id + ': 바퀴집 벽의 바깥 끝이 차 옆면을 따라간다', () => {
  const S = CarShapes[id], F = CarForm.field(S), r = S.archR + .012;
  for (const X of S.axle) { const in_ = F.zAt(X, S.tyre + S.archR + .03) - .315;
    for (let a = -.9; a <= Math.PI + .9; a += .1) { const x = X + r * Math.cos(a), y = S.tyre + r * Math.sin(a), z = CarForm.wellZ(F, x, y, in_), s = F.zAt(x, Math.max(y, F.bottom(x) + .08));
      assert.ok(s > .5 && z <= s && z > s - .01, `축 ${X}, 높이 ${y.toFixed(2)}: 벽 ${z.toFixed(3)}, 옆면 ${s.toFixed(3)}`); } }
});
