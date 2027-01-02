// 제품 전용 모형: 그 밖의 의자 제품. 제품 목록과 알아보는 이름은 shapes/p-seats.js에 있다.
// models의 함수는 (k, s, W, H, D)를 받는다. k는 조각을 모으는 통(furnmodel.js의 kit), s는 빈 곳까지 채운 생김새, W, H, D는 바깥 가로, 높이, 세로(mm).
// 좌표는 x 가로, y 위, z 앞이고 원점은 상자 가운데다. 통이 모든 꼭짓점을 바깥 치수 안으로 누르므로 판정한 크기를 넘지 않는다. 로고와 상표는 그리지 않는다.
(function (g) {
const { clamp, lerp, shade } = g.FurnModel.lib, PI = Math.PI, abs = Math.abs;

// ---- 이 묶음이 함께 쓰는 조각
// 네모(u, v 0~1)를 모서리가 둥근 네모(-1~1)로 옮긴다. n이 클수록 모서리가 각지다
const sq = (u, v, n) => { const a = 2 * u - 1, b = 2 * v - 1, m = Math.max(abs(a), abs(b)), l = Math.pow(Math.pow(abs(a), n) + Math.pow(abs(b), n), 1 / n) || 1; return [a * m / l, b * m / l]; };
// 둥근 네모의 테두리를 한 바퀴 도는 점
const ring = (n, m, fn) => Array.from({ length: m }, (_, i) => { const t = i / m * 2 * PI, c = Math.cos(t), s = Math.sin(t); return fn(Math.sign(c) * Math.pow(abs(c), 2 / n), Math.sign(s) * Math.pow(abs(s), 2 / n)); });
// [[t, 값], …] 사이를 부드럽게 잇는다
const ease = (pts, t) => { if (t <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) { const q = (t - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]); return lerp(pts[i - 1][1], pts[i][1], q * q * (3 - 2 * q)); } return pts[pts.length - 1][1]; };
// 굽은 면 한 장. fn(u, v)는 [x, y, z]이고 u, v는 0~1. t가 있으면 그 두께의 앞뒤 세 겹과 테두리를 만든다
function sheet(k, finish, color, fn, nu, nv, t = 0, o) {
  const T = g.THREE, P = [], N = [], I = [], w = nu + 1, e = 1e-3, cnt = w * (nv + 1);
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv; P.push(fn(u, v)); if (!t) continue;
    const a = fn(Math.min(1, u + e), v), b = fn(Math.max(0, u - e), v), c = fn(u, Math.min(1, v + e)), d = fn(u, Math.max(0, v - e)), du = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dv = [c[0] - d[0], c[1] - d[1], c[2] - d[2]];
    const n = [du[1] * dv[2] - du[2] * dv[1], du[2] * dv[0] - du[0] * dv[2], du[0] * dv[1] - du[1] * dv[0]], l = Math.hypot(n[0], n[1], n[2]); N.push(l > 1e-9 ? n.map(q => q / l) : [0, 0, 0]);
  }
  const V = []; for (const side of t ? [1, -1] : [0]) P.forEach((p, i) => V.push(p[0] + (t ? N[i][0] * side * t / 2 : 0), p[1] + (t ? N[i][1] * side * t / 2 : 0), p[2] + (t ? N[i][2] * side * t / 2 : 0)));
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * w + i, b = a + 1, c = a + w, d = c + 1; I.push(a, b, d, a, d, c); if (t) I.push(cnt + a, cnt + d, cnt + b, cnt + a, cnt + c, cnt + d); }
  if (t) { const B = []; for (let i = 0; i < nu; i++) B.push(i); for (let j = 0; j < nv; j++) B.push(j * w + nu); for (let i = nu; i > 0; i--) B.push(nv * w + i); for (let j = nv; j > 0; j--) B.push(j * w); B.forEach((p, i) => { const q = B[(i + 1) % B.length]; I.push(q, p, p + cnt, q, p + cnt, q + cnt); }); }
  const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(V, 3)); q.setIndex(I); q.computeVertexNormals(); k.add(finish, color, q, { grain: 1, ...o });
}
// 등받이의 가운데 면. a는 좌우(-1~1), b는 아래에서 위(-1~1). w는 높이마다의 반폭, rec는 위로 가며 뒤로 눕는 만큼, lum은 허리께가 앞으로 나온 만큼, wrap은 양옆이 앞으로 감싸는 만큼
const backFn = o => (a, b) => { const t = (b + 1) / 2, s = t < .6 ? Math.sin(PI * t / .6) : 0; return [a * ease(o.w, t), lerp(o.y0, o.y1, t), o.z0 - o.rec * t + o.lum * s * s + o.wrap * a * a]; };
const moved = (p, dz) => [p[0], p[1], p[2] + dz];
// 다섯 갈래 받침, 바퀴, 가스 기둥. y0 바닥, R 바퀴 끝까지의 반지름, o.top 기둥이 닿는 높이, o.flat 납작한 알루미늄 갈래
function star(k, y0, R, o) {
  const T = g.THREE, c = o.color, hub = y0 + 92, pr = Math.max(40, R - 30), f = o.flat ? 'metal' : 'plastic';
  for (let i = 0; i < 5; i++) {
    const a = PI / 2 + i * PI * .4, ca = Math.cos(a), sa = Math.sin(a), px = ca * pr, pz = sa * pr;
    if (o.flat) { const q = new T.BoxGeometry(1, 1, 1), P = q.attributes.position; for (let n = 0; n < P.count; n++) { const r = P.getX(n) + .5, rad = lerp(16, pr + 16, r), hw = lerp(31, 17, r) * 2 * P.getZ(n), top = lerp(hub + 14, y0 + 72, r); P.setXYZ(n, ca * rad - sa * hw, P.getY(n) > 0 ? top : top - lerp(36, 15, r), sa * rad + ca * hw); } q.computeVertexNormals(); k.add(f, c, q); }
    else k.rod(f, c, [0, hub, 0], [px, y0 + 66, pz], 25, 15, 10);
    for (const e of [-1, 1]) { const q = new T.CylinderGeometry(27, 27, 13, 18); q.rotateZ(PI / 2); q.rotateY(PI / 2 - a); q.translate(px - sa * e * 10, y0 + 27, pz + ca * e * 10); k.add('plastic', o.wheel || '#1d1e21', q); }
    k.ball('plastic', '#222326', px, y0 + 42, pz, 20, .8); k.rod('plastic', '#222326', [px, y0 + 40, pz], [px, y0 + 68, pz], 8, 8, 8);
  }
  k.disc(f, c, 0, hub - 4, 0, 46, 46, 'y', 24); k.rod('plastic', '#1f2023', [0, hub, 0], [0, lerp(hub, o.top, .55), 0], 28, 25, 20); k.rod('metal', '#9a9ea3', [0, hub + 10, 0], [0, o.top, 0], 14, 14, 16);
}
// 좌판 쿠션과 그 아래 틀, 기울기 장치. 쿠션 윗면이 ys
function seat(k, f, c, sw, ys, th, z0, z1, under) {
  k.pad(f, c, -sw, sw, ys - th, ys, z0, z1, Math.min(40, th * .48), .1);
  k.box('plastic', under, -sw + 12, sw - 12, ys - th - 14, ys - th + 12, z0 + 14, z1 - 26, { r: 12, seg: 2 });
  k.box('plastic', '#25272b', -82, 82, ys - th - 54, ys - th - 8, -100, 90, { r: 10 });
  k.rod('plastic', '#25272b', [60, ys - th - 34, 40], [Math.min(sw + 26, 150), ys - th - 30, 40], 7, 7, 8); // 높이 조절 손잡이
}
// 팔걸이 하나. e는 왼쪽 -1, 오른쪽 1. xi 좌판 아래 붙는 곳, xo 기둥, y0 붙는 높이, y1 받침 윗면, zc 받침 가운데, pw와 pl 받침 폭과 길이
function arm(k, e, o) {
  const cx = e * o.xo; k.tube('plastic', o.col, [[e * o.xi, o.y0, o.z0], [e * (o.xo - 26), o.y0 + 4, o.z0], [cx, o.y0 + 44, o.z0], [cx, o.y1 - 30, o.z0 + (o.slant || 0)]], o.r || 13, { tension: .4, n: 28 });
  k.box('plastic', o.col, cx - 17, cx + 17, o.y1 - 46, o.y1 - 22, o.zc - 46, o.zc + 46, { r: 7 });
  k.box('plastic', o.pad, cx - o.pw / 2, cx + o.pw / 2, o.y1 - 26, o.y1, o.zc - o.pl / 2, o.zc + o.pl / 2, { r: 11, seg: 2 });
}
// 바퀴 달린 의자가 함께 쓰는 자리 잡기
function office(s, W, H, D, th, armOut, ratio = .455) {
  const x = W / 2, y = H / 2, z = D / 2, ys = -y + clamp(H * ratio, Math.min(H * .4, 380), 520), zs0 = -z + D * .24;
  return { x, y, z, ys, th, zs0, zs1: z - 14, sw: clamp(x - armOut, Math.min(x, 60), 255), R: Math.min(x, z) - 2, c: s.color, f: s.finish, lc: s.legColor, armTop: Math.min(ys + 200, y - 4) };
}

