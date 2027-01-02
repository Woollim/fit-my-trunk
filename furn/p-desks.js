// 제품 전용 모형: 일룸과 이케아 책상. 제품 목록과 알아보는 이름은 shapes/p-desks.js에 있다.
// models의 함수는 (k, s, W, H, D)를 받는다. k는 조각을 모으는 통(furnmodel.js의 kit), s는 빈 곳까지 채운 생김새, W, H, D는 바깥 가로, 높이, 세로(mm).
// 좌표는 x 가로, y 위, z 앞이고 원점은 상자 가운데다. 통이 모든 꼭짓점을 바깥 치수 안으로 누르므로 판정한 크기를 넘지 않는다. 로고와 상표는 그리지 않는다.
// 이케아 트로텐, 말름, 우테스펠라레는 제조사 제품 사진을 보고 만들었다. 이케아 베칸트와 일룸 네 가지는 사진을 보지 못해 알려진 모양대로 만들었다.
(function (g) {
const { clamp, lerp, shade } = g.FurnModel.lib, PI = Math.PI;
// 기록에 색이 없으면 shapes/table.js가 책상의 기본색을 채운다. 그 값 그대로면 제품의 흔한 색을 쓴다
const DESK = '#efede7', LEG = '#d7d9dc', WHITE = '#f3f2ee', OAK = '#d9bd93';
const own = (c, base, def) => !c || c === base ? def : c;

// ---- 조각
// p에서 q까지 가는 네모 단면 막대. a는 가로(x) 쪽 폭, b는 그와 수직인 폭
function bar(k, f, c, p, q, a, b, o = {}) {
  const T = g.THREE, P = new T.Vector3(...p), Y = new T.Vector3(...q).sub(P), L = Y.length(); if (!(L > 1) || !(a > .5 && b > .5)) return;
  Y.normalize(); const ref = Math.abs(Y.x) > .9 ? new T.Vector3(0, 0, 1) : new T.Vector3(1, 0, 0), X = ref.sub(Y.clone().multiplyScalar(ref.dot(Y))).normalize(), Z = X.clone().cross(Y);
  const q0 = k.round(-a / 2, a / 2, -L / 2, L / 2, -b / 2, b / 2, o.r === undefined ? 3 : o.r, 1); q0.applyMatrix4(new T.Matrix4().makeBasis(X, Y, Z)); q0.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); k.add(f, c, q0, { grain: 1, ...o });
}
// 위에서 본 윤곽(pts: [x, z])을 y0~y1 두께로 세운 판
function slab(k, f, c, pts, y0, y1, o = {}) {
  if (!(y1 - y0 > .5) || pts.length < 3) return; const T = g.THREE, q = new T.ExtrudeGeometry(new T.Shape(pts.map(([x, z]) => new T.Vector2(x, z))), { depth: y1 - y0, bevelEnabled: false, curveSegments: 1 });
  q.rotateX(PI / 2); q.translate(0, y1, 0); k.add(f, c, q, { grain: 0, ...o });
}
// 모서리가 둥근 네모 윤곽. front는 앞 가장자리를 몸 쪽으로 파는 깊이
function rrect(x0, x1, z0, z1, r, front = 0) {
  r = Math.max(1, Math.min(r, (x1 - x0) / 2.1, (z1 - z0) / 2.1)); const P = [], n = 6, arc = (cx, cz, a0) => { for (let i = 0; i <= n; i++) { const a = a0 + i / n * PI / 2; P.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } };
  arc(x1 - r, z1 - r, 0); if (front) for (let i = 1; i < 16; i++) { const u = i / 16; P.push([lerp(x1 - r, x0 + r, u), z1 - front * Math.sin(u * PI) ** 1.5]); }
  arc(x0 + r, z1 - r, PI / 2); arc(x0 + r, z0 + r, PI); arc(x1 - r, z0 + r, PI * 1.5); return P;
}
// 땅콩 윤곽: 양 끝이 둥글고 가운데가 잘록하다
function peanut(a, b, waist = .2, n = 56) {
  const P = []; for (let i = 0; i < n; i++) { const t = i / n * PI * 2, cx = Math.cos(t), x = a * Math.sign(cx) * Math.abs(cx) ** .8, sz = Math.sin(t); P.push([x, Math.sign(sz) * Math.abs(sz) ** .9 * (1 - waist * Math.exp(-((x / (a * .36)) ** 2)))]); } const m = Math.max(...P.map(q => Math.abs(q[1]))) || 1; return P.map(([x, v]) => [x, v / m * b]); // 가장 볼록한 곳이 세로 치수에 닿게 한다
}
// 상판: 옆면 색이 다르면 띠를 두른다
function top(k, f, c, pts, y0, y1, edge) { if (edge) { slab(k, 'paint', edge, pts, y0, y1 - 2); slab(k, f, c, pts.map(([x, z]) => [x * .994, z * .99]), y1 - 2.5, y1); } else slab(k, f, c, pts, y0, y1); }
// 높이 조절 책상의 ㅗ자 다리: 발, 두 단 기둥, 상판 받침, 가로대
function tframe(k, c, W, D, y0, yu, o = {}) {
  const h = yu - y0, cx = Math.min(o.cx || 50, W * .12), cz = Math.min(o.cz || 80, D * .3), ins = Math.min(o.inset === undefined ? clamp(W * .075, 30, 110) : o.inset, W * .25), zc = o.zc || 0, fl = D * (o.foot || .92), fh = Math.min(26, h * .08), split = y0 + h * (o.split || .8), X = W / 2 - ins - cx / 2;
  for (const e of [-1, 1]) {
    const x = e * X;
    k.box('paint', c, x - cx * .62, x + cx * .62, y0 + 5, y0 + fh, -fl / 2, fl / 2, { r: 7, seg: 2, grain: 2 });
    for (const q of [-1, 1]) k.box('plastic', '#3b3c40', x - cx * .4, x + cx * .4, y0, y0 + 7, q * (fl / 2 - 45) - 16, q * (fl / 2 - 45) + 16, { r: 2 });
    k.box('paint', c, x - cx / 2, x + cx / 2, y0 + fh - 2, split, zc - cz / 2, zc + cz / 2, { r: 5, grain: 1 });
    k.box('paint', shade(c, .97), x - cx / 2 + 5, x + cx / 2 - 5, split - 2, yu - 4, zc - cz / 2 + 5, zc + cz / 2 - 5, { r: 3, grain: 1 });
    k.box('plastic', shade(c, .8), x - cx / 2 - 1, x + cx / 2 + 1, split - 5, split + 1, zc - cz / 2 - 1, zc + cz / 2 + 1, { r: 1 });
    k.box('paint', c, x - cx / 2 - 3, x + cx / 2 + 3, yu - Math.min(24, h * .05), yu, -D * .4, D * .4, { r: 2, grain: 2 });
  }
  k.box('paint', c, -X + cx / 2, X - cx / 2, yu - Math.min(62, h * .12), yu - Math.min(20, h * .04), zc - 20, zc + 20, { r: 3 });
  return X;
}
// 상판 아래 전선 그물
function net(k, c, x0, x1, yu, z0, z1, sag = 55) { if (x1 - x0 > 60 && z1 - z0 > 30) k.strip('glass', c, [[z0, yu - 6], [lerp(z0, z1, .25), yu - sag * .8], [lerp(z0, z1, .6), yu - sag], [z1, yu - 8]], x0, x1, 2.5, { n: 14 }); }
// 책상 위 책꽂이(상부장). y0은 상판 윗면, 뒤쪽에 붙는다
function hutch(k, f, c, back, W, y0, y1, zb, depth, o = {}) {
  const h = y1 - y0; if (h < 120) return; const t = 18, x = W / 2 - (o.inset || 0), zf = zb + depth, n = h > 520 ? 2 : 1;
  for (const e of [-1, 1]) k.box(f, c, e < 0 ? -x : x - t, e < 0 ? -x + t : x, y0, y1, zb, zf, { r: o.r || 3, seg: 2, grain: 1 });
  for (let i = 1; i <= n; i++) { const y = lerp(y0, y1, i / n) - (i === n ? t : t / 2); k.box(f, c, -x + t, x - t, y, y + t, zb + 2, zf - (i === n ? 0 : 12), { r: 2 }); }
  k.box('paint', back, -x + t, x - t, y0 + 2, y1 - t, zb, zb + 8, { r: 1, ao: () => .9 });
  const div = o.div === undefined ? .3 : o.div; if (W > 700 && div) k.box(f, c, x * div * 2 - x - t / 2, x * div * 2 - x + t / 2, y0, lerp(y0, y1, 1 / n) - t / 2, zb + 6, zf - 14, { r: 2, grain: 1 });
}
// 이름에 높이를 함께 쓰는 책상은 책꽂이까지 잰 높이일 수 있다. 상판 높이를 가른다
const deskTop = (H, max = 740) => H > 900 ? -H / 2 + Math.min(max, H * .62) : H / 2;

g.FurnModel.family({ models: {
  // ---- 이케아 트로텐 책상: 얇은 상판, 양쪽에 ㅅ자로 벌어진 납작한 철제 다리, 가운데 가로대
  'ikea-trotten'(k, s, W, H, D) {
    const x = W / 2, y0 = -H / 2, yt = H / 2, z = D / 2, c = own(s.legColor, LEG, WHITE), tt = Math.min(18, H * .1), yu = yt - tt, ins = clamp(W * .1, 30, 150), X = x - ins, lw = Math.min(44, W * .1), lt = Math.min(24, D * .08);
    k.box(s.topFinish, own(s.topColor, DESK, WHITE), -x, x, yu, yt, -z, z, { r: 2.5 });
    k.box('paint', c, -X, X, yu - Math.min(46, H * .08), yu - 4, -22, 22, { r: 3 });
    for (const e of [-1, 1]) {
      const px = e * X;
      k.box('paint', c, px - 26, px + 26, yu - Math.min(26, H * .05), yu, -z + 24, z - 24, { r: 2, grain: 2 });
      for (const q of [-1, 1]) { // 가방 고리
        k.box('paint', c, px - 14, px + 14, yu - 44, yu - 2, q * (z - 22) - 3, q * (z - 22) + 3, { r: 1 }); k.rod('paint', c, [px - 14, yu - 44, q * (z - 12)], [px + 14, yu - 44, q * (z - 12)], 9, 9, 10);
        bar(k, 'paint', c, [px, yu - 14, q * Math.min(34, z * .2)], [px, y0 + 6, q * (z - 26 - lt / 2)], lw, lt);
        k.box('plastic', '#d9dadc', px - lw / 2 + 4, px + lw / 2 - 4, y0, y0 + 8, q * (z - 26 - lt / 2) - lt / 2, q * (z - 26 - lt / 2) + lt / 2, { r: 1 });
      }
      k.box('paint', c, px - 3, px + 3, yu - Math.min(110, H * .16), yu - 20, -Math.min(70, z * .3), Math.min(70, z * .3), { r: 1 }); // 다리 사이 보강판
    }
  },
  // ---- 이케아 트로텐 높이조절(손잡이를 돌리는 것): ㅗ자 다리에 두 단 기둥, 앞 오른쪽 아래의 손잡이
  'ikea-trotten-sit'(k, s, W, H, D) {
    const x = W / 2, y0 = -H / 2, yt = H / 2, z = D / 2, c = own(s.legColor, LEG, WHITE), tt = Math.min(18, H * .1), yu = yt - tt;
    k.box(s.topFinish, own(s.topColor, DESK, WHITE), -x, x, yu, yt, -z, z, { r: 2.5 });
    const X = tframe(k, c, W, D, y0, yu, { cx: 50, cz: 80, zc: -D * .04, split: .8 }), hx = X - 70, hy = yu - 34;
    k.box('paint', c, hx - 26, hx + 26, yu - 50, yu, z - 190, z - 120, { r: 3 }); // 손잡이 축과 접는 손잡이
    k.rod('metal', '#9da1a6', [hx, hy, z - 150], [hx, hy, z - 16], 6); k.rod('metal', '#9da1a6', [hx, hy, z - 18], [hx - 78, hy, z - 18], 6); k.rod('plastic', '#2e2f33', [hx - 78, hy, z - 24], [hx - 78, hy, z - 2], 11, 11, 12);
  },
  // ---- 이케아 트로텐 전동 높이조절: 기둥에서 앞다리가 가지처럼 갈라지는 ㅅ자 다리
  'ikea-trotten-electric'(k, s, W, H, D) {
    const x = W / 2, y0 = -H / 2, yt = H / 2, z = D / 2, h = H, c = own(s.legColor, LEG, WHITE), tt = Math.min(18, H * .1), yu = yt - tt, ins = clamp(W * .1, 30, 170), X = x - ins, a = Math.min(52, W * .1), b = Math.min(74, D * .16), zc = -D * .1;
    k.box(s.topFinish, own(s.topColor, DESK, WHITE), -x, x, yu, yt, -z, z, { r: 2.5 });
    k.box('paint', c, -X, X, yu - Math.min(58, h * .09), yu - 6, zc - 26, zc + 26, { r: 3 });
    for (const e of [-1, 1]) {
      const px = e * X, K = [px, y0 + h * .6, zc - D * .02], E = [px, y0 + h * .53, zc + D * .24];
      k.box('paint', c, px - 28, px + 28, yu - Math.min(24, h * .05), yu, -z + 30, z - 30, { r: 2, grain: 2 });
      bar(k, 'paint', shade(c, .97), [px, yu - 4, zc], [px, K[1] + h * .1, zc - D * .01], a - 10, b - 10); bar(k, 'paint', c, [px, K[1] + h * .2, zc - D * .006], [px, K[1] - 10, K[2]], a, b, { r: 5 });
      bar(k, 'paint', c, [px, K[1] + 14, K[2]], [px, y0 + 6, -z + 40], a, b * .78, { r: 5 }); // 뒷다리
      bar(k, 'paint', c, [px, K[1] - 4, K[2] + b * .2], [E[0], E[1], E[2] + 12], a, b * .7, { r: 5 }); bar(k, 'paint', c, [px, E[1] + 12, E[2] - 8], [px, y0 + 6, z - 40], a, b * .72, { r: 5 }); // 앞으로 나온 가지와 앞다리
      for (const q of [-z + 40, z - 40]) k.box('plastic', '#d9dadc', px - a / 2 + 5, px + a / 2 - 5, y0, y0 + 8, q - 20, q + 20, { r: 1 });
    }
    k.box('plastic', '#e4e4e1', X - 150, X - 90, yu - 26, yu, z - 44, z - 6, { r: 3 }); k.box('plastic', '#8b8e93', X - 138, X - 102, yu - 20, yu - 8, z - 6.5, z - 4, { r: 1 }); // 올림 내림 스위치
    net(k, '#c9ccd0', -X + 60, X - 60, yu, -z + 40, zc - 40, 60);
  },
  // ---- 이케아 말름 책상: 두꺼운 상판과 옆판이 ㄱ자로 이어지고, 한쪽에 서랍과 문이 달린 수납장
  'ikea-malm-desk'(k, s, W, H, D) {
    const x = W / 2, y0 = -H / 2, yt = H / 2, z = D / 2, c = own(s.color, DESK, WHITE), f = s.finish, tt = Math.min(50, H * .08, W * .1), yu = yt - tt, e = s.left && !s.right ? -1 : 1, bx = (a, b) => e > 0 ? [a, b] : [-b, -a], B = (fin, col, a, b, ...r) => k.box(fin, col, ...bx(a, b), ...r);
    k.box(f, c, -x, x, yu, yt, -z, z, { r: 2.5 }); B(f, c, -x, -x + tt, y0, yu, -z, z, { r: 2.5, grain: 1 });
    const cw = clamp(W * .265, 120, 420), a = x - cw, t = 16, pl = Math.min(62, H * .1), zf = z - 3, yd = yu - Math.min(200, (yu - y0) * .3);
    for (const q of [a, x - t]) B(f, c, q, q + t, y0 + pl, yu, -z + 2, zf - 19, { r: 1.5, grain: 1 });
    B(f, c, a + t, x - t, y0 + pl, y0 + pl + t, -z + 2, zf - 20, { r: 1 }); B(f, shade(c, .97), a + t, x - t, y0 + pl, yu, -z + 2, -z + 8, { r: .5 });
    B(f, shade(c, .95), a + 14, x - 14, y0, y0 + pl + 1, -z + 30, zf - 60, { r: 1, ao: () => .82 }); // 들여 놓은 받침
    B('dark', shade(c, .4), a + 2, x - 2, y0 + pl + 2, yu - 2, zf - 26, zf - 20, { r: .5 });
    B(f, c, a + 1, x - 1, yd + 2, yu - 14, zf - 18, zf, { r: 2 }); B(f, c, a + 1, x - 1, y0 + pl - 6, yd - 2, zf - 18, zf, { r: 2, grain: 1 }); // 서랍 앞판과 문. 상판 밑 틈에 손을 넣는다
    B(f, shade(c, .96), -x + tt, a, yu - Math.min(110, H * .16), yu, -z + 44, -z + 60, { r: 1 }); B(f, shade(c, .96), -x + tt, a, yu - Math.min(110, H * .16), yu - Math.min(96, H * .14), -z + 4, -z + 44, { r: 1 }); // 뒤쪽 전선 칸
  },
  // ---- 이케아 베칸트: 모서리가 둥근 흰 상판, 양쪽에 ㄷ자로 굽은 둥근 관 다리와 아래 단, 상판 밑 전선 그물
  'ikea-bekant'(k, s, W, H, D) {
    const x = W / 2, y0 = -H / 2, yt = H / 2, z = D / 2, h = H, c = own(s.legColor, LEG, WHITE), tt = Math.min(20, H * .1), yu = yt - tt, X = x - Math.min(70, W * .12), Z = z - Math.min(60, D * .14), r = Math.min(21, W * .04, D * .05), yk = y0 + h * .3;
    top(k, s.topFinish, own(s.topColor, DESK, WHITE), rrect(-x, x, -z, z, Math.min(42, W * .06)), yu, yt);
    for (const q of [-1, 1]) { k.box('paint', c, -X, X, yu - Math.min(40, h * .07), yu, q * (Z - 40) - 14, q * (Z - 40) + 14, { r: 2 }); }
    for (const e of [-1, 1]) {
      const px = e * X, bend = Math.min(90, h * .16);
      if (h > 200 && Z > 80) k.tube('paint', c, [[px, yk, Z], [px, yu - 14 - bend, Z - 6], [px, yu - 14 - bend * .3, Z - bend * .3], [px, yu - 14, Z - bend], [px, yu - 14, -Z + bend], [px, yu - 14 - bend * .3, -Z + bend * .3], [px, yu - 14 - bend, -Z + 6], [px, yk, -Z]], r, { n: 44, tension: .35 });
      for (const q of [-1, 1]) { k.rod('paint', shade(c, .97), [px, y0 + 8, q * Z], [px, yk + 20, q * Z], r * .78, r * .78, 14); k.rod('plastic', shade(c, .82), [px, yk - 14, q * Z], [px, yk + 4, q * Z], r * 1.12, r * 1.12, 14); k.rod('plastic', '#cfd1d4', [px, y0, q * Z], [px, y0 + 10, q * Z], r * .9, r * .9, 14); }
      k.box('paint', c, px - 16, px + 16, yu - Math.min(30, h * .06), yu, -Z + 30, Z - 30, { r: 2, grain: 2 });
    }
    net(k, '#b9bdc2', -X + 80, X - 80, yu, -Z + 60, -Z * .2, 60);
  },
  // ---- 이케아 베칸트 높이조절: 같은 상판에 ㅗ자 다리
  'ikea-bekant-sit'(k, s, W, H, D) {
    const x = W / 2, y0 = -H / 2, yt = H / 2, z = D / 2, c = own(s.legColor, LEG, WHITE), tt = Math.min(20, H * .1), yu = yt - tt;
    top(k, s.topFinish, own(s.topColor, DESK, WHITE), rrect(-x, x, -z, z, Math.min(42, W * .06)), yu, yt);
    const X = tframe(k, c, W, D, y0, yu, { cx: 56, cz: 90, zc: -D * .05, split: .78, foot: .9 });
    net(k, '#b9bdc2', -X + 90, X - 90, yu, -z + 70, -z * .25, 60);
    k.box('plastic', '#dcdcd9', X - 170, X - 110, yu - 18, yu, z - 40, z - 4, { r: 3 }); for (const q of [-12, 12]) k.box('plastic', '#8b8e93', X - 140 + q - 7, X - 140 + q + 7, yu - 13, yu - 5, z - 4.5, z - 2.5, { r: 1 });
  },
  // ---- 이케아 우테스펠라레 게이밍 책상: 검은 상판 뒤쪽의 긴 철망, 옆에서 보면 A자인 다리와 가로 살, 높이 조절 눈금이 있는 아랫단
  'ikea-utespelare'(k, s, W, H, D) {
    const x = W / 2, y0 = -H / 2, yt = H / 2, z = D / 2, h = H, c = own(s.legColor, LEG, '#2f3033'), tc = own(s.topColor, DESK, '#2b2c2e'), tf = s.topFinish, tt = Math.min(20, H * .1), yu = yt - tt;
    const mx = W * .37, m0 = -z + Math.min(40, D * .08), m1 = -z + Math.min(125, D * .2), ins = clamp(W * .11, 30, 190), X = x - ins, a = Math.min(52, W * .1), b = Math.min(26, D * .08);
    k.box(tf, tc, -x, x, yu, yt, m1, z, { r: 2.5 }); k.box(tf, tc, -x, x, yu, yt, -z, m0, { r: 2 }); for (const e of [-1, 1]) k.box(tf, tc, e < 0 ? -x : mx, e < 0 ? -mx : x, yu, yt, m0 - 2, m1 + 2, { r: 2 });
    k.box('glass', '#0e0f10', -mx, mx, yt - 9, yt - 6, m0, m1, { r: .5 }); // 철망
    for (let i = 0, n = Math.max(2, Math.round(mx * 2 / 56)); i <= n; i++) { const q = lerp(-mx, mx, i / n); k.box('dark', '#1b1c1e', q - 1.6, q + 1.6, yt - 7, yt - 4, m0, m1, { r: .3 }); }
    for (let i = 1; i < 4; i++) { const q = lerp(m0, m1, i / 4); k.box('dark', '#1b1c1e', -mx, mx, yt - 7, yt - 4, q - 1.6, q + 1.6, { r: .3 }); }
    k.box('paint', c, -X, X, yu - Math.min(64, h * .09), yu - 8, -D * .2 - 14, -D * .2 + 14, { r: 3 }); // 긴 가로대
    for (const e of [-1, 1]) {
      const px = e * X; k.box('paint', c, px - a / 2 - 2, px + a / 2 + 2, yu - Math.min(30, h * .05), yu, -z * .8, z * .8, { r: 2, grain: 2 });
      for (const q of [-1, 1]) {
        const p0 = [px, yu - 10, q * D * .15], p1 = [px, y0 + 10, q * (z - 34)], at = u => p0.map((v, i) => lerp(v, p1[i], u));
        bar(k, 'paint', c, p0, at(.68), a, b); bar(k, 'paint', shade(c, 1.12), at(.64), p1, a - 10, b - 8, { r: 2 }); // 윗단과 높이를 맞추는 아랫단
        for (let i = 0; i < 4; i++) { const m = at(.74 + i * .045); k.box('paint', '#8a8d92', px + e * (a / 2 - 5.5), px + e * (a / 2 - 5.5) + e * .01 + (e > 0 ? 1 : -1), m[1] - 1.2, m[1] + 1.2, m[2] - 7, m[2] + 7, { r: .2 }); }
        k.box('plastic', '#1d1e20', px - a / 2 + 8, px + a / 2 - 8, y0, y0 + 12, p1[2] - 16, p1[2] + 16, { r: 2 });
        k.disc('metal', '#6e7176', px + e * (a / 2 + .5), at(.68)[1] + 16, at(.68)[2], 7, 3, 'x', 12);
      }
      const yc = lerp(yu, y0, .7), zc = lerp(D * .15, z - 34, .7); bar(k, 'paint', c, [px, yc, -zc], [px, yc, zc], a - 8, b, { r: 2 }); // 가로 살
      k.box('paint', c, px - 2.5, px + 2.5, yu - Math.min(120, h * .17), yu - 20, -D * .17, D * .17, { r: 1 });
    }
    net(k, '#0b0c0d', -X + a, X - a, yu - 4, -z * .86, -D * .2 - 16, Math.min(110, h * .16));
  },

  // ---- 일룸 링키플러스: 몸 쪽이 살짝 파인 둥근 상판, ㅗ자 높이조절 다리, 파스텔색 가림판. 높이가 높게 들어오면 책꽂이까지 그린다
  'iloom-linki'(k, s, W, H, D) {
    const x = W / 2, y0 = -H / 2, z = D / 2, yt = deskTop(H), c = own(s.legColor, LEG, WHITE), tint = s.screen || '#bcd9d0', tt = Math.min(24, H * .08), yu = yt - tt, h = yu - y0;
    top(k, s.topFinish, own(s.topColor, DESK, '#f1efe8'), rrect(-x, x, -z, z, Math.min(60, W * .07), Math.min(34, D * .06)), yu, yt, tint);
    const X = tframe(k, c, W, D, y0, yu, { cx: 48, cz: 76, zc: -D * .08, split: .74, foot: .88 });
    k.box('paint', tint, -X + 30, X - 30, yu - Math.min(250, h * .36), yu - 14, -z + 40, -z + 54, { r: 5, seg: 2 }); // 가림판
    k.box('paint', c, -X + 24, X - 24, y0 + h * .2, y0 + h * .2 + 22, -D * .08 - 24, -D * .08 + 24, { r: 6, seg: 2 }); // 발 받침대
    k.rod('plastic', tint, [X - 60, yu - 26, z - 70], [X - 60, yu - 26, z - 18], 13, 13, 14); k.rod('plastic', shade(tint, .9), [X - 60, yu - 26, z - 20], [X - 60, yu - 26, z - 12], 19, 19, 16); // 높이 조절 손잡이
    k.box('paint', tint, -x + 40, x - 40, yt - 1, yt + 7, -z + 6, -z + 20, { r: 3 }); // 뒤 턱
    if (yt < H / 2) hutch(k, s.finish, own(s.color, DESK, WHITE), tint, W, yt, H / 2, -z, Math.min(240, D * .36), { inset: Math.min(20, W * .02), r: 8 });
  },
  // ---- 일룸 로이: 흰 상판과 판 다리, 상판 밑의 넓은 서랍, 옆판의 회색 띠. 높이가 높게 들어오면 책꽂이까지 그린다
  'iloom-roy'(k, s, W, H, D) {
    const x = W / 2, y0 = -H / 2, z = D / 2, yt = deskTop(H), c = own(s.color, DESK, WHITE), f = s.finish, grey = s.frontColor !== s.color ? s.frontColor : '#a9adb0', tt = Math.min(25, H * .08), yu = yt - tt, h = yu - y0, t = Math.min(25, W * .05), dh = Math.min(95, h * .14);
    top(k, s.topFinish, own(s.topColor, DESK, WHITE), rrect(-x, x, -z, z, Math.min(18, W * .03)), yu, yt);
    for (const e of [-1, 1]) {
      const a = e < 0 ? -x + 12 : x - 12 - t; k.box(f, c, a, a + t, y0, yu, -z + 14, z - 34, { r: 5, seg: 2, grain: 1 });
      k.box('paint', grey, e < 0 ? a - 1.5 : a + t - .5, e < 0 ? a + .5 : a + t + 1.5, y0 + 50, y0 + 62, -z + 14, z - 34, { r: .5 }); k.box('plastic', '#c8cacc', a + 3, a + t - 3, y0 - 1, y0 + 5, -z + 40, -z + 90, { r: 1 }); k.box('plastic', '#c8cacc', a + 3, a + t - 3, y0 - 1, y0 + 5, z - 110, z - 60, { r: 1 });
    }
    k.box(f, c, -x + 12 + t, x - 12 - t, yu - Math.min(300, h * .44), yu, -z + 30, -z + 48, { r: 2 }); // 뒤 가림판
    const a = -x + 12 + t + 3, b = x - 12 - t - 3; k.box('dark', shade(c, .45), a, b, yu - dh, yu - 1, z - 80, z - 74, { r: .5 }); k.box(f, c, a, b, yu - dh, yu - 12, z - 72, z - 54, { r: 2 }); k.box('paint', grey, a, b, yu - 12, yu - 3, z - 70, z - 56, { r: 1 }); // 서랍 앞판과 손이 들어가는 회색 홈
    k.box(f, shade(c, .96), a, b, yu - dh, yu - dh + 12, -z + 50, z - 74, { r: 1 });
    if (yt < H / 2) hutch(k, f, c, grey, W, yt, H / 2, -z, Math.min(250, D * .4), { inset: 12, div: .36 });
  },
  // ---- 일룸 땅콩책상: 가운데가 잘록한 땅콩 모양 상판과 파스텔색 옆면, 높이를 맞추는 둥근 다리 넷
  'iloom-peanut'(k, s, W, H, D) {
    const x = W / 2, y0 = -H / 2, yt = H / 2, z = D / 2, h = H, c = own(s.legColor, LEG, WHITE), tint = s.edgeColor || '#f2c9c4', tt = Math.min(24, H * .1), yu = yt - tt, r = clamp(Math.min(W, D) * .03, 6, 21);
    top(k, s.topFinish, own(s.topColor, DESK, '#f4f1ea'), peanut(x, z), yu, yt, tint);
    const ring = peanut(x * .78, z * .7, .24, 28); if (W > 200 && D > 200) k.tube('paint', c, ring.map(([a, b]) => [a, yu - 12, b]), Math.min(11, r), { closed: true, n: 80, tension: .5 });
    for (const e of [-1, 1]) for (const q of [-1, 1]) {
      const a = [e * x * .6, yu - 6, q * z * .52], b = [e * x * .68, y0 + 8, q * z * .62], m = a.map((v, i) => lerp(v, b[i], .62));
      k.rod('paint', c, m, a, r, r, 16); k.rod('paint', shade(c, .97), b, m, r * .76, r * .76, 16); k.rod('plastic', tint, m.map((v, i) => lerp(v, b[i], .1)), m.map((v, i) => lerp(v, a[i], .04)), r * 1.14, r * 1.14, 16); k.rod('plastic', tint, [b[0], y0, b[2]], [b[0], y0 + 12, b[2]], r * .95, r * .95, 16);
      k.disc('paint', c, a[0], yu - 3, a[2], r * 1.9, 6, 'y', 18);
    }
  },
  // ---- 일룸 이타카네오: 나뭇결 옆판, 가운데가 기울어지는 흰 상판, 상판 밑 서랍, 발 받침대. 높이가 높게 들어오면 책꽂이까지 그린다
  'iloom-ithaca'(k, s, W, H, D) {
    const x = W / 2, y0 = -H / 2, z = D / 2, yt = deskTop(H, 760), wood = own(s.legColor, LEG, OAK), c = own(s.topColor, DESK, WHITE), tf = s.topFinish, tt = Math.min(25, H * .08), yu = yt - tt, h = yu - y0, t = Math.min(28, W * .06), dh = Math.min(90, h * .13);
    const px = W * .27, pz0 = -z * .3, pz1 = z - Math.min(42, D * .1), g2 = 2;
    // 상판: 기울어지는 가운데 판을 틈으로 갈라 보인다
    k.box(tf, c, -x, -px - g2, yu, yt, -z, z, { r: 2.5 }); k.box(tf, c, px + g2, x, yu, yt, -z, z, { r: 2.5 }); k.box(tf, c, -px - g2, px + g2, yu, yt, -z, pz0 - g2, { r: 2 }); k.box(tf, c, -px - g2, px + g2, yu, yt, pz1 + g2, z, { r: 2 });
    k.box(tf, c, -px, px, yu + 1, yt, pz0, pz1, { r: 2 }); k.box('dark', shade(c, .4), -px - g2, px + g2, yu, yu + 3, pz0 - g2, pz1 + g2, { r: .5 });
    k.box('wood', wood, -px + 30, px - 30, yt - 1, yt + 5, pz1 - 14, pz1 - 2, { r: 2 }); // 책이 미끄러지지 않는 턱
    for (const e of [-1, 1]) { const a = e < 0 ? -x + 6 : x - 6 - t; k.box('wood', wood, a, a + t, y0, yu, -z + 8, z - 26, { r: 10, seg: 2, grain: 1 }); }
    const a = -x + 6 + t, b = x - 6 - t;
    k.box('wood', wood, a, b, yu - Math.min(320, h * .46), yu, -z + 26, -z + 44, { r: 2 }); // 뒤 가림판
    k.box('wood', wood, a, b, y0 + h * .17, y0 + h * .17 + 24, -z * .2 - 40, -z * .2 + 40, { r: 5, seg: 2 }); // 발 받침대
    k.box('dark', shade(c, .42), a + 3, b - 3, yu - dh, yu - 1, z - 76, z - 70, { r: .5 }); k.box(tf, c, a + 3, b - 3, yu - dh, yu - 3, z - 68, z - 50, { r: 2 }); // 서랍
    const hw = Math.min(150, W * .14); k.box('wood', wood, -hw, hw, yu - dh * .62, yu - dh * .62 + 12, z - 51, z - 44, { r: 2 });
    k.box(tf, shade(c, .96), a + 3, b - 3, yu - dh, yu - dh + 12, -z + 46, z - 70, { r: 1 });
    if (yt < H / 2) hutch(k, 'wood', wood, shade(wood, .96), W, yt, H / 2, -z, Math.min(260, D * .38), { inset: 6, div: .34, r: 8 });
  },
} });
})(typeof window === 'undefined' ? globalThis : window);
