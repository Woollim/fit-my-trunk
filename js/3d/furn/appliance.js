// 가전: 냉장고, 세탁기, 에어컨, 주방 가전, TV와 모니터, 그 밖의 가전. 그리는 법만 담는다. 종류와 변수의 형식은 shapes/appliance.js에 있다.
// make의 함수는 (k, s, W, H, D)를 받는다. k는 조각을 모으는 통(furnmodel.js의 kit), s는 빈 곳까지 채운 생김새, W, H, D는 바깥 가로, 높이, 세로(mm).
// 좌표는 x 가로, y 위, z 앞이고 원점은 상자 가운데다. 통이 모든 꼭짓점을 바깥 치수 안으로 누르므로 판정한 크기를 넘지 않는다.
// 상표와 로고는 그리지 않는다. 종류가 멀리서도 읽히는 실루엣(문 배치, 둥근 문, 바람 구멍, 받침)을 먼저 잡는다.
(function (g) {
const { clamp, lerp, shade, rows } = g.FurnModel.lib, PI = Math.PI;
const FOOT = '#2a2b2e', INK = '#15181c', STEEL = '#9a9ea4', GLASS = '#1b2026';

// ---- 이 묶음이 함께 쓰는 조각
// 모서리를 둥글리지 않는 가벼운 상자(삼각형 12개). 줄, 구멍, 단추처럼 작고 많은 것에 쓴다
function plain(k, f, c, x0, x1, y0, y1, z0, z1) { if (!(x1 - x0 > .3 && y1 - y0 > .3 && z1 - z0 > .3)) return; const q = new g.THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); q.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); k.add(f, c, q); }
// 나란한 줄. ax는 줄이 쌓이는 축(0 x, 1 y, 2 z), duty는 줄이 차지하는 비율
function slats(k, f, c, x0, x1, y0, y1, z0, z1, n, ax = 1, duty = .5) { const lo = [x0, y0, z0], hi = [x1, y1, z1]; n = clamp(Math.round(n) || 1, 1, 26); for (let i = 0; i < n; i++) { const a = lo.slice(), b = hi.slice(), u = (i + (1 - duty) / 2) / n; a[ax] = lerp(lo[ax], hi[ax], u); b[ax] = lerp(lo[ax], hi[ax], u + duty / n); plain(k, f, c, a[0], b[0], a[1], b[1], a[2], b[2]); } }
// 앞면의 촘촘한 구멍
function dots(k, f, c, x0, x1, y0, y1, z0, z1, pitch = 26) { if (!(x1 - x0 > 8 && y1 - y0 > 8)) return; const nx = clamp(Math.round((x1 - x0) / pitch), 2, 9), ny = clamp(Math.round((y1 - y0) / pitch), 2, 12); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const cx = lerp(x0, x1, (i + .5) / nx), cy = lerp(y0, y1, (j + .5) / ny), w = (x1 - x0) / nx * .3, h = (y1 - y0) / ny * .3; plain(k, f, c, cx - w, cx + w, cy - h, cy + h, z0, z1); } }
// 돌려 만든 몸통. pts는 [반지름 비율, 축 방향 mm]. rx, rz는 두 반지름. ax가 'z'면 앞을 보는 통이고 rz는 위아래 반지름이다. arc를 주면 앞쪽으로 그 각도만큼만 두른 띠
function turn(k, f, c, pts, cx, cy, cz, rx, rz, seg = 36, ax, arc) { if (!pts || !(rx > 1 && rz > 1)) return; const q = arc ? new g.THREE.LatheGeometry(pts.map(([r, y]) => new g.THREE.Vector2(Math.max(r, .001), y)), seg, -arc, arc * 2) : new g.THREE.LatheGeometry(pts.map(([r, y]) => new g.THREE.Vector2(Math.max(r, .001), y)), seg); if (ax === 'z') { q.rotateX(PI / 2); q.scale(rx, rz, 1); } else q.scale(rx, 1, rz); q.translate(cx, cy, cz); k.add(f, c, q); }
// 위아래 모서리를 둥글린 원통의 옆모습. b, t는 아래와 위의 둥글기 mm, rmm은 반지름 mm
function pill(y0, y1, b, t, rmm, R = 1) { if (!(y1 - y0 > 1 && rmm > 1)) return null; const p = [[0, y0]], n = 5, eb = Math.min(b, (y1 - y0) / 2.1), et = Math.min(t, (y1 - y0) / 2.1), rb = Math.min(.9, eb / rmm), rt = Math.min(.9, et / rmm); for (let i = 0; i <= n; i++) { const a = i / n * PI / 2; p.push([R * (1 - rb * (1 - Math.sin(a))), y0 + eb * (1 - Math.cos(a))]); } for (let i = 0; i <= n; i++) { const a = i / n * PI / 2; p.push([R * (1 - rt * (1 - Math.cos(a))), y1 - et * (1 - Math.sin(a))]); } p.push([0, y1]); return p; }
// 고리. ax가 'y'면 눕힌 고리이고 ry는 앞뒤 반지름이다
function ring(k, f, c, cx, cy, cz, rx, ry, t, ax, seg = 40, ts = 8) { const m = Math.min(rx, ry); if (!(m > t && t > .2)) return; const q = new g.THREE.TorusGeometry(1, t / m, ts, seg); if (ax === 'y') { q.rotateX(PI / 2); q.scale(rx, m, ry); } else q.scale(rx, ry, m); q.translate(cx, cy, cz); k.add(f, c, q); }
// 앞으로 볼록한 유리
function lens(k, f, c, cx, cy, cz, r, depth) { if (!(r > 2 && depth > .2)) return; const q = new g.THREE.SphereGeometry(r, 28, 8, 0, 2 * PI, 0, PI / 2); q.rotateX(PI / 2); q.scale(1, 1, depth / r); q.translate(cx, cy, cz); k.add(f, c, q); }
// 옆모습(z, y)을 가로로 밀어 만든 덩어리
function extrude(k, f, c, draw, x0, x1) { if (!(x1 - x0 > 1)) return; const sh = new g.THREE.Shape(); draw(sh); const q = new g.THREE.ExtrudeGeometry(sh, { depth: x1 - x0, bevelEnabled: false, curveSegments: 10 }); q.rotateY(-PI / 2); q.translate(x1, 0, 0); k.add(f, c, q); }
function feet(k, W, H, D, h = 14, m = 36) { const fx = W / 2 - Math.min(m, W * .2), fz = D / 2 - Math.min(m, D * .2), r = Math.min(15, W * .07, D * .07); for (const p of [-1, 1]) for (const q of [-1, 1]) k.rod('plastic', FOOT, [p * fx, -H / 2, q * fz], [p * fx, -H / 2 + h + 3, q * fz], r, r, 10); }
function wheels(k, W, H, D, h = 34) { const fx = W / 2 - Math.min(40, W * .2), fz = D / 2 - Math.min(40, D * .2); for (const p of [-1, 1]) for (const q of [-1, 1]) { k.disc('plastic', FOOT, p * fx, -H / 2 + h / 2, q * fz, h / 2, Math.min(16, W * .08), 'x', 14); k.rod('metal', STEEL, [p * fx, -H / 2 + h / 2, q * fz], [p * fx, -H / 2 + h + 4, q * fz], 5, 5, 8); } }
// 스피커 유닛이나 둥근 바람 구멍: 테, 어두운 속, 가운데 볼록한 것
function cone(k, cx, cy, zf, r, rim = '#3a3c40') { if (!(r > 6)) return; k.disc('dark', '#141518', cx, cy, zf - 2, r * .94, 5, 'z', 32); ring(k, 'plastic', rim, cx, cy, zf, r, r, r * .1, 'z', 32, 6); ring(k, 'dark', '#232528', cx, cy, zf, r * .6, r * .6, r * .05, 'z', 24, 6); lens(k, 'plastic', '#2d2f33', cx, cy, zf - 1, r * .3, r * .16); }
// 둥근 바람 구멍: 어두운 속에 동심원 살과 가운데 덮개
function port(k, f, c, cx, cy, zf, r) { if (!(r > 8)) return; k.disc('dark', '#1b1d20', cx, cy, zf - 2, r, 5, 'z', 36); for (const q of [1, .72, .46]) ring(k, f, c, cx, cy, zf + 1, r * q, r * q, q === 1 ? Math.max(3, r * .06) : Math.max(1.6, r * .028), 'z', 36, 6); for (let a = 0; a < 3; a++) k.rod(f, c, [cx - Math.cos(a * PI / 3) * r, cy - Math.sin(a * PI / 3) * r, zf + 1], [cx + Math.cos(a * PI / 3) * r, cy + Math.sin(a * PI / 3) * r, zf + 1], Math.max(1.4, r * .022), Math.max(1.4, r * .022), 5); k.disc(f, c, cx, cy, zf + 1, r * .2, 6, 'z', 20); }
const face = s => s.glassFront ? 'screen' : s.finish;

