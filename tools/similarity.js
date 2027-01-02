// 3D 차체를 실제 사진과 같은 각도로 그려 부분별로 얼마나 겹치는지 잰다. 개발할 때만 쓰고 사이트에는 들어가지 않는다.
// 쓰는 법: node tools/similarity.js 표시.json ...   (형식은 docs/similarity.md)
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
for (const f of ['carform', 'carshapes']) require(path.join(R, f + '.js'));
const { CarForm, CarShapes, CarShapeLoader } = globalThis;

// 견주는 부분. 사진에서 경계를 또렷하게 볼 수 있는 것만 둔다
const PARTS = { body: 1, glass: 2, lamp: 3, tail: 4, wheel: 5 }, MIRROR = 6; // 거울은 자리만 알려 주고 점수에서는 차체로 본다
const flat = d => { const D = CarForm.DIR[d], h = Math.hypot(D[0], D[2]) || 1, u = D[1] > .9 ? [1, 0, 0] : [D[2] / h, 0, -D[0] / h], v = [D[1] * u[2] - D[2] * u[1], D[2] * u[0] - D[0] * u[2], D[0] * u[1] - D[1] * u[0]]; return p => [u, v].map(e => e[0] * p[0] + e[1] * p[1] + e[2] * p[2]); };
const inside = (C, [x, y]) => { let ok = false; for (let a = 0, b = C.length - 1; a < C.length; b = a++) if (C[a][1] > y !== C[b][1] > y && x < C[a][0] + (C[b][0] - C[a][0]) * (y - C[a][1]) / (C[b][1] - C[a][1])) ok = !ok; return ok; };
// 램프 하나의 바깥 도형. 검은 커버 안에 붉은 띠만 그린 차는 커버가 램프다
function lamps(S) {
  const mid = S.length / 2, cen = p => { const L = p.at || p.line; return [0, 1, 2].map(a => L.reduce((t, c) => t + c[a], 0) / L.length); }, out = [], flatParts = S.parts.filter(p => p.at);
  for (const p of flatParts) { const rear = cen(p)[0] < mid, kind = rear ? 'tail' : 'lamp'; if (p.name === kind) { out.push({ p, kind }); continue; } if (!['trim', 'black', 'red', 'silver', 'chrome'].includes(p.name) || p.from === 'side' || p.of) continue;
    const to = flat(p.from), C = p.at.map(to), kids = S.parts.filter(c => !c.seam && c.of === p.name && inside(C, to(cen(c)))); if (kids.some(c => c.name === kind) || !kids.some(c => c.name === (rear ? 'glow' : 'lit') || rear && p.name !== 'red' && c.name === 'red' && S.parts.some(e => e.name === 'glow' && e.of === 'red'))) continue; out.push({ p, kind }); }
  // 램프라는 이름 없이 커버와 렌즈로만 그린 차: 바깥쪽에 있는 커버, 그것도 없으면 붉은 조각을 램프로 본다
  for (const kind of ['tail', 'lamp']) { if (out.some(u => u.kind === kind)) continue; const rear = kind === 'tail', near = flatParts.filter(p => p.from !== 'side' && p.from !== 'top' && cen(p)[0] < mid === rear && cen(p)[1] > .55);
    const cover = near.filter(p => ['trim', 'black', 'lens', 'chrome'].includes(p.name) && Math.min(...p.at.map(c => c[2])) > .25 && S.parts.some(c => !c.seam && c.of === p.name && (rear ? ['red', 'glow'] : ['lens', 'lit', 'black']).includes(c.name) && inside(p.at.map(flat(p.from)), flat(p.from)(cen(c)))) && (rear || p.name !== 'black' || cen(p)[1] > .6)), top = cover.filter(p => !cover.some(c => c !== p && c.name === p.of));
    for (const p of top.length ? top : rear ? near.filter(p => p.name === 'red') : []) out.push({ p, kind }); }
  // 이름으로 밝히지 않은 커버가 진짜 램프보다 25cm 넘게 낮으면 반사판이나 안개등이 붙은 범퍼다
  const y = u => cen(u.p)[1]; return out.filter(u => u.p.name === u.kind || Math.min(...u.p.at.map(c => c[1])) > .66 || !out.some(o => o.kind === u.kind && y(o) > y(u) + .25));
}
function shape(id) { if (!CarShapeLoader.ids.includes(id)) throw Error('차체가 없는 차: ' + id); if (!CarShapes[id]) require(path.join(R, 'carshapes', id + '.js')); return CarShapes[id]; }

