// 제품 전용 모형: 이케아 소파. 제품 목록과 알아보는 이름은 shapes/p-sofas.js에 있다.
// models의 함수는 (k, s, W, H, D)를 받는다. k는 조각을 모으는 통(furnmodel.js의 kit), s는 빈 곳까지 채운 생김새, W, H, D는 바깥 가로, 높이, 세로(mm).
// 좌표는 x 가로, y 위, z 앞이고 원점은 상자 가운데다. 통이 모든 꼭짓점을 바깥 치수 안으로 누르므로 판정한 크기를 넘지 않는다. 로고와 상표는 그리지 않는다.
// 비율은 이케아 제품 페이지의 사진과 치수 그림을 눈으로 보고 잡았다. 어떤 크기가 들어와도 그 비율로 늘이고 줄인다.
(function (g) {
const { clamp, lerp, shade } = g.FurnModel.lib, PI = Math.PI;
// 기록에 색이 없으면 shapes/sofa.js가 회색 천으로 채운다. 그때는 그 제품의 흔한 색과 재질을 쓴다
const tone = (s, color, finish) => s.color === '#a9a59c' && s.finish === 'fabric' ? [finish, color] : [s.finish, s.color];
// 뒤로 눕히기. (py, pz)를 축으로 윗부분이 뒤로 간다
const lean = (q, a, py, pz) => { if (a) { q.translate(0, -py, -pz); q.rotateX(-a); q.translate(0, py, pz); } return q; };
// 누빈 면. 칸마다 볼록하고 칸 사이는 박음질로 눌려 있다. up이면 윗면(a는 z), 아니면 앞면(a는 y). at은 면의 자리, amp는 볼록한 높이
function quilt(k, f, c, x0, x1, a0, a1, at, amp, cols, rows, up, tilt, py, pz) {
  const T = g.THREE, nx = cols * 4, na = rows * 4, P = [], I = [], B = [];
  for (let j = 0; j <= na; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / na, h = Math.sqrt(Math.abs(Math.sin(PI * cols * u) * Math.sin(PI * rows * v))), X = lerp(x0, x1, u), A = lerp(a0, a1, v), Z = at + amp * h; up ? P.push(X, Z, A) : P.push(X, A, Z); B.push(.6 + .4 * h); }
  for (let j = 0; j < na; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, d = a + nx + 1, e = d + 1; up ? I.push(a, e, b, a, d, e) : I.push(a, b, e, a, e, d); }
  const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setIndex(I); q.computeVertexNormals(); lean(q, tilt, py, pz); let n = 0; k.add(f, c, q, { ao: () => B[n++], grain: 0 });
}
// 세워 둔 등 쿠션. 가운데가 볼록하고 뒤로 조금 누웠다. cx 가운데, w 가로, y0 바닥, h 높이, z0 뒷면, t 두께
function pillow(k, f, c, cx, w, y0, h, z0, t, tilt, r, seg, puff) {
  if (w < 20 || h < 20 || t < 8) return; const q = k.round(-w / 2, w / 2, -t / 2, t / 2, -h / 2, h / 2, r, seg, puff); q.rotateX(-PI / 2); q.translate(cx, y0 + h / 2, z0 + t / 2); lean(q, tilt, y0, z0 + t / 2); q.computeVertexNormals(); k.add(f, c, q, { grain: 0 });
}
// 바닥에 닿는 작은 검은 발
const feet = (k, xs, zs, y0, y1, w = 22) => { for (const px of xs) for (const pz of zs) k.box('plastic', '#1f1f21', px - w, px + w, y0, y1, pz - w, pz + w, { r: 3 }); };

g.FurnModel.family({ models: {
  // 란스크로나: 각지고 얇은 팔걸이, 바둑판처럼 누빈 등 쿠션과 좌판, 가는 금속 다리 넷. 팔걸이 옆과 등 뒤에 세로 박음질
  'ikea-landskrona'(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, [f, c] = tone(s, '#b7713f', 'leather'), dk = shade(c, .72), n = W < 1150 ? 1 : 2;
    const lh = Math.min(150, H * .19), base = -y + lh, at = clamp(W * .06, 50, 120), armTop = -y + H * .82, seatTop = -y + H * .565, fr = base + Math.min(130, H * .17), bt = clamp(D * .13, 50, 120), L = -x + at, R = x - at, sw = (R - L) / n, e0 = 1.6;
    k.box(f, shade(c, .9), L - 4, R + 4, base, fr, -z + bt - 6, z - 16, { r: 8, seg: 2 }); // 좌판 아래 틀
    k.box(f, c, -x + e0, x - e0, base, -y + H * .9, -z + e0, -z + bt, { r: 16, seg: 2 }); // 등판
    for (const e of [-1, 1]) {
      k.box(f, c, e < 0 ? -x + e0 : R, e < 0 ? L : x - e0, base, armTop, -z + e0, z - 3, { r: 16, seg: 3 });
      for (const t of [.27, .5, .73]) { const pz = lerp(-z, z, t); k.box(f, dk, e < 0 ? -x : x - e0 - .5, e < 0 ? -x + e0 + .5 : x, base + 10, armTop - 18, pz - 1.6, pz + 1.6, { r: .4 }); } // 옆면 박음질
    }
    const m = Math.max(2, Math.round(W / 300)); for (let i = 1; i < m; i++) { const px = lerp(-x, x, i / m); k.box(f, dk, px - 1.6, px + 1.6, base + 10, -y + H * .9 - 18, -z, -z + e0 + .5, { r: .4 }); } // 등 뒤 박음질
    const ct = clamp(D * .19, 80, 170), zb = -z + bt - 2, top = y - 2, y0 = seatTop - 30;
    for (let i = 0; i < n; i++) {
      const a = L + sw * i + 2, b = a + sw - 4, z0 = zb + ct * .7, in1 = Math.min(18, sw * .05);
      k.box(f, c, a, b, fr - 4, seatTop - 12, z0, z - 1, { r: 24, seg: 2 }); // 좌판 쿠션
      quilt(k, f, c, a + in1, b - in1, z0 + in1, z - 1 - in1, seatTop - 13, 12, Math.max(2, Math.round((b - a) / 240)), 2, true);
      k.add(f, c, lean(k.round(a, b, y0, top, zb, zb + ct, 26, 2), .09, y0, zb + ct), { grain: 0 }); // 등 쿠션
      quilt(k, f, c, a + in1, b - in1, y0 + 36, top - in1, zb + ct - 1, 13, Math.max(2, Math.round((b - a) / 185)), 3, false, .09, y0, zb + ct);
    }
    const wood = s.legs === 'taper', lc = wood ? '#d9bf94' : '#c5c8cc', lf = wood ? 'wood' : 'metal';
    for (const px of [-x + at + 45, x - at - 45]) for (const pz of [-z + 70, z - 75]) { k.rod(lf, lc, [px, -y + 5, pz], [px, base + 2, pz], wood ? 15 : 17, wood ? 21 : 17, 18); k.disc(lf, wood ? '#c5c8cc' : lc, px, -y + 3, pz, wood ? 15 : 19, 6, 'y', 18); }
  },
  // 쇠데르함: 낮고 얇은 틀 위에 두툼한 방석, 모서리가 둥근 얇은 등판과 팔걸이, 느슨하게 기댄 큰 쿠션과 작은 허리 쿠션, 가는 금속 다리.
  // 한 칸(폭 93cm쯤)을 이어 붙이는 소파라 폭으로 칸 수와 팔걸이를, 깊이로 카우치를 정한다
  'ikea-soderhamn'(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, [f, c] = tone(s, '#cdc4b3', 'fabric'), n = Math.max(1, Math.round((W - 60) / 930)), rem = W - n * 930, na = rem > 90 ? 2 : rem > 30 ? 1 : 0, at = na ? clamp(rem / na, 40, 90) : 0;
    const long = D > 1300, side = s.chaise === 'left' ? -1 : 1, sd = long ? Math.min(990, D * .655) : D, zf = -z + sd, armL = na === 2 || (na === 1 && (long ? side > 0 : true)), armR = na === 2 || (na === 1 && !armL);
    const lh = Math.min(140, H * .17), base = -y + lh, ph = Math.min(110, H * .13), seatTop = -y + H * .49, backTop = -y + H * .83, bt = clamp(sd * .08, 40, 85), L = -x + (armL ? at : 0), R = x - (armR ? at : 0), sw = (R - L) / n, seg = n <= 2 ? 3 : n <= 4 ? 2 : 1, rr = Math.min(70, H * .08);
    k.box(f, c, -x, x, base, backTop, -z, -z + bt, { r: Math.min(rr, bt * .48), seg: 3 }); // 등판
    for (const [on, e] of [[armL, -1], [armR, 1]]) if (on) k.box(f, c, e < 0 ? -x : R, e < 0 ? L : x, base, backTop, -z, zf - 4, { r: Math.min(rr, at * .48), seg: 3 });
    const ch = clamp(sd * .19, 90, 190), bh = y - seatTop + 4;
    for (let i = 0; i < n; i++) {
      const a = L + sw * i, b = a + sw, far = long && i === (side > 0 ? n - 1 : 0), ze = far ? z : zf, cx = (a + b) / 2;
      k.box(f, shade(c, .93), a + 1, b - 1, base, base + ph, -z + bt - 4, ze - 8, { r: 12, seg: 2 }); // 얇은 틀
      k.box(f, c, a + 3, b - 3, base + ph - 8, seatTop, -z + bt + 30, ze, { r: 44, seg, puff: .1 }); // 방석
      pillow(k, f, c, cx, sw * .9, seatTop - 14, bh, -z + bt - 6, ch, .17, 58, seg, .2);
      pillow(k, f, shade(c, .97), cx + sw * .04, sw * .56, seatTop - 8, Math.min(300, bh * .68), -z + bt + ch * .72, ch * .6, .3, 42, Math.min(2, seg), .24); // 허리 쿠션
    }
    const xs = []; for (let i = 0; i <= n; i++) xs.push(clamp(L + sw * i, -x + 38, x - 38));
    xs.forEach((px, i) => { const far = long && (side > 0 ? i >= n - 1 : i <= 1); for (const pz of [-z + 42, (far ? z : zf) - 48]) { k.rod('metal', '#c5c8cc', [px, -y + 4, pz], [px, base + 2, pz], 13, 13, 14); k.disc('metal', '#b4b7bb', px, -y + 3, pz, 15, 6, 'y', 14); } });
  },
  // 엑토르프: 둥글게 말린 팔걸이, 바닥까지 내려오는 치마 커버, 좌석마다 볼록한 등 쿠션과 방석
  'ikea-ektorp'(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, [f, c] = tone(s, '#e3dbca', 'fabric'), dk = shade(c, .8), n = W < 1300 ? 1 : W < 2000 ? 2 : 3;
    const at = clamp(W * .11, 90, 240), r = at / 2, foot = Math.min(22, H * .03), y0 = -y + foot, armTop = -y + H * .74, seatTop = -y + H * .51, skirt = -y + H * .37, bt = clamp(D * .2, 80, 200), L = -x + at, R = x - at, sw = (R - L) / n;
    k.box(f, c, L - r * .7, R + r * .7, y0, skirt + 12, -z + 8, z - 12, { r: 10, seg: 2 }); // 치마를 두른 몸통
    k.box(f, c, -x + r * .55, x - r * .55, y0, -y + H * .8, -z, -z + bt, { r: Math.min(70, bt * .45), seg: 3 }); // 등판
    for (const e of [-1, 1]) {
      const cx = e * (x - r), cy = armTop - r;
      k.box(f, c, cx - r * .72, cx + r * .72, y0, cy + r * .3, -z + 8, z - 9, { r: 12, seg: 2 });
      k.disc(f, c, cx, cy, -1, r, D - 16, 'z', 30); // 말린 팔걸이
      k.tube(f, shade(c, .9), Array.from({ length: 14 }, (_, i) => [cx + Math.cos(i / 14 * 2 * PI) * (r - 5), cy + Math.sin(i / 14 * 2 * PI) * (r - 5), z - 9.5]), 4.5, { closed: true, tension: .5, n: 42 }); // 앞면 둘레의 파이핑
      k.box(f, dk, e * (x - at) - 1.5, e * (x - at) + 1.5, y0, skirt - 6, z - 12.5, z - 10.5, { r: .4 }); // 치마 맞주름
    }
    k.box(f, dk, L - r * .7 + 6, R + r * .7 - 6, y0, y0 + 3, z - 12.5, z - 10.5, { r: .4 }); // 치맛단
    const ct = clamp(D * .24, 100, 210);
    for (let i = 0; i < n; i++) {
      const a = L + sw * i, b = a + sw, cx = (a + b) / 2;
      k.box(f, c, a + 2, b - 2, skirt, seatTop, -z + bt + ct * .3, z - 2, { r: 40, seg: 3, puff: .09 });
      pillow(k, f, c, cx, sw - 8, seatTop - 24, y - seatTop + 22, -z + bt - 14, ct, .17, 60, 3, .2);
    }
    feet(k, [-x + r, x - r], [-z + 45, z - 45], -y, y0 + 4);
  },
  // 쉬비크: 낮고 넓적한 상자 모양 팔걸이, 깊은 좌판, 커다란 네모 등 쿠션, 바닥 가까이 내려오는 커버. 깊이가 길면 한쪽에 카우치가 붙는다
  'ikea-kivik'(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, [f, c] = tone(s, '#a4a39e', 'fabric'), long = D > 1300, alone = long && W < 1150, side = s.chaise === 'left' ? -1 : 1, sd = long ? Math.min(950, D * .583) : D, zf = -z + sd;
    const at = alone ? 0 : clamp(W * .105, 90, 240), cw = long && !alone ? Math.min(900, W * .285) : 0, foot = Math.min(20, H * .025), y0 = -y + foot, armTop = -y + H * .7, seatTop = -y + H * .54, baseTop = -y + H * .34, bt = clamp(sd * .15, 70, 150), L = -x + at, R = x - at;
    k.box(f, shade(c, .95), L - 3, R + 3, y0, baseTop, -z + 4, zf - 14, { r: 12, seg: 2 });
    k.box(f, c, L - 3, R + 3, y0, -y + H * .76, -z, -z + bt, { r: 20, seg: 2 }); // 등판
    if (at) for (const e of [-1, 1]) {
      k.box(f, c, e < 0 ? -x : R, e < 0 ? L : x, y0, armTop, -z, zf, { r: 20, seg: 3 });
      k.box(f, shade(c, .84), e < 0 ? -x + 14 : R + 14, e < 0 ? L - 14 : x - 14, y0 + 2, y0 + 4.5, zf - .6, zf + 1, { r: .4 }); // 커버 아랫단
    }
    const ct = clamp(sd * .22, 100, 210), bh = y - seatTop + 18, zs = -z + bt + ct * .34, part = (a, b, ze) => {
      k.box(f, c, a + 2, b - 2, baseTop - 4, seatTop, zs, ze, { r: 36, seg: 3, puff: .05 });
      pillow(k, f, c, (a + b) / 2, b - a - 6, seatTop - 20, bh, -z + bt - 10, ct, .11, 48, 3, .09);
    };
    const c0 = alone ? L : side > 0 ? R - cw : L, c1 = alone ? R : c0 + cw, s0 = side > 0 || !cw ? L : c1, s1 = side > 0 && cw ? c0 : R;
    if (long) { k.box(f, shade(c, .95), c0 + 1, c1 - 1, y0, baseTop, zf - 40, z - 14, { r: 12, seg: 2 }); part(c0, c1, z); }
    if (!alone) { const n = Math.max(1, Math.round((s1 - s0) / 900)), sw = (s1 - s0) / n; for (let i = 0; i < n; i++) part(s0 + sw * i, s0 + sw * (i + 1), zf); }
    feet(k, [-x + 60, x - 60], [-z + 50, zf - 55], -y, y0 + 3, 20); if (long) feet(k, [(c0 + c1) / 2 - (c1 - c0) * .36, (c0 + c1) / 2 + (c1 - c0) * .36], [z - 55], -y, y0 + 3, 20);
  },
} });
})(typeof window === 'undefined' ? globalThis : window);
