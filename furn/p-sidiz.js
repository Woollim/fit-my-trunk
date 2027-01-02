// 제품 전용 모형: 시디즈 의자. 제품 목록과 알아보는 이름은 shapes/p-sidiz.js에 있다.
// models의 함수는 (k, s, W, H, D)를 받는다. k는 조각을 모으는 통(furnmodel.js의 kit), s는 빈 곳까지 채운 생김새, W, H, D는 바깥 가로, 높이, 세로(mm).
// 좌표는 x 가로, y 위, z 앞이고 원점은 상자 가운데다. 통이 모든 꼭짓점을 바깥 치수 안으로 누르므로 판정한 크기를 넘지 않는다. 로고와 상표는 그리지 않는다.
// 여섯 의자가 같은 부품(별 모양 다리, 기둥, 좌판, 테두리 등판, 팔걸이)을 쓰고, 제품마다 등판의 테두리와 뒤쪽 받침, 머리 받침, 팔걸이, 색이 다르다.
(function (g) {
const { clamp, lerp, shade } = g.FurnModel.lib, PI = Math.PI;
const pw = (v, p) => Math.sign(v) * Math.pow(Math.abs(v), p), smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const CHROME = '#c3c6ca', TYRE = '#1b1c1f', UNSET = '#33363c', BLACK = '#2b2d31'; // BLACK은 틀 색을 모를 때 채워지는 값. UNSET은 shapes/chair.js가 색을 모를 때 채우는 값이다. 이때는 제품의 흔한 색을 쓴다

// ---- 다리: 별 모양 다섯 갈래와 바퀴. F는 바닥, R은 반지름. o: { f, c 재질과 색, top 가운데 높이, tip 끝 높이, arch 살이 휘는 정도, wide 살의 폭, wheel 바퀴 반지름, cap 바퀴 덮개 색 }
function star(k, F, R, o) {
  const T = g.THREE, wr = o.wheel || 28, re = Math.max(60, R - wr - 3), top = o.top || 112, tip = o.tip || wr * 2 + 12, w = o.wide || 62, hub = o.hub || 44;
  for (let i = 0; i < 5; i++) {
    const a = PI / 2 + PI / 5 + i * PI * .4, ca = Math.cos(a), sa = Math.sin(a), q = k.round(hub * .4, re + 12, 0, 50, -w / 2, w / 2, 9, 2), P = q.attributes.position;
    for (let n = 0; n < P.count; n++) { const t = clamp((P.getX(n) - hub * .4) / (re + 12 - hub * .4), 0, 1), up = F + lerp(top, tip, Math.pow(t, .85)) + (o.arch || 0) * Math.sin(t * PI), th = lerp(o.thick || 52, 24, t); P.setY(n, up - (1 - P.getY(n) / 50) * th); P.setZ(n, P.getZ(n) * lerp(1, .6, t)); }
    q.computeVertexNormals(); q.rotateY(-a); k.add(o.f, o.c, q);
    // 바퀴 두 짝과 덮개
    const px = ca * re, pz = sa * re, turn = a + .9 + i * 1.3, wheel = (off, r, h, f, c) => { const d = new T.CylinderGeometry(r, r, h, 14); d.rotateZ(PI / 2); d.translate(off, 0, 0); d.rotateY(turn); d.translate(px, F + wr, pz); k.add(f, c, d); };
    wheel(-12, wr, 15, 'plastic', o.tyre || TYRE); wheel(12, wr, 15, 'plastic', o.tyre || TYRE); wheel(0, wr * .72, 12, 'plastic', o.cap || o.c); k.rod('plastic', o.cap || o.c, [px, F + wr * 1.2, pz], [px, F + tip - 4, pz], 8, 8, 10);
  }
  k.disc(o.f, o.c, 0, F + top - 26, 0, hub, 56, 'y', 28); k.rod('plastic', '#25262a', [0, F + top - 4, 0], [0, F + top + 118, 0], 27, 25, 20);
}
// ---- 좌판 아래의 기울임 장치와 손잡이. ys는 좌판 아래
function gear(k, F, ys, sw, c, o = {}) {
  k.rod('metal', CHROME, [0, F + 200, 0], [0, ys - 40, 0], 14, 14, 16);
  k.box('plastic', c, -92, 92, ys - 62, ys + 2, -125, 95, { r: 10 });
  for (const e of o.levers || [-1, 1]) { k.rod('plastic', c, [e * 60, ys - 34, 30], [e * (sw - 6), ys - 26, 44], 7, 6, 10); k.box('plastic', c, e < 0 ? -sw - 22 : sw - 14, e < 0 ? -sw + 14 : sw + 22, ys - 34, ys - 20, 24, 66, { r: 5 }); }
}
// ---- 좌판: 앞이 아래로 말린 쿠션. o: { r, puff, fall 앞이 내려가는 만큼, sq 위에서 본 둥글기(2면 원, 클수록 네모), taper 뒤가 좁아지는 비율 }
function seat(k, f, c, x0, x1, y1, t, z0, z1, o = {}) {
  const q = k.round(x0, x1, y1 - t, y1, z0, z1, o.r || 30, 3, o.puff === undefined ? .07 : o.puff), P = q.attributes.position, L = Math.max(1, z1 - z0), hw = Math.max(1, (x1 - x0) / 2), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, n = o.sq || 0;
  for (let i = 0; i < P.count; i++) {
    let e = (P.getX(i) - cx) / hw, w = (P.getZ(i) - cz) / (L / 2), yy = P.getY(i);
    if (n) { const m = Math.max(Math.abs(e), Math.abs(w)), l = Math.pow(Math.pow(Math.abs(e), n) + Math.pow(Math.abs(w), n), 1 / n) || 1, s = m / l; e *= s; w *= s; }
    const u = (w + 1) / 2; yy -= (o.fall === undefined ? 30 : o.fall) * Math.pow(clamp((u - .6) / .4, 0, 1), 2); yy += (o.lift || 0) * Math.pow(clamp((.3 - u) / .3, 0, 1), 2);
    P.setXYZ(i, cx + e * hw * (1 - (o.taper || 0) * (1 - u)), yy, cz + w * L / 2);
  }
  q.computeVertexNormals(); k.add(f, c, q);
}
// ---- 등판이나 머리 받침: 둥근 네모 테두리와 그 안의 면. 위에서 보면 가장자리가 앞으로 감싸고(wrap) 옆에서 보면 z(v)를 따라 휜다
// o: { y0, y1, hw(v) 반폭, z(v), wrap, pow 테두리의 둥글기, frame: [재질, 색, 굵기], layers: [{ f, c, dz, grow 테두리에 대한 크기, bulge 가운데가 나오는 만큼 }] }
function panel(k, o) {
  const T = g.THREE, m = 5, n = 48, e = o.pow || 3;
  const at = (s, t, dz, bulge) => { const cu = pw(Math.cos(t), 2 / e) * s, cv = pw(Math.sin(t), 2 / e) * s, v = .5 + .5 * cv; return [cu * o.hw(v), lerp(o.y0, o.y1, v), o.z(v) + (o.wrap || 0) * cu * cu + dz + (bulge || 0) * Math.sqrt(Math.max(0, 1 - Math.pow(s, 4)))]; };
  for (const l of o.layers || []) {
    const P = [], I = [], gs = l.grow || 1; for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) P.push(...at(j / m * gs, i / n * 2 * PI, l.dz || 0, l.bulge));
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; I.push(a, a + n, b, b, a + n, b + n); }
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setIndex(I); q.computeVertexNormals(); k.add(l.f, l.c, q);
  }
  if (o.frame) { const pts = []; for (let i = 0; i < n; i++) pts.push(at(1, i / n * 2 * PI, o.frame[3] || 0)); k.tube(o.frame[0], o.frame[1], pts, o.frame[2], { closed: true, n: o.pow > 6 ? n * 2 : n, tension: .5 }); }
  return (u, v, dz = 0) => [u * o.hw(v), lerp(o.y0, o.y1, v), o.z(v) + (o.wrap || 0) * u * u + dz]; // 테두리 안의 자리
}
// 등판 위의 한 구역을 덮는 면(위쪽 띠, 허리 받침). at은 panel이 돌려준 자리 함수
function patch(k, f, c, at, u0, u1, v0, v1, dz, nx = 10, ny = 5) {
  const T = g.THREE, P = [], I = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) P.push(...at(lerp(u0, u1, i / nx), lerp(v0, v1, j / ny), dz));
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; I.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1); }
  const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setIndex(I); q.computeVertexNormals(); k.add(f, c, q);
}
// 위에서 본 길(x, z)을 따라 세로로 선 띠. 높이 y0~y1, 두께 t
function ribbon(k, f, c, pts, y0, y1, t) {
  const T = g.THREE, n = pts.length, P = [], I = [];
  for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l, [px, pz] = pts[i], lo = typeof y0 === 'function' ? y0(i / (n - 1)) : y0, hi = typeof y1 === 'function' ? y1(i / (n - 1)) : y1; for (const [s, yy] of [[1, lo], [1, hi], [-1, hi], [-1, lo]]) P.push([px + nx * s * t / 2, yy, pz + nz * s * t / 2]); }
  const v = []; for (let e = 0; e < 4; e++) { const base = v.length / 3, f2 = (e + 1) % 4; for (let i = 0; i < n; i++) v.push(...P[i * 4 + e], ...P[i * 4 + f2]); for (let i = 0; i < n - 1; i++) { const a = base + i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  for (const i of [0, n - 1]) { const base = v.length / 3; for (let e = 0; e < 4; e++) v.push(...P[i * 4 + e]); I.push(base, base + 1, base + 2, base, base + 2, base + 3); }
  const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(v, 3)); q.setIndex(I); q.computeVertexNormals(); k.add(f, c, q);
}
// ---- 높이를 맞추는 T자 팔걸이. e는 왼쪽 -1, 오른쪽 1. xp는 기둥의 가운데, xs는 좌판 쪽 끝, y0은 좌판 아래, y1은 받침 윗면, zc는 받침의 가운데
// o: { c 색, lean 기둥 아래가 뒤로 물러난 만큼, slim 기둥 굵기, deep 기둥 앞뒤 폭, len, wide, pad 받침 길이와 폭과 두께, sq 받침의 둥글기, padColor }
function armT(k, e, xp, xs, y0, y1, zc, o) {
  const c = o.c, lean = o.lean || 0, pt = o.slim || 36, pd = o.deep || 62, len = o.len || 250, wide = o.wide || 95, tk = o.pad || 26, zb = zc - lean;
  k.box('plastic', c, Math.min(e * xs, xp - pt / 2), Math.max(e * xs, xp + pt / 2), y0 - 34, y0 - 8, zb - 32, zb + 32, { r: 6 });
  const q = k.round(xp - pt / 2, xp + pt / 2, y0 - 34, y1 - tk - 2, zc - pd / 2, zc + pd / 2, 11, 2), P = q.attributes.position, hh = Math.max(1, y1 - tk - 2 - y0 + 34);
  for (let i = 0; i < P.count; i++) { const t = (P.getY(i) - y0 + 34) / hh; P.setZ(i, zc + (P.getZ(i) - zc) * lerp(1, .78, t) - lean * (1 - t)); }
  q.computeVertexNormals(); k.add('plastic', c, q);
  k.box('plastic', shade(c, .8), xp + e * (pt / 2 - 2), xp + e * (pt / 2 + 5), y1 - tk - 74, y1 - tk - 52, zc - lean * .3 - 11, zc - lean * .3 + 11, { r: 3 }); // 높이 단추
  k.box('plastic', c, xp - wide * .38, xp + wide * .38, y1 - tk - 12, y1 - tk + 3, zc - len * .3, zc + len * .3, { r: 5 });
  seat(k, o.padFinish || 'leather', o.padColor || shade(c, .85), xp - wide / 2, xp + wide / 2, y1, tk, zc - len / 2 + (o.shift || 0), zc + len / 2 + (o.shift || 0), { r: Math.min(12, tk * .45), puff: 0, fall: 5, sq: o.sq || 5 });
}
// 옆에서 본 길(z, y)을 따라가는 납작한 받침대
const spine = (k, f, c, pts, w, t, x = 0) => k.strip(f, c, pts, x - w / 2, x + w / 2, t, { n: 30 });
const lum = c => { const n = parseInt(c.slice(1), 16); return ((n >> 16) + ((n >> 8) & 255) + (n & 255)) / 765; };