// 그릴 삼각형. 바퀴, 거울, 루프랙은 carshell.js와 같은 자리에 단순한 모양으로 놓는다
function scene(S) {
  const { F, M, bins, gate } = CarForm.build(S, .04, [[.018], [.010]]), pos = Array.from(M.pos), tri = [], kind = [];
  const put = (idx, k) => { for (let i = 0; i < idx.length; i += 3) { tri.push(idx[i], idx[i + 1], idx[i + 2]); kind.push(typeof k === 'function' ? k([0, 1, 2].map(a => (pos[idx[i] * 3 + a] + pos[idx[i + 1] * 3 + a] + pos[idx[i + 2] * 3 + a]) / 3)) : k); } };
  // 램프 도형 안에 든 것은 재질이 무엇이든(렌즈, 장식) 램프로 본다. 범퍼의 반사판이나 그릴에 쓴 렌즈는 차체다
  const unit = lamps(S).map(({ p, kind }) => { const to = flat(p.from), C = p.at.map(to), b = [0, 1, 2].map(a => [Math.min(...p.at.map(c => c[a])) - .06, Math.max(...p.at.map(c => c[a])) + .06]); return { kind, has: q => b.every(([l, h], a) => q[a] >= l && q[a] <= h) && inside(C, to(q)) }; });
  for (const B of [bins, gate]) for (const k in B) put(B[k], k === 'glass' || k === 'tint' ? PARTS.glass : k === 'paint' ? PARTS.body : q => { const u = unit.find(u => u.has(q)); return u ? PARTS[u.kind] : PARTS.body; });
  const grid = (n, m, at, k) => { const o = pos.length / 3; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) pos.push(...at(i / n, j / m)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = o + i * (m + 1) + j, b = a + m + 1; put([a, b, a + 1, a + 1, b, b + 1], k); } };
  const W = S.wheel, t = Math.PI * 2, [mx, my, mz] = S.mirror, [ax, ay, az] = S.mirrorSize || [1, 1, 1];
  const b = W.width, prof = [[0, .02], [W.rim, .02], [S.tyre - .035, .004], [S.tyre - .008, .026], [S.tyre, .05], [S.tyre, b - .05], [S.tyre - .008, b - .026], [S.tyre - .035, b]], wr = S.archR + .012;
  let front; for (const X of S.axle) {
    front = [pos.length / 3]; grid(48, prof.length - 1, (a, u) => { const q = prof[Math.round(u * (prof.length - 1))]; return [X + q[0] * Math.cos(a * t), S.tyre + q[0] * Math.sin(a * t), W.face - q[1]]; }, PARTS.wheel); front.push(pos.length / 3);
    // 바퀴집 안쪽 벽. carshell.js처럼 차체 아랫선까지만 내린다
    const zw = F.zAt(X, S.tyre + S.archR + .03), dip = e => { let d = .9; for (; d > 0; d -= .04) { const x = X + e * wr * Math.cos(d), q = F.cast([x + e * .05, -.5, zw - .06], [0, 1, 0], 1.5); if (q && S.tyre - wr * Math.sin(d) > q[1] - .01) break; } return Math.max(0, d); }, f0 = dip(1), r0 = dip(-1), at = a => { const q = -f0 + a * (Math.PI + f0 + r0); return [X + wr * Math.cos(q), S.tyre + wr * Math.sin(q)]; };
    grid(36, 1, (a, u) => { const q = at(a); return [...q, u ? zw - .315 : Math.max(zw - .3, F.zAt(q[0], Math.max(q[1], F.bottom(q[0]) + .08)) - .006)]; }, PARTS.body);
    grid(36, 1, (a, u) => { const q = at(a); return [X + (q[0] - X) * u, S.tyre + (q[1] - S.tyre) * u, zw - .315]; }, PARTS.body);
  }
  const e = (u, k) => Math.sign(u) * Math.pow(Math.abs(u), k);
  grid(16, 24, (a, b) => { const p = a * Math.PI, x = Math.max(-.35, Math.sin(p) * Math.cos(b * t)), y = e(Math.cos(p), .72), z = e(Math.sin(p) * Math.sin(b * t), .72); return [mx + (x * .15 - z * .015) * ax, my + (y < 0 ? y * .055 : y * .075) * (1 - .15 * z) * ay, mz + z * .115 * az]; }, MIRROR);
  if (S.rails) { const [x0, x1, z0, up] = S.rails, line = []; for (let i = 0; i <= 24; i++) { const x = x0 + (x1 - x0) * i / 24, top = F.cast([x, 3, z0], [0, -1, 0], 3); if (top) line.push([x, top[1] - .012 + (up + .012) * Math.min(1, Math.min(i, 24 - i) / 2.5)]); } if (line.length > 1) grid(line.length - 1, 8, (a, b) => { const q = line[Math.round(a * (line.length - 1))]; return [q[0], q[1] + .013 * Math.sin(b * t), z0 + .013 * Math.cos(b * t)]; }, PARTS.body); }
  // 좌우 대칭인 나머지 절반
  const n = pos.length / 3, half = tri.length; for (let i = 0; i < n; i++) pos.push(pos[i * 3], pos[i * 3 + 1], -pos[i * 3 + 2]);
  for (let i = 0; i < half; i += 3) { tri.push(tri[i] + n, tri[i + 2] + n, tri[i + 1] + n); kind.push(kind[i / 3]); }
  return { pos: Float64Array.from(pos), tri: Uint32Array.from(tri), kind: Uint8Array.from(kind), S, front: { at: [front, front.map(i => i + n)], x: S.axle[1], z: W.face - b / 2 } };
}

