// 침대와 매트리스. 그리는 법만 담는다. 종류와 변수의 형식은 shapes/bed.js에 있다.
// make의 함수는 (k, s, W, H, D)를 받는다. k는 조각을 모으는 통(furnmodel.js의 kit), s는 빈 곳까지 채운 생김새, W, H, D는 바깥 가로, 높이, 세로(mm).
// 좌표는 x 가로, y 위, z 앞이고 원점은 상자 가운데다. 통이 모든 꼭짓점을 바깥 치수 안으로 누르므로 판정한 크기를 넘지 않는다.
(function (g) {
const { clamp, lerp, shade, HOLD, EDGE, front, legs, legSize } = g.FurnModel.lib, PI = Math.PI;
g.FurnModel.family({ kind: {}, make: {
  bed(k, s, W, H, D) {
    const flip = W > D * 1.25, w = flip ? D : W, l = flip ? W : D, G = []; // 긴 쪽이 길이. 머리는 뒤
    const q = !flip ? k : { box: (f, c, a, b, d, e, h, i, o = {}) => k.box(f, c, h, i, d, e, a, b, { ...o, grain: o.grain === 2 ? 0 : o.grain === 0 ? 2 : o.grain }), pad: (f, c, a, b, d, e, h, i, r, p) => k.pad(f, c, h, i, d, e, a, b, r, p) };
    const x = w / 2, y = H / 2, z = l / 2, head = s.headboard && H > 450, low = head ? Math.min(H * .42, 400) : s.mattress ? H * .55 : H, yr = -y + low, mt = head ? Math.min(240, Math.max(110, y - yr - 100)) : H - low, th = head ? 50 : 0;
    if (head) q.box(s.finish, s.color, -x, x, -y + 40, y, -z, -z + th, { r: 10, seg: 2, grain: 0 });
    for (const e of [-1, 1]) q.box(s.finish, s.color, e < 0 ? -x : x - 30, e < 0 ? -x + 30 : x, yr - Math.min(190, low * .55), yr, -z + th, z, { grain: 2, r: 4 });
    q.box(s.finish, s.color, -x + 30, x - 30, yr - Math.min(190, low * .55), yr, z - 30, z, { r: 4, grain: 0 });
    if (s.front) front(k, s, s.front, -W / 2 + 20, W / 2 - 20, -y + 20, yr - 20, -D / 2 + 60, D / 2);
    const lw = 60; for (const a of [-x, x - lw]) for (const b of [-z, z - lw]) q.box(s.legFinish, s.legColor, a, a + lw, -y, yr - 20, b, b + lw, { grain: 1 });
    if (s.mattress) { q.pad('fabric', '#f4f2ed', -x + 32, x - 32, yr - 60, yr + mt - 8, -z + th + 4, z - 32, 46, .04); q.pad('fabric', s.seatColor && s.seatColor !== s.color ? s.seatColor : '#dcd8cf', -x + 22, x - 22, yr - 20, yr + mt + 10, -z + th + l * .32, z - 24, 40, .05); for (const e of [-1, 1]) if (w > 1250 || e < 0) { const c = w > 1250 ? e * w * .23 : 0; q.pad('fabric', '#fbfaf7', c - 270, c + 270, yr + mt - 30, yr + mt + 95, -z + th + 30, -z + th + 400, 55, .45); } }
    else for (let i = 0; i < 13; i++) { const b = lerp(-z + th + 60, z - 110, i / 12); q.box('wood', '#d9bf94', -x + 30, x - 30, yr - 40, yr - 24, b, b + 60, { r: 2, grain: 0 }); }
  },
  mattress(k, s, W, H, D) { // 가장 얇은 변이 두께
    const x = W / 2, y = H / 2, z = D / 2, m = Math.min(W, H, D), r = Math.min(60, m * .3); k.box('fabric', s.color, -x, x, -y, y, -z, z, { r, seg: 3 });
    const e = shade(s.color, .72), a = [x, y, z].indexOf(m / 2), F = [x, y, z], ring = v => { const [u, w] = [0, 1, 2].filter(i => i !== a), c = r * .9, P = []; for (const [p, q] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) { const t = [[p * F[u], q * (F[w] - c)], [p * (F[u] - c * .3), q * (F[w] - c * .3)], [p * (F[u] - c), q * F[w]]]; for (const i of p * q > 0 ? [0, 1, 2] : [2, 1, 0]) { const o = [0, 0, 0]; o[u] = t[i][0] * .999; o[w] = t[i][1] * .999; o[a] = v; P.push(o); } } k.tube('fabric', e, P, 5, { closed: true, n: 90, tension: .1 }); }; ring(m / 2 - r * .75); ring(-m / 2 + r * .75);
  },
} });
})(typeof window === 'undefined' ? globalThis : window);
