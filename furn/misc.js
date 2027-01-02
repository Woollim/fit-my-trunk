// 그 밖의 살림: 거울, 행거, 조명, 화분, 러그, 액자, 파티션, 건조대, 다리미판, 캐리어, 상자, 통, 사다리, 긴 것, 화이트보드, 어항, 트롤리.
// 그리는 법만 담는다. 종류와 변수의 형식은 shapes/misc.js에 있다.
// make의 함수는 (k, s, W, H, D)를 받는다. k는 조각을 모으는 통(furnmodel.js의 kit), s는 빈 곳까지 채운 생김새, W, H, D는 바깥 가로, 높이, 세로(mm).
// 좌표는 x 가로, y 위, z 앞이고 원점은 상자 가운데다. 통이 모든 꼭짓점을 바깥 치수 안으로 누르므로 판정한 크기를 넘지 않는다.
(function (g) {
const { clamp, lerp, shade, legs, legSize } = g.FurnModel.lib, PI = Math.PI;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const rnd = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;

// ---- 통을 돌려 쓰기. 크기를 어느 방향으로 적었든 같은 모양이 나오게 한다
// p[i]는 내 i축(0 x, 1 y, 2 z)이 놓일 실제 축
function axes(k, p) {
  if (p[0] === 0 && p[1] === 1 && p[2] === 2) return k;
  const at = v => { const o = []; o[p[0]] = v[0]; o[p[1]] = v[1]; o[p[2]] = v[2]; return o; }, ax = 'xyz';
  const opt = o => o && { ...o, ...(o.grain !== undefined && { grain: p[o.grain] }), ...(o.ao && { ao: (a, b, c) => { const v = [a, b, c]; return o.ao(v[p[0]], v[p[1]], v[p[2]]); } }) };
  return { raw: k, at,
    box(f, c, x0, x1, y0, y1, z0, z1, o) { const r = at([[x0, x1], [y0, y1], [z0, z1]]); k.box(f, c, r[0][0], r[0][1], r[1][0], r[1][1], r[2][0], r[2][1], opt(o)); },
    rod: (f, c, a, b, ...r) => k.rod(f, c, at(a), at(b), ...r), ball: (f, c, x, y, z, r) => k.ball(f, c, ...at([x, y, z]), r),
    disc: (f, c, x, y, z, r, h, a, seg, o) => k.disc(f, c, ...at([x, y, z]), r, h, ax[p[ax.indexOf(a || 'y')]], seg, opt(o)) };
}
const sortAxes = (W, H, D) => { const s = [W, H, D], pref = [1, 0, 2]; return [0, 1, 2].sort((a, b) => s[b] - s[a] || pref[a] - pref[b]); };
// 긴 변을 y, 가운데 변을 x, 얇은 변을 z로 놓는다. [통, 가로, 높이, 두께]
function tall(k, W, H, D) { const s = [W, H, D], o = sortAxes(W, H, D); return [axes(k, [o[1], o[0], o[2]]), s[o[1]], s[o[0]], s[o[2]]]; }
// 넓은 쪽을 가로로
const wide = (k, W, H, D) => W >= D ? [k, W, H, D] : [axes(k, [2, 1, 0]), D, H, W];
// 판 모양: 서 있으면 넓은 쪽이 가로, 바닥에 눕혔으면 앞면이 위를 본다
function upright(k, W, H, D) { if (H < 150 && H < Math.min(W, D) * .3) return W <= D ? [axes(k, [0, 2, 1]), W, D, H] : [axes(k, [2, 0, 1]), D, W, H]; return wide(k, W, H, D); }

// ---- 직접 만드는 면. 공통 통에는 상자, 원기둥, 공뿐이라 항아리, 갓, 아치 같은 모양은 여기서 꼭짓점을 만든다
function mesh(k, f, c, P, I, o) { const T = g.THREE, q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setIndex(I); q.computeVertexNormals(); (k.raw || k).add(f, c, q, o); }
// 점 수가 같은 고리들을 차례로 잇는다. sharp면 고리마다 모서리를 세우고, cap0과 cap1은 처음과 끝을 막는다
function loft(k, f, c, rings, o = {}) {
  const at = k.at || (v => v), n = rings[0].length, R = o.sharp ? rings.slice(0, -1).flatMap((r, i) => [r, rings[i + 1]]) : rings, step = o.sharp ? 2 : 1, P = [], I = [], Q = [];
  for (const r of R) for (const p of r) P.push(...at(p));
  const V = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], cen = i => { const m = [0, 0, 0]; for (let j = 0; j < n; j++) { const v = V(i * n + j); m[0] += v[0] / n; m[1] += v[1] / n; m[2] += v[2] / n; } return m; };
  const C = R.map((r, i) => cen(i)); let sign = 0;
  for (let i = 0; i + 1 < R.length; i += step) for (let j = 0; j < n; j++) {
    const a = i * n + j, b = i * n + (j + 1) % n, e = (i + 1) * n + (j + 1) % n, d = (i + 1) * n + j, va = V(a), ve = V(e), nr = cross(sub(V(b), va), sub(ve, va)), n2 = cross(sub(ve, va), sub(V(d), va));
    Q.push([a, b, e, d]); sign += dot([nr[0] + n2[0], nr[1] + n2[1], nr[2] + n2[2]], [(va[0] + ve[0] - C[i][0] - C[i + 1][0]) / 2, (va[1] + ve[1] - C[i][1] - C[i + 1][1]) / 2, (va[2] + ve[2] - C[i][2] - C[i + 1][2]) / 2]);
  }
  for (const [a, b, e, d] of Q) sign >= 0 ? I.push(a, b, e, a, e, d) : I.push(a, e, b, a, d, e);
  const cap = (i, way) => { // 고리 i를 막는다. 다른 고리에서 멀어지는 쪽이 바깥이다
    let dir = [0, 0, 0]; for (let q = i + way; q >= 0 && q < R.length && Math.hypot(...dir) < .01; q += way) dir = sub(C[i], C[q]);
    const base = P.length / 3; for (let j = 0; j < n; j++) P.push(...V(i * n + j)); P.push(...C[i]); let nr = [0, 0, 0]; for (let j = 0; j < n; j++) { const q = cross(sub(V(base + j), C[i]), sub(V(base + (j + 1) % n), C[i])); nr = [nr[0] + q[0], nr[1] + q[1], nr[2] + q[2]]; }
    const flip = dot(nr, dir) < 0; for (let j = 0; j < n; j++) flip ? I.push(base + n, base + (j + 1) % n, base + j) : I.push(base + n, base + j, base + (j + 1) % n);
  };
  if (o.cap0) cap(0, 1); if (o.cap1) cap(R.length - 1, -1);
  mesh(k, f, c, P, I, o);
}
// 고리: 타원(y 높이), 모서리를 둥글린 네모
const circle = (rx, rz, y, n = 24, cx = 0, cz = 0) => Array.from({ length: n }, (_, i) => [cx + Math.cos(i / n * 2 * PI) * Math.max(.01, rx), y, cz + Math.sin(i / n * 2 * PI) * Math.max(.01, rz)]);
function rrect(w, d, y, r, m = 4) { w = Math.max(.02, w); d = Math.max(.02, d); r = Math.max(.005, Math.min(r, w / 2, d / 2)); const p = []; [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([sx, sz], q) => { for (let i = 0; i <= m; i++) { const a = (q + i / m) * PI / 2; p.push([sx * (w / 2 - r) + Math.cos(a) * r, y, sz * (d / 2 - r) + Math.sin(a) * r]); } }); return p; }
// 옆모습 [반지름, 높이]를 돌려 만든 모양
const lathe = (k, f, c, prof, o = {}) => loft(k, f, c, prof.map(([r, y]) => circle(r, r, y, o.n || 24, o.cx, o.cz)), o);
// 앞에서 본 윤곽(x, y)을 z에 놓은 고리. 종류가 같으면 크기가 달라도 점 수가 같다
function face(kind, w, h, z, cy = 0, cx = 0) {
  w = Math.max(.1, w); h = Math.max(.1, h); let p;
  if (kind === 'round' || kind === 'oval') { const rx = kind === 'round' ? Math.min(w, h) / 2 : w / 2, ry = kind === 'round' ? rx : h / 2; p = circle(rx, ry, 0, 32).map(([a, , b]) => [a, b]); }
  else if (kind === 'arch') { const ry = Math.min(w / 2, h * .7); p = [[-w / 2, -h / 2], [w / 2, -h / 2]]; for (let i = 0; i <= 20; i++) { const a = i / 20 * PI; p.push([Math.cos(a) * w / 2, h / 2 - ry + Math.sin(a) * ry]); } }
  else p = rrect(w, h, 0, Math.min(5, w / 8, h / 8), 2).map(([a, , b]) => [a, b]);
  return p.map(([a, b]) => [a + cx, b + cy, z]);
}
const plate = (k, f, c, kind, w, h, z0, z1, cy, cx, o) => { if (w > 1 && h > 1 && z1 - z0 > .05) loft(k, f, c, [face(kind, w, h, z0, cy, cx), face(kind, w, h, z1, cy, cx)], { cap0: 1, cap1: 1, sharp: 1, ...o }); };
// 윤곽을 따라 도는 테두리. 너비 e
const rim = (k, f, c, kind, w, h, e, z0, z1, cy) => { const O = z => face(kind, w, h, z, cy), N = z => face(kind, w - 2 * e, h - 2 * e, z, cy); loft(k, f, c, [O(z0), O(z1), N(z1), N(z0), O(z0)], { sharp: 1 }); };
// a에서 b까지 가는 네모 막대. u 쪽 반너비 hw, 그와 수직인 쪽 반너비 ht
function beam(k, f, c, a, b, u, hw, ht, o) {
  const d = sub(b, a), L = Math.hypot(...d); if (!(L > 1) || !(hw > .05 && ht > .05)) return; const dn = d.map(v => v / L), du = dot(u, dn); let uu = u.map((v, i) => v - dn[i] * du); const ul = Math.hypot(...uu); if (ul < 1e-6) return; uu = uu.map(v => v / ul); const vv = cross(dn, uu);
  const ring = p => [[1, 1], [-1, 1], [-1, 1], [-1, -1], [-1, -1], [1, -1], [1, -1], [1, 1]].map(([s, t]) => p.map((v, i) => v + uu[i] * hw * s + vv[i] * ht * t));
  loft(k, f, c, [ring(a), ring(b)], { cap0: 1, cap1: 1, ...o });
}
// 잎. 한 장짜리 면을 모아 한 번에 넣는다. b에서 d 쪽으로 길이 len, 반너비 w, droop만큼 끝이 처진다
function leaves() {
  const P = [], I = [];
  return {
    add(b, d, len, w, droop) {
      const n = 5, l = Math.hypot(...d) || 1, u = d.map(v => v / l), base = P.length / 3; let sd = cross(u, [0, 1, 0]); const sl = Math.hypot(...sd); sd = sl < .05 ? [1, 0, 0] : sd.map(v => v / sl);
      for (let i = 0; i <= n; i++) { const t = i / n, hw = w * Math.sin(PI * Math.pow(t, .7)) + .02, m = [b[0] + u[0] * len * t, b[1] + u[1] * len * t - droop * len * t * t, b[2] + u[2] * len * t]; P.push(m[0] - sd[0] * hw, m[1] + hw * .3, m[2] - sd[2] * hw, m[0], m[1], m[2], m[0] + sd[0] * hw, m[1] + hw * .3, m[2] + sd[2] * hw); }
      for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const a = base + i * 3 + j; I.push(a, a + 1, a + 4, a, a + 4, a + 3); }
    },
    done(k, c) { if (P.length) mesh(k, 'plastic', c, P, I); },
  };
}
// 말아 놓은 것. 길이 L은 y, 단면은 M(x) × S(z)
function roll(k, f, c, L, M, S, o = {}) {
  const y = L / 2, e = Math.min(3, L * .01), ring = (q, yy) => circle(M / 2 * q, S / 2 * q, yy, 28), dk = shade(c, .55);
  loft(k, f, c, [ring(.975, -y + e), ring(.975, y - e)]);
  for (const q of [-1, 1]) { loft(k, f, o.end || shade(c, 1.1), [ring(.975, q * (y - e) - q), ring(.975, q * (y - e))], { cap1: 1 }); for (const t of [.8, .6, .4]) loft(k, 'dark', dk, [ring(t, q * y), ring(t - .045, q * y)]); loft(k, 'dark', '#3a3330', [ring(o.core || .14, q * y), ring(.002, q * y)]); }
  if (o.strap) for (const t of [-.3, .3]) loft(k, 'fabric', shade(c, .6), [ring(1, t * L - Math.min(14, L * .02)), ring(1, t * L + Math.min(14, L * .02))]);
}