// 카메라 [x, y, z, 좌우각, 위아래각, 기울기, 초점거리 / 사진 너비, 앞바퀴를 꺾은 각]. 화면 가운데가 광축이고, 마지막 값은 없으면 0이다
function axes(c) {
  const [cy, sy, cp, sp, cr, sr] = [Math.cos(c[3]), Math.sin(c[3]), Math.cos(c[4]), Math.sin(c[4]), Math.cos(c[5]), Math.sin(c[5])];
  const n = [cy * cp, sp, sy * cp], a = [-sy, 0, cy], b = [-cy * sp, cp, -sy * sp], r = a.map((q, i) => q * cr + b[i] * sr), u = b.map((q, i) => q * cr - a[i] * sr); return { n, r, u };
}
function projector(c, w, h) {
  const { n, r, u } = axes(c), f = c[6] * w;
  return (x, y, z) => { x -= c[0]; y -= c[1]; z -= c[2]; const d = x * n[0] + y * n[1] + z * n[2]; return [w / 2 + f * (x * r[0] + y * r[1] + z * r[2]) / d, h / 2 - f * (x * u[0] + y * u[1] + z * u[2]) / d, d]; };
}
const look = (az, dist, L, f) => { const y = 1.4, x = L / 2 + dist * Math.cos(az), z = dist * Math.sin(az); return [x, y, z, Math.atan2(-z, L / 2 - x), Math.atan2(.75 - y, dist), 0, f]; };

// 주차한 차는 앞바퀴가 꺾여 있을 때가 많다. 차 모양이 아니라 사진마다 다른 자세라서 카메라와 함께 둔다
function turn(sc, a) { const pos = sc.pos.slice(), { at, x, z } = sc.front, c = Math.cos(a), s = Math.sin(a); at.forEach(([i, e], k) => { const z0 = k ? -z : z; for (; i < e; i++) { const u = pos[i * 3] - x, v = pos[i * 3 + 2] - z0; pos[i * 3] = x + u * c + v * s; pos[i * 3 + 2] = z0 - u * s + v * c; } }); return pos; }

