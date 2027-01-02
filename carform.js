// 차종별 차체 모양. 실제 사진에서 잰 곡선으로 차체 표면을 만들고, 창과 램프와 문 이음선을 그 표면 위에서 잘라 낸다.
// 화면 없이도 돌아가는 계산만 둔다. 그리기는 carshell.js가 한다.
// 단위 m. X = 뒤 범퍼 끝에서 앞으로, Y = 땅에서 위로, Z = 가운데에서 옆으로. 좌우 대칭이라 Z >= 0인 절반만 만든다.
(function (g) {
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const len = (a, b) => Math.sqrt(a * a + b * b);
const smax = (a, b, r) => { const d = r - (a > b ? a - b : b - a); return (a > b ? a : b) + (d > 0 ? d * d / (4 * r) : 0); }, smin = (a, b, r) => -smax(-a, -b, r);

// 꺾은선 [위치, 값, 다듬는 반경]을 촘촘한 표로 바꾼다. 반경이 클수록 완만하다
function table(pts, r0) {
  const STEP = .004, a = pts[0][0], n = Math.ceil((pts[pts.length - 1][0] - a) / STEP) + 1, raw = new Float64Array(n), rad = new Float64Array(n);
  for (let i = 0, k = 0; i < n; i++) { const x = a + i * STEP; while (k < pts.length - 2 && x > pts[k + 1][0]) k++; const p = pts[k], q = pts[k + 1], t = clamp((x - p[0]) / (q[0] - p[0]), 0, 1), R = o => o[2] == null ? r0 : o[2]; raw[i] = lerp(p[1], q[1], t); rad[i] = lerp(R(p), R(q), t); }
  let v = raw;
  for (let pass = 0; pass < 2; pass++) { // 누적합으로 구간 평균을 두 번 내면 2차 곡선처럼 부드럽다
    const s = new Float64Array(n + 1); for (let i = 0; i < n; i++) s[i + 1] = s[i] + v[i];
    const o = new Float64Array(n);
    for (let i = 0; i < n; i++) { const w = Math.min(Math.round(rad[i] / STEP), i, n - 1 - i); o[i] = (s[i + w + 1] - s[i - w]) / (2 * w + 1); }
    v = o;
  }
  const f = x => { const u = (x - a) / STEP; if (u <= 0) return v[0]; if (u >= n - 1) return v[n - 1]; const i = u | 0; return v[i] + (v[i + 1] - v[i]) * (u - i); };
  f.slope = x => (f(x + .012) - f(x - .012)) / .024;
  return f;
}

// 차체 표면을 나타내는 함수. 안쪽이 음수, 바깥이 양수이고 값은 거리에 가깝다
function field(S) {
  const T = {}; for (const k of ['hood', 'roof', 'bottom', 'nose', 'tail', 'width', 'shoulder', 'belly', 'fall', 'cabin', 'back']) if (S[k]) T[k] = table(S[k], S.soft && S.soft[k] || .06);
  const { noseCurve: nc, tailCurve: tc, hoodCurve: hc, hoodCrown, deckCrown, roofBow: bow, roofCrown, tumble, arch } = S, xm = (S.hood[0][0] + S.hood[S.hood.length - 1][0]) / 2, R = S.round;
  // 거듭제곱은 느려서 z마다 미리 구해 둔 표에서 읽는다
  const grid = g => { const v = new Float64Array(702); for (let i = 0; i < 702; i++) v[i] = g(i / 500); return z => { const u = z * 500; if (u >= 700) return v[700]; const i = u | 0; return v[i] + (v[i + 1] - v[i]) * (u - i); }; };
  const pow = c => grid(z => c[0] * Math.pow(z / c[1], c[2])), lean = c => grid(z => 1 / Math.sqrt(1 + Math.pow(c[0] * c[2] / c[1] * Math.pow(z / c[1], c[2] - 1), 2)));
  const pn = pow(nc), pt = pow(tc), ph = pow(hc), pd = pow(deckCrown), pc = pow(hoodCrown), ln = lean(nc), lt = lean(tc);
  const wall = (x, y) => { // 옆면의 반폭
    const w = T.width(x), ys = T.shoulder(x); let z = w - (y > ys ? T.fall(x) * (y - ys) * (y - ys) : 0);
    if (y <= ys) { /* 어깨선에서 0이 되게 해 단차가 얼룩으로 보이지 않게 한다 */ const m = smooth((x - S.axle[0] - .42) / .30) * smooth((S.axle[1] - .42 - x) / .30); z -= T.belly(y) * smooth((ys - y) / .08) * m + .10 * (1 - m) * Math.max(0, .62 - y) * Math.max(0, .62 - y); }
    for (let i = 0; i < 2; i++) { const d = len(x - S.axle[i], y - S.tyre) - S.archR, two = Array.isArray(arch); if (d > -.1 && d < .3 && y > .15) z += (two ? arch[i] : arch) * Math.exp(-((d - .012) * (d - .012)) / (two ? (d > 0 ? .012 : .0028) : .0028)) * (two || (d > -.06 && d < .16) ? 1 : 0); }
    return z;
  };
  const side = (x, y) => { const d = Math.max(y - S.beltY, -.03); return T.cabin(x) - tumble[0] * d - tumble[1] * d * Math.abs(d); };
  const low = (x, z) => { const k = smooth((x - xm) / .9); return T.hood(x + ph(z) * k) - lerp(pd(z), pc(z), k); };
  const roof = (x, z) => { const q = z / .7, b = x > S.roofMid ? bow[0] * smooth((x - S.roofMid) / 1.1) : -bow[1] * smooth((S.roofMid - x) / 1.2); return T.roof(x + b * q * q) - roofCrown * q * q; };
  // 뒷유리가 서 있는 차(SUV, 승합차)는 back(높이마다의 뒤끝)으로, 세단은 지붕 곡선이 그대로 흘러내려 끝난다
  const pb = S.back && pow(S.backCurve), lb = S.back && lean(S.backCurve);
  const tilt = y => { const s = T.back.slope(y); return .95 / Math.sqrt(1 + Math.min(s * s, 9)); };
  const xEnd = S.roof[S.roof.length - 1][0];
  const f = (x, y, z) => {
    if (z < 0) z = -z;
    // 지붕 쪽 함수 G는 아래로 멀어질수록, 차체 쪽 함수 A는 위로 멀어질수록 커진다. 결과에 영향이 없을 만큼 크면 계산을 건너뛴다
    const hs = T.hood.slope(x), dT = (y - low(x, z)) / Math.sqrt(1 + Math.min(hs * hs, 9)), low0 = S.beltY - .30 - y; let G = 1e9;
    if (low0 < R.belt + .1) { const rs = T.roof.slope(x), dS = (z - side(x, y)) * .9, dU = (y - roof(x, z)) / Math.sqrt(1 + rs * rs); G = smax(dS, dU, R.roof); G = S.back ? smax(G, (T.back(y) + pb(z) - x) * lb(z) * tilt(y), R.back) : smax(G, S.cabinX[0] - x, .02); G = smax(G, x - xEnd, .02); G = smax(G, low0, .04); if (dT > G + R.belt) return G; }
    const fore = x > xm, dW = z - wall(x, y);
    let A = smax(dW, dT, lerp(R.deck, R.hood, smooth(x - xm + .5))); A = smax(A, fore ? (x - T.nose(y) + pn(z)) * ln(z) : (T.tail(y) + pt(z) - x) * lt(z), fore ? R.nose : R.tail); A = smax(A, T.bottom(x) - y, R.bottom);
    return G > A + R.belt ? A : smin(A, G, R.belt);
  };
  const grad = (x, y, z, o) => { const e = .007; o[0] = f(x + e, y, z) - f(x - e, y, z); o[1] = f(x, y + e, z) - f(x, y - e, z); o[2] = z < 1e-6 ? 0 : f(x, y, z + e) - f(x, y, z - e); const l = Math.sqrt(o[0] * o[0] + o[1] * o[1] + o[2] * o[2]) || 1; const k = l / (2 * e); o[0] /= l; o[1] /= l; o[2] /= l; return k; };
  const settle = (p, n, times) => { for (let i = 0; i < times; i++) { const k = grad(p[0], p[1], p[2], n), d = f(p[0], p[1], p[2]) / Math.max(.5, k); const m = clamp(d, -.02, .02); p[0] -= n[0] * m; p[1] -= n[1] * m; if (p[2] > 1e-6) p[2] = Math.max(0, p[2] - n[2] * m); } grad(p[0], p[1], p[2], n); };
  // 바깥의 한 점에서 d 방향으로 나아가 처음 만나는 표면
  const cast = (o, d, max) => { let t = 0, a = f(...o); max = max || 30; if (a <= 0) return null; while (t < max) { const s = clamp(a * .6, .004, .5), u = t + s, b = f(o[0] + d[0] * u, o[1] + d[1] * u, o[2] + d[2] * u); if (b <= 0) { let p = t, q = u; for (let i = 0; i < 24; i++) { const m = (p + q) / 2; f(o[0] + d[0] * m, o[1] + d[1] * m, o[2] + d[2] * m) > 0 ? p = m : q = m; } return [o[0] + d[0] * p, o[1] + d[1] * p, o[2] + d[2] * p]; } t = u; a = b; } return null; };
  const zAt = (x, y) => { let a = 0, b = 1.2; if (f(x, y, 0) > 0) return 0; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; f(x, y, m) < 0 ? a = m : b = m; } return a; };
  const yT = x => { let a = .5, b = 2.4; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; f(x, m, 0) < 0 ? a = m : b = m; } return a; };
  return { f, grad, settle, cast, zAt, yT, wall, side, belt: () => S.beltY, bottom: T.bottom };
}

