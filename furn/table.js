// 책상, 식탁, 화장대, 테이블. 그리는 법만 담는다. 종류와 변수의 형식은 shapes/table.js에 있다.
// make의 함수는 (k, s, W, H, D)를 받는다. k는 조각을 모으는 통(furnmodel.js의 kit), s는 빈 곳까지 채운 생김새, W, H, D는 바깥 가로, 높이, 세로(mm).
// 좌표는 x 가로, y 위, z 앞이고 원점은 상자 가운데다. 통이 모든 꼭짓점을 바깥 치수 안으로 누르므로 판정한 크기를 넘지 않는다.
(function (g) {
const { clamp, lerp, shade, HOLD, EDGE, front, legs, legSize } = g.FurnModel.lib, PI = Math.PI;
g.FurnModel.family({ kind: { desk: 'table', vanity: 'table' }, make: {
  // 책상, 식탁, 화장대
  table(k, s, W, H, D) {
    const x = W / 2, z = D / 2, y = H / 2, mirror = s.type === 'vanity' && H > 1000, base = mirror ? Math.min(760, H * .56) : H, yt = -y + base, tt = s.topThick || (s.type === 'desk' ? 25 : Math.min(36, base * .09)), yu = yt - tt, lw = s.legs === 'block' ? clamp(Math.min(W, D) * .09, 40, 70) : 45, over = ['taper', 'metal'].includes(s.legs) ? 20 : 0, edge = s.edgeColor;
    if (s.round) { const q = new g.THREE.CylinderGeometry(1, 1, tt, 64); q.scale(x, 1, z); q.translate(0, yt - tt / 2, 0); k.add(s.topFinish, s.topColor, q, { grain: 0 }); }
    else { const i = edge ? 3 : 0; if (edge) k.box('wood', edge, -x, x, yu, yt - 1, -z, z, { r: 2 }); k.box(s.topFinish, s.topColor, -x + i, x - i, edge ? yt - 4 : yu, yt, -z + i, z - i, { r: edge ? 1 : Math.min(6, tt / 3) }); }
    const lx = s.round ? x * .72 : x, lz = s.round ? z * .72 : z, sides = { left: s.left, right: s.right }, cw = Math.min(W * .34, 420), has = s.left || s.right;
    for (const e of ['left', 'right']) if (sides[e]) { // 책상 아래 서랍장
      const a = e === 'left' ? -x : x - cw, b = a + cw, hp = HOLD[s.handle] || 0, zf = z - 4 - hp, t = 18; for (const q of [a, b - t]) k.box(s.finish, s.color, q, q + t, -y, yu, -z + 2, zf, { grain: 1, r: 2 }); k.box(s.finish, s.color, a + t, b - t, -y + 30, -y + 48, -z + 2, zf - 4, { r: 1 }); k.box(s.finish, s.color, a + t, b - t, -y, -y + 32, zf - 34, zf - 16, { r: 1 }); k.box(s.finish, s.color, a + t, b - t, -y + 30, yu, -z + 2, -z + 8, { r: .5 });
      front(k, s, sides[e], a + t, b - t, -y + 34, yu, -z + 6, zf, { flushTop: true });
    }
    if (s.mid) { const a = (s.left ? -x + cw : -lx + lw + over) + 2, b = (s.right ? x - cw : lx - lw * .7 - over) - 2, h = Math.min(120, base * .16), hp = HOLD[s.handle] || 0; k.box(s.finish, s.color, a, b, yu - h, yu - h + 12, -z + 60, z - 30 - hp, { r: 1 }); for (const q of [a, b - 14]) k.box(s.finish, s.color, q, q + 14, yu - h, yu, -z + 60, z - 26 - hp, { r: 1 }); front(k, s, [s.mid], a, b, yu - h, yu - 1, -z + 60, z - 6 - hp, { flushTop: true }); }
    else if (['block', 'taper'].includes(s.legs) && s.type !== 'desk' && !s.shelf && base > 500 && !s.round) for (const e of [-1, 1]) { const h = 70, i = over + lw * .3; k.box(s.legFinish, s.legColor, -lx + lw + i * .5, lx - lw - i * .5, yu - h, yu, e < 0 ? -lz + i : lz - i - 20, e < 0 ? -lz + i + 20 : lz - i, { r: 1, ao: () => .85 }); k.box(s.legFinish, s.legColor, e < 0 ? -lx + i : lx - i - 20, e < 0 ? -lx + i + 20 : lx - i, yu - h, yu, -lz + lw, lz - lw, { r: 1, ao: () => .85 }); }
    if (s.shelf) { const y1 = -y + base * (base < 420 ? .36 : .28); k.box(s.topFinish, s.topColor, -lx + 4, lx - 4, y1 - 16, y1 + 16, -lz + 6, lz - 6, { r: 2, ao: () => .85 }); }
    if (s.screen) { const h = Math.min(300, base * .42); k.box('paint', s.screen, -lx + lw, lx - lw, yu - h, yu - 4, -lz + 34, -lz + 50, { r: 2 }); }
    if (has && s.left && s.right) { /* 양쪽 서랍장이 다리다 */ }
    else if (has) { const q = { ...s, midLeg: false }; if (s.legs === 'sled') legs(k, q, -x, x, -y, yu, -z + 10, z - 10, { only: [s.left ? x - 16 : -x + 16] }); else legs(k, q, s.left ? x - lw : -x, s.left ? x : -x + lw, -y, yu, -z + 4, z - 4, { w: lw }); }
    else legs(k, s, -lx + over, lx - over, -y, yu, -lz + over, lz - over, { w: lw });
    if (['metal', 'sled'].includes(s.legs) && !has) for (const e of [-1, 1]) { k.box('metal', s.legColor, -lx + over + 14, lx - over - 14, yu - 28, yu, e < 0 ? -lz + over + 4 : lz - over - 24, e < 0 ? -lz + over + 24 : lz - over - 4, { r: 2 }); k.box('metal', s.legColor, e < 0 ? -lx + over + 4 : lx - over - 24, e < 0 ? -lx + over + 24 : lx - over - 4, yu - 28, yu, -lz + over + 14, lz - over - 14, { r: 2 }); }
    if (mirror) { const w = Math.min(W * .62, 620) / 2, a = yt + 14, b = y; k.box(s.finish, s.color, -w, w, a, b, -z + 4, -z + 24, { r: 6, seg: 2 }); k.box('mirror', '#dfe6ea', -w + 20, w - 20, a + 20, b - 20, -z + 23, -z + 26, { r: 1 }); for (const e of [-1, 1]) k.box(s.finish, s.color, e * w * .6 - 12, e * w * .6 + 12, yt - 2, a + 20, -z + 2, -z + 20, { r: 2 }); }
  },
} });
})(typeof window === 'undefined' ? globalThis : window);
