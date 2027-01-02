// 소파 묶음. 그리는 법만 담는다. 종류와 변수의 형식은 shapes/sofa.js에 있다.
// make의 함수는 (k, s, W, H, D)를 받는다. k는 조각을 모으는 통(furnmodel.js의 kit), s는 빈 곳까지 채운 생김새, W, H, D는 바깥 가로, 높이, 세로(mm).
// 좌표는 x 가로, y 위, z 앞이고 원점은 상자 가운데다. 통이 모든 꼭짓점을 바깥 치수 안으로 누르므로 판정한 크기를 넘지 않는다.
// 팔걸이, 등, 좌석이 있는 종류는 모두 couch 하나로 그리고, 종류마다 비율과 기본값만 다르게 준다.
(function (g) {
const { clamp, lerp, shade, legs } = g.FurnModel.lib, PI = Math.PI, abs = Math.abs, min = Math.min, max = Math.max;

// ---- 조각
// 자리(0.5mm 단위)를 숫자 하나로 바꾼다
const spot = (a, b, d) => (Math.round(a * 2) + 16384) + (Math.round(b * 2) + 16384) * 32768 + (Math.round(d * 2) + 16384) * 1073741824;
// 같은 자리의 꼭짓점끼리 법선을 합쳐 이음매가 보이지 않게 한다
function smooth(q) {
  q.computeVertexNormals(); const P = q.attributes.position, N = q.attributes.normal, m = new Map(), key = i => spot(P.getX(i), P.getY(i), P.getZ(i));
  for (let i = 0; i < P.count; i++) { const e = key(i), a = m.get(e) || [0, 0, 0]; a[0] += N.getX(i); a[1] += N.getY(i); a[2] += N.getZ(i); m.set(e, a); }
  for (let i = 0; i < P.count; i++) { const a = m.get(key(i)), l = Math.hypot(a[0], a[1], a[2]) || 1; N.setXYZ(i, a[0] / l, a[1] / l, a[2] / l); }
}
// 푹신한 덩어리: 모서리를 둥글린 상자를 축마다 다른 칸 수로 나누고 warp로 부풀리거나 누른다.
// o: r 모서리 반지름, at 놓을 자리(없으면 상자 가운데), seg 모서리 칸, m [x, y, z] 평평한 곳의 칸, warp(p, ix, n, sg, S) 가운데 기준 좌표 p를 고치고 눌린 자리면 'in', 단추 자리면 'dot'을 돌려준다, rot [x, y, z] 가운데를 축으로 돌리기, dot 단추 색
function soft(k, f, c, x0, x1, y0, y1, z0, z1, o = {}) {
  const S = [x1 - x0, y1 - y0, z1 - z0]; if (!(S[0] > 1 && S[1] > 1 && S[2] > 1)) return;
  const T = g.THREE, sg = o.seg || 2, n = (o.m || [1, 1, 1]).map(v => max(1, v) + sg * 2), r = max(.01, min(o.r === undefined ? 30 : o.r, S[0] / 2.01, S[1] / 2.01, S[2] / 2.01)), inner = S.map(v => v / 2 - r);
  const q = new T.BoxGeometry(1, 1, 1, n[0], n[1], n[2]), P = q.attributes.position, N = q.attributes.normal, dots = [], dent = [];
  for (let i = 0; i < P.count; i++) {
    const ix = [P.getX(i), P.getY(i), P.getZ(i)].map((v, a) => Math.round((v + .5) * n[a]));
    const e = ix.map((j, a) => j <= sg ? [-1, 1 - j / sg, -inner[a]] : j >= n[a] - sg ? [1, (j - n[a] + sg) / sg, inner[a]] : [0, 0, lerp(-inner[a], inner[a], (j - sg) / (n[a] - sg * 2))]);
    const v = e.map(u => u[0] * Math.tan(u[1] * PI / 4)), l = Math.hypot(v[0], v[1], v[2]) || 1, d = v.map(u => u / l), p = e.map((u, a) => u[2] + d[a] * r);
    const hit = o.warp && o.warp(p, ix, n, sg, S); if (hit) dent.push(i); if (hit === 'dot') dots.push(i);
    P.setXYZ(i, p[0], p[1], p[2]); N.setXYZ(i, d[0], d[1], d[2]);
  }
  if (o.warp) smooth(q);
  if (o.rot) { if (o.rot[2]) q.rotateZ(o.rot[2]); if (o.rot[0]) q.rotateX(o.rot[0]); if (o.rot[1]) q.rotateY(o.rot[1]); }
  const at = o.at || [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]; q.translate(at[0], at[1], at[2]);
  for (const i of dots.slice(0, 40)) { const b = new T.SphereGeometry(9, 6, 4); b.scale(1, 1, .6); b.translate(P.getX(i), P.getY(i), P.getZ(i)); k.add(f, o.dot || shade(c, .78), b); }
  // 눌린 자리는 어둡게 칠해 멀리서도 누빔이 읽히게 한다
  const dim = new Set(dent.map(i => spot(P.getX(i), P.getY(i), P.getZ(i))));
  k.add(f, c, q, dim.size ? { ao: (a, b, d) => dim.has(spot(a, b, d)) ? .6 : 1 } : {});
}
// 가운데가 볼록하고 가장자리로 갈수록 얇아지는 쿠션. ax 방향의 두께를 줄인다. side가 1이면 한쪽 면만
const crown = (ax, amt, side) => (p, ix, n, sg, S) => { const [a, b] = [0, 1, 2].filter(v => v !== ax), u = 2 * p[a] / S[a], w = 2 * p[b] / S[b]; if (!side || p[ax] > 0) p[ax] *= 1 - amt * (1 - (1 - Math.pow(abs(u), 2.4)) * (1 - Math.pow(abs(w), 2.4))); };
// 가운데를 ax 방향으로 부풀린다(등 쿠션)
const bulge = (ax, amt) => (p, ix, n, sg, S) => { const [a, b] = [0, 1, 2].filter(v => v !== ax), u = 2 * p[a] / S[a], w = 2 * p[b] / S[b]; p[ax] *= 1 + amt * (1 - u * u) * (1 - w * w); };
// +ax 면을 누벼 넣는다. button 마름모로 놓인 단추, channel 첫째 축을 가르는 골, rolls 둘째 축을 가르는 골, grid 격자
const tuft = (ax, kind, dep) => (p, ix, n, sg) => {
  if (ix[ax] !== n[ax]) return; const [a, b] = [0, 1, 2].filter(v => v !== ax), ja = ix[a] - sg, jb = ix[b] - sg, ma = n[a] - sg * 2, mb = n[b] - sg * 2, ia = ja > 0 && ja < ma, ib = jb > 0 && jb < mb, oa = ja >= 0 && ja <= ma, ob = jb >= 0 && jb <= mb;
  if (kind === 'button') { if (ia && ib && ja % 2 === 1 && jb % 2 === 1 && (ja + jb) % 4 === 2) { p[ax] -= dep; return 'dot'; } return; }
  if ((kind !== 'rolls' && ia && ob && ja % 2 === 0) || (kind !== 'channel' && ib && oa && jb % 2 === 0)) { p[ax] -= dep; return 'in'; }
};
// 누빔에 맞는 칸 수. len을 unit 간격으로 나눈 짝수
const cells = (len, unit, most) => 2 * clamp(Math.round(len / unit / 2), 1, most);
const lattice = (kind, la, lb) => kind === 'button' ? [2 * clamp(Math.round(la / 260), 1, 5) + 2, 2 * clamp(Math.round(lb / 260), 1, 2) + 2] : kind === 'channel' ? [cells(la, 130, 9), 1] : kind === 'rolls' ? [1, cells(lb, 150, 4)] : kind === 'grid' ? [cells(la, 210, 6), cells(lb, 210, 4)] : [3, 3];
const all = (...fs) => (...a) => { let hit; for (const fn of fs) if (fn) hit = fn(...a) || hit; return hit; };
// 공처럼 둥근 덩어리(빈백, 둥근 오토만). pe가 작을수록 옆이 곧고 pv가 작을수록 위아래가 평평하다. warp(p, 각도)는 단위 좌표를 고친다
function blob(k, f, c, cx, cy, cz, rx, ry, rz, o = {}) {
  if (!(rx > 1 && ry > 1 && rz > 1)) return; const T = g.THREE, q = new T.SphereGeometry(1, o.seg || 24, o.rings || 14), P = q.attributes.position, sp = (v, e) => Math.sign(v) * Math.pow(abs(v), e);
  for (let i = 0; i < P.count; i++) { const X = P.getX(i), Y = P.getY(i), Z = P.getZ(i), rad = Math.hypot(X, Z), R = Math.pow(rad, o.pe || 1), p = rad > 1e-6 ? [R * X / rad, sp(Y, o.pv || 1), R * Z / rad] : [0, sp(Y, o.pv || 1), 0]; if (o.warp) o.warp(p, Math.atan2(Z, X)); P.setXYZ(i, cx + p[0] * rx, cy + p[1] * ry, cz + p[2] * rz); }
  smooth(q); k.add(f, c, q);
}
// 쿠션 테두리를 도는 가는 줄
function pipe(k, f, c, x0, x1, y, z0, z1, r, n = 36) {
  if (x1 - x0 < r * 4 || z1 - z0 < r * 4) return; const T = g.THREE, e = r * .45, pts = [[x0 + r, z0], [x1 - r, z0], [x1 - e, z0 + e], [x1, z0 + r], [x1, z1 - r], [x1 - e, z1 - e], [x1 - r, z1], [x0 + r, z1], [x0 + e, z1 - e], [x0, z1 - r], [x0, z0 + r], [x0 + e, z0 + e]].map(([a, b]) => new T.Vector3(a, y, b));
  k.add(f, c, new T.TubeGeometry(new T.CatmullRomCurve3(pts, true, 'catmullrom', .3), n, 5, 4, true));
}
// 기대 놓은 쿠션
function pillow(k, f, c, cx, cy, cz, size, rot) { const t = size * .34; soft(k, f, c, cx - size / 2, cx + size / 2, cy - size / 2, cy + size / 2, cz - t / 2, cz + t / 2, { r: t * .45, m: [3, 3, 1], warp: crown(2, .72), rot }); }
// 다리. pts는 [x, z] 자리. 각진, 가늘어지는, 철제 다리는 자리마다 세우고 나머지 모양은 공통 다리에 맡긴다
function feet(k, s, pts, y0, y1, box) {
  const L = s.legs, h = y1 - y0, cx = (box[0] + box[1]) / 2, cz = (box[2] + box[3]) / 2; if (h < 5 || L === 'none') return;
  if (L === 'plinth') return k.box(s.legFinish, s.legColor, box[0] + 22, box[1] - 22, y0, y1 + 2, box[2] + 22, box[3] - 28, { r: 2 });
  if (L !== 'block' && L !== 'taper' && L !== 'metal') return legs(k, { ...s, midLeg: box[1] - box[0] > 1700 }, box[0], box[1], y0, y1 + 2, box[2], box[3], { w: 48 });
  for (const [px, pz] of pts) {
    const sx = Math.sign(px - cx), sz = Math.sign(pz - cz);
    if (L === 'block') k.box(s.legFinish, s.legColor, px - 25, px + 25, y0, y1 + 4, pz - 25, pz + 25, { grain: 1, r: 5 });
    else if (L === 'taper') { const e = min(h * .16, 26); k.rod(s.legFinish, s.legColor, [px + sx * e * .4, y0, pz + sz * e * .4], [px - sx * e, y1 + 4, pz - sz * e], 12, 21, 12); }
    else { k.rod('metal', s.legColor, [px, y0 + 4, pz], [px, y1 + 4, pz], 10, 10, 10); k.disc('metal', s.legColor, px, y0 + 3, pz, 17, 6, 'y', 12); }
  }
}
const corners = (x0, x1, z0, z1, mid) => { const o = []; for (const px of mid ? [x0, (x0 + x1) / 2, x1] : [x0, x1]) for (const pz of [z0, z1]) o.push([px, pz]); return o; };
const ARM = { square: [.105, 90, 200], round: [.125, 120, 230], slim: [.045, 45, 80], slope: [.09, 80, 170], pillow: [.14, 130, 260], wood: [.04, 42, 60], none: [0, 0, 0] };
const DEEP = { button: 34, channel: 30, rolls: 24, grid: 24 }; // 누빔이 들어가는 깊이
const SEAT = { low: .6, mid: .53, high: .44 };

// ---- 팔걸이, 등, 좌석이 있는 소파. o: one 1인용, rolls 등 쿠션에 가로 골, wings 날개, side 옆에도 등받이(모듈의 모서리 칸), corner ㄱ자, seat 좌석 높이 비율, ct 좌석 쿠션 두께, bt 등 두께, leg 다리 높이
function couch(k, s, W, H, D, o = {}) {
  const x = W / 2, y = H / 2, z = D / 2, f = s.finish, c = s.color, cc = s.seatColor || c, dk = v => shade(c, v), st = ARM[s.sofaArm] ? s.sofaArm : 'square', tk = s.tufting || 'none';
  const n = max(1, min(clamp(Math.round(s.seats || 1), 1, 5), Math.floor(W / 330) || 1)), bare = s.legs === 'none';
  const lh = bare ? 0 : min(H * .4, s.legHeight || min(o.leg || (s.legs === 'plinth' ? 55 : 110), H * (o.leg ? .3 : .14))), base = -y + lh;
  const sh = clamp(H * (o.seat || SEAT[s.backHeight] || .53), min(H * .3, 280), 470), ys = -y + sh, tight = s.seatCushion === 'tight', ct = tight ? 0 : min(o.ct || 150, (sh - lh) * .55);
  const side = s.chaise === 'left' ? -1 : s.chaise === 'right' ? 1 : 0, ext = side && !o.side && D > 1200, foot = !ext && (s.footrest || (s.unfolded && s.type === 'recliner')) && D > 700;
  const reach = ext ? min(950, D * .6) : foot ? D * .66 : D, zf = -z + reach, bt = min(reach * .45, o.bt || clamp(reach * .24, 110, 250)), bf = bt * .7;
  const [ak, a0, a1] = ARM[st], aw = min(W * .24, clamp(W * ak * (o.one ? 1.6 : 1), a0, a1)), low = s.backHeight === 'low', ah = low ? y : min(y, ys + clamp(H * (st === 'slim' || st === 'wood' ? .17 : .2), 60, 230));
  const corner = o.corner && ext, wall = corner || o.side ? side : 0; // wall 쪽은 팔걸이 대신 등받이가 옆을 막는다
  const L = -x + (wall < 0 ? bf : aw), R = x - (wall > 0 ? bf : aw), sw = (R - L) / n, wf = s.legFinish, wc = s.legColor, wood = st === 'wood';
  const lite = n + (corner ? 2 : 0) >= 4; // 좌석이 많으면 조각마다 칸을 줄여 삼각형 수를 지킨다
  const tilt = s.unfolded && s.type === 'recliner' ? -.34 : -.14;

  // 몸통과 등받이 틀
  const tt = tk === 'channel' ? 'none' : tk, top = (kind, dep) => kind !== 'none' && tuft(1, kind, dep || DEEP[kind]); // 윗면 누빔
  if (tight) { const la = lattice(tt, W, reach); soft(k, f, cc, -x + 6, x - 6, base, ys, -z + 8, zf - 2, { r: min(34, (ys - base) * .3), m: [la[0], 1, la[1]], warp: all(crown(1, .06, 1), top(tt)) }); }
  else if (wood) { k.box(wf, wc, -x + 4, x - 4, base, ys - ct + 2, -z + 6, zf - 6, { r: 6, grain: 0 }); }
  else k.box(f, dk(.92), -x + 6, x - 6, base, ys - ct + 2, -z + 8, zf - 8, { r: 14, seg: 2 });
  const bc = s.backCushion, whole = bc === 'tight', head = s.headrests ? min(170, (y - ys) * .34) : 0, ft = whole ? y : y - min((y - ys) * .16, 80) - head * .5;
  if (wood) { k.box(wf, wc, -x + 4, x - 4, base, ft, -z, -z + min(40, bf * .5), { r: 6, grain: 0 }); }
  else k.box(f, c, -x + (wall < 0 ? 0 : 10), x - (wall > 0 ? 0 : 10), base, ft, -z, -z + bf, { r: 34, seg: 3 });
  if (wall) { const a = wall < 0 ? -x : x - bf; k.box(f, c, a, a + bf, base, ft, -z + 4, corner ? z : zf, { r: 34, seg: 3 }); }

  // 팔걸이. e는 쪽, z0~z1은 앞뒤
  const arm = (e, z0, z1) => {
    const a = e < 0 ? -x : x - aw, b = a + aw, S1 = ah - base;
    if (st === 'square') k.box(f, c, a, b, base, ah, z0, z1, { r: min(45, aw * .32), seg: 3 });
    else if (st === 'slim') k.box(f, c, a, b, base, ah, z0, z1, { r: min(16, aw * .3), seg: 2 });
    else if (st === 'round') { const r = aw / 2; k.box(f, c, a + aw * .12, b - aw * .12, base, ah - r, z0, z1 - 8, { r: 10 }); k.disc(f, c, (a + b) / 2, ah - r, (z0 + z1) / 2, r, z1 - z0 - 6, 'z', 20); k.disc(f, dk(.9), (a + b) / 2, ah - r, z1 - 3, r * .72, 5, 'z', 16); }
    else if (st === 'slope') soft(k, f, c, a, b, base, ah, z0, z1, { r: min(40, aw * .3), m: [1, 1, 3], warp: (p, ix, nn, sg, S) => { if (p[1] > 0) p[1] -= (ah - ys) * .6 * (p[2] / S[2] + .5) * (p[1] / (S[1] / 2)); } });
    else if (st === 'pillow') { k.box(f, c, a, b, base, ys + 10, z0, z1, { r: 22, seg: 2 }); soft(k, f, c, a, b, ys - 20, ah, z0 + 6, z1, { r: min(aw * .46, (ah - ys) * .5, 80), m: [1, 1, 3], warp: crown(1, .1, 1) }); }
    else if (st === 'wood') { for (const pz of [z0, z1 - 52]) k.box(wf, wc, a, b, -y, ah - 20, pz, pz + 52, { r: 5, grain: 1 }); k.box(wf, wc, a, b, ah - 26, ah, z0, z1, { r: 7, grain: 2 }); k.box(wf, wc, a + aw * .2, b - aw * .2, base + 20, base + 70, z0 + 40, z1 - 40, { r: 4, grain: 2 }); }
    return S1;
  };
  if (st !== 'none') for (const e of [-1, 1]) if (e !== wall) arm(e, -z + 4, ext && e === side ? -z + reach * .9 : zf);
  if (corner && st !== 'none') { const a = side < 0 ? -x : x - bf - (reach - bf), b = side < 0 ? -x + bf + (reach - bf) : x; k.box(f, c, a, b, base, ah, z - aw, z, { r: min(45, aw * .32), seg: 3 }); }
  if (o.wings) for (const e of [-1, 1]) { const t = clamp(aw * .55, 45, 90), a = e < 0 ? -x : x - t; soft(k, f, c, a, a + t, ah - 30, y, -z + bf * .5, -z + bf * .5 + min(reach * .5, 380), { r: t * .45, m: [1, 3, 2], warp: (p, ix, nn, sg, S) => { const u = clamp(p[1] / S[1] + .5, 0, 1), w = p[2] / S[2] + .5; p[2] -= S[2] * w * (.62 * Math.pow(1 - u, 1.6) + .1 * u * u); } }); }

  // 좌석 쿠션. ㄱ자와 카우치는 뻗은 쪽 끝 좌석이 길다
  const seats = [], end = corner && st !== 'none' ? z - aw : z - 2, zb = -z + bf;
  for (let i = 0; i < n; i++) { const a = L + sw * i + 3, b = a + sw - 6, long = ext && !corner && i === (side > 0 ? n - 1 : 0); seats.push([a, b, zb, long ? end : zf - 2, long]); }
  if (s.seatCushion === 'bench' && n > 1) { const keep = seats.filter(q => q[4]), rest = seats.filter(q => !q[4]); seats.length = 0; seats.push([rest[0][0], rest[rest.length - 1][1], zb, zf - 2], ...keep); }
  const wing = corner ? (side > 0 ? [R - (reach - bf) + 3, R - 3] : [L + 3, L + (reach - bf) - 3]) : null, wn = corner ? max(1, Math.round((end - zf) / max(sw, 400))) : 0;
  for (let j = 0; j < wn; j++) { const d0 = zf + (end - zf) * j / wn, d1 = zf + (end - zf) * (j + 1) / wn; seats.push([wing[0], wing[1], d0 + (j ? 3 : 0), d1 - 3, 0, 1]); }
  if (ext) { const q = corner ? wing : seats.find(e => e[4]); if (q) { const a = q[0] - 3, b = q[1] + 3; if (tight) soft(k, f, cc, a, b, base, ys, zf - 30, end, { r: min(34, (ys - base) * .3), m: [3, 1, 3], warp: crown(1, .06, 1) }); else k.box(wood ? wf : f, wood ? wc : dk(.92), a + 3, b - 3, base, ys - ct + 2, zf - 20, z - 8, { r: wood ? 6 : 14, seg: 2 }); } }
  const heavy = seats.length >= 6;
  if (!tight) for (const [a, b, d0, d1] of seats) {
    const kind = lite && seats.length > 2 ? 'none' : tt, la = lattice(kind, b - a, d1 - d0);
    soft(k, f, cc, a, b, ys - ct, ys, d0, d1, { r: min(42, ct * .3), m: heavy ? [1, 1, 1] : [la[0], 1, la[1]], warp: all(crown(1, .1, 1), top(kind)) });
    if (s.piping) pipe(k, f, dk(.62), a + 6, b - 6, ys - ct * .12, d0 + 6, d1 - 6, min(40, ct * .3), heavy ? 12 : lite ? 20 : 36);
  }

  // 등 쿠션. 살짝 눕힌다
  const bh = y - ys + 20 - head, back = (a, b, i, turn) => {
    // turn이 있으면 옆 등받이에 기대도록 돌려 놓는다. a~b는 그때 앞뒤 자리다
    const loose = bc === 'loose', t = bt * (loose ? .8 : .72), w = b - a - (loose ? 26 : 4), hh = loose ? bh * .94 : bh, cy = ys + hh / 2 - 22, rolls = o.rolls && !loose;
    const mid = (a + b) / 2, put = (u0, u1, v0, v1, d0, d1, opt) => turn ? soft(k, f, cc, u0, u1, v0, v1, d0, d1, { ...opt, rot: [opt.rot[0], turn > 0 ? -PI / 2 : PI / 2, opt.rot[2]], at: [turn > 0 ? x - bt * .92 : -x + bt * .92, (v0 + v1) / 2, mid] }) : soft(k, f, cc, mid + u0, mid + u1, v0, v1, -z + bt * .92 + d0, -z + bt * .92 + d1, opt);
    put(-w / 2, w / 2, cy - hh / 2, cy + hh / 2, -t / 2, t / 2, { r: loose ? 74 : 52, seg: lite ? 2 : 3, m: rolls ? [1, 6, 1] : [1, 1, 1], warp: all(bulge(2, loose ? .34 : .22), rolls && tuft(2, 'rolls', 24)), rot: [tilt - (loose ? .06 : 0), 0, loose ? (i % 2 ? .05 : -.04) : 0] });
    if (head) put(-w / 2 + 14, w / 2 - 14, y - head - 24, y, -t * .55, t * .5, { r: 42, seg: heavy ? 1 : 2, m: [lite ? 1 : 3, 1, 1], warp: bulge(2, .2), rot: [tilt * .7, 0, 0] });
  };
  if (whole) {
    const a = wall < 0 ? L : st === 'none' || ah < y - 40 ? -x + 8 : L - 4, b = wall > 0 ? R : st === 'none' || ah < y - 40 ? x - 8 : R + 4, la = lattice(tk, b - a, y - ys), lean = min(bt * .45, 60);
    soft(k, f, cc, a, b, ys - (tight ? 6 : ct * .3), y, -z + bf * .4, -z + bt + lean * .4, { r: min(38, bt * .3), seg: 2, m: [la[0], la[1], 1], dot: dk(.78), warp: all((p, ix, nn, sg, S) => { p[2] -= lean * clamp(p[1] / S[1] + .5, 0, 1) * (p[2] / S[2] + .5); }, tk !== 'none' && tuft(2, tk, DEEP[tk]), tk === 'none' && o.rolls && tuft(2, 'rolls', 24)) });
    if (head) for (let i = 0; i < n; i++) { const p = L + sw * i + 16, q = p + sw - 32; soft(k, f, cc, p, q, y - head - 10, y, -z + bf * .5, -z + bt + 26, { r: 40, m: [3, 1, 1], warp: bulge(2, .2) }); }
  } else {
    for (let i = 0; i < n; i++) back(L + sw * i + 3, L + sw * (i + 1) - 3, i);
    for (let j = 0; j < wn; j++) back(zf + (end - zf) * j / wn + 3, zf + (end - zf) * (j + 1) / wn - 3, j + n, side);
  }

  // 발받침, 올려 둔 쿠션, 다리
  if (foot) { const p0 = L + 10, p1 = R - 10, t = min(110, max(40, ct || 90)); soft(k, f, cc, p0, p1, ys - t - 30, ys - 30, zf - 6, z - 4, { r: min(36, t * .4), m: [3, 1, 3], warp: crown(1, .1, 1), rot: [.1, 0, 0] }); for (const e of [-.55, .55]) k.rod('metal', '#6f7378', [e * (p1 - p0) / 2, base + 30, zf - 90], [e * (p1 - p0) / 2, ys - t - 24, z - (z - zf) * .45], 9, 9, 8); }
  const np = clamp(Math.round(s.pillows || 0), 0, 4), ps = min(430, sw * .66, (y - ys) * 1.25);
  if (ps > 120) for (let i = 0; i < np; i++) { const e = i % 2 ? -1 : 1, inner = i > 1, px = e > 0 ? L + ps * (inner ? 1.42 : .5) + 8 : R - ps * (inner ? 1.42 : .5) - 8; if (inner && n < 3) break; pillow(k, f, i % 2 ? dk(.74) : dk(1.14), px, ys + ps * .47, -z + bt + ps * .3, ps, [-.32, e * (inner ? .1 : .34), e * (inner ? -.05 : .08)]); }
  const ins = min(46, W * .08), zi = min(52, reach * .12), pts = corners(-x + ins, x - ins, -z + zi, zf - zi, n > 2);
  if (ext) { const q = corner ? wing : seats.find(e => e[4]); if (q) pts.push([q[0] + ins, z - zi], [q[1] - ins, z - zi]); }
  if (s.skirt && lh) { k.box(f, dk(.9), -x + 3, x - 3, -y, base + 8, -z + 5, zf - 3, { r: 3 }); k.box(f, dk(.74), -x + 2, x - 2, base + 2, base + 9, -z + 4, zf - 2, { r: 2 }); if (ext) { const q = corner ? wing : seats.find(e => e[4]); if (q) k.box(f, dk(.9), q[0], q[1], -y, base + 8, zf - 10, z - 3, { r: 3 }); } }
  else if (s.legs === 'plinth' && ext) { feet(k, s, [], -y, base, [-x, x, -z, zf]); const q = corner ? wing : seats.find(e => e[4]); if (q) k.box(wf, wc, q[0] + 22, q[1] - 22, -y, base + 2, zf - 40, z - 28, { r: 2 }); }
  else feet(k, s, pts, -y, base, [-x + (ins - 25), x - (ins - 25), -z + (zi - 25), zf - (zi - 25)]);
}

// 소파베드를 편 모습: 좌석과 등이 나란히 누운 평평한 판
function flat(k, s, W, H, D) {
  const x = W / 2, y = H / 2, z = D / 2, f = s.finish, c = s.seatColor || s.color, lh = s.legs === 'none' ? 0 : min(H * .5, s.legHeight || min(160, H * .4)), t = min(H - lh, 240), tk = s.tufting === 'none' ? 'grid' : s.tufting, cut = -z + D * .48;
  for (const [d0, d1] of [[-z + 2, cut - 4], [cut + 4, z - 2]]) { const la = lattice(tk === 'channel' ? 'grid' : tk, W, d1 - d0); soft(k, f, c, -x + 2, x - 2, y - t, y, d0, d1, { r: min(40, t * .32), m: [la[0], 1, la[1]], warp: all(crown(1, .05, 1), tuft(1, tk === 'channel' ? 'grid' : tk, DEEP[tk])) }); }
  if (y - t > -y + lh + 4) k.box('metal', s.legColor, -x + 30, x - 30, -y + lh, y - t + 4, -z + 40, z - 40, { r: 4 });
  feet(k, s, corners(-x + 60, x - 60, -z + 70, z - 70, W > 1500), -y, min(-y + lh, y - t), [-x + 35, x - 35, -z + 45, z - 45]);
}

g.FurnModel.family({ kind: {}, make: {
  sofa(k, s, W, H, D) { couch(k, s, W, H, D, { one: s.type === 'armchair' }); },
  armchair(k, s, W, H, D) { const M = g.FurnModel.make; (s.bent ? M.bent : M.sofa)(k, s, W, H, D); },
  cornersofa(k, s, W, H, D) { couch(k, s, W, H, D, { corner: true }); },
  recliner(k, s, W, H, D) { couch(k, s, W, H, D, { one: s.seats === 1, rolls: true }); },
  wingchair(k, s, W, H, D) { couch(k, { ...s, seats: 1 }, W, H, D, { one: true, wings: true }); },
  sofabed(k, s, W, H, D) { s.unfolded ? flat(k, s, W, H, D) : couch(k, s, W, H, D, { bt: clamp(D * .2, 90, 190) }); },
  sofamodule(k, s, W, H, D) { couch(k, s, W, H, D, { side: true, seat: .5 }); },
  sofabench(k, s, W, H, D) { couch(k, s, W, H, D, { bt: clamp(D * .17, 60, 130), ct: 95, seat: .52, leg: 250 }); },
  floorsofa(k, s, W, H, D) { couch(k, { ...s, legs: 'none' }, W, H, D, { seat: .46, ct: 190 }); },

  // 데이베드 소파: 등과 양옆의 틀 안에 매트리스를 놓는다. 틀은 나무나 단색이면 판, 금속이면 살, 천이면 푹신한 판이다
  daysofa(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, f = s.finish, c = s.color, softy = f === 'fabric' || f === 'leather', metal = f === 'metal', lh = s.legs === 'none' ? 0 : min(H * .3, s.legHeight || min(140, H * .18)), base = -y + lh;
    const th = softy ? clamp(W * .05, 60, 110) : metal ? 28 : clamp(W * .02, 26, 44), sh = clamp(H * .52, min(H * .3, 240), 480), ys = -y + sh, rail = min(110, (sh - lh) * .4), top = s.backHeight === 'high' ? ys + (y - ys) * .55 : y, sides = s.sofaArm !== 'none';
    k.box(softy ? f : f, softy ? shade(c, .92) : c, -x + 3, x - 3, base, base + rail, -z + 3, z - 3, { r: softy ? 12 : 5, grain: 0 });
    if (metal) {
      const r = 13, bar = (p, q, rr = 8) => k.rod('metal', c, p, q, rr, rr, 8), posts = [[-x + r, -z + r], [x - r, -z + r]]; if (sides) posts.push([-x + r, z - r], [x - r, z - r]);
      for (const [px, pz] of posts) bar([px, -y, pz], [px, pz < 0 ? y - r : top - r, pz], r);
      bar([-x + r, y - r, -z + r], [x - r, y - r, -z + r], r); for (let i = 1, m = max(2, Math.round(W / 120)); i < m; i++) bar([lerp(-x + r, x - r, i / m), base + rail, -z + r], [lerp(-x + r, x - r, i / m), y - r, -z + r]);
      if (sides) for (const e of [-1, 1]) { bar([e * (x - r), top - r, -z + r], [e * (x - r), top - r, z - r], r); for (let i = 1, m = max(2, Math.round(D / 130)); i < m; i++) bar([e * (x - r), base + rail, lerp(-z + r, z - r, i / m)], [e * (x - r), top - r, lerp(-z + r, z - r, i / m)]); }
    } else {
      k.box(f, c, -x, x, base, y, -z, -z + th, { r: softy ? 30 : 6, seg: softy ? 3 : 1, grain: 0 });
      if (sides) for (const e of [-1, 1]) k.box(f, c, e < 0 ? -x : x - th, e < 0 ? -x + th : x, base, top, -z + 2, z, { r: softy ? 30 : 6, seg: softy ? 3 : 1, grain: 2 });
    }
    const in0 = sides ? th + 4 : 4, mf = softy ? f : 'fabric', mc = s.seatColor;
    soft(k, mf, mc, -x + in0, x - in0, base + rail - 6, ys, -z + th + 4, z - 3, { r: min(46, (ys - base - rail) * .35), m: [5, 1, 3], warp: crown(1, .07, 1) });
    if (s.piping) pipe(k, mf, shade(mc, .62), -x + in0 + 6, x - in0 - 6, ys - 14, -z + th + 10, z - 9, 40);
    const np = clamp(Math.round(s.pillows || 0), 0, 4), ps = min(480, (W - in0 * 2) / max(np, 1) * .92, (y - ys) * 1.3);
    if (ps > 120) for (let i = 0; i < np; i++) pillow(k, 'fabric', i % 2 ? shade(softy ? c : '#b9b1a4', .8) : softy ? shade(c, 1.12) : '#d9d2c4', lerp(-x + in0, x - in0, (i + .5) / np), ys + ps * .46, -z + th + ps * .3, ps, [-.3, 0, i % 2 ? .04 : -.04]);
    feet(k, softy || metal ? s : { ...s, legFinish: f, legColor: c }, corners(-x + 40, x - 40, -z + 40, z - 40, W > 1700), -y, base, [-x + 15, x - 15, -z + 15, z - 15]);
  },

  // 셰이즈 롱: 긴 쪽(가로) 한쪽 끝에 등받이가 솟고 뒤쪽 등은 발 쪽으로 낮아진다
  chaiselongue(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, f = s.finish, c = s.color, cc = s.seatColor || c, e = s.chaise === 'right' ? -1 : 1, X = (a, b) => e > 0 ? [a, b] : [-b, -a], lh = s.legs === 'none' ? 0 : min(H * .4, s.legHeight || min(150, H * .2)), base = -y + lh;
    const sh = clamp(H * .5, min(H * .3, 240), 440), ys = -y + sh, tight = s.seatCushion === 'tight', ct = min(130, (sh - lh) * .5), ht = clamp(W * .13, 110, 230), bt = s.sofaArm === 'none' ? 0 : clamp(D * .2, 80, 170), tk = s.tufting || 'none';
    k.box(f, shade(c, .92), -x + 5, x - 5, base, ys - ct + 2, -z + 5, z - 5, { r: 14, seg: 2 });
    const la = lattice(tk === 'channel' ? 'none' : tk, W - ht, D - bt), [p0, p1] = X(-x + ht - 30, x - 3);
    soft(k, f, cc, p0, p1, ys - ct, ys, -z + bt * .6, z - 3, { r: min(44, ct * .34), m: [la[0], 1, la[1]], warp: all(crown(1, .09, 1), tk !== 'none' && tk !== 'channel' && tuft(1, tk, DEEP[tk])) });
    if (s.piping) pipe(k, f, shade(c, .62), p0 + 6, p1 - 6, ys - ct * .12, -z + bt * .6 + 6, z - 9, 40);
    const [h0, h1] = X(-x, -x + ht); soft(k, f, c, h0, h1, base, y, -z, z, { r: min(70, ht * .42), seg: 3 });
    if (bt) { const [b0, b1] = X(-x + ht - 40, x * .25); soft(k, f, c, b0, b1, base, y, -z, -z + bt, { r: min(48, bt * .4), seg: 2, m: [5, 1, 1], warp: (p, ix, nn, sg, S) => { const u = clamp(e * p[0] / S[0] + .5, 0, 1); if (p[1] > 0) p[1] -= (y - ys - 30) * Math.pow(u, 1.5) * (p[1] / (S[1] / 2)); } }); }
    const r = min(95, (y - ys) * .4, D * .2); if (r > 30) { const [c0] = X(-x + ht + r * .7, 0), cx = e > 0 ? c0 : -(-x + ht + r * .7); k.disc(f, shade(cc, .86), cx, ys + r - 8, bt * .3, r, max(10, D - bt - 60), 'z', 18); }
    feet(k, s, corners(-x + 50, x - 50, -z + 50, z - 50, W > 1700), -y, base, [-x + 25, x - 25, -z + 25, z - 25]);
  },

  // 오토만: 푹신한 상자나 원통. 윗면을 누빌 수 있다
  ottoman(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, f = s.finish, c = s.color, cc = s.seatColor || c, lh = s.legs === 'none' ? 0 : min(H * .45, s.legHeight || min(90, H * .2)), base = -y + lh, tk = s.tufting || 'none', split = s.seatCushion !== 'tight', ct = split ? min(120, (H - lh) * .4) : 0;
    if (s.round) {
      blob(k, f, c, 0, (base + y - ct) / 2 , 0, x, (y - ct - base) / 2, z, { pe: .16, pv: .3, seg: 28, rings: 10 });
      if (split) blob(k, f, cc, 0, y - ct * .55, 0, x - 4, ct * .55, z - 4, { pe: .3, pv: .55, seg: 28, rings: 8 });
      if (tk !== 'none') k.ball(f, shade(cc, .78), 0, y - 3, 0, 14, .4);
      if (s.piping) { const T = g.THREE, pts = []; for (let i = 0; i < 12; i++) pts.push(new T.Vector3(Math.cos(i / 12 * 2 * PI) * (x - 5), y - ct - (split ? 0 : min(40, H * .12)), Math.sin(i / 12 * 2 * PI) * (z - 5))); k.add(f, shade(c, .62), new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), 36, 5, 4, true)); }
    } else {
      const kind = tk === 'channel' ? 'grid' : tk, la = lattice(kind, W, D);
      if (split) k.box(f, c, -x + 4, x - 4, base, y - ct + 2, -z + 4, z - 4, { r: min(24, H * .1), seg: 2 });
      soft(k, f, cc, -x, x, split ? y - ct : base, y, -z, z, { r: min(split ? 40 : 34, (split ? ct : H - lh) * .3), m: [la[0], 1, la[1]], dot: shade(cc, .78), warp: all(crown(1, split ? .12 : .04, 1), kind !== 'none' && tuft(1, kind, DEEP[kind])) });
      if (s.piping) pipe(k, f, shade(c, .62), -x + 5, x - 5, y - (split ? ct * .1 : min(34, H * .1)), -z + 5, z - 5, 36);
    }
    feet(k, s, corners(-x + min(50, W * .16), x - min(50, W * .16), -z + min(50, D * .16), z - min(50, D * .16)), -y, base, [-x + 20, x - 20, -z + 20, z - 20]);
  },

  // 빈백: 알갱이가 아래로 쏠린 자루. 솔기가 세로로 난다
  beanbag(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, b = s.bagShape || 'round', sm = (a, c, v) => { const t = clamp((v - a) / (c - a), 0, 1); return t * t * (3 - 2 * t); };
    blob(k, s.finish, s.color, 0, 0, 0, x, y, z, { seg: 24, rings: 16, pe: b === 'flat' ? .5 : .8, pv: b === 'flat' ? .6 : 1, warp: (p, a) => {
      const t = (p[1] + 1) / 2; let m = 1, yy = p[1];
      if (b === 'pear') { m = t < .3 ? lerp(.9, 1, t / .3) : lerp(1, .1, Math.pow((t - .3) / .7, 1.25)); yy = t < .3 ? -1 + (t / .3) * .42 : lerp(-.58, 1, (t - .3) / .7); }
      else if (b === 'chair') { const front = sm(-.45, .35, p[2]); m = lerp(.86, 1, sm(.75, .2, t)); if (yy > -.2) yy = lerp(yy, -.2 + (yy + .2) * .3, front); yy = yy < -.55 ? lerp(-1, -.55, sm(-1, -.55, yy)) : yy; }
      else if (b === 'round') { m = t < .35 ? lerp(.88, 1, t / .35) : 1; yy = yy < -.5 ? -1 + (yy + 1) * .5 : lerp(-.75, 1, (yy + .5) / 1.5); }
      const seam = 1 - .035 * Math.pow(abs(Math.cos(a * 3)), 24) * (b === 'flat' ? 0 : 1); p[0] *= m * seam; p[2] *= m * seam; p[1] = clamp(yy, -1, 1);
    } });
    if (b === 'pear') k.ball(s.finish, shade(s.color, .8), 0, y - 12, 0, min(22, x * .2), .7);
    if (b === 'flat') k.ball(s.finish, shade(s.color, .78), 0, y - 2, 0, 14, .3);
  },

  // 안마의자: 둥근 옆 몸통 사이에 좌석, 머리까지 오는 등받이, 종아리를 감싸는 다리받침
  massagechair(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, f = s.finish, c = s.color, ic = s.seatColor || shade(c, .6), pw = clamp(W * .27, 40, 260), Y = v => -y + H * v, Z = v => -z + D * v;
    k.box('plastic', '#25272b', -x + pw * .4, x - pw * .4, -y, Y(.07), Z(.1), Z(.74), { r: 12 });
    for (const e of [-1, 1]) { // 옆 몸통과 팔 받침
      const a = e < 0 ? -x : x - pw; soft(k, f, c, a, a + pw, Y(.04), Y(.6), Z(.06), Z(.8), { r: pw * .48, seg: 3, m: [1, 2, 4], warp: (p, ix, n, sg, S) => { if (p[1] > 0) p[1] -= S[1] * .2 * Math.pow(clamp(p[2] / S[2] + .5, 0, 1), 2) * (p[1] / (S[1] / 2)); } });
      const i0 = e < 0 ? a + pw * .5 : a + pw * .12; soft(k, f, ic, i0, i0 + pw * .38, Y(.5), Y(.6), Z(.3), Z(.72), { r: 20, m: [1, 1, 2], rot: [.12, 0, 0] });
      const w0 = e < 0 ? -x + pw * .5 : x - pw * 1.05; soft(k, f, c, w0, w0 + pw * .55, Y(.58), Y(.8), Z(.14), Z(.42), { r: pw * .26, seg: 2, rot: [-.2, 0, 0] }); // 어깨 날개
    }
    soft(k, f, c, -x + pw * .55, x - pw * .55, Y(.3), y, -z, Z(.26), { r: min(90, D * .1), seg: 3, m: [2, 3, 1], warp: (p, ix, n, sg, S) => { p[2] += S[2] * .55 * (.5 - clamp(p[1] / S[1] + .5, 0, 1)); } });
    soft(k, f, ic, -x + pw * .95, x - pw * .95, Y(.36), Y(.86), Z(.13), Z(.3), { r: 34, seg: 2, m: [1, 8, 1], warp: all(bulge(2, .15), tuft(2, 'rolls', 12), (p, ix, n, sg, S) => { p[2] += S[2] * .9 * (.5 - clamp(p[1] / S[1] + .5, 0, 1)); }) });
    soft(k, f, shade(ic, 1.25), -x + pw * 1.05, x - pw * 1.05, Y(.84), Y(.98), Z(.05), Z(.2), { r: 36, seg: 2, m: [3, 1, 1], warp: bulge(2, .25) }); // 머리 쿠션
    soft(k, f, ic, -x + pw * .9, x - pw * .9, Y(.27), Y(.41), Z(.24), Z(.74), { r: 34, m: [3, 1, 3], warp: crown(1, .12, 1) });
    soft(k, f, c, -x + pw * .8, x - pw * .8, Y(.03), Y(.4), Z(.7), z, { r: min(60, D * .08), seg: 3 });
    for (const e of [-1, 1]) { const w = (x - pw * .8) * .62, a = e < 0 ? -w - (x - pw * .8) * .14 : (x - pw * .8) * .14; k.box(f, shade(ic, .55), a, a + w, Y(.12), Y(.4) + 2, Z(.76), z, { r: 10, seg: 2 }); } // 종아리가 들어가는 홈
  },
} });
Object.assign(g.FurnModel.lib, { puffy: soft, lattice, warps: { crown, tuft, all } }); // furn/parts.js가 함께 쓴다
})(typeof window === 'undefined' ? globalThis : window);