// 삼각형을 깊이순으로 칠해 화소마다 어느 부분인지 적는다. 0은 배경
function render(sc, cam, w, h, depth) {
  const P = projector(cam, w, h), n = sc.pos.length / 3, X = new Float64Array(n), Y = new Float64Array(n), D = new Float64Array(n), out = new Uint8Array(w * h), zb = depth || new Float64Array(w * h);
  const pos = cam[7] && sc.front ? turn(sc, cam[7]) : sc.pos;
  for (let i = 0; i < n; i++) { const q = P(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); X[i] = q[0]; Y[i] = q[1]; D[i] = q[2] > .1 ? 1 / q[2] : 0; }
  for (let t = 0; t < sc.kind.length; t++) {
    const a = sc.tri[t * 3], b = sc.tri[t * 3 + 1], c = sc.tri[t * 3 + 2]; if (!D[a] || !D[b] || !D[c]) continue;
    const ar = (X[b] - X[a]) * (Y[c] - Y[a]) - (X[c] - X[a]) * (Y[b] - Y[a]); if (!ar) continue;
    const x0 = Math.max(0, Math.ceil(Math.min(X[a], X[b], X[c]) - .5)), x1 = Math.min(w - 1, Math.floor(Math.max(X[a], X[b], X[c]) - .5)), y0 = Math.max(0, Math.ceil(Math.min(Y[a], Y[b], Y[c]) - .5)), y1 = Math.min(h - 1, Math.floor(Math.max(Y[a], Y[b], Y[c]) - .5));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const px = x + .5, py = y + .5, v = ((px - X[a]) * (Y[c] - Y[a]) - (X[c] - X[a]) * (py - Y[a])) / ar, u = ((X[b] - X[a]) * (py - Y[a]) - (px - X[a]) * (Y[b] - Y[a])) / ar; if (v < -1e-9 || u < -1e-9 || u + v > 1 + 1e-9) continue;
      const d = D[a] + (D[b] - D[a]) * v + (D[c] - D[a]) * u, o = y * w + x; if (d > zb[o]) { zb[o] = d; out[o] = sc.kind[t]; }
    }
  }
  return out;
}

// 사진 위에 찍은 다각형을 화소로. 나중에 적은 부분이 위에 온다
function paint(polys, w, h, k, out = new Uint8Array(w * h)) {
  for (const C of polys) for (let y = 0; y < h; y++) { const hit = [], Y = (y + .5) / k; for (let i = 0, j = C.length - 1; i < C.length; j = i++) if (C[i][1] > Y !== C[j][1] > Y) hit.push((C[j][0] + (C[i][0] - C[j][0]) * (Y - C[j][1]) / (C[i][1] - C[j][1])) * k); hit.sort((a, b) => a - b); for (let i = 0; i + 1 < hit.length; i += 2) for (let x = Math.max(0, Math.ceil(hit[i] - .5)); x <= Math.min(w - 1, hit[i + 1] - .5); x++) out[y * w + x] = polys.label; }
  return out;
}
function target(mark, w, h) { const k = w / mark.size[0], out = new Uint8Array(w * h); for (const name of Object.keys(PARTS)) { const p = (mark.parts[name] || []).slice(); p.label = PARTS[name]; paint(p, w, h, k, out); } return out; }

const SLIVER = .003, GHOST = .01; // 사진에서 차의 0.3%도 안 되게 걸쳐 보이는 부분은 경계를 믿을 수 없어 재지 않는다. 사진에 없는데 모형에만 1% 넘게 있으면 잰다
// 겹친 넓이 / 합친 넓이(IoU). outline은 차 전체의 윤곽이고, 어느 쪽에도 없는 부분은 null
function score(a, b) {
  const N = MIRROR + 1, C = new Uint32Array(N * N); for (let k = 0; k < a.length; k++) C[a[k] * N + b[k]]++;
  const sum = (A, B) => { let n = 0; for (const i of A) for (const j of B) n += C[i * N + j]; return n; }, all = [...C.keys()].slice(0, N), car = all.slice(1), photo = sum(all, car);
  const iou = A => { const p = sum(A, all), q = sum(all, A), i = sum(A, A); return p + q - i ? i / (p + q - i) : null; };
  const s = { outline: iou(car) }; for (const k of Object.keys(PARTS)) if (k !== 'body') { const A = [PARTS[k]]; s[k] = sum(all, A) < photo * SLIVER && sum(A, all) < photo * GHOST ? null : iou(A); } return s;
}
const mean = s => { const v = Object.values(s).filter(q => q != null); return v.reduce((a, b) => a + b, 0) / v.length; };

