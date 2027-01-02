// 제품 전용 모형: 허먼밀러 의자. 제품 목록과 알아보는 이름은 shapes/p-herman.js에 있다.
// models의 함수는 (k, s, W, H, D)를 받는다. k는 조각을 모으는 통(furnmodel.js의 kit), s는 빈 곳까지 채운 생김새, W, H, D는 바깥 가로, 높이, 세로(mm).
// 좌표는 x 가로, y 위, z 앞이고 원점은 상자 가운데다. 통이 모든 꼭짓점을 바깥 치수 안으로 누르므로 판정한 크기를 넘지 않는다. 로고와 상표는 그리지 않는다.
// 에어론과 미라는 위키미디어 공용의 사진을 보고 맞췄고, 세일, 코즘, 엠바디는 사진을 보지 못해 알려진 생김새대로 만들었다.
(function (g) {
const { clamp, lerp, shade } = g.FurnModel.lib, PI = Math.PI;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const DEF = '#33363c'; // shapes/chair.js가 바퀴 의자에 채우는 색. 이 색이면 기록에 색이 없다는 뜻이라 그 제품의 가장 흔한 색을 쓴다
const own = (c, d) => c && c !== DEF ? c : d;
// 둥근 귀퉁이: 끝(t = 0)에서 폭이 k0배로 줄었다가 c만큼 가면 다 찬다
const corner = (v, c, k0) => { const t = Math.max(0, Math.min(v, 1 - v)) / c; return t >= 1 ? 1 : lerp(k0, 1, Math.sqrt(1 - (1 - t) * (1 - t))); };
const ease = t => .5 - .5 * Math.cos(PI * t); // 귀퉁이 쪽을 촘촘히 나눈다
const shift = (fn, dx, dy, dz) => (u, v) => { const p = fn(u, v); return [p[0] + dx, p[1] + dy, p[2] + dz]; };
function geo(P, I) { const T = g.THREE, q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setIndex(I); q.computeVertexNormals(); return q; }
// 곡면 한 장. fn(u, v)가 [x, y, z]를 준다. u는 가로, v는 세로(등판은 아래에서 위, 좌판은 뒤에서 앞)
function sheet(k, finish, color, fn, nu = 10, nv = 18) {
  const P = [], I = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(...fn(i / nu, ease(j / nv)));
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1; I.push(a, b, c, b, c + 1, c); }
  k.add(finish, color, geo(P, I));
}
// 곡면 위에 놓는 가는 띠들(메쉬의 줄, 뚫린 판의 살). paths: [u0, v0, u1, v1, 폭 배수]. w는 띠 폭 mm
function net(k, finish, color, fn, paths, w, n = 10) {
  const P = [], I = [], e = .004;
  for (const [u0, v0, u1, v1, wk = 1] of paths) {
    const L = Math.hypot(u1 - u0, v1 - v0) || 1, pu = -(v1 - v0) / L, pv = (u1 - u0) / L, base = P.length / 3;
    for (let i = 0; i <= n; i++) { const t = i / n, u = lerp(u0, u1, t), v = lerp(v0, v1, t), a = fn(u, v), b = fn(u + pu * e, v + pv * e), d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], h = w * wk / 2 / (Math.hypot(d[0], d[1], d[2]) || 1); P.push(a[0] - d[0] * h, a[1] - d[1] * h, a[2] - d[2] * h, a[0] + d[0] * h, a[1] + d[1] * h, a[2] + d[2] * h); }
    for (let i = 0; i < n; i++) { const a = base + i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  if (I.length) k.add(finish, color, geo(P, I));
}
const across = (n, a = .03, b = .97) => Array.from({ length: n }, (_, i) => [a, (i + .5) / n, b, (i + .5) / n]); // 가로줄
const along = (n, a = .03, b = .97) => Array.from({ length: n }, (_, i) => [(i + .5) / n, a, (i + .5) / n, b]);  // 세로줄
// 곡면의 테두리를 도는 둥근 틀
function rim(k, finish, color, fn, r, n = 60) {
  const raw = [], m = 36, len = [0], p = []; for (let i = 0; i < m; i++) raw.push(fn(0, ease(i / m))); for (let i = 0; i < m; i++) raw.push(fn(i / m, 1)); for (let i = 0; i < m; i++) raw.push(fn(1, ease(1 - i / m))); for (let i = 0; i < m; i++) raw.push(fn(1 - i / m, 0));
  const N = raw.length; for (let i = 1; i <= N; i++) { const a = raw[i - 1], b = raw[i % N]; len.push(len[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])); } // 점이 귀퉁이에 몰려 있어 길이로 고르게 다시 나눈다
  for (let i = 0, j = 0; i < n; i++) { const t = len[N] * i / n; while (j < N - 1 && len[j + 1] < t) j++; const f = (t - len[j]) / (len[j + 1] - len[j] || 1), a = raw[j], b = raw[(j + 1) % N]; p.push([lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)]); }
  k.tube(finish, color, p, r, { closed: true, n: Math.round(n * 1.5), tension: .5 });
}
// 작은 공(이음매, 손잡이 끝)
const bead = (k, finish, color, x, y, z, r) => { const q = new g.THREE.SphereGeometry(r, 8, 6); q.translate(x, y, z); k.add(finish, color, q); };
// 메쉬: 비치는 막 두 겹 위에 가는 줄
function mesh(k, color, fn, paths, w, d, nu, nv, n) { sheet(k, 'glass', color, shift(fn, ...d), nu, nv); sheet(k, 'glass', color, shift(fn, d[0] * 2, d[1] * 2, d[2] * 2), nu, nv); net(k, 'dark', color, fn, paths, w, n); }
const pipe = (k, finish, color, pts, r, n = 24) => k.tube(finish, color, pts, r, { n, tension: .5 });
// 다섯 갈래 받침과 바퀴, 가스 기둥. y0 바닥, yt 기둥 위, R 바퀴까지의 거리
function base5(k, y0, yt, R, sc, c, o = {}) {
  const f = o.finish || 'plastic', hub = y0 + 112 * sc, wr = 27 * sc;
  for (let i = 0; i < 5; i++) {
    const a = PI / 2 + i * PI * .4, cx = Math.cos(a), cz = Math.sin(a), px = cx * R, pz = cz * R;
    k.rod(f, c, [cx * 18 * sc, hub - 4 * sc, cz * 18 * sc], [px * .55, hub - (o.arch || 18) * sc, pz * .55], 25 * sc, 20 * sc, 8); k.rod(f, c, [px * .55, hub - (o.arch || 18) * sc, pz * .55], [px, y0 + 72 * sc, pz], 20 * sc, 14 * sc, 8); bead(k, f, c, px, y0 + 72 * sc, pz, 14 * sc);
    k.rod('metal', '#7d8186', [px, y0 + wr, pz], [px, y0 + 70 * sc, pz], 6 * sc, 6 * sc, 8);
    for (const e of [-1, 1]) k.disc('plastic', '#1b1c1f', px + e * 11 * sc, y0 + wr, pz, wr, 13 * sc, 'x', 14); k.disc('plastic', '#2c2d31', px, y0 + wr * 1.12, pz, wr * .72, 8 * sc, 'x', 10);
  }
  k.disc(f, c, 0, hub - 6 * sc, 0, 40 * sc, 44 * sc, 'y', 20); k.rod(f, shade(c, .85), [0, hub, 0], [0, hub + 110 * sc, 0], 27 * sc, 23 * sc, 16); k.rod('metal', '#9a9ea3', [0, hub + 100 * sc, 0], [0, yt, 0], 14 * sc, 14 * sc, 14);
}
// 천을 씌운 좌판. 뒤로 갈수록 좁고 앞은 아래로 말린다
function cushion(k, finish, color, sw, y0, y1, zr, zf, sc, o = {}) {
  if (y1 - y0 < 1 || zf - zr < 1 || sw < 1) return; const q = k.round(-sw, sw, y0, y1, zr, zf, (o.r || 24) * sc, 3, o.puff === undefined ? .1 : o.puff), P = q.attributes.position;
  for (let i = 0; i < P.count; i++) { const v = (P.getZ(i) - zr) / (zf - zr), e = P.getX(i) / sw; P.setX(i, P.getX(i) * lerp(o.rear || .86, 1, smooth(v / .5))); P.setY(i, P.getY(i) - (o.drop || 34) * sc * Math.pow(smooth((v - .68) / .32), 2) + (o.wing || 10) * sc * e * e); }
  q.computeVertexNormals(); k.add(finish, color, q);
}
// 팔걸이 윗판
const armpad = (k, color, cx, y1, z0, z1, sc, w = 88) => k.pad('plastic', color, cx - w / 2 * sc, cx + w / 2 * sc, y1 - 28 * sc, y1, z0, z1, 13 * sc, .1);
// 제품마다 같은 뼈대 치수. ys 좌판 높이, zr 좌판 뒤, zf 좌판 앞, sc 조각 굵기의 배율
const frame = (W, H, D) => { const x = W / 2, y = H / 2, z = D / 2, sc = clamp(Math.min(W, D, H * .66) / 685, .04, 1.5); return { x, y, z, sc, ys: -y + H * .44, zr: -z + D * .3, zf: z - D * .05, R: Math.min(x, z) - 30 * sc }; };

