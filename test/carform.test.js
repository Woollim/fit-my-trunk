// 사진에 맞춘 차체가 판정과 어긋나 보이지 않는지 확인한다
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
for (const f of ['core/carmodel', 'core/fit', '3d/carform', '3d/carshapes']) require(path.join(R, 'js', f + '.js'));
for (const id of CarShapeLoader.ids) require(path.join(R, 'js/3d/carshapes', id + '.js'));
const { CarModel, Fit, CarForm, CarShapes } = globalThis, LIP = .16; // carbody.js의 LIP

for (const id in CarShapes) test(id + ': 차체 값이 정상이고, 문을 닫았을 때 가구가 놓일 수 있는 자리가 차체 안이다', () => {
  const v = CarModel.complete(JSON.parse(fs.readFileSync(path.join(R, 'data/vehicles', id + '.json'), 'utf8')));
  const { F, M } = CarForm.build(CarShapes[id], .08, [[.06], [.04]]);
  assert.ok(M.pos.length > 3000 && M.pos.every(Number.isFinite) && M.nor.every(Number.isFinite));
  if (CarShapes[id].bed) return;
  for (const mode of v.seatModes) {
    const sp = Fit.space(v, mode.id, 0), E = CarForm.inset(F, sp, LIP); assert.ok(E < .45, '차체를 너무 많이 물림 ' + E);
    for (let i = 1; i < 3; i++) for (let t = 0; t <= 1; t += .1) for (const z of [0, .3, .6, .95]) {
      const [a, b] = [sp.lid[i - 1], sp.lid[i]], x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, q = F.cast([-1, (sp.ground + y) / 1e3, z * sp.openW / 2e3], [1, 0, 0], 3);
      if (q) assert.ok(q[0] - LIP - E <= x / 1e3 + .005, `높이 ${y | 0}, 옆 ${z}: ${((q[0] - LIP - E) * 1000 - x) | 0}mm 밖`);
    }
  }
});

// 픽업은 적재함을 판정 치수로 파낸다. 그 자리가 캐빈 뒤, 옆벽 안쪽, 차 바닥 위에 있어야 한다
for (const id in CarShapes) if (CarShapes[id].bed) test(id + ': 적재함이 캐빈 뒤와 옆벽 안, 차 바닥 위에 놓인다', () => {
  const S = CarShapes[id], v = CarModel.complete(JSON.parse(fs.readFileSync(path.join(R, 'data/vehicles', id + '.json'), 'utf8'))), F = CarForm.field(S);
  assert.strictEqual(v.bodyType, 'pickup');
  for (const mode of v.seatModes) {
    const b = CarForm.bed(S, v, Fit.space(v, mode.id, 0), LIP);
    assert.ok(b.front <= S.cabinX[0] - .03, `적재함 앞끝 ${b.front.toFixed(3)}이 캐빈 뒤 ${S.cabinX[0]}을 넘는다`);
    assert.ok(b.gate <= b.in_ && b.well <= b.in_ + 1e-9, '뒷문이나 바퀴집 사이가 적재함 안쪽보다 넓다');
    for (let x = b.x0 + .05; x <= b.front; x += .1) {
      assert.ok(F.zAt(x, b.rail - .05) - b.in_ >= .03, `x ${x.toFixed(2)}: 옆벽 두께 ${(F.zAt(x, b.rail - .05) - b.in_).toFixed(3)}`);
      assert.ok(b.G - F.bottom(x) >= .05, `x ${x.toFixed(2)}: 바닥 ${b.G.toFixed(3)}이 차 아랫선 ${F.bottom(x).toFixed(3)}에 닿는다`);
    }
  }
});

for (const id in CarShapes) test(id + ': 바퀴집 벽의 바깥 끝이 차 옆면을 따라간다', () => {
  const S = CarShapes[id], F = CarForm.field(S), r = S.archR + .012;
  for (const X of S.axle) { const in_ = F.zAt(X, S.tyre + S.archR + .03) - .315;
    for (let a = -.9; a <= Math.PI + .9; a += .1) { const x = X + r * Math.cos(a), y = S.tyre + r * Math.sin(a), z = CarForm.wellZ(F, x, y, in_), s = F.zAt(x, Math.max(y, F.bottom(x) + .08));
      assert.ok(s > .5 && z <= s && z > s - .01, `축 ${X}, 높이 ${y.toFixed(2)}: 벽 ${z.toFixed(3)}, 옆면 ${s.toFixed(3)}`); } }
});

// 구멍이 났던 차들이다. 전부 만들면 오래 걸려 화면에서 쓰는 두 촘촘하기(carshell.js)로 이 차들만 본다
for (const id of ['genesis-g70', 'kia-ray', 'hyundai-ioniq6', 'chevrolet-traverse', 'mercedes-c-class-w206', 'vw-tiguan-g2']) test(id + ': 차체 표면에 구멍이 없다', () => {
  for (const h of [.034, .04]) {
    const { pos, idx } = CarForm.build(CarShapes[id], h, []).M, n = new Map(); // fine이 비면 나누지 않은 표면이 그대로 나온다
    for (let t = 0; t < idx.length; t += 3) for (let e = 0; e < 3; e++) { const a = idx[t + e], b = idx[t + (e + 1) % 3], k = Math.min(a, b) + '_' + Math.max(a, b); n.set(k, (n.get(k) || 0) + 1); }
    const open = [...n].filter(([k, c]) => c === 1 && k.split('_').some(i => pos[i * 3 + 2] > 1e-6)).map(([k]) => k); // 차 가운데(z=0)는 반쪽끼리 만나는 곳이라 열려 있다
    assert.strictEqual(open.length, 0, `촘촘하기 ${h}: 이웃 없는 변 ${open.length}개`);
  }
});
