// 제품 전용 모형: 이케아 수납 가구. 제품 목록과 알아보는 이름은 shapes/p-storage.js에 있다.
// models의 함수는 (k, s, W, H, D)를 받는다. k는 조각을 모으는 통(furnmodel.js의 kit), s는 빈 곳까지 채운 생김새, W, H, D는 바깥 가로, 높이, 세로(mm).
// 좌표는 x 가로, y 위, z 앞이고 원점은 상자 가운데다. 통이 모든 꼭짓점을 바깥 치수 안으로 누르므로 판정한 크기를 넘지 않는다. 로고와 상표는 그리지 않는다.
// 모양은 이케아 제품 페이지의 사진을 눈으로 보고 잡았다(사진은 저장하지 않았다). 말름 4칸과 6칸은 페이지가 없어 같은 계열 2칸 사진을 봤다.
(function (g) {
const { clamp, lerp, shade, rows, front } = g.FurnModel.lib, PI = Math.PI;
// 모서리를 둥글리지 않은 값싼 상자(삼각형 12개). 가려지거나 아주 작은 조각에 쓴다
const slab = (k, f, c, x0, x1, y0, y1, z0, z1, o) => { if (x1 - x0 < .3 || y1 - y0 < .3 || z1 - z0 < .3) return; const q = new g.THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); q.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); k.add(f, c, q, o); };
// 위에서 본 모양이 모서리 둥근 네모인 기둥. hole을 주면 그만큼 안쪽을 뚫어 테두리만 남긴다
function prism(k, f, c, x0, x1, y0, y1, z0, z1, r, hole) {
  if (x1 - x0 < 2 || y1 - y0 < .5 || z1 - z0 < 2) return; const T = g.THREE, path = (P, a, b, u, v, q) => { q = Math.max(.5, Math.min(q, (b - a) / 2.01, (v - u) / 2.01)); P.moveTo(a + q, u); P.lineTo(b - q, u); P.absarc(b - q, u + q, q, -PI / 2, 0); P.lineTo(b, v - q); P.absarc(b - q, v - q, q, 0, PI / 2); P.lineTo(a + q, v); P.absarc(a + q, v - q, q, PI / 2, PI); P.lineTo(a, u + q); P.absarc(a + q, u + q, q, PI, PI * 1.5); return P; };
  const S = path(new T.Shape(), x0, x1, -z1, -z0, r); if (hole) S.holes.push(path(new T.Path(), x0 + hole, x1 - hole, -z1 + hole, -z0 - hole, r - hole));
  const q = new T.ExtrudeGeometry(S, { depth: y1 - y0, bevelEnabled: false, curveSegments: 5 }); q.rotateX(-PI / 2); q.translate(0, y0, 0); k.add(f, c, q, { grain: 1 });
}
// 종류의 기본 색 그대로면(이름에 색이 없었다) 그 제품의 가장 흔한 색을 쓴다. [재질, 색]
const look = (s, common, finish, color) => s.color.toLowerCase() === common && (common !== '#c79a66' || s.finish === 'wood') ? [finish, color] : [s.finish, s.color];
// 앞면 줄 목록이 칸 수와 맞을 때만 쓴다
const grid = (s, nr, nc) => s.front.length === nr && s.front.every(r => r.replace(/\d/, '').length === nc) ? s.front.map(r => r.replace(/\d/, '')) : null;
// 서랍의 네모난 자물쇠 자리와 안으로 들어간 손잡이(이도센). 앞면 z0에서 2mm 안에 그린다
function pull(k, f, c, x0, x1, y, z0) {
  const w = x1 - x0, lock = Math.min(44, w * .13), l = x0 + w * .08, h = Math.min(40, lock), p0 = l + lock + w * .07, p1 = Math.min(p0 + 170, x1 - w * .12);
  slab(k, f, shade(c, .72), l, l + lock, y - lock / 2, y + lock / 2, z0, z0 + .8); slab(k, f, c, l + 3, l + lock - 3, y - lock / 2 + 3, y + lock / 2 - 3, z0, z0 + 1.4); slab(k, f, shade(c, .8), l + lock * .3, l + lock * .7, y - lock * .2, y + lock * .2, z0, z0 + 2);
  slab(k, f, shade(c, .7), p0, p1, y - h / 2, y + h / 2, z0, z0 + .8); slab(k, 'dark', shade(c, .42), p0 + 3, p1 - 3, y - h / 2 + 3, y + h / 2 - 3, z0, z0 + 1.2); slab(k, f, c, p0 + 8, p1 - 8, y - h * .16, y + h * .16, z0, z0 + 2);
}