// ---- 임스 플라스틱 쉘 의자. wire가 참이면 철사 다리(DSR), 아니면 나무 다리(DSW)
function eames(k, s, W, H, D, wire) {
  const T = g.THREE, x = W / 2, y = H / 2, z = D / 2, plain = s.finish === 'wood' && s.color === '#c79a66', c = plain ? '#e2dfd6' : s.color, ys = -y + H * .52, zf = z - 5, L = D - 10;
  // 옆에서 본 쉘의 길: 좌판 앞 끝에서 등받이 위까지
  const C = new T.CatmullRomCurve3([[0, -22], [.035, 4], [.2, 0], [.42, -18], [.61, -8], [.74, 38], [.815, H * .15], [.875, H * .285], [.925, H * .39], [.955, H * .462]].map(([a, b]) => new T.Vector3(0, ys + b, zf - a * L)), false, 'catmullrom', .5).getSpacedPoints(240);
  const at = v => { const i = clamp(v, 0, 1) * 240, a = Math.floor(i), b = Math.min(240, a + 1); return [lerp(C[a].y, C[b].y, i - a), lerp(C[a].z, C[b].z, i - a)]; };
  sheet(k, 'plastic', c, (u, v) => {
    const a = 2 * u - 1, e = abs(2 * v - 1) * .972, cap = Math.pow(1 - Math.pow(e, 6), 1 / 6), p = at(v);
    const hw = (x - 4) * ease([[0, .9], [.22, 1], [.5, .97], [.67, .84], [.82, .89], [.93, .88], [1, .82]], v) * cap, lift = ease([[0, 14], [.2, 48], [.45, 60], [.62, 38], [.76, 6], [1, 0]], v), wrap = ease([[0, 0], [.5, 0], [.66, 30], [.8, 50], [1, 26]], v);
    return [a * hw, p[0] + lift * Math.pow(abs(a), 2.4), p[1] + wrap * a * a];
  }, 16, 44, 7);
  // 다리: 위는 좌판 아래에 모이고 아래는 벌어진다
  const top = ys - 26, tx = W * .2, legs = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([ex, ez]) => ({ a: [ex * tx, top, ez > 0 ? zf - L * .2 : zf - L * .58], b: [ex * (x - 13), -y, ez > 0 ? z - 14 : -z + D * .1] })), on = (l, f) => l.a.map((v, i) => lerp(v, l.b[i], f));
  const lc = s.legColor !== s.color ? s.legColor : '#c9a06a', wc = wire ? '#c4c7cb' : '#232427';
  for (const l of legs) {
    if (wire) { k.rod('metal', wc, l.b, l.a, 5, 5, 8); k.ball('plastic', '#1f2022', l.b[0], -y + 5, l.b[2], 8, .7); }
    else { k.rod('wood', lc, l.b, on(l, .06), 9, 14.5, 14, { grain: 1 }); k.rod('metal', wc, on(l, .06), on(l, -.03), 12, 12, 10); }
    k.disc('plastic', '#1f2022', l.a[0], top + 5, l.a[2], 17, 12, 'y', 14); // 쉘에 붙는 고무 받침
  }
  for (let i = 0; i < 4; i++) { const p = legs[i], q = legs[(i + 1) % 4], side = i % 2; // 다리 사이의 철사
    if (wire) { k.rod('metal', wc, on(p, .05), on(q, .7), 3, 3, 6); k.rod('metal', wc, on(q, .05), on(p, .7), 3, 3, 6); }
    else if (side) k.rod('metal', wc, on(p, .2), on(q, .2), 3.4, 3.4, 6); else { k.rod('metal', wc, on(p, .12), on(q, .6), 3.4, 3.4, 6); k.rod('metal', wc, on(q, .12), on(p, .6), 3.4, 3.4, 6); }
  }
  k.rod('metal', wc, legs[0].a, legs[1].a, 4, 4, 6); k.rod('metal', wc, legs[3].a, legs[2].a, 4, 4, 6);
}

