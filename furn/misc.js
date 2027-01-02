// 그 밖의 살림: 거울, 행거, 상자. 그리는 법만 담는다. 종류와 변수의 형식은 shapes/misc.js에 있다.
// make의 함수는 (k, s, W, H, D)를 받는다. k는 조각을 모으는 통(furnmodel.js의 kit), s는 빈 곳까지 채운 생김새, W, H, D는 바깥 가로, 높이, 세로(mm).
// 좌표는 x 가로, y 위, z 앞이고 원점은 상자 가운데다. 통이 모든 꼭짓점을 바깥 치수 안으로 누르므로 판정한 크기를 넘지 않는다.
(function (g) {
const { clamp, lerp, shade, HOLD, EDGE, front, legs, legSize } = g.FurnModel.lib, PI = Math.PI;
g.FurnModel.family({ kind: {}, make: {
  mirror(k, s, W, H, D) { const x = W / 2, y = H / 2, z = D / 2, e = Math.min(45, Math.min(W, H) * .08), zb = Math.min(D, 40), a = -z, b = D > 160 ? -z + 40 : z; for (const [p, q, u, v] of [[-x, -x + e, -y, y], [x - e, x, -y, y], [-x + e, x - e, -y, -y + e], [-x + e, x - e, y - e, y]]) k.box(s.finish, s.color, p, q, u, v, D > 160 ? z - zb : a, z, { r: 4 }); k.box('mirror', '#dfe6ea', -x + e - 2, x - e + 2, -y + e - 2, y - e + 2, z - Math.min(16, D * .5), z - Math.min(8, D * .25), { r: .5 }); k.box('wood', '#b99a70', -x + e * .5, x - e * .5, -y + e * .5, y - e * .5, z - Math.min(D * .8, 30), z - Math.min(16, D * .5) - 1, { r: .5 }); if (D > 160) for (const q of [-1, 1]) k.rod(s.finish, s.color, [q * (x - e), -y + 10, -z + 12], [q * (x - e), y * .3, z - zb], 11); },
  rack(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, r = 14, f = s.finish, c = s.color; for (const e of [-1, 1]) { k.rod(f, c, [e * (x - r), -y + 50, 0], [e * (x - r), y - r, 0], r); k.rod(f, c, [e * (x - r), -y + 55, -z + r], [e * (x - r), -y + 55, z - r], r); for (const q of [-1, 1]) k.disc('plastic', '#2a2b2e', e * (x - r), -y + 24, q * (z - 26), 24, 20, 'x', 18); }
    k.rod(f, c, [-x + r, y - r, 0], [x - r, y - r, 0], r); for (const q of [-1, 1]) k.rod(f, c, [-x + r, -y + 90, q * z * .5], [x - r, -y + 90, q * z * .5], 8);
  },
  box(k, s, W, H, D) { const x = W / 2, y = H / 2, z = D / 2, flat = Math.min(W, H, D) < 60, r = Math.min(flat ? 4 : 14, Math.min(W, H, D) * .2); if (flat) { k.box(s.finish, s.color, -x, x, -y, y, -z, z, { r }); return; } const h = Math.min(50, H * .16); k.box(s.finish, s.color, -x + 6, x - 6, -y, y - h - 3, -z + 6, z - 6, { r, seg: 2 }); k.box(s.finish, shade(s.color, .94), -x, x, y - h, y, -z, z, { r: Math.min(10, h * .3), seg: 2 }); for (const e of [-1, 1]) k.box('dark', shade(s.color, .5), e < 0 ? -x + 4 : x - 8, e < 0 ? -x + 8 : x - 4, y - h - 60, y - h - 34, -55, 55, { r: 1 }); },
} });
})(typeof window === 'undefined' ? globalThis : window);
