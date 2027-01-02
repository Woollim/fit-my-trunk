// 아이 용품, 취미, 운동 기구처럼 가구가 아닌 짐. 그리는 법만 담는다. 종류와 변수의 형식은 shapes/gear.js에 있다.
// make의 함수는 (k, s, W, H, D)를 받는다. k는 조각을 모으는 통(furnmodel.js의 kit), s는 빈 곳까지 채운 생김새, W, H, D는 바깥 가로, 높이, 세로(mm).
// 좌표는 x 가로, y 위, z 앞이고 원점은 상자 가운데다. 통이 모든 꼭짓점을 바깥 치수 안으로 누르므로 판정한 크기를 넘지 않는다.
// 자전거처럼 긴 짐은 가로와 세로 중 긴 쪽을 길이로 잡아 그리므로, 크기를 어느 쪽으로 적어도 모양이 찌그러지지 않는다.
(function (g) {
const { clamp, lerp, shade } = g.FurnModel.lib, PI = Math.PI, TYRE = '#232427', STEEL = '#b9bcc0', BLACK = '#2a2b2e', DARK = '#1c1c1f';
const V = (p, z = 0) => [p[0], p[1], z], mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
let Box = null;

// ---- 그리는 자리. 내 축(길이, 위, 옆)을 실제 축 m에 놓는다. 뒤집히지 않게 한 축의 방향을 바꿔 맞춘다(위는 바꾸지 않는다)
function frame(k, m) {
  const sg = [1, 1, 1]; if ((m[1] - m[0] + 3) % 3 !== 1) sg[m[2] !== 1 ? 2 : 0] = -1;
  const P = p => { const o = [0, 0, 0]; for (let a = 0; a < 3; a++) o[m[a]] = p[a] * sg[a]; return o; };
  const R = v => { const o = []; for (let a = 0; a < 3; a++) o[m[a]] = sg[a] > 0 ? [v[a * 2], v[a * 2 + 1]] : [-v[a * 2 + 1], -v[a * 2]]; return [...o[0], ...o[1], ...o[2]]; };
  const ax = a => 'xyz'[m['xyz'.indexOf(a)]];
  function put(f, c, geo, warp, o) { const A = geo.attributes.position; for (let i = 0; i < A.count; i++) { const v = P(warp(A.getX(i), A.getY(i), A.getZ(i))); A.setXYZ(i, v[0], v[1], v[2]); } geo.computeVertexNormals(); k.add(f, c, geo, o); }
  return {
    box: (f, c, x0, x1, y0, y1, z0, z1, o) => k.box(f, c, ...R([x0, x1, y0, y1, z0, z1]), o),
    pad: (f, c, x0, x1, y0, y1, z0, z1, r, puff, o) => k.pad(f, c, ...R([x0, x1, y0, y1, z0, z1]), r, puff, o),
    rod: (f, c, p, q, r0, r1, seg, o) => k.rod(f, c, P(p), P(q), r0, r1, seg, o),
    ball: (f, c, x, y, z, r, sy) => k.ball(f, c, ...P([x, y, z]), r, sy),
    tube: (f, c, pts, r, o) => k.tube(f, c, pts.map(P), r, o),
    disc: (f, c, x, y, z, r, h, axis, seg, o) => k.disc(f, c, ...P([x, y, z]), r, h, ax(axis), seg, o),
    // 옆모습(길이, 위)에서 p에서 q까지 비스듬히 놓은 두께 t의 판. 옆으로는 z0~z1
    slab(f, c, p, q, z0, z1, t, o = {}) { const dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy); if (len < 1 || z1 - z0 < .5 || t < .5) return; const ca = dx / len, sa = dy / len, cx = (p[0] + q[0]) / 2, cy = (p[1] + q[1]) / 2; put(f, c, k.round(-len / 2, len / 2, -t / 2, t / 2, z0, z1, o.r === undefined ? Math.min(t * .3, 10) : o.r, o.seg || 1), (x, y, z) => [cx + x * ca - y * sa, cy + x * sa + y * ca, z], { grain: m[0], ...o }); },
    // 칸을 n = [길이, 위, 옆]으로 나눈 상자를 warp(0~1, 0~1, 0~1)로 빚는다. 보드, 타이어, 둥근 판처럼 상자로 안 되는 모양에 쓴다
    mesh(f, c, n, warp, o) { if (!Box) { const b = k.round(0, 1, 0, 1, 0, 1, .1, 1); Box = b.constructor; b.dispose(); } put(f, c, new Box(1, 1, 1, n[0], n[1], n[2]), (x, y, z) => warp(x + .5, y + .5, z + .5), { grain: m[0], ...o }); },
  };
}
const lay = (k, W, H, D) => W >= D ? [frame(k, [0, 1, 2]), W, H, D] : [frame(k, [2, 1, 0]), D, H, W]; // 가로와 세로 중 긴 쪽이 길이
const lying = (k, W, H, D) => H > Math.max(W, D) * 1.15 ? [frame(k, [1, 2, 0]), H, D, W] : lay(k, W, H, D); // 세워 둔 긴 가방은 높이가 길이
const flat = (k, W, H, D) => { const s = [W, H, D], o = [0, 1, 2].sort((a, b) => s[b] - s[a] || a - b); return [frame(k, [o[0], o[2], o[1]]), s[o[0]], s[o[2]], s[o[1]]]; }; // 납작한 것: 길이, 두께, 폭

// ---- 함께 쓰는 부품
const wheel = (F, x, y, z, r, t, hub) => { F.disc('plastic', TYRE, x, y, z, r, t, 'z', 22); F.disc('plastic', hub || '#c9ccd0', x, y, z, r * .56, t + 2, 'z', 14); F.disc('plastic', TYRE, x, y, z, r * .17, t + 4, 'z', 8); };
function spoked(F, x, y, z, r, fat, rim) { // 살이 있는 자전거 바퀴
  const tr = clamp(r * .065 * fat, 1.5, 36), R = r - tr, ring = q => Array.from({ length: 14 }, (_, i) => [x + Math.cos(i / 14 * 2 * PI) * q, y + Math.sin(i / 14 * 2 * PI) * q, z]);
  F.tube('plastic', TYRE, ring(R), tr, { closed: true, n: 28, tension: .5 }); F.tube('metal', rim || STEEL, ring(R - tr * 1.2), Math.max(1, tr * .5), { closed: true, n: 28, tension: .5 });
  for (let i = 0; i < 10; i++) { const a = (i + .5) / 10 * 2 * PI; F.rod('metal', STEEL, [x, y, z], [x + Math.cos(a) * (R - tr * 1.2), y + Math.sin(a) * (R - tr * 1.2), z], Math.max(1.2, r * .008), undefined, 4); }
  F.disc('metal', '#8c9095', x, y, z, Math.max(2, r * .075), Math.max(3, tr * 2.6), 'z', 10);
}
// 위에서 본 모양이 둥근 판. q가 1이면 타원, 0이면 네모
const oval = (F, f, c, cx, cz, hx, hz, y0, y1, q = 1, o) => F.mesh(f, c, [8, 1, 8], (u, v, w) => { const a = u * 2 - 1, b = w * 2 - 1; return [cx + hx * a * Math.sqrt(1 - q * b * b / 2), lerp(y0, y1, v), cz + hz * b * Math.sqrt(1 - q * a * a / 2)]; }, o);
// 앞(+길이)이 좁은 안장
const saddle = (F, x0, x1, y0, y1, w, c) => F.mesh('leather', c, [6, 2, 4], (u, v, q) => { const b = q * 2 - 1, hw = w / 2 * lerp(1, .28, clamp((u - .35) / .65, 0, 1)) * (u < .12 ? .8 + u / .12 * .2 : 1); return [lerp(x0, x1, u), lerp(y0, y1 - (y1 - y0) * .45 * b * b, v), b * hw]; });
const wsize = (s, a, b, c) => ({ small: a, mid: b, big: c }[s.wheelSize] || b);

g.FurnModel.family({ kind: {}, make: {
  // ---- 탈것
  bike(k, s, W, H, D) {
    const [F, L, , S] = lay(k, W, H, D), x = L / 2, y = H / 2, z = S / 2, gy = -y, kind = s.bikeKind, c = s.color, fin = 'metal', small = ['folding', 'kids', 'balance'].includes(kind), t = clamp(H * .017, 2, 19);
    if (s.stowed) { // 반으로 접어 두 바퀴가 나란히 선 모습
      const r = Math.min(H * .34, L * .42), cx = -x + r + (L - 2 * r) * .2, sx = cx - r * .1;
      for (const e of [-1, 1]) spoked(F, cx + e * r * .05, gy + r, e * z * .5, r, 1, s.accent);
      F.rod(fin, c, [cx - r * .6, gy + r * 1.3, 0], [Math.min(x - t * 2, cx + r * 1.05), gy + r * .9, 0], t * 1.5);
      F.rod('metal', STEEL, [sx + r * .25, gy + r * .8, 0], [sx, y - t * 3, 0], t * .8); saddle(F, sx - L * .13, sx + L * .15, y - t * 3, y, Math.min(S * .5, L * .2), DARK);
      F.rod(fin, c, [Math.min(x - t * 2, cx + r), gy + r * .9, z * .82], [cx + r * .7, gy + t * 2, z * .82], t * .9); F.rod('plastic', DARK, [cx + r * .2, gy + t * 2, z * .82], [Math.min(x - t, cx + r * 1.1), gy + t * 2, z * .82], t * .8);
      F.disc('metal', STEEL, cx + r * .45, gy + r * .85, 0, r * .28, clamp(t * .3, 1, 5), 'z', 20); return;
    }
    const r = Math.min(H * (small ? .3 : .345), L * (kind === 'folding' ? .175 : small ? .2 : .208)) * wsize(s, .8, .9, 1) / (s.wheelSize ? 1 : .9), fat = kind === 'mtb' ? 1.6 : kind === 'road' ? .7 : kind === 'kids' || kind === 'balance' ? 1.3 : 1;
    const ra = [-x + r, gy + r], fa = [x - r, gy + r], bb = [lerp(ra[0], fa[0], .42), gy + r * (small ? .75 : .85)], sh = clamp(H * .035, 2, 38), sadY = (kind === 'road' ? y : y - H * .06) - sh, barY = kind === 'road' ? y - H * .07 : y - t;
    const jy = kind === 'folding' ? gy + H * .42 : kind === 'city' ? gy + H * .66 : small ? gy + H * .6 : gy + H * .77, at = yy => [bb[0] - (yy - bb[1]) * .3, yy], sj = at(Math.min(jy, sadY - t)), sp = at(sadY);
    const hy0 = gy + 2 * r + clamp(r * .14, 2, 45), hy1 = Math.max(hy0 + H * .06, Math.min(barY - H * .05, kind === 'folding' ? hy0 + H * .1 : jy + H * .03)), on = yy => [fa[0] - (yy - fa[1]) * .36, yy], hb = on(hy0), ht = on(hy1), bp = on(barY), fz = clamp(r * .075 * fat, 2, 40) + t * .5;
    spoked(F, ra[0], ra[1], 0, r, fat, s.accent); spoked(F, fa[0], fa[1], 0, r, fat, s.accent);
    for (const e of [-1, 1]) { F.rod(fin, c, V(fa, e * fz), V(hb, e * fz * .5), t * (kind === 'mtb' ? .95 : .6)); F.rod(fin, c, V(ra, e * fz), V(bb, e * fz * .6), t * .55); F.rod(fin, c, V(ra, e * fz), V(sj, e * t * .4), t * .5); }
    F.rod(fin, c, V(hb), V(ht), t * 1.15); F.rod(fin, c, V(bb), V(sj), t); F.rod('metal', STEEL, V(sj), V(sp), t * .65); F.rod('metal', kind === 'folding' ? STEEL : DARK, V(ht), V(bp), t * .7);
    if (kind === 'folding') { const j = at(bb[1] + r * .55); F.rod(fin, c, V(mix(hb, ht, .4)), V(j), t * 1.7); F.disc('metal', STEEL, ...mix(mix(hb, ht, .4), j, .5), 0, t * 2, t * 3.6, 'z', 12); } // 굵은 통 하나와 가운데 경첩
    else if (kind === 'city') { F.rod(fin, c, V(at(gy + H * .5)), V(mix(hb, ht, .6)), t); F.rod(fin, c, V(bb), V(mix(hb, ht, .1)), t * 1.1); } // 타고 내리기 쉽게 낮춘 윗대
    else { F.rod(fin, c, V(sj), V(mix(hb, ht, .8)), t); F.rod(fin, c, V(bb), V(mix(hb, ht, .15)), t * 1.15); }
    const sl = clamp(L * .15, 6, 270), hw = z - t; saddle(F, sp[0] - sl * .5, sp[0] + sl * .5, sadY, sadY + sh, Math.min(S * .55, sl * .6), DARK);
    F.rod('metal', kind === 'road' ? DARK : STEEL, V(bp, -hw), V(bp, hw), t * .6);
    for (const e of [-1, 1]) if (kind === 'road') F.tube('plastic', DARK, [[0, 0], [.07, 0], [.09, -.06], [.03, -.11], [-.03, -.11]].map(([a, b]) => [Math.min(x - t, bp[0] + a * H), bp[1] + b * H, e * (hw - t)]), t * .6, { n: 14, tension: .5 }); else F.rod('plastic', DARK, V(bp, e * hw * .62), V(bp, e * hw), t * .85);
    if (kind !== 'balance') { // 체인과 페달
      const cr = r * .27, zc = fz * .9, ct = clamp(t * .3, 1, 5), cl = r * .5, pz = Math.min(z * .5, fz + t * 1.5), pl = clamp(S * .16, 2, 95), pw = clamp(L * .025, 2, 45);
      F.disc('metal', STEEL, bb[0], bb[1], zc, cr, ct, 'z', 20); F.disc('metal', STEEL, ra[0], ra[1], zc, cr * .45, ct, 'z', 12); for (const q of [1, -1]) F.rod('dark', DARK, [bb[0], bb[1] + q * cr, zc], [ra[0], ra[1] + q * cr * .45, zc], clamp(t * .16, 1, 3), undefined, 4);
      for (const e of [-1, 1]) { const px = bb[0] + e * cl * .8, py = bb[1] - e * cl * .6; F.rod('metal', STEEL, V(bb, e * pz), [px, py, e * pz], t * .4, undefined, 6); F.box('plastic', DARK, px - pw, px + pw, py - t * .4, py + t * .4, e > 0 ? pz : -Math.min(z, pz + pl), e > 0 ? Math.min(z, pz + pl) : -pz, { r: 2 }); }
    }
    if (kind === 'kids') { const tw = r * .32, wt = clamp(S * .08, 2, 30); for (const e of [-1, 1]) { wheel(F, ra[0] - r * .1, gy + tw, e * (z - wt / 2), tw, wt, '#f1efe9'); F.rod('metal', STEEL, V(ra, e * fz), [ra[0] - r * .1, gy + tw, e * (z - wt)], t * .4, undefined, 6); } }
    if (kind === 'city') { // 앞 바구니와 짐받이
      const a0 = hb[0] + t * 2, a1 = Math.min(x - t, a0 + L * .17), b0 = hy0 + H * .05, b1 = barY - H * .03, bz = Math.min(z * .8, L * .1), w = clamp(t * .25, 1, 4), ty = gy + 2 * r + t * 1.5;
      if (b1 > b0 + 5) for (const [p, q, u, v, m, n] of [[a0, a1, b0, b0 + w, -bz, bz], [a0, a0 + w, b0, b1, -bz, bz], [a1 - w, a1, b0, b1, -bz, bz], [a0, a1, b0, b1, -bz, -bz + w], [a0, a1, b0, b1, bz - w, bz]]) F.box('metal', '#4a4b50', p, q, u, v, m, n, { r: .5 });
      F.box('metal', DARK, ra[0] - r * .75, ra[0] + r * .55, ty, ty + t * .6, -z * .35, z * .35, { r: 1 }); for (const e of [-1, 1]) F.rod('metal', DARK, V(ra, e * fz), [ra[0] - r * .5, ty, e * z * .3], t * .3, undefined, 6);
    }
  },
  stroller(k, s, W, H, D) {
    const [F, L, , S] = lay(k, W, H, D), x = L / 2, y = H / 2, z = S / 2, gy = -y, fab = s.color, fr = s.accent, twin = s.strollerKind === 'twin', full = s.strollerKind === 'full';
    const rr = clamp(H * wsize(s, .07, .1, .15), 2, Math.min(L * .2, S * .45)), rf = rr * (s.wheelSize === 'big' ? 1 : .8), wt = Math.min(rr * .55, 48, S * .12), zs = z - wt - clamp(S * .02, 1, 10), t = clamp(H * .012, 1.5, 13), th = clamp(H * .035, 2, 40);
    if (s.stowed) { // 접어서 납작해진 묶음
      const r = clamp(L * .11, 2, H * .42), q = r * .8, y0 = gy + r * .7, y1 = y - H * .1;
      F.box('fabric', fab, -x + r * 1.6, x - q, y0, y1, -zs * .92, zs * .92, { r: Math.min(H * .12, 28), seg: 2 });
      for (const e of [-1, 1]) { F.rod('metal', fr, [-x + r, y1 - t * .3, e * zs * .72], [x - q, y1 - t * .3, e * zs * .72], t * 1.2); F.rod('metal', fr, [-x + r, gy + r, e * zs * .9], [x - q, gy + q, e * zs * .9], t * 1.2); wheel(F, -x + r, gy + r, e * (z - wt / 2), r, wt, shade(fr, 1.6)); wheel(F, x - q, gy + q, e * (z - wt / 2), q, wt, shade(fr, 1.6)); }
      F.rod('plastic', DARK, [-x + r, y1 - t * .3, -zs * .72], [-x + r, y1 - t * .3, zs * .72], t * 1.4); return;
    }
    const A = [x - rf, gy + rf], R0 = [-x + rr, gy + rr], B = [-x * .5, y * .5], Hp = [-x + t + 2, y - t * 1.4 - 2], J = mix(A, B, .62);
    for (const e of [-1, 1]) { F.tube('metal', fr, [V(A, e * zs), V(B, e * zs), V(Hp, e * zs)], t, { n: 16 }); F.rod('metal', fr, V(R0, e * zs), V(J, e * zs), t); wheel(F, R0[0], R0[1], e * (z - wt / 2), rr, wt, shade(fr, 1.6)); wheel(F, A[0], A[1], e * (z - wt / 2), rf, wt, shade(fr, 1.6)); }
    F.rod('plastic', DARK, V(Hp, -zs), V(Hp, zs), t * 1.4); F.rod('metal', fr, V(R0, -zs), V(R0, zs), t * .8); F.rod('metal', fr, V(A, -zs), V(A, zs), t * .8);
    const sb = [-x * .3, -y * .08], sf = [x * .28, -y * .14], top = [-x * .6, y * .46], foot = [x * .5, Math.max(gy + 2 * rf + H * .04, -y * .55)], zi = zs - t;
    for (const [z0, z1] of twin ? [[-zi, -t], [t, zi]] : [[-zi * .9, zi * .9]]) {
      F.slab('fabric', s.seatColor, sb, sf, z0, z1, th, { seg: 2 }); F.slab('fabric', s.seatColor, sb, top, z0, z1, th, { seg: 2 }); F.slab('fabric', shade(fab, .8), sf, foot, z0, z1, th * .5);
      if (full) for (const zz of [z0, z1 - th * .5]) F.box('fabric', fab, -x * .58, x * .3, -y * .14, y * .2, zz, zz + th * .5, { r: th * .2 }); // 깊은 좌석의 옆벽
      F.rod('plastic', DARK, [x * .26, y * .16, z0], [x * .26, y * .16, z1], t * 1.1);
      if (s.canopy) { const pv = [-x * .4, y * .4], rc = Math.min(L * .3, y * .6 - 4), pt = a => [pv[0] + Math.cos(a) * rc, pv[1] + Math.sin(a) * rc], an = [2.6, 1.95, 1.3, .65, .1]; for (let i = 0; i < 4; i++) F.slab('fabric', i % 2 ? shade(fab, .92) : fab, pt(an[i]), pt(an[i + 1]), z0, z1, clamp(H * .008, 1.5, 8), { r: 1 }); }
    }
    const b0 = gy + 2 * rr * 1.05, b1 = -y * .24; if (b1 > b0 + 8) F.box('fabric', shade(fab, .6), -x * .5, x * .3, b0, b1, -zs * .8, zs * .8, { r: Math.min(12, (b1 - b0) * .3) }); // 아래 바구니
  },
  wagon(k, s, W, H, D) {
    const [F, L, , S] = lay(k, W, H, D), x = L / 2, y = H / 2, z = S / 2, gy = -y, r = clamp(H * wsize(s, .08, .11, .15), 2, Math.min(L * .2, S * .4)), wt = Math.min(r * .7, 70, S * .16), t = clamp(H * .014, 1.5, 12), w = clamp(S * .025, 2, 16), b0 = gy + r * 1.85, top = s.canopy ? y - H * .36 : y - H * .2, x1 = x - t * 3, c = s.color;
    F.box('fabric', shade(c, .8), -x + 2, x1 - 2, b0, b0 + w, -z + 2, z - 2, { r: 2 });
    for (const [a0, a1, c0, c1] of [[-x, -x + w, -z, z], [x1 - w, x1, -z, z], [-x, x1, -z, -z + w], [-x, x1, z - w, z]]) F.box('fabric', c, a0, a1, b0, top, c0, c1, { r: Math.min(w * .4, 5) });
    F.tube('metal', s.accent, [[-x + t, top, -z + t], [x1 - t, top, -z + t], [x1 - t, top, z - t], [-x + t, top, z - t]], t, { closed: true, n: 24, tension: .03 });
    for (const a of [-x + r * 1.2, x1 - r * 1.2]) for (const e of [-1, 1]) { wheel(F, a, gy + r, e * (z - wt / 2), r, wt, shade(s.accent, 1.8)); F.rod('metal', s.accent, [a < 0 ? -x + t : x1 - t, b0, e * (z - t)], [a < 0 ? -x + t : x1 - t, top, e * (z - t)], t); }
    const hz = Math.min(z * .35, 90); F.rod('metal', s.accent, [x1, b0, 0], [x - t, s.stowed ? top : y - t * 1.5, 0], t * 1.1); F.rod('plastic', DARK, [x - t, s.stowed ? top : y - t * 1.5, -hz], [x - t, s.stowed ? top : y - t * 1.5, hz], t * 1.3); // 끄는 손잡이
    if (s.canopy) { const rt = clamp(H * .025, 2, 18); for (const a of [-x + t, x1 - t]) for (const e of [-1, 1]) F.rod('metal', s.accent, [a, top, e * (z - t)], [a, y - rt, e * (z - t)], t * .7); F.box('fabric', shade(c, 1.12), -x, x1, y - rt, y, -z, z, { r: rt * .4 }); }
    if (s.stowed) for (const a of [-x * .4, x * .3]) F.box('fabric', DARK, a - w, a + w, b0, top + 1, -z, z, { r: 1 }); // 묶는 끈
  },
  kickboard(k, s, W, H, D) {
    const [F, L, , S] = lay(k, W, H, D), x = L / 2, y = H / 2, z = S / 2, gy = -y, big = s.wheelSize === 'big', kid = s.wheelSize === 'small', r = clamp(L * (big ? .095 : kid ? .07 : .06), 2, H * .4), wt = Math.min(r * .5, 42, S * .3), dw = Math.min(S * .55, big ? 175 : 125) / 2, dt = clamp(r * .5, 2, big ? 55 : 26), dy = gy + r * .7, t = clamp(L * .016, 1.5, big ? 22 : 15), c = s.color;
    F.box('metal', c, -x + r * 1.9, x - r * 2.3, dy, dy + dt, -dw, dw, { r: Math.min(dt * .4, 10), seg: 2 }); F.box('dark', DARK, -x + r * 2.2, x - r * 2.8, dy + dt - 1, dy + dt + clamp(dt * .08, .6, 2.5), -dw * .85, dw * .85, { r: .5 });
    wheel(F, -x + r, gy + r, 0, r, wt, s.accent); F.slab('metal', c, [-x + r * 2.1, dy + dt], [-x + r * .5, Math.min(gy + 2 * r + 3, y - 2)], -wt * .7, wt * .7, clamp(t * .4, 1, 6)); // 뒷바퀴 덮개
    for (const e of kid ? [-1, 1] : [0]) wheel(F, x - r, gy + r, e * (z * .6), r, wt, s.accent);
    const head = [x - r * 1.5, Math.min(gy + 2 * r + r * .5, y - t)], end = s.stowed ? [-x + r * 2.4, y - t * 1.5] : [x - r * 1.5 - H * .06, y - t * 1.5];
    F.rod('metal', c, [x - r * 2.4, dy + dt * .5, 0], V(head), t * 1.2); F.rod('metal', big ? c : STEEL, V(head), V(end), t); if (kid) F.rod('metal', STEEL, [x - r, gy + r, -z * .6], [x - r, gy + r, z * .6], t * .6);
    F.rod('metal', STEEL, V(end, -z + t), V(end, z - t), t * .8); for (const e of [-1, 1]) F.rod('plastic', s.accent, V(end, e * z * .55), V(end, e * z), t * 1.1);
  },
  toycar(k, s, W, H, D) {
    const [F, L, , S] = lay(k, W, H, D), x = L / 2, y = H / 2, z = S / 2, gy = -y, r = clamp(H * .2, 2, L * .14), wt = clamp(S * .2, 2, 90), top = gy + H * .6, t = clamp(H * .025, 1.5, 14), c = s.color;
    oval(F, 'plastic', c, 0, 0, x, z - wt * .55, gy + r * .7, top, .45); oval(F, 'plastic', shade(c, .85), x * .35, 0, x * .6, (z - wt * .55) * .9, top, top + H * .06, .7); // 몸통과 보닛
    for (const a of [-1, 1]) for (const e of [-1, 1]) wheel(F, a * (x - r * 1.35), gy + r, e * (z - wt / 2), r, wt, s.accent);
    F.box('dark', shade(c, .4), -x * .42, x * .12, top - 1, top + 1.5, -z * .5, z * .5, { r: .5 }); F.box('plastic', c, -x * .66, -x * .44, top - 2, y - 1, -z * .55, z * .55, { r: Math.min(H * .05, 22), seg: 2 }); // 앉는 자리와 등받이
    const sr = Math.min(z * .42, (y - top) * .3), yc = y - sr - t * 1.5; F.rod('plastic', DARK, [x * .3, top, 0], [x * .14, yc, 0], t); F.tube('plastic', DARK, Array.from({ length: 10 }, (_, i) => [x * .14 - Math.sin(i / 10 * 2 * PI) * sr * .3, yc + Math.sin(i / 10 * 2 * PI) * sr, Math.cos(i / 10 * 2 * PI) * sr]), t * .8, { closed: true, n: 20, tension: .5 });
    for (const e of [-1, 1]) F.disc('plastic', '#f5e9a8', x - 1.5, gy + H * .45, e * z * .42, clamp(H * .055, 1, 40), 3, 'x', 14); F.box('dark', DARK, x - L * .05, x, gy + r * .75, gy + r * 1.15, -z * .6, z * .6, { r: 2 });
  },
  // ---- 아이 용품
  babywalker(k, s, W, H, D) {
    const F = frame(k, [0, 1, 2]), x = W / 2, y = H / 2, z = D / 2, gy = -y, cr = clamp(H * .045, 1.5, 28), bh = clamp(H * .1, 2, 60), th = clamp(H * .09, 2, 55), yT = y - H * .2, t = clamp(H * .024, 1.5, 15);
    oval(F, 'plastic', s.color, 0, 0, x, z, gy + cr * 1.6, gy + cr * 1.6 + bh, .8); for (const [a, b] of [[-.62, -.62], [.62, -.62], [-.62, .62], [.62, .62], [-.86, 0], [.86, 0]]) F.disc('plastic', TYRE, a * x, gy + cr, b * z, cr, cr * .8, 'x', 12);
    for (const a of [-1, 1]) for (const b of [-1, 1]) F.rod('metal', STEEL, [a * x * .62, gy + cr * 1.6 + bh, b * z * .62], [a * x * .58, yT - th, b * z * .55], t);
    oval(F, 'plastic', s.accent, 0, 0, x * .88, z * .88, yT - th, yT, .9); oval(F, 'fabric', s.seatColor, 0, -z * .05, x * .46, z * .46, Math.max(gy + cr * 1.6 + bh, yT - H * .3), yT + clamp(H * .01, 1, 5), 1); // 쟁반과 가운데 앉는 자리
    F.box('fabric', s.seatColor, -x * .4, x * .4, yT, y, -z * .56, -z * .34, { r: Math.min(z * .1, 28), seg: 2 });
    const br = clamp(H * .04, 1.5, 24); F.tube('plastic', shade(s.color, .8), [[-x * .6, yT, z * .5], [-x * .42, y - t, z * .6], [x * .42, y - t, z * .6], [x * .6, yT, z * .5]], t, { n: 20, tension: .5 }); ['#e2b84a', '#5b83b0', '#c8392f'].forEach((c, i) => F.ball('plastic', c, (i - 1) * x * .3, y - t - br, z * .6, br)); // 장난감 걸이
  },
  carseat(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, gy = -y, c = s.color, kind = s.carseatKind, t = clamp(H * .065, 2, 48), sc = s.seatColor, F = frame(k, [0, 1, 2]), sh = (p, a, b) => p.map(([u, v]) => [u + a, v + b]);
    if (kind === 'booster') { // 낮은 좌석과 팔걸이. 높으면 등받이도 그린다
      const back = H > 450, st = back ? gy + H * .26 : gy + H * .6, bd = Math.min(D * .25, 120);
      F.box('plastic', shade(c, .8), -x * .8, x * .8, gy, st - 2, -z, z * .95, { r: Math.min(H * .06, 25), seg: 2 }); k.pad('fabric', sc, -x * .72, x * .72, st - H * .06, st, -z + (back ? bd * .6 : 0), z * .92, Math.min(H * .04, 22), .1);
      for (const e of [-1, 1]) F.box('plastic', c, e < 0 ? -x : x * .7, e < 0 ? -x * .7 : x, gy + H * (back ? .08 : .2), Math.min(y, st + (back ? H * .16 : H * .4)), -z * .7, z * .62, { r: Math.min(W * .06, 26), seg: 2 });
      if (back) { k.pad('fabric', sc, -x * .68, x * .68, st - H * .04, y - H * .24, -z, -z + bd, Math.min(bd * .3, 30), .06); F.box('plastic', c, -x * .8, x * .8, y - H * .3, y, -z, -z + bd * 1.15, { r: Math.min(bd * .4, 40), seg: 2 }); for (const e of [-1, 1]) F.box('plastic', c, e < 0 ? -x * .8 : x * .56, e < 0 ? -x * .56 : x * .8, y - H * .28, y - H * .03, -z + bd, -z + bd * 1.9, { r: Math.min(W * .05, 24), seg: 2 }); k.pad('fabric', sc, -x * .5, x * .5, y - H * .26, y - H * .05, -z + bd * 1.1, -z + bd * 1.45, 12, .06); }
      return;
    }
    if (kind === 'basket') { // 눕히는 통과 들고 다니는 손잡이
      const pts = [[z - t, gy + H * .5], [z * .55, gy + H * .14], [-z * .2, gy + H * .09], [-z * .72, gy + H * .3], [-z + t * .6, gy + H * .7]], ht = clamp(W * .03, 1.5, 16);
      k.strip('plastic', c, pts, -x * .84, x * .84, t * .7); k.strip('fabric', sc, sh(pts.slice(1), t * .2, t * .7), -x * .6, x * .6, t * .5);
      const line = (q, list) => { for (let i = 1; i < list.length; i++) if (q <= list[i][0]) return lerp(list[i - 1][1], list[i][1], clamp((q - list[i - 1][0]) / (list[i][0] - list[i - 1][0]), 0, 1)); return list[list.length - 1][1]; };
      for (const e of [-1, 1]) F.mesh('plastic', c, [10, 3, 1], (u, v, w) => { const q = 1 - u * 2, lo = line(q, [[-1, .66], [-.72, .28], [-.2, .07], [.55, .12], [1, .46]]), hi = line(q, [[-1, .78], [-.3, .56], [.4, .5], [1, .56]]); return [e > 0 ? lerp(x * .78, x, w) : lerp(-x, -x * .78, w), gy + H * lerp(lo, hi, v), q * (z - 3)]; }); // 옆벽
      F.tube('plastic', s.accent, [[-x + ht, gy + H * .5, -z * .1], [-x + ht, y * .55, -z * .1], [-x * .55, y - ht, -z * .1], [x * .55, y - ht, -z * .1], [x - ht, y * .55, -z * .1], [x - ht, gy + H * .5, -z * .1]], ht, { n: 30, tension: .35 });
      if (s.canopy) k.strip('fabric', shade(sc, .8), [[-z + 4, gy + H * .68], [-z * .8, y - H * .16], [-z * .35, y - H * .13], [-z * .05, gy + H * .66]], -x * .8, x * .8, clamp(H * .012, 1.5, 7), { n: 16 });
      k.box('plastic', shade(c, .7), -x * .7, x * .7, gy, gy + H * .1, -z * .6, z * .6, { r: Math.min(H * .04, 14) }); return;
    }
    // 등받이가 높은 일체형
    const pts = [[z * .92, gy + H * .3], [z * .3, gy + H * .21], [-z * .35, gy + H * .25], [-z * .72, gy + H * .55], [-z + t * .6, y - t * .5]];
    oval(F, 'plastic', shade(c, .7), 0, 0, x * .84, z * .96, gy, gy + H * .2, .5); k.strip('plastic', c, pts, -x * .74, x * .74, t); k.strip('fabric', sc, sh(pts, t * .3, t * .5), -x * .5, x * .5, t * .6);
    for (const e of [-1, 1]) {
      F.box('plastic', c, e < 0 ? -x : x * .68, e < 0 ? -x * .68 : x, y - H * .4, y - H * .02, -z + t * .4, -z + t * .4 + D * .36, { r: Math.min(W * .07, 40), seg: 2 }); // 머리 옆 날개
      F.box('plastic', c, e < 0 ? -x * .96 : x * .66, e < 0 ? -x * .66 : x * .96, gy + H * .2, gy + H * .5, -z * .6, z * .8, { r: Math.min(W * .07, 34), seg: 2 });
      k.strip('dark', DARK, sh(pts.slice(1), t * .45, t * .75), e * x * .2 - clamp(W * .025, 1, 14), e * x * .2 + clamp(W * .025, 1, 14), clamp(t * .12, 1, 5)); // 어깨끈
    }
    k.pad('fabric', shade(sc, .85), -x * .42, x * .42, y - H * .33, y - H * .07, -z + t * 1.2, -z + t * 2.2, Math.min(t * .4, 18), .06); k.box('plastic', '#b5382f', -x * .08, x * .08, gy + H * .3, gy + H * .36, z * .05, z * .2, { r: 2 });
  },
  slide(k, s, W, H, D) {
    const [F, L, , S] = lay(k, W, H, D), x = L / 2, y = H / 2, z = S / 2, gy = -y, py = gy + H * .62, sw = L * .085, pw = L * .17, px1 = -x + 3 * sw + pw, th = clamp(H * .03, 2, 26), c = s.color, a = s.accent, t = clamp(H * .022, 1.5, 18), end = [x - L * .12, gy + H * .07];
    for (let i = 0; i < 4; i++) F.box('plastic', i === 3 ? shade(c, .92) : c, -x + i * sw, px1, gy, gy + (py - gy) * (i + 1) / 4, -z * .8, z * .8, { r: Math.min(H * .02, 10) }); // 계단과 위 발판
    F.slab('plastic', a, [px1 - th, py - th * .5], end, -z * .62, z * .62, th); F.slab('plastic', a, end, [x, gy + H * .055], -z * .62, z * .62, th);
    for (const e of [-1, 1]) { const z0 = e < 0 ? -z * .8 : z * .62, z1 = e < 0 ? -z * .62 : z * .8, up = th * 1.6; F.slab('plastic', shade(a, .9), [px1 - th, py + up * .5], [end[0], end[1] + up * .6], z0, z1, th * 2.6, { r: th * .5 }); F.slab('plastic', shade(a, .9), [end[0], end[1] + up * .6], [x, gy + H * .055 + up * .5], z0, z1, th * 2.2, { r: th * .5 });
      F.tube('plastic', c, [[-x + 2 * sw, gy + (py - gy) * .75, e * (z - t)], [-x + 2.6 * sw, y - t, e * (z - t)], [px1 - pw * .3, y - t, e * (z - t)], [px1, py + th, e * (z - t)]], t, { n: 18, tension: .4 }); } // 옆 손잡이
    F.box('plastic', c, end[0] - L * .03, end[0] + L * .03, gy, end[1], -z * .6, z * .6, { r: 2 });
  },
  // ---- 반려동물
  cattower(k, s, W, H, D) {
    const F = frame(k, [0, 1, 2]), x = W / 2, y = H / 2, z = D / 2, gy = -y, c = s.color, rope = s.accent, n = clamp(s.stack || 3, 1, 6), bt = clamp(H * .03, 2, 40), pt = clamp(H * .022, 2, 28), pr = clamp(Math.min(W, D) * .085, 1.5, 45), rim = clamp(H * .035, 2, 50);
    const lv = i => gy + bt + (H - bt - rim) * i / n, A = [-x * .5, -z * .3], B = [x * .52, -z * .3], rp = Math.min(x * .46, z * .62);
    F.box('fabric', c, -x, x, gy, gy + bt, -z, z, { r: Math.min(bt * .4, 10), seg: 2 });
    F.rod('fabric', rope, [A[0], gy + bt, A[1]], [A[0], lv(n) - pt, A[1]], pr, pr, 16); if (n > 1) F.rod('fabric', rope, [B[0], gy + bt, B[1]], [B[0], lv(n - 1) - pt, B[1]], pr, pr, 16);
    for (let i = 1; i < n; i++) { const right = i % 2 === 1 || i === n - 1; F.box('fabric', c, right ? -x * .12 : -x, right ? x : x * .12, lv(i) - pt, lv(i), -z * .95, z * (i === 1 ? .55 : .3), { r: Math.min(pt * .4, 8), seg: 2 }); }
    if (n > 1 && lv(1) - pt - gy - bt > H * .08) { const h0 = gy + bt, h1 = lv(1) - pt, dr = Math.min((h1 - h0) * .36, x * .3); F.box('fabric', c, x * .05, x * .98, h0, h1, -z * .9, z * .35, { r: Math.min(12, dr * .3), seg: 2 }); F.disc('dark', shade(c, .3), x * .52, (h0 + h1) / 2, z * .35, dr, 4, 'z', 24); } // 숨는 집
    oval(F, 'fabric', c, A[0], A[1] + (z * .62 - rp) * .3, rp, rp, lv(n) - pt, lv(n), 1); F.tube('fabric', shade(c, .93), Array.from({ length: 12 }, (_, i) => [A[0] + Math.cos(i / 12 * 2 * PI) * (rp - rim * .5), lv(n) + rim * .45, A[1] + (z * .62 - rp) * .3 + Math.sin(i / 12 * 2 * PI) * (rp - rim * .5)]), rim * .5, { closed: true, n: 28, tension: .5 }); // 맨 위 둥근 자리
    if (n > 1) { const bx = x * .7, by = lv(n - 1) - pt, br = clamp(H * .02, 1.5, 28); F.rod('dark', DARK, [bx, by, z * .2], [bx, by - H * .09, z * .2], Math.max(.8, br * .08), undefined, 4); F.ball('fabric', '#c8392f', bx, by - H * .09 - br, z * .2, br); }
  },
  petcarrier(k, s, W, H, D) {
    const kind = s.petKind, c = s.color, gy = -H / 2, y = H / 2;
    if (kind === 'house') { // 박공지붕 집. 문은 좁은 쪽
      const F = frame(k, W >= D ? [2, 1, 0] : [0, 1, 2]), x = Math.min(W, D) / 2, z = Math.max(W, D) / 2, wy = gy + H * .6, rt = clamp(H * .05, 2, 32), fin = s.finish === 'wood' ? 'wood' : 'plastic', dw = x * .42, dh = gy + H * .34;
      F.box(fin, c, -x + rt * .6, x - rt * .6, gy, wy, -z + 4, z - 4, { r: 3 }); F.mesh(fin, c, [2, 1, 1], (u, v, w) => [(u * 2 - 1) * (x - rt * .6) * (1 - v * .98), lerp(wy, y - rt * .8, v), lerp(-z + 4, z - 4, w)]);
      for (const e of [-1, 1]) F.slab(fin, s.accent, [e * x, wy - rt * .3], [e * rt * .2, y - rt * .5], -z, z, rt, { r: Math.min(rt * .3, 5) });
      F.box('dark', shade(c, .25), -dw, dw, gy, dh, z - 5, z - 1, { r: .5 }); F.disc('dark', shade(c, .25), 0, dh, z - 3, dw, 4, 'z', 24); return;
    }
    const [F, L, , S] = lay(k, W, H, D), x = L / 2, z = S / 2;
    if (kind === 'cage') { // 철망과 바닥 쟁반
      const r = clamp(Math.min(L, H, S) * .012, 1, 6), th = clamp(H * .05, 2, 35), nl = clamp(Math.round(L / 75), 3, 14), ns = clamp(Math.round(S / 75), 3, 10), a = x - r, b = z - r, t = y - r, lo = gy + r;
      F.box('plastic', shade(c, .7), -x + r * 2, x - r * 2, gy, gy + th, -z + r * 2, z - r * 2, { r: Math.min(th * .3, 6) });
      for (const yy of [lo, 0, t]) F.tube('metal', c, [[-a, yy, -b], [a, yy, -b], [a, yy, b], [-a, yy, b]], r * (yy ? 1.2 : 1.5), { closed: true, n: 16, tension: .02 });
      for (let i = 0; i <= nl; i++) { const xx = lerp(-a, a, i / nl), edge = i === 0 || i === nl ? 1.5 : 1; for (const e of [-1, 1]) F.rod('metal', c, [xx, lo, e * b], [xx, t, e * b], r * edge, undefined, 4); if (i && i < nl) F.rod('metal', c, [xx, t, -b], [xx, t, b], r, undefined, 4); }
      for (let i = 1; i < ns; i++) { const zz = lerp(-b, b, i / ns); for (const e of [-1, 1]) F.rod('metal', c, [e * a, lo, zz], [e * a, t, zz], r, undefined, 4); }
      F.box('metal', c, a - r, a + r, -H * .08, H * .08, z * .05, z * .05 + r * 4, { r: 1 }); return;
    }
    // 플라스틱 이동장: 아래위 두 껍데기, 앞(길이 끝)에 철망 문
    const hh = clamp(H * .08, 2, 42), mid = gy + (H - hh) * .46, rr = Math.min(H, S) * .13, t = clamp(H * .02, 1.5, 11), dz = z * .6, d0 = gy + H * .13, d1 = y - hh - H * .13;
    F.box('plastic', shade(c, .82), -x, x - 3, gy, mid, -z, z, { r: rr, seg: 2 }); F.box('plastic', c, -x + 2, x - 5, mid - rr, y - hh, -z + 2, z - 2, { r: rr, seg: 2 }); F.box('plastic', s.accent, -x + 1, x - 4, mid - t * .6, mid + t * .6, -z, z, { r: 1 });
    F.box('dark', DARK, x - 6, x - 2, d0, d1, -dz, dz, { r: .5 }); for (let i = 0; i <= 6; i++) F.rod('metal', STEEL, [x - 1.5, d0, lerp(-dz, dz, i / 6)], [x - 1.5, d1, lerp(-dz, dz, i / 6)], 1.5, undefined, 4); for (const q of [d0, (d0 + d1) / 2, d1]) F.rod('metal', STEEL, [x - 1.5, q, -dz], [x - 1.5, q, dz], 1.8, undefined, 4);
    for (const e of [-1, 1]) for (let i = 0; i < 4; i++) F.box('dark', DARK, lerp(-x * .6, x * .45, i / 3) - L * .04, lerp(-x * .6, x * .45, i / 3) + L * .04, mid + (y - hh - mid) * .35, mid + (y - hh - mid) * .5, e < 0 ? -z + 1 : z - 2.5, e < 0 ? -z + 2.5 : z - 1, { r: .5 }); // 숨구멍
    F.tube('plastic', s.accent, [[-x * .3, y - hh - 2, 0], [-x * .24, y - t, 0], [x * .24, y - t, 0], [x * .3, y - hh - 2, 0]], t, { n: 16, tension: .3 });
  },
  // ---- 악기
  piano(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, gy = -y, c = s.color, fin = s.finish === 'wood' ? 'wood' : 'paint', stand = s.pianoStand, hb = stand === 'none' ? H : clamp(H * .19, 3, 165), b0 = y - hb, lid = D * .3, ck = clamp(W * .018, 1.5, 26), ky = b0 + hb * .55, kh = hb * .14, z0 = -z + lid, z1 = z - clamp(D * .035, 1, 14);
    k.box(fin, c, -x, x, b0, ky, -z, z, { r: Math.min(4, hb * .1) }); k.box(fin, c, -x, x, b0 + hb * .4, y, -z, z0, { r: Math.min(5, hb * .1) }); for (const e of [-1, 1]) k.box(fin, c, e < 0 ? -x : x - ck, e < 0 ? -x + ck : x, b0 + hb * .4, b0 + hb * .88, z0 - 2, z, { r: Math.min(3, ck * .3) });
    k.box('paint', '#f4f2ec', -x + ck + 1, x - ck - 1, ky - 1, ky + kh, z0, z1, { r: Math.min(1.5, kh * .3), plain: true });
    const nw = clamp(Math.round((W - 2 * ck) / 23.5), 7, 52), ww = (W - 2 * ck - 2) / nw; for (let i = 0; i < nw - 1; i++) if ([0, 1, 3, 4, 5].includes(i % 7)) { const xx = -x + ck + 1 + (i + 1) * ww; k.box('plastic', '#151517', xx - ww * .29, xx + ww * .29, ky + kh * .5, ky + kh * 1.7, z0, lerp(z0, z1, .62), { r: .4 }); } // 검은 건반
    k.box('screen', '#1b2a33', -x * .12, x * .12, y - clamp(hb * .02, .5, 2), y + 1, -z + lid * .25, -z + lid * .75, { r: .4 }); for (const a of [-.5, -.36, .36, .5]) k.disc('metal', STEEL, a * x, y, -z + lid * .5, Math.min(lid * .16, 12), 4, 'y', 14);
    if (stand === 'console') { // 옆판, 뒤판, 페달
      const st = clamp(W * .02, 2, 30), fh = clamp(H * .04, 2, 36), bz = -z + D * .14, pm = '#c9a24a';
      for (const e of [-1, 1]) { k.box(fin, c, e < 0 ? -x : x - st, e < 0 ? -x + st : x, gy, b0 + 1, -z + D * .1, z - D * .2, { grain: 1, r: 2 }); k.box(fin, c, e < 0 ? -x : x - st * 1.5, e < 0 ? -x + st * 1.5 : x, gy, gy + fh, -z, z, { r: Math.min(fh * .3, 8) }); }
      k.box(fin, c, -x + st, x - st, gy + H * .32, b0 + 1, bz, bz + clamp(D * .04, 2, 18), { r: 1 }); k.box(fin, c, -x * .16, x * .16, gy + H * .03, gy + H * .1, bz, z - D * .36, { r: 2 }); k.box(fin, c, -x + st, x - st, gy + H * .05, gy + H * .09, bz, bz + clamp(D * .06, 2, 26), { r: 1 });
      for (const a of [-1, 0, 1]) k.box('metal', pm, a * x * .09 - W * .012, a * x * .09 + W * .012, gy + H * .04, gy + H * .06, z - D * .37, z - D * .1, { r: 2 });
    }
    if (stand === 'x') { const t = clamp(H * .016, 1.5, 14), a = x * .78, lo = gy + t, hi = b0 - t; for (const e of [-1, 1]) { k.rod('metal', BLACK, [-a, lo, e * t], [a, hi, e * t], t); k.rod('metal', BLACK, [a, lo, -e * t * 3], [-a, hi, -e * t * 3], t); for (const q of [lo, hi]) k.rod('metal', BLACK, [e * a, q, -z * .85], [e * a, q, z * .85], t * 1.1); } k.disc('metal', STEEL, 0, (lo + hi) / 2, 0, t * 2, t * 8, 'z', 12); }
  },
  guitar(k, s, W, H, D) {
    const [F, L, T, M] = flat(k, W, H, D), x = L / 2, y = T / 2, z = M / 2, c = s.color, kind = s.caseKind, rb = Math.min(z, L * .2), ru = rb * .76, xb = -x + rb, xu = xb + rb * 1.12;
    if (kind === 'bare') { // 악기만: 몸통, 울림구멍, 넥, 머리
      const bt = y * .55, nw = rb * .15, top = shade(c, 1.12), neck = '#3a2a20', xe = x - L * .17;
      for (const [a, r] of [[xb, rb], [xu, ru]]) { F.disc('wood', shade(c, .75), a, -y + (y + bt) / 2, 0, r, y + bt, 'y', 28); F.disc('wood', top, a, bt, 0, r * .97, clamp(T * .02, .5, 3), 'y', 28); }
      F.box('wood', top, xb, xu, -y, bt + clamp(T * .01, .25, 1.5), -ru * .82, ru * .82, { r: .5 }); F.disc('dark', '#120d0a', lerp(xb, xu, .78), bt + 1, 0, rb * .27, clamp(T * .03, .6, 3), 'y', 20); F.box('wood', neck, xb - rb * .35, xb - rb * .2, bt, bt + T * .08, -rb * .4, rb * .4, { r: 1 });
      F.box('wood', shade(c, .8), xu + ru * .7, xe, bt - T * .3, bt, -nw, nw, { r: Math.min(nw * .5, T * .1), seg: 2 }); F.box('wood', neck, lerp(xb, xu, 1.05), xe, bt, bt + T * .07, -nw, nw, { r: .5 }); F.box('wood', shade(c, .8), xe, x, bt - T * .22, bt + T * .04, -nw * 1.5, nw * 1.5, { r: Math.min(nw * .4, T * .05) });
      for (const e of [-1, 1]) for (let i = 0; i < 3; i++) F.ball('metal', STEEL, lerp(xe, x, .22 + i * .28), bt - T * .1, e * nw * 1.5, clamp(T * .05, .8, 7));
      for (const e of [-1, 0, 1]) F.rod('metal', '#d9dbde', [xb - rb * .28, bt + T * .09, e * nw * .6], [xe, bt + T * .09, e * nw * .6], Math.max(.5, T * .006), undefined, 4); return;
    }
    const soft = kind === 'soft', fin = soft ? 'fabric' : 'leather', t1 = soft ? y * .7 : y, nw = rb * .44; // 케이스: 몸통 두 원과 목
    F.disc(fin, c, xb, (t1 - y) / 2, 0, rb, t1 + y, 'y', 32); F.disc(fin, c, xu, (t1 - y) / 2, 0, ru, t1 + y, 'y', 28); F.box(fin, c, xb, xu, -y, t1, -ru * .85, ru * .85, { r: .5 });
    F.box(fin, c, xu, x - nw * .6, -y * (soft ? .8 : 1), t1 * (soft ? .8 : 1), -nw, nw, { r: Math.min(T * .3, 16), seg: 2 }); F.disc(fin, c, x - nw, soft ? -y * .1 : 0, 0, nw, (soft ? 1.6 : 2) * y, 'y', 20);
    if (soft) { oval(F, 'fabric', shade(c, .85), xb + rb * .1, 0, rb * .62, rb * .62, t1, y, 1); F.box('fabric', shade(c, .85), xu + ru * .9, x - nw * 1.6, t1 * .8, y * .75, -nw * .7, nw * .7, { r: 3 }); F.tube('fabric', s.accent, [[xb, t1, -rb * .75], [lerp(xb, xu, .5), y * .98, -rb * .9], [xu + ru, t1 * .8, -nw * .9]], clamp(T * .05, .8, 8), { n: 14, tension: .5 }); }
    else { for (const a of [xb - rb * .5, xb + rb * .4, xu + ru * .3, lerp(xu, x, .6)]) F.box('metal', s.accent, a - L * .012, a + L * .012, -T * .12, T * .12, a > xu + ru ? -nw - 1 : -z, a > xu + ru ? -nw + 2 : -z + 3, { r: .5 }); F.tube('plastic', DARK, [[lerp(xb, xu, .3), 0, -ru * .85], [lerp(xb, xu, .4), 0, -ru * .85 - rb * .12], [lerp(xb, xu, .75), 0, -ru * .85 - rb * .12], [lerp(xb, xu, .85), 0, -ru * .85]], clamp(T * .06, .8, 9), { n: 14, tension: .4 }); }
  },
  // ---- 운동 기구
  treadmill(k, s, W, H, D) {
    const [F, L, , S] = lay(k, W, H, D), x = L / 2, y = H / 2, z = S / 2, gy = -y, c = s.color, a = s.accent, pad = !s.stowed && H < 320, ch = clamp(H * .12, 3, 180), uw = clamp(S * .07, 2, 60);
    if (s.stowed) { // 발판을 세워 접은 모습
      const dT = clamp(L * .16, 3, 170), p = [x * .45, gy + H * .08], q = [-x + dT * .8, y - H * .04], len = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / len * dT * .52, (q[0] - p[0]) / len * dT * .52];
      F.box('plastic', c, -x * .2, x, gy, gy + clamp(H * .05, 2, 80), -z, z, { r: 4 }); F.slab('plastic', c, p, q, -z + uw, z - uw, dT, { r: Math.min(dT * .2, 18), seg: 2 }); F.slab('dark', DARK, [p[0] - n[0], p[1] - n[1]], [q[0] - n[0], q[1] - n[1]], -z * .68, z * .68, clamp(dT * .04, 1, 5), { r: .5 });
      for (const e of [-1, 1]) F.box('metal', a, x - L * .2, x - L * .06, gy, y - ch, e < 0 ? -z : z - uw, e < 0 ? -z + uw : z, { r: Math.min(uw * .3, 10) }); F.box('plastic', c, x - L * .5, x, y - ch, y, -z, z, { r: Math.min(ch * .3, 30), seg: 2 }); F.box('screen', '#1b2a33', x - L * .42, x - L * .1, y - 1.5, y + .5, -z * .45, z * .45, { r: .4 }); return;
    }
    const dh = pad ? H * .8 : clamp(H * .11, 3, 170), dx = pad ? x - L * .16 : x - L * .2;
    F.box('plastic', c, -x, x, gy + dh * .2, gy + dh, -z, z, { r: Math.min(dh * .25, 20), seg: 2 }); for (const q of [-x + L * .04, x - L * .08]) F.box('plastic', DARK, q, q + L * .04, gy, gy + dh * .25, -z * .9, z * .9, { r: 1 });
    F.box('dark', '#19191b', -x + L * .03, dx, gy + dh - 1, gy + dh + clamp(dh * .03, .6, 3), -z * .72, z * .72, { r: .5 }); for (const e of [-1, 1]) F.box('plastic', a, -x + L * .03, dx, gy + dh - 1, gy + dh + clamp(dh * .05, .8, 4), e < 0 ? -z * .97 : z * .76, e < 0 ? -z * .76 : z * .97, { r: .5 });
    F.box('plastic', shade(c, 1.25), dx, x, gy + dh * .25, Math.min(y, gy + dh * (pad ? 1.22 : 1.9)), -z, z, { r: Math.min(dh * .4, 40), seg: 2 }); // 모터 덮개
    if (pad) { F.box('screen', '#1b2a33', dx + L * .03, x - L * .03, gy + dh * 1.2, y, -z * .3, z * .3, { r: .4 }); return; }
    const hr = clamp(S * .03, 1.5, 24);
    for (const e of [-1, 1]) { F.slab('metal', a, [x - L * .09, gy + dh], [x - L * .2, y - ch * .5], e < 0 ? -z : z - uw, e < 0 ? -z + uw : z, clamp(L * .035, 2, 70), { r: Math.min(uw * .3, 10) }); F.rod('plastic', DARK, [x - L * .24, y - ch * .55, e * (z - hr)], [x - L * .52, y - ch * .9, e * (z - hr)], hr); }
    F.box('plastic', c, x - L * .32, x - L * .1, y - ch, y, -z, z, { r: Math.min(ch * .3, 30), seg: 2 }); F.box('screen', '#1b2a33', x - L * .29, x - L * .13, y - 1.5, y + .5, -z * .5, z * .5, { r: .4 });
  },
  exbike(k, s, W, H, D) {
    const [F, L, , S] = lay(k, W, H, D), x = L / 2, y = H / 2, z = S / 2, gy = -y, c = s.color, t = clamp(H * .022, 1.5, 28), by = gy + t * 1.2, r = clamp(H * .21, 2, L * .25), fw = clamp(S * .1, 2, 50), fc = [x - r - t * 2.6, by + t + r], bb = [x * .02, gy + H * .3], sh = clamp(H * .045, 2, 50), sp = [-x * .42, y - sh - H * .08], ft = [x * .4, gy + H * .64], hp = [x * .52, y - t * 2.2], hw = Math.min(z - t, 240);
    for (const e of [-1, 1]) { const a = e * (x - t * 1.5); F.rod('metal', c, [a, by, -z + t], [a, by, z - t], t * 1.2); for (const q of [-1, 1]) F.rod('plastic', DARK, [a, by, q * (z - t * 2.5)], [a, by, q * z], t * 1.4); }
    F.rod('metal', c, [-x + t * 1.5, by, 0], [x - t * 1.5, by, 0], t * 1.1); F.disc('metal', s.accent, fc[0], fc[1], 0, r, fw, 'z', 32); F.disc('metal', shade(s.accent, .6), fc[0], fc[1], 0, r * .82, fw + 2, 'z', 32); F.disc('plastic', DARK, fc[0], fc[1], 0, r * .22, fw + 6, 'z', 14); // 앞의 무거운 바퀴
    F.slab('plastic', c, bb, fc, -fw * .8, fw * .8, r * .5, { r: r * .2 }); F.disc('plastic', c, bb[0], bb[1], 0, r * .42, fw * 1.7, 'z', 20);
    F.rod('metal', c, V(bb), V(mix(bb, sp, .72)), t * 1.3); F.rod('metal', STEEL, V(mix(bb, sp, .7)), V(sp), t * .8); F.rod('metal', c, V(bb), [-x * .55, by, 0], t * 1.1); F.rod('metal', c, V(bb), V(ft), t * 1.3); F.rod('metal', c, V(fc), V(ft), t * 1.2); F.rod('metal', STEEL, V(ft), V(hp), t * .9);
    const sl = clamp(L * .22, 6, 280); saddle(F, sp[0] - sl * .5, sp[0] + sl * .5, sp[1], sp[1] + sh, Math.min(S * .55, sl * .7), s.seatColor);
    F.rod('metal', c, V(hp, -hw), V(hp, hw), t * .8); for (const e of [-1, 1]) F.rod('plastic', DARK, V(hp, e * hw), [Math.min(x - t, hp[0] + L * .13), hp[1] + t, e * hw], t); F.box('screen', '#1b2a33', hp[0] - L * .05, hp[0] + L * .01, hp[1], Math.min(y, hp[1] + H * .07), -z * .22, z * .22, { r: 2 });
    const cl = r * .62, pz = Math.min(z * .5, fw + t * 1.5), pl = clamp(S * .17, 2, 95); for (const e of [-1, 1]) { const px = bb[0] + e * cl * .8, py = bb[1] - e * cl * .6; F.rod('metal', STEEL, V(bb, e * pz), [px, py, e * pz], t * .5, undefined, 6); F.box('plastic', DARK, px - L * .035, px + L * .035, py - t * .5, py + t * .5, e > 0 ? pz : -Math.min(z, pz + pl), e > 0 ? Math.min(z, pz + pl) : -pz, { r: 2 }); }
  },
  weightbench(k, s, W, H, D) {
    const [F, L, , S] = lay(k, W, H, D), x = L / 2, y = H / 2, z = S / 2, gy = -y, c = s.color, rack = H > 800, py = rack ? gy + Math.min(H * .4, 480) : y, pt = clamp((py - gy) * .15, 2, 70), pw = rack ? Math.min(z * .45, 160) : z * .8, ft = clamp((py - gy) * .09, 2, 50), rp = clamp(H * .15, 2, Math.min(230, L * .2)), ut = clamp(L * .035, 2, 60), bx = -x + rp, x0 = rack ? bx + ut : -x;
    F.pad('leather', s.seatColor, x0, x * .22, py - pt, py, -pw, pw, pt * .35, .05); F.pad('leather', s.seatColor, x * .26, rack ? x * .8 : x, py - pt, py, -pw, pw, pt * .35, .05);
    F.box('metal', c, x0 + L * .03, x * .78, py - pt - ft, py - pt, -ft * .6, ft * .6, { r: 2 });
    for (const a of rack ? [x * .74] : [x0 + L * .08, x * .74]) { F.box('metal', c, a - ft * .6, a + ft * .6, gy, py - pt, -ft * .6, ft * .6, { r: 2 }); F.box('metal', c, a - ft * .6, a + ft * .6, gy, gy + ft, -Math.min(z, pw * 1.3), Math.min(z, pw * 1.3), { r: 2 }); }
    if (!rack) return;
    const uz = Math.min(z * .56, z - ut), uy = y - rp, bt = clamp(H * .012, 1.2, 15), pl = clamp(S * .035, 2, 45); // 바벨 거치대와 바벨
    for (const e of [-1, 1]) { F.box('metal', c, bx - ut / 2, bx + ut / 2, gy, uy + ut * .8, e * uz - ut / 2, e * uz + ut / 2, { r: 2, grain: 1 }); F.box('metal', c, -x, -x + L * .42, gy, gy + ut * .8, e * uz - ut / 2, e * uz + ut / 2, { r: 2 }); F.box('metal', s.accent, bx + ut / 2, bx + ut * 1.4, uy - bt * 2.5, uy - bt, e * uz - ut / 2, e * uz + ut / 2, { r: 1 });
      F.disc('plastic', DARK, bx, uy, e * (z - pl * .6 - S * .03), rp, pl, 'z', 28); F.disc('plastic', shade(DARK, 1.5), bx, uy, e * (z - pl * 1.7 - S * .03), rp * .8, pl, 'z', 24); F.disc('metal', STEEL, bx, uy, e * (z - S * .015), bt * 1.8, S * .03, 'z', 12); }
    F.box('metal', c, bx - ut / 2, bx + ut / 2, gy + H * .3, gy + H * .3 + ut, -uz, uz, { r: 2 }); F.rod('metal', STEEL, [bx, uy, -z + 1], [bx, uy, z - 1], bt);
  },
  dumbbell(k, s, W, H, D) {
    const [F, L, , S] = lay(k, W, H, D), x = L / 2, y = H / 2, z = S / 2, gy = -y, c = s.color, hc = s.accent;
    const bell = (cx, cy, cz, hr, len, axis) => { const e = axis === 'x' ? [1, 0, 0] : [0, 0, 1], hw = len * .3, at = q => [cx + e[0] * q, cy, cz + e[2] * q]; F.rod('metal', STEEL, at(-len / 2 + hw), at(len / 2 - hw), Math.max(1, hr * .3), undefined, 8); for (const q of [-1, 1]) F.disc('plastic', hc, ...at(q * (len - hw) / 2), hr, hw, axis, 6); };
    if (H < 350 && L < 800) { const n = S > H * 1.6 ? 2 : 1, hr = Math.min(y, z / n) * .98; for (let i = 0; i < n; i++) bell(0, gy + hr, n === 1 ? 0 : (i - .5) * z, hr, L, 'x'); return; } // 거치대 없이 덤벨만
    const n = clamp(s.stack || 2, 1, 4), t = clamp(H * .025, 1.5, 24), step = (H - t) / (n + .15), hr = clamp(Math.min(step * .36, S * .2), 1.5, 95), m = clamp(Math.floor((L - t * 6) / (hr * 2.3)), 1, 12);
    for (const e of [-1, 1]) { const a = e * (x - t); F.rod('metal', c, [a, gy + t, z - t], [a, y - t, -z * .2], t); F.rod('metal', c, [a, gy + t, -z + t], [a, y - t, -z * .2], t); F.rod('metal', c, [a, gy + t, -z + t], [a, gy + t, z - t], t * 1.1); }
    for (let i = 0; i < n; i++) { const yy = gy + step * (i + .45), zc = lerp(z * .3, -z * .12, n > 1 ? i / (n - 1) : .5), sd = Math.min(z * .42, hr * 1.5); for (const q of [-1, 1]) F.rod('metal', c, [-x + t, yy, zc + q * sd * .55], [x - t, yy, zc + q * sd * .55], t * .8);
      for (let j = 0; j < m; j++) { const f = .68 + .32 * (j + 1) / m; bell(lerp(-x + t * 3 + hr, x - t * 3 - hr, m > 1 ? j / (m - 1) : .5), yy + t * .8 + hr * f, zc, hr * f, sd * 2.1 * f, 'z'); } }
  },
  golfbag(k, s, W, H, D) {
    const [F, L, B, C] = lying(k, W, H, D), x = L / 2, c = s.color, R = Math.min(B, C) * .5 * .8, cy = -B / 2 + R, bh = clamp(L * .05, 2, 60), tx = x - L * .17, t = clamp(R * .07, 1, 9);
    F.rod('fabric', c, [-x + bh, cy, 0], [tx, cy, 0], R * .94, R, 24); F.rod('plastic', DARK, [-x, cy, 0], [-x + bh, cy, 0], R * .9, R * .96, 24); F.rod('plastic', DARK, [tx - bh * .5, cy, 0], [tx + bh * .4, cy, 0], R, R, 24); // 몸통, 바닥, 입구
    for (let i = 0; i < 7; i++) { const a = i / 7 * 2 * PI, q = i ? R * .55 : 0, px = cy + Math.sin(a) * q, pz = Math.cos(a) * q, ex = x - R * (.3 + (i % 3) * .16), wood = i < 3; F.rod('metal', STEEL, [tx, px, pz], [ex, px, pz], Math.max(1, R * .03), undefined, 5); F.ball(wood ? 'fabric' : 'metal', wood ? s.accent : STEEL, ex, px, pz, R * (wood ? .24 : .15), wood ? 1 : .7); } // 채
    F.box('fabric', s.accent, -x + L * .12, -x + L * .46, cy + R * .45, Math.min(B / 2, cy + R * 1.45), -R * .62, R * .62, { r: R * .22, seg: 2 }); F.box('fabric', shade(c, .85), -x + L * .5, -x + L * .7, cy + R * .45, Math.min(B / 2, cy + R * 1.3), -R * .5, R * .5, { r: R * .18, seg: 2 }); // 주머니
    F.tube('fabric', DARK, [[-x + L * .3, cy, R * .9], [-x + L * .45, cy + R * .3, Math.min(C / 2 - t, R * 1.2)], [-x + L * .66, cy + R * .3, Math.min(C / 2 - t, R * 1.2)], [tx - bh, cy, R * .95]], t * 1.6, { n: 18, tension: .4 });
    for (const e of [-1, 1]) F.rod('metal', STEEL, [tx - bh, cy - R * .6, e * R * .55], [-x + L * .12, cy - R * .8, e * R * .7], Math.max(1, R * .04), undefined, 6); // 접은 받침 다리
  },
  cooler(k, s, W, H, D) {
    const [F, L, , S] = lay(k, W, H, D), x = L / 2, y = H / 2, z = S / 2, gy = -y, c = s.color, fin = ['metal', 'wood', 'fabric'].includes(s.finish) ? s.finish : 'plastic', lid = clamp(H * .2, 2, 90), ih = clamp(L * .03, 1, 22), t = clamp(H * .022, 1.2, 12), roll = s.wheelSize !== undefined, wr = roll ? clamp(H * wsize(s, .09, .12, .16), 2, 95) : 0, wt = clamp(S * .09, 2, 45), hy = y - lid - H * .14;
    F.box(fin, c, -x + ih, x - ih, gy + wr * .35, y - lid - 1, -z + 3, z - 3, { r: Math.min(H * .08, 34), seg: 2 }); F.box(fin === 'fabric' ? 'fabric' : 'plastic', s.accent, -x + ih - 1, x - ih + 1, y - lid, y, -z, z, { r: Math.min(lid * .4, 24), seg: 2 });
    for (const e of [-1, 1]) { F.tube('plastic', DARK, [[e * (x - ih), hy + H * .06, -z * .45], [e * (x - t), hy, -z * .45], [e * (x - t), hy, z * .45], [e * (x - ih), hy + H * .06, z * .45]], t, { n: 14, tension: .1 }); F.box('plastic', DARK, e * x * .45 - L * .03, e * x * .45 + L * .03, y - lid - H * .1, y - lid * .5, z - 5, z, { r: 1.5 }); } // 옆 손잡이와 앞 걸쇠
    if (roll) { for (const e of [-1, 1]) wheel(F, -x + ih + wr, gy + wr, e * (z - wt / 2), wr, wt, '#8c9095'); F.box('plastic', DARK, x - ih - L * .06, x - ih, gy, gy + wr * .4, -z * .7, z * .7, { r: 1 }); }
  },
  longbag(k, s, W, H, D) {
    const [F, L, B, C] = lying(k, W, H, D), x = L / 2, y = B / 2, z = C / 2, c = s.color, gap = clamp(B * .1, 1, 40), t = clamp(Math.min(B, C) * .035, 1, 9), bw = clamp(L * .018, 1.5, 24), top = y - gap;
    F.box('fabric', c, -x, x, -y + 1, top, -z + 1, z - 1, { r: Math.min(B - gap, C) * .46, seg: 3 });
    for (const a of [-x * .38, x * .38]) F.box('fabric', s.accent, a - bw, a + bw, -y, top + 1, -z, z, { r: Math.min(B - gap, C) * .44, seg: 3 }); // 조이는 끈
    for (const e of [-1, 1]) F.tube('fabric', s.accent, [[-x * .38, top, e * z * .35], [-x * .16, y - t, e * z * .12], [x * .16, y - t, e * z * .12], [x * .38, top, e * z * .35]], t, { n: 16, tension: .4 });
    F.box('dark', shade(c, .45), -x * .72, x * .72, top - 1, top + clamp(B * .01, .5, 2), -clamp(C * .02, 1, 6), clamp(C * .02, 1, 6), { r: .5 }); for (const e of [-1, 1]) F.box('fabric', s.accent, e * x - (e > 0 ? bw * 1.5 : 0), e * x + (e < 0 ? bw * 1.5 : 0), -B * .08, B * .08, -C * .12, C * .12, { r: 1 });
  },
  sportboard(k, s, W, H, D) {
    const [F, L, T, M] = flat(k, W, H, D), x = L / 2, y = T / 2, z = M / 2, c = s.color, a = s.accent, kind = s.boardKind, sq = v => v * v, tip = (u, from) => clamp((Math.abs(u) - from) / (1 - from), 0, 1);
    if (kind === 'surf') { // 뾰족한 앞, 들린 앞뒤, 가운데 줄
      const bt = clamp(T * .45, 1.5, 75), out = u => u >= 0 ? Math.pow(1 - Math.pow(u, 2.2), .62) : Math.pow(1 - Math.pow(-u, 3), .5) * .98 + .02, rock = u => (T - bt) * (.92 * Math.pow(Math.max(0, u), 3) + .4 * Math.pow(Math.max(0, -u), 3));
      const body = (col, w0, w1, lift, fin) => F.mesh(fin || 'paint', col, [20, 2, 6], (p, v, w) => { const u = p * 2 - 1, b = lerp(w0, w1, w), th = bt * (1 - .8 * Math.pow(Math.abs(b), 2.5)) * (.3 + .7 * (1 - sq(sq(u)))); return [u * x, -y + bt / 2 + rock(u) + (v - .5) * th + lift * v, b * z * Math.max(.02, out(u))]; }, { plain: true });
      body(c, -1, 1, 0); body(a, -.035, .035, clamp(T * .01, .3, 1.5)); F.mesh('dark', DARK, [6, 1, 4], (p, v, w) => { const u = lerp(-.93, -.62, p), b = lerp(-.55, .55, w); return [u * x, -y + bt * (.5 + .5 * (1 - .8 * Math.pow(Math.abs(b), 2.5)) * (.3 + .7 * (1 - sq(sq(u))))) + rock(u) + v * clamp(T * .03, .4, 3), b * z * out(u)]; }); return;
    }
    if (kind === 'skate') { // 양 끝이 들린 판과 바퀴 넷
      const wr = clamp(T * .27, 1.5, 36), wt = clamp(M * .16, 1.5, 40), bt = clamp(T * .1, 1.2, 12), kick = T * .2, dy = y - kick - bt;
      F.mesh(s.finish === 'wood' ? 'wood' : 'paint', c, [12, 1, 4], (p, v, w) => { const u = p * 2 - 1, e = tip(u, .72); return [u * x, dy + v * bt + sq(e) * kick, (w * 2 - 1) * z * Math.sqrt(1 - sq(e) * .75)]; }); F.box('dark', DARK, -x * .68, x * .68, dy + bt - .5, dy + bt + clamp(bt * .1, .4, 1.2), -z * .96, z * .96, { r: .3 });
      for (const q of [-1, 1]) { F.box('metal', STEEL, q * x * .6 - L * .03, q * x * .6 + L * .03, -y + wr, dy, -z * .45, z * .45, { r: 1 }); F.rod('metal', STEEL, [q * x * .6, -y + wr, -z + wt], [q * x * .6, -y + wr, z - wt], Math.max(1, wr * .18), undefined, 6); for (const e of [-1, 1]) F.disc('plastic', a, q * x * .6, -y + wr, e * (z - wt / 2), wr, wt, 'z', 18); } return;
    }
    const bt = clamp(T * .1, 1.2, 12);
    if (kind === 'ski') { // 스키 두 짝: 앞이 들리고 가운데가 잘록하다
      const hw = z * .42; for (const e of [-1, 1]) { F.mesh('paint', c, [16, 1, 2], (p, v, w) => { const u = p * 2 - 1, f = tip(u, .88); return [u * x, -y + v * bt + sq(tip(u, .84)) * (u > 0 ? T * .55 : T * .12), e * z * .52 + (w * 2 - 1) * hw * (.8 + .2 * u * u) * Math.sqrt(1 - sq(f) * .8)]; }, { plain: true });
        F.box('plastic', a, -x * .02, x * .1, -y + bt, Math.min(y, -y + bt + T * .5), e * z * .52 - hw * .6, e * z * .52 + hw * .6, { r: 2 }); F.box('plastic', DARK, -x * .24, -x * .1, -y + bt, y, e * z * .52 - hw * .65, e * z * .52 + hw * .65, { r: 2 }); F.box('metal', STEEL, -x * .1, -x * .02, -y + bt, -y + bt + T * .12, e * z * .52 - hw * .4, e * z * .52 + hw * .4, { r: .5 }); } return;
    }
    // 스노보드: 둥근 양 끝과 바인딩 둘
    F.mesh('paint', c, [18, 1, 4], (p, v, w) => { const u = p * 2 - 1, e = tip(u, .78); return [u * x, -y + v * bt + sq(e) * T * .4, (w * 2 - 1) * z * (.92 + .08 * u * u) * Math.sqrt(1 - sq(e) * .97 + .0009)]; }, { plain: true });
    F.mesh('paint', a, [6, 1, 4], (p, v, w) => [lerp(-.12, .12, p) * x, -y + bt + v * clamp(bt * .08, .3, 1), (w * 2 - 1) * z * .92], { plain: true });
    for (const q of [-1, 1]) { const cx = q * x * .3, bw = Math.min(z * .42, L * .07), top = -y + bt, hh = Math.min(T - bt, 210), st = clamp(T * .04, 1, 7);
      F.box('plastic', DARK, cx - bw, cx + bw, top, top + clamp(T * .06, 1, 9), -z * .78, z * .78, { r: 1 }); F.box('plastic', DARK, cx - bw, cx + bw, top, top + hh, -z * .8, -z * .66, { r: Math.min(bw * .3, 12), seg: 2 });
      for (const zz of [-z * .2, z * .35]) F.tube('plastic', a, [[cx - bw, top + st, zz], [cx - bw * .7, top + hh * .45, zz], [cx + bw * .7, top + hh * .45, zz], [cx + bw, top + st, zz]], st * 1.6, { n: 12, tension: .4 }); }
  },
  tire(k, s, W, H, D) {
    const size = [W, H, D], ax = [0, 1, 2].sort((p, q) => Math.abs(size[(p + 1) % 3] - size[(p + 2) % 3]) - Math.abs(size[(q + 1) % 3] - size[(q + 2) % 3]) || (p === 1 ? -1 : q === 1 ? 1 : 0))[0]; // 두 변이 지름, 나머지 한 변이 쌓인 두께
    const F = frame(k, ax === 1 ? [0, 1, 2] : ax === 0 ? [1, 0, 2] : [0, 2, 1]), R = Math.min(size[(ax + 1) % 3], size[(ax + 2) % 3]) / 2, len = size[ax], n = clamp(s.stack || Math.round(len / (R * .68)), 1, 8), w = len / n, rim = s.accent;
    const prof = q => (.8 + .2 * Math.sin(PI * Math.min(1, q * 1.15))) * (q > .8 ? Math.sqrt(1 - Math.pow((q - .8) / .2, 2) * .5) : 1);
    for (let i = 0; i < n; i++) { const yc = -len / 2 + w * (i + .5);
      F.mesh('plastic', s.color, [32, 6, 4], (u, v, q) => { const a = u * 2 * PI, rad = lerp(R * .6, R, v); return [Math.cos(a) * rad, yc + (q - .5) * w * .97 * prof(v), Math.sin(a) * rad]; });
      if (rim) { F.disc('metal', rim, 0, yc, 0, R * .62, w * .74, 'y', 28); F.disc('plastic', DARK, 0, yc, 0, R * .13, w * .78, 'y', 12); for (let j = 0; j < 5; j++) F.disc('dark', '#141416', Math.cos(j / 5 * 2 * PI) * R * .38, yc, Math.sin(j / 5 * 2 * PI) * R * .38, R * .12, w * .76, 'y', 10); }
    }
  },
} });
})(typeof window === 'undefined' ? globalThis : window);
