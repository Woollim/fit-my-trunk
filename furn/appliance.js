// 가전: 냉장고, 세탁기, TV, 그 밖의 가전. 그리는 법만 담는다. 종류와 변수의 형식은 shapes/appliance.js에 있다.
// make의 함수는 (k, s, W, H, D)를 받는다. k는 조각을 모으는 통(furnmodel.js의 kit), s는 빈 곳까지 채운 생김새, W, H, D는 바깥 가로, 높이, 세로(mm).
// 좌표는 x 가로, y 위, z 앞이고 원점은 상자 가운데다. 통이 모든 꼭짓점을 바깥 치수 안으로 누르므로 판정한 크기를 넘지 않는다.
(function (g) {
const { clamp, lerp, shade, HOLD, EDGE, front, legs, legSize } = g.FurnModel.lib, PI = Math.PI;
g.FurnModel.family({ kind: {}, make: {
  washer(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, n = H > W * 2.4 ? 2 : 1, h = H / n;
    for (let i = 0; i < n; i++) { const a = -y + h * i, b = a + h - (n > 1 ? 4 : 0), zf = z - 42, r = W * .285, cy = a + h * .47; k.box(s.finish, s.color, -x, x, a + 14, b, -z, zf, { r: 12, seg: 2 }); for (const p of [-1, 1]) for (const q of [-z + 50, zf - 50]) k.rod('plastic', '#2a2b2e', [p * (x - 50), a, q], [p * (x - 50), a + 20, q], 18);
      const t = new g.THREE.TorusGeometry(r, 24, 12, 48); t.translate(0, cy, zf + 14); k.add('metal', '#a9adb2', t); k.disc('screen', '#1b2026', 0, cy, zf + 8, r - 6, 18, 'z', 48); const d = new g.THREE.SphereGeometry(r * .82, 32, 12, 0, 2 * PI, 0, PI / 2); d.rotateX(PI / 2); d.scale(1, 1, .16); d.translate(0, cy, zf + 16); k.add('screen', '#2b333c', d);
      k.box('plastic', shade(s.color, .9), -x + 8, x - 8, b - h * .145, b - 12, zf - 2, zf + 3, { r: 2 }); k.disc('metal', '#9a9ea4', 0, b - h * .08, zf + 14, h * .038, 26, 'z', 32); k.box('screen', '#14171b', x * .3, x * .84, b - h * .11, b - h * .05, zf, zf + 5, { r: 1 }); k.box('plastic', shade(s.color, .82), -x + 22, -x * .32, b - h * .125, b - 26, zf, zf + 5, { r: 2 }); }
  },
  appliance(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, r = Math.min(22, Math.min(W, H, D) * .12); k.box(s.finish, s.color, -x, x, -y + Math.min(14, H * .03), y, -z, z - 8, { r, seg: 3 }); for (const p of [-1, 1]) for (const q of [-1, 1]) k.rod('plastic', '#2a2b2e', [p * (x - r - 14), -y, q * (z - r - 18)], [p * (x - r - 14), -y + 20, q * (z - r - 18)], Math.min(14, W * .05));
    const tall = H > W * 1.3; k.box(s.finish, shade(s.color, .97), -x + r, x - r, -y + H * .1, y - H * (tall ? .16 : .1), z - 12, z - 2, { r: 4 }); k.box('screen', '#15181c', tall ? -x * .5 : x * .42, x * (tall ? .5 : .86), y - H * (tall ? .12 : .75), y - H * (tall ? .06 : .2), z - 10, z, { r: 2 }); if (tall) for (let i = 0; i < 9; i++) k.box('dark', shade(s.color, .55), -x + r + 24, x - r - 24, -y + H * .15 + i * H * .022, -y + H * .15 + i * H * .022 + 5, z - 6, z - 1, { r: .5 });
  },
  tv(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, st = D > 90 ? Math.min(H * .14, 110) : 0, t = st ? Math.min(D * .3, 55) : D; k.box('plastic', s.color, -x, x, -y + st, y, -t / 2, t / 2, { r: Math.min(5, t / 3) }); k.box('screen', '#0c0f14', -x + 9, x - 9, -y + st + 14, y - 9, t / 2 - 3, t / 2 + (st ? 1 : 0), { r: .5 });
    if (st) for (const e of W > 800 ? [-1, 1] : [0]) { k.box('metal', '#3a3c40', e * x * .66 - (e ? 14 : 40), e * x * .66 + (e ? 14 : 40), -y + 8, -y + st + 20, -12, 12, { r: 2 }); k.box('metal', '#3a3c40', e * x * .66 - (e ? 16 : 130), e * x * .66 + (e ? 16 : 130), -y, -y + 12, -z, z, { r: 4 }); }
  },
  // 냉장고는 아직 수납 가구의 상자(case)를 빌려 그린다
  fridge(k, s, W, H, D) { g.FurnModel.make.case(k, s, W, H, D); },
} });
})(typeof window === 'undefined' ? globalThis : window);