// 공통 치수. 말이 안 되게 작은 크기가 와도 숫자가 깨지지 않게 밑을 둔다(통이 바깥 치수 안으로 누른다)
function dims(W, H, D, seatAt = .44) {
  const x = Math.max(W, 300) / 2, y = Math.max(H, 500) / 2, z = Math.max(D, 300) / 2, F = -y, hs = clamp(2 * y * seatAt, 340, 465);
  return { x, y, z, F, ys: F + hs, R: Math.min(x, z), z0: -z * .70, z1: z * .77 };
}

// ---- 그물 등판 의자의 뼈대. 제품마다 o만 다르다
// o: { frame 틀 색, seat 좌판 색, net: [재질, 색], outline(v) 높이에 따른 등판 폭(0~1), pow 테두리의 둥글기, rim 테두리 굵기, gap 좌판과 등판 사이, lumbar 허리가 나온 만큼, wrap,
//      head: { pad 쿠션 두께(없으면 그물), wide, tall, pow, f, c, fwd, stem }, arm: armT의 o, star: star의 o, cushion: seat의 o, thick 좌판 두께, rear(자리) 뒤쪽 받침을 그리는 함수 }
function mesh(k, s, W, H, D, o) {
  const { x, y, z, F, ys, R, z0, z1 } = dims(W, H, D), fc = o.frame, soft = s.color === UNSET && o.seat ? o.seat : s.color, dark = lum(fc) < .5, net = o.net || ['glass', dark ? '#101114' : shade(fc, .8)];
  const arms = s.arms !== false, sw = clamp(x - (arms ? 80 : 30), 120, o.seatMax || 258), th = o.thick || 62, hd = o.head, head = hd && H >= (o.headFrom || 1110), wheel = dark ? TYRE : '#8d9196';
  star(k, F, R, { f: 'plastic', c: fc, tyre: wheel, ...o.star }); gear(k, F, ys - th - 14, sw, dark ? fc : shade(fc, .62));
  k.box('plastic', fc, -sw + 12, sw - 12, ys - th - 16, ys - th + 18, z0 + 20, z1 - 36, { r: 12 }); // 좌판 밑판
  seat(k, 'fabric', soft, -sw, sw, ys, th, z0, z1, { r: 28, fall: 34, sq: 6, taper: .06, ...o.cushion });
  // 등판
  const tall = head ? (hd.tall || 150) + 46 : 0, yb0 = ys + (o.gap === undefined ? 30 : o.gap), yb1 = y - 12 - Math.min(tall, (y - ys) * .3), bw = Math.min(sw * (o.backWide || 1), x - 16), zb = -z + (o.rim || 12) + 2, zr = z0 - 14;
  const zc = v => lerp(zr, zb, Math.pow(v, 1.3)) + (o.lumbar === undefined ? 30 : o.lumbar) * Math.sin(PI * Math.pow(v, .75)) * (1 - v * .6);
  const layers = net[0] === 'glass' ? [0, -2, -4, -6].map(dz => ({ f: 'glass', c: net[1], dz })) : [{ f: net[0], c: net[1] }];
  const at = panel(k, { y0: yb0, y1: yb1, hw: v => bw * o.outline(v), z: zc, wrap: o.wrap === undefined ? 40 : o.wrap, pow: o.pow || 3.2, frame: ['plastic', fc, o.rim || 12], layers });
  const spot = { at, yb0, yb1, bw, zr, zb, ys, th, z0, z1, fc, x, y, z, F, sw, net }; if (o.rear) o.rear(spot);
  // 머리 받침
  if (head) {
    const h0 = yb1 + 40, h1 = y - (hd.pad ? hd.pad / 2 : 10), hw = bw * (hd.wide || .55), top = at(0, 1), hz = Math.max(top[2] + (hd.fwd === undefined ? 26 : hd.fwd), -z + (hd.pad || 0) + 8), shape = { y0: h0 + (hd.pad ? hd.pad / 2 : 0), y1: h1, hw: v => hw * (hd.outline ? hd.outline(v) : 1), z: v => hz - 8 * v, wrap: hd.wrap === undefined ? 22 : hd.wrap, pow: hd.pow || 3 };
    if (hd.pad) panel(k, { ...shape, frame: [hd.f || 'leather', hd.c || shade(fc, .85), hd.pad / 2, -hd.pad / 2], layers: [{ f: hd.f || 'leather', c: hd.c || shade(fc, .85), bulge: hd.pad * .3 }, { f: 'plastic', c: fc, dz: -hd.pad }] });
    else panel(k, { ...shape, frame: ['plastic', fc, 9], layers: net[0] === 'glass' ? [0, -2, -4].map(dz => ({ f: 'glass', c: net[1], dz })) : [{ f: net[0], c: net[1] }] });
    const sw2 = hd.stem || 56, back = hd.pad ? hd.pad + 4 : 14; spine(k, 'plastic', fc, [[at(0, .84)[2] - 15, lerp(yb0, yb1, .84)], [top[2] - 16, yb1 + 4], [hz - back - 4, h0 + 6], [hz - back, h0 + (h1 - h0) * .5]], sw2, 12);
    k.box('plastic', fc, -sw2 * .75, sw2 * .75, lerp(yb0, yb1, .86), yb1 + 12, top[2] - 24, top[2] + 10, { r: 5 });
  }
  if (arms) for (const e of [-1, 1]) armT(k, e, e * (x - 48), sw - 30, ys - th, ys + clamp((yb1 - ys) * .4, 150, 215), z * .04, { c: fc, ...o.arm });
  return spot;
}
// 등판 옆에서 좌판 아래로 이어지는 옆 틀
const link = (k, q, v, r, zEnd, drop = 0) => { for (const e of [-1, 1]) { const a = q.at(e, v); k.tube('plastic', q.fc, [a, [a[0] * .99, a[1] - (a[1] - q.ys) * .6, a[2] + 6], [e * (q.sw - 4), q.ys - q.th * .5 - drop, q.z0 + 30], [e * (q.sw - 16), q.ys - q.th - 8 - drop, lerp(q.z0, zEnd, .55)], [e * (q.sw - 40), q.ys - q.th - 22 - drop, zEnd]], r, { n: 30, tension: .5 }); } };
// 그물 뒤로 비치는 허리 받침: 가로대와 가운데 손잡이
const lumbar = (k, q, v, wide = .94) => { const l = []; for (let i = -6; i <= 6; i++) l.push(q.at(i / 6 * wide, v, -13)); k.tube('plastic', q.fc, l, 9, { n: 26, tension: .5 }); patch(k, 'plastic', lum(q.fc) < .5 ? shade(q.fc, 1.25) : shade(q.fc, .9), q.at, -wide * .8, wide * .8, v - .07, v + .07, -7, 10, 2); };