// 카메라 찾기. 차 모양은 건드리지 않고, 바퀴처럼 자리를 아는 점으로 시작해 윤곽이 가장 잘 겹치는 자리로 다듬는다
// 오차 err(c)의 제곱합을 줄인다(Levenberg-Marquardt)
function descend(c, err, rounds) {
  const sum = e => { let t = 0; if (!e) return 1e9; for (const q of e) t += q * q; return t; }, n = c.length; let e = err(c), s = sum(e), mu = 1e-3; if (!e) return { c, s };
  for (let it = 0; it < rounds && mu < 1e8; it++) {
    const J = c.map((q, i) => { const d = c.slice(); d[i] += 1e-5; const g = err(d); return e.map((v, k) => g ? (g[k] - v) / 1e-5 : 0); });
    const A = J.map((a, i) => [...J.map((b, j) => a.reduce((t, v, k) => t + v * b[k], 0) * (i === j ? 1 + mu : 1) + (i === j ? 1e-12 : 0)), -a.reduce((t, v, k) => t + v * e[k], 0)]);
    for (let i = 0; i < n; i++) { let p = i; for (let j = i + 1; j < n; j++) if (Math.abs(A[j][i]) > Math.abs(A[p][i])) p = j; [A[i], A[p]] = [A[p], A[i]]; for (let j = 0; j < n; j++) if (j !== i) { const m = A[j][i] / A[i][i]; for (let k = i; k <= n; k++) A[j][k] -= m * A[i][k]; } }
    const d = c.map((q, i) => q + A[i][n] / A[i][i]), g = d[6] > .2 && d[6] < 20 && d[1] > 0 ? err(d) : null, t = sum(g); if (t < s) { const gain = s - t; c = d; e = g; s = t; mu /= 4; if (gain < 1e-14) break; } else mu *= 5;
  }
  return { c, s };
}
function solve(points, w, h, L) { // points: [[3D], [사진 점]]
  const err = c => { const P = projector(c, w, h), o = []; for (const [a, b] of points) { const q = P(...a); if (q[2] < .1) return null; o.push((q[0] - b[0]) / w, (q[1] - b[1]) / w); } return o; }; let best = { s: 1e9 };
  for (let az = 0; az < 16; az++) for (const dist of [6, 14]) { const q = descend(look(az * Math.PI / 8 + .1, dist, L, dist / 6), err, 120); if (q.s < best.s) best = q; }
  return { cam: best.c, rms: Math.sqrt(best.s / points.length) * w };
}
// 화소마다 도형 경계까지의 거리. 안쪽이 음수
function distance(on, w, h) {
  const edt = want => { const g = new Float64Array(w * h), n = Math.max(w, h), f = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1); for (let i = 0; i < g.length; i++) g[i] = on(i) === want ? 0 : 1e10;
    const line = (o, d, m) => { for (let i = 0; i < m; i++) f[i] = g[o + i * d]; let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20; for (let q = 1; q < m; q++) { let s; while ((s = (f[q] + q * q - f[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k])) <= z[k]) k--; v[++k] = q; z[k] = s; z[k + 1] = 1e20; } k = 0; for (let q = 0; q < m; q++) { while (z[k + 1] < q) k++; g[o + q * d] = (q - v[k]) * (q - v[k]) + f[v[k]]; } };
    for (let x = 0; x < w; x++) line(x, w, h); for (let y = 0; y < h; y++) line(y * w, 1, w); return g; };
  const a = edt(true), b = edt(false); return a.map((q, i) => q ? Math.sqrt(q) - .5 : .5 - Math.sqrt(b[i]));
}
// 모형 윤곽의 점들을 사진 윤곽에 붙인다. 윤곽과 바퀴만 본다. 창과 램프까지 보면 모양이 틀린 것을 카메라가 덮는다
function refine(sc, cam, mark) {
  const val = (c, w, h, T) => { const s = score(render(sc, c, w, h), T); return s.outline + .3 * (s.wheel || 0); };
  for (const [w, rounds, far] of [[320, 8, 40], [960, 8, 12]]) {
    const h = Math.round(w * mark.size[1] / mark.size[0]), T = mark.labels ? mark.labels(w, h) : target(mark, w, h), sets = [[q => q > 0, 1], [q => q === PARTS.wheel, .5]].map(([ok, g]) => ({ ok, g, D: distance(i => ok(T[i]), w, h) }));
    let best = cam, top = val(cam, w, h, T), c = cam;
    for (let it = 0; it < rounds; it++) {
      const zb = new Float64Array(w * h), img = render(sc, c, w, h, zb), { n, r, u } = axes(c), f = c[6] * w, pts = [];
      for (const S of sets) for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const o = y * w + x; if (!S.ok(img[o]) || (S.ok(img[o - 1]) && S.ok(img[o + 1]) && S.ok(img[o - w]) && S.ok(img[o + w]))) continue; if ((x + y) % (w > 500 ? 3 : 1)) continue; const d = 1 / zb[o], a = (x + .5 - w / 2) / f, b = (h / 2 - y - .5) / f; pts.push([c[0] + d * (n[0] + a * r[0] + b * u[0]), c[1] + d * (n[1] + a * r[1] + b * u[1]), c[2] + d * (n[2] + a * r[2] + b * u[2]), S]); }
      if (!pts.length) break;
      const err = d => { const P = projector(d, w, h); return pts.map(([x, y, z, S]) => { const q = P(x, y, z), X = Math.min(w - 1.001, Math.max(0, q[0] - .5)), Y = Math.min(h - 1.001, Math.max(0, q[1] - .5)), i = X | 0, j = Y | 0, a = X - i, b = Y - j, o = j * w + i, D = S.D, e = (D[o] * (1 - a) + D[o + 1] * a) * (1 - b) + (D[o + w] * (1 - a) + D[o + w + 1] * a) * b + .5; return S.g * far * Math.tanh(e / far); /* 멀리 어긋난 점은 덜 믿는다 */ }); };
      c = descend(c, err, 6).c; const v = val(c, w, h, T); if (v > top) { top = v; best = c; }
    }
    cam = best;
  }
  return cam;
}
// 표시에 쓰는 점 이름. 모형의 모양이 아니라 축거와 바퀴 크기로 정해지는 점만 이름을 준다
function point(S, name) { const m = /^(front|rear)-(left|right)-(hub|ground)$/.exec(name); if (!m) throw Error('모르는 점: ' + name); return [S.axle[m[1] === 'front' ? 1 : 0], m[3] === 'hub' ? S.tyre : 0, (m[2] === 'left' ? -1 : 1) * S.wheel.face]; }