// ---- 거울, 액자, 화이트보드: 테두리 안에 면을 끼운 판과 받침
function panel(k0, s, W0, H0, D0, kind) {
  const lying = H0 < 150 && H0 < Math.min(W0, D0) * .3, [k, W, H, D] = upright(k0, W0, H0, D0), x = W / 2, y = H / 2, z = D / 2, f = s.finish, c = s.color, out = s.outline || 'rect';
  const canvas = kind === 'picture' && f === 'fabric', tz = Math.min(D, canvas ? 36 : 28), st = lying || D < 60 ? 'wall' : s.mirrorStand || 'wall', e = canvas ? 0 : kind === 'mirror' ? clamp(Math.min(W, H) * .04, 8, 34) : kind === 'picture' ? clamp(Math.min(W, H) * .06, 10, 60) : clamp(Math.min(W, H) * .02, 6, 16);
  // 판 하나. 크기 w × h, 가운데 높이 cy, 앞면 zf. lean만큼 위가 뒤로 눕는다
  const slab = (w, h, cy, zf, lean) => {
    const y0 = cy - h / 2, kk = lean ? { raw: k.raw || k, at: v => (k.at || (q => q))([v[0], v[1], v[2] - (v[1] - y0) / h * lean]) } : k, iw = w - 2 * e + (e ? 2 : 0), ih = h - 2 * e + (e ? 2 : 0), zs = zf - (e ? Math.min(5, tz * .2) : 0), zm = zf - tz * .55;
    if (e) rim(kk, f, c, out, w, h, e, zf - tz, zf, cy);
    plate(kk, canvas ? 'fabric' : 'paint', canvas ? c : '#8a7a68', out, iw, ih, zf - tz + (e ? 1.5 : 0), zm, cy);
    if (kind === 'mirror') plate(kk, 'metal', '#e6edf1', out, iw, ih, zm, zs, cy);
    if (kind === 'whiteboard') { plate(kk, 'plastic', s.frontColor, out, iw, ih, zm, zs, cy); if (!lean) k.box('metal', c, -w * .42, w * .42, y0 + 1, y0 + Math.min(11, h * .05), zf - 1, Math.min(zf + 34, z), { r: 2 }); }
    if (kind === 'picture') { // 여백, 그림 바탕, 코드로 그린 추상 도형 셋
      const q = out === 'rect' ? 1 : .7, pw = iw * (canvas ? 1 : .74) * q, ph = ih * (canvas ? 1 : .74) * q, m = Math.min(pw, ph), z1 = zs - 3;
      if (!canvas) plate(kk, 'paint', s.topColor, out, iw, ih, zm, z1 - 1.5, cy);
      plate(kk, 'paint', s.frontColor, canvas ? out : 'rect', pw, ph, canvas ? zm : z1 - 1.5, z1, cy);
      plate(kk, 'paint', '#c8553d', 'round', m * .36, m * .36, z1, zs - 1.2, cy + ph * .16, -pw * .17); plate(kk, 'paint', '#28536b', 'rect', pw * .56, ph * .2, z1, zs - 1.2, cy - ph * .24, pw * .04); plate(kk, 'paint', '#e3b23c', 'arch', m * .24, ph * .36, z1, zs - 1.2, cy + ph * .1, pw * .22);
    }
  };
  if (st === 'wheels' && D > 150 && H > 400) { // 양쪽 기둥과 바퀴 달린 발 사이에 판을 건다
    const pw = clamp(W * .05, 14, 30), fy = -y + 44, ph = clamp(H * .02, 18, 30), yb = fy + ph + clamp(H * .03, 10, 60);
    for (const q of [-1, 1]) { const xa = q < 0 ? -x : x - pw; k.box(f, c, xa, xa + pw, fy, fy + ph, -z, z, { r: 4 }); k.box(f, c, xa, xa + pw, fy + ph, y * .45, -pw / 2, pw / 2, { r: 3, grain: 1 }); for (const v of [-1, 1]) k.disc('plastic', '#2a2b2e', xa + pw / 2, -y + 22, v * (z - 24), 22, 18, 'x', 18); k.disc('metal', '#8c9095', xa + pw / 2, y * .45 - pw, 0, pw * .4, pw + 1, 'x', 14); }
    k.box(f, c, -x + pw, x - pw, fy + 4, fy + ph - 4, -9, 9, { r: 3 }); slab(W - 2 * pw - 10, y - yb, (y + yb) / 2, tz / 2, 0); return;
  }
  if (st === 'easel') { const lean = (D - tz) * .35, r = clamp(W * .02, 5, 11), px = W * .28, zt = z - tz - lean * .72; slab(W, H, 0, z, lean); for (const q of [-1, 1]) k.rod(f, c, [q * px, y * .44, zt], [q * px, -y + r, -z + r], r, r, 10); k.rod(f, c, [-px, -y + r, -z + r], [px, -y + r, -z + r], r, r, 10); k.rod(f, c, [-px, y * .44, zt], [px, y * .44, zt], r, r, 10); return; }
  slab(W, H, 0, kind === 'whiteboard' ? z - Math.min(34, D - tz) : z, st === 'lean' ? D - tz : 0);
}