// 표면을 삼각형으로 바꾼다(surface nets). 표면에서 먼 덩어리는 건너뛴다. 거리 값이 실제 거리의 두 배 가까이 나오는 모서리가 있어, 기준을 줄이면 그 자리에 구멍이 난다
function mesh(F, S, h) {
  const B = 4, X0 = -.12, Y0 = .08, nx = Math.ceil((S.length + .24) / h / B) * B, ny = Math.ceil((S.height + .06 - Y0) / h / B) * B, nz = Math.ceil(1.08 / h / B) * B, sx = nx + 1, sy = ny + 1, V = new Float32Array(sx * sy * (nz + 1)).fill(1), at = (i, j, k) => i + sx * (j + sy * k), Z0 = -h / 2;
  const near = [];
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const m = B / 2, v = F.f(X0 + (i + m) * h, Y0 + (j + m) * h, Math.max(0, Z0 + (k + m) * h));
    if (Math.abs(v) > h * B * 2.2) { if (v < 0) for (let c = 0; c <= B; c++) for (let b = 0; b <= B; b++) for (let a = 0; a <= B; a++) V[at(i + a, j + b, k + c)] = -1; } else near.push(i, j, k);
  }
  for (let q = 0; q < near.length; q += 3) for (let c = 0; c <= B; c++) for (let b = 0; b <= B; b++) for (let a = 0; a <= B; a++) { const i = near[q] + a, j = near[q + 1] + b, k = near[q + 2] + c, o = at(i, j, k); if (V[o] === 1 || V[o] === -1) V[o] = F.f(X0 + i * h, Y0 + j * h, Z0 + k * h); }
  const id = new Map(), pos = [], nor = [], idx = [], E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]], cell = new Float64Array(8), n = [0, 0, 0];
  for (let q = 0; q < near.length; q += 3) for (let c = 0; c < B; c++) for (let b = 0; b < B; b++) for (let a = 0; a < B; a++) {
    const i = near[q] + a, j = near[q + 1] + b, k = near[q + 2] + c; let neg = 0; for (let m = 0; m < 8; m++) { cell[m] = V[at(i + (m & 1), j + (m >> 1 & 1), k + (m >> 2))]; if (cell[m] < 0) neg++; } if (!neg || neg === 8) continue;
    let x = 0, y = 0, z = 0, s = 0; for (const [u, v] of E) if (cell[u] < 0 !== cell[v] < 0) { const t = cell[u] / (cell[u] - cell[v]); x += lerp(u & 1, v & 1, t); y += lerp(u >> 1 & 1, v >> 1 & 1, t); z += lerp(u >> 2, v >> 2, t); s++; }
    const p = [X0 + (i + x / s) * h, Y0 + (j + y / s) * h, k ? Z0 + (k + z / s) * h : 0]; F.settle(p, n, 2); id.set(at(i, j, k), pos.length / 3); pos.push(...p); nor.push(...n);
  }
  const quad = (a, b, c, d, flip) => { if (a == null || b == null || c == null || d == null) return; flip ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c); };
  for (const [o] of id) { const i = o % sx, j = (o / sx | 0) % sy, k = o / (sx * sy) | 0, v = V[o], G = (a, b, c) => id.get(at(i - a, j - b, k - c));
    if (v < 0 !== V[at(i + 1, j, k)] < 0 && k) quad(G(0, 1, 1), G(0, 0, 1), G(0, 1, 0), G(0, 0, 0), v > 0);
    if (v < 0 !== V[at(i, j + 1, k)] < 0 && k) quad(G(1, 0, 1), G(0, 0, 1), G(1, 0, 0), G(0, 0, 0), v < 0);
    if (v < 0 !== V[at(i, j, k + 1)] < 0) quad(G(1, 1, 0), G(0, 1, 0), G(1, 0, 0), G(0, 0, 0), v > 0);
  }
  return { pos, nor, idx };
}