// 세탁기나 건조기 한 대. a, b는 아래와 위. o.flip이면 조작부가 아래(타워의 위 칸), o.feet면 발이 있다
function drum(k, s, W, D, a, b, o = {}) {
  const x = W / 2, z = D / 2, h = b - a, zf = z - Math.min(42, D * .1), ft = o.feet ? Math.min(14, h * .03) : 0, band = s.controls === 'none' ? 0 : h * .145, p0 = o.flip ? a + ft + 6 : b - band, p1 = o.flip ? a + ft + band - 6 : b - 12, ph = p1 - p0, pm = (p0 + p1) / 2;
  const lo = o.flip ? a + band : a + ft, hi = o.flip ? b : b - band, r = Math.min(W * .285, (hi - lo) * .36), cy = lerp(lo, hi, o.flip ? .52 : .55), kind = s.washDoor, rim = kind === 'chrome' ? ['metal', '#a9adb2'] : kind === 'white' ? ['plastic', shade(s.color, .94)] : ['screen', '#1a1d22'];
  k.box(s.finish, s.color, -x, x, a + ft, b, -z, zf, { r: 12, seg: 2 });
  if (ft) for (const p of [-1, 1]) for (const q of [-z + 50, zf - 50]) k.rod('plastic', FOOT, [p * (x - 50), a, q], [p * (x - 50), a + 20, q], 18, 18, 10);
  if (r > 30) {
    if (kind === 'square') { const e = r * 1.1; k.box('screen', '#1a1d22', -e, e, cy - e, cy + e, zf - 4, zf + 10, { r: e * .32, seg: 3 }); ring(k, 'metal', '#8e9296', 0, cy, zf + 10, r * .84, r * .84, 7, 'z', 48); k.disc('screen', GLASS, 0, cy, zf + 9, r * .8, 6, 'z', 40); lens(k, 'screen', '#2b333c', 0, cy, zf + 12, r * .76, r * .1); }
    else { ring(k, rim[0], rim[1], 0, cy, zf + 14, r, r, 24, 'z', 48, 12); k.disc('screen', GLASS, 0, cy, zf + 8, r - 6, 18, 'z', 48); lens(k, 'screen', '#2b333c', 0, cy, zf + 16, r * .82, r * .82 * .16); k.box(rim[0], shade(rim[1], .8), r * .9, r * 1.06, cy - r * .2, cy + r * .2, zf + 4, zf + 30, { r: 6, seg: 2 }); }
  }
  if (band && ph > 12) { // 조작부: 띠, 다이얼, 표시창, 세제함
    k.box('plastic', shade(s.color, .9), -x + 8, x - 8, p0, p1, zf - 2, zf + 3, { r: 2 }); k.disc('metal', STEEL, 0, pm, zf + 14, ph * .3, 26, 'z', 32); k.box('screen', s.controlColor, x * .3, x * .84, pm - ph * .27, pm + ph * .27, zf, zf + 5, { r: 1 });
    if (!o.flip) k.box('plastic', shade(s.color, .82), -x + 22, -x * .32, p0 + ph * .1, p1 - ph * .12, zf, zf + 5, { r: 2 });
  }
  if (!o.flip) k.box('plastic', shade(s.color, .9), x * .42, x - 26, a + ft + 18, a + ft + 18 + Math.min(64, h * .075), zf - 1, zf + 2.5, { r: 3 }); // 아래 거름망 덮개
}

// 상자 모양 가전의 공통: 떠 있는 앞판, 바람 구멍, 위 표시창, 손잡이와 바퀴. o.tank면 제습기 물통
function cabinet(k, s, W, H, D, o = {}) {
  const x = W / 2, y = H / 2, z = D / 2, roll = s.carry === 'caster' || s.carry === 'both', lift = roll ? Math.min(38, H * .08) : Math.min(12, H * .03), soft = s.casing === 'soft', r = soft ? Math.min(W, D) * .2 : Math.min(16, Math.min(W, H, D) * .1), zf = z - Math.min(9, D * .04), y0 = -y + lift;
  k.box(s.finish, s.color, -x, x, y0, y - 1.2, -z, zf, { r, seg: 3 }); roll ? wheels(k, W, H, D, lift) : feet(k, W, H, D, lift, r + 16);
  const px = x - r * .55 - Math.min(10, W * .04), pa = y0 + H * .05, pb = y - H * (s.controls === 'front' ? .16 : .08);
  k.box('dark', '#3a3d42', -px - 5, px + 5, pa - 5, pb + 5, zf - 6, zf + 1.5, { r: 3 }); k.box(s.finish, s.frontColor, -px, px, pa, pb, zf - 2, z - 1.5, { r: 6, seg: 2 }); // 앞판과 옆 틈
  const va = o.tank ? lerp(pa, pb, .52) : pa + (pb - pa) * .08, vb = o.tank ? pb - (pb - pa) * .08 : lerp(pa, pb, .58), vc = shade(s.frontColor, .45);
  if (s.vent === 'holes') dots(k, 'dark', vc, -px * .82, px * .82, va, vb, z - 2.5, z, Math.max(22, W * .07));
  if (s.vent === 'grille') slats(k, 'dark', vc, -px * .82, px * .82, va, vb, z - 2.5, z, (vb - va) / 22, 1, .42);
  if (s.vent === 'round') port(k, s.finish, shade(s.frontColor, .96), 0, (va + vb) / 2, z - 1, Math.min(px * .7, (vb - va) * .48));
  if (o.tank) { k.box('dark', '#3a3d42', -px, px, lerp(pa, pb, .46), lerp(pa, pb, .46) + 4, z - 2.5, z, { r: .5 }); k.box('screen', '#9fb6c8', -Math.min(16, W * .05), Math.min(16, W * .05), lerp(pa, pb, .1), lerp(pa, pb, .36), z - 2.5, z, { r: 2 }); k.box('dark', '#3a3d42', -px * .4, px * .4, lerp(pa, pb, .4), lerp(pa, pb, .4) + 9, z - 2.5, z, { r: 2 }); }
  // 위: 바람 나오는 곳과 표시창
  const tx = x - r - Math.min(12, W * .05), tz0 = -z + D * .2, tz1 = zf - D * (s.controls === 'top' ? .34 : .16);
  if (s.vent !== 'none') { plain(k, 'dark', '#26282c', -tx, tx, y - 7, y - .8, tz0, tz1); slats(k, s.finish, shade(s.color, .93), -tx, tx, y - 6, y, tz0, tz1, (tz1 - tz0) / 20, 2, .45); }
  if (s.controls === 'top') k.box('screen', s.controlColor, -tx * .75, tx * .75, y - 3, y, zf - D * .28, zf - D * .1, { r: 1.5 });
  if (s.controls === 'front') k.box('screen', s.controlColor, -px * .7, px * .7, pb + H * .025, y - H * .04, zf - 1, zf + 1.5, { r: 2 });
  if (s.carry === 'handle' || s.carry === 'both') for (const e of [-1, 1]) k.box('dark', '#2f3135', e < 0 ? -x : x - 5, e < 0 ? -x + 5 : x, y - H * .2, y - H * .13, -Math.min(70, D * .24), Math.min(70, D * .24), { r: 2 }); // 양옆 손잡이 홈
}

