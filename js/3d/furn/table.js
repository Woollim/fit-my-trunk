// 책상, 식탁, 화장대, 테이블. 그리는 법만 담는다. 종류와 변수의 형식은 shapes/table.js에 있다.
// make의 함수는 (k, s, W, H, D)를 받는다. k는 조각을 모으는 통(furnmodel.js의 kit), s는 빈 곳까지 채운 생김새, W, H, D는 바깥 가로, 높이, 세로(mm).
// 좌표는 x 가로, y 위, z 앞이고 원점은 상자 가운데다. 통이 모든 꼭짓점을 바깥 치수 안으로 누르므로 판정한 크기를 넘지 않는다.
// 이 파일의 함수는 대부분 상자의 범위(x0, x1, y0, y1, z0, z1)를 받아 그 안에 그린다. 그래서 책상 옆에 책장을 붙이거나 테이블 둘을 겹쳐 그릴 수 있다.
(function (g) {
const { clamp, lerp, shade, HOLD, front, legs } = g.FurnModel.lib, PI = Math.PI;
// 나무나 단색 판이 아닌 상판의 재질과 색
const LOOK = { glass: ['glass', '#cfe0e6'], darkglass: ['screen', '#1a1c1f'], marble: ['plastic', '#f0ede8'], stone: ['plastic', '#3c3d41'] };
const DESKS = ['desk', 'standdesk', 'pcdesk', 'carrel', 'ldesk', 'hdesk'], FOLDS = ['foldtable', 'camptable', 'lowtable'];
const topLook = s => LOOK[s.topLook] || [s.topFinish, s.topColor];

// ---- 조각
// p에서 q로 가는 각재. 단면은 a(옆) x b
function beam(k, f, c, p, q, a, b, o) {
  const T = g.THREE, A = new T.Vector3(...p), d = new T.Vector3(...q).sub(A), len = d.length(); if (!(len > 1) || !(a > .5) || !(b > .5)) return;
  const geo = new T.BoxGeometry(a, len, b); geo.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize()))); geo.translate(A.x + d.x / 2, A.y + d.y / 2, A.z + d.z / 2); k.add(f, c, geo, { grain: 1, ...o });
}
// 철제면 둥근 관, 나무면 각재
const bar = (k, s, p, q, a, b) => s.legFinish === 'metal' ? k.rod('metal', s.legColor, p, q, Math.min(a, b) / 2, Math.min(a, b) / 2, 12) : beam(k, s.legFinish, s.legColor, p, q, a, b);
// 위에서 본 상판의 테두리. [x, z]를 앞(+z)에서 오른쪽(+x)으로 도는 순서로 준다
function outline(shape, x0, x1, z0, z1) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, X = (x1 - x0) / 2, Z = (z1 - z0) / 2, P = [], arc = (ax, az, rx, rz, a0, a1, n) => { for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); P.push([ax + rx * Math.sin(a), az + rz * Math.cos(a)]); } };
  if (shape === 'oval') arc(cx, cz, X, Z, 0, PI * 2 * 55 / 56, 55);
  else if (shape === 'half') arc(cx, z0, X, Z * 2, -PI / 2, PI / 2, 36); // 곧은 쪽이 뒤
  else { const r = shape === 'capsule' ? Math.min(X, Z) * .999 : shape === 'soft' ? clamp(Math.min(X, Z) * .28, 3, 110) : Math.min(3, X / 2, Z / 2), n = shape === 'capsule' ? 14 : shape === 'soft' ? 6 : 1; arc(x1 - r, z1 - r, r, r, 0, PI / 2, n); arc(x1 - r, z0 + r, r, r, PI / 2, PI, n); arc(x0 + r, z0 + r, r, r, PI, PI * 1.5, n); arc(x0 + r, z1 - r, r, r, PI * 1.5, PI * 2, n); }
  return P;
}
// 테두리 P를 y0에서 y1까지 세운 판. 윗모서리를 살짝 깎고, under가 있으면 아랫면을 그만큼 안으로 비스듬히 깎는다
function slab(k, f, c, P, y0, y1, o = {}) {
  P = P.filter((p, i) => { const q = P[(i + P.length - 1) % P.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > .01; });
  const n = P.length, h = y1 - y0; if (n < 3 || !(h > .5)) return;
  const xs = P.map(p => p[0]), zs = P.map(p => p[1]), ax = (Math.min(...xs) + Math.max(...xs)) / 2, az = (Math.min(...zs) + Math.max(...zs)) / 2, X = Math.max(1, (Math.max(...xs) - Math.min(...xs)) / 2), Z = Math.max(1, (Math.max(...zs) - Math.min(...zs)) / 2);
  const ch = Math.min(o.cham === undefined ? 3 : o.cham, h / 3), un = o.under || 0, ring = d => P.map(p => [ax + (p[0] - ax) * Math.max(.05, 1 - d / X), az + (p[1] - az) * Math.max(.05, 1 - d / Z)]), v = [], I = [];
  // 꺾이는 꼭짓점은 양쪽 면이 따로 쓰게 해서 모서리가 뭉개지지 않게 한다
  const sharp = P.map((p, i) => { const a = P[(i + n - 1) % n], b = P[(i + 1) % n], u = [p[0] - a[0], p[1] - a[1]], w = [b[0] - p[0], b[1] - p[1]]; return (u[0] * w[0] + u[1] * w[1]) / ((Math.hypot(u[0], u[1]) * Math.hypot(w[0], w[1])) || 1) < .8; });
  const cap = (R, y, up) => { const b = v.length / 3; v.push(ax, y, az); for (const p of R) v.push(p[0], y, p[1]); for (let i = 0; i < n; i++) { const a = b + 1 + i, q = b + 1 + (i + 1) % n; up ? I.push(b, a, q) : I.push(b, q, a); } };
  const band = (R0, ya, R1, yb) => { const b = v.length / 3, S = [], E = []; let m = 0, put = i => { v.push(R0[i][0], ya, R0[i][1], R1[i][0], yb, R1[i][1]); return m++; };
    for (let i = 0; i < n; i++) S[i] = put(i); for (let i = 0; i < n; i++) { const j = (i + 1) % n; E[i] = sharp[j] ? put(j) : S[j]; }
    for (let i = 0; i < n; i++) { const a = b + S[i] * 2, q = b + E[i] * 2; I.push(a, a + 1, q + 1, a, q + 1, q); } };
  const A = ring(ch), yb = un ? y1 - Math.max(ch + 1, h * .3) : y0 + ch, B = ring(un || ch);
  cap(A, y1, true); band(A, y1, P, y1 - ch); band(P, y1 - ch, P, yb); band(P, yb, B, y0); cap(B, y0, false);
  const q = new g.THREE.BufferGeometry(); q.setAttribute('position', new g.THREE.Float32BufferAttribute(v, 3)); q.setIndex(I); q.computeVertexNormals(); k.add(f, c, q, { grain: 0 });
}
// 상판. yu 아랫면, yt 윗면
function top(k, s, x0, x1, z0, z1, yu, yt, shape) {
  const [f, c] = topLook(s), tt = yt - yu, e = LOOK[s.topLook] ? null : s.edgeColor, bevel = s.topEdge === 'bevel'; shape = shape || s.topShape || (s.round ? 'oval' : 'rect');
  if (x1 - x0 < 1 || z1 - z0 < 1 || tt < .5) return;
  if (s.topLook === 'slat') { // 살을 이어 붙인 상판. 살은 짧은 쪽으로 눕고 아래 두 줄의 띠가 잡는다
    const n = clamp(Math.round((x1 - x0) / 64), 3, 26), w = (x1 - x0) / n, gap = Math.min(3, w * .08); for (let i = 0; i < n; i++) k.box(f, i % 2 ? shade(c, .96) : c, x0 + w * i + gap / 2, x0 + w * (i + 1) - gap / 2, yu + tt * .3, yt, z0, z1, { r: Math.min(2.5, tt / 4), grain: 2 });
    for (const z of [lerp(z0, z1, .2), lerp(z0, z1, .8)]) k.box('dark', '#2a2b2e', x0 + 2, x1 - 2, yu, yu + tt * .34, z - 14, z + 14, { r: .5 }); return;
  }
  if (shape === 'rect' && !bevel) { const i = e ? 3 : 0; if (e) k.box('wood', e, x0, x1, yu, yt - 1, z0, z1, { r: 2 }); k.box(f, c, x0 + i, x1 - i, e ? yt - 4 : yu, yt, z0 + i, z1 - i, { r: e ? 1 : LOOK[s.topLook] ? 1.5 : Math.min(6, tt / 3), grain: 0 }); return; }
  const cham = LOOK[s.topLook] ? 1.5 : Math.min(4, tt / 3), under = bevel ? Math.min(tt * 1.5, 38) : 0;
  if (e) { slab(k, 'wood', e, outline(shape, x0, x1, z0, z1), yu, yt - 1, { cham: 1, under }); slab(k, f, c, outline(shape, x0 + 3, x1 - 3, z0 + 3, z1 - 3), yt - 4, yt, { cham: 1 }); }
  else slab(k, f, c, outline(shape, x0, x1, z0, z1), yu, yt, { cham, under });
}
// 책상 아래 서랍장. a에서 b까지
function cabinet(k, s, list, a, b, y0, yu, z0, z1) {
  const hp = HOLD[s.handle] || 0, zf = z1 - 4 - hp, t = 18; for (const q of [a, b - t]) k.box(s.finish, s.color, q, q + t, y0, yu, z0 + 2, zf, { grain: 1, r: 2 });
  k.box(s.finish, s.color, a + t, b - t, y0 + 30, y0 + 48, z0 + 2, zf - 4, { r: 1 }); k.box(s.finish, s.color, a + t, b - t, y0, y0 + 32, zf - 34, zf - 16, { r: 1 }); k.box(s.finish, s.color, a + t, b - t, y0 + 30, yu, z0 + 2, z0 + 8, { r: .5 });
  front(k, s, list, a + t, b - t, y0 + 34, yu, z0 + 6, zf, { flushTop: true });
}

// ---- 다리 배치(tableBase). 다리가 설 자리 x0~x1, z0~z1과 바닥 y0, 상판 아랫면 y1을 받는다
const BASE = {
  // 양쪽 판과 뒤쪽 보강판
  slab(k, s, x0, x1, y0, y1, z0, z1) {
    const f = s.legFinish, c = s.legColor, W = x1 - x0, t = clamp(W * .028, 18, 40), i = s.type === 'carrel' ? 0 : Math.min(30, W * .03), h = Math.min(240, (y1 - y0) * .38);
    for (const e of [-1, 1]) k.box(f, c, e < 0 ? x0 + i : x1 - i - t, e < 0 ? x0 + i + t : x1 - i, y0, y1, z0 + 8, z1 - 8, { grain: 1, r: 3 });
    k.box(f, c, x0 + i + t, x1 - i - t, y1 - h, y1, z0 + 50, z0 + 50 + Math.min(t, 22), { r: 2, ao: () => .88 });
  },
  // 양쪽에 ㅅ자로 벌린 다리
  aframe(k, s, x0, x1, y0, y1, z0, z1) {
    const m = s.legFinish === 'metal', W = x1 - x0, a = m ? 30 : clamp(W * .04, 34, 58), b = m ? 30 : a * .8, cz = (z0 + z1) / 2, sp = (z1 - z0) / 2, i = Math.min(70, W * .06), yc = lerp(y0, y1, .36);
    for (const X of [x0 + i + a / 2, x1 - i - a / 2]) {
      for (const e of [-1, 1]) bar(k, s, [X, y0, cz + e * (sp - b * .6)], [X, y1, cz + e * sp * .3], a, b);
      const zc = lerp(sp - b * .6, sp * .3, .36); bar(k, s, [X, yc, cz - zc], [X, yc, cz + zc], a * .8, b * .8); k.box(s.legFinish, s.legColor, X - a / 2, X + a / 2, y1 - b * .7, y1, cz - sp * .62, cz + sp * .62, { r: 2 });
    }
    bar(k, s, [x0 + i + a / 2, yc, cz], [x1 - i - a / 2, yc, cz], a * .8, b * .8);
  },
  // 양쪽에 X자로 엇갈린 다리
  xframe(k, s, x0, x1, y0, y1, z0, z1) {
    const m = s.legFinish === 'metal', W = x1 - x0, a = m ? 24 : clamp(W * .035, 30, 52), b = m ? 24 : a * 1.5, i = Math.min(80, W * .07), cz = (z0 + z1) / 2, ym = (y0 + y1) / 2;
    for (const e of [-1, 1]) { const X = e < 0 ? x0 + i + a : x1 - i - a;
      bar(k, s, [X - a / 2, y0, z0 + b / 2], [X - a / 2, y1, z1 - b / 2], a, b); bar(k, s, [X + a / 2, y0, z1 - b / 2], [X + a / 2, y1, z0 + b / 2], a, b);
      bar(k, s, [X, y1 - a / 2, z0 + 6], [X, y1 - a / 2, z1 - 6], a * 2, a); if (m) bar(k, s, [X, y0 + a / 2, z0 + 4], [X, y0 + a / 2, z1 - 4], a * .9, a * .9); }
    bar(k, s, [x0 + i + a, ym, cz], [x1 - i - a, ym, cz], a * .8, a * .8);
  },
  // 양쪽 기둥에 발과 받침을 달고 가운데를 가로대로 이은 트레슬
  trestle(k, s, x0, x1, y0, y1, z0, z1) {
    const f = s.legFinish, c = s.legColor, m = f === 'metal', W = x1 - x0, D = z1 - z0, a = m ? 40 : clamp(W * .045, 44, 80), fh = Math.min(m ? 30 : 60, (y1 - y0) * .18), pw = m ? 40 : clamp(D * .3, 60, 240), cz = (z0 + z1) / 2, i = Math.min(160, W * .1), ys = lerp(y0, y1, .42);
    for (const X of [x0 + i + a / 2, x1 - i - a / 2]) { k.box(f, c, X - a / 2, X + a / 2, y0, y0 + fh, z0 + 6, z1 - 6, { r: 5 }); k.box(f, c, X - a * .4, X + a * .4, y0 + fh, y1 - fh, cz - pw / 2, cz + pw / 2, { r: 3, grain: 1 }); k.box(f, c, X - a / 2, X + a / 2, y1 - fh, y1, z0 + D * .12, z1 - D * .12, { r: 4 }); }
    k.box(f, c, x0 + i, x1 - i, ys - (m ? 15 : 38), ys + (m ? 15 : 38), cz - 14, cz + 14, { r: 3 });
  },
  // 양쪽에 발이 달린 기둥 하나씩. 높이 조절 책상은 기둥이 두 단이고 조작부가 있다
  tframe(k, s, x0, x1, y0, y1, z0, z1) {
    const f = s.legFinish, c = s.legColor, W = x1 - x0, D = z1 - z0, i = Math.min(110, W * .08), zc = (z0 + z1) / 2 - D * .05, h = y1 - y0, stand = s.type === 'standdesk', fh = Math.min(24, h * .1), ym = lerp(y0, y1, .52);
    for (const X of [x0 + i + 38, x1 - i - 38]) {
      k.box(f, c, X - 38, X + 38, y0, y0 + fh, z0 + D * .06, z1 - D * .06, { r: 6 }); k.box(f, c, X - 24, X + 24, y1 - 22, y1, z0 + D * .1, z1 - D * .1, { r: 3 });
      if (stand) { k.box(f, c, X - 38, X + 38, y0 + fh, ym, zc - 28, zc + 28, { r: 4, grain: 1 }); k.box(f, shade(c, 1.12), X - 31, X + 31, ym, y1 - 20, zc - 22, zc + 22, { r: 3, grain: 1 }); } else k.box(f, c, X - 30, X + 30, y0 + fh, y1 - 20, zc - 24, zc + 24, { r: 4, grain: 1 });
    }
    k.box(f, c, x0 + i + 60, x1 - i - 60, y1 - 62, y1 - 18, zc - 50, zc - 14, { r: 3 });
    if (stand && W > 500) k.box('dark', '#1e1f22', x1 - i - 270, x1 - i - 120, y1 - 24, y1, z1 - 34, z1 - 2, { r: 4 });
  },
  // 양쪽에 Z자 틀
  zframe(k, s, x0, x1, y0, y1, z0, z1) {
    const W = x1 - x0, D = z1 - z0, i = Math.min(70, W * .05), a = 42, b = 26, f = s.legFinish, c = s.legColor;
    for (const X of [x0 + i + a / 2, x1 - i - a / 2]) { k.box(f, c, X - a / 2, X + a / 2, y0, y0 + b, z0 + 4, z1 - 4, { r: 5 }); k.box(f, c, X - a / 2, X + a / 2, y1 - b, y1, z0 + D * .06, z1 - D * .06, { r: 5 }); beam(k, f, c, [X, y0 + b * .6, z0 + D * .16], [X, y1 - b * .6, z1 - D * .2], a, b * 1.5); }
    k.box(f, c, x0 + i + a, x1 - i - a, y1 - 90, y1 - 30, z0 + D * .1, z0 + D * .1 + 20, { r: 2 });
  },
  // 가운데 기둥과 둥근 받침
  column(k, s, x0, x1, y0, y1, z0, z1) {
    const f = s.legFinish, c = s.legColor, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, r = clamp(Math.min(x1 - x0, z1 - z0) * .32, 20, 340), rc = clamp(r * .17, 14, 55), bh = Math.min(22, (y1 - y0) * .2);
    k.disc(f, c, cx, y0 + bh * .4, cz, r, bh * .8, 'y', 48); k.disc(f, c, cx, y0 + bh * .9, cz, r * .55, bh * .5, 'y', 40); k.rod(f, c, [cx, y0 + bh * .6, cz], [cx, y1 - 8, cz], rc, rc, 28); k.disc(f, c, cx, y1 - 6, cz, Math.min(r * .62, r - 1), 12, 'y', 36);
  },
  // 가운데 기둥과 십자 발
  cross(k, s, x0, x1, y0, y1, z0, z1) {
    const f = s.legFinish, c = s.legColor, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, L = Math.min(x1 - x0, z1 - z0) * .4, w = clamp(L * .16, 18, 42), fh = Math.min(30, (y1 - y0) * .2), rc = clamp(L * .13, 16, 45);
    for (const [dx, dz] of [[1, 0], [0, 1]]) { k.box(f, c, cx - (dx ? L : w), cx + (dx ? L : w), y0, y0 + fh, cz - (dz ? L : w), cz + (dz ? L : w), { r: 5 }); k.box(f, c, cx - (dx ? L * .7 : w), cx + (dx ? L * .7 : w), y1 - 14, y1, cz - (dz ? L * .7 : w), cz + (dz ? L * .7 : w), { r: 3 }); }
    f === 'metal' ? k.rod(f, c, [cx, y0 + fh - 2, cz], [cx, y1 - 10, cz], rc, rc, 24) : k.box(f, c, cx - rc, cx + rc, y0 + fh - 2, y1 - 10, cz - rc, cz + rc, { r: 4, grain: 1 });
  },
  // 기둥 둘. 긴 식탁
  double(k, s, x0, x1, y0, y1, z0, z1) {
    const f = s.legFinish, c = s.legColor, m = f === 'metal', W = x1 - x0, D = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, off = W * .27, a = clamp(D * .12, 40, 110), fh = Math.min(m ? 18 : 50, (y1 - y0) * .2);
    for (const X of [cx - off, cx + off]) { k.box(f, c, X - a * .75, X + a * .75, y0, y0 + fh, z0 + D * .08, z1 - D * .08, { r: 6 }); m ? k.rod(f, c, [X, y0 + fh - 2, cz], [X, y1 - 10, cz], a * .6, a * .6, 28) : k.box(f, c, X - a / 2, X + a / 2, y0 + fh - 2, y1 - 10, cz - a * .9, cz + a * .9, { r: 6, grain: 1 }); k.box(f, c, X - a * .75, X + a * .75, y1 - 14, y1, z0 + D * .16, z1 - D * .16, { r: 3 }); }
    k.box(f, c, cx - off, cx + off, y0 + fh * .2, y0 + fh * .9, cz - a * .3, cz + a * .3, { r: 3 });
  },
  // 한쪽에만 기둥이 서고 바닥 틀이 가구 밑으로 들어가는 C자
  cbase(k, s, x0, x1, y0, y1, z0, z1) {
    const e = s.deskSide === 'right' ? 1 : -1, r = clamp(Math.min(x1 - x0, z1 - z0) * .035, 8, 16), X = e < 0 ? x0 + r : x1 - r, far = e < 0 ? x1 - r : x0 + r, f = s.legFinish, c = s.legColor;
    for (const z of [z0 + r + 6, z1 - r - 6]) { k.rod(f, c, [X, y0 + r, z], [far, y0 + r, z], r); k.rod(f, c, [X, y0 + r, z], [X, y1 - r, z], r); k.rod(f, c, [X, y1 - r, z], [lerp(X, far, .8), y1 - r, z], r); for (const y of [y0 + r, y1 - r]) k.ball(f, c, X, y, z, r); }
    k.rod(f, c, [X, y0 + r, z0 + r + 6], [X, y0 + r, z1 - r - 6], r); k.rod(f, c, [far, y0 + r, z0 + r + 6], [far, y0 + r, z1 - r - 6], r); k.rod(f, c, [X, y1 - r, z0 + r + 6], [X, y1 - r, z1 - r - 6], r);
  },
};

// ---- 상판 위에 올린 것(hutch). ya 상판 윗면, yb 맨 위
function hutch(k, s, kind, x0, x1, ya, yb, z0, z1) {
  const f = s.finish, c = s.color, W = x1 - x0, D = z1 - z0, t = 18, h = yb - ya; if (h < 30) return;
  if (kind === 'monitor') { const dp = Math.min(260, D * .45), a = W > 1300 ? x0 + W * .2 : x0 + 30, b = W > 1300 ? x1 - W * .2 : x1 - 30; k.box(s.topFinish, s.topColor, a, b, yb - t, yb, z0 + 12, z0 + 12 + dp, { r: 3 }); for (const q of [a + 20, b - 20 - t]) k.box(f, c, q, q + t, ya, yb - t, z0 + 24, z0 + dp, { r: 2, grain: 1 }); return; }
  if (kind === 'peg') { k.box(f, shade(c, .97), x0 + 2, x1 - 2, ya, yb, z0 + 2, z0 + 14, { r: 2 }); for (let i = 1; i < 12; i++) for (let j = 1; j < 5; j++) if (W > 300) beam(k, 'dark', shade(c, .55), [lerp(x0, x1, i / 12), lerp(ya, yb, j / 5) - 5, z0 + 14], [lerp(x0, x1, i / 12), lerp(ya, yb, j / 5) + 5, z0 + 14], 10, .8); k.box(f, c, x0 + W * .12, x0 + W * .55, ya + h * .55, ya + h * .55 + 16, z0 + 14, z0 + 14 + Math.min(150, D * .3), { r: 2 }); return; }
  if (kind === 'carrel') { // 뒤와 양옆 칸막이, 위쪽 선반과 조명
    const dp = Math.min(250, D * .42); k.box(f, c, x0, x1, ya, yb, z0, z0 + t, { r: 2 }); for (const q of [x0, x1 - t]) k.box(f, c, q, q + t, ya, yb, z0 + t, z1 - D * .08, { r: 3, grain: 1 });
    if (h > 380) { const ys = yb - Math.min(300, h * .34); k.box(f, c, x0 + t, x1 - t, ys - t, ys, z0 + t, z0 + t + dp, { r: 2 }); k.box('plastic', '#f6f4ec', x0 + W * .18, x1 - W * .18, ys - t - 14, ys - t, z0 + t + dp - 50, z0 + t + dp - 14, { r: 3 }); k.box(f, c, x0 + t, x1 - t, yb - t, yb, z0 + t, z0 + t + dp, { r: 2 }); } return;
  }
  // shelf: 양쪽 옆판에 얹은 선반. book: 뒤판과 칸막이가 있는 책장
  const dp = Math.min(kind === 'book' ? 260 : 220, D * .45), n = Math.max(1, Math.round(h / 340)), m = kind === 'book' ? Math.max(1, Math.round(W / 620)) : 1, za = z0 + 3, zb = za + dp;
  for (const q of [x0 + 2, x1 - 2 - t]) k.box(f, c, q, q + t, ya, yb, za, zb, { r: 2, grain: 1 });
  for (let i = 1; i <= n; i++) { const y = lerp(ya, yb, i / n); k.box(f, c, x0 + 2 + t, x1 - 2 - t, y - t, y, za, zb - (i === n ? 0 : 6), { r: 2, ao: () => i === n ? 1 : .9 }); }
  if (kind === 'book') { k.box(f, c, x0 + 2 + t, x1 - 2 - t, ya, yb - t, za, za + 5, { r: .5, ao: () => .6 }); for (let j = 1; j < m; j++) { const X = lerp(x0, x1, j / m); k.box(f, c, X - t / 2, X + t / 2, ya, yb - t, za + 5, zb - 6, { r: 2, grain: 1, ao: () => .9 }); } }
}
// 화장대 거울. a 거울 아래, b 맨 위
function mirror(k, s, kind, x0, x1, yt, b, z0) {
  const f = s.finish, c = s.color, cx = (x0 + x1) / 2, W = x1 - x0, a = yt + 14, T = g.THREE, M = '#dfe6ea'; if (b - a < 40) return;
  if (kind === 'round') { const r = Math.max(10, Math.min(W * .3, (b - a) / 2, 340)), cy = b - r; k.disc(f, c, cx, cy, z0 + 14, r, 20, 'z', 48); k.disc('mirror', M, cx, cy, z0 + 25, Math.max(2, r - 14), 3, 'z', 48); k.box(f, c, cx - 16, cx + 16, yt - 2, cy, z0 + 2, z0 + 14, { r: 2 }); return; }
  if (kind === 'arch') { const w = Math.max(10, Math.min(W * .5, 520, (b - a) * 1.4) / 2), ya = b - w; k.box(f, c, cx - w, cx + w, a, ya, z0 + 4, z0 + 24, { r: 2 }); k.disc(f, c, cx, ya, z0 + 14, w, 20, 'z', 48); k.box('mirror', M, cx - w + 16, cx + w - 16, a + 16, ya, z0 + 23, z0 + 26, { r: .5 }); k.disc('mirror', M, cx, ya, z0 + 24.5, Math.max(2, w - 16), 3, 'z', 48); for (const e of [-1, 1]) k.box(f, c, cx + e * w * .6 - 12, cx + e * w * .6 + 12, yt - 2, a + 20, z0 + 2, z0 + 20, { r: 2 }); return; }
  const w = Math.min(W * (kind === 'triple' ? .36 : .62), kind === 'triple' ? 420 : 620) / 2;
  k.box(f, c, cx - w, cx + w, a, b, z0 + 4, z0 + 24, { r: 6, seg: 2 }); k.box('mirror', M, cx - w + 20, cx + w - 20, a + 20, b - 20, z0 + 23, z0 + 26, { r: 1 }); for (const e of [-1, 1]) k.box(f, c, cx + e * w * .6 - 12, cx + e * w * .6 + 12, yt - 2, a + 20, z0 + 2, z0 + 20, { r: 2 });
  if (kind === 'triple') for (const e of [-1, 1]) { // 앞으로 살짝 접힌 양쪽 날개
    const ww = Math.min(W * .27, 300), hh = (b - a) * .92, put = (fin, col, bw, bh, bd, dz) => { const q = new T.BoxGeometry(bw, bh, bd); q.translate(e * ww / 2, 0, dz); q.rotateY(-e * .5); q.translate(cx + e * (w + 3), a + hh / 2, z0 + 14); k.add(fin, col, q, { grain: 1 }); };
    put(f, c, ww, hh, 18, 0); put('mirror', M, ww - 28, hh - 28, 3, 10);
  }
}

// ---- 테이블 하나. 범위 안에 상판, 다리, 서랍, 위에 올린 것을 모두 그린다
function one(k, s, x0, x1, y0, y1, z0, z1, o = {}) {
  const W = x1 - x0, H = y1 - y0, D = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, t = s.type;
  const mk = t === 'vanity' && H > 1000 ? s.vanityMirror || 'rect' : 'none', hk = !s.hutch || s.hutch === 'none' || o.noHutch ? null : s.hutch === 'monitor' ? (H > 400 ? 'monitor' : null) : H > 1000 ? s.hutch : null;
  const base = mk !== 'none' ? Math.min(760, H * .56) : hk === 'monitor' ? H - clamp(H * .14, 40, 120) : hk ? Math.min(750, H * .56) : H, yt = y0 + base;
  const tt = clamp(s.topThick || { thin: 16, thick: 52, bevel: 30 }[s.topEdge] || (LOOK[s.topLook] && s.topLook !== 'marble' && s.topLook !== 'stone' ? 12 : s.topLook === 'slat' ? 22 : DESKS.includes(t) ? 25 : Math.min(36, base * .09)), 2, Math.max(2, base * .5)), yu = yt - tt;
  const shape = s.topShape || (s.round ? 'oval' : 'rect'), lw = s.legs === 'block' ? clamp(Math.min(W, D) * .09, 40, 70) : 45, over = ['taper', 'metal'].includes(s.legs) ? 20 : 0, drop = s.leaf === 'drop' && W > 500 ? tt + 3 : 0;
  // 상판
  if (drop) { const fh = Math.min(base * .6, Math.max(W * .3, 200)), [f, c] = topLook(s); top(k, s, x0 + drop, x1 - drop, z0, z1, yu, yt, 'rect'); for (const e of [-1, 1]) { k.box(f, c, e < 0 ? x0 : x1 - tt, e < 0 ? x0 + tt : x1, yt - fh, yt - 3, z0 + 3, z1 - 3, { r: Math.min(5, tt / 3), grain: 2 }); for (const z of [lerp(z0, z1, .25), lerp(z0, z1, .75)]) k.rod('metal', '#9a9ea3', [e < 0 ? x0 + tt + 1.5 : x1 - tt - 1.5, yt - 5, z - 30], [e < 0 ? x0 + tt + 1.5 : x1 - tt - 1.5, yt - 5, z + 30], 4); } }
  else if (s.leaf === 'mid' && ['rect', 'soft'].includes(shape) && W > 700) { const m = clamp(W * .16, 120, 260); top(k, s, x0, cx - m - 1.5, z0, z1, yu, yt, 'rect'); top(k, s, cx - m + 1.5, cx + m - 1.5, z0, z1, yu, yt, 'rect'); top(k, s, cx + m + 1.5, x1, z0, z1, yu, yt, 'rect'); }
  else top(k, s, x0, x1, z0, z1, yu, yt, shape);
  // 다리가 설 자리. 둥근 상판은 안쪽으로 들인다
  let lx0 = x0 + drop, lx1 = x1 - drop, lz0 = z0, lz1 = z1;
  if (shape === 'soft') { const i = clamp(Math.min(W, D) * .14, 1.5, 55) * .45; lx0 += i; lx1 -= i; lz0 += i; lz1 -= i; }
  if (shape === 'oval') { lx0 = cx - W * .36; lx1 = cx + W * .36; lz0 = cz - D * .36; lz1 = cz + D * .36; }
  if (shape === 'capsule') { const i = Math.min(D * .22, W * .2); lx0 += i; lx1 -= i; lz0 += D * .08; lz1 -= D * .08; }
  if (shape === 'half') { lx0 = cx - W * .37; lx1 = cx + W * .37; lz1 = z0 + D * .64; }
  const sides = { left: s.left, right: s.right }, cw = Math.min(W * .34, 420), has = (s.left || s.right) && !o.noSides, B = has ? null : s.tableBase, corner = !B || B === 'corner' || B === 'uframe' || !BASE[B], q = B === 'uframe' ? { ...s, legs: 'sled' } : s, L = q.legs;
  if (has) for (const e of ['left', 'right']) if (sides[e]) cabinet(k, s, sides[e], e === 'left' ? x0 : x1 - cw, e === 'left' ? x0 + cw : x1, y0, yu, z0, z1);
  // 상판 바로 밑 서랍, 테두리 판, 선반, 가림판
  const ap = s.apron ? (s.apron === 'none' ? 0 : s.apron === 'slim' ? 45 : 110) : ['block', 'taper'].includes(L) && !DESKS.includes(t) && !s.shelf && base > 500 && !s.round && shape === 'rect' && !LOOK[s.topLook] ? 70 : 0;
  if (s.mid && yu - y0 > 60) { const a = (has && s.left ? x0 + cw : lx0 + lw + over) + 2, b = (has && s.right ? x1 - cw : lx1 - lw * .7 - over) - 2, h = Math.min(120, base * .16), hp = HOLD[s.handle] || 0; k.box(s.finish, s.color, a, b, yu - h, yu - h + 12, lz0 + 60, lz1 - 30 - hp, { r: 1 }); for (const e of [a, b - 14]) k.box(s.finish, s.color, e, e + 14, yu - h, yu, lz0 + 60, lz1 - 26 - hp, { r: 1 }); front(k, s, [s.mid], a, b, yu - h, yu - 1, lz0 + 60, lz1 - 6 - hp, { flushTop: true }); }
  else if (ap && corner && !has && !['pedestal', 'none', 'sled'].includes(L) && yu - y0 > ap * 2) for (const e of [-1, 1]) { const h = ap, i = over + lw * .3; k.box(s.legFinish, s.legColor, lx0 + lw + i * .5, lx1 - lw - i * .5, yu - h, yu, e < 0 ? lz0 + i : lz1 - i - 20, e < 0 ? lz0 + i + 20 : lz1 - i, { r: 1, ao: () => .85 }); k.box(s.legFinish, s.legColor, e < 0 ? lx0 + i : lx1 - i - 20, e < 0 ? lx0 + i + 20 : lx1 - i, yu - h, yu, lz0 + lw, lz1 - lw, { r: 1, ao: () => .85 }); }
  if (s.shelf) { const ys = y0 + base * (base < 420 ? .36 : .28), i = corner ? 4 : Math.min(W * .16, 150); k.box(s.topFinish, s.topColor, lx0 + i, lx1 - i, ys - 16, ys + 16, lz0 + 6, lz1 - 6, { r: 2, ao: () => .85 }); }
  if (s.screen) { const h = Math.min(300, base * .42); k.box('paint', s.screen, lx0 + lw, lx1 - lw, yu - h, yu - 4, lz0 + 34, lz0 + 50, { r: 2 }); }
  if (s.keyTray && yu - y0 > 200 && W > 500) { const w = Math.min(W * .3, 340), ya = yu - 78; k.box(s.topFinish, s.topColor, cx - w, cx + w, ya, ya + 16, cz + D * .05, z1 - 14, { r: 3 }); for (const e of [-1, 1]) k.box('metal', '#8c9095', cx + e * (w - 8) - 6, cx + e * (w - 8) + 6, ya + 14, yu, cz + D * .05, z1 - 50, { r: 1 }); }
  // 다리
  if (o.noLegs || yu - y0 < 5) { /* 다리는 부르는 쪽이 그린다 */ }
  else if (has && s.left && s.right) { /* 양쪽 서랍장이 다리다 */ }
  else if (has) { const p = { ...s, midLeg: false }; if (L === 'sled') legs(k, p, x0, x1, y0, yu, z0 + 10, z1 - 10, { only: [s.left ? x1 - 16 : x0 + 16] }); else legs(k, p, s.left ? x1 - lw : x0, s.left ? x1 : x0 + lw, y0, yu, z0 + 4, z1 - 4, { w: lw }); }
  else if (!corner) BASE[B](k, s, lx0, lx1, y0, yu, lz0, lz1);
  else {
    legs(k, q, lx0 + over, lx1 - over, y0, yu, lz0 + over, lz1 - over, { w: lw });
    if (['metal', 'sled'].includes(L)) for (const e of [-1, 1]) { k.box('metal', s.legColor, lx0 + over + 14, lx1 - over - 14, yu - 28, yu, e < 0 ? lz0 + over + 4 : lz1 - over - 24, e < 0 ? lz0 + over + 24 : lz1 - over - 4, { r: 2 }); k.box('metal', s.legColor, e < 0 ? lx0 + over + 4 : lx1 - over - 24, e < 0 ? lx0 + over + 24 : lx1 - over - 4, yu - 28, yu, lz0 + over + 14, lz1 - over - 14, { r: 2 }); }
    // 다리를 잇는 가로대
    if (s.stretcher && s.stretcher !== 'none' && !['pedestal', 'none', 'sled', 'plinth'].includes(L) && yu - y0 > 200) { const i = over + lw / 2 + (L === 'taper' ? 6 : 0), xa = lx0 + i, xb = lx1 - i, za = lz0 + i, zb = lz1 - i, ys = lerp(y0, yu, t === 'bartable' ? .3 : .22), a = Math.min(22, lw * .6), b = 36;
      for (const X of [xa, xb]) bar(k, s, [X, ys, za], [X, ys, zb], a, b); if (s.stretcher === 'h') bar(k, s, [xa, ys, cz], [xb, ys, cz], b, a); if (s.stretcher === 'box') for (const Z of [za, zb]) bar(k, s, [xa, ys, Z], [xb, ys, Z], b, a); }
  }
  if (hk) hutch(k, s, hk, x0, x1, yt, y1, z0, z1);
  if (mk !== 'none') mirror(k, s, mk, x0, x1, yt, y1, z0);
  return { yt, yu, tt };
}

// ---- 종류마다 다른 짜임
// 다리를 접어 상판 밑에 붙인 모습. 가장 얇은 쪽이 두께이고 세워 두었으면 상판이 앞을 본다
function folded(k, s, W, H, D) {
  const dim = [W, H, D], ic = dim.indexOf(Math.min(W, H, D)), rest = [0, 1, 2].filter(i => i !== ic), ia = dim[rest[0]] >= dim[rest[1]] ? rest[0] : rest[1], ib = rest.find(i => i !== ia), L = dim[ia] / 2, M = dim[ib] / 2, S = dim[ic] / 2;
  const B = (f, c, a0, a1, b0, b1, c0, c1, o) => { const r = []; r[ia] = [a0, a1]; r[ib] = [b0, b1]; r[ic] = [c0, c1]; k.box(f, c, r[0][0], r[0][1], r[1][0], r[1][1], r[2][0], r[2][1], o); };
  const [f, c] = topLook(s), tt = clamp(S * .9, 2, 45), lt = Math.min(S * 2 - tt - 1, 26), bw = Math.min(24, M * .2), i = Math.min(60, L * .08), j = Math.min(50, M * .12);
  if (s.topLook === 'slat') { const n = clamp(Math.round(L * 2 / 64), 3, 26), w = L * 2 / n; for (let e = 0; e < n; e++) B(f, e % 2 ? shade(c, .96) : c, -L + w * e + 1, -L + w * (e + 1) - 1, -M, M, S - tt, S, { r: Math.min(2.5, tt / 4) }); } else B(f, c, -L, L, -M, M, S - tt, S, { r: Math.min(6, tt / 3) });
  if (lt < 4) return; const c0 = S - tt - lt, c1 = S - tt;
  for (const e of [-1, 1]) { const a = e * (L - i), m = M - j - (e > 0 ? bw + 5 : 0); B(s.legFinish, s.legColor, Math.min(a, a - e * bw), Math.max(a, a - e * bw), -m, m, c0, c1, { r: 3 }); for (const u of [-1, 1]) B(s.legFinish, s.legColor, Math.min(a, e * L * .08), Math.max(a, e * L * .08), u < 0 ? -m : m - bw, u < 0 ? -m + bw : m, c0, c1, { r: 3 }); }
  for (const a of [-L * .5, L * .5]) B('metal', '#8c9095', a - 10, a + 10, -M + j, M - j, c1 - Math.min(6, lt / 2), c1, { r: 1 });
}
// ㄱ자 책상. 긴 쪽이 뒤에 놓이고 deskSide 쪽이 앞으로 꺾인다
function ldesk(k, s, W, H, D) {
  const x = W / 2, y = H / 2, z = D / 2, e = s.deskSide === 'left' ? -1 : 1, dm = clamp(D * .45, 380, 700), wr = clamp(W * .38, 380, 700), hk = s.hutch === 'monitor' && H > 400, base = hk ? H - clamp(H * .14, 40, 120) : H, yt = -y + base;
  const tt = clamp(s.topThick || { thin: 16, thick: 52, bevel: 30 }[s.topEdge] || 25, 2, base * .5), yu = yt - tt, zm = -z + dm, ra = e > 0 ? x - wr : -x, rb = ra + wr, [f, c] = topLook(s), r = s.topShape && s.topShape !== 'rect' ? Math.min(40, tt) : Math.min(6, tt / 3), lf = s.legFinish, lc = s.legColor;
  k.box(f, c, -x, x, yu, yt, -z, zm, { r, seg: r > 10 ? 3 : 1, grain: 0 }); k.box(f, c, ra, rb, yu, yt, zm + 2, z, { r, seg: r > 10 ? 3 : 1, grain: 2 });
  if (s.tableBase === 'slab' || s.legs === 'panel') { const t = 22; k.box(lf, lc, -e * x - (e > 0 ? 0 : t) + (e > 0 ? 20 : -20), -e * x + (e > 0 ? t : 0) + (e > 0 ? 20 : -20), -y, yu, -z + 8, zm - 8, { grain: 1, r: 3 }); k.box(lf, lc, ra + 8, rb - 8, -y, yu, z - 20 - t, z - 20, { grain: 1, r: 3 }); k.box(lf, lc, e > 0 ? x - 20 - t : -x + 20, e > 0 ? x - 20 : -x + 20 + t, -y, yu, -z + 8, zm - 8, { grain: 1, r: 3 }); k.box(lf, lc, -x + 42, x - 42, yu - Math.min(240, base * .36), yu, -z + 40, -z + 58, { r: 2, ao: () => .9 }); }
  else if (s.legs !== 'none') { // 바깥 귀퉁이마다 다리, 상판 밑으로 틀
    const m = lf === 'metal', a = m ? 32 : 50, i = m ? 14 : 4, P = [[-x + i, -z + i], [x - i - a, -z + i], [-e * x + (e > 0 ? i : -i - a), zm - i - a], [e > 0 ? ra + i : rb - i - a, z - i - a], [e > 0 ? x - i - a : -x + i, z - i - a]];
    for (const [px, pz] of P) { k.box(lf, lc, px, px + a, -y + (m ? 6 : 0), yu, pz, pz + a, { r: m ? 5 : 4, grain: 1 }); if (m) k.box('plastic', '#2a2b2e', px + 2, px + a - 2, -y, -y + 8, pz + 2, pz + a - 2, { r: 2 }); }
    for (const Z of [-z + i + 4, zm - i - 26]) k.box(lf, lc, -x + i + a, x - i - a, yu - 28, yu, Z, Z + 22, { r: 2 }); for (const X of [ra + i + 4, rb - i - 26]) k.box(lf, lc, X, X + 22, yu - 28, yu, zm - i, z - i - a, { r: 2 });
  }
  if (s.screen) k.box('paint', s.screen, -x + 50, x - 50, yu - Math.min(300, base * .42), yu - 4, -z + 34, -z + 50, { r: 2 });
  const row = s.left || s.right; if (row && W - wr > 500) { const cw = Math.min((W - wr) * .5, 420), a = e > 0 ? -x + 30 : x - 30 - cw; cabinet(k, s, row, a, a + cw, -y, yu, -z, zm); }
  if (hk) hutch(k, s, 'monitor', -x, x, yt, y, -z, zm);
}
// h형 책상. deskSide 쪽에 바닥부터 서는 책장이 있고 책상이 옆으로 붙는다. 책장은 책상 쪽으로 열린다
function hdesk(k, s, W, H, D) {
  const x = W / 2, y = H / 2, z = D / 2, e = s.deskSide === 'right' ? 1 : -1, bw = clamp(W * .27, 230, 400), t = 18, f = s.finish, c = s.color, a = e < 0 ? -x : x - bw, b = a + bw, n = Math.max(3, Math.round(H / 340));
  for (const Z of [-z, z - t]) k.box(f, c, a, b, -y, y, Z, Z + t, { r: 2, grain: 1 }); k.box(f, c, e < 0 ? a : b - 6, e < 0 ? a + 6 : b, -y, y, -z + t, z - t, { r: .5, ao: () => .7 });
  for (let i = 0; i <= n; i++) { const Y = i === n ? y - t / 2 : lerp(-y + 40, y - t / 2, i / n); k.box(f, c, a + 4, b - 4, Y - t / 2, Y + t / 2, -z + t, z - t, { r: 2, ao: () => i === n ? 1 : .9 }); }
  k.box(f, shade(c, .93), a + 6, b - 6, -y, -y + 34, -z + t, z - t, { r: 1 });
  // 책상은 책장에 한쪽을 걸치고 반대쪽만 다리로 선다
  const dx0 = e < 0 ? b : -x, dx1 = e < 0 ? x : a, yd = -y + Math.min(750, H * .56), r = one(k, s, dx0, dx1, -y, yd, -z + 4, z - 4, { noLegs: true, noHutch: true, noSides: true }), far = e < 0 ? dx1 : dx0, lw = 45;
  if (s.legs === 'panel' || s.legs === 'none' || s.legs === 'plinth') k.box(s.legFinish, s.legColor, e < 0 ? far - 24 : far, e < 0 ? far : far + 24, -y, r.yu, -z + 10, z - 10, { r: 3, grain: 1 });
  else if (s.legs === 'sled') legs(k, { ...s, midLeg: false }, dx0, dx1, -y, r.yu, -z + 14, z - 14, { only: [e < 0 ? far - 16 : far + 16] }); else legs(k, { ...s, midLeg: false }, e < 0 ? far - lw : far, e < 0 ? far : far + lw, -y, r.yu, -z + 8, z - 8, { w: lw });
  k.box(f, c, dx0 + 2, dx1 - 30, r.yu - Math.min(220, H * .14), r.yu, -z + 30, -z + 30 + t, { r: 2, ao: () => .9 });
}
// 아일랜드 식탁. 앞은 수납장이고 상판이 뒤로 나와 의자를 넣는다
function island(k, s, W, H, D) {
  const x = W / 2, y = H / 2, z = D / 2, tt = clamp(s.topThick || { thin: 16, thick: 52, bevel: 30 }[s.topEdge] || 36, 2, H * .4), yu = y - tt, ov = Math.min(30, W * .03), bd = D > 650 ? D * .6 : D - 24, t = 18, f = s.finish, c = s.color, hp = HOLD[s.handle] || 0, zf = z - 12 - hp, zb = Math.max(-z, zf - bd), ph = s.legs === 'none' || H < 300 ? 0 : Math.min(90, H * .1), a = -x + ov, b = x - ov;
  top(k, s, -x, x, -z, z, yu, y);
  for (const X of [a, b - t]) k.box(f, c, X, X + t, -y, yu, zb, zf, { r: 2, grain: 1 }); k.box(f, c, a + t, b - t, -y + ph, -y + ph + t, zb, zf - 4, { r: 1 }); k.box(f, c, a + t, b - t, -y + ph, yu, zb, zb + t, { r: 1 });
  if (ph) k.box(f, shade(c, .8), a + t, b - t, -y, -y + ph + 1, zb + 10, zf - 50, { r: 1, ao: () => .8 });
  front(k, s, s.front && s.front.length ? s.front : ['DD', 'PP2'], a + t, b - t, -y + ph + t, yu, zb + t, zf);
  if (zb + z > 260) for (const X of [a + 6, b - 56]) k.box(s.legs === 'metal' ? 'metal' : f, s.legs === 'metal' ? s.legColor : c, X, X + 50, -y, yu, -z + 30, -z + 80, { r: 4, grain: 1 });
}
// 네스팅 테이블. 큰 것 아래에 작은 것이 앞으로 조금 나와 있다. 둥근 것은 높이가 다른 둘을 비껴 놓는다
function nest(k, s, W, H, D) {
  const x = W / 2, y = H / 2, z = D / 2, curved = s.round || ['oval', 'capsule', 'half'].includes(s.topShape), p = { ...s, mid: undefined, shelf: false, left: undefined, right: undefined };
  if (curved) { const a = Math.min(W * .66, D), b = Math.min(W * .5, D * .78); one(k, p, -x, -x + a, -y, y, -z, -z + a); one(k, p, x - b, x, -y, -y + H * .78, z - b, z); return; }
  const r = one(k, p, -x, x, -y, y, -z, z - D * .2), i = Math.min(W * .16, 90); one(k, p, -x + i, x - i, -y, r.yu - Math.min(30, H * .08), -z + D * .22, z);
}

g.FurnModel.family({ kind: Object.fromEntries(['desk', 'vanity', 'lowtable', 'foldtable', 'standdesk', 'ldesk', 'hdesk', 'carrel', 'pcdesk', 'consoletable', 'sidetable', 'extable', 'bartable', 'camptable', 'islandtable', 'nesttable'].map(t => [t, 'table'])), make: {
  // 책상, 식탁, 화장대와 그 갈래. 종류는 기본값과 짜임만 가르고 나머지는 변수가 정한다
  table(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, t = s.type, thin = Math.min(W, H, D);
    if ((s.legsFolded && thin < 200) || (FOLDS.includes(t) && thin < 110)) return folded(k, s, W, H, D);
    if (t === 'ldesk' && W >= 800 && D >= 700 && H > 200) return ldesk(k, s, W, H, D);
    if (t === 'hdesk' && H > 1000 && W >= 700) return hdesk(k, s, W, H, D);
    if (t === 'islandtable' && H > 200 && W > 300) return island(k, s, W, H, D);
    if (t === 'nesttable' && Math.min(W, D) > 250 && H > 200) return nest(k, s, W, H, D);
    one(k, s, -x, x, -y, y, -z, z);
  },
} });
Object.assign(g.FurnModel.lib, { tableTop: top }); // furn/parts.js가 함께 쓴다
})(typeof window === 'undefined' ? globalThis : window);
