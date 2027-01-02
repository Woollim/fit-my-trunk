// 소파와 1인 안락의자. 그리는 법만 담는다. 종류와 변수의 형식은 shapes/sofa.js에 있다.
// make의 함수는 (k, s, W, H, D)를 받는다. k는 조각을 모으는 통(furnmodel.js의 kit), s는 빈 곳까지 채운 생김새, W, H, D는 바깥 가로, 높이, 세로(mm).
// 좌표는 x 가로, y 위, z 앞이고 원점은 상자 가운데다. 통이 모든 꼭짓점을 바깥 치수 안으로 누르므로 판정한 크기를 넘지 않는다.
(function (g) {
const { clamp, lerp, shade, HOLD, EDGE, front, legs, legSize } = g.FurnModel.lib, PI = Math.PI;
g.FurnModel.family({ kind: {}, make: {
  sofa(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, f = s.finish, c = s.color, one = s.type === 'armchair', n = one ? 1 : s.seats, lh = s.legs === 'none' ? 0 : s.legHeight || Math.min(110, H * .14), arm = clamp(W * (one ? .17 : .1), 70, 230), sh = clamp(H * .54, 300, 460), ys = -y + sh, ah = -y + clamp(H * .72, sh + 60, 660), bt = clamp(D * .24, 130, 260), base = -y + lh, L = -x + arm, R = x - arm, dd = c2 => shade(c, c2), reach = s.chaise && D > 1200 ? Math.min(950, D * .6) : D, zf = -z + reach;
    k.box(f, dd(.92), -x + 6, x - 6, base, ys - 130, -z + 8, zf - 8, { r: 14, seg: 2 });
    k.box(f, c, -x + 10, x - 10, base, -y + H * .9, -z, -z + bt * .7, { r: 34, seg: 3 }); // 등받이 틀
    for (const e of [-1, 1]) if (!(s.chaise && reach < D && e === (s.chaise === 'right' ? 1 : -1))) k.box(f, c, e < 0 ? -x : R, e < 0 ? L : x, base, ah, -z + 4, zf, { r: Math.min(45, arm * .32), seg: 3 }); else k.box(f, c, e < 0 ? -x : R, e < 0 ? L : x, base, ah, -z + 4, -z + reach * .9, { r: 40, seg: 3 });
    const sw = (R - L) / n;
    if (sw > 12) for (let i = 0; i < n; i++) { const a = L + sw * i + 3, b = a + sw - 6, long = s.chaise && i === (s.chaise === 'right' ? n - 1 : 0); k.pad(f, c, a, b, ys - 145, ys, -z + bt * .7, long ? z - 2 : zf - 2, 42, .1); if (long && reach < D) k.box(f, dd(.92), a, b, base, ys - 130, zf - 20, z - 8, { r: 14, seg: 2 }); // 등 쿠션은 살짝 눕힌다
      const h = y - ys + 20, q = k.round(a + 2, b - 2, -h / 2, h / 2, -bt * .36, bt * .36, 52, 3, 0), P = q.attributes.position; for (let v = 0; v < P.count; v++) { const u = 2 * (P.getX(v) - (a + b) / 2) / (b - a), w = 2 * P.getY(v) / h; P.setZ(v, P.getZ(v) * (1 + .22 * (1 - u * u) * (1 - w * w))); } q.rotateX(-.14); q.translate(0, ys + h / 2 - 22, -z + bt * .92); q.computeVertexNormals(); k.add(f, c, q); }
    if (lh) for (const px of n > 2 ? [-x + 40, 0, x - 40] : [-x + 40, x - 40]) for (const pz of [-z + 50, zf - 50]) s.legs === 'block' ? k.box(s.legFinish, s.legColor, px - 24, px + 24, -y, base + 4, pz - 24, pz + 24, { grain: 1 }) : k.rod(s.legs === 'metal' ? 'metal' : s.legFinish, s.legColor, [px, -y, pz], [px, base + 4, pz], s.legs === 'metal' ? 11 : 13, s.legs === 'metal' ? 11 : 22);
  },
  armchair(k, s, W, H, D) { const M = g.FurnModel.make; (s.bent ? M.bent : M.sofa)(k, s, W, H, D); },
} });
})(typeof window === 'undefined' ? globalThis : window);
