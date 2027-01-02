// 의자: 식탁 의자, 스툴, 벤치, 흔들의자, 바 스툴, 접이식, 쉘, 좌식, 유아, 캠핑, 둥근 라탄, 바퀴 달린 의자, 휘어진 나무 의자. 그리는 법만 담는다. 종류와 변수의 형식은 shapes/chair.js에 있다.
// make의 함수는 (k, s, W, H, D)를 받는다. k는 조각을 모으는 통(furnmodel.js의 kit), s는 빈 곳까지 채운 생김새, W, H, D는 바깥 가로, 높이, 세로(mm).
// 좌표는 x 가로, y 위, z 앞이고 원점은 상자 가운데다. 통이 모든 꼭짓점을 바깥 치수 안으로 누르므로 판정한 크기를 넘지 않는다.
(function (g) {
const { clamp, lerp, shade, legs } = g.FurnModel.lib, PI = Math.PI, SOFT = ['fabric', 'leather'], DARK = '#24262a';
const soft = s => SOFT.includes(s.finish) ? s.finish : 'fabric'; // 쿠션에 쓸 재질
const THIN = ['metal', 'sled', 'cantilever', 'wire', 'star', 'pedestal', 'caster']; // 가는 철제 받침

// ---- 함께 쓰는 조각
// 꺾이는 곳을 둥글린 길. 모서리 점 대신 앞뒤로 a만큼 떨어진 두 점과 그 사이 점을 넣는다
function bend(pts, a = 40, closed) {
  const n = pts.length;
  return pts.flatMap((p, i) => {
    if (!closed && (i === 0 || i === n - 1)) return [p];
    const cut = q => { const d = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) || 1, t = Math.min(a, d * .45) / d; return p.map((v, e) => lerp(v, q[e], t)); }, A = cut(pts[(i + n - 1) % n]), B = cut(pts[(i + 1) % n]);
    return [A, p.map((v, e) => lerp((A[e] + B[e]) / 2, v, .55)), B];
  });
}
// 등받이 면 위의 자리. u는 아래 0에서 위 1, e는 왼쪽 -1에서 오른쪽 1. o: { bw 반폭, y0, y1, z0(아래), z1(위), curve(가운데가 뒤로 들어가는 만큼) }
const backAt = (o, u, e) => [e * o.bw, lerp(o.y0, o.y1, u), lerp(o.z0, o.z1, u) - (o.curve || 0) * (1 - e * e)];
// 등받이 면을 따라 붙는 둥근 판. t 두께, puff가 있으면 앞이 볼록한 쿠션
function slab(k, f, c, o, u0, u1, e0, e1, t, r = 6, puff = 0, opt) {
  const h = Math.hypot(o.y1 - o.y0, o.z1 - o.z0), a = Math.atan2(o.z0 - o.z1, o.y1 - o.y0), L = (u1 - u0) * h, w = (e1 - e0) * o.bw; if (!(L > 1 && w > 1 && t > .5)) return;
  const q = k.round(-w / 2, w / 2, -L / 2, L / 2, -t / 2, t / 2, r, 2, o.curve || puff ? 1e-9 : 0), P = q.attributes.position, sa = Math.sin(a), ca = Math.cos(a);
  for (let i = 0; i < P.count; i++) {
    const lx = P.getX(i), ly = P.getY(i), b = backAt(o, (u0 + u1) / 2 + ly / h, (e0 + e1) / 2 + lx / o.bw), lz = P.getZ(i) * (puff && P.getZ(i) > 0 ? 1 + puff * (1 - Math.pow(2 * lx / w, 2)) * (1 - Math.pow(2 * ly / L, 2)) : 1);
    P.setXYZ(i, b[0], b[1] + lz * sa, b[2] + lz * ca);
  }
  q.computeVertexNormals(); k.add(f, c, q, opt);
}
// 휘어진 얇은 판. at(u, v)가 0~1에서 한쪽 면의 자리를 주고, 그 면에서 t만큼 떨어진 면을 하나 더 만들어 가장자리(rim: a는 u=0, b는 u=1, c는 v=0, d는 v=1)를 잇는다
function sheet(k, f, c, at, nu, nv, t, rim = 'abcd') {
  const T = g.THREE, w = nv + 1, top = [], N = [], v = [], I = [], P = (i, j) => top[clamp(i, 0, nu) * w + clamp(j, 0, nv)];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) top.push(at(i / nu, j / nv));
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const a = P(i + 1, j).map((q, e) => q - P(i - 1, j)[e]), b = P(i, j + 1).map((q, e) => q - P(i, j - 1)[e]), n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...n); N.push(l > 1e-9 ? n.map(q => q / l) : null); }
  N.forEach((n, q) => { if (!n) N[q] = N[Math.min(N.length - 1, q + w)] || N[Math.max(0, q - w)] || [0, 1, 0]; });
  const far = q => top[q].map((p, e) => p + N[q][e] * t);
  for (const off of [0, 1]) { const base = v.length / 3; top.forEach((p, q) => v.push(...(off ? far(q) : p))); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = base + i * w + j; I.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); } }
  const edge = list => { const base = v.length / 3; for (const q of list) v.push(...top[q], ...far(q)); for (let n = 0; n < list.length - 1; n++) { const a = base + n * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }, row = i => Array.from({ length: w }, (_, j) => i * w + j), col = j => Array.from({ length: nu + 1 }, (_, i) => i * w + j);
  if (rim.includes('a')) edge(row(0)); if (rim.includes('b')) edge(row(nu)); if (rim.includes('c')) edge(col(0)); if (rim.includes('d')) edge(col(nv));
  const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(v, 3)); q.setIndex(I); q.computeVertexNormals();
  const M = q.attributes.normal, m = top.length; for (let i = 0; i < m * 2; i++) if (Math.hypot(M.getX(i), M.getY(i), M.getZ(i)) < .5) { const o = i % m + w < m ? i + w : i - w; M.setXYZ(i, M.getX(o), M.getY(o), M.getZ(o)); } // 한 점에 모인 가운데는 이웃의 법선을 쓴다
  k.add(f, c, q);
}
// 가운데 기둥과 다섯 발. wheels면 바퀴를, 아니면 미끄럼 발을 단다
function starBase(k, f, lc, cx, cz, y0, y1, R, wheels) {
  const h = y1 - y0; if (h < 8) return; const hub = y0 + Math.min(95, h * .5), wr = Math.min(27, h * .14), fy = y0 + (wheels ? wr * 2 + 12 : 16);
  for (let i = 0; i < 5; i++) {
    const a = PI / 2 + i * PI * .4, px = cx + Math.cos(a) * (R - 30), pz = cz + Math.sin(a) * (R - 30); k.rod(f, lc, [cx, hub, cz], [px, fy, pz], 24, 15, 10);
    if (wheels) { k.disc('plastic', '#1d1e21', px, y0 + wr, pz, wr, 34, 'x', 20); k.rod('plastic', lc, [px, y0 + wr + 3, pz], [px, fy + 4, pz], 9); } else k.disc('plastic', '#1d1e21', px, y0 + 6, pz, 17, 12, 'y', 14);
  }
  k.rod('metal', '#8b8f95', [cx, hub - 15, cz], [cx, y1, cz], 15); k.rod('plastic', lc, [cx, hub - 25, cz], [cx, Math.min(y1, hub + 105), cz], 26);
}
// 벌어진 네 다리. 위로 갈수록 안으로 모인다. ring(0~1 높이)이 있으면 그 높이에 발걸이를 두른다. 다리 위의 자리를 주는 함수를 돌려준다
function splay(k, f, c, x0, x1, y0, y1, z0, z1, o = {}) {
  const r = o.r || 13, r1 = o.r1 || r, m = o.in === undefined ? .16 : o.in, ix = (x1 - x0) * m, iz = (z1 - z0) * m, E = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const at = (ex, ez, u) => [lerp(ex < 0 ? x0 + r1 : x1 - r1, ex < 0 ? x0 + r + ix : x1 - r - ix, u), lerp(y0, y1, u), lerp(ez < 0 ? z0 + r1 : z1 - r1, ez < 0 ? z0 + r + iz : z1 - r - iz, u)];
  for (const [ex, ez] of E) k.rod(f, c, at(ex, ez, 0), at(ex, ez, 1), r1, r, 12);
  if (o.ring > 0 && o.ring < 1) E.forEach((a, i) => { const b = E[(i + 1) % 4]; k.rod(f, c, at(a[0], a[1], o.ring), at(b[0], b[1], o.ring), o.rr || r * .7, o.rr || r * .7, 8); });
  return at;
}
// 앉는 면. y1이 윗면. 두께를 돌려준다. kind: flat 판, cushion 쿠션, saddle 가운데가 파인 판, woven 엮은 것
function seat(k, s, x0, x1, y1, z0, z1, o = {}) {
  const T = g.THREE, kind = o.kind || 'flat', f = s.finish, c = s.color, sf = soft(s), sc = s.seatColor, w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, t = o.t || 28; if (!(w > 1 && d > 1)) return 0;
  const hard = SOFT.includes(f) ? s.legFinish : f, hc = SOFT.includes(f) ? s.legColor : c; // 천 의자의 좌판 틀은 다리와 같은 나무
  if (o.round) {
    const cyl = (ff, cc, ya, yb, m = 1) => { const q = new T.CylinderGeometry(1, 1, yb - ya, 40); q.scale(w / 2 * m, 1, d / 2 * m); q.translate(cx, (ya + yb) / 2, cz); k.add(ff, cc, q); };
    if (kind !== 'cushion') { cyl(hard, hc, y1 - 34, y1); return 34; }
    cyl(hard, hc, y1 - 62, y1 - 44, .96); cyl(sf, sc, y1 - 46, y1 - 14); const q = new T.SphereGeometry(1, 28, 6, 0, PI * 2, 0, PI / 2); q.scale(w / 2, 14, d / 2); q.translate(cx, y1 - 14, cz); k.add(sf, sc, q); return 62;
  }
  if (kind === 'cushion') { k.box(hard, hc, x0 + 8, x1 - 8, y1 - 62, y1 - 42, z0 + 8, z1 - 8, { r: 5 }); k.box(sf, sc, x0, x1, y1 - 50, y1, z0, z1, { r: 20, seg: 3, puff: .14 }); return 62; }
  if (kind === 'woven') { const e = Math.min(42, w * .12, d * .12); for (const [a, b, p, q] of [[x0, x1, z0, z0 + e], [x0, x1, z1 - e, z1], [x0, x0 + e, z0 + e, z1 - e], [x1 - e, x1, z0 + e, z1 - e]]) k.box(hard, hc, a, b, y1 - 34, y1 - 4, p, q, { r: 5 }); k.box('fabric', s.seatColor !== c ? sc : '#dcc9a3', x0 + e - 6, x1 - e + 6, y1 - 24, y1, z0 + e - 6, z1 - e + 6, { r: 7, seg: 2, puff: .2 }); return 34; }
  if (kind === 'saddle') { const q = k.round(x0, x1, y1 - t, y1, z0, z1, 10, 3, 1e-9), P = q.attributes.position; for (let i = 0; i < P.count; i++) if (P.getY(i) > y1 - t / 2) P.setY(i, P.getY(i) - Math.min(14, t * .45) * (1 - Math.pow(2 * (P.getX(i) - cx) / w, 2)) * (1 - Math.pow(2 * (P.getZ(i) - cz) / d, 4))); q.computeVertexNormals(); k.add(hard, hc, q, { grain: 0 }); return t; }
  k.box(hard, hc, x0, x1, y1 - t, y1, z0, z1, { r: 9, seg: 3 }); return t;
}
// 등받이 면 o 위에 모양대로 살과 판을 놓는다. lo는 등받이가 시작하는 높이(0~1)
function back(k, s, o, style, lo = .3) {
  const f = SOFT.includes(s.finish) && !['cushion', 'racing'].includes(style) ? s.legFinish : s.finish, c = f === s.finish ? s.color : s.legColor, S = (u0, u1, t, r, ff = f, cc = c, e0 = -1, e1 = 1, puff) => slab(k, ff, cc, o, u0, u1, e0, e1, t, r, puff);
  if (style === 'spindle') { S(.86, 1, 22, 8); const n = clamp(Math.round(o.bw * 2 / 78), 2, 26); for (let i = 1; i <= n; i++) { const e = lerp(-1, 1, i / (n + 1)) * .98; k.rod(f, c, backAt(o, .02, e), backAt(o, .9, e), 7, 6, 8); } }
  else if (style === 'panel' || style === 'mesh' || style === 'rail' && lo > .35) S(lo, .99, 16, 7);
  else if (style === 'rail') S(.78, 1, 20, 8);
  else if (style === 'rattan') { S(.87, 1, 20); S(lo, lo + .09, 18); S(lo + .07, .89, 6, 2, 'fabric', '#dcc9a3', -.97, .97); }
  else if (style === 'cushion' || style === 'racing') { S(lo, .99, 14, 6, SOFT.includes(s.finish) ? s.legFinish : s.finish, SOFT.includes(s.finish) ? s.legColor : s.color); slab(k, soft(s), s.seatColor, { ...o, z0: o.z0 + 10, z1: o.z1 + 10 }, lo + .03, .97, -.94, .94, 26, 12, .7); }
  else if (style === 'cross') { S(.85, 1, 20); S(lo, lo + .09, 18); for (const e of [-1, 1]) k.rod(f, c, backAt(o, lo + .06, -e * .93), backAt(o, .88, e * .93), 9, 9, 8); }
  else { S(.72, .98, 18); S(lo + .06, lo + .26, 14); } // slat: 가로살 두 줄
}
// 접어 둔 것: 가운데 변을 x, 긴 변을 y, 얇은 변을 z로 놓고 그린 뒤 실제 변에 맞춰 돌린다
function flat(k, W, H, D, draw) {
  const T = g.THREE, size = [W, H, D], thin = size.indexOf(Math.min(...size)), rest = [0, 1, 2].filter(a => a !== thin), long = size[rest[1]] > size[rest[0]] || rest[1] === 1 && size[1] === size[rest[0]] ? rest[1] : rest[0], mid = rest.find(a => a !== long);
  const e = [new T.Vector3(1, 0, 0), new T.Vector3(0, 1, 0), new T.Vector3(0, 0, 1)], X = e[mid].clone(), Y = e[long], Z = e[thin]; if (X.clone().cross(Y).dot(Z) < 0) X.negate();
  const m = new T.Matrix4().makeBasis(X, Y, Z), put = (f, c, q) => { q.applyMatrix4(m); k.add(f, c, q); };
  draw({
    box(f, c, x0, x1, y0, y1, z0, z1, o = {}) { if (x1 - x0 < .5 || y1 - y0 < .5 || z1 - z0 < .5) return; put(f, c, k.round(x0, x1, y0, y1, z0, z1, o.r === undefined ? 3 : o.r, o.seg || 1, o.puff)); },
    tube(f, c, pts, r, n = 48) { put(f, c, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), false, 'catmullrom', .08), n, r, 8, false)); },
  }, size[mid], size[long], size[thin]);
}

