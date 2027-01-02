// 수납 가구: 책장, 서랍장, 수납장, 옷장, 거실장. 그리는 법만 담는다. 종류와 변수의 형식은 shapes/storage.js에 있다.
// make의 함수는 (k, s, W, H, D)를 받는다. k는 조각을 모으는 통(furnmodel.js의 kit), s는 빈 곳까지 채운 생김새, W, H, D는 바깥 가로, 높이, 세로(mm).
// 좌표는 x 가로, y 위, z 앞이고 원점은 상자 가운데다. 통이 모든 꼭짓점을 바깥 치수 안으로 누르므로 판정한 크기를 넘지 않는다.
(function (g) {
const { clamp, lerp, shade, HOLD, EDGE, front, legs, legSize } = g.FurnModel.lib, PI = Math.PI;
g.FurnModel.family({ kind: { shelf: 'case', drawers: 'case', cabinet: 'case', wardrobe: 'case', tvbench: 'case' }, make: {
  // 책장, 서랍장, 옷장, 거실장, 냉장고: 상자에 앞면을 붙인다
  case(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, fridge = s.type === 'fridge', t = s.thick || (fridge ? 22 : 18), tt = s.topThick || t, lh = legSize(s, H), hp = HOLD[s.handle] && s.front.some(r => /[DPGM]/.test(r)) ? HOLD[s.handle] : 0, top = s.topColor !== s.color || s.topFinish !== s.finish, over = top ? 10 : 0, zf = z - hp, cx = x - over, post = s.legs === 'block' && lh > 0;
    if (fridge) k.box('dark', '#4b4f54', -x + 3, x - 3, -y + lh, y - 6, -z, zf - 60, { r: 6 });
    k.box(top ? s.topFinish : s.finish, top ? s.topColor : s.color, -x, x, y - tt, y, -z, top ? z : zf, { r: 3 });
    const yb = -y + lh, deep = (a, b, c) => clamp(1 - (zf - c) / D * .3, .7, 1);
    for (const e of [-1, 1]) k.box(s.finish, s.color, e < 0 ? -cx : cx - t, e < 0 ? -cx + t : cx, yb, y - tt, -z, zf, { grain: 1, r: 2, ao: (a, b, c) => Math.abs(a) > cx - 2 ? 1 : deep(a, b, c) });
    k.box(s.finish, s.color, -cx + t, cx - t, yb, yb + t, -z, zf - 1, { r: 2, ao: deep });
    if (!s.openBack && !fridge) k.box(s.finish, s.color, -cx + t, cx - t, yb + t, y - tt, -z, -z + 4, { r: .5 });
    const cover = s.front.every(r => !/O/.test(r)) && !s.front.some(r => /G/.test(r)), a = fridge ? 0 : t; // 문이나 서랍은 옆판 사이에 끼운다
    front(k, s, s.front, -cx + a, cx - a, yb + (cover ? 2 : t), y - tt - (cover ? 2 : 0), -z + 4, zf - (s.front.some(r => /O/.test(r)) && !cover ? 1 : fridge ? 0 : 2), { t: s.type === 'shelf' && s.thick ? Math.min(18, s.thick) : 18, metalFront: fridge, high: fridge ? 1 : undefined });
    legs(k, s, -cx, cx, -y, yb, -z, zf, { w: post ? 45 : 40 });
  },
} });
})(typeof window === 'undefined' ? globalThis : window);