// ---- 표면 위의 무늬(창, 램프, 이음선)
const DIR = { side: [0, 0, 1], top: [0, 1, 0], front: [1, 0, 0], rear: [-1, 0, 0], fc: [.707, 0, .707], rc: [-.707, 0, .707], hood: [.5, .866, 0], deck: [-.5, .866, 0] };
function plane(d) { const D = DIR[d], l = Math.hypot(...D), n = D.map(q => q / l), h = Math.hypot(n[0], n[2]) || 1, u = Math.abs(n[1]) > .9 ? [1, 0, 0] : [n[2] / h, 0, -n[0] / h], v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]]; return { n, u, v, to: p => [p[0] * u[0] + p[1] * u[1] + p[2] * u[2], p[0] * v[0] + p[1] * v[1] + p[2] * v[2]], back: (a, b, far) => [a * u[0] + b * v[0] + n[0] * far, a * u[1] + b * v[1] + n[1] * far, a * u[2] + b * v[2] + n[2] * far] }; }
// 모서리를 둥글린 곡선. 점마다 세 번째 값이 있으면 그 반경, 없으면 r
function round(P, r, closed) {
  const o = [], n = P.length; P.forEach((c, i) => { const p = P[(i + n - 1) % n], q = P[(i + 1) % n], rr = c[2] == null ? r : c[2]; if (!rr || (!closed && (!i || i === n - 1))) { o.push([c[0], c[1]]); return; }
    const la = Math.hypot(p[0] - c[0], p[1] - c[1]), lb = Math.hypot(q[0] - c[0], q[1] - c[1]), a = Math.min(rr, la * .5) / la, b = Math.min(rr, lb * .5) / lb, A = [lerp(c[0], p[0], a), lerp(c[1], p[1], a)], Q = [lerp(c[0], q[0], b), lerp(c[1], q[1], b)];
    for (let k = 0; k <= 6; k++) { const t = k / 6, m = 1 - t; o.push([m * m * A[0] + 2 * m * t * c[0] + t * t * Q[0], m * m * A[1] + 2 * m * t * c[1] + t * t * Q[1]]); } }); return o;
}
function pattern(k) { // 투영면에서 도형까지의 거리. 안쪽이 음수
  const P = plane(k.from), L = k.line, C = round((k.at || L).map(p => { const q = P.to(p); return p[3] == null ? q : [q[0], q[1], p[3]]; }), k.r == null ? .02 : k.r, !L), n = C.length, w = L ? (k.w || .01) / 2 : 0; let bb = [1e9, 1e9, -1e9, -1e9]; for (const c of C) bb = [Math.min(bb[0], c[0]), Math.min(bb[1], c[1]), Math.max(bb[2], c[0]), Math.max(bb[3], c[1])];
  const E = []; for (let i = L ? 1 : 0, j = L ? 0 : n - 1; i < n; j = i++) { const p = C[j], x = C[i][0] - p[0], y = C[i][1] - p[1]; E.push(p[0], p[1], x, y, 1 / (x * x + y * y || 1)); }
  const pad = .05 + w, U = P.u, W = P.v, O = P.n, face = k.face || .08, d = (x, y, z, nx, ny, nz) => {
    const a = x * U[0] + y * U[1] + z * U[2], b = x * W[0] + y * W[1] + z * W[2]; if (a < bb[0] - pad || b < bb[1] - pad || a > bb[2] + pad || b > bb[3] + pad || nx * O[0] + ny * O[1] + nz * O[2] < face) return 1;
    let m = 1e9, inside = false; for (let i = 0; i < E.length; i += 5) { const ex = E[i + 2], ey = E[i + 3], wx = a - E[i], wy = b - E[i + 1], t = clamp((wx * ex + wy * ey) * E[i + 4], 0, 1), dx = wx - ex * t, dy = wy - ey * t, e = dx * dx + dy * dy; if (e < m) m = e; if (!L && wy < 0 !== wy < ey && wx < ex * wy / ey) inside = !inside; }
    m = Math.sqrt(m); m = L ? m - w : inside ? -m : m; return k.max ? Math.max(m, x - k.max[0], y - k.max[1], z - k.max[2]) : m;
  };
  const on = (M, i) => { const p = M.pos, n = M.nor; i *= 3; return d(p[i], p[i + 1], p[i + 2], n[i], n[i + 1], n[i + 2]); };
  return { on, C, P };
}
// 무늬 경계 근처의 변을 반으로 나눈다. 이웃 삼각형이 같은 변을 함께 나누므로 틈이 생기지 않는다
function refine(M, F, dist, limit, s) { // s = 꼭짓점마다 경계까지의 거리. 다음 번에도 이어서 쓴다
  const n = M.pos.length / 3, mid = new Map(), out = [], q = [0, 0, 0]; for (let i = s.length; i < n; i++) s.push(dist(i));
  const cut = (a, b) => { const k = a < b ? a * 4194304 + b : b * 4194304 + a; if (mid.has(k)) return mid.get(k); let m = -1; const A = a * 3, B = b * 3, l = Math.hypot(M.pos[A] - M.pos[B], M.pos[A + 1] - M.pos[B + 1], M.pos[A + 2] - M.pos[B + 2]); const bend = M.nor[A] * M.nor[B] + M.nor[A + 1] * M.nor[B + 1] + M.nor[A + 2] * M.nor[B + 2]; if (l > limit && (Math.min(s[a], s[b]) < l * .75 || bend < .987)) { const p = [0, 1, 2].map(i => (M.pos[A + i] + M.pos[B + i]) / 2), z = p[2] < 1e-6; F.settle(p, q, 1); if (z) p[2] = 0; m = M.pos.length / 3; M.pos.push(...p); M.nor.push(...q); } mid.set(k, m); return m; };
  const I = M.idx; for (let t = 0; t < I.length; t += 3) { const a = I[t], b = I[t + 1], c = I[t + 2], x = cut(a, b), y = cut(b, c), z = cut(c, a), k = (x >= 0) + (y >= 0) + (z >= 0);
    if (!k) out.push(a, b, c); else if (k === 3) out.push(a, x, z, x, b, y, z, y, c, x, y, z); else if (k === 1) x >= 0 ? out.push(a, x, c, x, b, c) : y >= 0 ? out.push(a, b, y, a, y, c) : out.push(a, b, z, b, c, z); else x < 0 ? out.push(a, b, y, a, y, z, z, y, c) : y < 0 ? out.push(a, x, z, x, b, c, x, c, z) : out.push(b, y, x, a, x, y, a, y, c); }
  M.idx = out;
}
// 삼각형 묶음을 거리 0인 선에서 둘로 자른다
function split(M, idx, dist, edge) {
  const n = M.pos.length / 3, s = new Float64Array(n).fill(NaN), S = i => { let v = s[i]; if (v !== v) { v = dist(i); if (Math.abs(v) < 2e-5) v = -2e-5; s[i] = v; } return v; }, inn = [], out = [], mid = new Map();
  const cross = (a, b) => { const k = a < b ? a * 4194304 + b : b * 4194304 + a; let m = mid.get(k); if (m != null) return m; const t = S(a) / (S(a) - S(b)); m = M.pos.length / 3; for (let i = 0; i < 3; i++) M.pos.push(lerp(M.pos[a * 3 + i], M.pos[b * 3 + i], t)); const n = [0, 1, 2].map(i => lerp(M.nor[a * 3 + i], M.nor[b * 3 + i], t)), l = Math.hypot(...n) || 1; M.nor.push(n[0] / l, n[1] / l, n[2] / l); mid.set(k, m); return m; };
  for (let t = 0; t < idx.length; t += 3) { const a = idx[t], b = idx[t + 1], c = idx[t + 2], p = S(a), q = S(b), r = S(c), k = (p < 0) + (q < 0) + (r < 0); if (k === 0 || k === 3 || p === 1 || q === 1 || r === 1) { (k === 3 ? inn : out).push(a, b, c); continue; }
    const one = k === 1, [A, B, C] = p < 0 === one ? [a, b, c] : q < 0 === one ? [b, c, a] : [c, a, b], x = cross(A, B), y = cross(A, C); (one ? inn : out).push(A, x, y); (one ? out : inn).push(x, B, C, x, C, y); if (edge) edge.push(x, y); }
  return [inn, out];
}