g.FurnModel.family({ kind: { stool: 'chair', bench: 'chair', rocker: 'chair' }, legs: {
  // 뒷다리 없이 앞에서 내려와 바닥을 돌아 나가는 관
  cantilever(k, s, x0, x1, y0, y1, z0, z1) { const r = Math.min(12, (y1 - y0) * .2, (x1 - x0) * .2), a = x0 + r, b = x1 - r, zf = z1 - r, zb = z0 + r, yf = y0 + r; k.tube(s.legFinish, s.legColor, bend([[a, y1, zf], [a, yf, zf], [a, yf, zb], [b, yf, zb], [b, yf, zf], [b, y1, zf]], 55), r, { n: 96 }); },
  // 나무 다리 넷을 철사로 엮은 받침
  wire(k, s, x0, x1, y0, y1, z0, z1) { const at = splay(k, s.legFinish, s.legColor, x0, x1, y0, y1, z0, z1, { in: .26, r: 14, r1: 9 }), E = [[-1, -1], [1, -1], [1, 1], [-1, 1]], W = (p, q) => k.rod('metal', DARK, p, q, 3.5, 3.5, 6); E.forEach((a, i) => { const b = E[(i + 1) % 4]; W(at(a[0], a[1], .4), at(b[0], b[1], .97)); W(at(b[0], b[1], .4), at(a[0], a[1], .97)); }); W(at(-1, -1, .97), at(1, 1, .97)); W(at(1, -1, .97), at(-1, 1, .97)); },
  star(k, s, x0, x1, y0, y1, z0, z1) { starBase(k, s.legFinish === 'metal' ? 'metal' : 'plastic', s.legColor, (x0 + x1) / 2, (z0 + z1) / 2, y0, y1, Math.min(x1 - x0, z1 - z0) / 2, false); },
  // 활처럼 휜 받침 위의 네 다리
  rocker(k, s, x0, x1, y0, y1, z0, z1, o = {}) {
    const f = s.legFinish, c = s.legColor, h = y1 - y0, w = Math.min(o.w || 38, (x1 - x0) * .3), t = Math.min(26, h * .3), zc = (z0 + z1) / 2, hz = (z1 - z0) / 2 + 45, rise = Math.min(h * .3, hz * .22, 70), up = zz => y0 + t / 2 + rise * Math.pow((zz - zc) / hz, 2);
    for (const a of [x0, x1 - w]) { k.strip(f, c, Array.from({ length: 9 }, (_, i) => { const zz = lerp(zc - hz, zc + hz, i / 8); return [zz, up(zz)]; }), a + 3, a + w - 3, t, { n: 28 }); for (const zz of [z0 + w / 2, z1 - w / 2]) k.rod(f, c, [a + w / 2, up(zz), zz], [a + w / 2, y1, zz + Math.sign(zc - zz) * Math.min(14, h * .06)], w * .42, w * .5, 12); }
  },
}, make: {
  // 식탁 의자, 스툴, 벤치, 흔들의자: 네 다리 위의 좌판과, 뒷기둥 사이의 등받이
  chair(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, st = s.type, wide = st === 'bench', L = s.legs, bs = st === 'stool' ? 'none' : s.chairBack || (wide ? 'none' : 'slat'), hasBack = bs !== 'none', thin = THIN.includes(L), lf = s.legFinish, lc = s.legColor;
    const sh = hasBack ? clamp(H * (st === 'rocker' ? .45 : .52), Math.min(H * .5, 400), 470) : H, ys = -y + sh, kind = s.chairSeat || (s.seatColor !== s.color ? 'cushion' : 'flat'), ax = s.arms && hasBack ? 30 : 0;
    const rnd = !hasBack && !wide && s.round !== false && Math.abs(W - D) < 60 && (st === 'stool' || s.round === true), th = seat(k, s, -x + ax, x - ax, ys, -z + (hasBack ? 30 : 0), z, { kind, round: rnd, t: wide ? 40 : 28 });
    const i = Math.min(W * .1, 70), disc = rnd ? W * .13 : 0, ly = ys - th + 3, lx = -x + disc + (L === 'block' ? 4 : i * .3), lz0 = hasBack ? -z + 60 : -z + 6 + disc, lz1 = z - (hasBack ? 12 : 6) - disc;
    legs(k, { ...s, midLeg: wide && W > 1500 }, lx, -lx, -y, ly, lz0, lz1, { w: wide ? 50 : 38 });
    if (hasBack && !wide && ['taper', 'block'].includes(L)) for (const e of [-1, 1]) k.rod(lf, lc, [e * (x - i * .8), -y + sh * .38, -z + 74], [e * (x - i * .8), -y + sh * .38, z - 32], 9);
    if (wide && ['taper', 'block', 'metal'].includes(L)) for (const zz of [lz0 + 14, lz1 - 32]) k.box(lf, lc, lx + 30, -lx - 30, ly - 70, ly, zz, zz + 18, { r: 2 }); // 벤치 좌판 아래 가로대
    if (!hasBack) return;
    // 등받이: 위로 갈수록 뒤로 눕고 가운데가 살짝 들어간다
    const cv = wide ? 0 : 18, z1 = -z + 14 + cv, o = { bw: x - i * .45, y0: ys - 4, y1: y - 3, z0: z1 + clamp(D * .1 + 14, 20, 90), z1, curve: cv }, pc = thin || SOFT.includes(s.finish) ? lc : s.color;
    for (const e of wide && W > 1500 ? [-1, 0, 1] : [-1, 1]) k.rod(lf, pc, [e * o.bw, ys - th + 2, o.z0], backAt(o, .97, e * .98), thin ? 10 : 15, thin ? 10 : 12, 14);
    back(k, s, o, bs);
    if (!s.arms) return;
    const a = s.chairArm || 'post', ya = ys + Math.min(200, (y - ys) * .6);
    for (const e of [-1, 1]) {
      const X = e * (x - 16);
      if (a === 'loop') { k.tube(lf, lc, bend([backAt(o, clamp((ya - o.y0) / (o.y1 - o.y0), .1, .9), e), [X, ya + 4, z * .1], [X, ya - 8, z - 66], [X, ys - 14, z - 82]], 70), 11, { n: 44 }); continue; }
      const zp = a === 't' ? 0 : z - 95, za = a === 't' ? -z * .5 : -z + 40, zf = a === 't' ? z * .5 : z - 60;
      k.rod(lf, lc, [X, ys - 20, zp + (a === 't' ? 0 : 5)], [X, ya - 8, zp - (a === 't' ? 0 : 5)], 13);
      k.box(SOFT.includes(s.finish) ? 'wood' : s.finish, lc, e < 0 ? -x : x - 38, e < 0 ? -x + 38 : x, ya - 12, ya + 12, za, zf, { r: 8, seg: 2 });
      if (a === 'pad') k.box(soft(s), s.seatColor, e < 0 ? -x : x - 40, e < 0 ? -x + 40 : x, ya + 6, ya + 30, za + 16, zf, { r: 10, seg: 2, puff: .2 });
    }
  },
  // 바 스툴: 높은 좌판, 발걸이, 낮은 등받이
  barstool(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, L = s.legs, bs = s.chairBack || 'none', hasBack = bs !== 'none', sh = hasBack ? H * clamp(1 - 270 / H, .6, .86) : H, ys = -y + sh, swivel = ['pedestal', 'star', 'caster'].includes(L), R = Math.min(x, z), lf = s.legFinish, lc = s.legColor;
    const kind = s.chairSeat || (swivel || s.seatColor !== s.color ? 'cushion' : 'flat'), rnd = s.round === true || s.round === undefined && !hasBack && Math.abs(W - D) < 60, m = Math.min(W, D) * .05, ring = s.footRing !== false;
    const th = seat(k, s, -x + m, x - m, ys, -z + (hasBack ? 24 : m), z - m, { kind, round: rnd }), ly = ys - th + 3, yr = -y + clamp(sh - 430, sh * .25, sh * .5);
    if (swivel) {
      if (L === 'pedestal') { const rb = Math.min(R * .88, 230); k.disc(lf, lc, 0, -y + 6, 0, rb, 12, 'y', 44); k.rod(lf, lc, [0, -y + 12, 0], [0, -y + 34, 0], rb * .8, 36, 36); k.rod(lf, lc, [0, -y + 30, 0], [0, ly - 50, 0], 27, 22, 20); k.rod(lf, lc, [0, ly - 70, 0], [0, ly, 0], 34, 40, 20); }
      else starBase(k, lf === 'metal' ? 'metal' : 'plastic', lc, 0, 0, -y, ly, R, L === 'caster');
      if (ring) { const rr = R * .62; k.tube(lf, lc, Array.from({ length: 12 }, (_, i) => [Math.cos(i * PI / 6) * rr, yr, Math.sin(i * PI / 6) * rr]), 9, { closed: true, tension: .5, n: 48 }); for (const e of [-1, 1]) k.rod(lf, lc, [0, yr + 24, 0], [e * rr, yr, 0], 7, 7, 8); }
    } else if (['taper', 'block', 'metal', 'wire'].includes(L)) { const wood = L !== 'metal'; splay(k, lf, lc, -x, x, -y, ly, -z, z, { in: .15, r: wood ? 17 : 11, r1: wood ? 12 : 11, ring: ring ? (yr + y) / (ly + y) : 0, rr: wood ? 10 : 8 }); }
    else { legs(k, s, -x + m, x - m, -y, ly, -z + m, z - m, { w: 34 }); if (ring && L !== 'none') k.rod(lf, lc, [-x + m + 14, yr, z - m - 14], [x - m - 14, yr, z - m - 14], 9); }
    if (!hasBack) return;
    const o = { bw: x * .82, y0: ys - 2, y1: y - 2, z0: -z + 40, z1: -z + 26, curve: 14 };
    for (const e of [-1, 1]) k.rod(lf, lc, [e * o.bw * .7, ys - th * .5, o.z0 - 8], backAt(o, .75, e * .7), 8, 8, 10);
    back(k, s, o, bs, .42);
  },
  // 접이식 의자: 앞다리가 등받이 꼭대기까지 이어지고 뒷다리가 X자로 엇갈린다
  folding(k, s, W, H, D) {
    const lf = s.legFinish === 'wood' ? 'wood' : 'metal', lc = s.legColor, f = s.finish, c = s.color, cush = s.chairSeat === 'cushion' || s.seatColor !== c, sf = cush ? soft(s) : f, sc = cush ? s.seatColor : c;
    if (s.folded) return flat(k, W, H, D, (q, M, Lh, S) => { // 납작하게 접어 세워 둔 모습
      const a = M / 2, b = Lh / 2, r = Math.max(2, Math.min(11, S / 2.2, M * .05)), xa = a - r, xb = xa - r * 2 - 3, t = Math.min(S - 2, 30);
      q.tube(lf, lc, bend([[-xa, -b + r, 0], [-xa, b - r, 0], [xa, b - r, 0], [xa, -b + r, 0]], 45), r, 64); q.tube(lf, lc, bend([[-xb, -b + r, 0], [-xb, b * .3, 0], [xb, b * .3, 0], [xb, -b + r, 0]], 30), r * .9, 56);
      q.box(sf, sc, -xb + r + 2, xb - r - 2, -b * .5, b * .14, -t / 2, t / 2, { r: Math.min(8, t / 3), seg: 2 }); q.box(f, c, -xa + r - 2, xa - r + 2, b * .5, b * .9, -Math.min(t, 14) / 2, Math.min(t, 14) / 2, { r: 5, seg: 2 });
      for (const v of [-.8, -.68]) q.box(lf, lc, v < -.7 ? -xa : -xb, v < -.7 ? xa : xb, b * v - r * .7, b * v + r * .7, -r * .7, r * .7, { r: r * .6 });
    });
    const x = W / 2, y = H / 2, z = D / 2, r = Math.max(2, Math.min(11, W * .04)), xa = x - r, xb = xa - r * 2 - 4, sh = clamp(H * .55, Math.min(H * .5, 380), 470), ys = -y + sh, zA = v => lerp(z - r, -z + r, (v + y) / H), zs0 = -z + D * .2, zs1 = z - D * .05, bz0 = -z + r + D * .04, bz1 = zs1 - D * .16, yl = -y + H * .14;
    k.tube(lf, lc, bend([[-xa, -y + r, z - r], [-xa, y - r, -z + r], [xa, y - r, -z + r], [xa, -y + r, z - r]], 55), r, { n: 72 });
    k.tube(lf, lc, bend([[-xb, -y + r, bz0], [-xb, ys - 26, bz1], [xb, ys - 26, bz1], [xb, -y + r, bz0]], 35), r, { n: 64 });
    k.rod(lf, lc, [-xa, yl, zA(yl)], [xa, yl, zA(yl)], r * .75); k.rod(lf, lc, [-xb, yl, lerp(bz0, bz1, (yl + y) / (sh - 26))], [xb, yl, lerp(bz0, bz1, (yl + y) / (sh - 26))], r * .75);
    const xs = xb - r - 2; if (cush) { k.box(f, c, -xs, xs, ys - 34, ys - 16, zs0, zs1, { r: 6 }); k.box(sf, sc, -xs + 4, xs - 4, ys - 24, ys, zs0 + 6, zs1 - 4, { r: 10, seg: 2, puff: .2 }); } else k.box(f, c, -xs, xs, ys - 22, ys, zs0, zs1, { r: 8, seg: 2 });
    const o = { bw: xa - r + 2, y0: ys, y1: y - r, z0: zA(ys), z1: zA(y - r), curve: 0 }; slab(k, f, c, o, .6, .97, -1, 1, 14, 6); if (cush) slab(k, sf, sc, { ...o, z0: o.z0 + 8, z1: o.z1 + 8 }, .64, .93, -.9, .9, 14, 6, .7);
  },
  // 쉘 의자: 좌판과 등받이가 이어진 한 장의 휜 판
  shell(k, s, W, H, D) {
    const T = g.THREE, x = W / 2, y = H / 2, z = D / 2, L = s.legs, f = s.finish === 'paint' ? 'plastic' : s.finish, c = s.color, sh = clamp(H * .55, Math.min(H * .5, 400), 470), ys = -y + sh, bh = y - ys, nu = 30, nv = 14, tub = s.arms;
    const C = new T.CatmullRomCurve3([[z - 6, ys - 30], [z - 36, ys - 4], [z * .25, ys - 16], [-z * .4, ys - 12], [-z + 82, ys + bh * .13], [-z + 54, ys + bh * .45], [-z + 32, ys + bh * .8], [-z + 18, y - 4]].map(([a, b]) => new T.Vector3(0, b, a))).getSpacedPoints(nu);
    sheet(k, f, c, (u, v) => {
      const i = Math.round(u * nu), p = C[i], a = C[Math.max(0, i - 1)], b = C[Math.min(nu, i + 1)], l = Math.hypot(b.y - a.y, b.z - a.z) || 1, ny = -(b.z - a.z) / l, nz = (b.y - a.y) / l, e = 2 * v - 1, t = clamp(Math.min(u, 1 - u) / .18, 0, 1);
      const hw = lerp(x - 6, x * .84, clamp((u - .45) / .5, 0, 1)) * lerp(u < .5 ? .8 : .62, 1, Math.sin(t * PI / 2)), bump = Math.exp(-Math.pow((u - .55) / (tub ? .3 : .22), 2)), lift = Math.sin(t * PI / 2) * Math.pow(Math.abs(e), tub ? 2 : 2.6) * (tub ? lerp(20, Math.min(150, bh * .42), bump) : lerp(18, 46, bump));
      return [e * hw, p.y + ny * lift, p.z + nz * lift];
    }, nu, nv, 9);
    if (s.chairSeat === 'cushion' || s.seatColor !== c) k.box(soft(s), s.seatColor, -x * .56, x * .56, ys - 20, ys - 2, -z * .36, z * .5, { r: 9, seg: 2, puff: .25 }); // 오목한 자리에 놓이는 얇은 방석
    const ly = ys - 24, x0 = -x * .8, z0 = -z + D * .16, z1 = z - D * .1; if (L === 'none' || ly + y < 5) return;
    k.box('plastic', DARK, -x * .42, x * .42, ly - 6, ly + 3, -z * .36, z * .36, { r: 4 });
    if (L === 'star' || L === 'caster' || L === 'pedestal') starBase(k, 'metal', s.legColor, 0, 0, -y, ly, Math.min(x, z), L === 'caster');
    else if (L === 'taper' || L === 'metal') splay(k, s.legFinish, s.legColor, x0, -x0, -y, ly, z0, z1, { in: .2, r: L === 'metal' ? 9 : 15, r1: 9 });
    else legs(k, s, x0, -x0, -y, ly, z0, z1, { w: 34 });
  },
  // 좌식 의자: 바닥에 놓는 좌판과 뒤로 누운 등받이
  floor(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, f = s.finish, c = s.color, sc = s.seatColor, th = clamp(H * .2, 40, 110);
    if (s.folded) { const r = Math.min(40, H * .2); k.pad(f, sc, -x, x, -y, -2, -z, z, r, .1); k.pad(f, c, -x + 6, x - 6, 2, y, -z + 8, z - 8, r, .12); return; } // 등받이를 좌판 위로 접은 모습
    const base = ['star', 'pedestal'].includes(s.legs) ? Math.min(70, H * .15) : 0, y0 = -y + base, aw = s.arms ? clamp(W * .14, 50, 110) : 0, t = clamp(D * .17, 50, 110), tilt = clamp((H - th) * .3, 10, D * .3), zb = -z + t * .6, zm = lerp(zb, z, .5);
    if (base) { k.disc('plastic', DARK, 0, -y + 8, 0, Math.min(x, z) * .8, 16, 'y', 40); k.rod('plastic', DARK, [0, -y + 14, 0], [0, y0 + 4, 0], 60, 50, 24); } // 회전판
    k.box('dark', shade(c, .5), -x + aw + 12, x - aw - 12, y0, y0 + 10, -z + 14, z - 16, { r: 3 });
    for (const [a, b] of [[zb, zm - 2], [zm + 2, z]]) k.pad(f, sc, -x + aw, x - aw, y0 + 6, y0 + th, a, b, Math.min(34, th * .45), .16);
    const o = { bw: x - aw, y0: y0 + th * .45, y1: y - 6, z1: -z + t / 2 + 6, z0: -z + t / 2 + 6 + tilt, curve: 0 };
    for (let i = 0; i < 3; i++) slab(k, f, c, o, i / 3 + .008, (i + 1) / 3 - .008, -1, 1, t, Math.min(34, t * .42), .3);
    if (aw) for (const e of [-1, 1]) k.pad(f, c, e < 0 ? -x : x - aw, e < 0 ? -x + aw : x, y0, Math.min(y, y0 + th + clamp(H * .22, 60, 170)), -z + t * .5, z * .6, Math.min(30, aw * .4), .1);
  },
  // 유아 식탁 의자: 넓게 벌어진 긴 다리, 높은 좌판, 식판과 발판
  highchair(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, f = s.finish, c = s.color, lf = s.legFinish, lc = s.legColor, metal = THIN.includes(s.legs), ys = -y + clamp(H * .58, H * .45, 620), sx = x * .62, zs = z * .6, cush = s.chairSeat === 'cushion' || s.seatColor !== c;
    if (s.legs !== 'none') { const at = splay(k, lf, lc, -x, x, -y, ys - 20, -z, z, { in: .19, r: metal ? 11 : 17, r1: metal ? 11 : 14, ring: .16, rr: metal ? 8 : 10 }), p = at(-1, 1, .5), q = at(1, 1, .5); k.box(f, c, p[0] - 10, q[0] + 10, p[1] - 9, p[1] + 9, p[2] - 50, Math.min(z, p[2] + 46), { r: 5 }); } // 발판
    k.box(f, c, -sx, sx, ys - 26, ys, -zs, zs, { r: 8, seg: 2 }); if (cush) k.box(soft(s), s.seatColor, -sx + 10, sx - 10, ys - 4, ys + 22, -zs + 24, zs - 6, { r: 10, seg: 2, puff: .25 });
    const o = { bw: sx - 6, y0: ys - 4, y1: y - 2, z0: -zs + 28, z1: -zs + 28 - Math.min(zs * .5, (y - ys) * .14), curve: 12 }, ya = ys + Math.min(170, (y - ys) * .5), bs = s.chairBack || 'panel';
    if (bs !== 'none') { for (const e of [-1, 1]) k.rod(lf, lc, [e * o.bw, ys - 20, o.z0], backAt(o, .97, e), 11, 10, 10); back(k, s, o, bs, .1); if (cush) slab(k, soft(s), s.seatColor, { ...o, z0: o.z0 + 10, z1: o.z1 + 10 }, .12, .9, -.8, .8, 22, 10, .6); }
    for (const e of [-1, 1]) { k.rod(lf, lc, [e * sx, ya, -zs + 20], [e * sx, ya, zs - 12], 10, 10, 10); k.rod(lf, lc, [e * sx, ys - 10, zs - 14], [e * sx, ya, zs - 14], 10, 10, 10); } // 옆 가드
    if (s.babyTray !== false) { const tx = Math.min(x, sx + 44), z0 = zs * .05, z1 = Math.min(z, zs + 120); k.box('plastic', '#f1efe9', -tx, tx, ya + 4, ya + 24, z0, z1, { r: 9, seg: 2 }); k.box('plastic', '#e2dfd6', -tx + 16, tx - 16, ya + 22, ya + 25, z0 + 16, z1 - 16, { r: 1 }); k.rod('plastic', '#f1efe9', [0, ys - 4, zs - 20], [0, ya + 6, zs - 6], 13, 13, 10); }
  },
  // 캠핑 의자: 가는 틀에 천을 건 것. quad, director, relax, moon
  camping(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, f = s.finish, c = s.color, lf = s.legFinish, lc = s.legColor, st = s.campStyle || 'quad', R = (p, q, r = 8) => k.rod(lf, lc, p, q, r, r, 8), foot = (px, pz) => k.disc('plastic', DARK, px, -y + 4, pz, 15, 8, 'y', 10);
    if (s.folded) { // 가방에 넣은 모습: 긴 자루와 조임끈 두 줄
      const h = [x, y, z], a = h.indexOf(Math.max(...h)), [b, d] = [0, 1, 2].filter(e => e !== a), r = Math.min(h[b], h[d]) * .8; k.box(f, c, -x + 3, x - 3, -y + 3, y - 3, -z + 3, z - 3, { r, seg: 3 });
      for (const u of [-.5, .45]) k.tube(f, shade(c, .55), bend([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => { const v = []; v[a] = u * h[a]; v[b] = p * (h[b] - 5); v[d] = q * (h[d] - 5); return v; }), r, true), 5, { closed: true, n: 40 });
      return;
    }
    if (st === 'moon') { // 기울어진 둥근 테와 오목한 천, 짧은 다리 넷
      const t = .5, Rb = Math.max(20, Math.min(x, z) - 10), cy = Math.max(-y + Rb * Math.sin(t) + Math.min(120, H * .2), y - 10 - Rb * Math.sin(t)), db = Rb * .6, P = (lx, lz, d) => [lx, cy - lz * Math.sin(t) - d * Math.cos(t), lz * Math.cos(t) - d * Math.sin(t)];
      k.tube(lf, lc, Array.from({ length: 14 }, (_, i) => P(Math.cos(i * PI / 7) * Rb, Math.sin(i * PI / 7) * Rb, 0)), 9, { closed: true, tension: .5, n: 56 });
      sheet(k, f, c, (u, v) => { u = .012 + .988 * u; return P(Math.cos(v * 2 * PI) * Rb * u, Math.sin(v * 2 * PI) * Rb * u, db * (1 - u * u)); }, 8, 28, 5, 'b');
      for (const e of [-1, 1]) { const a = P(e * Rb * .6, Rb * .55, db * .34), b = P(e * Rb * .6, -Rb * .3, db * .55); R(a, [e * (x - 12), -y, z - 12]); R(b, [e * (x - 12), -y, -z + D * .12]); foot(e * (x - 12), z - 14); foot(e * (x - 12), -z + D * .12); }
      return;
    }
    if (st === 'relax') { // 길게 누운 천과 옆 관, A자 다리, 나무 팔걸이
      const ys = -y + clamp(H * .36, Math.min(150, H * .3), 420), ym = lerp(ys, y, .55), X = x - 26, pr = [[z - 14, ys + 30], [z * .35, ys - 20], [-z * .25, ys - 10], [-z + 52, ym], [-z + 14, y - 12]], ya = Math.min(y - 30, ys + 190);
      k.strip(f, c, pr, -X + 6, X - 6, 6, { n: 32 });
      for (const e of [-1, 1]) {
        k.tube(lf, lc, pr.map(([a, b]) => [e * X, b, a]), 9, { n: 44, tension: .5 }); R([e * (x - 12), -y, z - 12], [e * X, ys - 20, z * .35]); R([e * (x - 12), -y, -z + D * .14], [e * X, ys - 10, -z * .25]); R([e * (x - 12), -y, -z + D * .14], [e * X, ym, -z + 52], 7);
        R([e * X, ys + 4, z * .62], [e * (x - 22), ya, z * .5], 7); k.box('wood', '#c79a66', e < 0 ? -x : x - 46, e < 0 ? -x + 46 : x, ya, ya + 16, -z * .55, z * .62, { r: 6, seg: 2 }); foot(e * (x - 12), z - 14); foot(e * (x - 12), -z + D * .14);
      }
      R([-(x - 12), -y + 9, z - 12], [x - 12, -y + 9, z - 12], 7); R([-(x - 12), -y + 9, -z + D * .14], [x - 12, -y + 9, -z + D * .14], 7);
      slab(k, f, shade(c, .8), { bw: x * .5, y0: ym, y1: y - 12, z0: -z + 52 + 26, z1: -z + 14 + 26, curve: 0 }, .55, .95, -1, 1, 40, 16, .3); // 머리 쿠션
      return;
    }
    if (st === 'director') { // 앞에서 볼 때 X자로 접히는 다리, 납작한 나무 팔걸이, 천 좌판과 등 띠
      const ys = -y + clamp(H * .55, H * .4, 480), ya = Math.min(y - 30, ys + Math.min(220, (y - ys) * .55)), X = x - 16, rz = v => lerp(-z + 36, -z + 16, clamp((v - ys) / Math.max(1, y - ys), 0, 1));
      for (const e of [-1, 1]) {
        k.box(lf, lc, e * X - 13, e * X + 13, -y, -y + 26, -z + 8, z - 8, { r: 4 }); k.box(lf, lc, e * X - 13, e * X + 13, ys - 26, ys, -z + 20, z - 8, { r: 4 });
        k.box(lf, lc, e * X - 12, e * X + 12, ys - 4, ya, z - 50, z - 26, { r: 3, grain: 1 }); k.rod(lf, lc, [e * X, ys - 4, rz(ys)], [e * X, y - 4, rz(y)], 12, 11, 10); k.box(lf, lc, e < 0 ? -x : x - 54, e < 0 ? -x + 54 : x, ya, ya + 20, -z + 26, z - 4, { r: 7, seg: 2 });
      }
      for (const zz of [z - 40, -z + 50]) { R([-X, -y + 13, zz], [X, ys - 13, zz], 10); R([X, -y + 13, zz], [-X, ys - 13, zz], 10); }
      sheet(k, f, c, (u, v) => [lerp(-X + 4, X - 4, v), ys - Math.min(28, H * .05) * Math.sin(PI * v), lerp(z - 14, -z + 34, u)], 4, 12, 5);
      sheet(k, f, c, (u, v) => { const yy = lerp(lerp(ys, y, .58), y - 10, u); return [lerp(-X + 4, X - 4, v), yy, rz(yy) + 12 - 14 * Math.sin(PI * v)]; }, 4, 12, 5);
      return;
    }
    // quad: 귀퉁이 기둥 넷과 면마다 X자 살, 팔걸이 천과 컵홀더
    const ys = -y + clamp(H * .5, H * .35, 440), ya = Math.min(y - 40, ys + Math.min(230, (y - ys) * .5)), xf = x - 12, zf = z - 12, zb = -z + D * .12, rp = (e, v) => { const u = (v + y) / Math.max(1, H - 6); return [e * lerp(xf, x - 26, u), v, lerp(zb, -z + 12, u)]; }, xs = x - 34, sag = Math.min(70, (ys + y) * .18);
    for (const e of [-1, 1]) {
      R([e * xf, -y, zf], [e * xf, ya, zf - 14]); R(rp(e, -y), rp(e, y - 6)); R([e * xf, -y + 10, zf], rp(e, ys), 6); R([e * xf, -y + 10, zb], [e * xf, ys, zf - 10], 6); R([-e * xf, -y + 10, zf], [e * xf, ys - 4, zf - 8], 6); R(rp(-e, -y + 10), rp(e, ys), 6); foot(e * xf, zf); foot(e * xf, zb);
      k.strip(f, c, [[zf - 2, ya + 3], [lerp(zf, rp(e, ya)[2], .5), ya - 14], [rp(e, ya + 20)[2] + 6, ya + 22]], e < 0 ? -x : x - 84, e < 0 ? -x + 84 : x, 5, { n: 12 });
    }
    k.disc('dark', shade(c, .55), x - 44, ya - 44, zf - 64, 34, 66, 'y', 14);
    sheet(k, f, c, (u, v) => [lerp(-xs, xs, v), ys - sag * Math.pow(Math.sin(PI * v), .8) * (.55 + .45 * Math.sin(PI * u)), lerp(zf - 8, rp(1, ys)[2] + 4, u)], 8, 12, 4);
    sheet(k, f, c, (u, v) => { const p = rp(1, lerp(ys - 8, y - 8, u)); return [lerp(-1, 1, v) * p[0], p[1], p[2] + 4 - Math.min(45, D * .08) * Math.sin(PI * v)]; }, 8, 12, 4);
  },
  // 둥근 그릇 모양의 라탄 의자: 엮은 받침 위에 기울어진 그릇과 두툼한 방석
  papasan(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, f = s.finish, c = s.color, R = Math.min(x, z), t = .36, hb = H * .4, Rb = Math.max(20, Math.min(x, z / Math.cos(t)) - 12), cy = Math.max(-y + hb * .6 + Rb * Math.sin(t), y - 14 - Rb * Math.sin(t)), db = clamp((cy + y - hb * .75) / Math.cos(t), Rb * .25, Rb * .62);
    const ring = (yy, r, rt = 12) => k.tube(f, c, Array.from({ length: 12 }, (_, i) => [Math.cos(i * PI / 6) * r, yy, Math.sin(i * PI / 6) * r]), rt, { closed: true, tension: .5, n: 48 }), P = (lx, lz, d) => [lx, cy - lz * Math.sin(t) - d * Math.cos(t), lz * Math.cos(t) - d * Math.sin(t)];
    if (s.legs !== 'plinth') { ring(-y + 12, R * .72); ring(-y + hb, R * .5); for (let i = 0; i < 10; i++) { const a = i * PI / 5, b = a + (i % 2 ? 1 : -1) * PI / 5; k.rod(f, c, [Math.cos(a) * R * .72, -y + 12, Math.sin(a) * R * .72], [Math.cos(b) * R * .5, -y + hb, Math.sin(b) * R * .5], 8, 8, 8); } }
    k.tube(f, c, Array.from({ length: 14 }, (_, i) => P(Math.cos(i * PI / 7) * Rb, Math.sin(i * PI / 7) * Rb, 0)), 13, { closed: true, tension: .5, n: 56 });
    sheet(k, f, shade(c, .92), (u, v) => { u = .012 + .988 * u; return P(Math.cos(v * 2 * PI) * Rb * u, Math.sin(v * 2 * PI) * Rb * u, db * (1 - u * u)); }, 6, 28, 8, 'b');
    const th = Math.min(90, db * .5); sheet(k, 'fabric', s.seatColor, (u, v) => { u = .012 + .988 * u; return P(Math.cos(v * 2 * PI) * Rb * .97 * u, Math.sin(v * 2 * PI) * Rb * .97 * u, (db - 6) * (1 - u * u) - 10 * u * u); }, 8, 28, -th, 'b');
  },
  // 바퀴 달린 의자: 다섯 발, 가스 기둥, 좌판과 등받이(쿠션, 메쉬, 게이밍), 머리받침, 팔걸이
  office(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, R = Math.min(x, z), f = s.finish, c = s.color, lc = s.legColor, ys = -y + clamp(H * .44, 380, 500), bs = s.chairBack || 'cushion', race = bs === 'racing', ac = s.seatColor !== c ? s.seatColor : shade(c, .72);
    starBase(k, 'plastic', lc, 0, 0, -y, ys - 70, R, s.legs !== 'star' && s.legs !== 'pedestal'); k.box('plastic', '#2a2c30', -90, 90, ys - 100, ys - 66, -110, 90, { r: 8 });
    const hr = s.headrest && !race && bs !== 'none' ? Math.min(190, (y - ys) * .24) : 0, sw = Math.max(1, Math.min(x - (s.arms ? 62 : 4), 260)), bh = y - ys - hr, bw = sw * .95;
    k.pad(f, c, -sw, sw, ys - 76, ys, -z + 110, z - 20, 34, .1);
    if (race) for (const e of [-1, 1]) k.box(f, ac, e < 0 ? -sw - 4 : sw - 58, e < 0 ? -sw + 58 : sw + 4, ys - 70, ys + 20, -z + 130, z - 22, { r: 24, seg: 2 }); // 좌판 옆 날개
    if (bs === 'mesh') { // 테두리 관에 팽팽한 그물, 허리 받침
      const o = { bw, y0: ys + 40, y1: ys + bh - 8, z0: -z + 114, z1: -z + 72, curve: 26 };
      k.tube('plastic', lc, [[0, -.7], [0, .7], [.1, 1], [.5, 1], [.92, 1], [1, .7], [1, -.7], [.92, -1], [.5, -1], [.1, -1]].map(([u, e]) => backAt(o, u, e)), 11, { closed: true, tension: .5, n: 64 });
      slab(k, 'fabric', shade(c, .85), o, .02, .98, -.97, .97, 4, 1.5); slab(k, 'plastic', lc, { ...o, z0: o.z0 - 14, z1: o.z1 - 14 }, .16, .3, -.85, .85, 12, 5);
    } else if (race) { // 가운데 판, 허리와 어깨의 날개, 구멍 뚫린 머리, 목과 허리 쿠션
      const o = { bw, y0: ys + 10, y1: y - 4, z0: -z + 118, z1: -z + 50, curve: 0 }, fw = { ...o, z0: o.z0 + 26, z1: o.z1 + 26 }, top = { ...o, z0: o.z0 + 32, z1: o.z1 + 32 };
      slab(k, f, c, o, 0, .8, -.7, .7, 64, 26, .25); slab(k, f, c, o, .76, 1, -.56, .56, 60, 24);
      for (const e of [-1, 1]) { slab(k, f, ac, fw, .03, .5, e < 0 ? -1 : .5, e < 0 ? -.5 : 1, 60, 30); slab(k, f, ac, fw, .44, .86, e < 0 ? -1.08 : .46, e < 0 ? -.46 : 1.08, 56, 30); slab(k, 'dark', '#141416', top, .87, .93, e < 0 ? -.4 : .12, e < 0 ? -.12 : .4, 6, 2); }
      slab(k, f, c, { ...o, z0: o.z0 + 40, z1: o.z1 + 40 }, .68, .8, -.34, .34, 40, 19, .4); slab(k, f, c, { ...o, z0: o.z0 + 40, z1: o.z1 + 40 }, .1, .28, -.4, .4, 44, 21, .4);
    } else if (bs !== 'none') { const t = 60, q = k.round(-bw, bw, 0, bh - 50, -t / 2, t / 2, 28, 3, 0), P = q.attributes.position; for (let i = 0; i < P.count; i++) { const u = P.getY(i) / bh, e = P.getX(i) / bw; P.setX(i, P.getX(i) * (1 - .16 * u * u)); P.setZ(i, P.getZ(i) - 70 * u + 30 * Math.sin(u * PI) + 34 * e * e); } q.translate(0, ys + 50, -z + 108); q.computeVertexNormals(); k.add(f, c, q); }
    if (bs !== 'none') k.strip('plastic', lc, [[-20, ys - 84], [-z + 70, ys - 70], [-z + 48, ys + 40], [-z + 40, ys + bh * .5]], -30, 30, 16);
    if (hr) { k.rod('plastic', lc, [0, ys + bh - 90, -z + 40], [0, y - hr * .5, -z + 34], 12, 12, 10); slab(k, f, c, { bw: bw * .56, y0: y - hr + 30, y1: y - 4, z0: -z + 66, z1: -z + 56, curve: 12 }, 0, 1, -1, 1, 44, 18, .3); }
    if (s.arms) for (const e of [-1, 1]) {
      if (s.chairArm === 'loop') { k.tube('plastic', lc, bend([[e * (sw - 10), ys - 60, 70], [e * (x - 26), ys + 168, 50], [e * (x - 26), ys + 172, -z + 170], [e * bw * .9, ys + 120, -z + 112]], 60), 12, { n: 48 }); continue; }
      k.rod('plastic', lc, [e * (sw - 6), ys - 66, -10], [e * (x - 34), ys - 40, -10], 13); k.rod('plastic', lc, [e * (x - 34), ys - 48, -10], [e * (x - 34), ys + 170, -10], 14); k.box(s.chairArm === 'pad' ? f : 'plastic', s.chairArm === 'pad' ? c : '#24262a', e < 0 ? -x : x - 76, e < 0 ? -x + 76 : x, ys + 165, ys + 194, -130, 120, { r: 12, seg: 2 });
    }
  },
  // 휘어진 나무 다리 의자(포엥처럼)
  bent(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, f = 'wood', c = s.legColor, t = 24, w = 58, Y = v => -y + v * H, Z = v => -z + v * D;
    // 다리: 바닥 뒤에서 앞으로, 위로 올라 팔걸이로 돌아 뒤로
    const side = [[Z(.06), Y(.0) + t / 2], [Z(.45), Y(0) + t / 2], [Z(.83), Y(0) + t / 2], [Z(.93), Y(.045)], [Z(.945), Y(.20)], [Z(.95), Y(.40)], [Z(.93), Y(.505)], [Z(.83), Y(.55)], [Z(.60), Y(.565)], [Z(.36), Y(.60)], [Z(.22), Y(.66)]];
    for (const e of [-1, 1]) k.strip(f, c, side, e < 0 ? -x : x - w, e < 0 ? -x + w : x, t, { n: 60 });
    k.box(f, c, -x + w * .5, x - w * .5, Y(0), Y(0) + t, Z(.04), Z(.04) + 52, { r: 5 }); k.box(f, c, -x + w, x - w, Y(.215), Y(.215) + 46, Z(.90), Z(.90) + 22, { r: 4 });
    // 좌판과 등받이 옆대, 가로대
    const sx = x - w - 6, rail = [[Z(.99), Y(.405)], [Z(.86), Y(.40)], [Z(.60), Y(.345)], [Z(.40), Y(.325)], [Z(.30), Y(.37)], [Z(.235), Y(.50)], [Z(.15), Y(.74)], [Z(.045), Y(.965)]], at = u => { const i = u * (rail.length - 1), a = Math.floor(i), b = Math.min(rail.length - 1, a + 1); return [lerp(rail[a][0], rail[b][0], i - a), lerp(rail[a][1], rail[b][1], i - a)]; };
    for (const e of [-1, 1]) k.strip(f, c, rail, e < 0 ? -sx : sx - 40, e < 0 ? -sx + 40 : sx, 18, { n: 48 });
    for (const u of [.68, .78, .88, .985]) { const [a, b] = at(u); k.box(f, c, -sx + 30, sx - 30, b - 24, b + 24, a - 8, a + 6, { r: 4 }); }
    // 쿠션: 옆대 바로 앞을 따라가고 가로로 누빈다
    const cush = rail.map(([a, b], i) => i < 4 ? [a + (i ? 4 : -6), b + 34] : i === 4 ? [a + 32, b + 30] : [a + 36, Math.min(y - 24, b + 12)]), cc = s.seatColor, sf = s.seatFinish || 'fabric', T = g.THREE, cv = new T.CatmullRomCurve3(cush.map(([a, b]) => new T.Vector3(0, b, a))), n = 144, m = 8, P = [], I = [], C = cv.getSpacedPoints(n), tk = 34;
    for (let i = 0; i <= n; i++) { const a = C[Math.max(0, i - 1)], b = C[Math.min(n, i + 1)], d = b.clone().sub(a).normalize(), quilt = i > 62 && i < 114 ? .72 + .28 * Math.sqrt(Math.abs(Math.sin(i * PI / 4))) : i > 121 && i < 125 ? .7 : 1, end = Math.pow(1 - Math.pow(Math.abs(i / n * 2 - 1), 14), .5); for (let j = 0; j < m * 2; j++) { const a2 = j / (m * 2) * 2 * PI, ux = Math.sign(Math.cos(a2)) * Math.pow(Math.abs(Math.cos(a2)), .32), uy = Math.sign(Math.sin(a2)) * Math.pow(Math.abs(Math.sin(a2)), .6), h = uy * tk * (uy < 0 ? quilt : 1) * Math.max(.08, end); P.push(ux * (sx + 4), C[i].y + d.z * h, C[i].z - d.y * h); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < m * 2; j++) { const a = i * m * 2 + j, b = i * m * 2 + (j + 1) % (m * 2), u = m * 2; I.push(a, b, a + u, b, b + u, a + u); }
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setIndex(I); q.computeVertexNormals(); k.add(sf, cc, q);
  },
} });
Object.assign(g.FurnModel.lib, { bend, backAt, backSlab: slab, chairSeat: seat, chairBack: back }); // furn/parts.js가 함께 쓴다
})(typeof window === 'undefined' ? globalThis : window);