g.FurnModel.family({ models: {
  // 칼락스: 두꺼운 바깥 테두리와 얇은 안쪽 칸막이, 뒤가 뚫린 정사각형 칸. 칸 수는 크기에서 나온다(77×147은 2×4, 147×147은 4×4)
  'ikea-kallax'(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, to = Math.min(38, W * .16, H * .16), ti = Math.min(16, to * .45), n = v => clamp(Math.round((v - 2 * to + ti) / 351), 1, 6), nc = n(W), nr = n(H), f = s.finish, c = s.color, F = grid(s, nr, nc), tall = H >= W;
    const cw = (W - 2 * to - (nc - 1) * ti) / nc, ch = (H - 2 * to - (nr - 1) * ti) / nr, in1 = z - 2, ao = (a, b, q) => lerp(.84, 1, clamp((q + z) / D * 1.4, 0, 1));
    // 긴 쪽 판이 끝까지 가고 짧은 쪽 판이 그 사이에 낀다
    for (const e of [-1, 1]) { k.box(f, c, e < 0 ? -x : x - to, e < 0 ? -x + to : x, tall ? -y : -y + to, tall ? y : y - to, -z, z, { grain: 1, r: 2.5 }); k.box(f, c, tall ? -x + to : -x, tall ? x - to : x, e < 0 ? -y : y - to, e < 0 ? -y + to : y, -z, z, { r: 2.5 }); }
    const X = i => -x + to + i * (cw + ti), Y = i => -y + to + i * (ch + ti);
    for (let i = 1; i < nr; i++) if (tall) k.box(f, c, -x + to, x - to, Y(i) - ti, Y(i), -z + 2, in1, { r: 1.5, ao }); else for (let j = 0; j < nc; j++) k.box(f, c, X(j), X(j) + cw, Y(i) - ti, Y(i), -z + 2, in1, { r: 1.5, ao });
    for (let j = 1; j < nc; j++) if (!tall) k.box(f, c, X(j) - ti, X(j), -y + to, y - to, -z + 2, in1, { grain: 1, r: 1.5, ao }); else for (let i = 0; i < nr; i++) k.box(f, c, X(j) - ti, X(j), Y(i), Y(i) + ch, -z + 2, in1, { grain: 1, r: 1.5, ao });
    // 칸에 끼우는 문과 서랍(front에 P나 D가 있을 때)
    if (F) for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) { const ch1 = F[nr - 1 - i][j]; if (ch1 === 'O') continue; const a = X(j), b = a + cw, u = Y(i), v = u + ch, zf = z - 8, fc = s.frontColor, hole = (px, py) => k.disc('dark', shade(fc, .3), px, py, zf + .4, Math.min(13, cw * .05), 1.2, 'z', 14);
      slab(k, f, shade(c, .9), a, b, u, v, -z + 6, -z + 9);
      if (ch1 === 'D') for (const e of [0, 1]) { const m = (u + v) / 2; k.box(f, fc, a + 2, b - 2, e ? m + 1.5 : u + 2, e ? v - 2 : m - 1.5, zf - 16, zf, { r: 2 }); hole((a + b) / 2, e ? v - ch * .12 : m - ch * .12); }
      else { k.box(ch1 === 'G' ? 'glass' : f, ch1 === 'G' ? '#cfe0e6' : fc, a + 2, b - 2, u + 2, v - 2, zf - 16, zf, { r: 2 }); hole(a + cw * .14, v - ch * .14); } }
  },
  // 빌리: 옆판이 바닥까지 내려오고 그 사이에 윗판, 선반, 걸레받이가 낀다. 선반은 옆판보다 조금 들어가 있고 옆판 안쪽에 선반 구멍이 줄지어 있다
  'ikea-billy'(k, s, W, H, D) {
    if (s.front.some(r => /[DPGM]/.test(r))) return g.FurnModel.make.case(k, s, W, H, D); // 문을 단 빌리는 공용 모형이 그린다
    const x = W / 2, y = H / 2, z = D / 2, t = Math.min(18, W * .08), f = s.finish, c = s.color, units = clamp(Math.round(W / 800), 1, 4), uw = W / units, ph = Math.min(80, H * .12), n = clamp(Math.round((H - 110) / 315), 1, 8), zs = z - Math.min(20, D * .1), zb = -z + Math.min(12, D * .1);
    const yb = -y + ph + t, yt = y - t, p = (yt - yb + t) / n, ao = (a, b, q) => lerp(.8, 1, clamp((q - zb) / (zs - zb) * 1.2, 0, 1));
    for (let u = 0; u < units; u++) {
      const x0 = -x + u * uw, x1 = x0 + uw;
      for (const e of [0, 1]) k.box(f, c, e ? x1 - t : x0, e ? x1 : x0 + t, -y, y, -z, z, { grain: 1, r: 2 });
      k.box(f, c, x0 + t, x1 - t, yt, y, -z, z - 1, { r: 2 }); k.box(f, c, x0 + t, x1 - t, yb - t, yb, zb, z - 1, { r: 2 });
      k.box(f, shade(c, .97), x0 + t, x1 - t, -y, yb - t, z - 28, z - 12, { r: 1.5 }); // 걸레받이
      slab(k, f, shade(c, .93), x0 + t, x1 - t, yb - t, yt, zb - 3, zb);
      const mid = Math.round(n / 2); for (let i = 1; i < n; i++) k.box(f, c, x0 + t, x1 - t, yb + i * p - t, yb + i * p, zb, i === mid && n > 3 ? z - 2 : zs, { r: 1.5, ao }); // 가운데 선반은 고정이라 앞까지 나온다
      // 선반 구멍
      const step = Math.max(64, (yt - yb) / 24), hc = shade(c, .62); if (D > 150 && units < 3) for (let q = yb + 58; q < yt - 40; q += step) { if (Math.abs(((q - yb + t / 2) % p + p) % p - p) < 16 || ((q - yb) % p) < 12) continue; for (const zz of [zs - 32, zb + 32]) for (const e of [0, 1]) k.disc('dark', hc, e ? x1 - t - .6 : x0 + t + .6, q, zz, 2.8, 1.2, 'x', 6); }
    }
  },
  // 말름 서랍장: 윗판이 서랍 위를 덮고, 손잡이 없는 서랍 앞판 위로 손 넣는 틈이 있다. 맨 아래는 안으로 들어간 걸레받이
  'ikea-malm-chest'(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, t = Math.min(20, W * .06), tt = Math.min(s.topThick || 30, H * .1), ph = Math.min(70, H * .08), f = s.finish, c = s.color, fc = s.frontColor, dn = Math.max(2, Math.round(H / 210));
    let R = s.front.every(r => /^D+\d?$/.test(r)) ? s.front : null; if (!R || (R.length === dn && R.every(r => r === 'D'))) R = Array.from({ length: H > 1150 && W <= 1100 ? 6 : clamp(Math.round((H - 90) / 215), 1, 8) }, () => W > 1100 ? 'DD' : 'D'); // 이름에 칸 수가 없으면 높이로 정한다
    k.box(f, c, -x, x, y - tt, y, -z, z, { r: 3 });
    for (const e of [-1, 1]) k.box(f, c, e < 0 ? -x : x - t, e < 0 ? -x + t : x, -y, y - tt, -z, z - 2, { grain: 1, r: 2 });
    k.box(f, c, -x + t, x - t, -y + ph, -y + ph + 16, -z, z - 24, { r: 1.5 }); k.box(f, shade(c, .96), -x + t, x - t, -y, -y + ph, z - 58, z - 42, { r: 1.5, ao: () => .88 });
    slab(k, f, shade(c, .93), -x + t, x - t, -y + ph, y - tt, -z + 3, -z + 6);
    const X0 = -x + t + 1.5, X1 = x - t - 1.5, Y0 = -y + ph + 2, Y1 = y - tt - 2, z1 = z - 3, z0 = z1 - 16; slab(k, 'dark', shade(c, .38), X0 - 1, X1 + 1, Y0, Y1, z0 - 12, z0 - 7);
    for (const r of rows(R)) { const a = Y0 + (Y1 - Y0) * r.y0, b = Y0 + (Y1 - Y0) * r.y1, n = r.cells.length, cw = (X1 - X0) / n; for (let j = 0; j < n; j++) k.box(f, fc, X0 + cw * j + (j ? 2 : 0), X0 + cw * (j + 1) - (j < n - 1 ? 2 : 0), a + 1.5, b - Math.min(10, (b - a) * .08), z0, z1, { r: 2.5 }); }
  },
  // 헴네스 TV 장식장: 옆으로 조금 나온 나무 윗판, 네 귀퉁이 기둥이 그대로 다리가 되고, 위는 뚫린 칸, 아래는 동그란 손잡이 서랍
  'ikea-hemnes-tv'(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, plain = s.color.toLowerCase() === '#c79a66' && s.finish === 'wood' && s.topColor === s.color, f = plain ? 'paint' : s.finish, c = plain ? '#f1efe9' : s.color, tf = plain ? 'wood' : s.topFinish, tc = plain ? '#c08a52' : s.topColor, fc = plain || s.frontColor === s.color ? c : s.frontColor;
    const tt = Math.min(s.topThick || 20, H * .08), lh = Math.min(s.legHeight || 113, H * .3), p = Math.min(45, W * .06, D * .2), ov = Math.min(12, W * .02), xb = x - ov, z1 = z - ov, z0 = -z + 2, yt = y - tt, yb = -y + lh, nc = clamp(Math.round(W / 490), 1, 4);
    const R = rows(s.front.length <= 3 && s.front.every(r => /^[DPO]+\d?$/.test(r)) && s.front.some(r => /O/.test(r)) && s.front.some(r => /D/.test(r)) ? s.front : ['O'.repeat(nc) + '2', 'D'.repeat(nc) + '3']);
    k.box(tf, tc, -x, x, yt, y, -z, z, { r: 4, seg: 2 }); k.box(f, c, -xb + 3, xb - 3, yt - 10, yt, z0 + 3, z1 - 3, { r: 2 });
    for (const e of [-1, 1]) { for (const q of [0, 1]) k.box(f, c, e < 0 ? -xb : xb - p, e < 0 ? -xb + p : xb, -y, yt, q ? z1 - p : z0, q ? z1 : z0 + p, { grain: 1, r: 3 });
      const a = e < 0 ? -xb + 3 : xb - p + 5, b = a + p - 8; k.box(f, c, a, b, yt - 52, yt, z0 + p, z1 - p, { r: 2 }); k.box(f, c, a, b, yb, yb + 56, z0 + p, z1 - p, { r: 2 }); k.box(f, shade(c, .98), e < 0 ? -xb + 12 : xb - 26, e < 0 ? -xb + 26 : xb - 12, yb + 56, yt - 52, z0 + p, z1 - p, { grain: 1, r: 1 }); } // 옆면은 틀 안에 판을 끼운 모양
    const X0 = -xb + p, X1 = xb - p, zi = z1 - 5, ao = (a, b, q) => lerp(.78, 1, clamp((q - z0) / (zi - z0) * 1.3, 0, 1)), knob = '#3b3a3a';
    slab(k, f, shade(c, .94), X0, X1, yb, yt, z0 + 6, z0 + 10); k.box(f, c, X0, X1, yb, yb + 18, z0 + 10, zi, { r: 1.5, ao }); k.box(f, c, X0, X1, yb - 2, yb + 30, z1 - 24, z1 - 4, { r: 2 }); k.box(f, c, X0, X1, yt - 24, yt, z1 - 24, z1 - 4, { r: 2 });
    const Y0 = yb + 30, Y1 = yt - 24;
    R.forEach((r, i) => { const a = Y0 + (Y1 - Y0) * r.y0, b = Y0 + (Y1 - Y0) * r.y1, n = r.cells.length, cw = (X1 - X0) / n;
      if (i) k.box(f, c, X0, X1, b - 10, b + 10, z0 + 10, zi, { r: 1.5, ao });
      [...r.cells].forEach((ch, j) => { const l = X0 + cw * j, q = l + cw, u = a + (i < R.length - 1 ? 10 : 0), v = b - (i ? 10 : 0);
        if (j) k.box(f, c, l - 10, l + 10, u, v, z0 + 10, zi, { grain: 1, r: 1.5, ao });
        if (ch === 'O') return; const f0 = l + (j ? 13 : 3), f1 = q - (j < n - 1 ? 13 : 3); slab(k, 'dark', shade(c, .4), f0, f1, u + 2, v - 2, zi - 30, zi - 26);
        k.box(f, fc, f0, f1, u + 3, v - 3, zi - 18, zi - 1, { r: 3 });
        for (const px of ch === 'D' ? (f1 - f0 > 760 ? [lerp(f0, f1, .25), lerp(f0, f1, .75)] : [(f0 + f1) / 2]) : [j % 2 ? f0 + 40 : f1 - 40]) { k.rod('metal', knob, [px, (u + v) / 2, zi - 2], [px, (u + v) / 2, zi + 7], 5, 7, 10); k.disc('metal', knob, px, (u + v) / 2, zi + 9, Math.min(15, (v - u) * .18), 5, 'z', 18); } }); });
  },
  // 라크 보조테이블: 두꺼운 상판과 모서리에 딱 맞춘 네모 기둥 다리. 긴 것(커피테이블)은 아래에 얇은 선반이 있다
  'ikea-lack-side'(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, [f, c] = look(s, '#c79a66', 'paint', '#f4f3ef'), tt = Math.min(s.topThick || 50, H * .2), lw = Math.min(50, W * .13, D * .13);
    k.box(f, c, -x, x, y - tt, y, -z, z, { r: 2.5 });
    for (const e of [-1, 1]) for (const q of [-1, 1]) { const a = e < 0 ? -x + .8 : x - lw - .8, b = q < 0 ? -z + .8 : z - lw - .8; k.box(f, c, a, a + lw, -y + 3, y - tt + 1, b, b + lw, { grain: 1, r: 2.5 }); slab(k, 'plastic', '#c9c9c6', a + 6, a + lw - 6, -y, -y + 3, b + 6, b + lw - 6); }
    if (Math.max(W, D) >= 850 && H > 300) { const ys = -y + Math.min(H * .3, 130); k.box(f, c, -x + lw * .5, x - lw * .5, ys, ys + 16, -z + lw * .5, z - lw * .5, { r: 2 }); }
  },
  // 라크 TV 장식장: 두꺼운 윗판과 아래 선반, 네 귀퉁이 기둥, 가운데 받침과 발
  'ikea-lack-tv'(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, [f, c] = look(s, '#c79a66', 'paint', '#f4f3ef'), tt = Math.min(50, H * .16), lw = Math.min(50, W * .06, D * .2), cl = Math.min(100, H * .28), mid = W >= 1000;
    k.box(f, c, -x, x, y - tt, y, -z, z, { r: 2.5 });
    for (const e of [-1, 1]) for (const q of [-1, 1]) { const a = e < 0 ? -x + .8 : x - lw - .8, b = q < 0 ? -z + .8 : z - lw - .8; k.box(f, c, a, a + lw, -y, y - tt + 1, b, b + lw, { grain: 1, r: 2.5 }); }
    k.box(f, c, -x + lw, x - lw, -y + cl, -y + cl + tt, -z + 2, z - 2, { r: 2.5 });
    if (mid) { k.box(f, c, -lw / 2, lw / 2, -y + cl + tt - 1, y - tt + 1, -z + 3, z - 3, { grain: 1, r: 2 }); for (const q of [-1, 1]) k.box(f, c, -lw / 2, lw / 2, -y, -y + cl + 1, q < 0 ? -z + 2 : z - lw - 2, q < 0 ? -z + lw + 2 : z - 2, { grain: 1, r: 2.5 }); }
  },
  // 팍스: 걸레받이가 있는 몸통에 50cm 폭의 문이 덮인다. 세로가 66cm쯤이고 넓으면 미닫이문 두 장
  'ikea-pax'(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, f = s.finish, c = s.color, fc = s.frontColor, t = Math.min(18, W * .05), ph = Math.min(70, H * .05), slide = D > 620 && W >= 1400, nd = clamp(Math.round(W / 500), 1, 8), F = grid(s, 1, nd), zc = slide ? z - 72 : z - 46, nu = slide ? Math.max(1, Math.round(W / 1000)) : Math.max(1, Math.round(nd / 2)), uw = W / nu, metal = '#c3c6ca';
    for (let u = 0; u < nu; u++) { const x0 = -x + u * uw, x1 = x0 + uw;
      for (const e of [0, 1]) k.box(f, c, e ? x1 - t : x0, e ? x1 : x0 + t, -y, y, -z, zc, { grain: 1, r: 2 });
      k.box(f, c, x0 + t, x1 - t, y - t, y, -z, zc, { r: 2 }); k.box(f, c, x0 + t, x1 - t, -y + ph, -y + ph + t, -z, zc, { r: 2 }); k.box(f, shade(c, .97), x0 + t, x1 - t, -y, -y + ph, zc - 18, zc - 2, { r: 1.5 });
      slab(k, f, shade(c, .9), x0 + 3, x1 - 3, -y + ph, y - 3, -z + 2, -z + 5); for (const q of [-1, 1]) slab(k, f, shade(c, .84), x0 + 3, x1 - 3, q * H * .18 - 1, q * H * .18 + 1, -z + 1.4, -z + 2); } // 뒤판은 얇은 판을 이어 붙였다
    if (slide) { // 미닫이: 위아래 레일, 앞뒤로 겹친 두 장, 가장자리의 세로 손잡이 틀
      slab(k, 'metal', metal, -x, x, y - 42, y, zc, z); slab(k, 'metal', metal, -x, x, -y, -y + 26, zc, z);
      for (const e of [0, 1]) { const a = e ? -16 : -x + 2, b = e ? x - 2 : 16, q1 = e ? z - 6 : z - 36, q0 = q1 - 22, ch = F ? F[0][e] : 'P';
        k.box(ch === 'M' ? 'mirror' : ch === 'G' ? 'glass' : f, ch === 'M' ? '#dfe6ea' : ch === 'G' ? '#cfe0e6' : fc, a + 22, b - 22, -y + 28, y - 44, q0 + 3, q1 - 3, { grain: 1, r: 1 });
        for (const v of [a, b - 22]) k.box('metal', metal, v, v + 22, -y + 26, y - 42, q0, q1 + (e ? 5 : 0), { grain: 1, r: 2 }); for (const v of [-y + 26, y - 60]) k.box('metal', metal, a + 22, b - 22, v, v + 18, q0, q1, { r: 1.5 });
        if (ch === 'P') for (const v of [-.25, 0, .25]) slab(k, 'metal', metal, a + 22, b - 22, v * H - 4, v * H + 4, q1 - 3, q1 - 1.5); }
      return; }
    const zf = z - 26, hy = -y + Math.min(1050, H * .52), hl = Math.min(90, H * .12);
    for (let j = 0; j < nd; j++) { const l = -x + j * W / nd, q = l + W / nd, ch = F ? F[0][j] : 'P', right = nd === 1 || j % 2 === 0 && !(nd % 2 && j === nd - 1), hx = right ? q - 34 : l + 34;
      k.box(ch === 'G' ? 'glass' : f, ch === 'G' ? '#cfe0e6' : fc, l + 1.5, q - 1.5, -y + ph + 2, y - 2, zc + 2, ch === 'M' ? zf - 3 : zf, { grain: 1, r: 2 }); if (ch === 'M') k.box('mirror', '#dfe6ea', l + 3, q - 3, -y + ph + 4, y - 4, zf - 3, zf, { r: 1 });
      k.rod('metal', metal, [hx, hy - hl, zf + 20], [hx, hy + hl, zf + 20], 5.5, 5.5, 10); for (const e of [-1, 1]) k.rod('metal', metal, [hx, hy + e * hl * .72, zf - 1], [hx, hy + e * hl * .72, zf + 20], 4.5, 4.5, 8); }
  },
  // 플랏사: 60cm 안팎의 흰 상자를 옆으로, 위로 쌓고 상자마다 문이나 서랍을 단다. 작은 흰 막대 손잡이, 바닥의 낮은 발
  'ikea-platsa'(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, f = s.finish, c = s.color, fc = s.frontColor, ft = Math.min(20, H * .03), nc = clamp(Math.round(W / 700), 1, 5), mw = W / nc, Hb = H - ft, zf = z - 22, zc = zf - 18, hc = shade(fc, .95);
    const bands = Hb < 750 ? [[1, 'P']] : Hb < 1400 ? [[.36, 'D'], [.64, 'P']] : [[.67, 'P'], [.33, 'P']]; let a = -y + ft; // 아래부터 쌓는다
    const bar = (px, py, up) => { up ? k.box('plastic', hc, px - 6, px + 6, py - 50, py + 50, zf - 1, z - 1, { r: 3, grain: 1 }) : k.box('plastic', hc, px - 50, px + 50, py - 6, py + 6, zf - 1, z - 1, { r: 3 }); };
    bands.forEach(([share, kind], bi) => { const b = a + Hb * share;
      for (let j = 0; j < nc; j++) { const l = -x + j * mw, q = l + mw, nd = kind === 'P' && mw > 700 ? 2 : 1;
        k.box(f, c, l, q, a, b, -z, zc, { r: 2.5, grain: b - a > mw ? 1 : 0 }); slab(k, 'paint', shade(fc, .8), l + .4, q - .4, a + .4, b - .4, zc, zf - 1.5); // 문 사이 틈. 깊게 파면 작게 그릴 때 그늘이 점선처럼 끊긴다
        if (kind === 'D') { const n = clamp(Math.round((b - a) / 200), 1, 5), dh = (b - a) / n; for (let i = 0; i < n; i++) { k.box(f, fc, l + .8, q - .8, a + i * dh + 2, a + (i + 1) * dh - 2, zc, zf, { r: 2 }); bar((l + q) / 2, a + (i + 1) * dh - Math.min(34, dh * .3), 0); } }
        else for (let d = 0; d < nd; d++) { const dl = l + d * mw / nd, dq = dl + mw / nd, right = nd === 2 ? d === 0 : nc === 1 || (j % 2 === 0 && j < nc - 1); k.box(f, fc, dl + .8, dq - .8, a + 2, b - 2, zc, zf, { r: 2, grain: 1 });
          bar(right ? dq - 30 : dl + 30, bands.length === 1 ? lerp(a, b, .6) : bi === bands.length - 1 ? a + Math.min(150, (b - a) * .3) : b - Math.min(bi ? 150 : 520, (b - a) * .3), 1); } }
      a = b; });
    for (let j = 0; j < nc; j++) for (const e of [0, 1]) for (const q of [0, 1]) { const px = -x + j * mw + (e ? mw - 70 : 30), pz = q ? zc - 70 : -z + 30; slab(k, 'plastic', shade(c, .8), px, px + 40, -y, -y + ft + 1, pz, pz + 40); }
  },
  // 이도센: 모서리가 둥근 철제 몸통, 위는 테두리가 올라온 쟁반, 네모난 자물쇠 자리와 안으로 들어간 손잡이. 낮은 것은 바퀴 달린 2칸 서랍, 높은 것은 가는 다리에 문 두 짝과 서랍
  'ikea-idasen'(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, f = 'paint', c = look(s, '#efede7', 'paint', '#c9c1ae')[1], low = H < 800, rim = Math.min(low ? 34 : 26, H * .07), r = Math.min(low ? 26 : 16, W * .08, D * .08), lh = low ? Math.min(58, H * .12) : Math.min(165, H * .14), zb = low ? z - 2 : z - 14, yt = y - rim, yb = -y + lh, ao = (a, b, q) => b > yt - 1 && Math.abs(a) < x - 7 && q < zb - 7 ? .8 : 1;
    prism(k, f, c, -x, x, yb, yt, -z, zb, r); prism(k, f, c, -x, x, yt - .5, y, -z, zb, r, 6); slab(k, f, shade(c, .86), -x + 6, x - 6, yt, yt + .8, -z + 6, zb - 6);
    const line = shade(c, .5), X0 = -x + Math.max(10, r * .45), X1 = x - Math.max(10, r * .45), face = (a, b, u, v) => { slab(k, 'dark', line, a - 1.5, b + 1.5, u - 1.5, v + 1.5, zb, zb + .4); slab(k, f, c, a, b, u, v, zb, zb + (low ? 0 : 1.2) + .8); };
    if (low) { // 얕은 서랍과 깊은 서랍, 바퀴 다섯 개(앞 가운데에 하나 더)
      const Hb = yt - yb, y1 = yt - Hb * .17, ym = y1 - Hb * .27; face(X0, X1, ym + 3, y1); face(X0, X1, yb + 10, ym - 1); pull(k, f, c, X0, X1, (ym + y1) / 2, zb + .8); pull(k, f, c, X0, X1, ym - Hb * .15, zb + .8);
      const wr = lh * .4, dk = '#232427'; for (const [px, pz] of [[-x + 50, -z + 50], [x - 50, -z + 50], [-x + 50, zb - 50], [x - 50, zb - 50], [0, zb - 42]]) { for (const e of [-1, 1]) k.disc('plastic', dk, px + e * 9, -y + wr, pz + 8, wr, 12, 'x', 16); k.rod('plastic', dk, [px, -y + wr * 1.3, pz], [px, yb + 1, pz], 9, 9, 8); slab(k, 'plastic', dk, px - 14, px + 14, -y + wr * 1.1, -y + wr * 1.9, pz - 12, pz + 16); }
      return; }
    // 높은 수납장: 위는 문, 아래는 서랍
    const two = W > 560, Hb = yt - yb, yd = yb + Math.min(Hb * .28, 300), leg = Math.min(24, W * .05), n = two ? 2 : 1, cw = (X1 - X0) / n;
    for (let j = 0; j < n; j++) { const a = X0 + j * cw + (j ? 2 : 0), b = X0 + (j + 1) * cw - (j < n - 1 ? 2 : 0), hx = two ? (j ? a + 38 : b - 38) : b - 38, hy = lerp(yd, yt, .72);
      face(a, b, yd + 3, yt - 10); face(a, b, yb + 10, yd - 1); pull(k, f, c, a, b, (yb + 10 + yd) / 2, zb + 2);
      k.tube(f, c, [[hx, hy - 55, zb + 1], [hx, hy - 55, zb + 12], [hx, hy + 55, zb + 12], [hx, hy + 55, zb + 1]].flatMap((p, i, A) => { const q = A[i + 1]; return q ? [p, p.map((v, e) => lerp(v, q[e], .2)), p.map((v, e) => lerp(v, q[e], .8))] : [p]; }), 4.5, { n: 24, tension: .05 }); }
    for (const e of [-1, 1]) for (const q of [-1, 1]) { const px = e < 0 ? -x + r * .4 : x - r * .4 - leg, pz = q < 0 ? -z + r * .4 : zb - r * .4 - leg; k.box(f, c, px, px + leg, -y + 4, yb + 1, pz, pz + leg, { grain: 1, r: 2 }); slab(k, 'plastic', '#2a2b2e', px + 2, px + leg - 2, -y, -y + 4, pz + 2, pz + leg - 2); }
  },
  // 노르들리: 살짝 나온 윗판, 80cm와 40cm 폭의 서랍 묶음, 손잡이 대신 서랍 앞판 위 가운데를 파낸 홈
  'ikea-nordli'(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, f = s.finish, c = s.color, fc = s.frontColor, tt = Math.min(20, H * .06), ph = Math.min(50, H * .08), ov = Math.min(8, W * .02), xb = x - ov, zf = z - ov, zc = zf - 20, n80 = Math.floor((W + 100) / 800), rest = W - n80 * 800, nr = clamp(Math.round((H - tt - ph) / 225), 1, 8);
    const ws = [...Array(n80).fill(800), ...(rest >= 300 ? [rest] : [])]; if (!ws.length) ws.push(W); const sum = ws.reduce((a, b) => a + b, 0), yb = -y + ph, yt = y - tt, dh = (yt - yb) / nr; let l = -xb;
    k.box(f, c, -x, x, yt, y, -z, z, { r: 6, seg: 2 }); k.box(f, shade(c, .96), -xb + 8, xb - 8, -y, yb, -z + 10, zc - 28, { r: 1.5, ao: () => .88 });
    for (const w of ws) { const q = l + w / sum * xb * 2, nw = Math.min(130, (q - l) * .3), mx = (l + q) / 2;
      k.box(f, c, l + .5, q - .5, yb, yt, -z, zc, { r: 2.5, grain: 1 }); slab(k, 'dark', shade(c, .42), l + 2, q - 2, yb + 2, yt - 2, zc, zc + 1);
      for (let i = 0; i < nr; i++) { const a = yb + i * dh, b = a + dh; k.box(f, fc, l + 1.5, q - 1.5, a + 1.5, b - 1.5, zc + 2, zf, { r: 2 }); slab(k, 'dark', '#1c1d1f', mx - nw / 2, mx + nw / 2, b - 1.5 - Math.min(17, dh * .1), b - 1.2, zf - 12, zf + .5); }
      l = q; }
  },
  // 베스토: 60cm 폭으로 나뉜 상자. 낮은 것은 사진대로 뚫린 TV 장식장(뒤판에 전선 구멍), 높은 것은 손잡이 없는 평평한 문
  'ikea-besta'(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, [f, c] = look(s, '#c79a66', 'paint', '#f4f3ef'), fc = s.frontColor === s.color ? c : s.frontColor, ns = clamp(Math.round(W / 600), 1, 6), t = Math.min(16, W * .04), tp = Math.min(20, H * .1), low = H <= 420, ft = low ? Math.min(18, H * .06) : H < 900 ? Math.min(100, H * .16) : 18;
    const own = s.front.length <= 3 && s.front.every(r => r.replace(/\d/, '').length === ns) && s.front.some(r => /[DPGM]/.test(r)), open = low && !own, zc = open || own ? z : z - 19, yb = -y + ft, cw = (W - 2 * t) / ns, ao = (a, b, q) => lerp(.78, 1, clamp((q + z) / D * 1.3, 0, 1));
    k.box(f, c, -x, x, y - tp, y, -z, zc, { r: 2.5 }); k.box(f, c, -x, x, yb, yb + tp, -z, zc, { r: 2.5 });
    for (const e of [-1, 1]) k.box(f, c, e < 0 ? -x : x - t, e < 0 ? -x + t : x, yb + tp, y - tp, -z, zc, { grain: 1, r: 2 });
    slab(k, f, shade(c, .92), -x + t, x - t, yb + tp, y - tp, -z + 3, -z + 6);
    for (let j = 1; j < ns; j++) k.box(f, c, -x + t + j * cw - t / 2, -x + t + j * cw + t / 2, yb + tp, y - tp, -z + 6, zc - 2, { grain: 1, r: 1.5, ao });
    if (own) front(k, { ...s, color: c, finish: f, frontColor: fc, handle: 'none' }, s.front, -x + t, x - t, yb + tp, y - tp, -z + 6, z);
    else if (open) for (let j = 0; j < ns; j++) { const mx = -x + t + (j + .5) * cw, u = yb + tp + (H - ft - 2 * tp) * .22; slab(k, 'dark', '#18181a', mx - 48, mx + 48, u, u + 28, -z + 5.6, -z + 6.8); slab(k, 'plastic', '#e6e6e3', mx - 20, mx + 20, u + 28, u + 52, -z + 6, -z + 9); }
    else { const nr = Math.max(1, Math.round((H - ft) / 640)), dh = (H - ft) / nr; slab(k, 'dark', shade(c, .42), -x + 2, x - 2, yb + 2, y - 2, zc, zc + 1); for (let i = 0; i < nr; i++) for (let j = 0; j < ns; j++) k.box(f, fc, -x + j * W / ns + 1.5, -x + (j + 1) * W / ns - 1.5, yb + i * dh + 1.5, yb + (i + 1) * dh - 1.5, zc + 2, z, { r: 2, grain: 1 }); }
    const lw = low || ft < 30 ? 44 : 34; for (const px of ns > 2 ? [-x + 24, -lw / 2, x - 24 - lw] : [-x + 24, x - 24 - lw]) for (const q of [0, 1]) { const pz = q ? zc - 30 - lw : -z + 24; ft > 30 ? k.box(f, c, px, px + lw, -y, yb + 1, pz, pz + lw, { grain: 1, r: 3 }) : slab(k, 'plastic', shade(c, .78), px, px + lw, -y, yb + 1, pz, pz + lw); }
  },
} });
})(typeof window === 'undefined' ? globalThis : window);
