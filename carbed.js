// 픽업 3D 모형. 바깥 치수와 판정에 쓰는 적재함 치수로 캐빈, 적재함, 아래로 열리는 뒷문을 만든다. 쓰임새는 carbody.js의 build와 같다.
// 단위 m. X = 뒤 범퍼에서 앞으로, Y = 땅에서 위로, Z = 가운데에서 옆으로. 적재함 바닥의 뒤쪽 끝이 X = LIP이다.
(function (g) {
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const line = P => x => { if (x <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (x <= P[i][0]) return lerp(P[i - 1][1], P[i][1], smooth((x - P[i - 1][0]) / (P[i][0] - P[i - 1][0]))); return P[P.length - 1][1]; };

function plan(v, sp, LIP) {
  const B = v.body, L = B.length / 1e3, W = B.width / 1e3, H = B.height / 1e3, wb = B.wheelbase / 1e3, G = sp.ground / 1e3, len = (sp.bedLen || sp.L0) / 1e3, depth = v.dims.ceilingHeight.value / 1e3;
  const a = clamp((L - wb) * .6, .9, LIP + len * .9), f = a + wb, R = (v.look && v.look.wheel) || .385, rail = G + depth, front = LIP + len, belt = clamp(rail - .02, H * .62, H - .52);
  return { t: 'pickup', L, W, H, wb, a, f, R, G, floor: G, sill: G, open: rail, rake: 0, rail, front, cab: front + .10, belt, cowl: belt, look: v.look || {}, sedan: false, van: false, box: false, LIP, len, depth, in_: Math.max(sp.openW / 2e3, W / 2 - .17), well: v.dims.floorWidth.value / 2e3, half: W / 2 };
}

function build(T, v, sp, opt, LIP) {
  const p = plan(v, { ...sp, L0: v.dims.lengthUp.value, openW: v.dims.openingWidth.value }, LIP), dispose = [], M = (o, C) => { const m = new (C || T.MeshStandardMaterial)(o); if (m.color) m.color.convertSRGBToLinear(); dispose.push(m); return m; };
  const { a, f, R, L, H, half, G, rail, front, cab, belt, in_ } = p, small = opt && opt.small;
  const gloss = { clearcoat: 1, clearcoatRoughness: .04, side: T.DoubleSide }, paint = M(gloss, T.MeshPhysicalMaterial), glass = M({ color: 0x0b1016, roughness: .07, metalness: .1, side: T.DoubleSide, envMapIntensity: 1.1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const trim = M({ color: 0x1b1e23, roughness: .75, side: T.DoubleSide }), liner = M({ color: 0x3b4048, roughness: .9, side: T.DoubleSide }), liner2 = M({ color: 0x4c525c, roughness: .9, side: T.DoubleSide }), rubber = M({ color: 0x131518, roughness: .9, envMapIntensity: .4 }), alloy = M({ color: 0xc9ced5, roughness: .32, metalness: .7, envMapIntensity: 1.4 }), dark = M({ color: 0x14161a, roughness: .5, metalness: .4, side: T.DoubleSide }), black = M({ color: 0x07090c, side: T.DoubleSide }, T.MeshBasicMaterial), lamp = M({ color: 0xe9eef5, roughness: .15, metalness: .3 }), red = M({ color: 0x9d0f18, roughness: .25 }), seam = M({ color: 0x2a2e35, roughness: 1 }), plate = M({ color: 0xf4f5f6, roughness: .5 }), edge = M({ color: 0xffffff }, T.MeshBasicMaterial);
  const root = new T.Group(), gate = new T.Group(), wall = new T.Group(); root.position.set(-LIP, -G, 0); root.add(wall); // wall: 가까운 쪽 적재함 옆벽. 안을 보여 줄 때 숨긴다
  const mesh = (grp, ge, m, cast = true) => { const q = new T.Mesh(ge, m); q.castShadow = q.receiveShadow = cast; grp.add(q); return q; };
  const grid = (nu, nv, at, skip) => { const P = [], I = []; for (let i = 0; i <= nu; i++) for (let k = 0; k <= nv; k++) P.push(...at(i / nu, k / nv)); for (let i = 0; i < nu; i++) for (let k = 0; k < nv; k++) { const A = i * (nv + 1) + k, D = A + nv + 1; if (skip && skip(...[0, 1, 2].map(c => (P[A * 3 + c] + P[D * 3 + 3 + c]) / 2))) continue; I.push(A, D, A + 1, D, D + 1, A + 1); } const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setIndex(I); q.computeVertexNormals(); return q; };
  const box = (grp, w, h, d, m, x, y, z, r = .012) => { r = Math.min(r, w / 2.1, h / 2.1, d / 2.1); const s = new T.Shape(), X = w / 2 - r, Y = h / 2 - r; s.absarc(X, Y, r, 0, Math.PI / 2); s.absarc(-X, Y, r, Math.PI / 2, Math.PI); s.absarc(-X, -Y, r, Math.PI, Math.PI * 1.5); s.absarc(X, -Y, r, Math.PI * 1.5, Math.PI * 2); const q = new T.ExtrudeGeometry(s, { depth: d - r * 2, bevelEnabled: true, bevelThickness: r, bevelSize: r * .6, bevelOffset: -r * .6, bevelSegments: 2, curveSegments: 4 }); q.translate(0, 0, -(d - r * 2) / 2); const o = mesh(grp, q, m); o.position.set(x, y, z); return o; };

  // 옆면: 허리 아래가 살짝 들어가고 바퀴 둘레가 불룩하다
  const nose = belt - .10, top = line([[0, belt], [f - .42, belt], [f - .10, belt - .005], [L - .30, nose + .03], [L - .05, nose - .03]]);
  const zs = (x, y) => { let z = half - .035 - .035 * smooth((.72 - y) / .4) - .03 * smooth((y - .86) / .5); for (const c of [a, f]) z += .022 * Math.exp(-(((Math.hypot(x - c, y - R) - R - .07) / .11) ** 2)); return z - .05 * smooth((.4 - x) / .4) ** 2; };
  const arch = R + .075, inArch = (x, y) => [a, f].some(c => Math.hypot(x - c, y - R) < arch);
  // 캐빈 아래와 보닛: 수평 단면을 쌓고, 그 윗선과 가운데를 이어 보닛을 덮는다
  const y0 = .36, r1 = .30, xN = y => L - .02 - .05 * smooth((y - .62) / .3) - .10 * smooth((.5 - y) / .2), nu = small ? 130 : 190, straight = L - .55;
  const low = (u, k) => { // u: 캐빈 뒤에서 앞 가운데까지, k: 아래에서 위로
    const s = u < .72 ? u / .72 : 1, w = u < .72 ? 0 : (u - .72) / .28, x0 = s < 1 ? lerp(cab, straight, s) : straight + .5 * Math.sin(w * Math.PI / 2), yt = top(x0), y = lerp(y0, yt, k), d = Math.max(0, .05 - (yt - y)), in2 = .05 - Math.sqrt(Math.max(0, .0025 - d * d)); let x = x0, z = zs(x0, y);
    if (w > 0) { const t = w * Math.PI / 2, e = Math.pow(Math.sin(t), .75), c = Math.pow(Math.cos(t), .5); x = lerp(straight, xN(y), e); z = z * c; if (w === 1) z = 0; x -= in2 * e; } return [x, y, Math.max(0, z - in2 * (1 - w))]; };
  for (const z of [1, -1]) {
    mesh(root, grid(nu, 34, low, (x, y, q) => q > half - .25 && inArch(x, y)), paint).scale.z = z;
    mesh(root, grid(nu, 8, (u, k) => { const q = low(u, 1); return [q[0], q[1] + .028 * (1 - (1 - k) ** 2) * smooth((q[2]) / .5), q[2] * (1 - k)]; }), paint).scale.z = z;
  }
  // 창이 있는 윗부분
  const tw = .20, xr = y => cab + .015 + .10 * smooth((y - belt) / (H - belt)), xw = y => f - .22 - (y - belt) * 1.42, zc = y => half - .075 - (y - belt) * tw / (H - belt) * .9, yr = H - .0;
  const house = (out, k0 = 0, k1 = 1) => (u, k) => { const y = lerp(belt - .01, yr, lerp(k0, k1, k)), d = Math.max(0, .09 - (yr - y)), n = .09 - Math.sqrt(Math.max(0, .0081 - d * d)), A = xr(y) + n * .6, B = xw(Math.min(y, yr)) - n * .3, Z = zc(y) - n, r = .09; // 네 귀퉁이를 둥글린 수평 단면의 반쪽
    const l = [Z - r, r * Math.PI / 2, B - A - r * 2, r * Math.PI / 2, Z - r], sum = l.reduce((m, q) => m + q, 0); let s = u * sum, x, z, nx, nz;
    if (s <= l[0]) { x = A; z = s; nx = -1; nz = 0; } else if ((s -= l[0]) <= l[1]) { const t = s / r; x = A + r - r * Math.cos(t); z = Z - r + r * Math.sin(t); nx = -Math.cos(t); nz = Math.sin(t); } else if ((s -= l[1]) <= l[2]) { x = A + r + s; z = Z; nx = 0; nz = 1; } else if ((s -= l[2]) <= l[3]) { const t = s / r; x = B - r + r * Math.sin(t); z = Z - r + r * Math.cos(t); nx = Math.sin(t); nz = Math.cos(t); } else { x = B; z = Math.max(0, Z - r - (s - l[3])); nx = 1; nz = 0; }
    return [x + nx * out, y, z + nz * out]; };
  const mid = (cab + f - .2) / 2 + .02, yt = H - .145, yb = belt + .045; // mid: 앞뒤 문이 만나는 기둥
  for (const z of [1, -1]) {
    mesh(root, grid(small ? 90 : 130, 26, house(0)), paint).scale.z = z;
    mesh(root, grid(small ? 90 : 130, 5, (u, k) => { const q = house(0)(u, 1); return [lerp(q[0], lerp(xr(yr) + .1, xw(yr) - .1, clamp((q[0] - xr(yr)) / (xw(yr) - xr(yr)), 0, 1)), k * .3), q[1] + .022 * (1 - (1 - k) ** 2), q[2] * (1 - k)]; }), paint).scale.z = z;
    // 유리: 옆 창 둘, 앞유리 반쪽, 뒤 창 반쪽
    const pane = P => { const s = new T.Shape(); P.forEach((q, i) => i ? s.lineTo(q[0], q[1]) : s.moveTo(q[0], q[1])); const ge = new T.ShapeGeometry(s), c = ge.attributes.position; for (let i = 0; i < c.count; i++) c.setZ(i, zc(c.getY(i)) + .003); ge.computeVertexNormals(); mesh(root, ge, glass, false).scale.z = z; };
    pane([[xr(yb) + .12, yb], [mid - .035, yb], [mid - .035, yt], [xr(yt) + .16, yt]]); pane([[mid + .035, yb], [xw(yb) - .13, yb], [xw(yt) - .10, yt], [mid + .035, yt]]);
    const wide = y => zc(y) - .085; mesh(root, grid(8, 8, (u, k) => { const y = lerp(belt + .02, H - .10, k); return [xw(y) + .004, y, wide(y) * u]; }), glass, false).scale.z = z; mesh(root, grid(8, 8, (u, k) => { const y = lerp(belt + .10, H - .14, k); return [xr(y) - .004, y, (wide(y) - .03) * u]; }), glass, false).scale.z = z;
    // 문 이음선, 손잡이, 거울
    const tube = (P, grp = root) => { const q = mesh(grp, new T.TubeGeometry(new T.CatmullRomCurve3(P.map(([x, y]) => new T.Vector3(x, y, z * (y > belt ? zc(y) : zs(x, y))))), 24, .0035, 5), seam, false); return q; }, cut = (x, lo = .44) => tube(Array.from({ length: 9 }, (_, i) => [x, lerp(lo, belt - .01, i / 8)]));
    cut(mid); cut(f - arch - .10 > mid + .5 ? f - arch - .10 : f - .45); tube(Array.from({ length: 12 }, (_, i) => [lerp(Math.max(cab + .06, a + arch + .04), f - arch - .10, i / 11), .44])); cut(Math.max(cab + .06, a + arch + .04));
    for (const x of [mid - .22, mid + .55]) box(root, .19, .028, .03, trim, x, belt - .10, z * (zs(x, belt - .10) + .012));
    const mx = xw(belt) - .20; box(root, .10, .17, .20, paint, mx, belt + .13, z * (half + .09), .035); box(root, .05, .04, .14, trim, mx, belt + .04, z * (half - .02));
    box(root, lerp(0, 1, f - arch - a - arch - .04), .05, .13, trim, (a + f) / 2, .37, z * (half - .05)); // 옆 발판
    // 앞 램프
    const fx = q => { let b = L - .6; for (let i = 0; i <= 40; i++) { const e = low(.72 + .28 * i / 40, .72); if (e[2] >= q) b = e[0]; } return b; }, strip = (za, zb, ya, yb_, m, o) => { const q = mesh(root, grid(12, 1, (u, k) => { const s = lerp(za, zb, u); return [fx(s) + o, lerp(ya, yb_, k), s]; }), m, false); q.scale.z = z; }; // 앞면의 둥근 모서리를 따라 붙인다
    strip(half - .48, half - .13, nose - .21, nose - .07, dark, .030); strip(half - .46, half - .15, nose - .115, nose - .085, lamp, .034); strip(half - .20, half - .165, nose - .19, nose - .085, lamp, .035);
  }
  box(root, .07, .22, (half - .46) * 2, dark, L - .065, nose - .15, 0, .02); for (const y of [.09, .15, .21]) box(root, .02, .018, (half - .50) * 2, trim, L - .025, nose - y, 0, .005); // 앞 그릴
  box(root, .17, .24, half * 2 - .20, trim, L - .075, .47, 0, .05); box(root, .012, .11, .50, plate, L + .014, .50, 0, .004);

  // 적재함: 바닥, 앞벽, 바퀴집, 옆벽
  const skin = half - .07, T0 = .035; // 옆벽 윗면의 바깥 끝과 모서리 둥글기
  box(root, p.len + .03, .05, in_ * 2 + .02, liner, LIP + p.len / 2, G - .026, 0, .004);
  const n = Math.floor(in_ * 2 / .13); for (let i = 1; i < n; i++) { const z = -in_ + i * in_ * 2 / n; mesh(root, new T.BoxGeometry(p.len - .06, .004, .045), liner2, false).position.set(LIP + p.len / 2, G + .0005, z); } // 바닥의 골
  box(root, .07, p.depth + .04, half * 2 - .14, liner, front + .035, G + p.depth / 2 - .01, 0);
  const wr = R + .10;
  for (const z of [1, -1]) {
    const S = z > 0 ? wall : root, top0 = rail;
    mesh(S, grid(small ? 70 : 110, 30, (u, k) => { const x = lerp(.055, cab - .018, u), y = lerp(.46, top0, k), d = Math.max(0, T0 - (top0 - y)); return [x, y, zs(x, y) - (T0 - Math.sqrt(Math.max(0, T0 * T0 - d * d)))]; }, (x, y) => inArch(x, y)), paint).scale.z = z;
    mesh(S, grid(20, 1, (u, k) => { const x = lerp(.055, cab - .018, u); return [x, top0 + .001, lerp(zs(x, top0) - T0, in_ - .012, k)]; }), trim).scale.z = z; // 윗면 덮개
    mesh(S, grid(1, 1, (u, k) => [lerp(LIP - .09, front, u), lerp(G, top0, k), in_]), liner).scale.z = z;
    mesh(S, grid(1, 1, (u, k) => { const y = lerp(.46, top0, k); return [.056, y, lerp(in_, zs(.056, y) - .004, u)]; }), paint).scale.z = z; // 뒤 기둥
    box(S, .05, .34, .11, red, .050, top0 - .25, z * (zs(.05, top0 - .25) - .050), .015);
    if (in_ - p.well > .05) { // 바퀴집: 판정에 쓰는 바퀴집 사이 폭까지 안쪽으로 나온다. 높이는 모르므로 그림에서만 어림한다
      const s = new T.Shape(), top1 = clamp(R + wr - G, .20, .26), w1 = Math.min(wr, a - LIP - .04, front - a - .04); s.moveTo(-w1, 0); for (let i = 0; i <= 20; i++) { const t = Math.PI * (1 - i / 20); s.lineTo(Math.cos(t) * w1, Math.pow(Math.sin(t), .7) * top1); } s.closePath();
      const q = mesh(root, new T.ExtrudeGeometry(s, { depth: in_ - p.well - .02, bevelEnabled: true, bevelThickness: .02, bevelSize: .015, bevelOffset: -.015, bevelSegments: 3, curveSegments: 20 }), liner2); q.position.set(a, G, z > 0 ? p.well + .02 : -in_);
    }
  }
  // 옆벽을 숨겼을 때 적재함 자리를 알려 주는 흰 선
  const cutLine = new T.Group(); root.add(cutLine); { const bar = (x0, x1, y0_, y1, z) => { const q = mesh(cutLine, new T.BoxGeometry(Math.max(.010, x1 - x0), Math.max(.010, y1 - y0_), .010), edge, false); q.position.set((x0 + x1) / 2, (y0_ + y1) / 2, z); }; bar(LIP, front, G, G, in_); bar(front, front, G, rail, in_); }
  // 차 밑과 뒤 범퍼
  for (const z of [1, -1]) box(root, L - .9, .13, .10, dark, L / 2, .47, z * .42, .01);
  box(root, .14, .16, half * 2 - .10, trim, .075, .50, 0, .04); box(root, .012, .11, .50, plate, -.002, .52, 0, .004);
  mesh(root, grid(1, 1, (u, k) => [cab, lerp(.40, belt, u), lerp(-half + .045, half - .045, k)]), trim); mesh(root, grid(1, 1, (u, k) => [.060, lerp(.46, G - .03, u), lerp(-in_ - .01, in_ + .01, k)]), paint);

  // 뒷문: 바닥 뒤쪽 끝을 축으로 눕는다. 눕혔을 때 안쪽 면이 바닥과 이어진다
  const gh = sp.G / 1e3, face = Math.min(gh, p.depth + .06); gate.position.set(LIP, G, 0); root.add(gate);
  box(gate, .055, face, in_ * 2 - .012, paint, -.0285 - .008, face / 2, 0, .018); box(gate, .008, face - .05, in_ * 2 - .06, liner, -.005, face / 2, 0, .003); if (gh > face + .01) box(gate, .03, gh - face, in_ * 2 - .10, trim, -.016, (gh + face) / 2, 0, .008);
  box(gate, .02, .05, .24, trim, -.068, face * .78, 0, .008);

  // 바퀴와 바퀴집
  const w0 = .265, rr = R * .64, lathe = (P, k) => new T.LatheGeometry(P.map(q => new T.Vector2(q[0], q[1])), k).rotateX(Math.PI / 2), h = w0 / 2, tyre = lathe([[rr, -h + .012], [rr + .02, -h], [R - .035, -h + .004], [R - .008, -h + .026], [R, -h + .05], [R, h - .05], [R - .008, h - .026], [R - .035, h - .004], [rr + .02, h], [rr, h - .012]], small ? 40 : 60), rim = lathe([[rr, h - .012], [rr - .014, h - .02], [rr - .03, 0], [rr - .014, -h + .02]], 40), disc = new T.CylinderGeometry(rr * .96, rr * .96, .02, 32).rotateX(Math.PI / 2), hub = new T.CylinderGeometry(.045, .055, .03, 20).rotateX(Math.PI / 2);
  const sh = new T.Shape(); [[-.024, .03], [-.030, rr * .5], [-.052, rr - .012], [.052, rr - .012], [.030, rr * .5], [.024, .03]].forEach((q, i) => i ? sh.lineTo(...q) : sh.moveTo(...q)); sh.closePath(); const spoke = new T.ExtrudeGeometry(sh, { depth: .02, bevelEnabled: true, bevelSize: .004, bevelThickness: .006, bevelSegments: 2 }), flare = new T.TorusGeometry(arch + .012, .030, 10, 48, Math.PI * 1.06).rotateZ(-Math.PI * .03);
  for (const X of [a, f]) for (const z of [1, -1]) {
    const w = new T.Group(), zo = zs(X, R + arch) - .005; w.position.set(X, R, z * (zo - h)); w.scale.z = z; for (const [ge, m] of [[tyre, rubber], [rim, alloy], [disc, dark]]) mesh(w, ge, m, m === rubber); for (let k = 0; k < 6; k++) { const q = mesh(w, spoke, alloy, false); q.rotation.z = k * Math.PI / 3; q.position.z = h - .045; } mesh(w, hub, dark, false).position.z = h - .02; root.add(w);
    const S = X === a && z > 0 ? wall : root, fl = mesh(S, flare, trim); fl.position.set(X, R, z * (zs(X, R + arch) - .010)); fl.scale.z = 1.5;
    const tub = mesh(root, new T.CylinderGeometry(arch, arch, .30, 32, 1, true, Math.PI * .5, Math.PI).rotateX(Math.PI / 2), black, false); tub.position.set(X, R, z * (zo - .17)); if (X === a && z > 0) wall.add(tub);
    const back = mesh(root, new T.CircleGeometry(arch, 32, 0, Math.PI), black, false); back.position.set(X, R, z * (zo - .31)); if (X === a) back.scale.y = clamp((G - .03 - R) / arch, .1, 1); // 적재함 바닥 위로 올라오지 않게 한다
  }
  const clip = []; function setCut(xB, yC, full) { const hide = xB != null && !full; wall.visible = !hide; cutLine.visible = hide; }
  function setPaint(c) { const o = typeof c === 'object' && c ? c : { hex: c || '#f2f3f4' }; paint.color.set(o.hex).convertSRGBToLinear(); paint.metalness = o.metal ? .55 : 0; paint.roughness = o.matte ? .6 : o.metal ? .38 : .5; paint.clearcoat = o.matte ? 0 : 1; return true; }
  setPaint(opt && opt.paint); setCut(null);
  return { root, gate, plan: p, surf: { zAt: zs, yT: x => x < front ? rail : top(x), belt: () => belt }, setCut, setPaint, M, clip, openGate(t) { gate.rotation.z = Math.PI / 2 * t; }, dispose() { dispose.forEach(d => d.dispose()); root.traverse(o => o.geometry && o.geometry.dispose()); } };
}
// 차종별 모양(carshapes/<차id>.js)으로 그린 픽업의 적재함 안쪽: 바닥, 앞벽, 옆벽 안쪽 면, 바퀴집, 뒷문 속. 바깥 철판은 carshell.js가 그리고, 여기 자리는 모두 판정 치수에서 온다(CarForm.bed)
function inner(T, c) {
  const { S, F, bed: b, root, gate, solid, paint } = c, { x0, G, rail, front, in_, depth, len } = b, a = S.axle[0], R = S.tyre, h = b.gate, D = T.DoubleSide;
  const liner = solid({ color: 0x3b4048, roughness: .9, side: D }), liner2 = solid({ color: 0x4c525c, roughness: .9, side: D }), trim = solid({ color: 0x1b1e23, roughness: .75, side: D }), white = solid({ color: 0xffffff, roughness: 1, emissive: 0xffffff });
  const wall = new T.Group(), cut = new T.Group(); root.add(wall, cut); // wall: 가까운 쪽 옆벽에 딸린 것. 안을 보여 줄 때 숨긴다. cut: 그때만 보이는 자른 자리
  const put = (grp, ge, m, x, y, z, cast = true) => { const q = new T.Mesh(ge, m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = cast; grp.add(q); return q; }, box = (grp, w, hh, d, m, x, y, z, cast) => put(grp, new T.BoxGeometry(w, hh, d), m, x, y, z, cast);
  box(root, len + .03, .05, in_ * 2 + .02, liner, x0 + len / 2, G - .026, 0);
  const n = Math.floor(in_ * 2 / .13); for (let i = 1; i < n; i++) box(root, len - .06, .004, .045, liner2, x0 + len / 2, G + .0005, -in_ + i * in_ * 2 / n, false); // 바닥의 골
  box(root, .07, depth + .03, in_ * 2 + .02, liner, front + .035, G + depth / 2 - .019, 0);
  const xs = (F.cast([-1, G + depth * .5, 0], [1, 0, 0], 3) || [x0 - .06])[0], t = Math.max(.02, x0 - xs); // 뒷문 바깥 면의 자리와 두께
  for (const z of [1, -1]) { const grp = z > 0 ? wall : root;
    put(grp, new T.PlaneGeometry(len + t, depth), liner, x0 - t + (len + t) / 2, G + depth / 2, z * in_);
    if (in_ - h > .004) { put(grp, new T.PlaneGeometry(in_ - h, depth).rotateY(Math.PI / 2), liner, x0 - .002, G + depth / 2, z * (in_ + h) / 2); put(grp, new T.PlaneGeometry(t, depth), liner, x0 - t / 2, G + depth / 2, z * h); } // 뒷문 옆 기둥의 안쪽
    if (in_ - b.well > .05) { // 바퀴집: 판정에 쓰는 바퀴집 사이 폭까지 안쪽으로 나온다. 높이는 모르므로 그림에서만 어림한다
      const sh = new T.Shape(), wr = R + .10, top = clamp(R + wr - G, .20, .26), w1 = Math.min(wr, a - x0 - .04, front - a - .04); sh.moveTo(-w1, 0); for (let i = 0; i <= 20; i++) { const u = Math.PI * (1 - i / 20); sh.lineTo(Math.cos(u) * w1, Math.pow(Math.sin(u), .7) * top); } sh.closePath();
      put(root, new T.ExtrudeGeometry(sh, { depth: in_ - b.well - .02, bevelEnabled: true, bevelThickness: .02, bevelSize: .015, bevelOffset: -.015, bevelSegments: 3, curveSegments: 20 }), liner2, a, G, z > 0 ? b.well + .02 : -in_); }
  }
  // 뒷문: 바깥 철판과 안쪽 판 사이를 채운다. 판정의 뒷문 길이가 옆벽보다 길면 그만큼 덧댄다
  const gh = c.sp.G / 1e3; box(gate, t - .018, depth + .02, h * 2 - .012, paint, -t / 2 + .003, depth / 2 - .02, 0); box(gate, .008, depth - .05, h * 2 - .06, liner, -.004, depth / 2, 0, false); if (gh > depth + .01) box(gate, .03, gh - depth, h * 2 - .10, trim, -.016, (gh + depth) / 2, 0);
  // 옆벽을 걷었을 때: 벽이 잘린 자리를 덮는 띠와, 적재함 자리를 알려 주는 흰 선
  { const P = [], I = [], m = 48, xa = xs + .01, xb = S.cabinX[0] - .03; for (let i = 0; i <= m; i++) { const x = xa + (xb - xa) * i / m; P.push(x, G - .004, Math.min(in_, F.zAt(x, G)) - .004, x, G - .004, F.zAt(x, G)); if (i) { const e = i * 2; I.push(e - 2, e - 1, e, e, e - 1, e + 1); } }
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setIndex(I); q.computeVertexNormals(); put(cut, q, liner2, 0, 0, 0, false);
    const zs = F.zAt(front + .05, G + depth * .6) - .006; if (xb - front > .075) box(cut, xb - front - .07, depth + .03, zs, liner, (front + .07 + xb) / 2, G + depth / 2 - .019, zs / 2, false); // 앞벽과 캐빈 사이
    { const zc = Math.max(F.zAt(xb, G + .05), F.zAt(xb, G + depth * .5), F.zAt(xb, rail - .03)) - .004; box(cut, .012, depth + .004, zc, liner, xb - .004, G + depth / 2 - .002, zc / 2, false); } // 자른 자리에서 캐빈 쪽 속이 보이지 않게 막는다
    const wt = R + S.archR + .03; if (wt > G + .01) { const w2 = Math.sqrt(Math.max(.01, (S.archR + .05) ** 2 - (G - R) ** 2)), zo = F.zAt(a, G + .02) - .006; box(cut, w2 * 2, wt - G, zo - in_, liner2, a, (wt + G) / 2, (zo + in_) / 2, false); } // 바닥 위로 올라온 바퀴집
    const bar = (xA, xB, yA, yB) => box(cut, Math.max(.010, xB - xA), Math.max(.010, yB - yA), .010, white, (xA + xB) / 2, (yA + yB) / 2, in_, false); bar(x0, front, G, G); bar(front, front, G, rail); }
  if (b.sail) { const [sl, top] = b.sail, cx = S.cabinX[0], sh = new T.Shape(); sh.moveTo(cx - sl, rail - .01); sh.lineTo(cx - sl + .06, rail + .03); sh.lineTo(cx - .02, top); sh.lineTo(cx + .02, top); sh.lineTo(cx + .02, rail - .01); sh.closePath(); // 캐빈에서 옆벽으로 비스듬히 내려오는 기둥
    for (const k of [1, -1]) { const zo = F.zAt(cx - .1, rail - .03) - .012, q = put(k > 0 ? wall : root, new T.ExtrudeGeometry(sh, { depth: zo - in_ - .004, bevelEnabled: false }), paint, 0, 0, k > 0 ? in_ + .004 : -zo); } }
  if (S.step) { const [xa, xb, y, z, w] = S.step; for (const k of [1, -1]) box(root, xb - xa, .035, w || .16, trim, (xa + xb) / 2, y, k * z); } // 옆 발판
  return { show(on) { wall.visible = on; cut.visible = !on; } };
}
g.CarBed = { build, plan, inner };
})(window);