g.FurnModel.family({ kind: {}, make: {
  mirror(k, s, W, H, D) { panel(k, s, W, H, D, 'mirror'); },
  picture(k, s, W, H, D) { panel(k, s, W, H, D, 'picture'); },
  whiteboard(k, s, W, H, D) { panel(k, s, W, H, D, 'whiteboard'); },

  // 행거: 봉 하나, 2단, 두 줄, 기둥형, A자, 커버
  rack(k0, s, W0, H, D0) {
    const [k, W, , D] = wide(k0, W0, H, D0), x = W / 2, y = H / 2, z = D / 2, f = s.finish, c = s.color, st = s.rackStyle || 'single', r = clamp(Math.min(W, D, H) * .03, 5, 14), wheel = s.legs === 'caster' && H > 400, yb = -y + (wheel ? 44 : 0);
    const shelf = (yy, zs) => { for (const q of [-1, 1]) { k.rod(f, c, [-x + r, yy, q * zs], [x - r, yy, q * zs], r * .7, r * .7, 8); k.rod(f, c, [q * (x - r), yy, -zs], [q * (x - r), yy, zs], r * .7, r * .7, 8); } const m = clamp(Math.round(zs / 45), 2, 6); for (let i = 1; i < m; i++) k.rod(f, c, [-x + r, yy, lerp(-zs, zs, i / m)], [x - r, yy, lerp(-zs, zs, i / m)], r * .35, r * .35, 6); };
    const wheels = xs => { if (wheel) for (const px of xs) for (const q of [-1, 1]) { k.disc('plastic', '#2a2b2e', px, -y + 22, q * (z - 20), 22, 18, 'x', 18); k.rod('metal', '#8c9095', [px, -y + 22, q * (z - 20)], [px, yb + r, q * (z - 20)], 5, 5, 8); } };
    if (st === 'pole') { // 둥근 받침, 기둥, 위와 가운데의 고리
      const m = Math.min(x, z), pr = clamp(m * .09, 8, 22), bh = Math.min(34, H * .05); lathe(k, f, c, [[m * .8, -y], [m * .8, -y + bh * .3], [m * .45, -y + bh * .75], [pr, -y + bh]], { cap0: 1, n: 28 });
      k.rod(f, c, [0, -y + bh - 2, 0], [0, y - pr * 1.4, 0], pr, pr * .85, 14); k.ball(f, c, 0, y - pr * 1.5, 0, pr * 1.5);
      for (const [n, ya, yc, rad, a0] of [[6, y - H * .16, y - H * .07, m * .92, 0], [3, y - H * .4, y - H * .33, m * .6, .5]]) for (let i = 0; i < n; i++) { const a = a0 + i / n * 2 * PI, p = [Math.cos(a) * rad, yc, Math.sin(a) * rad]; k.rod(f, c, [0, ya, 0], p, pr * .5, pr * .42, 8); k.ball(f, c, p[0], p[1], p[2], pr * .62); }
      return;
    }
    if (st === 'a') { // 양 끝의 A자 다리와 윗봉, 아래 선반
      const lr = clamp(r * 1.25, 8, 18); for (const q of [-1, 1]) for (const e of [-1, 1]) k.rod(f, c, [q * (x - lr), y - lr * 1.6, e * lr * .5], [q * (x - lr), -y, e * (z - lr)], lr, lr, 12); k.rod(f, c, [-x, y - lr, 0], [x, y - lr, 0], lr, lr, 12);
      for (const t of s.rackShelf === 'both' ? [.16, .42] : s.rackShelf === 'none' ? [] : [.16]) { const yy = lerp(-y, y, t), zs = (z - lr) * (1 - t) - lr * .3; k.box(f, c, -x + lr * 2, x - lr * 2, yy - 9, yy + 9, -zs, zs, { r: 3 }); }
      if (s.rackShelf === 'none') for (const e of [-1, 1]) k.rod(f, c, [-x + lr, lerp(-y, y, .2), e * (z - lr) * .8], [x - lr, lerp(-y, y, .2), e * (z - lr) * .8], lr * .7, lr * .7, 10);
      return;
    }
    if (st === 'cover') { // 천 커버와 지퍼, 아래로 나온 다리
      const y0 = yb + Math.min(90, H * .08), fc = s.frontColor, dk = shade(fc, .5), zy = y - H * .07; k.box('fabric', fc, -x, x, y0, y, -z, z - 1.5, { r: Math.min(36, D * .16), seg: 2 });
      k.box('dark', dk, -2.5, 2.5, y0 + 16, zy, z - 1.5, z, { r: .5 }); k.box('dark', dk, -x * .78, x * .78, zy - 2.5, zy + 2.5, z - 1.5, z, { r: .5 }); for (const q of [-1, 1]) k.box('metal', '#b9bcc0', q * 9 - 4, q * 9 + 4, y0 + 40, y0 + 64, z - 1.5, z, { r: 1 });
      for (const q of [-1, 1]) { for (const e of [-1, 1]) k.rod(f, c, [q * (x - r * 2), yb + r, e * (z - r * 2)], [q * (x - r * 2), y0 + 4, e * (z - r * 2)], r, r, 10); k.rod(f, c, [q * (x - r * 2), yb + r, -z + r], [q * (x - r * 2), yb + r, z - r], r, r, 10); }
      wheels([-x + r * 2, x - r * 2]); return;
    }
    const twin = st === 'twin', zs = twin ? [-(z - r), z - r] : [0], top = y - r, both = s.rackShelf === 'both', bar = both ? top - clamp(H * .07, 30, 120) : top;
    for (const q of [-1, 1]) { const px = q * (x - r); for (const pz of zs) k.rod(f, c, [px, yb + r, pz], [px, top, pz], r, r, 12); k.rod(f, c, [px, yb + r, -z + r], [px, yb + r, z - r], r, r, 12); if (twin && !both) k.rod(f, c, [px, top, -z + r], [px, top, z - r], r, r, 12); if (!wheel) for (const e of [-1, 1]) k.ball('plastic', '#2a2b2e', px, yb + r, e * (z - r), r * 1.15); }
    for (const pz of zs) k.rod(f, c, [-x + r, bar, pz], [x - r, bar, pz], r * .9, r * .9, 12);
    if (st === 'double') k.rod(f, c, [-x + r, lerp(yb, top, .48), 0], [x - r, lerp(yb, top, .48), 0], r * .9, r * .9, 12);
    if (both) shelf(top, z - r); if (s.rackShelf !== 'none') shelf(yb + r + clamp(H * .06, 20, 110), (z - r) * .85);
    wheels([-x + r, x - r]);
  },

  // 스탠드 조명: 곧은 기둥, 아치, 삼각대, 위로 열린 갓
  lamp(k0, s, W0, H, D0) {
    const [k, W, , D] = wide(k0, W0, H, D0), x = W / 2, y = H / 2, z = D / 2, f = s.finish, c = s.color, st = s.lampStyle || 'straight', sh = s.lampShade || 'drum', m = Math.min(W, D), pr = clamp(m * .03, 4, 13), tf = s.topFinish, tc = s.topColor, glow = '#fff3cf';
    const shadeAt = (cx, y0, y1, rs, up) => { // 갓. 아래 y0, 위 y1, 반지름 rs
      const hs = y1 - y0, o = { cx, n: 28 };
      if (sh === 'none') { k.ball('plastic', glow, cx, (y0 + y1) / 2, 0, Math.min(rs * .5, hs * .45, 45)); return; }
      if (sh === 'globe') { const br = Math.min(rs, hs / 2); k.ball('plastic', tf === 'fabric' ? '#f6f3ea' : tc, cx, up ? y0 + br : y1 - br, 0, br); return; }
      if (sh === 'dome') { const p = []; for (let i = 0; i <= 6; i++) { const a = i / 6 * PI / 2; p.push(up ? [Math.max(.03, Math.sin(a)) * rs, y0 + (1 - Math.cos(a)) * hs] : [Math.max(.03, Math.cos(a)) * rs, y0 + Math.sin(a) * hs]); } lathe(k, tf, tc, p, o); k.ball('plastic', glow, cx, y0 + hs * (up ? .55 : .3), 0, Math.min(rs * .3, 40)); return; }
      const q = sh === 'cone' ? .45 : .9; lathe(k, tf, tc, up ? [[rs * q, y0], [rs, y1]] : [[rs, y0], [rs * q, y1]], o); k.ball('plastic', glow, cx, (y0 + y1) / 2, 0, Math.min(rs * .28, hs * .3, 40));
      for (let i = 0; i < 3; i++) k.rod('metal', '#8c9095', [cx, y1 - hs * .18, 0], [cx + Math.cos(i * 2.094) * rs * (up ? 1 : q), y1 - 2, Math.sin(i * 2.094) * rs * (up ? 1 : q)], 2.2, 2.2, 5);
    };
    const rs = st === 'arc' ? clamp(z, 30, Math.max(30, W * .2)) : m / 2, hs = sh === 'globe' ? Math.min(rs * 2, H * .4) : clamp(rs * (sh === 'dome' ? .7 : 1.1), 20, H * .3), bh = clamp(H * .015, 6, 26);
    if (st === 'arc') { // 한쪽의 무거운 받침에서 크게 휘어 반대쪽 위에 갓이 매달린다
      const rb = clamp(z * .9, 20, 190), bx = -x + rb, xe = x - rs, yt = y - pr, ya = -y + H * .3, drop = Math.min(40, H * .03);
      k.disc(f === 'metal' ? 'paint' : f, f === 'metal' ? '#e9e6e0' : c, bx, -y + bh, 0, rb, bh * 2, 'y', 32); let p = [bx, -y + bh * 2, 0];
      for (let i = 0; i <= 14; i++) { const a = i / 14 * PI / 2, q = i ? [bx + (xe - bx) * (1 - Math.cos(a)), ya + (yt - ya) * Math.sin(a), 0] : [bx, ya, 0]; k.rod(f, c, p, q.map((v, j) => v + (q[j] - p[j]) * .06), pr, pr, 10); p = q; }
      k.rod(f, c, [xe, yt, 0], [xe, yt - drop, 0], pr * .6, pr * .6, 8); shadeAt(xe, yt - drop - hs, yt - drop, rs, false); return;
    }
    const y0 = y - hs;
    if (st === 'tripod') { const hub = y0 - clamp(H * .04, 8, 60), lr = clamp(m * .025, 5, 14); for (let i = 0; i < 3; i++) { const a = PI / 2 + i * 2 * PI / 3; k.rod(s.legFinish, s.legColor, [Math.cos(a) * (x - lr), -y, Math.sin(a) * (z - lr)], [Math.cos(a) * lr * 1.4, hub, Math.sin(a) * lr * 1.4], lr * .75, lr, 10); } k.disc(f, c, 0, hub, 0, lr * 3, lr * 2.4, 'y', 20); k.rod(f, c, [0, hub, 0], [0, y0 + hs * .4, 0], pr * .8, pr * .8, 10); shadeAt(0, y0, y, rs, false); return; }
    lathe(k, f, c, [[clamp(m * .34, 20, 180), -y], [clamp(m * .34, 20, 180), -y + bh * .6], [clamp(m * .3, 18, 170), -y + bh], [pr, -y + bh]], { cap0: 1, n: 32 });
    k.rod(f, c, [0, -y + bh - 1, 0], [0, st === 'torch' || sh === 'globe' ? y0 + 4 : y0 + hs * .5, 0], pr, pr, 12); shadeAt(0, y0, y, rs, st === 'torch');
  },

  // 화분과 식물. 잎은 한 장짜리 면이다
  plant(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, m = Math.min(W, D), st = s.plantStyle || 'bush', bare = st === 'none', lh = s.legs === 'none' ? 0 : Math.min(legSize(s, H), H * .4), f = s.finish, c = s.color;
    const rp = bare ? m / 2 : clamp(m * (st === 'snake' || st === 'cactus' ? .42 : .3), Math.min(40, m / 2), 280), ph = bare ? H - lh : clamp(H * (st === 'tree' || st === 'palm' ? .2 : .3), 30, 520), y0 = -y + lh, y1 = y0 + ph, rm = Math.min(ph * .16, 40);
    const ring = (yy, q) => s.round === false ? rrect(rp * 2 * q, rp * 2 * q, yy, rp * q * .16, 5) : circle(rp * q, rp * q, yy, 24);
    loft(k, f, c, [ring(y0, .72), ring(y1 - rm, .95), ring(y1 - rm, 1), ring(y1, 1), ring(y1, .9), ring(y1 - rm * .8, .88)], { cap0: 1 }); loft(k, 'dark', '#3b2f26', [ring(y1 - rm * .8 - 3, .88), ring(y1 - rm * .8, .88)], { cap1: 1 });
    if (lh) legs(k, s, -rp * .8, rp * .8, -y, y0, -rp * .8, rp * .8, { w: clamp(rp * .22, 12, 34) });
    if (bare) return;
    const by = y1 - rm * .8, up = y - by, hr = Math.min(x, z), R = rnd(11), L = [leaves(), leaves()], reach = el => Math.min(hr / Math.max(Math.cos(el), .15), up / Math.max(Math.sin(el), .15)), dir = (az, el) => [Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)];
    if (st === 'bush') for (let i = 0; i < 30; i++) { const d = dir(i * 2.39996, lerp(.2, 1.4, R())), el = Math.asin(d[1]), len = reach(el) * lerp(.72, 1, R()), b = [d[0] * rp * .3, by, d[2] * rp * .3], q = b.map((v, j) => v + d[j] * len * .4); k.rod('plastic', '#5c7a45', b, q, clamp(len * .012, 1.5, 6), clamp(len * .009, 1.2, 5), 6); L[i % 2].add(q, d, len * .6, len * .19, .25); }
    if (st === 'palm') { k.rod('wood', '#7a5a3c', [0, by - 2, 0], [0, by + up * .16, 0], clamp(rp * .3, 6, 60), clamp(rp * .22, 5, 45), 10); for (let i = 0; i < 14; i++) { const el = lerp(.5, 1.35, R()), d = dir(i * 2.39996, el); L[i % 2].add([0, by + up * .14, 0], d, reach(el) * lerp(.85, 1.05, R()), hr * .13, .5); } }
    if (st === 'snake') for (let i = 0; i < 14; i++) { const el = lerp(1.22, 1.5, R()), d = dir(i * 2.39996, el), o = rp * .5 * R(); L[i % 2].add([Math.cos(i * 2.39996) * o, by - 2, Math.sin(i * 2.39996) * o], d, Math.min(up * lerp(.55, 1, R()), reach(el)), clamp(up * .06, 6, 50), 0); }
    if (st === 'tree') { // 줄기, 가지, 타원 모양으로 모인 잎
      const yc = by + up * .5, tr = clamp(rp * .14, 4, 30), cc = [0, by + up * .68, 0], ry = up * .32; k.rod('wood', '#7a5a3c', [0, by - 2, 0], [0, yc, 0], tr, tr * .7, 10);
      for (let i = 0; i < 5; i++) { const a = i * 2.39996; k.rod('wood', '#7a5a3c', [0, yc - up * .06, 0], [Math.cos(a) * x * .45, cc[1] + (i % 3 - 1) * ry * .3, Math.sin(a) * z * .45], tr * .6, tr * .3, 6); }
      for (let i = 0; i < 48; i++) { const a = i * 2.39996, v = lerp(-.75, 1, R()), rad = Math.sqrt(1 - v * v), len = hr * .42, d = [Math.cos(a) * rad, v * .6 + .25, Math.sin(a) * rad]; L[i % 2].add([Math.cos(a) * rad * x * .58, cc[1] + v * ry * .62, Math.sin(a) * rad * z * .58], d, len, len * .4, .3); }
    }
    if (st === 'cactus') { const rr = Math.min(hr * .42, 160), gc = '#5f8a55'; lathe(k, 'plastic', gc, [[rr * .85, by - 2], [rr, by + up * .12], [rr, y - rr], [rr * .88, y - rr * .5], [rr * .55, y - rr * .14], [.03, y]], { n: 18 });
      if (hr > rr * 1.7) for (const [q, t] of [[-1, .32], [1, .48]]) { const ax = q * (hr - rr * .5), ar = rr * .45, ya = by + up * t; k.rod('plastic', gc, [0, ya, 0], [ax, ya, 0], ar, ar, 12); k.ball('plastic', gc, ax, ya, 0, ar); k.rod('plastic', gc, [ax, ya, 0], [ax, ya + up * .26, 0], ar, ar, 12); k.ball('plastic', gc, ax, ya + up * .26, 0, ar); } }
    L[0].done(k, '#4f7d4a'); L[1].done(k, '#3e6a3f');
  },

  // 러그와 카펫: 펼친 것, 말아 놓은 것, 접어 놓은 것을 크기로 가린다
  rug(k0, s, W, H, D) {
    const dim = [W, H, D], o = sortAxes(W, H, D), [L, M, S] = o.map(i => dim[i]), c = s.color, f = s.finish;
    if (S < 70 && M > S * 4) { // 펼친 것: 테두리와 안쪽 무늬를 층으로 쌓는다
      const k = axes(k0, [o[0], o[2], o[1]]), out = s.outline || 'rect', fc = s.frontColor === c ? shade(c, 1.12) : s.frontColor, ring = (q, t) => face(out, L * q, M * q, 0).map(([a, b]) => [a, -S / 2 + S * t, b]), layer = (col, q, t0, t1) => loft(k, f, col, [ring(q, t0), ring(q, t1)], { cap0: 1, cap1: 1, sharp: 1 });
      layer(c, 1, 0, .55); layer(fc, .9, .55, .7); layer(c, .84, .7, .85); layer(fc, .5, .85, 1); return;
    }
    if (L > M * 2.2) { roll(axes(k0, [o[1], o[0], o[2]]), f, c, L, M, S, { strap: 1, end: shade(c, 1.15) }); return; }
    const n = clamp(Math.round(H / 40), 2, 7); for (let i = 0; i < n; i++) k0.box(f, i % 2 ? shade(c, .92) : c, -W / 2 + (i % 2 ? W * .02 : 0), W / 2 - (i % 2 ? 0 : W * .015), -H / 2 + i * H / n, -H / 2 + (i + 1) * H / n - 1, -D / 2 + (i % 2 ? 0 : D * .02), D / 2, { r: Math.min(H / n * .45, 18), seg: 2 });
  },

  // 파티션: 깊이가 있으면 지그재그로 세우고, 없으면 한 줄로 편다
  partition(k0, s, W0, H0, D0) {
    const [k, W, H, D] = upright(k0, W0, H0, D0), x = W / 2, y = H / 2, z = D / 2, n = clamp(s.panels || 3, 1, 6), f = s.finish, c = s.color, sur = s.surface || 'solid', t = clamp(Math.min(D, W / n * .08), 5, 30), zig = n > 1 && D > 100, foot = !zig && D > 100 && H > 300, y0 = -y + (foot ? Math.min(36, H * .05) : 0), up = [0, 1, 0];
    const jz = i => zig ? (i % 2 ? 1 : -1) * (z - t / 2 - 1) : 0, cy = (y0 + y) / 2, hh = (y - y0) / 2, ff = sur === 'rattan' || (sur === 'solid' && f === 'wood') ? 'fabric' : f;
    for (let i = 0; i < n; i++) {
      const a = [-x + W / n * i + (zig || !i ? 0 : 1.5), cy, jz(i)], b = [-x + W / n * (i + 1) - (zig || i === n - 1 ? 0 : 1.5), cy, jz(i + 1)], d = sub(b, a), l = Math.hypot(...d), u = d.map(v => v / l), sw = Math.min(clamp(W / n * .07, 8, 34), l * .2, hh * .4), P = (q, yy) => [a[0] + u[0] * q, yy === undefined ? cy : yy, a[2] + u[2] * q], ih = hh - sw;
      beam(k, f, c, P(0), P(sw), up, hh, t / 2); beam(k, f, c, P(l - sw), P(l), up, hh, t / 2); for (const q of [-1, 1]) beam(k, f, c, P(sw, cy + q * (hh - sw / 2)), P(l - sw, cy + q * (hh - sw / 2)), up, sw / 2, t / 2);
      if (sur === 'glass') beam(k, 'glass', '#cfe0e6', P(sw), P(l - sw), up, ih, 2.5);
      else if (sur === 'slat') { const m = clamp(Math.round(ih * 2 / 75), 3, 16); for (let j = 0; j < m; j++) { const yy = cy - ih + (j + .5) * ih * 2 / m; beam(k, f, s.frontColor, P(sw, yy), P(l - sw, yy), up, ih / m * .62, t * .22); } }
      else if (sur === 'mesh') { const mv = clamp(Math.round((l - 2 * sw) / 90), 2, 8), mh = clamp(Math.round(ih * 2 / 90), 2, 12); for (let j = 1; j < mv; j++) k.rod(f, c, P(lerp(sw, l - sw, j / mv), cy - ih), P(lerp(sw, l - sw, j / mv), cy + ih), 2.5, 2.5, 5); for (let j = 1; j < mh; j++) k.rod(f, c, P(sw, lerp(cy - ih, cy + ih, j / mh)), P(l - sw, lerp(cy - ih, cy + ih, j / mh)), 2.5, 2.5, 5); }
      else beam(k, ff, s.frontColor, P(sw), P(l - sw), up, ih, t * .3);
    }
    if (foot) for (const q of [-1, 1]) k.box(f === 'wood' ? 'wood' : 'metal', f === 'wood' ? c : '#8c9095', q * x * .78 - 18, q * x * .78 + 18, -y, y0 + 2, -z, z, { r: 4 });
  },

  // 빨래 건조대: X자 다리, 양 날개, 타워. 얇으면 접어 놓은 모습
  dryrack(k0, s, W0, H0, D0) {
    const f = s.finish, c = s.color;
    if (Math.min(W0, H0, D0) < 170) { // 접은 것: 살이 든 틀과 그 뒤에 겹친 다리 틀
      const [k, W, H, D] = tall(k0, W0, H0, D0), x = W / 2, y = H / 2, z = D / 2, r = clamp(D * .25, 3, 9), zs = D > 45 ? [z - r, -z + r] : [0];
      zs.forEach((pz, li) => { const ix = x - r - (li ? W * .07 : 0), iy = y - r - (li ? H * .04 : 0); for (const q of [-1, 1]) { k.rod(f, c, [q * ix, -iy, pz], [q * ix, iy, pz], r, r, 8); k.rod(f, c, [-ix, q * iy, pz], [ix, q * iy, pz], r, r, 8); } const m = li ? 2 : clamp(Math.round(W / 55), 4, 12); for (let i = 1; i < m; i++) li ? k.rod(f, c, [-ix, lerp(-iy, iy, i / m), pz], [ix, lerp(-iy, iy, i / m), pz], r * .7, r * .7, 6) : k.rod(f, c, [lerp(-ix, ix, i / m), -iy, pz], [lerp(-ix, ix, i / m), iy, pz], r * .45, r * .45, 6); });
      return;
    }
    const [k, W, H, D] = wide(k0, W0, H0, D0), x = W / 2, y = H / 2, z = D / 2, r = clamp(Math.min(W, D) * .018, 4, 11), st = s.dryStyle || 'x', zr = z - r, nz = clamp(Math.round(D / 65), 3, 10), bar = (a, b, q = 1) => k.rod(f, c, a, b, r * q, r * q, q < 1 ? 6 : 8);
    const rect = (x0, x1, yy) => { for (const e of [-1, 1]) bar([x0, yy, e * zr], [x1, yy, e * zr]); bar([x0, yy, -zr], [x0, yy, zr]); bar([x1, yy, -zr], [x1, yy, zr]); }, lines = (x0, ya, x1, yc) => { for (let i = 1; i < nz; i++) bar([x0, ya, lerp(-zr, zr, i / nz)], [x1, yc, lerp(-zr, zr, i / nz)], .45); };
    if (st === 'tower') { const wheel = s.legs === 'caster' && H > 400, wh = wheel ? 44 : 0, m = clamp(Math.round(H / 400), 2, 5); for (const q of [-1, 1]) for (const e of [-1, 1]) { bar([q * (x - r), -y + wh, e * zr], [q * (x - r), y, e * zr]); if (wheel) k.disc('plastic', '#2a2b2e', q * (x - r), -y + 22, e * (z - 12), 22, 16, 'x', 16); } for (let i = 0; i < m; i++) { const yy = lerp(-y + wh + H * .16, y - r, i / (m - 1)); rect(-x + r, x - r, yy); lines(-x + r, yy, x - r, yy); } return; }
    if (st === 'wing') { // 가운데 낮은 단과 위로 꺾여 올라간 양 날개
      const yc = y - Math.min(H * .3, x * .5), xi = x * .42; rect(-xi, xi, yc); lines(-xi, yc, xi, yc);
      for (const q of [-1, 1]) { const xf = q * Math.min(x - r, xi * 1.6); for (const e of [-1, 1]) { bar([q * xi, yc, e * zr], [q * (x - r), y - r, e * zr]); bar([q * xi * .5, yc, e * zr], [xf, -y + r, e * zr]); } bar([q * (x - r), y - r, -zr], [q * (x - r), y - r, zr]); bar([xf, -y + r, -zr], [xf, -y + r, zr]); lines(q * xi, yc, q * (x - r), y - r); }
      return;
    }
    rect(-x + r, x - r, y - r); lines(-x + r, y - r, x - r, y - r);
    for (const q of [-1, 1]) { const px = q * x * .6; bar([px, y - r, -zr], [px, -y + r, zr]); bar([px - q * r * 2.4, y - r, zr], [px - q * r * 2.4, -y + r, -zr]); } for (const e of [-1, 1]) bar([-x * .72, -y + r, e * zr], [x * .72, -y + r, e * zr]);
  },

  // 다리미판: 한쪽이 뾰족한 판과 X자 다리. 얇으면 접어 놓은 모습
  ironboard(k0, s, W0, H0, D0) {
    const f = s.finish, c = s.color, lf = s.legFinish, lc = s.legColor, hw = t => t < .06 ? .72 + .28 * Math.sqrt(1 - Math.pow(1 - t / .06, 2)) : t < .55 ? 1 : Math.max(.05, Math.pow(1 - Math.pow((t - .55) / .45, 2.2), .6)), ts = [0, .02, .06, .3, .55, .66, .76, .84, .9, .95, .98, 1];
    const board = (k, L, B, y0, y1) => { const pts = [...ts.map(t => [L * (t - .5), B / 2 * hw(t)]), ...ts.slice().reverse().map(t => [L * (t - .5), -B / 2 * hw(t)])], ring = (yy, q) => pts.map(([a, b]) => [a * q, yy, b * q]), ym = (y0 + y1) / 2; loft(k, 'metal', lc, [ring(y0, .96), ring(ym, .96)], { cap0: 1 }); loft(k, f, c, [ring(ym, 1), ring(y1 - Math.min(3, (y1 - y0) * .2), 1), ring(y1, .985)], { cap1: 1 }); };
    if (Math.min(W0, H0, D0) < 170) { const dim = [W0, H0, D0], o = sortAxes(W0, H0, D0), k = axes(k0, [o[0], o[2], o[1]]), [L, B, T] = o.map(i => dim[i]), r = clamp(T * .2, 3, 9); board(k, L, B, 0, T / 2); for (const e of [-1, 1]) k.rod(lf, lc, [-L * .42, -T / 2 + r, e * B * .22], [L * .3, -T / 2 + r, e * B * .22], r, r, 8); for (const px of [-L * .42, L * .3]) k.rod(lf, lc, [px, -T / 2 + r, -B * .36], [px, -T / 2 + r, B * .36], r, r, 8); return; }
    const [k, W, H, D] = wide(k0, W0, H0, D0), x = W / 2, y = H / 2, z = D / 2, bt = clamp(H * .035, 10, 30), r = clamp(D * .03, 4, 11), yt = y - bt; board(k, W, D, yt, y);
    for (const e of [-1, 1]) { k.rod(lf, lc, [x * .45, yt, e * z * .42], [-x * .62, -y + r, e * z * .42], r, r, 8); k.rod(lf, lc, [-x * .3, yt, e * z * .28], [x * .5, -y + r, e * z * .28], r, r, 8); }
    k.rod(lf, lc, [-x * .62, -y + r, -z * .8], [-x * .62, -y + r, z * .8], r, r, 8); k.rod(lf, lc, [x * .5, -y + r, -z * .6], [x * .5, -y + r, z * .6], r, r, 8);
  },

  // 캐리어: 긴 변을 세우고 바퀴, 끄는 손잡이, 골 무늬나 앞주머니
  suitcase(k0, s, W0, H0, D0) {
    const [k, W, H, D] = tall(k0, W0, H0, D0), x = W / 2, y = H / 2, z = D / 2, soft = s.finish === 'fabric', c = s.color, bf = soft ? 'fabric' : 'plastic', dk = shade(c, .45), wh = clamp(H * .07, 8, 55), hh = clamp(H * .045, 6, 36), ya = -y + wh, yb = y - hh, r = clamp(Math.min(W, D) * .18, 3, 60), i1 = 1.5;
    if (soft) { k.box(bf, c, -x, x, ya, yb, -z, z - Math.min(6, D * .1), { r, seg: 3 }); k.box(bf, shade(c, .9), -x * .78, x * .78, ya + (yb - ya) * .08, ya + (yb - ya) * .6, z - Math.min(6, D * .1) - 2, z, { r: 8, seg: 2 }); for (const t of [.66, .9]) k.box('dark', dk, -x * .74, x * .74, lerp(ya, yb, t) - 2, lerp(ya, yb, t) + 2, z - Math.min(6, D * .1), z - Math.min(6, D * .1) + 1.5, { r: .5 }); }
    else { // 하드: 앞뒤의 세로 골과 가운데를 도는 지퍼 줄
      k.box(bf, c, -x + i1, x - i1, ya, yb - i1, -z + 4, z - 4, { r, seg: 3 }); const n = clamp(Math.round(W / 70), 3, 8), cw = (W - r * 1.2) / n;
      for (let i = 0; i < n; i++) for (const e of [-1, 1]) k.box(bf, c, -x + r * .6 + cw * (i + .22), -x + r * .6 + cw * (i + .78), ya + r * .7, yb - r * .7, e < 0 ? -z : z - 6, e < 0 ? -z + 6 : z, { r: 3 });
      for (const q of [-1, 1]) k.box('dark', dk, q < 0 ? -x : x - i1 - .5, q < 0 ? -x + i1 + .5 : x, ya + r * .5, yb - r * .5, -5, 5, { r: .5 }); k.box('dark', dk, -x + r * .5, x - r * .5, yb - i1 - .5, yb, -5, 5, { r: .5 });
    }
    const wr = wh * .5; for (const q of [-1, 1]) for (const e of [-1, 1]) { const px = q * (x - wr * .7 - 3), pz = e * (z - wr - 2); k.disc('plastic', '#25272a', px, -y + wr, pz, wr, Math.min(wr * 1.1, 26), 'x', 16); k.box('plastic', dk, px - wr * .7, px + wr * .7, -y + wr, ya + 3, pz - wr * .6, pz + wr * .6, { r: 2 }); }
    for (const q of [-1, 1]) k.rod('metal', '#b9bcc0', [q * W * .16, yb - 4, -z + Math.min(14, D * .2)], [q * W * .16, y - 6, -z + Math.min(14, D * .2)], Math.min(5, hh * .3), Math.min(5, hh * .3), 8);
    k.box('plastic', '#25272a', -W * .2, W * .2, y - Math.min(10, hh * .5), y, -z + Math.min(5, D * .08), -z + Math.min(24, D * .34), { r: 4 }); k.box('plastic', '#25272a', -W * .13, W * .13, yb - 1, yb + Math.min(9, hh * .4), -7, 7, { r: 3 });
  },

  // 리빙박스: 아래가 좁은 통, 테두리, 뚜껑과 잠금 고리. 높으면 여러 개를 쌓은 모습
  storagebox(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, m = Math.min(W, D), n = H > m * 1.45 ? clamp(Math.round(H / (m * .8)), 2, 4) : 1, clear = s.clear, lid = s.boxLid || 'flat', c = s.color, tc = s.topColor, cr = m * .1, wheel = s.legs === 'caster' ? Math.min(26, H * .06) : 0, ring = (yy, q) => rrect(W * q, D * q, yy, cr * q, 4);
    for (let i = 0; i < n; i++) {
      const a = -y + wheel + (H - wheel) / n * i, b = a + (H - wheel) / n - (i < n - 1 ? 1.5 : 0) - (lid === 'hinged' ? 1.5 : 0), hh = b - a, lh = lid === 'none' ? 0 : lid === 'dome' ? clamp(hh * .2, 6, 80) : clamp(hh * .1, 4, 40), b1 = b - lh, fl = Math.min(16, hh * .08), tb = .9;
      loft(k, clear ? 'glass' : 'plastic', c, [ring(a, .965 * tb), ring(b1 - fl, .965), ring(b1 - fl, 1), ring(b1, 1), ring(b1, .93), ring(a + Math.min(6, hh * .1), .93 * tb), ring(a + Math.min(6, hh * .1), .002)], { cap0: 1 });
      if (clear) k.box('fabric', ['#c9b79c', '#8fa7bf', '#d9a9a0', '#a9b89a'][i % 4], -x * .8, x * .8, a + 8, a + hh * .55, -z * .8, z * .8, { r: 12, seg: 2 });
      if (!lh) continue;
      loft(k, 'plastic', tc, lid === 'dome' ? [ring(b1, 1), ring(b1 + lh * .35, 1), ring(b1 + lh * .8, .9), ring(b, .7)] : [ring(b1, 1), ring(b - lh * .35, 1), ring(b - lh * .35, .95), ring(b, .93)], { cap1: 1 });
      if (lid === 'hinged') k.box('dark', shade(tc, .5), -x * .86, x * .86, b, b + 1.5, -2, 2, { r: .5 });
      for (const q of [-1, 1]) k.box('plastic', shade(tc, .72), q < 0 ? -x : x - 5, q < 0 ? -x + 5 : x, b1 - fl - Math.min(14, hh * .1), b1 + lh * .55, -m * .13, m * .13, { r: 2 });
    }
    if (wheel) for (const q of [-1, 1]) for (const e of [-1, 1]) k.disc('plastic', '#2a2b2e', q * (x * .86 - 14), -y + wheel / 2, e * (z * .86 - 10), wheel / 2, 14, 'x', 14);
  },

  // 이사 박스: 종이 상자와 테이프, 손잡이 구멍. 뚜껑이 없으면 날개를 세운 모습. 높으면 쌓은 모습
  carton(k0, s, W0, H, D0) {
    const [k, W, , D] = wide(k0, W0, H, D0), x = W / 2, y = H / 2, z = D / 2, m = Math.min(W, D), n = H > m * 1.45 ? clamp(Math.round(H / (m * .85)), 2, 4) : 1, c = s.color, f = s.finish, open = s.boxLid === 'none', tp = shade(c, .8), tw = Math.min(30, z * .25), i1 = 1.2;
    for (let i = 0; i < n; i++) {
      const a = -y + H / n * i, b = a + H / n - (i < n - 1 ? 2 : 0), hh = b - a, ins = (i * 37 % 3) * m * .012, bx = x - i1 - ins, bz = z - i1 - ins, fh = open && i === n - 1 ? Math.min(hh * .28, m * .4) : 0;
      k.box(f, c, -bx, bx, a, b - i1 - fh, -bz, bz, { r: 2 });
      for (const e of [-1, 1]) k.box('dark', shade(c, .42), -Math.min(42, x * .3), Math.min(42, x * .3), lerp(a, b - fh, .66), lerp(a, b - fh, .66) + Math.min(26, hh * .1), e < 0 ? -bz - .9 : bz, e < 0 ? -bz : bz + .9, { r: .4 });
      if (fh) { k.box('dark', shade(c, .5), -bx + 5, bx - 5, b - fh - i1 - 1, b - fh - i1 + .8, -bz + 5, bz - 5, { r: .5 }); for (const e of [-1, 1]) { k.box(f, shade(c, 1.04), -bx, bx, b - fh - i1, b, e < 0 ? -bz : bz - 4, e < 0 ? -bz + 4 : bz, { r: 1 }); k.box(f, shade(c, .96), e < 0 ? -bx : bx - 4, e < 0 ? -bx + 4 : bx, b - fh - i1, b - fh * .25, -bz + 4, bz - 4, { r: 1 }); } continue; }
      k.box('plastic', tp, -bx - i1, bx + i1, b - i1, b, -tw, tw, { r: .3 }); for (const q of [-1, 1]) k.box('plastic', tp, q < 0 ? -bx - i1 : bx, q < 0 ? -bx : bx + i1, b - hh * .22, b - i1, -tw, tw, { r: .3 });
    }
  },

  // 쓰레기통, 우산꽂이, 바구니: 둥글거나 각진 통에 면과 뚜껑을 고른다
  bin(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, f = s.finish, c = s.color, tc = s.topColor, sur = s.surface || 'solid', lid = s.boxLid || 'none', m = Math.min(W, D), lh = lid === 'none' ? 0 : lid === 'flat' || lid === 'hinged' ? clamp(H * .07, 4, 34) : Math.min(H * .28, m * .45), y1 = y - lh, tp = .84, rh = Math.min(14, H * .05), yi = -y + Math.min(8, H * .1);
    const ring = (yy, q) => s.round === false ? rrect(W * q, D * q, yy, m * .16 * q, 6) : circle(x * q, z * q, yy, 28), inner = [ring(y1, .93), ring(yi, .93 * tp), ring(yi, .002)];
    if (sur === 'rattan') { const rows = clamp(Math.round(H / 26), 5, 36), R = []; for (let i = 0; i <= rows; i++) R.push(ring(lerp(-y, y1, i / rows), lerp(tp, 1, i / rows) * (i % 2 || i === rows ? 1 : .962))); loft(k, f, c, [...R, ...inner], { cap0: 1 }); }
    else if (sur === 'mesh' || sur === 'slat') { // 바닥 판, 세로 살, 위와 가운데의 띠
      const P0 = ring(yi, .97 * tp), P1 = ring(y1 - 3, .97); loft(k, f, c, [ring(-y, .97 * tp), ring(yi, .97 * tp)], { cap0: 1, cap1: 1 }); loft(k, f, c, [ring(y1 - rh, .975), ring(y1 - rh, 1), ring(y1, 1), ring(y1, .975)]);
      for (let i = 0; i < 28; i += 2) { if (sur === 'mesh') k.rod(f, c, P0[i], P1[i], 2.2, 2.2, 5); else beam(k, f, i % 4 ? shade(c, .95) : c, P0[i], P1[i], sub(P0[(i + 1) % 28], P0[(i + 27) % 28]), Math.hypot(...sub(P1[(i + 2) % 28], P1[i])) * .4, 4); }
      const ym = (yi + y1) / 2, qm = lerp(tp, 1, .5) * .975; loft(k, f, c, [ring(ym - 4, qm), ring(ym + 4, qm + .002)]);
    }
    else loft(k, f, c, [ring(-y, .97 * tp), ring(y1 - rh, .97), ring(y1 - rh, 1), ring(y1, 1), ...inner], { cap0: 1 });
    if (lid === 'flat' || lid === 'hinged') { const top = y - (lid === 'flat' ? Math.min(8, lh * .4) : 1.5); loft(k, f, tc, [ring(y1, 1), ring(top, 1)], { cap0: 1, cap1: 1, sharp: 1 }); if (lid === 'flat') k.disc(f, shade(tc, .8), 0, (top + y) / 2, 0, m * .12, y - top, 'y', 20); else k.box('dark', shade(tc, .5), -x * .9, x * .9, top, y, -2, 2, { r: .5 }); }
    if (lid === 'dome') { const R = []; for (let i = 0; i <= 6; i++) { const a = i / 6 * PI / 2; R.push(ring(y1 + lh * Math.sin(a), Math.max(.02, Math.cos(a)))); } loft(k, f, tc, R); }
    if (lid === 'swing') { loft(k, f, tc, [ring(y1, 1), ring(y1 + lh * .3, 1), ring(y, .6)], { cap1: 1 }); beam(k, f, shade(tc, .72), [0, y1 + lh * .36, z * .97], [0, y - lh * .05, z * .63], [1, 0, 0], x * .5, 1.5); }
    if (lh && f === 'metal' && H > 250) k.box('dark', '#2a2b2e', -m * .12, m * .12, -y, -y + 12, z * tp - 8, z, { r: 3 });
  },

  // 사다리: 깊이가 있으면 펼친 A자, 얇으면 접거나 일자인 모습
  ladder(k0, s, W0, H0, D0) {
    const f = s.finish, c = s.color, cc = s.legColor;
    if (Math.min(W0, H0, D0) < 240 || H0 < Math.max(W0, D0) * .5) {
      const [k, W, H, D] = tall(k0, W0, H0, D0), x = W / 2, y = H / 2, z = D / 2, rw = clamp(W * .07, 6, 34), two = D > 70, rt = two ? Math.min(D * .42, 34) : D, n = clamp(Math.round(H / 280), 2, 14), capH = two ? Math.min(40, H * .04) : 0;
      for (const q of [-1, 1]) { const xa = q < 0 ? -x : x - rw; for (const [z0, z1] of two ? [[z - rt, z], [-z, -z + rt]] : [[-z, z]]) { k.box(f, c, xa, xa + rw, -y + 8, y - capH, z0, z1, { r: 3, grain: 1 }); k.box('plastic', cc, xa, xa + rw, -y, -y + Math.min(16, H * .03), z0, z1, { r: 3 }); } }
      for (let i = 1; i < n; i++) { const yy = lerp(-y, y - capH, i / n); k.box(f, c, -x + rw, x - rw, yy - 11, yy + 11, z - rt, z, { r: 3 }); }
      if (two) { k.box('plastic', cc, -x, x, y - capH, y, -z, z, { r: 5 }); for (const t of [.3, .65]) k.box(f, c, -x + rw, x - rw, lerp(-y, y, t) - 9, lerp(-y, y, t) + 9, -z + 4, -z + 12, { r: 2 }); }
      return;
    }
    const sw = W0 > D0, k = sw ? axes(k0, [2, 1, 0]) : k0, W = sw ? D0 : W0, D = sw ? W0 : D0, H = H0, x = W / 2, y = H / 2, z = D / 2, rw = clamp(W * .06, 8, 30), th = clamp(H * .03, 12, 45), yt = y - th, xt = x * .7, zt = Math.min(z * .12, 60), n = clamp(Math.round(H / 270), 2, 12), U = [1, 0, 0], fz = z - rw * .6;
    for (const q of [-1, 1]) { const xa = q * (x - rw / 2), xb = q * (xt - rw / 2); beam(k, f, c, [xa, -y + 6, fz], [xb, yt, zt], U, rw / 2, rw * .9); beam(k, f, c, [xa, -y + 6, -fz], [xb, yt, -zt], U, rw * .4, rw * .55); for (const e of [-1, 1]) k.box('plastic', cc, xa - rw / 2, xa + rw / 2, -y, -y + Math.min(18, H * .03), e < 0 ? -z : z - rw * 1.6, e < 0 ? -z + rw * 1.6 : z, { r: 3 }); k.rod(f, c, [lerp(xa, xb, .45), lerp(-y, yt, .45), lerp(fz, zt, .45)], [lerp(xa, xb, .45), lerp(-y, yt, .45), lerp(-fz, -zt, .45)], 4, 4, 6); }
    for (let i = 1; i < n; i++) { const t = i / n, yy = lerp(-y, yt, t), zc = lerp(fz, zt, t), xi = lerp(x - rw, xt - rw, t) + rw * .3; k.box(f, c, -xi, xi, yy - 10, yy + 10, zc - 42, zc + 42, { r: 2 }); }
    for (const t of [.28, .62]) { const xi = lerp(x - rw, xt - rw, t) + rw * .3, zc = lerp(-fz, -zt, t); k.box(f, c, -xi, xi, lerp(-y, yt, t) - 10, lerp(-y, yt, t) + 10, zc - 5, zc + 5, { r: 2 }); }
    k.box('plastic', cc, -xt, xt, yt, y, -Math.max(zt + 30, 50), Math.max(zt + 30, 50), { r: 6 });
  },

  // 긴 것: 가는 봉(커튼 봉), 굵은 롤(장판, 블라인드), 각재와 각재 묶음
  pole(k0, s, W0, H0, D0) {
    const dim = [W0, H0, D0], o = sortAxes(W0, H0, D0), k = axes(k0, [o[1], o[0], o[2]]), [L, M, S] = o.map(i => dim[i]), f = s.finish, c = s.color, y = L / 2;
    if (s.round === false) {
      const many = M >= 120, nx = many ? clamp(Math.round(M / 90), 2, 5) : 1, nz = many ? clamp(Math.round(S / 90), 1, 4) : 1, gp = many ? 1.5 : 0;
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) k.box(f, (i + j) % 2 ? shade(c, .94) : c, -M / 2 + M / nx * i + gp, -M / 2 + M / nx * (i + 1) - gp, -y + ((i * 7 + j * 3) % 4) * L * .004, y - ((i * 5 + j) % 3) * L * .004, -S / 2 + S / nz * j + gp, -S / 2 + S / nz * (j + 1) - gp, { r: 2, grain: 1 });
      if (many) for (const t of [-.32, .32]) for (const e of [-1, 1]) { k.box('fabric', '#3a4a5c', -M / 2, M / 2, t * L - 12, t * L + 12, e < 0 ? -S / 2 : S / 2 - gp, e < 0 ? -S / 2 + gp : S / 2, { r: .3 }); k.box('fabric', '#3a4a5c', e < 0 ? -M / 2 : M / 2 - gp, e < 0 ? -M / 2 + gp : M / 2, t * L - 12, t * L + 12, -S / 2, S / 2, { r: .3 }); }
      return;
    }
    if (M >= 60) { roll(k, f, c, L, M, S, { core: .16 }); return; }
    const e = Math.min(M * 1.6, L * .08), ring = (q, yy) => circle(M / 2 * q, S / 2 * q, yy, 16); loft(k, f, c, [ring(.62, -y + e * .5), ring(.62, y - e * .5)]);
    for (const q of [-1, 1]) loft(k, f, c, [ring(.03, q * y), ring(.7, q * (y - e * .25)), ring(1, q * (y - e * .55)), ring(.7, q * (y - e * .85)), ring(.62, q * (y - e))]);
    for (const t of [-.3, -.15, 0, .15, .3]) loft(k, f, shade(c, 1.3), [ring(.95, t * L - 2.5), ring(.95, t * L + 2.5)]);
  },

  // 어항: 유리 벽, 위아래 테, 물과 바닥재. 높으면 아래에 받침장
  aquarium(k0, s, W0, H, D0) {
    const [k, W, , D] = wide(k0, W0, H, D0), x = W / 2, y = H / 2, z = D / 2, f = s.finish, c = s.color, stand = s.legs !== 'none' && H > 500, ch = stand ? clamp(s.legHeight || H * .52, 150, H * .7) : 0, lh = s.boxLid === 'none' || !s.boxLid ? 0 : clamp(H * .06, 6, 70), y0 = -y + ch, y1 = y - lh, th = y1 - y0, gl = clamp(Math.min(W, D) * .02, 2, 12), rm = clamp(th * .04, 3, 22), dk = '#1f2124', ya = y0 + rm, gw = gl + 3;
    if (stand) { const pl = Math.min(50, ch * .12); k.box(f, c, -x, x, -y + pl, y0, -z, z - 20, { r: 3 }); k.box('dark', shade(c, .6), -x + 8, x - 8, -y, -y + pl + 2, -z + 10, z - 36, { r: 1 }); for (const q of [-1, 1]) { k.box(f, s.frontColor, q < 0 ? -x + 2 : 3, q < 0 ? -3 : x - 2, -y + pl + 2, y0 - 3, z - 19, z, { r: 3, grain: 1 }); k.rod('metal', '#8c9095', [q * 40, y0 - ch * .3, z - 1], [q * 40, y0 - ch * .3 - Math.min(120, ch * .25), z - 1], 4, 4, 6); } }
    k.box('dark', dk, -x, x, y0, ya, -z, z, { r: 2 });
    for (const e of [-1, 1]) { k.box('dark', dk, -x, x, y1 - rm, y1, e < 0 ? -z : z - gw, e < 0 ? -z + gw : z, { r: 1 }); k.box('dark', dk, e < 0 ? -x : x - gw, e < 0 ? -x + gw : x, y1 - rm, y1, -z + gw, z - gw, { r: 1 }); k.box('glass', '#cfe0e6', -x + 1, x - 1, ya, y1 - rm, e < 0 ? -z + 1 : z - gl - 1, e < 0 ? -z + gl + 1 : z - 1, { r: .5 }); k.box('glass', '#cfe0e6', e < 0 ? -x + 1 : x - gl - 1, e < 0 ? -x + gl + 1 : x - 1, ya, y1 - rm, -z + gl + 1, z - gl - 1, { r: .5 }); }
    const gh = clamp(th * .1, 4, 60), wt = ya + (th - 2 * rm) * .9; k.box('glass', '#6fb0c6', -x + gl + 2, x - gl - 2, ya, wt, -z + gl + 2, z - gl - 2, { r: .5 }); k.box('paint', '#d8c9a8', -x + gl + 2, x - gl - 2, ya, ya + gh, -z + gl + 2, z - gl - 2, { r: Math.min(4, gh * .3) });
    const L = leaves(), R = rnd(5); for (const [px, n] of [[-x * .5, 7], [x * .42, 5]]) for (let i = 0; i < n; i++) { const el = lerp(1.1, 1.5, R()), a = i * 2.39996; L.add((k.at || (v => v))([px, ya + gh - 1, 0]), (k.at || (v => v))([Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)]), (wt - ya - gh) * lerp(.45, .9, R()), clamp(th * .03, 3, 22), .05); } L.done(k, '#3f8a55');
    k.ball('paint', '#8a8d90', x * .05, ya + gh, z * .1, Math.min(th * .1, z * .35, x * .2));
    if (lh) k.box('dark', dk, -x, x, y1, y, -z, z, { r: Math.min(8, lh * .3) });
  },

  // 트롤리: 네 기둥과 바퀴, 여러 단의 바구니나 판
  trolley(k0, s, W0, H, D0) {
    const [k, W, , D] = wide(k0, W0, H, D0), x = W / 2, y = H / 2, z = D / 2, f = s.finish, c = s.color, sur = s.surface || 'solid', wheel = s.legs === 'caster' && H > 300, wh = wheel ? clamp(H * .08, 30, 64) : 0, pr = clamp(Math.min(W, D) * .022, 3, 10), n = clamp(Math.round((H - wh) / 250), 2, 4), td = clamp((H - wh) / n * .3, 12, 110), ins = pr * 2 + 3, pf = f === 'wood' ? 'metal' : f, pc = f === 'wood' ? '#2d2e31' : c;
    const ring = (yy, q) => rrect((W - ins * 2) * q, (D - ins * 2) * q, yy, pr * 2 * q, 4);
    for (const q of [-1, 1]) for (const e of [-1, 1]) { const px = q * (x - pr - 1), pz = e * (z - pr - 1); k.rod(pf, pc, [px, -y + wh * .8, pz], [px, y, pz], pr, pr, 8); if (wheel) k.disc('plastic', '#2a2b2e', px, -y + wh * .42, pz, wh * .42, Math.min(wh * .36, pr * 2), 'x', 16); }
    for (let i = 0; i < n; i++) {
      const yb = lerp(-y + wh + 4, y - td, i / (n - 1));
      if (sur === 'slat') { k.box(f, c, -x + pr, x - pr, yb, yb + Math.min(18, td * .5), -z + pr, z - pr, { r: 3 }); for (const e of [-1, 1]) { k.rod(pf, pc, [-x + pr, yb + td, e * (z - pr - 1)], [x - pr, yb + td, e * (z - pr - 1)], pr * .5, pr * .5, 6); k.rod(pf, pc, [e * (x - pr - 1), yb + td, -z + pr], [e * (x - pr - 1), yb + td, z - pr], pr * .5, pr * .5, 6); } }
      else if (sur === 'mesh') { const P0 = ring(yb + 3, .94), P1 = ring(yb + td - 2, 1); loft(k, f, c, [ring(yb, .94), ring(yb + 3, .94)], { cap0: 1, cap1: 1 }); loft(k, f, c, [ring(yb + td - 6, 1), ring(yb + td - 6, 1.04), ring(yb + td, 1.04), ring(yb + td, 1)]); for (let j = 0; j < P0.length; j++) k.rod(f, c, P0[j], P1[j], 1.8, 1.8, 4); }
      else loft(k, f, c, [ring(yb, .95), ring(yb + td - 5, 1.03), ring(yb + td, 1.03), ring(yb + td, .98), ring(yb + 4, .91), ring(yb + 4, .002)], { cap0: 1 });
      for (const q of [-1, 1]) k.box(pf, pc, q < 0 ? -x + pr : x - ins - 2, q < 0 ? -x + ins + 2 : x - pr, yb + td * .35, yb + td * .6, -z + pr, z - pr, { r: 1 });
    }
  },

  box(k, s, W, H, D) { const x = W / 2, y = H / 2, z = D / 2, flat = Math.min(W, H, D) < 60, r = Math.min(flat ? 4 : 14, Math.min(W, H, D) * .2); if (flat) { k.box(s.finish, s.color, -x, x, -y, y, -z, z, { r }); return; } const h = Math.min(50, H * .16); k.box(s.finish, s.color, -x + 6, x - 6, -y, y - h - 3, -z + 6, z - 6, { r, seg: 2 }); k.box(s.finish, shade(s.color, .94), -x, x, y - h, y, -z, z, { r: Math.min(10, h * .3), seg: 2 }); for (const e of [-1, 1]) k.box('dark', shade(s.color, .5), e < 0 ? -x + 4 : x - 8, e < 0 ? -x + 8 : x - 4, y - h - 60, y - h - 34, -55, 55, { r: 1 }); },
} });
})(typeof window === 'undefined' ? globalThis : window);
