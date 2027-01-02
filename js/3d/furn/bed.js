// 침대와 매트리스. 그리는 법만 담는다. 종류와 변수의 형식은 shapes/bed.js에 있다.
// make의 함수는 (k, s, W, H, D)를 받는다. k는 조각을 모으는 통(furnmodel.js의 kit), s는 빈 곳까지 채운 생김새, W, H, D는 바깥 가로, 높이, 세로(mm).
// 좌표는 x 가로, y 위, z 앞이고 원점은 상자 가운데다. 통이 모든 꼭짓점을 바깥 치수 안으로 누르므로 판정한 크기를 넘지 않는다.
// 이 파일 안에서는 local()이 만든 통으로 그린다: y는 바닥에서 잰 높이(0~H), 침대의 머리는 -z, 긴 쪽이 z다. 가로로 긴 침대는 통이 x와 z를 바꿔 준다.
(function (g) {
const { clamp, lerp, shade } = g.FurnModel.lib, PI = Math.PI;
// 침대의 길이가 가로로 놓였는지. 패밀리 침대처럼 폭이 더 넓어도 세로가 사람 키만 하면 세로가 길이다
const LONG = (W, D) => W > D * 1.25 && D < 1800;
const SOFT = f => f === 'fabric' || f === 'leather', MT = { thin: 120, mid: 200, thick: 300 }, SHEET = '#f4f2ed', PILLOW = '#fbfaf7';

// 바닥 기준 좌표로 그리는 통. flip이면 x와 z를 바꾼다
function local(k, flip, H) {
  const y = H / 2, G = a => a === 0 ? 2 : a === 2 ? 0 : a, sw = p => flip ? [p[2], p[1] - y, p[0]] : [p[0], p[1] - y, p[2]];
  const O = o => !o || !flip ? o : { ...o, ...(o.grain !== undefined && { grain: G(o.grain) }), ...(o.ao && { ao: (a, b, c) => o.ao(c, b, a) }) };
  const q = {
    box: (f, c, x0, x1, y0, y1, z0, z1, o) => flip ? k.box(f, c, z0, z1, y0 - y, y1 - y, x0, x1, O(o)) : k.box(f, c, x0, x1, y0 - y, y1 - y, z0, z1, o),
    rod: (f, c, a, b, r0, r1, seg, o) => k.rod(f, c, sw(a), sw(b), r0, r1, seg, O(o)),
    ball: (f, c, px, py, pz, r, sy) => k.ball(f, c, ...sw([px, py, pz]), r, sy),
    disc: (f, c, px, py, pz, r, h, axis, seg, o) => k.disc(f, c, ...sw([px, py, pz]), r, h, flip ? (axis === 'x' ? 'z' : axis === 'z' ? 'x' : axis) : axis, seg, O(o)),
    // 직접 만든 조각(mm, 바닥 기준)을 넣는다
    geo(f, c, geo, o) {
      geo.translate(0, -y, 0);
      if (flip) for (const A of [geo.attributes.position, geo.attributes.normal]) for (let i = 0; i < A.count; i++) { const a = A.getX(i); A.setX(i, A.getZ(i)); A.setZ(i, a); }
      k.add(f, c, geo, O(o));
    },
    // 세워 둔 쿠션. z가 두께이고 가운데가 볼록하다
    cush(f, c, x0, x1, y0, y1, z0, z1, r, puff = .25, seg = 2) {
      if (x1 - x0 < 1 || y1 - y0 < 1 || z1 - z0 < 1) return;
      const geo = k.round(x0, x1, -(z1 - z0) / 2, (z1 - z0) / 2, -(y1 - y0) / 2, (y1 - y0) / 2, r, seg, puff); geo.rotateX(PI / 2); geo.translate(0, (y0 + y1) / 2, (z0 + z1) / 2); q.geo(f, c, geo);
    },
    // 기울인 판. 상자(ya~yb, za~zb)를 x축으로 ang만큼 돌린 뒤 (py, pz)로 옮긴다
    slab(f, c, x0, x1, ya, yb, za, zb, ang, py, pz, r = 30, puff = 0) {
      if (x1 - x0 < 1 || yb - ya < 1 || zb - za < 1) return;
      const geo = k.round(x0, x1, ya, yb, za, zb, r, 2, puff); geo.rotateX(ang); geo.translate(0, py, pz); q.geo(f, c, geo, { grain: 2 });
    },
  };
  return q;
}

// 다리 하나. 꼭대기 y1까지
function leg(q, s, cx, cz, y1, w = 56) {
  const L = s.legs, f = s.legFinish, c = s.legColor; if (y1 < 6) return;
  if (L === 'taper') q.rod(f, c, [cx, 0, cz], [cx, y1, cz], w * .26, w * .46, 14);
  else if (L === 'metal' || L === 'sled') q.rod('metal', c, [cx, 0, cz], [cx, y1, cz], 13, 13, 12);
  else if (L === 'caster') { q.disc('plastic', '#33353a', cx, 25, cz, 25, 20, 'x', 18); q.rod('metal', '#8c9095', [cx, 25, cz], [cx, y1, cz], 7); }
  else q.box(f, c, cx - w / 2, cx + w / 2, 0, y1, cz - w / 2, cz + w / 2, { grain: 1, r: 4 });
}

// 살이나 널로 채운 칸. x0~x1, y0~y1의 면이고 z가 두께다. panel 통판, slat 세로살, rail 가로 널
function infill(q, f, c, style, x0, x1, y0, y1, z0, z1, most = 18) {
  const h = y1 - y0, w = x1 - x0; if (h < 8 || w < 8) return;
  if (style === 'panel') return q.box(f, c, x0, x1, y0, y1, z0, z1, { grain: 0, r: 3 });
  if (style === 'slat') {
    const b = Math.min(44, h * .2), n = clamp(Math.round(w / 95), 2, most), zi = (z1 - z0) * .2;
    q.box(f, c, x0, x1, y1 - b, y1, z0, z1, { r: 3 }); q.box(f, c, x0, x1, y0, y0 + b, z0, z1, { r: 3 });
    for (let i = 0; i < n; i++) { const a = lerp(x0, x1, (i + .5) / n); q.box(f, c, a - 13, a + 13, y0 + b, y1 - b, z0 + zi, z1 - zi, { grain: 1, r: 2 }); }
    return;
  }
  const n = clamp(Math.round(h / 170), 1, 4), step = h / n, b = Math.min(100, step * .62);
  for (let i = 0; i < n; i++) q.box(f, c, x0, x1, y1 - i * step - b, y1 - i * step, z0, z1, { grain: 0, r: 3 });
}

// 머리판. x0~x1이 너비, z0~z1이 두께, dir은 침대 쪽(+1이면 +z)이다. yf 바닥, yi 판이 시작하는 높이, ym 매트리스 윗면, y1 꼭대기.
// 기둥이 바닥까지 내려가면 true를 돌려준다(그 자리에 다리를 따로 달지 않는다)
function head(q, s, style, x0, x1, yf, yi, ym, y1, z0, z1, dir = 1) {
  const f = s.finish, c = s.color, soft = SOFT(f), w = x1 - x0, t = z1 - z0, h = y1 - yi; if (w < 20 || t < 2 || h < 20) return false;
  const Z = (a, b) => dir > 0 ? [z0 + a, z0 + b] : [z1 - b, z1 - a], wf = soft ? 'wood' : f, wc = soft ? s.legColor : c; // 천 침대의 드러난 틀은 다리와 같은 나무
  const p = clamp(w * .04, 30, 64), yb = clamp(ym - 60, yi, Math.max(yi, y1 - 160)); // yb 아래는 매트리스에 가려 단순하게 둔다
  const posts = () => { for (const a of [x0, x1 - p]) q.box(wf, wc, a, a + p, yf, y1, z0, z1, { grain: 1, r: 5 }); return true; };
  const mid = Z(t * .2, t * .8);
  if (style === 'cushion') {
    const cf = soft ? f : 'fabric', cc = soft ? c : s.frontColor !== c ? s.frontColor : '#cfc8bb', m = soft ? 0 : Math.min(36, w * .05), tuft = s.headTuft || 'plain';
    q.box(f, soft ? shade(c, .9) : c, x0, x1, yi, y1, ...Z(0, t * .45), { r: 6, grain: 0 });
    const a0 = x0 + m, a1 = x1 - m, b0 = yb, b1 = y1 - m, zc = Z(t * .4, t);
    if (tuft === 'channel') { const n = clamp(Math.round((a1 - a0) / 170), 2, 10); for (let i = 0; i < n; i++) q.box(cf, cc, lerp(a0, a1, i / n) + 1.5, lerp(a0, a1, (i + 1) / n) - 1.5, b0, b1, zc[0], zc[1], { r: t * .3, seg: 2, grain: 1 }); }
    else if (tuft === 'grid') { const nx = clamp(Math.round((a1 - a0) / 400), 2, 5), ny = clamp(Math.round((b1 - b0) / 300), 1, 3); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) q.box(cf, cc, lerp(a0, a1, i / nx) + 2, lerp(a0, a1, (i + 1) / nx) - 2, lerp(b0, b1, j / ny) + 2, lerp(b0, b1, (j + 1) / ny) - 2, zc[0], zc[1], { r: t * .28, seg: 2 }); }
    else {
      const n = tuft === 'plain' && w > 1250 ? 2 : 1; for (let i = 0; i < n; i++) q.cush(cf, cc, lerp(a0, a1, i / n) + (i ? 2 : 0), lerp(a0, a1, (i + 1) / n) - (i < n - 1 ? 2 : 0), b0, b1, zc[0], zc[1], Math.min(34, t * .3), .22);
      if (tuft === 'button') { const nx = clamp(Math.round((a1 - a0) / 250), 2, 9), ny = clamp(Math.round((b1 - b0) / 200), 1, 3), zf = dir > 0 ? zc[1] - 5 : zc[0] + 5; for (let j = 0; j < ny; j++) for (let i = 0; i < nx - (j % 2); i++) q.disc(cf, shade(cc, .66), lerp(a0, a1, (i + .5 + (j % 2) * .5) / nx), lerp(b0, b1, (j + .5) / ny), zf, 13, 12, 'z', 10); }
    }
    return false;
  }
  if (style === 'slat') { posts(); q.box(wf, wc, x0 + p - 2, x1 - p + 2, yi, Math.min(yb, yi + 90), mid[0], mid[1], { r: 3 }); infill(q, wf, wc, 'slat', x0 + p - 2, x1 - p + 2, yb, y1 - 8, mid[0], mid[1]); return true; }
  if (style === 'rail') { posts(); infill(q, wf, wc, 'rail', x0 + p - 2, x1 - p + 2, yi, y1 - 12, mid[0], mid[1]); return true; }
  if (style === 'rattan') {
    posts(); const b = Math.min(52, (y1 - yb) * .2), web = Z(t * .42, t * .58);
    q.box(wf, wc, x0 + p - 2, x1 - p + 2, y1 - 8 - b, y1 - 8, mid[0], mid[1], { r: 3 }); q.box(wf, wc, x0 + p - 2, x1 - p + 2, yi, yb + b, mid[0], mid[1], { r: 3 });
    q.box('fabric', '#dcc7a0', x0 + p, x1 - p, yb + b - 2, y1 - 6 - b, web[0], web[1], { r: 1 });
    if (w > 1250) q.box(wf, wc, (x0 + x1) / 2 - 17, (x0 + x1) / 2 + 17, yb + b, y1 - 8 - b, mid[0], mid[1], { grain: 1, r: 2 });
    return true;
  }
  if (style === 'shelf') { // 상자 모양 머리판. 위쪽 칸이 침대 쪽으로 뚫려 있다
    const b = Math.min(18, t * .2), ys = clamp(Math.max(ym + 30, y1 - 280), yi + b, y1 - 60), n = w > 1250 ? 3 : 2;
    q.box(f, c, x0, x1, yi, y1, ...Z(0, b), { r: 2, grain: 0, ao: () => .82 }); q.box(f, c, x0, x1, y1 - b, y1, ...Z(b - 1, t), { r: 3 }); q.box(f, c, x0, x1, ys - b, ys, ...Z(b - 1, t), { r: 2 });
    q.box(f, c, x0, x1, yi, ys - b + 1, ...Z(t - b, t), { r: 2, grain: 0 });
    for (let i = 0; i <= n; i++) { const a = clamp(lerp(x0, x1, i / n) - b / 2, x0, x1 - b); q.box(f, c, a, a + b, i % n ? ys : yi, y1 - b + 1, ...Z(b - 1, t - (i % n ? 6 : 0)), { grain: 1, r: 2 }); }
    return false;
  }
  if (style === 'arch') {
    const R = clamp(Math.min(w * .3, (y1 - yb) * .85), 10, 460), r = 4;
    q.box(f, c, x0, x1, yi, y1 - R, z0, z1, { r, seg: 2, grain: 0 }); q.box(f, c, x0 + R, x1 - R, y1 - R - r * 2, y1, z0, z1, { r, seg: 2, grain: 0 });
    for (const a of [x0 + R, x1 - R]) q.disc(f, c, a, y1 - R, (z0 + z1) / 2, R, Math.max(1, t - 1), 'z', 48);
    return false;
  }
  if (style === 'wing') {
    const e = Math.min(36, w * .06), reach = Math.min(240, w * .2), yw = Math.max(yi, Math.min(ym - 70, y1 - 120));
    for (const a of [x0, x1 - e]) { q.box(f, c, a, a + e, yi, y1, z0, z1, { r: 6, grain: 1 }); q.box(f, c, a, a + e, yw, y1, dir > 0 ? z1 - 8 : z0 - reach, dir > 0 ? z1 + reach : z0 + 8, { r: Math.min(14, e * .4), seg: 2, grain: 1 }); }
    head(q, s, soft ? 'cushion' : 'panel', x0 + e - 1, x1 - e + 1, yi, yi, ym, y1 - (soft ? 0 : 4), z0, z1, dir); return false;
  }
  if (style === 'metal') {
    const mc = f === 'metal' ? c : s.legFinish === 'metal' ? s.legColor : '#2c2c30', r = clamp(t / 2, 8, 18), zc = (z0 + z1) / 2, yt = y1 - r * 2.2, n = clamp(Math.round(w / 130), 2, 16);
    for (const a of [x0 + r, x1 - r]) { q.rod('metal', mc, [a, yf, zc], [a, yt + r, zc], r, r, 12); q.ball('metal', mc, a, y1 - r * 1.3, zc, r * 1.3); }
    q.rod('metal', mc, [x0 + r, yt, zc], [x1 - r, yt, zc], r * .8, r * .8, 10); q.rod('metal', mc, [x0 + r, yb + r, zc], [x1 - r, yb + r, zc], r * .8, r * .8, 10);
    for (let i = 1; i < n; i++) q.rod('metal', mc, [lerp(x0 + r, x1 - r, i / n), yb + r, zc], [lerp(x0 + r, x1 - r, i / n), yt, zc], r * .45, r * .45, 8);
    return true;
  }
  // panel: 나무는 두 기둥 사이에 판을 끼우고, 단색이나 천은 한 장으로
  if (soft || f !== 'wood') { q.box(f, c, x0, x1, yi, y1, z0, z1, { r: soft ? Math.min(26, t * .45) : 8, seg: 2, grain: 0 }); return false; }
  posts(); q.box(f, c, x0 + p - 2, x1 - p + 2, yi, y1 - 14, mid[0], mid[1], { grain: 0, r: 3 }); return true;
}

// 매트리스와 침구. room은 매트리스 위로 남은 높이
function bedding(q, s, x0, x1, y0, y1, z0, z1, room) {
  const w = x1 - x0, l = z1 - z0, mt = y1 - y0, bare = s.bedding === 'bare'; if (w < 30 || l < 30 || mt < 4) return;
  q.box('fabric', SHEET, x0, x1, y0, y1 - (bare ? 0 : 5), z0, z1, { r: Math.min(46, mt * .3), seg: 2, grain: 2 });
  if (!bare) {
    const dc = s.seatColor && s.seatColor !== s.color ? s.seatColor : '#dcd8cf', zs = z0 + l * .3, lip = Math.min(12, room);
    q.box('fabric', dc, x0 - 10, x1 + 10, Math.max(y0 + mt * .3, y1 - 180), y1 + lip, zs, z1 + 8, { r: 38, seg: 2, puff: .05, grain: 2 });
    q.box('fabric', SHEET, x0 - 11, x1 + 11, y1 - 24, y1 + lip + 12, zs - 12, zs + Math.min(170, l * .1), { r: 18, seg: 2 }); // 접어 내린 깃
    if (s.bedding === 'throw') q.box('fabric', shade(dc, .7), x0 - 13, x1 + 13, Math.max(y0 + mt * .3, y1 - 150), y1 + lip + 8, z0 + l * .72, z0 + l * .9, { r: 30, seg: 2 });
  }
  const n = s.pillows === undefined ? (w > 1180 ? 2 : 1) : s.pillows, cols = w > 1180 ? Math.min(n, 2) : 1, ph = clamp(room + 26, 40, 120), pw = Math.min(560, w / Math.max(1, cols) - 50);
  for (let i = 0; i < n; i++) { const row = Math.floor(i / cols), cx = (x0 + x1) / 2 + (cols === 2 ? (i % 2 ? 1 : -1) * w * .245 : 0), pz = z0 + 36 + row * 250; q.box('fabric', row ? shade(PILLOW, .95) : PILLOW, cx - pw / 2, cx + pw / 2, y1 - 26, y1 - 26 + ph * (row ? .85 : 1), pz, pz + Math.min(370, l * .2), { r: 50, seg: row ? 1 : 2, puff: .45 }); }
}

// 옆면에 난 서랍 앞판. side는 +1이면 +x 쪽. 앞판은 틀보다 조금 나와 있다
function drawers(q, s, side, xf, y0, y1, z0, z1, n) {
  if (y1 - y0 < 40 || z1 - z0 < 80) return; const fc = s.frontColor, ff = s.frontColor !== s.color && s.finish === 'wood' ? 'paint' : SOFT(s.finish) ? 'wood' : s.finish, X = (a, b) => side > 0 ? [xf - b, xf - a] : [-xf + a, -xf + b];
  for (let i = 0; i < n; i++) {
    const a = lerp(z0, z1, i / n) + 4, b = lerp(z0, z1, (i + 1) / n) - 4, zc = (a + b) / 2, yc = (y0 + y1) / 2, metal = s.handle === 'bar' || s.handle === 'knob', hw = Math.min(metal ? 150 : 120, (b - a) * .4);
    q.box(ff, SOFT(s.finish) ? s.legColor : fc, ...X(1.5, 18), y0, y1, a, b, { r: 3, grain: 2 });
    if (metal) q.box('metal', '#8e9296', ...X(0, 6), yc - 6, yc + 6, zc - hw / 2, zc + hw / 2, { r: 2 }); else q.box('dark', shade(s.color, .4), ...X(0, 6), y1 - Math.min(26, (y1 - y0) * .2), y1 - 6, zc - hw / 2, zc + hw / 2, { r: 2 });
  }
}

// 보통 침대, 저상형, 평상형, 돌침대
function bed(k, s, W, H, D) {
  const flip = LONG(W, D), w = flip ? D : W, l = flip ? W : D, q = local(k, flip, H), x = w / 2, z = l / 2, t = s.type, low = t === 'lowbed', flat = t === 'platformbed', stone = t === 'stonebed';
  const f = s.finish, c = s.color, soft = SOFT(f), style = s.headboard === false ? 'none' : s.headStyle || 'panel', hasHead = style !== 'none' && H > (low ? 300 : 450);
  const lay = stone ? Math.min(70, H * .3) : s.mattress ? MT[s.mattressThick] || 200 : 0, pil = lay && !stone && s.bedding !== 'bare' && s.pillows !== 0;
  // 높이: top 매트리스 윗면, deck 매트리스 바닥, railTop 옆틀 윗면
  const K = low ? { low: .62, mid: .5, high: .4 } : stone ? { low: .6, mid: .46, high: .36 } : { low: .7, mid: .52, high: .4 };
  const top = hasHead ? clamp(H * (K[s.headHeight] || K.mid), Math.min(H, 60), low ? 420 : 680) : pil ? H - Math.min(70, H * .12) : H, mt = Math.min(lay, top * (low ? .8 : .62)), deck = lay ? top - mt : hasHead ? top * .8 : top;
  const sunk = !lay ? 0 : low ? Math.min(110, mt * .5) : stone ? mt - 5 : flat ? 0 : Math.min(50, mt * .3), railTop = deck + sunk;
  const ledge = low ? clamp(w * .07, 50, 120) : stone ? clamp(w * .05, 45, 80) : flat ? clamp(w * .04, 30, 70) : soft ? 45 : 30;
  const th = !hasHead ? 0 : Math.min(l * .2, style === 'shelf' ? Math.min(240, l * .12) : style === 'cushion' || style === 'wing' ? 90 : style === 'metal' ? 36 : 50);
  const base = s.bedBase || 'legs', closed = base === 'box' || base === 'drawers' || s.legs === 'none' || s.legs === 'plinth', float = base === 'float' && !closed;
  const rb = closed ? 0 : railTop - Math.min(float ? 220 : low ? 120 : 190, railTop * .55); // 옆틀 아랫면
  const high = s.footboard === 'high' && hasHead && top + 120 <= H, fh = high ? Math.min(H, top + Math.min(280, (H - top) * .55)) : s.footboard && s.footboard !== 'none' ? Math.min(H, railTop + (lay ? Math.min(90, mt * .45) : 60)) : 0, ft = fh ? Math.max(ledge, 40) : ledge;
  const o = base === 'drawers' ? 4 : 0, rr = { r: soft ? 16 : 4, seg: soft ? 2 : 1 };

  // 옆틀과 발치
  if (flat) {
    const ps = Math.min(70, railTop * .4), n = lay ? 1 : clamp(Math.round(w / 150), 3, 14);
    for (let i = 0; i < n; i++) q.box(f, c, lerp(-x, x, i / n) + (i ? 1.5 : 0), lerp(-x, x, (i + 1) / n) - (i < n - 1 ? 1.5 : 0), railTop - ps, railTop, -z + th, z, { r: 5, grain: 2 });
    for (const e of [-1, 1]) q.box(f, shade(c, .92), e < 0 ? -x + 50 : x - 80, e < 0 ? -x + 80 : x - 50, rb, railTop - ps + 2, -z + th + 40, z - 50, { grain: 2 });
    q.box(f, shade(c, .92), -x + 80, x - 80, rb, railTop - ps + 2, z - 80, z - 50, { grain: 0 });
  } else {
    for (const e of [-1, 1]) q.box(f, c, e < 0 ? -x + o : x - ledge, e < 0 ? -x + ledge : x - o, rb, railTop, -z + th, fh ? z - ft : z, { ...rr, grain: 2 });
    if (high) { if (!head(q, { ...s, headTuft: 'plain' }, ['shelf', 'wing'].includes(style) ? 'panel' : style, -x, x, closed ? 0 : rb, rb, top, fh, z - ft, z, -1) && !closed && !float) for (const e of [-1, 1]) leg(q, s, e * (x - 32), z - 32, rb + 20); }
    else q.box(f, c, fh ? -x : -x + ledge - 2, fh ? x : x - ledge + 2, rb, fh || railTop, z - ft, z, { ...rr, grain: 0 });
  }
  if (base === 'drawers' && !flat) for (const e of [-1, 1]) drawers(q, s, e, x, Math.min(45, railTop * .15), railTop - Math.min(34, railTop * .16), -z + th + 30, z - ft - 20, s.bedDrawers || 2);
  if (float) q.box('dark', shade(c, .38), -x + Math.min(150, w * .18), x - Math.min(150, w * .18), 0, rb + 2, -z + th + Math.min(150, l * .1), z - Math.min(170, l * .1), { r: 2 });
  if (closed && !flat && railTop > 90) q.box('dark', shade(c, .45), -x + 6, x - 6, 0, 1.5, -z + th + 6, z - 6, { r: .5 }); // 바닥에 닿는 그늘 선

  // 머리판과 다리
  const posted = hasHead && head(q, s, style, -x, x, closed ? 0 : float ? rb : 0, closed ? 0 : rb, top, H, -z, -z + th, 1);
  if (!closed && !float) { const lw = flat ? 64 : 56, in0 = flat ? 70 : lw / 2 + 2; for (const e of [-1, 1]) { if (!high || flat) leg(q, s, e * (x - in0), z - in0 - (flat ? 0 : 0), rb + 20, lw); if (!posted || flat) leg(q, s, e * (x - in0), -z + th + in0, rb + 20, lw); } }

  // 바닥판이나 갈빗살, 그 위의 매트리스
  const ix = flat ? Math.min(50, w * .04) : ledge + 2;
  if (stone) { const n = w > 1300 ? 2 : 1, sc = s.topColor && s.topColor !== c ? s.topColor : '#d8d0bf'; q.box('dark', '#3a3633', -x + ledge, x - ledge, deck - 12, deck, -z + th, z - ft, { r: 1 }); for (let i = 0; i < n; i++) q.box('plastic', sc, lerp(-x + ledge, x - ledge, i / n) + 3, lerp(-x + ledge, x - ledge, (i + 1) / n) - 3, deck, top, -z + th + 5, z - ft - 4, { r: 6, seg: 2 }); }
  else if (lay) { if (!flat) q.box('dark', '#3a3633', -x + ledge, x - ledge, deck - 12, deck, -z + th, z - ft, { r: 1 }); bedding(q, s, -x + ix, x - ix, deck, top, -z + th + 4, z - (flat ? ix : ft + 2), H - top); }
  else if (!flat) {
    const ys = railTop - Math.min(40, railTop * .2); for (let i = 0; i < 13; i++) { const b = lerp(-z + th + 50, z - ft - 90, i / 12); q.box('wood', '#d9bf94', -x + ledge, x - ledge, ys - 16, ys, b, b + 60, { r: 2, grain: 0 }); }
    if (w > 1250) q.box(SOFT(f) ? 'wood' : f, SOFT(f) ? s.legColor : shade(c, .9), -25, 25, Math.max(rb, ys - 76), ys - 16, -z + th, z - ft, { grain: 2 });
  }
  // 옆 가드
  if (s.bedGuard && s.bedGuard !== 'none' && lay && H - top > 90) {
    const gf = soft ? 'wood' : f, gc = soft ? s.legColor : c, gt = Math.min(H, top + 300), za = -z + th + 50, zb = za + Math.min(l * .45, 900);
    for (const e of s.bedGuard === 'both' ? [-1, 1] : [1]) { const a = e < 0 ? -x + 3 : x - 27; q.box(gf, gc, a, a + 24, gt - 44, gt, za, zb, { r: 4 }); q.box(gf, gc, a, a + 24, (railTop + gt) / 2 - 18, (railTop + gt) / 2 + 18, za + 30, zb - 30, { r: 3 }); for (const b of [za, zb - 40]) q.box(gf, gc, a, a + 24, railTop - 4, gt - 40, b, b + 40, { grain: 1, r: 3 }); }
  }
}

// 모션 베드: 등과 다리 쪽이 꺾여 올라간다
function motionbed(k, s, W, H, D) {
  const flip = LONG(W, D), w = flip ? D : W, l = flip ? W : D, q = local(k, flip, H), x = w / 2, z = l / 2, f = s.finish, c = s.color;
  const want = s.mattress === false ? 0 : MT[s.mattressThick] || 200, mt = Math.min(want, H * .5), tilt = s.bedTilt || 'both', up = tilt !== 'flat' && H > mt + 330 && mt > 0;
  const deck = up ? clamp(H * .36, 150, 340) : H - mt, lh = Math.min(170, deck * .5), x0 = -x + 6, x1 = x - 6;
  q.box(f, c, -x + 18, x - 18, lh, deck, -z + 18, z - 18, { r: 14, seg: 2 });
  for (const e of [-1, 1]) for (const b of [-z + 100, 0, z - 100]) q.rod('metal', s.legColor, [e * (x - 80), 0, b], [e * (x - 80), lh + 4, b], 16, 19, 12);
  if (!mt) return; if (!up) return bedding(q, s, x0, x1, deck, H - (s.pillows === 0 ? 0 : Math.min(60, H * .1)), -z + 4, z - 4, 60);
  const Lh = l * .4; let a = .6; for (let i = 0; i < 4; i++) a = Math.asin(clamp((H - deck - mt * Math.cos(a)) / Lh, 0, .92));
  const zp = -z + Lh * Math.cos(a), seat = l * .16, r = Math.min(40, mt * .3);
  q.slab('fabric', SHEET, x0, x1, 0, mt, -Lh, 6, a, deck, zp, r); // 등
  if (s.pillows !== 0) q.slab('fabric', PILLOW, -Math.min(280, w * .4), Math.min(280, w * .4), mt - 12, mt + 80, -Lh + 50, -Lh + 380, a, deck, zp, 40, .4);
  for (const e of [-1, 1]) q.rod('metal', s.legColor, [e * x * .5, deck - 10, zp - Lh * .15], [e * x * .5, deck + Lh * .62 * Math.sin(a), zp - Lh * .62 * Math.cos(a)], 12, 12, 10);
  q.box('fabric', SHEET, x0, x1, deck, deck + mt, zp - 4, zp + seat + 4, { r, seg: 2 });
  const zs = zp + seat;
  if (tilt === 'both') {
    const b = .3, Lt = l * .19, zk = zs + Lt * Math.cos(b), yk = deck + Lt * Math.sin(b), Lr = z - zk, c2 = Math.atan2(yk - deck - 40, Lr) * .55;
    q.slab('fabric', SHEET, x0, x1, 0, mt, -6, Lt + 6, -b, deck, zs, r); q.slab('fabric', SHEET, x0, x1, 0, mt, -4, Lr / Math.cos(c2) - mt * Math.sin(c2) - 2, c2, yk, zk, r);
    for (const e of [-1, 1]) q.rod('metal', s.legColor, [e * x * .5, deck - 10, zk + 60], [e * x * .5, yk - 4, zk], 12, 12, 10);
  } else q.box('fabric', SHEET, x0, x1, deck, deck + mt, zs - 4, z - 4, { r, seg: 2 });
}

// 2층 침대와 벙커 침대. 사다리는 +x 쪽 긴 면이나 발치에 선다
function bunk(k, s, W, H, D) {
  const flip = LONG(W, D), w = flip ? D : W, l = flip ? W : D, q = local(k, flip, H), x = w / 2, z = l / 2, f = SOFT(s.finish) ? 'wood' : s.finish, c = s.color, loft = s.type === 'loftbed';
  const p = clamp(w * .06, 40, 80), gh = Math.min(330, H * .2), yu = H - gh - Math.min(90, H * .06), rh = Math.min(170, H * .1), rt = Math.min(28, p - 12), xc = x - p / 2, zc = z - p / 2, lad = s.bedLadder || 'right', lw = Math.min(400, l * .24);
  const style = ['panel', 'slat', 'rail'].includes(s.headStyle) ? s.headStyle : 'rail', decks = loft ? [yu] : [clamp(H * .2, 60, 400), yu], ly = decks[0];
  for (const a of [-x, x - p]) for (const b of [-z, z - p]) q.box(f, c, a, a + p, 0, H, b, b + p, { grain: 1, r: 4 });
  decks.forEach((Y, i) => {
    for (const e of [-1, 1]) { q.box(f, c, e * xc - rt / 2, e * xc + rt / 2, Y - rh, Y, -z + p - 2, z - p + 2, { r: 3, grain: 2 }); q.box(f, c, -x + p - 2, x - p + 2, Y - rh, Y, e * zc - rt / 2, e * zc + rt / 2, { r: 3, grain: 0 }); }
    q.box('dark', '#3a3633', -xc + rt / 2, xc - rt / 2, Y - rh * .45 - 10, Y - rh * .45, -zc + rt / 2, zc - rt / 2, { r: 1 });
    if (s.mattress === false) { for (let j = 0; j < 11; j++) { const b = lerp(-zc + 40, zc - 100, j / 10); q.box('wood', '#d9bf94', -xc + rt / 2, xc - rt / 2, Y - rh * .45, Y - rh * .45 + 14, b, b + 60, { r: 2, grain: 0 }); } return; }
    const x0 = -xc + rt / 2 + 3, x1 = xc - rt / 2 - 3, z0 = -zc + rt / 2 + 3, z1 = zc - rt / 2 - 3, y0 = Y - rh * .45, y1 = Y + Math.min(60, gh * .25), dc = s.seatColor && s.seatColor !== c ? s.seatColor : '#dcd8cf';
    q.box('fabric', SHEET, x0, x1, y0, y1, z0, z1, { r: 30, seg: 2, grain: 2 });
    if (s.bedding !== 'bare') q.box('fabric', i && !loft ? shade(dc, .93) : dc, x0 + 2, x1 - 2, Y + 4, y1 + 14, lerp(z0, z1, .3), z1 - 2, { r: 24, seg: 2, grain: 2 });
    if (s.pillows !== 0) q.box('fabric', PILLOW, -Math.min(260, (x1 - x0) * .42), Math.min(260, (x1 - x0) * .42), y1 - 14, y1 + 80, z0 + 40, z0 + Math.min(360, l * .2), { r: 44, seg: 2, puff: .45 });
  });
  // 머리 쪽과 발치의 막음
  for (const e of [-1, 1]) {
    const open = e > 0 && lad === 'end'; infill(q, f, c, style, open ? -x + p + lw + 20 : -x + p - 2, x - p + 2, yu + 8, H - 6, e * zc - rt / 2, e * zc + rt / 2, 10);
    if (!loft) infill(q, f, c, style, -x + p - 2, x - p + 2, ly + 8, Math.min(ly + 360, yu - rh - 120), e * zc - rt / 2, e * zc + rt / 2, 10);
    else q.box(f, c, -x + p - 2, x - p + 2, Math.min(150, H * .1), Math.min(150, H * .1) + Math.min(90, H * .06), e * zc - rt / 2, e * zc + rt / 2, { r: 3 });
  }
  // 위층 옆 가드. 사다리 자리는 비운다
  for (const e of [-1, 1]) {
    const za = e > 0 && lad === 'left' ? -z + p + lw + 50 : -z + p - 2, zb = e > 0 && lad === 'right' ? z - p - lw - 50 : z - p + 2;
    for (const [a, b] of [[H - 50, H - 6], [yu + (H - yu) * .42 - 20, yu + (H - yu) * .42 + 20]]) q.box(f, c, e * xc - rt / 2, e * xc + rt / 2, a, b, za, zb, { r: 3, grain: 2 });
    if (e > 0 && lad !== 'end') q.box(f, c, e * xc - rt / 2, e * xc + rt / 2, yu, H - 6, lad === 'left' ? za : zb - 40, lad === 'left' ? za + 40 : zb, { grain: 1, r: 3 });
  }
  if (loft) q.box(f, c, -xc - rt / 2, -xc + rt / 2, yu * .45 - 45, yu * .45 + 45, -z + p - 2, z - p + 2, { r: 3, grain: 2 }); // 뒤쪽 가새
  // 사다리
  const n = clamp(Math.round(yu / 280), 2, 7), lt = H - gh * .35;
  if (lad === 'end') { const a = -x + p + 14; for (const b of [a, a + lw - 34]) q.box(f, c, b, b + 34, 0, lt, z - 28, z - 1, { grain: 1, r: 3 }); for (let i = 1; i <= n; i++) q.box(f, c, a + 30, a + lw - 30, yu * i / (n + .4) - 17, yu * i / (n + .4) + 17, z - 26, z - 3, { r: 3 }); }
  else { const a = lad === 'left' ? -z + p + 24 : z - p - 24 - lw; for (const b of [a, a + lw - 34]) q.box(f, c, x - 28, x - 1, 0, lt, b, b + 34, { grain: 1, r: 3 }); for (let i = 1; i <= n; i++) q.box(f, c, x - 26, x - 3, yu * i / (n + .4) - 17, yu * i / (n + .4) + 17, a + 30, a + lw - 30, { r: 3 }); }
  // 벙커 아래
  if (loft && s.loftUnder === 'desk') {
    const dh = Math.min(730, (yu - rh) * .62), dd = Math.min(600, w * .62), a = -x + 8;
    q.box(f, c, a, a + dd, dh - 28, dh, -z + p, z - p, { r: 4, grain: 2 });
    const b0 = -z + p + 2, b1 = b0 + Math.min(420, l * .24); q.box(f, c, a + 10, a + dd - 24, 0, dh - 27, b0, b1, { r: 3, grain: 1 });
    for (let i = 0; i < 3; i++) { const u = lerp(8, dh - 34, i / 3), v = lerp(8, dh - 34, (i + 1) / 3); q.box(f, s.frontColor, a + dd - 24, a + dd - 8, u + 3, v - 3, b0 + 2, b1 - 2, { r: 2, grain: 2 }); q.box('dark', shade(c, .4), a + dd - 12, a + dd - 6, v - 22, v - 8, (b0 + b1) / 2 - 50, (b0 + b1) / 2 + 50, { r: 1 }); }
    if (yu - rh - dh > 420) q.box(f, c, a, a + Math.min(220, dd * .4), dh + 340, dh + 362, -z + p, z - p, { r: 3, grain: 2 });
  }
  if (loft && s.loftUnder === 'storage') {
    const top = yu - rh - 20, b0 = -z + p + 2, b1 = b0 + Math.min(l * .5, 1000), n2 = clamp(Math.round((b1 - b0) / 480), 1, 3);
    q.box(f, c, -x + 10, x - 24, 0, top, b0, b1, { r: 3, grain: 1 });
    for (let i = 0; i < n2; i++) { const u = lerp(b0, b1, i / n2) + 3, v = lerp(b0, b1, (i + 1) / n2) - 3; q.box(f, s.frontColor, x - 24, x - 9, 6, top - 4, u, v, { r: 3, grain: 1 }); q.box('metal', '#8e9296', x - 9, x - 3, top * .48 - 70, top * .48 + 70, i % 2 ? u + 26 : v - 34, i % 2 ? u + 34 : v - 26, { r: 2 }); }
  }
}

// 아기 침대: 사방이 살이고 매트리스가 높이 놓인다
function crib(k, s, W, H, D) {
  const flip = LONG(W, D), w = flip ? D : W, l = flip ? W : D, q = local(k, flip, H), x = w / 2, z = l / 2, f = SOFT(s.finish) ? 'wood' : s.finish, c = s.color;
  const p = clamp(w * .06, 24, 50), wheel = s.legs === 'caster' && H > 300, wh = wheel ? 48 : 0, yb = clamp(H * .3, wh, H), my = clamp(H * .45, yb, H), b = Math.min(42, H * .06), xc = x - p / 2, zc = z - p / 2, rt = Math.max(8, p - 14);
  for (const ex of [-1, 1]) for (const ez of [-1, 1]) { q.box(f, c, ex * xc - p / 2, ex * xc + p / 2, wh, H, ez * zc - p / 2, ez * zc + p / 2, { grain: 1, r: 5 }); if (wheel) { q.disc('plastic', '#33353a', ex * xc, 24, ez * zc, 24, 18, 'x', 18); q.rod('metal', '#8c9095', [ex * xc, 24, ez * zc], [ex * xc, wh + 2, ez * zc], 6); } }
  const n = clamp(Math.round((l - p * 2) / 85), 2, 22);
  for (const e of [-1, 1]) {
    q.box(f, c, e * xc - rt / 2, e * xc + rt / 2, H - b - 4, H - 4, -z + p - 2, z - p + 2, { r: 4, grain: 2 }); q.box(f, c, e * xc - rt / 2, e * xc + rt / 2, yb, yb + b, -z + p - 2, z - p + 2, { r: 3, grain: 2 });
    for (let i = 0; i < n; i++) { const a = lerp(-z + p, z - p, (i + .5) / n); q.rod(f, c, [e * xc, yb + b - 2, a], [e * xc, H - b - 2, a], 8, 8, 8); }
    infill(q, f, c, ['panel', 'arch', 'cushion', 'shelf', 'wing'].includes(s.headStyle) ? 'panel' : 'slat', -x + p - 2, x - p + 2, yb, H - 4, e * zc - rt / 2, e * zc + rt / 2);
  }
  q.box('wood', '#d9bf94', -xc, xc, my - 14, my, -zc, zc, { r: 2 });
  if (s.mattress !== false) q.box('fabric', SHEET, -xc + rt / 2 + 3, xc - rt / 2 - 3, my, my + Math.min(90, H * .1), -zc + rt / 2 + 3, zc - rt / 2 - 3, { r: 22, seg: 2 });
  // 아래 선반이나 서랍
  const y0 = wh + Math.min(70, H * .07);
  if (s.bedBase === 'drawers' || s.bedBase === 'box') { q.box(f, c, -xc, xc - 6, y0, yb + 2, -zc, zc, { r: 3 }); drawers(q, s, 1, x - p / 2 + 12, y0 + 6, yb - 4, -zc + 4, zc - 4, s.bedDrawers || 1); }
  else if (yb - y0 > 80) { q.box(f, c, -xc, xc, y0, y0 + 16, -zc, zc, { r: 2, grain: 2 }); for (const e of [-1, 1]) q.box(f, c, e * xc - rt / 2, e * xc + rt / 2, y0 - 6, y0 + 34, -z + p - 2, z - p + 2, { r: 3, grain: 2 }); }
}

// 범퍼 침대: 푹신한 벽 네 면과 바닥 매트
function bumperbed(k, s, W, H, D) {
  const q = local(k, false, H), x = W / 2, z = D / 2, f = s.finish, c = s.color, t = clamp(Math.min(W, D) * .1, 12, 140), r = Math.min(t * .42, H * .3), o = { r, seg: 3 };
  q.box(f, shade(c, .95), -x + t - 6, x - t + 6, 0, Math.min(55, H * .3), -z + t - 6, z - t + 6, { r: 8 });
  const nx = W > 1500 ? 2 : 1, nz = D > 1500 ? 2 : 1;
  for (const e of [-1, 1]) {
    for (let i = 0; i < nz; i++) q.box(f, c, e < 0 ? -x : x - t, e < 0 ? -x + t : x, 0, H, lerp(-z, z, i / nz) + (i ? 1.5 : 0), lerp(-z, z, (i + 1) / nz) - (i < nz - 1 ? 1.5 : 0), o);
    for (let i = 0; i < nx; i++) q.box(f, c, lerp(-x + t, x - t, i / nx) + 1.5, lerp(-x + t, x - t, (i + 1) / nx) - 1.5, 0, H, e < 0 ? -z : z - t, e < 0 ? -z + t : z, o);
  }
}

// 접이식 간이침대. 펼치면 철제 틀 위의 얇은 매트, 접으면 반으로 세운 모양
function foldbed(k, s, W, H, D) {
  const mc = s.legFinish === 'metal' ? s.legColor : '#b9bcc0', f = SOFT(s.finish) ? s.finish : 'fabric', c = s.color, caster = (q, a, b) => q.disc('plastic', '#33353a', a, 24, b, 24, 18, 'x', 18);
  if (s.bedFold === 'folded') { // 얇은 쪽이 두께
    const flip = W < D, w = flip ? D : W, t = flip ? W : D, q = local(k, flip, H), x = w / 2, z = t / 2, r = Math.min(13, t * .05), y0 = Math.min(70, H * .1), g2 = Math.max(4, t * .03);
    for (const e of [-1, 1]) {
      if (s.mattress !== false) q.box(f, c, -x + r * 2 + 4, x - r * 2 - 4, y0, H - r * 3, e < 0 ? -z + r * 2 + 2 : g2, e < 0 ? -g2 : z - r * 2 - 2, { r: Math.min(26, t * .1), seg: 2 });
      for (const a of [-1, 1]) { q.rod('metal', mc, [a * (x - r), 40, e * (z - r)], [a * (x - r), H - r * 3, e * (z - r)], r, r, 10); q.rod('metal', mc, [a * (x - r), H - r * 3, e * (z - r)], [a * (x - r), H - r, 0], r, r, 10); caster(q, a * (x - 26), e * (z - 26)); }
      q.rod('metal', mc, [-x + r, H * .5, e * (z - r)], [x - r, H * .5, e * (z - r)], r * .8, r * .8, 10);
    }
    q.rod('metal', mc, [-x + r, H - r, 0], [x - r, H - r, 0], r, r, 10); return;
  }
  const flip = LONG(W, D), w = flip ? D : W, l = flip ? W : D, q = local(k, flip, H), x = w / 2, z = l / 2, mt = s.mattress === false ? 0 : Math.min(90, H * .3), r = Math.min(13, H * .08), fy = H - mt - r;
  for (const e of [-1, 1]) { q.rod('metal', mc, [e * (x - r), fy, -z + r], [e * (x - r), fy, z - r], r, r, 10); q.rod('metal', mc, [-x + r, fy, e * (z - r)], [x - r, fy, e * (z - r)], r, r, 10); }
  for (const b of [-z + Math.min(120, l * .08), 0, z - Math.min(120, l * .08)]) {
    for (const e of [-1, 1]) q.rod('metal', mc, [e * (x - r - 30), fy, b], [e * (x - r - 30), b ? r : 44, b], r * .9, r * .9, 10);
    if (b) q.rod('metal', mc, [-x + r + 30, r, b], [x - r - 30, r, b], r * .9, r * .9, 10); else for (const e of [-1, 1]) caster(q, e * (x - r - 30), b);
  }
  for (let i = 0; i < 6; i++) { const b = lerp(-z + 80, z - 80, i / 5); q.rod('metal', mc, [-x + r, fy, b], [x - r, fy, b], r * .45, r * .45, 6); }
  if (mt) for (const [a, b] of [[-z + 4, -5], [5, z - 4]]) q.box(f, c, -x + 4, x - 4, H - mt, H, a, b, { r: Math.min(30, mt * .4), seg: 2, grain: 2 });
}

// 야전침대: X자 다리에 천을 당겨 걸었다
function campcot(k, s, W, H, D) {
  const flip = LONG(W, D), w = flip ? D : W, l = flip ? W : D, q = local(k, flip, H), x = w / 2, z = l / 2, r = Math.min(15, H * .12, w * .06), mc = s.legColor, f = SOFT(s.finish) ? s.finish : 'fabric';
  for (const e of [-1, 1]) { q.rod('metal', mc, [e * (x - r), H - r, -z + 4], [e * (x - r), H - r, z - 4], r, r, 12); q.rod('metal', mc, [e * (x - r), r * .8, -z * .8], [e * (x - r), r * .8, z * .8], r * .8, r * .8, 10); q.rod('metal', mc, [-x + r, H - r, e * (z - r * 1.2)], [x - r, H - r, e * (z - r * 1.2)], r * .7, r * .7, 10); }
  q.box(f, s.color, -x + r * .6, x - r * .6, H - r * 1.5, H - r * .6, -z + r * 2.4, z - r * 2.4, { r: 3, grain: 2 });
  for (const e of [-1, 1]) q.box(f, shade(s.color, .9), e < 0 ? -x : x - r * 2, e < 0 ? -x + r * 2 : x, H - r * 2, H, -z + r * 2.4, z - r * 2.4, { r: r * .9, seg: 2 }); // 봉을 감싼 천
  for (const b of [-z * .7, 0, z * .7]) for (const e of [-1, 1]) q.rod('metal', mc, [e * (x - r), r * .8, b + e * r], [-e * (x - r), H - r * 1.6, b + e * r], r * .7, r * .7, 10);
}

// 데이베드: 긴 쪽 뒤에 등판, 양 끝에 팔걸이
function daybed(k, s, W, H, D) {
  const flip = D > W, w = flip ? D : W, d = flip ? W : D, q = local(k, flip, H), qs = local(k, !flip, H), x = w / 2, z = d / 2, f = s.finish, c = s.color, soft = SOFT(f);
  const style = !s.headStyle || s.headStyle === 'none' || s.headboard === false ? 'slat' : ['shelf', 'wing', 'arch'].includes(s.headStyle) ? 'panel' : s.headStyle;
  const top = clamp(H * .5, Math.min(H, 60), 560), mt = s.mattress ? Math.min(MT[s.mattressThick] || 200, top * .55, 220) : 0, deck = top - mt, ah = Math.min(H, top + Math.min(340, (H - top) * .8)), th = Math.min(d * .2, w * .1, style === 'cushion' ? 80 : style === 'metal' ? 36 : 44);
  const base = s.bedBase || 'legs', closed = base === 'box' || base === 'drawers' || s.legs === 'none' || s.legs === 'plinth', railTop = deck + Math.min(40, mt * .25), rb = closed ? 0 : railTop - Math.min(170, railTop * .5);
  const posted = head(q, s, style, -x, x, 0, rb, top, H, -z, -z + th, 1);
  const armPost = [-1, 1].map(e => head(qs, { ...s, headTuft: 'plain' }, style, -z + th, z, 0, rb, top, ah, e < 0 ? -x : x - th, e < 0 ? -x + th : x, -e));
  q.box(f, c, -x + th - 2, x - th + 2, rb, railTop, z - Math.max(30, th * .7), z - (base === 'drawers' ? 4 : 0), { r: soft ? 14 : 4, seg: soft ? 2 : 1, grain: 0 });
  if (closed && !posted) q.box(f, c, -x + th, x - th, rb, railTop, -z + th - 2, -z + th + 28, { r: 3 });
  if (base === 'drawers') { const n = s.bedDrawers || 2, ff = soft ? 'wood' : f, fc = soft ? s.legColor : s.frontColor; for (let i = 0; i < n; i++) { const a = lerp(-x + th, x - th, i / n) + 4, b = lerp(-x + th, x - th, (i + 1) / n) - 4; q.box(ff, fc, a, b, Math.min(40, railTop * .15), railTop - Math.min(30, railTop * .15), z - 18, z - 1.5, { r: 3, grain: 0 }); q.box('dark', shade(c, .4), (a + b) / 2 - 60, (a + b) / 2 + 60, railTop - Math.min(30, railTop * .15) - 22, railTop - Math.min(30, railTop * .15) - 6, z - 6, z, { r: 2 }); } }
  if (!closed) for (const e of [-1, 1]) { if (!armPost[e < 0 ? 0 : 1]) leg(q, s, e * (x - 30), z - 30, rb + 20); if (!posted) leg(q, s, e * (x - 30), -z + 30, rb + 20); }
  q.box('dark', '#3a3633', -x + th, x - th, deck - 12, deck, -z + th, z - 30, { r: 1 });
  if (!mt) { for (let i = 0; i < 11; i++) { const a = lerp(-x + th + 40, x - th - 100, i / 10); q.box('wood', '#d9bf94', a, a + 60, deck - 2, deck + 14, -z + th, z - 30, { r: 2, grain: 2 }); } return; }
  const dc = s.seatColor && s.seatColor !== c ? s.seatColor : '#dcd8cf', x0 = -x + th + 3, x1 = x - th - 3, z0 = -z + th + 3;
  q.box('fabric', SHEET, x0, x1, deck, top - 4, z0, z - 4, { r: Math.min(40, mt * .3), seg: 2 });
  if (s.bedding !== 'bare') q.box('fabric', dc, x0 - 2, x1 + 2, deck + mt * .35, top + 6, z0 - 2, z - 1, { r: 34, seg: 2 });
  const n = s.pillows === undefined ? 3 : s.pillows, ch = Math.min(H - top - 10, 340);
  if (ch > 60) for (let i = 0; i < n; i++) q.cush('fabric', i % 2 ? shade(dc, .8) : PILLOW, lerp(x0, x1, i / n) + 14, lerp(x0, x1, (i + 1) / n) - 14, top + 2, top + ch, z0 + 6, z0 + Math.min(150, d * .2), 44, .4, n > 3 ? 1 : 2);
}

// 머리판만. 얇은 쪽이 두께
function bedhead(k, s, W, H, D) {
  const f = s.finish, c = s.color;
  if (H <= Math.min(W, D)) return k.box(f, c, -W / 2, W / 2, -H / 2, H / 2, -D / 2, D / 2, { r: Math.min(10, H / 3), seg: 2 });
  const flip = W < D, w = flip ? D : W, t = flip ? W : D, q = local(k, flip, H), style = !s.headStyle || s.headStyle === 'none' ? 'panel' : s.headStyle === 'wing' && t < 150 ? 'cushion' : s.headStyle;
  head(q, s, style, -w / 2, w / 2, 0, 0, H * .42, H, -t / 2, style === 'wing' ? -t / 2 + Math.min(90, t * .4) : t / 2, 1);
}

// 토퍼와 접이식 매트리스. 말았으면 긴 쪽이 축인 원통, 접었으면 얇은 쪽으로 세 겹
function topper(k, s, W, H, D) {
  const S = [W, H, D], c = s.color, f = SOFT(s.finish) ? s.finish : 'fabric', thin = S.indexOf(Math.min(...S)), long = S.indexOf(Math.max(...S));
  const box = (col, lo, hi, o) => k.box(f, col, lo[0], hi[0], lo[1], hi[1], lo[2], hi[2], o);
  if (s.bedFold === 'rolled' && Math.min(...S) > 40) {
    const axis = 'xyz'[long], L = S[long], r = Math.min(...S.filter((v, i) => i !== long)) / 2, e = shade(c, .86);
    k.disc(f, c, 0, 0, 0, r - 3, L - 8, axis, 40); [[.78, 6, e], [.56, 4, c], [.34, 2, e], [.12, 0, c]].forEach(([m, d, col]) => k.disc(f, col, 0, 0, 0, r * m, L - d, axis, 32)); // 끝에서 보이는 말린 결
    for (const u of [-.27, .27]) { const p = [0, 0, 0]; p[long] = u * L; k.disc('fabric', '#39424f', p[0], p[1], p[2], r, Math.min(34, L * .05), axis, 40); }
    return;
  }
  const n = s.bedFold === 'folded' ? 3 : 1, T = S[thin], r = Math.min(34, T / n * .4);
  for (let i = 0; i < n; i++) { const lo = S.map(v => -v / 2), hi = S.map(v => v / 2); lo[thin] = lerp(-T / 2, T / 2, i / n) + (i ? 2 : 0); hi[thin] = lerp(-T / 2, T / 2, (i + 1) / n) - (i < n - 1 ? 2 : 0); box(i % 2 ? shade(c, .95) : c, lo, hi, { r, seg: 2 }); }
  if (n === 1 && T > 30) { // 누빔 줄
    const a = [0, 1, 2].filter(i => i !== thin), u = a[0] === long ? a[0] : a[1], v = a[0] === long ? a[1] : a[0], m = clamp(Math.round(S[u] / 330), 2, 8);
    for (let i = 1; i < m; i++) for (const e of [-1, 1]) { const lo = [0, 0, 0], hi = [0, 0, 0], p = lerp(-S[u] / 2, S[u] / 2, i / m); lo[u] = p - 4; hi[u] = p + 4; lo[v] = -S[v] / 2 + r; hi[v] = S[v] / 2 - r; lo[thin] = e < 0 ? -T / 2 : T / 2 - 1.2; hi[thin] = e < 0 ? -T / 2 + 1.2 : T / 2; box(shade(c, .88), lo, hi, { r: .5 }); }
  }
}

g.FurnModel.family({ kind: { lowbed: 'bed', platformbed: 'bed', stonebed: 'bed', loftbed: 'bunk' }, make: {
  bed, motionbed, bunk, crib, bumperbed, foldbed, campcot, daybed, bedhead, topper,
  mattress(k, s, W, H, D) { // 가장 얇은 변이 두께
    const x = W / 2, y = H / 2, z = D / 2, m = Math.min(W, H, D), r = Math.min(60, m * .3); k.box('fabric', s.color, -x, x, -y, y, -z, z, { r, seg: 3 });
    const e = shade(s.color, .72), a = [x, y, z].indexOf(m / 2), F = [x, y, z], ring = v => { const [u, w] = [0, 1, 2].filter(i => i !== a), c = r * .9, P = []; for (const [p, q] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) { const t = [[p * F[u], q * (F[w] - c)], [p * (F[u] - c * .3), q * (F[w] - c * .3)], [p * (F[u] - c), q * F[w]]]; for (const i of p * q > 0 ? [0, 1, 2] : [2, 1, 0]) { const o = [0, 0, 0]; o[u] = t[i][0] * .999; o[w] = t[i][1] * .999; o[a] = v; P.push(o); } } k.tube('fabric', e, P, 5, { closed: true, n: 90, tension: .1 }); }; ring(m / 2 - r * .75); ring(-m / 2 + r * .75);
  },
} });
})(typeof window === 'undefined' ? globalThis : window);