g.FurnModel.family({ kind: { washtower: 'washer', monitor: 'tv', dehumid: 'purifier' }, make: {
  // 냉장고: 몸통에 문과 서랍을 붙인다. 문 배치는 front(줄마다 P 문, D 서랍, G 유리창 문)로 받는다
  fridge(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, bar = s.handle === 'bar' || s.handle === 'knob', zf = z - (bar ? Math.min(40, D * .1) : 0), dt = Math.min(64, D * .12), kick = Math.min(46, H * .04), zc = zf - dt - 5, steel = s.finish === 'metal', fc = s.frontColor, zd = zf - 1.5;
    k.box('paint', shade(s.color, steel ? .8 : .92), -x + 2, x - 2, -y + kick, y - 7, -z, zc, { r: 5 });
    k.box('dark', '#2c2f33', -x + 7, x - 7, -y + kick + 4, y - 9, zc - 2, zf - dt * .45, { r: 1 }); // 문 사이 틈으로 보이는 속
    k.box('dark', '#3a3d41', -x + 8, x - 8, -y + 5, -y + kick + 6, -z + 20, zf - dt * .7, { r: 2 }); // 아래 가림판
    for (const e of [-1, 1]) { k.rod('plastic', FOOT, [e * (x - 50), -y, zc - 30], [e * (x - 50), -y + kick, zc - 30], 14, 14, 10); k.box('plastic', shade(s.color, .6), e < 0 ? -x + 4 : x - 80, e < 0 ? -x + 80 : x - 4, y - 9, y, zc - 50, zf - dt * .3, { r: 2 }); } // 발과 위 경첩 덮개
    const R = rows(s.front), a0 = -y + kick + 3, a1 = y - 3, g0 = 3, hz = zf + Math.min(26, (z - zf) * .7);
    R.forEach((r, i) => {
      const a = lerp(a0, a1, r.y0), b = lerp(a0, a1, r.y1), n = r.cells.length, cw = 2 * x / n;
      [...r.cells].forEach((c, j) => {
        const drawer = c === 'D', tall = b - a > cw * .75 && !drawer, inner = n === 1 ? 1 : j % 2 ? -1 : j === n - 1 ? -1 : 1; // inner: 손잡이가 오는 쪽
        let l = -x + cw * j + (j ? g0 : 1), q = -x + cw * (j + 1) - (j < n - 1 ? g0 : 1), lo = a + (i < R.length - 1 ? g0 : 0), hi = b - (i ? g0 : 0);
        if (s.handle === 'gap') { const t = Math.min(12, (hi - lo) * .12); if (tall) { if (n > 1) inner > 0 ? q -= 8 : l += 8; } else if (drawer || i) hi -= t; else lo += t; } // 손이 들어가는 틈
        if (hi - lo < 4 || q - l < 4) return; const w = q - l, h = hi - lo, mx = (l + q) / 2;
        k.box(c === 'M' ? 'mirror' : face(s), c === 'M' ? '#dfe6ea' : fc, l, q, lo, hi, zf - dt, zd, { r: Math.min(9, dt * .3), seg: 2, grain: 1 });
        if (s.handle === 'gap' && tall && n === 1) plain(k, 'dark', shade(fc, .42), q - Math.min(16, w * .05), q - Math.min(6, w * .02), lo + h * .06, hi - h * .06, zd - 1, zf);
        const win = c === 'G' || (s.doorExtra === 'window' && !i && j === n - 1), disp = s.doorExtra === 'dispenser' && !i && !j && !win;
        if (win) { const m = Math.min(w, h) * .13; k.box('screen', '#20262c', l + m, q - m, lo + m, hi - m, zd - 2, zf, { r: 6 }); }
        if (disp) { const pw = Math.min(w * .5, 250), ph = Math.min(h * .34, 400), cy = lerp(lo, hi, .56); k.box('screen', '#1b1e23', mx - pw / 2, mx + pw / 2, cy - ph / 2, cy + ph / 2, zd - 2, zf - .6, { r: 3 }); k.box('dark', '#08090a', mx - pw * .36, mx + pw * .36, cy - ph * .42, cy + ph * .12, zd, zf, { r: 2 }); k.box('metal', STEEL, mx - pw * .3, mx + pw * .3, cy - ph * .42, cy - ph * .36, zd, zf, { r: 1 }); }
        if (s.doorExtra === 'homebar' && !i && j === n - 1 && !disp && !win) { const pw = w * .37, ph = Math.min(h * .16, 170), cy = lerp(lo, hi, .5), e = shade(fc, .5); plain(k, 'dark', e, mx - pw, mx + pw, cy - ph, cy - ph + 3, zd, zf); plain(k, 'dark', e, mx - pw, mx + pw, cy + ph - 3, cy + ph, zd, zf); plain(k, 'dark', e, mx - pw, mx - pw + 3, cy - ph, cy + ph, zd, zf); plain(k, 'dark', e, mx + pw - 3, mx + pw, cy - ph, cy + ph, zd, zf); }
        if (s.controls === 'front' && !i && !j && !disp && !win) k.box('screen', s.controlColor, mx - Math.min(60, w * .25), mx + Math.min(60, w * .25), hi - Math.min(100, h * .12) - 11, hi - Math.min(100, h * .12) + 11, zd - 1, zf, { r: 2 });
        if (bar && hz - zd > 6) {
          if (!tall) { const hy = hi - Math.min(60, h * .25), hw = w * .36; k.rod('metal', '#8e9296', [mx - hw, hy, hz], [mx + hw, hy, hz], 8, 8, 10); for (const e of [-1, 1]) k.rod('metal', '#8e9296', [mx + e * hw * .85, hy, zd - 1], [mx + e * hw * .85, hy, hz], 6, 6, 8); }
          else { const hx = inner > 0 ? q - Math.min(42, w * .2) : l + Math.min(42, w * .2), L = Math.min(560, h * .55), cy = R.length === 1 ? (lo + hi) / 2 : i === 0 ? lo + h * .1 + L / 2 : hi - h * .1 - L / 2; k.rod('metal', '#8e9296', [hx, cy - L / 2, hz], [hx, cy + L / 2, hz], 8, 8, 10); for (const e of [-1, 1]) k.rod('metal', '#8e9296', [hx, cy + e * L * .42, zd - 1], [hx, cy + e * L * .42, hz], 6, 6, 8); }
        }
      });
    });
  },
  // 뚜껑형 김치냉장고와 냉동고: 위로 여는 뚜껑, 앞의 조작부, 아래 바람 구멍
  chestfreezer(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, lt = Math.min(70, H * .09), ft = Math.min(12, H * .03), n = W > 760 ? 2 : 1, zb = z - Math.min(5, D * .02), lw = 2 * x / n;
    k.box(s.finish, s.color, -x, x, -y + ft, y - lt - 3, -z, zb, { r: 10, seg: 2 }); k.box('dark', '#2f3236', -x + 5, x - 5, y - lt - 5, y - lt + 2, -z + 5, zb - 3, { r: 1 }); feet(k, W, H, D, ft);
    for (let i = 0; i < n; i++) { const l = -x + lw * i + (i ? 3 : 0), q = l + lw - (i < n - 1 ? 3 : 0) - (i ? 3 : 0), m = (l + q) / 2; k.box(face(s), s.frontColor, l, q, y - lt, y, -z, z - 1.5, { r: Math.min(12, lt * .3), seg: 2 }); k.box('dark', shade(s.frontColor, .5), m - lw * .2, m + lw * .2, y - lt * .7, y - lt * .4, z - 5, z, { r: 2 }); }
    if (s.controls !== 'none') k.box('screen', s.controlColor, -x * .3, x * .3, y - lt - Math.min(78, H * .1), y - lt - Math.min(34, H * .045), zb - 1, zb + 1.5, { r: 2 });
    slats(k, 'dark', shade(s.color, .5), x * .3, x * .86, -y + ft + H * .04, -y + ft + H * .13, zb - 1, zb + .6, 5, 1, .45);
  },
  // 드럼 세탁기와 건조기. 높이가 가로의 2.4배를 넘거나 타워면 두 대를 쌓는다
  washer(k, s, W, H, D) {
    const y = H / 2, tower = s.type === 'washtower';
    if (tower || H > W * 2.4) { drum(k, s, W, D, -y, -2, { feet: true }); drum(k, s, W, D, 2, y, { flip: tower }); } else drum(k, s, W, D, -y, y, { feet: true });
  },
  // 통돌이 세탁기: 위로 여는 유리 뚜껑과 뒤쪽(또는 앞쪽) 조작부
  toploader(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, ft = Math.min(16, H * .03), back = s.controls !== 'front' && s.controls !== 'none', ph = back ? Math.min(100, H * .11) : Math.min(26, H * .04), yt = y - ph, pz = -z + D * .24, r = Math.min(14, Math.min(W, D) * .08);
    k.box(s.finish, s.color, -x + 3, x - 3, -y + ft, yt - 14, -z + 3, z - 3, { r, seg: 2 }); k.box(s.finish, shade(s.color, .9), -x, x, -y + ft, -y + ft + H * .07, -z, z, { r, seg: 2 }); feet(k, W, H, D, ft);
    k.box('plastic', shade(s.color, .96), -x, x, yt - 40, yt, -z, z, { r: Math.min(18, r * 1.4), seg: 2 }); // 윗덮개
    const lz0 = back ? pz + 8 : -z + D * .1, lz1 = z - D * (back ? .07 : .2);
    k.box('screen', '#2a3038', -x + W * .09, x - W * .09, yt - 2, yt + Math.min(12, ph * .5), lz0, lz1, { r: 6, seg: 2 }); k.box('plastic', shade(s.color, .8), -x * .3, x * .3, yt, yt + Math.min(14, ph * .55), lz1 - 6, lz1 + 14, { r: 3 }); // 유리 뚜껑과 손잡이
    if (back) { k.box('plastic', shade(s.color, .93), -x, x, yt - 10, y, -z, pz, { r: Math.min(16, ph * .3), seg: 2 }); k.box('screen', s.controlColor, -x * .78, x * .78, yt + ph * .22, y - ph * .2, pz - 2, pz + 1.5, { r: 2 }); }
    else if (s.controls === 'front') k.box('screen', s.controlColor, -x * .8, x * .8, yt - 1, yt + 2, z - D * .17, z - D * .04, { r: 1.5 });
  },
  // 스탠드 에어컨: 각지거나 둥근 기둥에 바람 구멍과 표시창
  aircon(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, bh = Math.min(26, H * .03), vc = '#1d1f23';
    if (s.casing === 'cylinder') {
      const R = Math.min(x, z); turn(k, 'plastic', shade(s.color, .86), pill(-y, -y + bh + 4, 2, 8, R), 0, 0, 0, x, z); turn(k, s.finish, s.color, pill(-y + bh, y, 4, Math.min(30, R * .3), R, .93), 0, 0, 0, x, z, 44);
      if (s.vent === 'round') { const n = clamp(Math.round(H / 620), 1, 3), r = Math.min(x * .5, H * .1); for (let i = 0; i < n; i++) { const cy = y - H * .1 - r - i * (r * 2.45); turn(k, 'plastic', shade(s.color, .93), pill(z * .5, z * .93, 1, Math.min(14, r * .2), r), 0, cy, 0, r, r, 32, 'z'); port(k, s.finish, shade(s.color, .96), 0, cy, z * .93 + 1, r * .8); } }
      else if (s.vent !== 'none') { turn(k, 'dark', vc, [[.945, y - H * .3], [.945, y - H * .08]], 0, 0, 0, x, z, 44); for (let i = 0; i < 6; i++) ring(k, s.finish, shade(s.color, .95), 0, y - H * (.29 - i * .04), 0, x * .95, z * .95, 4, 'y', 44, 6); }
      if (s.vent !== 'none') turn(k, 'plastic', shade(s.color, .88), [[.94, -y + H * .07], [.94, -y + H * .36]], 0, 0, 0, x, z, 44); // 아래 빨아들이는 띠
      if (s.controls !== 'none') k.box('screen', s.controlColor, -x * .2, x * .2, -y + H * .43, -y + H * .43 + Math.min(34, H * .03), z * .9, z * .945, { r: 2 });
      return;
    }
    const soft = s.casing === 'soft', r = soft ? Math.min(W, D) * .24 : Math.min(14, Math.min(W, D) * .08), zf = z - Math.min(7, D * .04), px = x - r * .5 - Math.min(10, W * .04);
    k.box('plastic', shade(s.color, .86), -x, x, -y, -y + bh + 6, -z, z, { r: Math.min(r, bh * .45), seg: 2 }); k.box(s.finish, s.color, -x + 5, x - 5, -y + bh, y, -z + 4, zf, { r, seg: 3 });
    const vb = y - H * .07, va = y - H * .3;
    if (s.vent === 'round') { const n = clamp(Math.round(H / 700), 1, 3), rr = Math.min(px * .78, H * .1); for (let i = 0; i < n; i++) port(k, s.finish, shade(s.color, .96), 0, vb - rr - i * rr * 2.3, zf + 1.5, rr); }
    else if (s.vent === 'holes') dots(k, 'dark', shade(s.color, .55), -px * .85, px * .85, va - H * .2, vb, zf - 1, zf + 1.2, Math.max(20, W * .08));
    else if (s.vent !== 'none') { k.box('dark', vc, -px, px, va, vb, zf - 4, zf + 1, { r: 4 }); slats(k, s.finish, shade(s.color, .94), -px + 6, px - 6, va + 6, vb - 6, zf - 1, z, 6, 1, .5); }
    k.box(s.finish, s.frontColor, -px, px, -y + bh + H * .04, -y + H * .5, zf - 2, z - 1.5, { r: 5, seg: 2 }); if (s.vent !== 'none') slats(k, 'dark', shade(s.color, .6), -px * .8, px * .8, -y + bh + H * .07, -y + bh + H * .2, z - 2.5, z, 7, 1, .4); // 아래 앞판
    if (s.controls !== 'none') k.box('screen', s.controlColor, -Math.min(60, px * .5), Math.min(60, px * .5), -y + H * .56, -y + H * .56 + Math.min(34, H * .03), zf - 1, zf + 1.5, { r: 2 });
  },
  // 벽걸이 에어컨: 앞 아래가 둥글게 말린 긴 몸통과 바람 날개
  wallac(k, s, W, H, D) {
    const x = W / 2, y0 = H / 2, z0 = D / 2, y = y0 - 1.2, z = z0 - 1.5, e = Math.min(14, W * .03);
    extrude(k, s.finish, s.color, p => { p.moveTo(-z, -y + H * .16); p.lineTo(-z, y); p.lineTo(z * .5, y); p.quadraticCurveTo(z, y, z, y - H * .22); p.lineTo(z, -y + H * .42); p.quadraticCurveTo(z, -y, z * .1, -y); p.lineTo(-z * .55, -y); p.closePath(); }, -x + e, x - e);
    for (const q of [-1, 1]) extrude(k, 'plastic', shade(s.color, .95), p => { p.moveTo(-z, -y + H * .16); p.lineTo(-z, y); p.lineTo(z * .5, y); p.quadraticCurveTo(z, y, z, y - H * .22); p.lineTo(z, -y + H * .42); p.quadraticCurveTo(z, -y, z * .1, -y); p.lineTo(-z * .55, -y); p.closePath(); }, q < 0 ? -x : x - e - .5, q < 0 ? -x + e + .5 : x); // 양 끝 덮개
    slats(k, 'dark', '#55585d', -x + e + 20, x - e - 20, y - 2, y0, -z + D * .14, z * .3, 6, 2, .4); // 위 빨아들이는 곳
    k.box('dark', '#1f2125', -x + e + 16, x - e - 16, -y + H * .05, -y + H * .22, z * .2, z * .78, { r: 3 }); k.box(s.finish, shade(s.color, .97), -x + e + 22, x - e - 22, -y + H * .02, -y + H * .07, z * .16, z * .66, { r: 2 }); // 바람 나오는 틈과 날개
    plain(k, 'dark', '#8f9398', -x + e, x - e, -y + H * .44, -y + H * .44 + 2, z - 1, z0); k.box('screen', s.controlColor, x * .55, x * .8, -y + H * .52, -y + H * .62, z - 1.5, z0, { r: 1 });
  },
  // 실외기: 둥근 팬 망이 보이는 상자
  acunit(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, ft = Math.min(34, H * .06), zf = z - Math.min(10, D * .04), n = H > W * 1.25 ? 2 : 1, uh = (H - ft) / n, cx = -x * .2, c2 = shade(s.color, .9);
    k.box(s.finish, s.color, -x, x - 1.5, -y + ft, y, -z, zf, { r: 6, seg: 2 }); for (const e of [-1, 1]) k.box('metal', '#6e7278', e * x * .62 - 22, e * x * .62 + 22, -y, -y + ft + 4, -z, z, { r: 3 });
    for (let i = 0; i < n; i++) { const cy = -y + ft + uh * (i + .5), R = Math.min(x * .7, uh * .42); if (R < 12) continue; k.disc('dark', '#1d1f22', cx, cy, zf, R, 5, 'z', 40); for (const f of [1, .78, .56, .34]) ring(k, s.finish, f === 1 ? s.color : c2, cx, cy, zf + 4, R * f, R * f, f === 1 ? 7 : 3, 'z', 40, 6); for (let a = 0; a < 4; a++) k.rod(s.finish, c2, [cx - Math.cos(a * PI / 4) * R, cy - Math.sin(a * PI / 4) * R, zf + 5], [cx + Math.cos(a * PI / 4) * R, cy + Math.sin(a * PI / 4) * R, zf + 5], 2.5, 2.5, 5); k.disc(s.finish, s.color, cx, cy, zf + 6, R * .17, 8, 'z', 20); }
    plain(k, 'dark', shade(s.color, .6), x * .6, x * .6 + 3, -y + ft + 10, y - 10, zf - 1, zf + .8); slats(k, 'dark', shade(s.color, .55), x - 2.5, x, -y + ft + H * .08, y - H * .08, -z + D * .15, zf - D * .15, H / 38, 1, .4); // 이음선과 옆 바람 구멍
    k.box('plastic', shade(s.color, .85), x * .68, x * .92, -y + ft + H * .06, -y + ft + H * .24, zf - 2, zf + 6, { r: 3 });
  },
  // 의류 관리기: 키 큰 장에 유리 문 하나와 아래 물통 칸
  styler(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, ft = Math.min(12, H * .02), zf = z - Math.min(26, D * .06), dy = -y + ft + H * .1;
    k.box(s.finish, shade(s.color, .9), -x, x, -y + ft, y, -z, zf, { r: 6, seg: 2 }); feet(k, W, H, D, ft); k.box('dark', '#18191b', -x + 5, x - 5, -y + ft + 4, y - 4, zf - 2, zf + 6, { r: 1 });
    k.box(face(s), s.frontColor, -x + 1.5, x - 1.5, dy + 3, y - 1.5, zf + 3, z - 1, { r: 5, seg: 2, grain: 1 }); k.box(face(s), s.frontColor, -x + 1.5, x - 1.5, -y + ft + 2, dy - 3, zf + 3, z - 1, { r: 4, seg: 2 });
    k.box('dark', shade(s.frontColor, .45), x - Math.min(26, W * .06), x - Math.min(9, W * .02), -H * .09, H * .1, z - 3, z, { r: 2 }); // 문 손잡이 홈
    if (s.controls !== 'none') k.box('screen', '#cfd8de', x - Math.min(30, W * .07), x - Math.min(20, W * .045), H * .13, H * .13 + Math.min(150, H * .09), z - 1.6, z, { r: 1 });
  },
  // 식기세척기: 위 조작 띠와 손잡이가 있는 문. 낮으면 조리대에 올리는 작은 것
  dishwasher(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, floor = H > 700, kick = floor ? Math.min(100, H * .12) : Math.min(12, H * .04), bar = s.handle === 'bar' || s.handle === 'knob', zf = z - (bar ? Math.min(34, D * .08) : 2), band = s.controls === 'none' || s.controls === 'front' ? 0 : Math.min(70, H * .1), zb = zf - Math.min(24, D * .06), bot = s.controls === 'bottom';
    k.box(s.finish, shade(s.color, .92), -x, x, -y + (floor ? 4 : kick), y, -z, zb, { r: 5, seg: 2 }); floor ? k.box('dark', '#2b2d31', -x + 4, x - 4, -y, -y + kick, -z + 20, zb - 40, { r: 2 }) : feet(k, W, H, D, kick);
    const lo = -y + kick + 3 + (bot ? band + 3 : 0), hi = y - 2 - (bot ? 0 : band ? band + 3 : 0);
    k.box(face(s), s.frontColor, -x + 2, x - 2, lo, hi, zb + 1, zf, { r: 5, seg: 2 });
    if (band) { const a = bot ? -y + kick + 3 : y - band - 2; k.box('screen', s.controlColor, -x + 2, x - 2, a, a + band, zb + 1, zf, { r: 4, seg: 2 }); for (let i = 0; i < 4; i++) plain(k, 'metal', '#7d8288', x * (.3 + i * .14), x * (.3 + i * .14) + Math.min(14, W * .03), a + band * .4, a + band * .6, zf - .5, zf + .5); }
    if (s.controls === 'front' || !floor) k.box('screen', '#1c2026', -x * .72, x * .72, lerp(lo, hi, .3), lerp(lo, hi, .78), zf - 2, zf + .6, { r: 8 }); // 속이 보이는 창
    const hy = hi - Math.min(46, (hi - lo) * .12);
    if (bar) { k.rod('metal', '#8e9296', [-x * .74, hy, z - 9], [x * .74, hy, z - 9], 8, 8, 10); for (const e of [-1, 1]) k.rod('metal', '#8e9296', [e * x * .62, hy, zf - 1], [e * x * .62, hy, z - 9], 6, 6, 8); }
    else if (s.handle === 'gap') k.box('dark', shade(s.frontColor, .45), -x * .5, x * .5, hi - 16, hi - 4, zf - 3, zf + .5, { r: 2 });
  },
  // 전자레인지와 오븐: 어두운 창이 있는 문과 옆(또는 위, 아래)의 조작부
  oven(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, ft = Math.min(12, H * .05), bar = s.handle === 'bar' || s.handle === 'knob', zf = z - (bar ? Math.min(32, D * .1) : 3) - 4, c = s.controls, pw = c === 'side' ? clamp(W * .24, 60, 170) : 0, bh = c === 'top' || c === 'bottom' ? clamp(H * .17, 24, 95) : 0;
    k.box(s.finish, s.color, -x, x, -y + ft, y - 1.2, -z, zf, { r: 8, seg: 2 }); feet(k, W, H, D, ft, 30); slats(k, 'dark', shade(s.color, .5), -x * .6, x * .6, y - 2.2, y, -z + D * .06, -z + D * .2, 4, 2, .4);
    const l = -x + 5, q = x - 5 - pw, lo = -y + ft + 4 + (c === 'bottom' ? bh + 3 : 0), hi = y - 5 - (c === 'top' ? bh + 3 : 0), m = Math.min(q - l, hi - lo) * .16, zd = zf + 4;
    k.box(face(s), s.frontColor, l, q, lo, hi, zf - 1, zd, { r: 4, seg: 2 }); k.box('screen', parseInt(s.frontColor.slice(1, 3), 16) < 80 ? '#565d66' : '#14171b', l + m, q - m * (pw ? .7 : 1), lo + m, hi - m, zd - 2, zd + 1, { r: 5 }); // 몸통이 검으면 창을 밝혀 구분한다
    const dial = (cx, cy, r) => { k.disc('metal', STEEL, cx, cy, zd + 6, r, 14, 'z', 24); plain(k, 'dark', '#3b3e43', cx - 1.5, cx + 1.5, cy, cy + r * .9, zd + 12.5, zd + 14); };
    if (pw) { const a = q + 3, b = x - 5, pm = (a + b) / 2; k.box('plastic', shade(s.color, .95), a, b, lo, hi, zf - 1, zd, { r: 3 }); k.box('screen', s.controlColor, a + pw * .12, b - pw * .12, hi - (hi - lo) * .24, hi - (hi - lo) * .08, zd - 1, zd + 1, { r: 1.5 }); dial(pm, lerp(lo, hi, .5), pw * .2); dial(pm, lerp(lo, hi, .22), pw * .2); }
    if (bh) { const a = c === 'top' ? y - 5 - bh : -y + ft + 4; k.box('plastic', shade(s.color, .95), l, q, a, a + bh, zf - 1, zd, { r: 3 }); k.box('screen', s.controlColor, -W * .12, W * .12, a + bh * .24, a + bh * .76, zd - 1, zd + 1, { r: 1.5 }); for (const e of [-1, 1]) for (const f of W > 480 ? [.62, .82] : [.72]) dial(e * x * f, a + bh / 2, Math.min(bh * .3, W * .05)); }
    if (bar) { const hz = z - 8; if (pw) { const hx = q - Math.min(20, (q - l) * .08); k.rod('metal', '#8e9296', [hx, lerp(lo, hi, .14), hz], [hx, lerp(lo, hi, .86), hz], 7, 7, 10); for (const e of [.22, .78]) k.rod('metal', '#8e9296', [hx, lerp(lo, hi, e), zd - 1], [hx, lerp(lo, hi, e), hz], 5, 5, 8); } else { const hy = hi - Math.min(30, (hi - lo) * .1); k.rod('metal', '#8e9296', [l + (q - l) * .1, hy, hz], [q - (q - l) * .1, hy, hz], 7, 7, 10); for (const e of [.18, .82]) k.rod('metal', '#8e9296', [lerp(l, q, e), hy, zd - 1], [lerp(l, q, e), hy, hz], 5, 5, 8); } }
  },
  // 가스레인지와 인덕션. 높으면 아래에 오븐을 붙인다
  cooktop(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, gas = s.burner === 'gas', tall = H > 420, th = tall ? Math.min(90, H * .12) : H, yb = y - th, n = W > 850 ? 3 : W > 430 ? 2 : 1, ft = Math.min(10, th * .12), gh = gas ? Math.min(26, th * .22) : 0, zf = z - (gas ? Math.min(16, D * .05) : 0), yt = y - gh;
    if (tall) { const oy = yb - 3, zo = z - Math.min(34, D * .08); k.box(s.finish === 'metal' ? 'metal' : 'paint', gas ? s.color : '#d9dbdd', -x, x, -y + 10, oy, -z, zo - 6, { r: 5, seg: 2 }); feet(k, W, H, D, 10); k.box(gas ? s.finish : 'metal', gas ? s.frontColor : '#d9dbdd', -x + 3, x - 3, -y + H * .1, oy - 3, zo - 5, zo, { r: 4, seg: 2 }); k.box('screen', '#14171b', -x * .72, x * .72, -y + H * .22, oy - H * .16, zo - 2, zo + 1, { r: 6 }); k.rod('metal', '#8e9296', [-x * .8, oy - H * .07, z - 8], [x * .8, oy - H * .07, z - 8], 8, 8, 10); for (const e of [-1, 1]) k.rod('metal', '#8e9296', [e * x * .68, oy - H * .07, zo], [e * x * .68, oy - H * .07, z - 8], 6, 6, 8); }
    if (gas) { k.box(s.finish, s.color, -x, x, yb + (tall ? 0 : ft), yt, -z, zf, { r: 6, seg: 2 }); if (!tall) feet(k, W, th, D, ft, 30); plain(k, 'dark', '#2a2c30', -x + 12, x - 12, yt - 1, yt + 1.5, -z + 14, zf - 14); }
    else { k.box('metal', '#3a3c40', -x + 10, x - 10, yb + (tall ? 0 : ft), y - 6, -z + 10, z - 10, { r: 4 }); if (!tall) feet(k, W, th, D, ft, 34); k.box('screen', s.color, -x, x, y - Math.min(8, th * .4), y - 1, -z, z, { r: 3, seg: 2 }); }
    for (let i = 0; i < n; i++) {
      const cx = lerp(-x, x, (i + .5) / n), cz = gas ? -z * .04 : -z * .1, R = Math.min(W / n * .36, D * .34) * (n === 3 && i === 1 ? .8 : 1);
      if (gas) { k.disc('dark', '#1c1d20', cx, yt + gh * .3, cz, R * .42, gh * .5, 'y', 24); k.disc('metal', '#55585d', cx, yt + gh * .62, cz, R * .3, gh * .2, 'y', 24); for (const e of [-1, 1]) { plain(k, 'dark', '#17181a', cx - R, cx + R, y - Math.min(7, gh * .4), y, cz + e * R * .5 - 3, cz + e * R * .5 + 3); plain(k, 'dark', '#17181a', cx + e * R * .5 - 3, cx + e * R * .5 + 3, y - Math.min(7, gh * .4), y, cz - R, cz + R); for (const f of [-1, 1]) plain(k, 'dark', '#17181a', cx + e * R * .5 - 3, cx + e * R * .5 + 3, yt, y - 2, cz + f * R - 6, cz + f * R); } k.disc('plastic', '#1c1d20', cx, yb + (tall ? th * .5 : ft + (yt - yb - ft) * .5), zf + 7, Math.min(19, (yt - yb) * .3), 16, 'z', 20); }
      else { ring(k, 'plastic', '#6b7078', cx, y - 1, cz, R, R, 1.6, 'y', 40, 6); ring(k, 'plastic', '#4c5057', cx, y - 1, cz, R * .55, R * .55, 1.2, 'y', 32, 6); plain(k, 'plastic', '#8a9099', cx - R * .3, cx + R * .3, y - 1.5, y, z - D * .13, z - D * .1); }
    }
  },
  // 밥솥: 둥근 몸통, 뚜껑 이음선, 앞의 조작부
  ricecooker(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, R = Math.min(x, z), yl = y - H * .36, b = Math.min(10, H * .05), e = Math.min(R * .45, H * .3);
    turn(k, 'dark', '#232427', [[.8, -y], [.8, -y + b + 2]], 0, 0, 0, x, z, 36); turn(k, s.finish, s.color, pill(-y + b, yl, e, 3, R, .985), 0, 0, 0, x, z, 44);
    turn(k, 'dark', '#3a3c40', [[.95, yl - 2], [.95, yl + 5]], 0, 0, 0, x, z, 44); turn(k, s.finish, s.topColor, pill(yl + 3, y - 1.5, 3, Math.min(e, (y - yl) * .8), R, .985), 0, 0, 0, x, z, 44); // 뚜껑 이음선과 뚜껑
    turn(k, 'screen', s.controlColor, [[.98, -y + H * .2], [1, -y + H * .22], [1, yl - H * .11], [.98, yl - H * .09]], 0, 0, 0, x, z, 16, 0, .5); k.box('metal', '#b9bcc0', -Math.min(32, W * .12), Math.min(32, W * .12), yl + 6, yl + Math.min(30, H * .12), z * .6, z * .99, { r: 4, seg: 2 }); // 조작부와 뚜껑 단추
    k.disc('metal', '#8e9296', 0, y - Math.min(6, H * .03), -z * .45, Math.min(16, W * .06), 6, 'y', 20);
  },
  // 바스켓형 에어프라이어: 둥근 기둥, 앞으로 당기는 바스켓과 손잡이
  airfryer(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, r = Math.min(W, D) * .28, zf = z - Math.min(24, D * .08), fx = Math.max(x - r, x * .3);
    k.box(s.finish, s.color, -x, x, -y + Math.min(6, H * .03), y, -z, zf, { r, seg: 3 }); k.box('dark', '#232427', -x + W * .12, x - W * .12, -y, -y + Math.min(10, H * .05), -z + D * .12, zf - D * .1, { r: 3 });
    k.box(s.finish, shade(s.frontColor, .86), -fx * 1.1, fx * 1.1, -y + H * .1, -y + H * .56, zf - 6, zf + 3, { r: 6, seg: 2 }); k.box('plastic', '#1b1c1e', -Math.min(26, W * .09), Math.min(26, W * .09), -y + H * .26, -y + H * .42, zf, z, { r: 7, seg: 2 });
    k.box('screen', s.controlColor, -fx * .9, fx * .9, -y + H * .64, y - H * .12, zf - 2, zf + 1.5, { r: 6 });
  },
  // 공기청정기, 가습기, 제습기: 원통이거나 상자
  purifier(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, tank = s.type === 'dehumid';
    if (s.casing !== 'cylinder') {
      cabinet(k, s, W, H, D, { tank });
      if (tank && (s.carry === 'handle' || s.carry === 'both')) k.box('plastic', shade(s.color, .8), -x * .7, x * .7, y - 6, y, -z + D * .05, -z + D * .14, { r: 3 }); // 접는 손잡이
      return;
    }
    const R = Math.min(x, z), roll = s.carry === 'caster' || s.carry === 'both', y0 = -y + (roll ? Math.min(34, H * .07) : Math.min(10, H * .03));
    roll ? wheels(k, W * .8, H, D * .8, y0 + y) : turn(k, 'dark', '#2b2d31', [[.86, -y], [.86, y0 + 2]], 0, 0, 0, x, z, 36);
    turn(k, s.finish, s.color, pill(y0, y - 8, Math.min(12, R * .1), Math.min(22, R * .2), R, .965), 0, 0, 0, x, z, 44);
    if (s.vent !== 'none') { turn(k, 'plastic', shade(s.color, .84), [[1, y0 + H * .07], [1, y0 + H * .56]], 0, 0, 0, x, z, 44); if (s.vent === 'grille') for (let i = 0; i < 8; i++) ring(k, 'dark', shade(s.color, .55), 0, y0 + H * (.1 + i * .06), 0, x, z, 2.5, 'y', 44, 6); }
    turn(k, 'dark', '#232528', [[.001, y - 12], [.8, y - 12], [.8, y - 5]], 0, 0, 0, x, z, 40); for (const f of [.66, .48]) ring(k, s.finish, shade(s.color, .95), 0, y - 5, 0, x * f, z * f, Math.min(6, R * .05), 'y', 40, 6);
    turn(k, s.finish, s.color, pill(y - 12, y - 1, 1, 3, R * .3, .3), 0, 0, 0, x, z, 32); if (s.controls !== 'none') turn(k, 'screen', s.controlColor, [[.001, y], [.17, y], [.17, y - 1.5]], 0, 0, 0, x, z, 24);
  },
  // 선풍기: 날개와 둥근 망, 서큘레이터, 날개 없는 기둥
  fan(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, rb = Math.min(x, z), bh = Math.min(34, H * .05), wire = shade(s.color, .8);
    turn(k, s.finish, s.color, [[.001, -y], [.94, -y], [1, -y + bh * .3], [.9, -y + bh * .75], [.3, -y + bh], [.001, -y + bh]], 0, 0, 0, rb, rb, 40);
    if (s.fanHead === 'tower') { const R = rb * .62; turn(k, s.finish, s.color, pill(-y + bh * .7, y - 1, 4, Math.min(24, R * .3), R, .62), 0, 0, 0, rb, rb, 40); k.box('dark', '#1f2125', -R * .42, R * .42, -y + H * .2, y - H * .1, R * .6, R * .985, { r: 3 }); slats(k, s.finish, shade(s.color, .93), -R * .42, R * .42, -y + H * .2, y - H * .1, R * .9, R, H / 34, 1, .4); turn(k, 'screen', s.controlColor, [[.001, y], [.34, y], [.34, y - 1.5]], 0, 0, 0, rb, rb, 24); return; }
    const circ = s.fanHead === 'circulator', R = Math.min(x, circ ? H * .34 : H * .24, (H - bh) / 2.05), cy = y - R, td = circ ? Math.min(D * .8, R * 1.5) : Math.min(D * .42, R * .55), zc = circ ? 0 : Math.min(z - td / 2, R * .12), zf = zc + td / 2, zb = zc - td / 2;
    if (R < 12) return;
    k.rod(circ ? s.finish : 'metal', circ ? s.color : '#c3c6ca', [0, -y + bh * .8, circ ? 0 : zb - Math.min(20, D * .06)], [0, cy - (circ ? R * .9 : 0), circ ? 0 : zb - Math.min(20, D * .06)], circ ? Math.min(30, rb * .2) : 13, circ ? Math.min(26, rb * .17) : 11, 14);
    if (circ) { turn(k, s.finish, s.color, [[.001, zb], [.55, zb], [.8, zb + td * .12], [.96, zb + td * .4], [1, zb + td * .8], [.97, zf]], 0, cy, 0, R, R, 40, 'z'); k.disc('dark', '#1a1b1e', 0, cy, zf - 4, R * .93, 5, 'z', 40); for (const f of [.93, .7, .47]) ring(k, s.finish, f > .9 ? s.color : wire, 0, cy, zf - 2, R * f, R * f, f > .9 ? 5 : 2.5, 'z', 40, 6); for (let i = 0; i < 12; i++) { const a = i * PI / 6; k.rod(s.finish, wire, [Math.cos(a) * R * .2, cy + Math.sin(a) * R * .2, zf - 1], [Math.cos(a + .5) * R * .92, cy + Math.sin(a + .5) * R * .92, zf - 2], 1.8, 1.8, 4); } k.disc(s.finish, s.color, 0, cy, zf - 1, R * .22, 6, 'z', 24); return; }
    for (const [zr, m] of [[zf, 1], [zb, -1]]) { ring(k, s.finish, s.color, 0, cy, zr - m * 4, R - 4, R - 4, 4, 'z', 44, 6); for (let i = 0; i < 28; i++) { const a = i * PI / 14; k.rod('metal', '#aeb2b7', [Math.cos(a) * R * .2, cy + Math.sin(a) * R * .2, zr], [Math.cos(a) * (R - 5), cy + Math.sin(a) * (R - 5), zr - m * 4], 1.1, 1.1, 3); } }
    ring(k, s.finish, s.color, 0, cy, zc, R - 2, R - 2, 5, 'z', 44, 6); k.disc(s.finish, s.color, 0, cy, zf, R * .22, 5, 'z', 24);
    for (let i = 0; i < 5; i++) { const q = new g.THREE.SphereGeometry(1, 10, 6); q.scale(R * .4, R * .2, Math.max(2, td * .06)); q.rotateX(.4); q.translate(R * .47, 0, 0); q.rotateZ(i * PI * .4 + .3); q.translate(0, cy, zc); k.add('plastic', '#aab6c2', q); } // 날개
    k.disc('plastic', '#aab6c2', 0, cy, zc, R * .16, td * .4, 'z', 20); turn(k, s.finish, s.color, [[.001, zb - Math.min(D * .34, R * .7)], [.7, zb - Math.min(D * .34, R * .7)], [1, zb - Math.min(D * .2, R * .4)], [1, zb]], 0, cy, 0, R * .3, R * .3, 24, 'z'); // 모터
    for (let i = 0; i < 4; i++) k.disc('plastic', shade(s.color, .75), (i - 1.5) * Math.min(22, rb * .2), -y + bh * .8, rb * .55, Math.min(7, rb * .06), 5, 'y', 12);
  },
  // 정수기: 조리대에 올리는 좁고 깊은 것, 또는 키 큰 스탠드
  waterpurifier(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, r = Math.min(12, Math.min(W, D) * .1);
    if (H > 800) {
      const zf = z - Math.min(7, D * .03), n0 = y - H * .42, n1 = y - H * .22; k.box(s.finish, s.color, -x, x, -y + 10, y, -z, zf, { r, seg: 2 }); feet(k, W, H, D, 10);
      k.box('dark', '#2b2f34', -x * .8, x * .8, n0, n1, zf - 2, zf + 1.5, { r: 5 }); k.box('plastic', shade(s.color, .88), -x * .72, x * .72, n0 - Math.min(16, H * .015), n0 + 3, zf - 2, z, { r: 3 });
      for (const [e, c] of [[-1, '#3f6fb5'], [1, '#c0453c']]) { k.rod('metal', '#b9bcc0', [e * x * .3, n1, z - 9], [e * x * .3, n1 - Math.min(44, H * .04), z - 9], 8, 8, 10); k.disc('plastic', c, e * x * .3, n1 + 1, z - 5, Math.min(12, W * .04), 8, 'z', 16); }
      k.box(s.finish, s.frontColor, -x + r + 4, x - r - 4, -y + H * .06, n0 - H * .05, zf - 1, zf + 2.5, { r: 4 }); if (s.controls !== 'none') k.box('screen', s.controlColor, -x * .6, x * .6, n1 + H * .04, n1 + H * .1, zf - 1, zf + 1.5, { r: 2 });
      return;
    }
    const zm = lerp(-z, z, .56), hy = y - H * .36, ty = -y + Math.min(40, H * .1);
    k.box(s.finish, s.color, -x, x, -y, y, -z, zm, { r, seg: 2 }); k.box(s.finish, s.color, -x, x, hy, y - 1.2, zm - r * 2, z - 1.2, { r, seg: 2 }); k.box('plastic', shade(s.color, .93), -x, x, -y, ty, zm - r * 2, z, { r: Math.min(r, 8), seg: 2 });
    plain(k, 'plastic', shade(s.color, .86), -x + 3, x - 3, ty, hy, zm - 1, zm + 1.5); slats(k, 'dark', '#3a3d42', -x * .7, x * .7, ty - 1, ty + 1.2, zm + D * .06, z - D * .06, 7, 2, .5); // 물받이
    k.rod('metal', '#b9bcc0', [0, hy + 2, lerp(zm, z, .6)], [0, hy - Math.min(26, H * .07), lerp(zm, z, .6)], Math.min(9, W * .05), Math.min(8, W * .045), 12);
    if (s.controls === 'front') k.box('screen', s.controlColor, -x * .72, x * .72, lerp(hy, y, .25), lerp(hy, y, .78), z - 2.2, z, { r: 3 }); else if (s.controls !== 'none') k.box('screen', s.controlColor, -x * .72, x * .72, y - 2.2, y, lerp(zm, z, .15), z - D * .04, { r: 2 });
  },
  // TV와 모니터: 얇은 화면과 받침(양쪽 발, 가운데 기둥, 바닥 기둥, 없음)
  tv(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, mon = s.type === 'monitor', st = D > 90 || s.tvStand === 'pole' ? s.tvStand : s.tvStand === 'wall' ? 'wall' : 'thin', leg = '#3a3c40';
    const sh = st === 'wall' || st === 'thin' && s.tvStand === 'wall' ? 0 : st === 'pole' ? Math.max(0, H - Math.min(H * .6, W * .62)) : st === 'center' ? Math.min(H * (mon ? .24 : .1), mon ? 150 : 90) : Math.min(H * .1, 90);
    const t = st === 'wall' ? D : Math.min(D * (st === 'thin' ? .6 : .3), mon ? 45 : 55), zc = st === 'pole' ? Math.max(0, z - t / 2 - 2) : 0, zb = zc - t / 2, zf = zc + t / 2, ph = H - sh, ch = Math.min(mon ? 16 : 11, ph * .04);
    k.box('plastic', s.color, -x, x, -y + sh, y, zb, zf, { r: Math.min(5, t / 3) }); k.box('screen', '#0c0f14', -x + Math.min(8, W * .01), x - Math.min(8, W * .01), -y + sh + ch, y - Math.min(8, ph * .02), zf - 3, zf + (zf < z - 1 ? 1 : 0), { r: .5 });
    if (st !== 'wall' && zb > -z + 6) k.box('plastic', shade(s.color, .8), -x * .56, x * .56, -y + sh + ph * .1, -y + sh + ph * .62, zb - Math.min(34, (zb + z) * .55), zb + 2, { r: 6, seg: 2 }); // 뒤의 두꺼운 부분
    if (st === 'feet' || st === 'thin') for (const e of [-1, 1]) { k.box('metal', leg, e * x * .66 - 14, e * x * .66 + 14, -y + 8, -y + sh + 20, zc - Math.min(12, t / 2), zc + Math.min(12, t / 2), { r: 2 }); k.box('metal', leg, e * x * .66 - 16, e * x * .66 + 16, -y, -y + 12, -z, z, { r: 4 }); }
    if (st === 'center') { const bw = Math.min(x * (mon ? .5 : .42), mon ? 140 : 260), nz = Math.max(-z + 4, zb - Math.min(46, (zb + z) * .7)); k.box('metal', leg, -bw, bw, -y, -y + Math.min(12, sh * .4 + 2), -z * (mon ? .85 : .95), z * (mon ? .85 : .95), { r: 5, seg: 2 }); k.box('metal', leg, -Math.min(bw * .3, mon ? 30 : 48), Math.min(bw * .3, mon ? 30 : 48), -y + 6, -y + sh + ph * (mon ? .5 : .2), nz, nz + Math.min(26, t), { r: 4 }); if (mon) k.box('metal', leg, -Math.min(bw * .45, 50), Math.min(bw * .45, 50), -y + sh + ph * .4, -y + sh + ph * .6, nz, zb + 2, { r: 4 }); }
    if (st === 'pole') { const bw = Math.min(x * .55, 280), ch2 = Math.min(44, H * .04), pz = Math.max(-z + 26, zb - 34); k.box('metal', '#e7e7e4', -bw, bw, -y + ch2, -y + ch2 + Math.min(24, H * .02), -z, z, { r: 10, seg: 2 }); for (const e of [-1, 1]) for (const f of [-1, 1]) k.disc('plastic', FOOT, e * (bw - 28), -y + ch2 / 2, f * (z - Math.min(30, D * .2)), ch2 / 2, 16, 'x', 14); k.rod('metal', '#e7e7e4', [0, -y + ch2, pz], [0, -y + sh + ph * .5, pz], 24, 22, 16); k.box('metal', '#e7e7e4', -60, 60, -y + sh + ph * .35, -y + sh + ph * .65, pz - 10, zb + 2, { r: 6 }); }
  },
  // 스피커: 유닛이 보이는 상자. 가로로 길면 사운드바
  speaker(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2;
    if (W > H * 2.6) { const r = Math.min(H, D) * .32; k.box(s.finish, s.color, -x, x, -y, y, -z, z - 2, { r, seg: 3 }); k.box('fabric', shade(s.frontColor, .8), -x + Math.min(40, W * .05), x - Math.min(40, W * .05), -y + H * .12, y - H * .12, z - r, z, { r: Math.min(r * .7, H * .3), seg: 2 }); for (let i = 0; i < 4; i++) k.disc('plastic', '#6f7379', (i - 1.5) * Math.min(30, W * .03), y - .8, 0, Math.min(6, H * .08), 2, 'y', 12); return; }
    const ft = H > 700 ? Math.min(24, H * .03) : Math.min(8, H * .03), zf = z - Math.min(10, D * .05), n = s.drivers, cover = s.vent === 'holes' || s.vent === 'grille';
    k.box(s.finish, s.color, -x, x, -y + ft, y, -z, zf, { r: Math.min(8, W * .04), seg: 2, grain: 1 }); H > 700 ? k.box('dark', '#1c1d1f', -x, x, -y, -y + ft + 2, -z, z - 4, { r: 4 }) : feet(k, W, H, D, ft, 24);
    k.box(s.frontColor === s.color ? 'plastic' : s.finish, s.frontColor === s.color ? shade(s.color, .82) : s.frontColor, -x + 4, x - 4, -y + ft + 4, y - 4, zf - 1, zf + 3, { r: 4 });
    if (cover) { k.box('fabric', '#2b2c2f', -x + 9, x - 9, -y + ft + 9, y - 9, zf + 2, z, { r: 6, seg: 2 }); return; }
    const top = y - H * .05, bot = -y + ft + H * (n < 3 && H > W * 1.5 ? .18 : .05), small = n > 1 ? Math.min(W * .16, (top - bot) * .12) : 0, cell = (top - bot - small * 2.6) / Math.max(1, n - (small ? 1 : 0));
    if (small) cone(k, 0, top - small * 1.3, zf + 4, small, '#55585d');
    for (let i = 0; i < n - (small ? 1 : 0); i++) cone(k, 0, top - small * 2.6 - cell * (i + .5), zf + 4, Math.min(W * .38, cell * .44));
    if (n < 3 && H > W * 1.5) k.disc('dark', '#0e0f10', 0, -y + ft + H * .09, zf + 2, Math.min(W * .11, H * .05), 4, 'z', 20); // 저음 구멍
  },
  // 컴퓨터 본체: 앞의 그물 판과 옆 유리
  pc(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, ft = Math.min(14, H * .04), zf = z - Math.min(8, D * .03);
    k.box(s.finish, s.color, -x, x - 1.5, -y + ft, y - 1.5, -z, zf, { r: 6, seg: 2 }); for (const q of [-1, 1]) k.box('plastic', FOOT, -x + 6, x - 6, -y, -y + ft + 2, q * (z - D * .16) - 14, q * (z - D * .16) + 14, { r: 3 });
    k.box('plastic', shade(s.frontColor, .85), -x + 3, x - 3, -y + ft + 3, y - 3, zf - 1, z - 1, { r: 4 });
    if (s.vent === 'holes') dots(k, 'dark', '#0c0d0e', -x * .72, x * .72, -y + ft + H * .08, y - H * .16, z - 2, z, Math.max(20, W * .13)); if (s.vent === 'grille') slats(k, 'dark', '#0c0d0e', -x * .72, x * .72, -y + ft + H * .08, y - H * .16, z - 2, z, W / 26, 0, .4);
    k.disc('metal', STEEL, 0, y - H * .075, z - 1, Math.min(9, W * .05), 3, 'z', 16); plain(k, 'screen', s.controlColor === INK ? '#58c7f3' : s.controlColor, x - Math.min(14, W * .07), x - Math.min(9, W * .045), -y + ft + H * .08, y - H * .16, z - 1.5, z); // 전원 단추와 불빛
    if (s.glassFront) k.box('screen', '#1a1d22', x - 3, x, -y + ft + H * .06, y - H * .05, -z + D * .06, zf - D * .06, { r: 2 }); else slats(k, 'dark', '#0c0d0e', x - 2.5, x, -y + ft + H * .2, y - H * .3, -z + D * .2, zf - D * .3, 9, 1, .4);
    plain(k, 'dark', '#0c0d0e', -x * .7, x * .7, y - 2.5, y, -z + D * .15, zf - D * .3);
  },
  // 프린터와 복합기: 아래 용지함, 종이 나오는 곳, 위의 스캐너 덮개와 조작부
  printer(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, multi = H > 190, lh = multi ? Math.min(90, H * .24) : 0, yt = y - lh, zf = z - Math.min(5, D * .02), r = Math.min(10, Math.min(W, H, D) * .1), bh = yt + y;
    k.box(s.finish, s.color, -x, x, -y, yt, -z, zf, { r, seg: 2 });
    if (multi) { k.box('dark', '#3a3d42', -x + 6, x - 6, yt - 3, yt + 3, -z + 6, zf - D * .14, { r: 1 }); k.box(s.finish, shade(s.color, .96), -x + 3, x - 3, yt + 2, y - lh * .45, -z + 3, zf - D * .13, { r: Math.min(8, lh * .2), seg: 2 }); k.box(s.finish, s.topColor, -x + W * .06, x - W * .3, y - lh * .5, y, -z + D * .1, zf - D * .28, { r: Math.min(8, lh * .2), seg: 2 }); plain(k, 'dark', '#2b2d31', -x + W * .1, x - W * .34, y - lh * .3, y - lh * .18, zf - D * .29, zf - D * .27); }
    k.box('screen', s.controlColor, multi ? x * .05 : -x * .4, multi ? x * .85 : x * .4, yt - 1, yt + 2.5, zf - D * .11, zf - D * .02, { r: 1.5 }); // 조작부
    k.box('dark', '#1f2125', -x * .74, x * .74, -y + bh * .46, -y + bh * .68, zf - 3, zf + 1.2, { r: 3 }); k.box(s.finish, shade(s.color, .93), -x * .56, x * .56, -y + bh * .46, -y + bh * .46 + Math.min(8, H * .03), zf - 30, z, { r: 2 }); // 종이 나오는 곳과 받침
    k.box(s.finish, shade(s.frontColor, .95), -x + 10, x - 10, -y + Math.min(8, H * .03), -y + bh * .3, zf - 2, z - 1, { r: 3 }); k.box('dark', shade(s.frontColor, .5), -x * .3, x * .3, -y + bh * .17, -y + bh * .24, z - 2.5, z, { r: 2 });
  },
  // 로봇청소기: 낮으면 청소기만, 높으면 먼지 통이 있는 스테이션에 세워 둔 모습
  robovac(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2;
    const bot = (cz, R, a, b, c) => { const tur = Math.min(20, (b - a) * .22), t = b - tur; turn(k, s.finish, c, pill(a + Math.min(8, (b - a) * .1), t, 3, Math.min(10, (t - a) * .3), R), 0, 0, cz, R, R, 44); turn(k, 'dark', '#1d1f22', [[.9, a], [.9, a + Math.min(10, (b - a) * .14)]], 0, 0, cz, R, R, 36); turn(k, 'screen', shade(c, .3), [[.001, t - .4], [.72, t - .4], [.72, t + .4]], 0, 0, cz, R, R, 36); turn(k, 'plastic', shade(c, .55), pill(t - 1, b, 1, 3, R * .24, .24), 0, 0, cz - R * .3, R, R, 24); ring(k, 'dark', '#2f3135', 0, lerp(a, t, .55), cz, R * 1.002, R * 1.002, 1.6, 'y', 44, 6); };
    if (H < 170) return bot(0, Math.min(x, z), -y, y, s.color);
    const rh = Math.min(40, H * .1), td = clamp(D * .42, 40, D * .62), zt = -z + td, r = Math.min(20, Math.min(W, td) * .12), bh = Math.min(100, H * .28), R = Math.min(x * .96, (D - td * .55) / 2, 180);
    k.box(s.finish, s.color, -x, x, -y, y, -z, zt, { r, seg: 2 }); k.box('plastic', shade(s.color, .9), -x, x, -y, -y + rh, zt - r * 2, z, { r: Math.min(8, rh * .3), seg: 2 });
    k.box('dark', '#1d1f22', -x * .84, x * .84, -y + rh, -y + rh + bh * 1.15, zt - 3, zt + 1.5, { r: 4 }); plain(k, 'dark', '#3a3d42', -x + 4, x - 4, y - H * .16, y - H * .16 + 3, zt - 1, zt + .6); // 청소기가 들어가는 곳과 뚜껑 이음선
    for (const e of [-1, 1]) k.box('plastic', shade(s.color, .93), e < 0 ? -x + 8 : 4, e < 0 ? -4 : x - 8, y - 3, y, -z + 8, zt - 8, { r: 2 }); // 물통 뚜껑
    bot(z - R, R, -y + rh * .45, -y + rh * .45 + bh, s.frontColor);
  },
  // 거치대에 세운 무선 청소기: 받침, 기둥, 긴 관, 위의 먼지 통과 손잡이
  vacuum(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, c = s.color, bx = Math.min(x, 150), pz = -z + Math.min(40, D * .16), wz = Math.min(z - 40, pz + Math.min(120, D * .4)), by = y - H * .2, br = Math.min(52, W * .2, D * .16);
    k.box('plastic', '#d9dadc', -bx, bx, -y, -y + Math.min(16, H * .02), -z, z, { r: 8, seg: 2 }); k.rod('metal', '#d9dadc', [0, -y + 10, pz], [0, by + br, pz], Math.min(14, W * .06), Math.min(12, W * .05), 12); k.box('plastic', '#d9dadc', -Math.min(bx, 46), Math.min(bx, 46), by - br * .4, by + br * 1.2, pz - 14, pz + Math.min(44, D * .16), { r: 6, seg: 2 });
    k.box(s.finish, shade(c, .9), -Math.min(x, 125), Math.min(x, 125), -y + Math.min(18, H * .02), -y + Math.min(66, H * .07), wz - Math.min(40, D * .14), Math.min(z, wz + Math.min(110, D * .38)), { r: 12, seg: 2 }); // 바닥 솔
    k.rod('metal', shade(c, 1.15), [0, -y + Math.min(60, H * .06), wz], [0, by - br * .6, wz], Math.min(16, W * .07), Math.min(16, W * .07), 14);
    turn(k, 'screen', '#3a4048', pill(wz - br * .2, Math.min(z, wz + br * 2.2), 4, br * .5, br), 0, by, 0, br, br, 28, 'z'); turn(k, s.finish, c, pill(wz - br * 1.5, wz - br * .1, br * .3, 4, br, 1.08), 0, by, 0, br, br, 28, 'z'); // 먼지 통과 모터
    k.box('plastic', '#2b2d31', -Math.min(17, W * .07), Math.min(17, W * .07), by - br * 2.6, by - br * .6, wz - br * 1.5, wz - br * .7, { r: 6, seg: 2 }); k.box(s.finish, shade(c, .8), -Math.min(24, W * .1), Math.min(24, W * .1), by - br * 3.3, by - br * 2.5, wz - br * 1.7, wz - br * .2, { r: 6, seg: 2 }); // 손잡이와 배터리
  },
  // 그 밖의 가전: 둥근 상자나 원통에 표시창과 바람 구멍
  appliance(k, s, W, H, D) {
    if (s.casing === 'cylinder') return g.FurnModel.make.purifier(k, s, W, H, D);
    const x = W / 2, y = H / 2, z = D / 2, r = s.casing === 'soft' ? Math.min(W, H, D) * .22 : Math.min(22, Math.min(W, H, D) * .12), roll = s.carry === 'caster' || s.carry === 'both', lift = roll ? Math.min(36, H * .08) : Math.min(14, H * .03), tall = H > W * 1.3, c = s.controls;
    k.box(s.finish, s.color, -x, x, -y + lift, y, -z, z - 8, { r, seg: 3 }); roll ? wheels(k, W, H, D, lift) : feet(k, W, H, D, lift, r + 14);
    k.box(s.finish, shade(s.frontColor, .97), -x + r, x - r, -y + H * .1, y - H * (tall ? .16 : .1), z - 12, z - 2, { r: 4 });
    if (c === 'front') k.box('screen', s.controlColor, tall ? -x * .5 : x * .42, x * (tall ? .5 : .86) - (tall ? 0 : r * .4), y - H * (tall ? .12 : .75), y - H * (tall ? .06 : .2), z - 10, z, { r: 2 });
    if (c === 'top') k.box('screen', s.controlColor, -x * .5, x * .5, y - 3, y, z - D * .34, z - D * .12, { r: 1.5 }); if (c === 'side') k.box('screen', s.controlColor, x * .5, x - r - 6, -y + H * .2, y - H * .2, z - 4, z - .5, { r: 2 });
    if (c === 'bottom') k.box('screen', s.controlColor, -x * .6, x * .6, -y + lift + H * .04, -y + lift + H * .12, z - 10, z, { r: 2 });
    const va = -y + H * .15, vb = -y + H * (tall ? .36 : .5), vx = (x - r - 24) * (c === 'front' && !tall ? .6 : 1), vo = c === 'front' && !tall ? -(x - r - 24) * .4 : 0;
    if (s.vent === 'grille') slats(k, 'dark', shade(s.color, .55), vo - vx, vo + vx, va, vb, z - 6, z - 1, (vb - va) / 20, 1, .45); if (s.vent === 'holes') dots(k, 'dark', shade(s.color, .5), vo - vx, vo + vx, va, vb, z - 6, z - 1, 24); if (s.vent === 'round') port(k, s.finish, shade(s.color, .96), vo, (va + vb) / 2, z - 1, Math.min(vx, (vb - va) / 2));
    if (s.carry === 'handle' || s.carry === 'both') for (const e of [-1, 1]) k.box('dark', '#2f3135', e < 0 ? -x : x - 5, e < 0 ? -x + 5 : x, y - H * .2, y - H * .13, -Math.min(70, D * .24), Math.min(70, D * .24), { r: 2 });
  },
} });
})(typeof window === 'undefined' ? globalThis : window);