g.FurnModel.family({ models: {
  // 에어론: 좌판과 등판이 모두 테두리 틀에 메쉬를 씌운 모양. 등판은 어깨가 넓고 아래로 좁아지며, 뒤에서 두 갈래 팔이 등판 옆을 잡는다
  'hm-aeron'(k, s, W, H, D) {
    const { x, y, z, sc, ys, zr, zf, R } = frame(W, H, D), fc = own(s.color, '#2d2f33'), mc = shade(fc, .6), dk = shade(fc, .8), sw = x * .77, bw = x * .76, yb0 = ys + 52 * sc, yb1 = y - 14 * sc, armY = -y + H * .655;
    base5(k, -y, ys - 70 * sc, R, sc, shade(fc, .92));
    k.box('plastic', dk, -92 * sc, 92 * sc, ys - 118 * sc, ys - 56 * sc, zr + 30 * sc, zr + 250 * sc, { r: 24 * sc, seg: 2 }); // 틸트 뭉치
    k.rod('plastic', dk, [80 * sc, ys - 86 * sc, zr + 150 * sc], [Math.min(x - 24 * sc, 205 * sc), ys - 86 * sc, zr + 150 * sc], 8 * sc); k.disc('plastic', shade(fc, .7), Math.min(x - 14 * sc, 215 * sc), ys - 86 * sc, zr + 150 * sc, 21 * sc, 26 * sc, 'x', 16); // 오른쪽 장력 손잡이
    k.rod('plastic', dk, [-80 * sc, ys - 80 * sc, zr + 190 * sc], [-Math.min(x - 24 * sc, 170 * sc), ys - 74 * sc, zr + 215 * sc], 6 * sc); bead(k, 'plastic', shade(fc, .7), -Math.min(x - 24 * sc, 170 * sc), ys - 74 * sc, zr + 215 * sc, 10 * sc);
    const hs = v => sw * lerp(.8, 1, smooth(v / .45)) * corner(v, .17, .58);
    const seat = (u, v) => { const e = 2 * u - 1; return [e * hs(v), ys + 18 * sc * e * e - 48 * sc * Math.pow(smooth((v - .7) / .3), 2) + 10 * sc * (1 - v) * (1 - v) - 12 * sc * (1 - e * e) * Math.sin(PI * v), lerp(zr, zf, v)]; };
    mesh(k, mc, seat, across(40), 8.4 * sc, [0, -3 * sc, 0], 10, 16); rim(k, 'plastic', fc, seat, 14 * sc);
    const hb = v => bw * lerp(.62, 1, smooth((v - .1) / .68)) * corner(v, .15, .68);
    const back = (u, v) => { const e = 2 * u - 1, w = hb(v); return [e * w, lerp(yb0, yb1, v) - 20 * sc * e * e * smooth((v - .78) / .22), zr - D * .035 - D * .19 * v + D * .045 * Math.sin(PI * clamp(v * 1.5, 0, 1)) + D * .075 * e * e * (w / bw) * (w / bw)]; };
    mesh(k, mc, back, across(46), 8.6 * sc, [0, 0, -3 * sc], 10, 20); rim(k, 'plastic', fc, back, 13 * sc);
    net(k, 'plastic', dk, shift(back, 0, 0, -10 * sc), [[.08, .27, .92, .27]], 70 * sc, 12); // 허리 받침
    const yoke = .2, bar = shift(back, 0, 0, -15 * sc); pipe(k, 'plastic', dk, [0, .25, .5, .75, 1].map(u => bar(u, yoke)), 11 * sc);
    for (const e of [-1, 1]) { // 뒤의 두 갈래 팔과 팔걸이
      const a = bar(e < 0 ? 0 : 1, yoke); pipe(k, 'plastic', dk, [[e * 58 * sc, ys - 88 * sc, zr + 60 * sc], [e * hb(yoke) * .62, ys - 62 * sc, zr - 38 * sc], [e * hb(yoke) * .95, ys + 10 * sc, a[2] - 18 * sc], a], 16 * sc);
      if (s.arms === false) continue; const ax = e * (x - 47 * sc);
      pipe(k, 'plastic', dk, [a, [lerp(a[0], ax, .7), a[1] + 26 * sc, a[2] + 40 * sc], [ax, a[1] + 70 * sc, zr + 55 * sc], [ax, armY - 26 * sc, zr + 70 * sc]], 14 * sc); armpad(k, shade(fc, .72), ax, armY, zr - 20 * sc, zr + 245 * sc, sc);
    }
  },
  // 미라: 나비 꼴로 허리가 잘록하고 구멍이 숭숭 뚫린 플라스틱 등판, 메쉬 좌판, 세모꼴 받침 위의 팔걸이
  'hm-mirra'(k, s, W, H, D) {
    const { x, y, z, sc, ys, zr, zf, R } = frame(W, H, D), fc = own(s.color, '#35373b'), mc = shade(fc, .62), dk = shade(fc, .8), sw = x * .76, bw = x * .74, yb0 = ys + 44 * sc, yb1 = y - 10 * sc, armY = -y + H * .66;
    base5(k, -y, ys - 80 * sc, R, sc, shade(fc, .9)); k.ball('plastic', dk, 0, ys - 128 * sc, 0, 36 * sc, .9);
    k.box('plastic', shade(fc, .68), -120 * sc, 120 * sc, ys - 122 * sc, ys - 44 * sc, zr + 24 * sc, zr + 300 * sc, { r: 34 * sc, seg: 2 }); // 좌판 아래의 검은 통
    const hs = v => sw * lerp(.84, 1, smooth(v / .4)) * corner(v, .13, .66);
    const seat = (u, v) => { const e = 2 * u - 1; return [e * hs(v), ys + 14 * sc * e * e - 40 * sc * Math.pow(smooth((v - .72) / .28), 2) + 8 * sc * (1 - v) * (1 - v) - 10 * sc * (1 - e * e) * Math.sin(PI * v), lerp(zr, zf, v)]; };
    mesh(k, mc, seat, [...across(40), ...along(34)], 5.4 * sc, [0, -3 * sc, 0], 10, 16, 8); rim(k, 'plastic', fc, seat, 12 * sc);
    const hb = v => bw * (v < .3 ? lerp(.8, .6, smooth(v / .3)) : lerp(.6, 1, smooth((v - .3) / .5))) * corner(v, .15, .6);
    const back = (u, v) => { const e = 2 * u - 1, w = hb(v); return [e * w, lerp(yb0, yb1, v) - 24 * sc * (1 - e * e) * smooth((v - .8) / .2), zr - D * .03 - D * .2 * v + D * .05 * Math.sin(PI * clamp(v * 1.45, 0, 1)) + D * .07 * e * e * (w / bw) * (w / bw)]; };
    net(k, 'plastic', fc, back, along(15, .01, .99), 13 * sc, 18); net(k, 'plastic', fc, back, across(24, .01, .99), 8 * sc); rim(k, 'plastic', fc, back, 8 * sc); // 길쭉한 구멍이 남는 살
    const rear = shift(back, 0, 0, -12 * sc); net(k, 'plastic', dk, rear, [[.1, .24, .9, .24]], 56 * sc, 12);
    for (const e of [-1, 1]) {
      const u = .5 + e * .4; pipe(k, 'plastic', dk, [[e * 50 * sc, ys - 90 * sc, zr + 50 * sc], [e * 64 * sc, ys - 50 * sc, zr - 40 * sc], [e * hb(.16) * .55, lerp(yb0, yb1, .16), rear(.5, .16)[2] - 24 * sc], rear(.5 + e * .3, .36), rear(u, .56)], 14 * sc);
      if (s.arms === false) continue; const ax = e * (x - 48 * sc), top = [ax, armY - 100 * sc, zr + 60 * sc];
      pipe(k, 'plastic', dk, [[e * sw * .7, ys - 80 * sc, zr + 80 * sc], [ax, ys - 56 * sc, zr + 70 * sc], [ax, ys + 20 * sc, zr + 62 * sc], top], 15 * sc);
      k.rod('plastic', dk, top, [ax, armY - 22 * sc, zr - 20 * sc], 12 * sc, 10 * sc); k.rod('plastic', dk, top, [ax, armY - 20 * sc, zr + 190 * sc], 12 * sc, 10 * sc); bead(k, 'plastic', dk, ...top, 17 * sc);
      armpad(k, shade(fc, .78), ax, armY, zr - 50 * sc, zr + 225 * sc, sc, 84);
    }
  },
  // 세일: 틀 없이 당겨 맨 그물 등판과, 뒤에서 올라와 위에서 두 갈래로 갈라지는 Y자 기둥. 좌판은 천을 씌운 쿠션
  'hm-sayl'(k, s, W, H, D) {
    const { x, y, z, sc, ys, zr, zf, R } = frame(W, H, D), fc = s.legColor || '#2b2d31', bc = own(s.color, '#2c2d31'), sw = x * .78, bw = x * .74, yb0 = ys + 70 * sc, yb1 = y - 6 * sc, armY = -y + H * .66;
    base5(k, -y, ys - 80 * sc, R, sc, fc, { arch: 30 });
    k.box('plastic', shade(fc, .85), -100 * sc, 100 * sc, ys - 112 * sc, ys - 62 * sc, zr + 40 * sc, zr + 260 * sc, { r: 22 * sc, seg: 2 });
    k.box('plastic', fc, -sw * .9, sw * .9, ys - 70 * sc, ys - 48 * sc, zr + 16 * sc, zf - 40 * sc, { r: 10 * sc, seg: 2 }); cushion(k, 'fabric', s.seatColor && s.seatColor !== s.color ? s.seatColor : '#3b3d42', sw, ys - 52 * sc, ys, zr, zf, sc);
    const hb = v => bw * lerp(.6, 1, smooth(v / .7)) * lerp(1, .93, smooth((v - .8) / .2)) * corner(v, .1, .8);
    const zc = v => zr - D * .05 - D * .19 * v + D * .05 * Math.sin(PI * clamp(v * 1.5, 0, 1));
    const back = (u, v) => { const e = 2 * u - 1, w = hb(v); return [e * w, lerp(yb0, yb1, v) - 30 * sc * (1 - e * e) * smooth((v - .72) / .28), zc(v) + D * .04 * e * e * (w / bw) * (w / bw)]; };
    // 마름모 그물: 양쪽으로 비스듬한 줄
    const paths = [], a = .5; for (let c = -a + .04; c < 1; c += .052) for (const d of [1, -1]) { const u0 = d > 0 ? c : 1 - c, v0 = clamp((d > 0 ? -u0 : u0 - 1) / (a * d) * d, 0, 1), v1 = clamp((d > 0 ? 1 - u0 : -u0) / (a * d), 0, 1), p0 = Math.min(v0, v1), p1 = Math.max(v0, v1); if (p1 - p0 > .02) paths.push([u0 + a * d * p0, p0, u0 + a * d * p1, p1]); }
    sheet(k, 'glass', bc, shift(back, 0, 0, -3 * sc), 10, 20); net(k, 'plastic', bc, back, paths, 6 * sc, 12); net(k, 'plastic', bc, back, [[0, 0, 0, 1], [1, 0, 1, 1], [0, 1, 1, 1], [0, 0, 1, 0]].map(p => [...p, 2.4]), 5 * sc, 20);
    const rear = shift(back, 0, 0, -8 * sc), fork = [0, lerp(yb0, yb1, .6), zc(.6) - 30 * sc];
    pipe(k, 'plastic', fc, [[0, ys - 90 * sc, zr + 70 * sc], [0, ys - 40 * sc, zr - 50 * sc], [0, lerp(yb0, yb1, .3), zc(.3) - 42 * sc], fork], 18 * sc); // Y자 기둥
    for (const e of [-1, 1]) {
      const u = e < 0 ? .02 : .98, t = rear(u, .93); pipe(k, 'plastic', fc, [fork, [t[0] * .45, lerp(fork[1], t[1], .55), lerp(fork[2], t[2], .4)], t], 12 * sc); bead(k, 'plastic', fc, ...t, 13 * sc);
      pipe(k, 'plastic', fc, [[0, lerp(yb0, yb1, .05), zc(.05) - 40 * sc], rear(.5 + e * .3, 0), rear(u, .02), rear(u, .2)], 10 * sc); // 아래를 받치는 활
      if (s.arms === false) continue; const ax = e * (x - 44 * sc);
      pipe(k, 'plastic', fc, [[e * sw * .7, ys - 84 * sc, zr + 130 * sc], [ax, ys - 64 * sc, zr + 125 * sc], [ax, ys + 10 * sc, zr + 120 * sc], [ax, armY - 26 * sc, zr + 118 * sc]], 15 * sc); armpad(k, shade(fc, .85), ax, armY, zr + 10 * sc, zr + 240 * sc, sc, 80);
    }
  },
  // 코즘: 좌판과 등판이 한 색의 둥근 고리 틀에 메쉬를 씌운 모양이고, 팔걸이도 등판에서 앞으로 뻗은 나뭇잎 꼴 고리다. 높이에 따라 등판이 길어진다
  'hm-cosm'(k, s, W, H, D) {
    const { x, y, z, sc, ys, zr, zf, R } = frame(W, H, D), fc = own(s.color, '#3b3d41'), mc = shade(fc, .66), sw = x * .72, bw = x * .7, yb0 = ys + 24 * sc, yb1 = y - 16 * sc, armY = Math.min(ys + 225 * sc, lerp(yb0, yb1, .6));
    base5(k, -y, ys - 80 * sc, R, sc, fc, { finish: 'metal', arch: 26 });
    k.box('plastic', shade(fc, .8), -80 * sc, 80 * sc, ys - 116 * sc, ys - 66 * sc, zr + 40 * sc, zr + 240 * sc, { r: 24 * sc, seg: 2 });
    const hs = v => sw * lerp(.9, 1, smooth(v / .4)) * corner(v, .24, .5);
    const seat = (u, v) => { const e = 2 * u - 1; return [e * hs(v), ys + 12 * sc * e * e - 50 * sc * Math.pow(smooth((v - .66) / .34), 2) + 14 * sc * (1 - v) * (1 - v) - 12 * sc * (1 - e * e) * Math.sin(PI * v), lerp(zr, zf, v)]; };
    mesh(k, mc, seat, [...across(44), ...along(24)], 5.6 * sc, [0, -3 * sc, 0], 10, 16, 8); rim(k, 'plastic', fc, seat, 15 * sc);
    for (const e of [-1, 1]) pipe(k, 'plastic', fc, [[e * 60 * sc, ys - 84 * sc, zr + 150 * sc], [e * sw * .7, ys - 50 * sc, zr + 170 * sc], seat(e < 0 ? .04 : .96, .45)], 13 * sc, 12); // 좌판 틀을 받치는 팔
    const hb = v => bw * lerp(1, .84, smooth(v)) * corner(v, .2, .5);
    const zc = v => zr - D * .03 - D * .21 * v + D * .055 * Math.sin(PI * clamp(v * 1.4, 0, 1));
    const back = (u, v) => { const e = 2 * u - 1, w = hb(v); return [e * w, lerp(yb0, yb1, v) - 14 * sc * e * e * smooth((v - .8) / .2), zc(v) + D * .06 * e * e * (w / bw) * (w / bw)]; };
    mesh(k, mc, back, [...across(Math.round(clamp((yb1 - yb0) / (11 * sc), 10, 70))), ...along(22)], 5.6 * sc, [0, 0, -3 * sc], 10, 20); rim(k, 'plastic', fc, back, 15 * sc);
    // 뒤: 가운데 기둥이 등판 절반쯤까지 올라와 Y자로 갈라져 등판 양옆을 잡는다. 메쉬 너머로 앞에서도 보인다
    const rear = shift(back, 0, 0, -14 * sc), vf = .44, vt = .7, fork = [0, lerp(yb0, yb1, vf), zc(vf) - 22 * sc];
    k.strip('plastic', fc, [[zr + 70 * sc, ys - 92 * sc], [zr - 40 * sc, ys - 56 * sc], [zc(.12) - 40 * sc, lerp(yb0, yb1, .12)], [zc(.3) - 30 * sc, lerp(yb0, yb1, .3)], [fork[2], fork[1]]], -34 * sc, 34 * sc, 20 * sc, { n: 20 });
    for (const e of [-1, 1]) { const t = rear(e < 0 ? .03 : .97, vt); pipe(k, 'plastic', fc, [[e * 18 * sc, fork[1] - 10 * sc, fork[2]], [t[0] * .5, lerp(fork[1], t[1], .45), lerp(fork[2], t[2], .5) - 6 * sc], t], 15 * sc, 16); }
    if (s.arms !== false) for (const e of [-1, 1]) { // 나뭇잎 팔걸이
      const u = e < 0 ? 0 : 1, at = yy => back(u, clamp((yy - yb0) / (yb1 - yb0), 0, 1)), lo = at(armY - 130 * sc), hi = at(armY + 4 * sc), ax = e * (x - 26 * sc), bez = (a, b, c, t) => a.map((q, i) => (1 - t) * (1 - t) * q + 2 * t * (1 - t) * b[i] + t * t * c[i]);
      const t1 = [ax, armY + 14 * sc, zr + 95 * sc], t2 = [ax, armY - 6 * sc, zr + 270 * sc], b1 = [ax - e * 8 * sc, armY - 92 * sc, zr + 120 * sc];
      k.tube('plastic', fc, [lo, hi, bez(hi, t1, t2, .5), t2, bez(lo, b1, t2, .72), bez(lo, b1, t2, .4)], 11 * sc, { closed: true, n: 56, tension: .5 });
      sheet(k, 'fabric', shade(fc, 1.25), (p, q) => { const a = bez(lo, b1, t2, p), b = bez(hi, t1, t2, p); return a.map((v, i) => lerp(v, b[i], q)); }, 8, 4);
    }
  },
  // 엠바디: 폭이 좁고 허리가 잘록한 등판. 앞은 천이고 뒤는 가운데 등뼈에서 갈비뼈처럼 살이 뻗는다. 팔걸이는 좌판 밑에서 바깥으로 휘어 올라온다
  'hm-embody'(k, s, W, H, D) {
    const { x, y, z, sc, ys, zr, zf, R } = frame(W, H, D), bc = own(s.color, '#2a2b2f'), fr = s.legColor || '#2b2d31', px = '#9a9da3', sw = x * .72, bw = x * .6, yb0 = ys + 34 * sc, yb1 = y - 9 * sc, armY = -y + H * .655;
    base5(k, -y, ys - 96 * sc, R, sc, fr);
    k.box('plastic', shade(fr, .85), -90 * sc, 90 * sc, ys - 140 * sc, ys - 84 * sc, zr + 40 * sc, zr + 250 * sc, { r: 22 * sc, seg: 2 });
    // 좌판: 두꺼운 천 쿠션 아래로 좁은 층이 하나 더 보인다
    k.box('plastic', px, -sw * .86, sw * .86, ys - 88 * sc, ys - 58 * sc, zr + 24 * sc, zf - 46 * sc, { r: 12 * sc, seg: 2 }); cushion(k, 'fabric', s.seatColor && s.seatColor !== s.color ? s.seatColor : bc, sw, ys - 62 * sc, ys, zr, zf, sc, { r: 28, drop: 44, rear: .8, wing: 6 });
    const hb = v => bw * (v < .4 ? lerp(.96, .84, smooth(v / .4)) : lerp(.84, 1, smooth((v - .4) / .45))) * corner(v, .12, .6);
    const zc = v => zr - D * .04 - D * .2 * v + D * .055 * Math.sin(PI * clamp(v * 1.5, 0, 1));
    const back = (u, v) => { const e = 2 * u - 1, w = hb(v); return [e * w, lerp(yb0, yb1, v) - 12 * sc * e * e * smooth((v - .8) / .2), zc(v) + D * .05 * e * e * (w / bw) * (w / bw)]; };
    sheet(k, 'fabric', bc, back, 10, 20); rim(k, 'fabric', bc, back, 9 * sc); net(k, 'fabric', shade(bc, 1.5), shift(back, 0, 0, 2 * sc), across(30, .1, .9), 3 * sc, 8); // 앞면 천의 가로 누빔
    const mat = shift(back, 0, 0, -13 * sc), ribs = []; net(k, 'plastic', px, mat, across(26, .06, .94), 11 * sc); net(k, 'plastic', shade(px, .8), shift(back, 0, 0, -11 * sc), along(9, .04, .96), 5 * sc, 18); // 뒤의 격자 층
    for (const v of [.2, .32, .44, .56, .68, .8]) for (const e of [-1, 1]) ribs.push([.5 + e * .1, v, .5 + e * .36, v], [.5 + e * .36, v - .045, .5 + e * .36, v + .045, .8], [.5 + e * .24, v - .03, .5 + e * .24, v + .03, .7]); // 등뼈에서 뻗는 H자 살
    net(k, 'plastic', fr, shift(back, 0, 0, -20 * sc), ribs, 15 * sc, 4);
    k.strip('plastic', fr, [[zr + 60 * sc, ys - 100 * sc], [zr - 40 * sc, ys - 40 * sc], ...[.06, .2, .35, .5, .65, .8, .92].map(v => [zc(v) - 34 * sc, lerp(yb0, yb1, v)])], -bw * .2, bw * .2, 22 * sc, { n: 28 }); // 넓은 가운데 등뼈
    for (const e of [-1, 1]) {
      if (s.arms === false) continue; const ax = e * (x - 46 * sc);
      pipe(k, 'plastic', fr, [[e * 90 * sc, ys - 110 * sc, zr + 110 * sc], [e * sw * .8, ys - 100 * sc, zr + 112 * sc], [ax, ys - 20 * sc, zr + 112 * sc], [ax, armY - 26 * sc, zr + 112 * sc]], 15 * sc); armpad(k, shade(fr, .8), ax, armY, zr - 6 * sc, zr + 240 * sc, sc);
    }
    k.rod('plastic', fr, [24 * sc, lerp(yb0, yb1, .2), zc(.2) - 36 * sc], [Math.min(bw, 120 * sc), lerp(yb0, yb1, .2) - 10 * sc, zc(.2) - 44 * sc], 7 * sc); k.disc('plastic', shade(fr, .8), Math.min(bw, 120 * sc), lerp(yb0, yb1, .2) - 10 * sc, zc(.2) - 44 * sc, 17 * sc, 20 * sc, 'x', 14); // 등판 각도 손잡이
  },
} });
})(typeof window === 'undefined' ? globalThis : window);