g.FurnModel.family({ models: {
  // T50: 위로 갈수록 넓어지는 각진 그물 등판, 좌판 옆으로 내려오는 옆 틀, 뒤로 기운 팔걸이 기둥, 높으면 가죽 머리 받침
  'sidiz-t50'(k, s, W, H, D) {
    mesh(k, s, W, H, D, {
      frame: s.legColor, seat: '#3b3f45', outline: v => lerp(.66, .95, Math.pow(v, .75)), pow: 9, rim: 13, gap: 22, lumbar: 34,
      head: { pad: 46, wide: .5, tall: 150, pow: 3.2, outline: v => .78 + .22 * v }, arm: { lean: 105, len: 255, wide: 98 }, star: { top: 104, arch: 6 },
      rear(q) { link(k, q, .16, 14, 40); lumbar(k, q, .26, .9); const j = q.at(0, .2, -40); spine(k, 'plastic', q.fc, [[-60, q.ys - q.th - 40], [q.zr - 30, q.ys - q.th - 30], [q.zr - 46, q.ys + 20], [j[2], j[1]], [q.at(0, .34, -16)[2], q.at(0, .34)[1]]], 80, 22); },
    });
  },
  // T80: 모서리가 선 네모난 등판에 비치는 그물, 위쪽의 막힌 띠와 비쳐 보이는 허리 받침, 네모난 머리 받침, 각진 팔걸이
  'sidiz-t80'(k, s, W, H, D) {
    const q = mesh(k, s, W, H, D, {
      frame: s.legColor, seat: '#2e3035', net: ['glass', lum(s.legColor) < .5 ? '#121316' : '#d9dbdd'], outline: v => lerp(.88, .94, smooth(v * 2)), pow: 16, rim: 10, gap: 34, lumbar: 24, wrap: 30,
      head: { pad: 40, wide: .6, tall: 150, pow: 7, f: 'fabric', c: s.color === UNSET ? '#2e3035' : s.color, wrap: 26, stem: 46 }, arm: { lean: 95, len: 260, wide: 100, sq: 9, slim: 30 }, star: { top: 92, thick: 40, wide: 50 }, cushion: { sq: 9, taper: .02 }, thick: 70,
      rear(q) { patch(k, 'plastic', q.fc, q.at, -.97, .97, .88, .985, -3, 10, 2); patch(k, 'plastic', lum(q.fc) < .5 ? shade(q.fc, 1.35) : shade(q.fc, .88), q.at, -.72, .72, .12, .42, -9, 10, 4); const l = []; for (let i = -6; i <= 6; i++) l.push(q.at(i / 6 * .96, .27, -16)); k.tube('plastic', q.fc, l, 9, { n: 26, tension: .5 });
        const j = q.at(0, .3, -34); spine(k, 'plastic', q.fc, [[-60, q.ys - q.th - 40], [q.zr - 26, q.ys - q.th - 30], [q.zr - 40, q.ys + 30], [j[2], j[1]], [q.at(0, .5, -14)[2], q.at(0, .5)[1]]], 90, 22); },
    });
  },
  // T60: 위가 둥글고 키가 큰 그물 등판, 등판 옆에서 좌판 아래로 흘러내리는 옆 틀, 그물 머리 받침, 가는 다리
  'sidiz-t60'(k, s, W, H, D) {
    const unset = s.legColor === BLACK; // 색을 모르면 밝은 회색 틀(대표 색)
    mesh(k, s, W, H, D, {
      frame: unset ? '#d6d4ce' : s.legColor, seat: unset ? '#cbc9c4' : '#3b3f45', outline: v => .80 + .13 * Math.sin(PI * (.2 + .5 * v)) - .1 * Math.pow(v, 3), pow: 3.4, rim: 12, gap: 40, lumbar: 34, wrap: 50,
      head: { wide: .56, tall: 175, pow: 3, outline: v => .8 + .2 * v, fwd: 30, stem: 40 }, arm: { lean: 30, len: 250, wide: 92, slim: 30, deep: 50, sq: 3.4 }, star: { top: 96, thick: 38, wide: 46, arch: 8 }, cushion: { sq: 4.2, r: 22 }, thick: 50,
      rear(q) { link(k, q, .3, 15, q.z1 * .5, 6); lumbar(k, q, .24, .8); const j = q.at(0, .2, -36); spine(k, 'plastic', q.fc, [[-40, q.ys - q.th - 40], [q.zr - 20, q.ys - q.th - 30], [j[2], j[1]]], 70, 20); },
    });
  },
  // T40: T50보다 단순한 그물 등판. 가운데 기둥이 등판 중간까지 올라가 가로 허리 받침을 잡는다. 사진을 보지 못하고 만들었다
  'sidiz-t40'(k, s, W, H, D) {
    mesh(k, s, W, H, D, {
      frame: s.legColor, seat: '#3b3f45', outline: v => lerp(.78, .93, smooth(v * 1.4)), pow: 4.6, rim: 12, gap: 48, lumbar: 30,
      head: { wide: .5, tall: 140, pow: 3.4, stem: 44 }, arm: { lean: 0, len: 240, wide: 90 }, star: { top: 108 },
      rear(q) { lumbar(k, q, .3, .95); const j = q.at(0, .3, -30); spine(k, 'plastic', q.fc, [[-60, q.ys - q.th - 40], [q.zr - 34, q.ys - q.th - 32], [q.zr - 50, q.ys + 10], [j[2], j[1]], [q.at(0, .52, -14)[2], q.at(0, .52)[1]]], 76, 22); },
    });
  },
  // T20: 두꺼운 테두리를 두른 길고 둥근 네모 등판, 알약 모양 쿠션 머리 받침, 가는 기둥 위의 얇은 팔걸이, 납작한 다리
  'sidiz-t20'(k, s, W, H, D) {
    const fc = s.legColor === BLACK ? '#56575b' : s.legColor, soft = s.color === UNSET ? '#26272b' : s.color;
    mesh(k, { ...s, color: soft }, W, H, D, {
      frame: fc, net: ['fabric', shade(soft, .9)], outline: v => .8 + .1 * Math.sin(PI * (.1 + .6 * v)), pow: 5, rim: 17, gap: 30, lumbar: 26, wrap: 44,
      head: { pad: 60, wide: .56, tall: 120, pow: 2.5, f: 'fabric', c: soft, wrap: 12, stem: 30 }, arm: { lean: 0, len: 245, wide: 84, pad: 17, slim: 26, deep: 40, sq: 3.2, padFinish: 'plastic' }, star: { top: 84, thick: 34, wide: 48 }, cushion: { sq: 4, r: 30, taper: .03 }, thick: 72, headFrom: 1080,
      rear(q) { for (const e of [-1, 1]) { const a = q.at(e * .8, .1, -10); k.tube('plastic', q.fc, [a, [a[0], q.ys - 10, a[2] - 4], [e * (q.sw - 30), q.ys - q.th - 20, q.z0 + 60], [e * 70, q.ys - q.th - 34, 0]], 15, { n: 24, tension: .5 }); } },
    });
  },
  // 링고: 어린이 의자. 둥근 쿠션 등판을 뒤에서 감싸 양옆으로 나온 띠와 회색 손잡이, 둥근 좌판, 다리 위의 둥근 발 받침
  'sidiz-ringo'(k, s, W, H, D) {
    const { x, y, z, F, ys, R } = dims(W, H, D, .5), white = s.legColor === BLACK ? '#efece5' : s.legColor, soft = s.color === UNSET ? '#e4dccd' : s.color, grey = '#9da1a6', th = 64;
    star(k, F, R, { f: 'plastic', c: white, tyre: grey, cap: white, top: 96, thick: 40, wide: 50, wheel: 25 });
    // 발 받침: 앞쪽을 두르는 둥근 테
    const ring = []; for (let i = 0; i <= 40; i++) { const a = PI / 2 + (i / 40 - .5) * PI * 1.55; ring.push([Math.cos(a) * R * .8, F + 86, Math.sin(a) * R * .8]); } k.tube('plastic', white, ring, 15, { n: 60, tension: .5 });
    k.rod('plastic', white, [0, F + 90, 0], [0, F + 250, 0], 38, 32, 24); k.rod('metal', CHROME, [0, F + 240, 0], [0, ys - th - 20, 0], 15, 15, 16);
    // 좌판: 흰 받침 위의 둥근 쿠션
    const sr = Math.min(x - 34, z * .8, 240), zs = z - sr - 6;
    k.disc('plastic', white, 0, ys - th - 26, zs - sr * .1, sr * .5, 40, 'y', 28); seat(k, 'plastic', white, -sr + 6, sr - 6, ys - th + 14, 34, zs - sr + 6, zs + sr - 6, { r: 15, puff: 0, fall: 0, sq: 2.6 });
    seat(k, 'fabric', soft, -sr, sr, ys, th, zs - sr, zs + sr, { r: 30, fall: 22, sq: 2.6, puff: .1 });
    // 등판: 흰 껍데기와 쿠션
    const yb0 = ys + 30, yb1 = y - 8, bw = Math.max(60, x - 26), zr = zs - sr + 6, zt = -z + 20, zc = v => lerp(zr, zt, Math.pow(v, 1.2)) + 18 * Math.sin(PI * v), hw = v => bw * (1 - .34 * Math.pow(v, 1.8));
    const at = panel(k, { y0: yb0, y1: yb1, hw, z: zc, wrap: 40, pow: 2.7, frame: ['plastic', white, 9, -8], layers: [{ f: 'fabric', c: soft, bulge: 30, grow: .97 }, { f: 'plastic', c: white, dz: -16 }] });
    spine(k, 'plastic', white, [[zs - sr * .3, ys - th - 20], [zr - 26, ys - th - 14], [zr - 34, ys + 30], [at(0, .3, -24)[2], at(0, .3)[1]], [at(0, .55, -20)[2], at(0, .55)[1]]], 96, 16);
    // 등판 뒤에서 양옆으로 돌아 나오는 띠와 손잡이
    const by = ys + 24, bh = clamp((yb1 - yb0) * .36, 70, 140), ax = x - 8, zb = at(0, .3, -22)[2], ze = Math.min(zs + sr * .1, z - 40), belt = [];
    for (let i = 0; i <= 36; i++) { const t = i / 36 * 2 - 1, a = t * PI * .5; belt.push(Math.abs(t) > .72 ? [Math.sign(t) * ax, lerp(zb + (ze - zb) * .62, ze, (Math.abs(t) - .72) / .28)] : [pw(Math.sin(a / .72), .8) * ax, zb + (ze - zb) * .62 * (1 - pw(Math.cos(a / .72), .8))]); }
    ribbon(k, 'plastic', white, belt, by, t => by + bh * (1 - .28 * Math.sin(PI * t)), 13);
    for (const e of [-1, 1]) { const len = (ze - zb) * .3; k.box('plastic', grey, e * ax - 9, e * ax + 9, by + bh - 4, by + bh + 9, ze - len, ze + 3, { r: 6, seg: 2 }); k.box('dark', shade(white, .45), e * ax - 7.2, e * ax + 7.2, by + bh * .5, by + bh - 14, ze - len * .9, ze - 12, { r: 6, seg: 2 }); }
  },
} });
})(typeof window === 'undefined' ? globalThis : window);