g.FurnModel.family({ models: {
  'eames-dsw'(k, s, W, H, D) { eames(k, s, W, H, D, false); },
  'eames-dsr'(k, s, W, H, D) { eames(k, s, W, H, D, true); },

  // 스토케 트립트랩: 뒤로 기운 두 옆기둥과 바닥대(ㄴ자), 홈에 끼운 좌판과 발판, 굽은 등받이 두 장
  'stokke-tripptrapp'(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, plain = s.finish === 'wood' && s.color === '#c79a66', f = plain ? 'wood' : s.finish, c = plain ? '#dcbb8a' : s.color, bt = clamp(W * .045, 6, 22), pw = clamp(D * .1, 8, 50), rh = clamp(H * .05, 6, 42), pt = clamp(H * .022, 4, 18);
    const zF = z - pw * .62, zT = -z + D * .2, zp = v => lerp(zF, zT, (v + y) / H), xi = x - bt, over = .03;
    for (const e of [-1, 1]) {
      const x0 = e < 0 ? -x : xi;
      k.strip(f, c, [[zF + (zF - zT) * over, -y - H * over], [zT - (zF - zT) * over, y + H * over]], x0, x0 + bt, pw, { n: 2, grain: 1 }); // 위아래 끝은 통이 수평으로 잘라 준다
      k.box(f, c, x0, x0 + bt, -y, -y + rh, -z, zF + pw * .5, { r: 2, grain: 2 });
      for (let i = 0; i < 14; i++) { const v = lerp(-y + H * .13, -y + H * .73, i / 13); k.box('dark', shade(c, .62), e < 0 ? -xi - .2 : xi - .7, e < 0 ? -xi + .7 : xi + .2, v - 2.4, v + 2.4, zp(v) - pw * .52, zp(v) + pw * .52, { r: .3 }); } // 높이를 바꾸는 홈
      for (const v of [-y + H * .45, -y + H * .16]) k.disc('metal', '#8f9398', e * (x - .8), v, zp(v), 7.5, 1.6, 'x', 12);
    }
    // 좌판과 발판: 기둥 뒤로 조금, 앞으로 길게 나온다
    const plate = (v, back, fwd) => sheet(k, f, c, (a, b) => { const [p, q] = sq(a, b, 7); return [p * (xi + bt * .35), v, lerp(zp(v) - back, Math.min(z - 1, zp(v) + fwd), (q + 1) / 2)]; }, 10, 10, pt, { grain: 0 });
    plate(-y + H * .58, pw * .85, D * .42); plate(-y + H * .27, pw * .85, D * .56);
    const sh = clamp(H * .085, 8, 70); for (const v of [y - sh * .75, y - sh * 2.15]) sheet(k, f, c, (a, b) => [lerp(-xi - bt * .3, xi + bt * .3, a), v + (b - .5) * sh, zp(v) + pw * .12 - D * .075 * (1 - Math.pow(2 * a - 1, 2))], 14, 2, Math.min(13, pw * .4), { grain: 0 });
    k.box(f, c, -xi, xi, -y + 3, -y + rh - 2, -z + D * .15, -z + D * .15 + bt * 1.15, { r: 2 }); // 바닥대를 잇는 가로대
    for (const v of [-y + H * .45, -y + H * .16]) k.rod('metal', '#2c2d30', [-xi, v, zp(v)], [xi, v, zp(v)], 4, 4, 8);
  },

  // 스틸케이스 씽크: 검은 테두리에 메쉬를 씌운 등받이, 그 뒤의 가로 철사와 허리 받침, 옆에서 좌판으로 내려오는 팔
  'steelcase-think'(k, s, W, H, D) {
    const { x, y, z, ys, th, zs0, zs1, sw, R, c, f, lc, armTop } = office(s, W, H, D, 55, 92), z0 = zs0 + 6;
    star(k, -y, R, { color: lc, top: ys - th - 40 }); seat(k, f, c, sw, ys, th, zs0, zs1, lc);
    const B = backFn({ w: [[0, sw * .86], [.4, sw * .93], [1, sw * .9]], y0: ys + 60, y1: y - 12, z0, rec: z0 + z - 40, lum: 26, wrap: 26 });
    k.tube('plastic', lc, ring(8, 30, B), 11, { closed: true, tension: .5, n: 84 });
    for (const dz of [0, -3, -6]) sheet(k, 'glass', shade(c, .4), (u, v) => { const [a, b] = sq(u, v, 8); return moved(B(a * .985, b * .985), dz); }, 12, 16); // 비치는 메쉬 세 겹
    for (let j = 0; j < 15; j++) { const b = lerp(-.84, .86, j / 14), a0 = Math.pow(1 - Math.pow(abs(b), 8), 1 / 8) * .97; for (let i = 0; i < 3; i++) k.rod('metal', '#2c2e31', moved(B(lerp(-a0, a0, i / 3), b), -9), moved(B(lerp(-a0, a0, (i + 1) / 3), b), -9), 1.6, 1.6, 4); } // 그물 뒤로 비치는 촘촘한 가로 철선
    sheet(k, 'plastic', lc, (u, v) => moved(B(lerp(-.93, .93, u), lerp(-.56, -.42, v)), -10), 10, 1, 7);
    for (const e of [-1, 1]) {
      k.tube('plastic', lc, [B(e * .99, -.5), [e * (sw + 8), ys - th * .4, zs0 + 36], [e * (sw + 2), ys - th - 8, zs0 + 140], [e * 70, ys - th - 30, 0]], 12, { tension: .45, n: 28 });
      arm(k, e, { xi: 70, xo: x - 40, y0: ys - th - 30, y1: armTop, z0: 20, zc: 20, slant: -6, col: lc, pad: '#222427', pw: 80, pl: 250 });
    }
  },

  // 스틸케이스 립: 어깨가 넓고 허리가 좁은 통쿠션 등받이, 뒤판의 가로 줄무늬, 가운데 굵은 등 기둥
  'steelcase-leap'(k, s, W, H, D) {
    const { x, y, z, ys, th, zs0, zs1, sw, R, c, f, lc, armTop } = office(s, W, H, D, 72, 86), z0 = zs0 + 40;
    star(k, -y, R, { color: lc, top: ys - th - 40 }); seat(k, f, c, sw, ys, th, zs0, zs1, lc);
    const B = backFn({ w: [[0, sw * .74], [.3, sw * .86], [.7, sw * .99], [1, sw * .9]], y0: ys + 28, y1: y - 30, z0, rec: z0 + z - 48, lum: 30, wrap: 30 });
    sheet(k, f, c, (u, v) => { const [a, b] = sq(u, v, 5); return B(a, b); }, 14, 18, 56, { grain: 0 });
    sheet(k, 'plastic', lc, (u, v) => { const [a, b] = sq(u, v, 5); return moved(B(a * .95, b * .96), -31); }, 10, 12, 6);
    for (let j = 0; j < 8; j++) { const b = lerp(-.72, -.08, j / 7); sheet(k, 'plastic', shade(lc, 2.2), (u, v) => moved(B(lerp(-.74, .74, u), b + lerp(-.02, .02, v)), -37), 8, 1, 4); }
    const p = B(0, -.5); k.strip('plastic', lc, [[-20, ys - th - 36], [zs0 + 10, ys - th - 30], [Math.max(-z + 14, zs0 - 40), ys - 6], [p[2] - 44, p[1]]], -62, 62, 22, { n: 24 });
    k.tube('metal', '#8d9196', [[-sw * .8, ys - th - 18, zs0 + 70], [-sw - 4, ys - th * .3, zs0 + 30], ...[-1.04, -.6, 0, .6, 1.04].map(a => moved(B(a, -.3), -46 + 40 * a * a)), [sw + 4, ys - th * .3, zs0 + 30], [sw * .8, ys - th - 18, zs0 + 70]], 9, { tension: .5, n: 48 }); // 팔걸이 높이에서 등을 감싸 도는 고리 틀
    k.rod('plastic', '#1e1f22', [sw - 10, ys - th - 24, zs0 + 60], [Math.min(x - 4, sw + 34), ys - th - 24, zs0 + 60], 15, 15, 14); // 허리 세기를 바꾸는 손잡이
    for (const e of [-1, 1]) arm(k, e, { xi: 70, xo: x - 42, y0: ys - th - 30, y1: armTop, z0: 0, zc: 14, col: lc, pad: '#222427', pw: 84, pl: 240, r: 15 });
  },

  // 스틸케이스 제스처: 위쪽 천이 뒤로 넘어간 등받이, 뒤에서 좌판 밑으로 이어지는 두 줄 틀, 등 뒤에서 나와 앞으로 뻗는 팔걸이
  'steelcase-gesture'(k, s, W, H, D) {
    const { x, y, z, ys, th, zs0, zs1, sw, R, c, f, lc } = office(s, W, H, D, 60, 106), z0 = zs0 + 36, hi = shade(lc, 3.3), grey = shade(lc, 2.6), waist = b => ease([[-.93, .72], [-.3, .5], [.52, .86]], b);
    star(k, -y, R, { color: grey, top: ys - th - 40, flat: true }); seat(k, f, c, sw, ys, th, zs0, zs1, hi);
    const B = backFn({ w: [[0, sw * .84], [.5, sw * .93], [1, sw * .9]], y0: ys + 24, y1: y - 8, z0, rec: z0 + z - 52, lum: 28, wrap: 34 });
    sheet(k, f, c, (u, v) => { const [a, b] = sq(u, v, 7); return B(a, b); }, 14, 18, 44, { grain: 0 });
    sheet(k, 'plastic', hi, (u, v) => { const b = lerp(-.93, .52, v); return moved(B(lerp(-1, 1, u) * waist(b), b), -26); }, 10, 14, 5); // 허리에서 잘록한 뒤 껍데기
    sheet(k, f, c, (u, v) => moved(B(lerp(-.97, .97, u), lerp(.5, .985, v)), -25), 10, 5, 10, { grain: 0 });
    for (let j = 0; j < 4; j++) for (const e of [-1, 1]) { const b = lerp(-.36, -.06, j / 3); sheet(k, f, c, (u, v) => moved(B(e * lerp(.04, .4, u), b + lerp(-.025, .025, v)), -30), 5, 1, 3); } // 허리께의 가로 틈으로 보이는 색
    for (const e of [-1, 1]) {
      k.tube('plastic', grey, [moved(B(e * .9, .5), -32), moved(B(e * .66, .05), -36), moved(B(e * .56, -.4), -38), moved(B(e * .7, -.8), -38), [e * sw * .5, ys - th - 14, Math.max(-z + 16, zs0 - 24)], [e * 64, ys - th - 40, zs0 + 80], [e * 52, ys - th - 44, -10]], 13, { tension: .5, n: 44 });
      const cx = e * (x - 48), top = Math.min(ys + 190, y - 4); // 팔걸이는 등받이 아래 뒤쪽에서 나온다
      k.tube('plastic', '#26282c', [[e * sw * .5, ys - th - 26, zs0 + 30], [e * (sw + 20), ys - th - 6, zs0 + 44], [e * (x - 52), ys + 70, zs0 + 110], [cx, top - 34, -6]], 15, { tension: .5, n: 30 });
      k.box('plastic', '#26282c', cx - 24, cx + 24, top - 46, top - 20, -40, 40, { r: 8 }); k.box('plastic', '#1f2023', cx - 46, cx + 46, top - 24, top, Math.max(-z, -118), Math.min(z, 140), { r: 10, seg: 2 });
    }
  },

  // 이케아 예르브피엘레트: 위로 좁아지는 높은 메쉬 등받이와 테두리, 그 위의 머리 받침, 허리 띠, 납작한 다섯 갈래 받침
  'ikea-jarvfjallet'(k, s, W, H, D) {
    const { x, y, z, ys, th, zs0, zs1, sw, R, c, f, lc } = office(s, W, H, D, 75, 80, .36), z0 = zs0 + 10, yb = y - Math.min(130, H * .1);
    star(k, -y, R, { color: lc, top: ys - th - 40, flat: true, wheel: '#aeb1b5' }); seat(k, f, c, sw, ys, th, zs0, zs1, lc);
    const B = backFn({ w: [[0, sw * .84], [.22, sw * .92], [1, sw * .71]], y0: ys + 34, y1: yb, z0, rec: z0 + z - 24, lum: 30, wrap: 30 });
    k.tube('plastic', lc, ring(5, 34, B), 10, { closed: true, tension: .5, n: 100 });
    for (const dz of [0, -3, -6]) sheet(k, 'glass', shade(c, .4), (u, v) => { const [a, b] = sq(u, v, 5); return moved(B(a * .985, b * .985), dz); }, 12, 22); // 비치는 메쉬 세 겹
    sheet(k, 'fabric', shade(lc, .9), (u, v) => moved(B(lerp(-.97, .97, u), lerp(-.66, -.54, v)), 6), 10, 1, 9); // 허리 띠와 받침
    sheet(k, f, c, (u, v) => { const [a, b] = sq(u, v, 5); return moved(B(a * .46, -.6 + b * .11), 14); }, 8, 4, 24);
    const p = B(0, -.42); k.strip('plastic', lc, [[-20, ys - th - 36], [zs0 + 6, ys - th - 30], [Math.max(-z + 12, zs0 - 34), ys + 10], [p[2] - 14, p[1]]], -28, 28, 18, { n: 24 });
    // 머리 받침과 그 받침대
    const t = B(0, 1), hy0 = yb - 44, hy1 = y - 2, hw = sw * .6;
    sheet(k, f, c, (u, v) => { const [a, b] = sq(u, v, 6); return [a * hw, lerp(hy0, hy1, (b + 1) / 2), t[2] + 26 + 20 * a * a]; }, 10, 8, 50, { grain: 0 });
    const m = B(0, .8); k.strip('plastic', lc, [[m[2] - 8, m[1]], [t[2] - 8, t[1] - 10], [t[2] - 4, lerp(hy0, hy1, .5)]], -24, 24, 12, { n: 12 });
    for (const e of [-1, 1]) arm(k, e, { xi: 70, xo: x - 36, y0: ys - th - 30, y1: Math.min(ys + 205, y - 4), z0: -10, zc: 10, slant: 20, col: lc, pad: '#222427', pw: 70, pl: 235, r: 12 });
  },

  // 이케아 포엥: 얇은 나무를 휘어 만든 옆틀(바닥에서 앞으로 돌아 팔걸이로), 그 사이에 걸린 좌판 틀, 머리 쪽이 접힌 한 장 쿠션
  'ikea-poang'(k, s, W, H, D) {
    const T = g.THREE, x = W / 2, y = H / 2, z = D / 2, f = 'wood', c = s.legColor === '#b98a5a' ? '#e2c48f' : s.legColor, t = clamp(H * .024, 6, 24), w = clamp(W * .085, 10, 58), Y = v => -y + v * H, Z = v => -z + v * D;
    const side = [[Z(.06), Y(0) + t / 2], [Z(.45), Y(0) + t / 2], [Z(.83), Y(0) + t / 2], [Z(.93), Y(.045)], [Z(.945), Y(.20)], [Z(.95), Y(.40)], [Z(.93), Y(.505)], [Z(.83), Y(.55)], [Z(.60), Y(.565)], [Z(.36), Y(.60)], [Z(.22), Y(.66)]];
    for (const e of [-1, 1]) {
      k.strip(f, c, side, e < 0 ? -x : x - w, e < 0 ? -x + w : x, t, { n: 64 });
      for (const v of [.1, .8]) k.box('plastic', '#2a2a2c', e < 0 ? -x + 6 : x - w + 6, e < 0 ? -x + w - 6 : x - 6, Y(0), Y(0) + 3, Z(v) - 24, Z(v) + 24, { r: 1 }); // 바닥 보호 패드
      for (const [a, b] of [[.80, .548], [.40, .585]]) k.disc('metal', '#9da1a6', e * (x - w / 2), Y(b) + t / 2 + .6, Z(a), 7, 2, 'y', 12); // 좌판 틀을 잡는 볼트
    }
    k.box(f, c, -x + w * .5, x - w * .5, Y(0), Y(0) + t, Z(.04), Z(.04) + w * .9, { r: 5 }); k.box(f, c, -x + w, x - w, Y(.215), Y(.215) + t * 1.9, Z(.90), Z(.90) + t * .9, { r: 4 });
    // 좌판과 등받이 옆대, 가로대
    const sx = x - w - 6, rw = Math.min(40, sx * .3), rail = [[Z(.99), Y(.405)], [Z(.86), Y(.40)], [Z(.60), Y(.345)], [Z(.40), Y(.325)], [Z(.30), Y(.37)], [Z(.235), Y(.50)], [Z(.15), Y(.74)], [Z(.045), Y(.965)]], at = u => { const i = u * (rail.length - 1), a = Math.floor(i), b = Math.min(rail.length - 1, a + 1); return [lerp(rail[a][0], rail[b][0], i - a), lerp(rail[a][1], rail[b][1], i - a)]; };
    for (const e of [-1, 1]) k.strip(f, c, rail, e < 0 ? -sx : sx - rw, e < 0 ? -sx + rw : sx, t * .75, { n: 48 });
    for (const u of [.02, .3, .68, .78, .88, .985]) { const [a, b] = at(u); k.box(f, c, -sx + rw * .7, sx - rw * .7, b - t, b + t, a - t * .34, a + t * .26, { r: 4 }); }
    sheet(k, 'fabric', shade(s.seatColor, .82), (u, v) => { const [a, b] = at(lerp(.03, .3, v)); return [lerp(-sx + rw, sx - rw, u), b - 2, a]; }, 2, 8); // 좌판 아래의 받침 천
    // 쿠션: 옆대 바로 앞을 따라가고, 등은 가로로 누비고 머리 쪽은 접어서 도톰하다
    const cush = rail.map(([a, b], i) => i < 4 ? [a + (i ? 4 : -6), b + 34] : i === 4 ? [a + 32, b + 30] : [a + 36, Math.min(y - 24, b + 12)]), cc = s.seatColor, sf = s.seatFinish || (['fabric', 'leather'].includes(s.finish) ? s.finish : 'fabric'), cv = new T.CatmullRomCurve3(cush.map(([a, b]) => new T.Vector3(0, b, a))), n = 144, m = 8, P = [], I = [], C = cv.getSpacedPoints(n), tk = clamp(H * .034, 6, 34);
    for (let i = 0; i <= n; i++) {
      const a = C[Math.max(0, i - 1)], b = C[Math.min(n, i + 1)], d = b.clone().sub(a).normalize(), head = i >= 124, quilt = i > 62 && i < 114 ? .72 + .28 * Math.sqrt(abs(Math.sin(i * PI / 4))) : i > 120 && i < 124 ? .62 : head ? 1.22 : i < 56 ? .9 + .1 * Math.sqrt(abs(Math.sin(i * PI / 14))) : 1, end = Math.pow(1 - Math.pow(abs(i / n * 2 - 1), 14), .5);
      for (let j = 0; j < m * 2; j++) { const a2 = j / (m * 2) * 2 * PI, ux = Math.sign(Math.cos(a2)) * Math.pow(abs(Math.cos(a2)), .32), uy = Math.sign(Math.sin(a2)) * Math.pow(abs(Math.sin(a2)), .6), h = uy * tk * (uy < 0 || head ? quilt : 1) * Math.max(.08, end); P.push(ux * (sx + 4), C[i].y + d.z * h, C[i].z - d.y * h); }
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < m * 2; j++) { const a = i * m * 2 + j, b = i * m * 2 + (j + 1) % (m * 2), u = m * 2; I.push(a, b, a + u, b, b + u, a + u); }
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setIndex(I); q.computeVertexNormals(); k.add(sf, cc, q);
  },
} });
})(typeof window === 'undefined' ? globalThis : window);
