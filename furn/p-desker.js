// 제품 전용 모형: 데스커 책상과 이케아 미케. 제품 목록과 알아보는 이름은 shapes/p-desker.js에 있다.
// models의 함수는 (k, s, W, H, D)를 받는다. k는 조각을 모으는 통(furnmodel.js의 kit), s는 빈 곳까지 채운 생김새, W, H, D는 바깥 가로, 높이, 세로(mm).
// 좌표는 x 가로, y 위, z 앞이고 원점은 상자 가운데다. 통이 모든 꼭짓점을 바깥 치수 안으로 누르므로 판정한 크기를 넘지 않는다. 로고와 상표는 그리지 않는다.
(function (g) {
const { clamp, lerp, shade, HOLD, EDGE, front, legs, legSize } = g.FurnModel.lib, PI = Math.PI;
const UNSET = '#efede7', UNSET_LEG = '#d7d9dc'; // shapes/table.js가 책상에 채우는 기본색. 이 색이면 기록에 색이 없던 것으로 보고 제품의 흔한 색을 쓴다

// 모서리를 둥글린 판. 위에서 본 모양을 y0~y1로 세운다. holes: [가운데 x, 가운데 z, 가로 반, 세로 반] 알약 모양 구멍, notch: [가로 반, 깊이] 뒤쪽 가운데를 얕게 판 배선 홈
function slab(k, finish, color, x0, x1, y0, y1, z0, z1, R, o = {}) {
  const T = g.THREE, w = x1 - x0, d = z1 - z0; if (!(w > 1 && d > 1 && y1 - y0 > .4)) return; R = clamp(R, .5, Math.min(w, d) / 2.02);
  const sh = new T.Shape(), a = -z1, b = -z0; // 모양의 y는 -z
  sh.moveTo(x0 + R, a); sh.lineTo(x1 - R, a); sh.absarc(x1 - R, a + R, R, -PI / 2, 0, false); sh.lineTo(x1, b - R); sh.absarc(x1 - R, b - R, R, 0, PI / 2, false); if (o.notch && o.notch[0] + o.notch[1] < x1 - R - 4 && o.notch[1] < d / 3) { const [nw, nd] = o.notch; sh.lineTo(nw + nd * 1.6, b); sh.lineTo(nw, b - nd); sh.lineTo(-nw, b - nd); sh.lineTo(-nw - nd * 1.6, b); } sh.lineTo(x0 + R, b); sh.absarc(x0 + R, b - R, R, PI / 2, PI, false); sh.lineTo(x0, a + R); sh.absarc(x0 + R, a + R, R, PI, PI * 1.5, false);
  for (const [cx, cz, rx, rz] of o.holes || []) { if (cx - rx < x0 + 4 || cx + rx > x1 - 4 || cz - rz < z0 + 4 || cz + rz > z1 - 4) continue; const r = Math.min(rx, rz), e = rx - r, f = rz - r, p = new T.Path(); p.absarc(cx + e, -cz + f, r, 0, PI / 2, false); p.absarc(cx - e, -cz + f, r, PI / 2, PI, false); p.absarc(cx - e, -cz - f, r, PI, PI * 1.5, false); p.absarc(cx + e, -cz - f, r, PI * 1.5, PI * 2, false); sh.holes.push(p); }
  const q = new T.ExtrudeGeometry(sh, { depth: y1 - y0, bevelEnabled: false, curveSegments: o.seg || 5 }); q.rotateX(-PI / 2); q.translate(0, y0, 0); k.add(finish, color, q, { grain: 0, ...o });
}
// 상판: 옆면에 띠(edge)를 두르고 위아래는 판 색. 돌려주는 값은 상판 아랫면 높이
function top(k, s, x, z, yt, tt, R, color, edge, holes, notch) {
  const yu = yt - tt, f = s.topFinish, o = { holes, notch };
  if (edge && edge !== color) { slab(k, 'wood', edge, -x, x, yu + 1, yt - 1, -z, z, R, o); slab(k, f, color, -x + 2.5, x - 2.5, yt - 3, yt, -z + 2.5, z - 2.5, R, o); slab(k, f, color, -x + 2.5, x - 2.5, yu, yu + 3, -z + 2.5, z - 2.5, R, o); }
  else slab(k, f, color, -x, x, yu, yt, -z, z, R, o);
  return yu;
}
// 바닥 높이 조절 발
const glide = (k, x, y, z, r) => { k.disc('plastic', '#2c2d30', x, y + 3, z, r, 6, 'y', 16); k.disc('metal', '#9a9ea3', x, y + 8, z, r * .45, 6, 'y', 10); };

// ---- 데스커 책상(베이직, 하부가림판, 컴퓨터데스크): 옆면에 합판 단면이 보이는 얇은 상판, 귀퉁이에 꼭 맞춘 가는 각관 다리 넷, 다리 머리의 귀받침
// computer면 상판 뒤쪽 가운데의 얕은 배선 홈과 그 아래 배선 받이, 뒷다리의 선 고리를 더한다. 하부 가림판은 기록에 screen이 있을 때만 그린다
function desk(k, s, W, H, D, computer) {
  const x = W / 2, y = H / 2, z = D / 2, un = s.color === UNSET, color = un ? '#f1efea' : s.topColor, edge = s.edgeColor || (un ? '#c79a66' : null), lc = s.legColor === UNSET_LEG || (un && s.legColor === UNSET) ? '#f0f0ee' : s.legColor, lf = s.legFinish === 'metal' ? 'paint' : s.legFinish;
  const tt = clamp(s.topThick || 24, 8, H * .3), nw = W * .17, nd = Math.min(30, D * .045), yu = top(k, s, x, z, y, tt, Math.min(5, tt * .3), color, edge, null, computer ? [nw, nd] : null), lw = clamp(Math.min(W, D) * .042, 14, 30), fh = Math.min(9, H * .04), lx = x - lw, lz = z - lw;
  for (const ex of [-1, 1]) for (const ez of [-1, 1]) { // 각관 다리와 조절 발. 상판 모서리에 꼭 맞는다
    const a = ex < 0 ? -x : lx, c = ez < 0 ? -z : lz, bl = Math.min(150, W * .1), bh = Math.min(46, H * .07);
    k.box(lf, lc, a, a + lw, -y + fh, yu, c, c + lw, { r: Math.min(3, lw * .12), seg: 2, grain: 1 });
    k.disc('plastic', '#2c2d30', a + lw / 2, -y + fh / 2, c + lw / 2, lw * .4, fh, 'y', 14);
    // 귀받침: 다리 머리에서 상판 밑으로 뻗으며 얇아지는 쇠판. 앞뒤 방향과 좌우 방향에 하나씩
    for (let i = 0; i < 9; i++) { const p = i / 9, q = (i + 1) / 9 + .01, h = bh * Math.pow(1 - p, 1.7) + 4;
      k.box(lf, lc, a + lw * .3, a + lw * .7, yu - h, yu, ez < 0 ? c + lw + bl * p : c - bl * q, ez < 0 ? c + lw + bl * q : c - bl * p, { r: 1, ao: () => .9 });
      k.box(lf, lc, ex < 0 ? a + lw + bl * p : a - bl * q, ex < 0 ? a + lw + bl * q : a - bl * p, yu - h, yu, c + lw * .3, c + lw * .7, { r: 1, ao: () => .9 }); }
  }
  for (const e of [-1, 1]) k.box(lf, shade(lc, .96), -lx + 40, lx - 40, yu - Math.min(14, H * .02), yu, e * (lz - 26) - 9, e * (lz - 26) + 9, { r: 1, ao: () => .78 }); // 상판 밑 보강대. 안쪽에 숨어 거의 보이지 않는다
  if (computer && H > 300) { // 배선 받이: 홈 아래에 걸린 접은 철판. 뒤판에 창이 있고 앞으로 둥글게 말려 올라온다
    const tw = Math.min(nw * 1.25, lx - 40), th = Math.min(84, (yu + y) * .13), zb = -z + nd + 4, td = Math.min(120, D * .17), ww = tw * .3, t = 2.5;
    for (const e of [-1, 1]) k.box(lf, lc, e < 0 ? -tw : ww, e < 0 ? -ww : tw, yu - th, yu, zb, zb + t, { r: 1 }); k.box(lf, lc, -ww, ww, yu - th, yu - th * .55, zb, zb + t, { r: 1 }); k.box(lf, lc, -ww, ww, yu - th * .12, yu, zb, zb + t, { r: 1 });
    k.strip(lf, lc, [[zb, yu - th + 6], [zb + 3, yu - th - 2], [zb + 12, yu - th - 6], [zb + td - 14, yu - th - 6], [zb + td - 3, yu - th - 1], [zb + td, yu - th + 12], [zb + td, yu - th + 22]], -tw, tw, t, { n: 24, tension: .3, grain: 0 });
    for (const py of [.28, .62]) k.box('plastic', shade(lc, .97), x - lw - 3, x + 0, lerp(-y, yu, py) - 14, lerp(-y, yu, py) + 14, -z, -z + lw + 4, { r: 2 }); // 뒷다리의 선 고리
  }
  // 하부 가림판: 뒷다리 사이에 거는 철판
  if (/^#/.test(s.screen || '') && H > 300) {
    const sc = s.screen === '#d9d6d2' ? lc : s.screen, h = Math.min(330, (yu + y) * .46), zp = -z + lw * .5, a = yu - Math.min(34, h * .12);
    k.box(lf, sc, -lx + 1, lx - 1, a - h, a, zp - 1.5, zp + 1.5, { r: 1, ao: (px, py) => lerp(.86, 1, clamp((a - py) / h, 0, 1)) });
    k.box(lf, sc, -lx + 1, lx - 1, a - h, a - h + 3, zp, zp + 16, { r: 1 }); k.box(lf, sc, -lx + 1, lx - 1, a - 3, a, zp, zp + 12, { r: 1 });
    for (const e of [-1, 1]) for (const py of [a - 26, a - h + 26]) k.disc('metal', '#8f9398', e * (lx - 12), py, zp - 2, 4.5, 2.5, 'z', 10);
  }
}
const computer = (k, s, W, H, D) => desk(k, s, W, H, D, true);

// ---- 데스커 모션데스크: 위가 굵고 아래로 가늘어지는 세 단 기둥 둘, 긴 발, 상판 밑 보와 제어함, 앞 오른쪽 조작판, 상판 뒤쪽 가운데의 얕은 배선 홈과 그 아래 배선 받이
function motion(k, s, W, H, D) {
  const x = W / 2, y = H / 2, z = D / 2, un = s.color === UNSET, color = un ? '#f1efea' : s.topColor, edge = s.edgeColor || (un ? '#c79a66' : null), lc = s.legColor === UNSET_LEG || (un && s.legColor === UNSET) ? '#ececea' : s.legColor, lf = s.legFinish === 'metal' ? 'paint' : s.legFinish, dk = '#2b2c30';
  const tt = clamp(s.topThick || 25, 8, H * .3), yu = top(k, s, x, z, y, tt, Math.min(5, tt * .3), color, edge, null, [W * .2, Math.min(28, D * .04)]);
  const cw = clamp(W * .045, 28, 60), cd = clamp(D * .13, 40, 90), cx = x - clamp(W * .075, 40, 110) - cw / 2, fh = clamp(H * .035, 8, 26), fl = Math.min(D - 30, Math.max(D * .9, 500)), fw = cw + 18, bh = clamp(H * .03, 6, 22), y0 = -y + 8, ytop = yu - bh, Lh = ytop - (y0 + fh);
  for (const e of [-1, 1]) {
    const px = e * cx;
    // 발: 앞뒤로 긴 납작한 쇠
    slab(k, lf, lc, px - fw / 2, px + fw / 2, y0, y0 + fh, -fl / 2, fl / 2, Math.min(14, fw * .3)); for (const pz of [-fl / 2 + 34, fl / 2 - 34]) glide(k, px, -y, pz, Math.min(18, fw * .3));
    // 기둥: 상판 쪽이 가장 굵고 아래로 갈수록 가늘다. 높이를 올리면 가운데 단이 드러난다
    const t0 = Math.min(Lh * .3, 230), b0 = Math.min(Lh - t0, 470), stage = (a, b, i) => b - a > 1 && k.box(lf, i ? shade(lc, 1 + i * .04) : lc, px - cw / 2 + i * 5, px + cw / 2 - i * 5, a, b, -cd / 2 + i * 5, cd / 2 - i * 5, { r: 3, seg: 2, grain: 1 });
    stage(ytop - t0, ytop, 0); stage(y0 + fh + b0, ytop - t0 + 1, 1); stage(y0 + fh - 1, y0 + fh + b0 + 1, 2);
    k.box(lf, lc, px - fw / 2 + 4, px + fw / 2 - 4, y0 + fh - 1, y0 + fh + Math.min(12, fh * .6), -cd * .8, cd * .8, { r: 3 }); // 발 가운데 도드라진 기둥 자리
    // 기둥 머리의 상판 받침과 모터 통
    const bl = Math.min(D * .8, D - 60) / 2; k.box(lf, lc, px - cw / 2 - 12, px + cw / 2 + 12, ytop, yu, -bl, bl, { r: 3, ao: () => .88 });
    k.box(lf, shade(lc, .94), px - e * (cw / 2 + 4) - (e > 0 ? Math.min(150, W * .12) : 0), px - e * (cw / 2 + 4) + (e < 0 ? Math.min(150, W * .12) : 0), ytop - Math.min(64, Lh * .1), ytop, -cd * .42, cd * .42, { r: 5, seg: 2 });
  }
  // 두 기둥을 잇는 보 두 줄, 가운데 제어함, 뒤쪽 배선 받이
  const bz = Math.min(cd * .5 + 22, z - 40), bhh = Math.min(34, Lh * .06);
  for (const e of [-1, 1]) k.box(lf, lc, -cx, cx, yu - bhh, yu, e * bz - 11, e * bz + 11, { r: 2, ao: () => .86 });
  k.box('plastic', dk, -Math.min(140, W * .12), Math.min(140, W * .12), yu - Math.min(34, Lh * .05), yu, -bz + 14, bz - 14, { r: 4, seg: 2 });
  const tw = Math.min(cx - cw, W * .2), tz0 = -z + Math.min(40, D * .07), tz1 = Math.min(-bz - 16, tz0 + 110), th = Math.min(62, Lh * .1);
  if (tz1 - tz0 > 30) k.box('fabric', '#4d4f54', -tw, tw, yu - th, yu - 2, tz0, tz1, { r: 6, seg: 2 }); // 펠트로 싼 배선 받이
  // 조작판: 앞 오른쪽 상판 밑. 화살표 단추 둘과 기억 단추들, 작은 표시창
  const pw = Math.min(150, W * .13), px0 = x - Math.min(200, W * .16) - pw, ph = Math.min(22, Lh * .04), pz = z - 3;
  k.box('plastic', dk, px0, px0 + pw, yu - ph, yu, pz - Math.min(52, D * .1), pz, { r: 3, seg: 2 });
  k.box('screen', '#0c1116', px0 + pw * .06, px0 + pw * .34, yu - ph + 4, yu - 4, pz - .4, pz + .5, { r: 1 });
  for (let i = 0; i < 5; i++) k.box('plastic', i < 2 ? '#d9dadc' : '#6f7277', px0 + pw * (.42 + i * .112), px0 + pw * (.42 + i * .112) + pw * .08, yu - ph * .68, yu - ph * .32, pz - .4, pz + .6, { r: 1.5 });
}

// ---- 이케아 미케: 상판 바로 밑 넓은 서랍, 한쪽은 작은 서랍과 문이 달린 수납장(좁은 것은 통판 다리), 반대쪽은 옆판 밑으로 내려오는 ㄷ자 철제 다리, 뒤쪽 배선 구멍
function micke(k, s, W, H, D) {
  const x = W / 2, y = H / 2, z = D / 2, c = s.color === UNSET ? '#f4f3ef' : s.color, fc = s.frontColor === UNSET ? c : s.frontColor, f = s.finish, lc = s.legColor === UNSET_LEG || s.legColor === UNSET ? c : s.legColor, dark = shade(c, .42), m = s.right && !s.left ? -1 : 1; // m = -1이면 수납장이 오른쪽
  const t = Math.min(18, W * .03), tt = Math.min(20, H * .05), band = clamp(H * .165, 30, 130), yb = y - band, cab = W >= 900 ? clamp(W * .335, 250, 352) : 0, zf = z - 2, g0 = 2.5;
  const X = (a, b) => m > 0 ? [a, b] : [-b, -a], B = (fin, col, a, b, y0, y1, z0, z1, o) => { const [p, q] = X(a, b); k.box(fin, col, p, q, y0, y1, z0, z1, o); };
  // 상판. 뒤쪽에 전선 구멍과 테
  const hx = m * (cab ? x * .17 : x - Math.min(75, W * .12)), hz = -z + Math.min(62, D * .13), hr = Math.min(28, D * .06);
  slab(k, f, c, -x, x, y - tt, y, -z, z, 2, { holes: [[hx, hz, hr, hr]], seg: 8 });
  if (hr > 8) { const T = g.THREE, ring = new T.CylinderGeometry(hr + 5, hr + 5, 2.4, 28, 1, true), lip = new T.RingGeometry(hr - 1, hr + 5, 28), wall = new T.CylinderGeometry(hr - 1, hr - 1, tt + 6, 28, 1, true); lip.rotateX(-PI / 2); lip.translate(hx, y - .1, hz); wall.translate(hx, y - tt / 2 - 3, hz); ring.dispose(); k.add('plastic', shade(c, .97), lip); k.add('plastic', shade(c, .8), wall); }
  // 수납장 쪽 옆판(바닥까지), 반대쪽 짧은 옆판, 뒤판
  B(f, c, -x, -x + t, -y, y - tt, -z, z, { grain: 1, r: 1.5 });
  B(f, c, x - t, x, yb - Math.min(16, band * .14), y - tt, -z, z, { r: 1.5 });
  const back = Math.min(band + 70, H * .3); k.box(f, c, -x + t, x - t, y - tt - back, y - tt, -z + 1, -z + Math.min(14, D * .04), { r: 1, ao: () => .9 });
  // 서랍 앞판 하나. 옆판 사이에 들어가 있고 둘레 틈이 어둡게 보인다
  const drawer = (a, b, y0, y1) => { B('dark', dark, a, b, y0, y1, zf - 22, zf - 15, { r: .5 }); B(f, fc, a + g0, b - g0, y0 + g0, y1 - g0, zf - 16, zf, { r: 1.5 }); };
  let dl = -x + t; // 넓은 서랍의 왼쪽 끝
  if (cab) {
    const a = -x + t, b = -x + cab - t, floor = -y + Math.min(14, H * .02), slot = Math.min(22, H * .03), ys = yb - slot;
    B(f, c, b, b + t, -y, y - tt, -z, z, { grain: 1, r: 1.5 }); // 안쪽 옆판
    B(f, c, a, b, -y, floor, -z + 4, zf, { r: 1 }); B(f, c, a, b, -y, y - tt, -z + 2, -z + 8, { r: .5, ao: () => .7 }); // 밑판과 뒤판
    B(f, c, a, b, ys - 14, ys, -z + 8, zf - 16, { r: 1, ao: (px, py, pz) => lerp(.55, .95, clamp((pz + z) / D, 0, 1)) }); // 문 위 손 넣는 틈의 바닥
    B('dark', shade(c, .6), a, b, ys, yb, -z + 8, -z + 10, { r: .5 });
    drawer(a, b, yb, y - tt); // 작은 서랍
    B('dark', dark, a, b, floor, ys, zf - 22, zf - 15, { r: .5 }); B(f, fc, a + g0, b - g0, floor + g0, ys, zf - 16, zf, { r: 1.5, grain: 1 }); // 문
    for (const e of [.16, .84]) B('metal', '#a9adb1', m > 0 ? a + 1 : b - 5, m > 0 ? a + 5 : b - 1, lerp(floor, ys, e) - 18, lerp(floor, ys, e) + 18, zf - 40, zf - 17, { r: 1 }); // 경첩
    for (const e of [0, 1]) { const [p] = X(b + t, b + t + 1.2); k.disc('dark', '#55575b', m > 0 ? p + .2 : -p - .2 + 0, yb - 34 - e * 16, z - D * .3, 2.2, 1.2, 'x', 8); } // 선반 높이를 바꾸는 구멍
    dl = b + t;
    if (W > 1250) { // 넓은 것(142)은 반대쪽에도 서랍 칸이 하나 더 있다
      const q = x - t - Math.min(cab - t * 2, W * .24); B(f, c, q - t, q, yb, y - tt, -z + 12, zf, { r: 1 }); drawer(dl, q - t, yb, y - tt); drawer(q, x - t, yb, y - tt); dl = null;
    }
  }
  if (dl !== null) drawer(dl, x - t, yb, y - tt);
  B(f, shade(c, .97), cab ? -x + cab : -x + t, x - t, yb - 1, yb + 5, -z + 12, zf - 20, { r: .5, ao: () => .8 }); // 서랍 밑판
  // ㄷ자 철제 다리: 짧은 옆판 안쪽에 붙어 바닥까지 내려온다. 납작한 각관이고 아래 모서리가 둥글다
  const lt = clamp(W * .016, 8, 17), lw = clamp(D * .05, 14, 26), px = m * (x - t * .5 - lt * .1), z0 = -z + Math.min(26, D * .05), z1 = z - Math.min(34, D * .07), top0 = yb - Math.min(10, band * .1), r = Math.min(46, (z1 - z0) * .2, (top0 + y) * .3);
  if (top0 + y > 40 && z1 - z0 > 60) { // 곧은 곳에 점을 촘촘히 두어 굽은 곳만 둥글게 한다
    const a = z1 - lw / 2, b = z0 + lw / 2, fl = -y + lw / 2, up = top0 + Math.min(40, band * .4), pts = [], line = (p, q, n) => { for (let i = 0; i <= n; i++) pts.push([lerp(p[0], q[0], i / n), lerp(p[1], q[1], i / n)]); };
    line([a, up], [a, fl + r], 8); for (let i = 1; i < 6; i++) pts.push([a - r + Math.cos(i / 6 * PI / 2) * r, fl + r - Math.sin(i / 6 * PI / 2) * r]); line([a - r, fl], [b + r, fl], 8); for (let i = 1; i < 6; i++) pts.push([b + r - Math.sin(i / 6 * PI / 2) * r, fl + r - Math.cos(i / 6 * PI / 2) * r]); line([b, fl + r], [b, up], 8);
    k.strip(lf(s), lc, pts, px - lt / 2, px + lt / 2, lw, { n: 90, grain: 1 });
  }
}
const lf = s => s.legFinish === 'metal' ? 'paint' : s.legFinish === 'wood' ? 'paint' : s.legFinish;

g.FurnModel.family({ models: {
  'desker-desk-1200': desk, 'desker-desk-1400': desk, 'desker-desk-1600': desk, 'desker-desk-1800': desk,
  'desker-computer': computer,
  'desker-motion': motion,
  'ikea-micke': micke,
} });
})(typeof window === 'undefined' ? globalThis : window);