// 차체 전체: 재질 이름별 삼각형, 트렁크 문 묶음, 이음선
function build(S, h, fine) {
  const F = field(S), M = mesh(F, S, h), pats = S.parts.filter(k => !k.seam).map(k => ({ k, ...pattern(k) })), P = i => [M.pos[i * 3], M.pos[i * 3 + 1], M.pos[i * 3 + 2]];
  const lid = S.lid, zl = table(lid.half, .03), lidD = i => { const x = M.pos[i * 3], y = M.pos[i * 3 + 1], z = M.pos[i * 3 + 2]; return x > lid.hinge + .1 ? 1 : Math.max(z - zl(y), lid.from - y, x - lid.hinge); };
  const wheel = i => { const x = M.pos[i * 3], y = M.pos[i * 3 + 1]; let m = 1; if (M.pos[i * 3 + 2] >= .5) for (const c of S.axle) m = Math.min(m, Math.max(len(x - c, y - S.tyre) - S.archR, y > S.tyre ? -1 : Math.abs(x - c) - S.archR)); return m; };
  const near = []; for (const [lim] of fine) refine(M, F, i => { let m = Math.min(Math.abs(wheel(i)), Math.abs(lidD(i))); for (const p of pats) m = Math.min(m, Math.abs(p.on(M, i))); return m; }, lim, near);
  let [, rest] = split(M, M.idx, wheel); let bins = { paint: rest };
  for (const p of pats) { const from = p.k.of || 'paint'; if (!bins[from]) continue; const [a, b] = split(M, bins[from], i => p.on(M, i)); bins[from] = b; bins[p.k.name] = (bins[p.k.name] || []).concat(a); }
  const gate = {}, edge = []; for (const k in bins) { const [a, b] = split(M, bins[k], lidD, edge); bins[k] = b; if (a.length) gate[k] = a; }
  // 이음선: 표면에 붙인 가는 띠
  const seams = S.parts.filter(k => k.seam).map(k => { const Q = pattern({ ...k, line: k.seam }), w = (k.w || .004) / 2, C = [], pos = [], idx = [], q = [0, 0, 0]; for (let i = 1; i < Q.C.length; i++) { const a = Q.C[i - 1], b = Q.C[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .02)); for (let j = i > 1 ? 1 : 0; j <= n; j++) C.push([lerp(a[0], b[0], j / n), lerp(a[1], b[1], j / n)]); }
    const pts = C.map(c => F.cast(Q.P.back(c[0], c[1], 6), Q.P.n.map(e => -e), 8)).filter(p => p && p[2] > -.01); pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; F.grad(...p, q); const s = [t[1] * q[2] - t[2] * q[1], t[2] * q[0] - t[0] * q[2], t[0] * q[1] - t[1] * q[0]], l = Math.hypot(...s) || 1; for (const m of [w, -w]) pos.push(p[0] + s[0] / l * m + q[0] * .0012, p[1] + s[1] / l * m + q[1] * .0012, p[2] + s[2] / l * m + q[2] * .0012); if (i) { const e = i * 2; idx.push(e - 2, e - 1, e, e, e - 1, e + 1); } });
    return { pos, idx, gate: !!k.gate }; });
  return { F, M, bins, gate, edge: edge.map(P), seams };
}
// 판정이 트렁크 문 안쪽 면으로 보는 선(fit.js의 lid)이 차체 밖으로 나오면 실은 가구가 뒷유리를 뚫어 보인다. 그 선이 모두 차체 안에 들게 하려면 차체를 얼마나 뒤로 물려야 하는지 잰다(m)
function inset(F, sp, LIP) {
  const base = sp.ground / 1e3, w = sp.openW / 2e3, line = [[0, sp.sill - 50], ...sp.lid], ys = [0, .5].flatMap(t => line.slice(1).map((q, i) => [line[i][0] + (q[0] - line[i][0]) * t, line[i][1] + (q[1] - line[i][1]) * t])).concat([line[3]]); let E = 0;
  for (const [x, y] of ys) for (const z of [0, w * .5, w * .85, w]) { const q = F.cast([-1, base + y / 1e3, z], [1, 0, 0], 3); if (q) E = Math.max(E, q[0] + .05 - LIP - x / 1e3); }
  return E;
}
// 바퀴집 벽의 바깥 끝. 차 옆면 바로 안쪽이고, 바닥 아래처럼 옆면이 없는 높이는 바닥 바로 위에서 잰다. in_은 벽의 안쪽 끝
function wellZ(F, x, y, in_) { return Math.max(F.zAt(x, Math.max(y, F.bottom(x) + .08)) - .006, in_ + .2); }
// 픽업: 사진에 맞춘 차체(bed 값이 있는 모양)에 판정 치수로 적재함 자리를 잡는다. 옆벽 윗선(bed.rail)은 사진에서, 깊이와 길이와 폭은 판정에서 오고, 바닥은 윗선에서 깊이만큼 내려 그린다
// bed.x는 닫은 뒷문의 안쪽 면(바닥의 뒤쪽 끝), bed.half는 옆벽 안쪽 면, bed.gate는 뒷문의 반폭이다. 판정의 입구 폭보다 좁게는 그리지 않는다
function bed(S, v, sp, LIP) {
  const B = S.bed, depth = v.dims.ceilingHeight.value / 1e3, len = v.dims.lengthUp.value / 1e3, ow = sp.openW / 2e3, G = B.rail - depth, x0 = B.x, front = x0 + len, in_ = Math.max(ow, B.half || 0), gate = Math.min(Math.max(ow + .003, B.gate || 0), in_);
  const hole = { name: 'open', from: 'top', r: 0, at: [[x0 - .002, 0, -.1], [front, 0, -.1], [front, 0, in_, .03], [x0 - .002, 0, in_]] }; // 적재함 위는 뚫는다. 안쪽은 carbed.js가 그린다
  return { S: { ...S, lid: { hinge: x0 + .004, from: G - .035, half: [[0, gate], [3, gate]] }, parts: [hole].concat(S.parts) }, E: x0 - LIP, G, rail: B.rail, depth, len, x0, front, in_, gate, sail: B.sail, well: v.dims.floorWidth.value / 2e3, key: [depth, len, ow].join() };
}
g.CarForm = { wellZ, inset, bed, build, field, table, DIR };
})(typeof window === 'undefined' ? globalThis : window);