function measure(mark, W = 1200) {
  const S = shape(mark.car), sc = scene(S), out = []; for (const ph of mark.photos) {
    const [w0, h0] = ph.size, pts = Object.entries(ph.points || {}).map(([k, q]) => [point(S, k), q]).concat(ph.extra || []), start = ph.camera || solve(pts, w0, h0, S.length).cam, cam = ph.camera ? start : refine(sc, start, ph), w = Math.min(W, w0), h = Math.round(w * h0 / w0), s = score(render(sc, cam, w, h), target(ph, w, h)); out.push({ view: ph.view, url: ph.url, score: s, mean: mean(s), camera: cam });
  }
  return { car: mark.car, photos: out, mean: out.reduce((a, b) => a + b.mean, 0) / out.length };
}
module.exports = { lamps, PARTS, MIRROR, axes, distance, shape, scene, projector, look, render, paint, target, score, mean, solve, refine, point, measure };
if (require.main === module) for (const f of process.argv.slice(2)) { const r = measure(JSON.parse(fs.readFileSync(f, 'utf8'))), pc = q => q == null ? '-' : (q * 100).toFixed(1); for (const p of r.photos) console.log(r.car, p.view, Object.entries(p.score).map(([k, q]) => k + ' ' + pc(q)).join('  '), '평균 ' + pc(p.mean)); console.log(r.car, '전체 평균', pc(r.mean)); }
