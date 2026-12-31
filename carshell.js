// 차종별 모양(carshapes.js)으로 만든 표면에 도장, 유리, 램프, 바퀴를 입힌다. 쓰임새는 carbody.js의 build와 같다
(function (g) {
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const cache = new Map(); // 같은 차를 다시 그릴 때 표면을 또 계산하지 않는다
function build(T, v, sp, opt, S, LIP) {
  const small = opt && opt.small, key = v.id + small; if (!cache.has(key)) { cache.clear(); cache.set(key, g.CarForm.build(S, small ? .040 : .034, small ? [[.018], [.010]] : [[.014], [.007]])); }
  const { F, M: mesh, bins, gate: lid, edge, seams } = cache.get(key), dispose = [], clip = [];
  const M = (o, C) => { const m = new (C || T.MeshPhysicalMaterial)(Object.assign({ clippingPlanes: clip, clipIntersection: true, clipShadows: true }, o)); dispose.push(m); return m; };
  const floor = sp.ground / 1e3, sill = floor + sp.sill / 1e3, open = floor + (sp.sill + sp.oh) / 1e3, rake = sp.rake / 1e3, van = v.bodyType === 'van', ow = sp.openW / 2e3;
  // 입구 턱이 차체 밖으로 비어져 나오지 않게 차체를 E만큼 뒤로 물린다. 바깥에 알려 주는 값(plan, surf)은 E를 뺀 좌표다
  const skin = (y, z) => { const q = F.cast([-1, y, z], [1, 0, 0], 3); return q ? q[0] : -9; }, E = S.back ? Math.max(0, ...[0, ow * .5, ow - .05].map(z => Math.max(skin(sill, z), skin(sill - .05, z)) + .05 - LIP)) : 0, IN = LIP + E;
  const p = { t: v.bodyType, L: S.length, W: 2 * Math.max(...S.width.map(q => q[1])) + .02, H: S.height, wb: S.axle[1] - S.axle[0], a: S.axle[0] - E, f: S.axle[1] - E, R: S.tyre, cowl: S.cowl, G: floor, sill, open, rake, look: v.look || {}, sedan: v.bodyType === 'sedan', van, box: !!(v.look && v.look.box) };

  // 재질
  const gloss = { roughness: .5, metalness: 0, reflectivity: 0, clearcoat: 1, clearcoatRoughness: .03 }, make = own => { const c = own ? { clippingPlanes: [] } : {}; return {
    paint: M({ clearcoat: 1, clearcoatRoughness: .04, ...c }), glass: M({ color: 0x0a1016, ...gloss, transparent: true, opacity: .42, depthWrite: false, side: T.DoubleSide, envMapIntensity: 1.1, ...c }), tint: M({ color: 0x07090c, ...gloss, transparent: true, opacity: .90, side: T.DoubleSide, ...c }),
    trim: M({ color: 0x0b0d10, ...gloss, ...c }), black: M({ color: 0x0d0f12, roughness: .55, ...c }), handle: M({ color: 0x23272e, roughness: .3, metalness: .5, ...c }),
    lamp: M({ color: 0x14181e, ...gloss, ...c }), lens: M({ color: 0x7e8a99, roughness: .18, metalness: .8, clearcoat: 1, ...c }), lit: M({ color: 0xffffff, ...c }, T.MeshBasicMaterial), tail: M({ color: 0x3a050a, ...gloss, ...c }), glow: M({ color: 0xff2413, ...c }, T.MeshBasicMaterial), red: M({ color: 0xa30d16, ...gloss, ...c }), silver: M({ color: 0xb4b9c0, roughness: .42, metalness: .15, clearcoat: .4, ...c }), chrome: M({ color: 0xd5dae1, roughness: .15, metalness: 1, ...c }),
    back: M({ color: 0x8f97a5, roughness: .95, side: T.BackSide, envMapIntensity: .35, ...c }, T.MeshStandardMaterial), seam: M({ color: 0x33373e, roughness: 1, envMapIntensity: .4, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, ...c }, T.MeshStandardMaterial) }; };
  const body = make(false), door = make(true), painted = [body.paint, door.paint], solid = o => M(Object.assign({ clippingPlanes: [] }, o), T.MeshStandardMaterial);

  // 표면
  const root = new T.Group(), gate = new T.Group(), hx = S.lid.hinge, hy = F.yT(hx) - .01; root.position.set(-IN, -floor, 0); gate.position.set(hx, hy, 0); root.add(gate);
  const P = new T.Float32BufferAttribute(mesh.pos, 3), N = new T.Float32BufferAttribute(mesh.nor, 3), geo = ix => { const q = new T.BufferGeometry(); q.setAttribute('position', P); q.setAttribute('normal', N); q.setIndex(ix); return q; };
  const add = (grp, ge, m, cast, z) => { const q = new T.Mesh(ge, m); q.scale.z = z; q.castShadow = q.receiveShadow = !!cast; if (grp === gate) q.position.set(-hx, -hy, 0); if (m.transparent) q.renderOrder = 3; grp.add(q); return q; };
  for (const [grp, set, B] of [[root, body, bins], [gate, door, lid]]) for (const k in B) { if (!B[k].length) continue; const ge = geo(B[k]), clear = k === 'glass' || k === 'tint'; for (const z of [1, -1]) { add(grp, ge, set[k], !clear, z); if (!clear) add(grp, ge, set.back, false, z).receiveShadow = true; } }
  for (const s of seams) { const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(s.pos, 3)); q.setIndex(s.idx); q.computeVertexNormals(); for (const z of [1, -1]) add(s.gate ? gate : root, q, s.gate ? door.seam : body.seam, false, z); }

  // 트렁크 문 둘레의 틈
  { const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(edge.flat(), 3)); const m = M({ color: 0x33373e, transparent: true, opacity: .55, polygonOffset: true }, T.LineBasicMaterial); if (S.back) for (const z of [1, -1]) { const l = new T.LineSegments(q, m); l.scale.z = z; root.add(l); } }

  // 이음선은 멀리서 화소보다 가늘어져 끊겨 보이므로 한 화소짜리 선을 겹친다
  for (const s of seams) { const V = []; for (let i = 0; i + 5 < s.pos.length; i += 6) V.push((s.pos[i] + s.pos[i + 3]) / 2, (s.pos[i + 1] + s.pos[i + 4]) / 2, (s.pos[i + 2] + s.pos[i + 5]) / 2); const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(V, 3)); const m = M({ color: 0x33373e, transparent: true, opacity: .55, clippingPlanes: s.gate ? [] : clip }, T.LineBasicMaterial); for (const z of [1, -1]) { const l = new T.Line(q, m); l.scale.z = z; const G = s.gate ? gate : root; if (s.gate) l.position.set(-hx, -hy, 0); G.add(l); } }

  // 트렁크 문이 열린 자리: 바깥 철판과 판정에 쓰는 실제 입구 사이를 잇는다
  { const seen = new Map(), near = (y, z) => { const k = Math.round(y * 50) * 100 + Math.round(z * 50); if (!seen.has(k)) seen.set(k, S.back ? skin(y, z) : -9); return seen.get(k); }; // 입구 틀이 차체 밖으로 나오지 않게
    const frame = q => { const y = clamp(q[1], sill, open), u = (y - sill) / (open - sill); const z = Math.min(ow, q[2]); return [Math.max(IN + rake * u, near(y, z) + .05), y, z]; }, strip = to => { const V = []; for (let i = 0; i < edge.length; i += 2) { const a = edge[i], b = edge[i + 1], c = to(a), d = to(b); V.push(...a, ...b, ...c, ...b, ...d, ...c); } const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(V, 3)); q.computeVertexNormals();
      if (S.back) { const N = q.attributes.normal, my = (sill + open) / 2; for (let i = 0; i < V.length; i += 9) { // 조각마다 밝기가 튀지 않게 안쪽을 보는 고른 방향을 준다
        const g = [N.getX(i / 3), N.getY(i / 3), N.getZ(i / 3)], c = [-.5, (my - V[i + 1]) * 1.3, -V[i + 2]]; if (g[0] * c[0] + g[1] * c[1] + g[2] * c[2] < 0) for (let k = 0; k < 3; k++) [V[i + 3 + k], V[i + 6 + k]] = [V[i + 6 + k], V[i + 3 + k]];
        for (let v = i; v < i + 9; v += 3) { const n = [-.5, (my - V[v + 1]) * 1.3, -V[v + 2]], l = Math.hypot(...n); N.setXYZ(v / 3, n[0] / l, n[1] / l, n[2] / l); } } q.setAttribute('position', new T.Float32BufferAttribute(V, 3)); }
      return q; };
    const jamb = strip(frame), lip = strip(q => [q[0] + .035, q[1] - .03, q[2] * .94]), mj = M({ color: S.back ? 0x5f6672 : 0x9aa1ad, roughness: .6, side: T.DoubleSide, envMapIntensity: .5 }, T.MeshStandardMaterial), ml = solid({ color: 0x5a606b, roughness: .8, side: T.DoubleSide }); for (const z of [1, -1]) { add(root, jamb, mj, false, z); add(gate, lip, ml, false, z); } }

  // 바퀴: 테두리와 살
  const R = S.tyre, W = S.wheel, rr = W.rim, tw = W.width, rubber = solid({ color: 0x131518, roughness: .9, envMapIntensity: .4 }), alloy = solid({ color: 0xdfe3e8, roughness: .32, metalness: .7, envMapIntensity: 1.5 }), dark = solid({ color: 0x14161a, roughness: .5, metalness: .4 }), void_ = M({ color: 0x07090c, side: T.DoubleSide }, T.MeshBasicMaterial), lathe = (a, n) => new T.LatheGeometry(a.map(q => new T.Vector2(q[0], q[1])), n).rotateX(Math.PI / 2), h = tw / 2;
  const tyre = lathe([[rr - .01, -h + .012], [rr + .02, -h], [R - .035, -h + .004], [R - .008, -h + .026], [R, -h + .05], [R, h - .05], [R - .008, h - .026], [R - .035, h - .004], [rr + .02, h], [rr - .002, h - .008], [rr - .01, h - .02]], small ? 40 : 64), rim = lathe([[rr - .012, h - .022], [rr, h - .008], [rr - .008, h - .004], [rr - .016, h - .010]], small ? 40 : 64), barrel = lathe([[rr - .012, h - .02], [rr - .03, 0], [rr - .02, -h]], 40), disc = new T.CylinderGeometry(rr * .66, rr * .66, .02, 36).rotateX(Math.PI / 2), hub = new T.CylinderGeometry(.034, .046, .03, 24).rotateX(Math.PI / 2);
  const sh = new T.Shape(); [[-.012, .03], [-.016, rr * .42], [-.052, rr - .012], [.034, rr - .012], [.018, rr * .42], [.012, .03]].forEach((q, i) => i ? sh.lineTo(q[0], q[1]) : sh.moveTo(q[0], q[1])); sh.closePath(); const spoke = new T.ExtrudeGeometry(sh, { depth: .016, bevelEnabled: true, bevelSize: .003, bevelThickness: .005, bevelSegments: 1 });
  const dip = Math.asin(clamp((R - Math.min(...S.axle.map(x => F.bottom(x))) + .01) / (S.archR + .012), 0, 1)), tub = new T.CylinderGeometry(S.archR + .012, S.archR + .012, .30, 36, 1, true, Math.PI * .5 - dip, Math.PI + 2 * dip).rotateX(Math.PI / 2), cap = new T.CircleGeometry(S.archR + .012, 36, -dip, Math.PI + 2 * dip);
  for (const X of S.axle) for (const z of [1, -1]) {
    const w = new T.Group(); w.position.set(X, R, z * (W.face - h)); w.scale.z = z; for (const [ge, m] of [[tyre, rubber], [rim, alloy], [barrel, dark], [disc, dark], [hub, dark]]) { const q = new T.Mesh(ge, m); q.castShadow = m === rubber; if (ge === hub) q.position.z = h - .026; if (ge === disc) q.position.z = -.02; w.add(q); }
    for (let k = 0; k < W.spokes; k++) { const q = new T.Mesh(spoke, alloy); q.rotation.z = W.twin ? ((k >> 1) + (k & 1 ? W.twin : -W.twin)) * Math.PI * 4 / W.spokes : (k + .5) * Math.PI * 2 / W.spokes; /* twin: 둘씩 모은 살 */ q.position.z = h - .042; w.add(q); } root.add(w);
    // 바퀴집 안쪽은 어둡게 막는다
    const y0 = Math.max(R, 0), t = new T.Mesh(tub, void_); t.position.set(X, y0, z * (F.zAt(X, R + S.archR + .03) - .165)); const c = new T.Mesh(cap, void_); c.position.set(X, y0, z * (F.zAt(X, R + S.archR + .03) - .315)); root.add(t, c);
  }
  // 루프랙: 지붕 옆선을 따라가는 막대
  if (S.rails) { const [x0, x1, z0, up] = S.rails, n = 24, pts = []; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, e = Math.min(1, Math.min(i, n - i) / 2.5), top = F.cast([x, 3, z0], [0, -1, 0], 3); if (top) pts.push(new T.Vector3(x, top[1] - .012 + (up + .012) * e, z0)); }
    const q = new T.TubeGeometry(new T.CatmullRomCurve3(pts), small ? 24 : 40, .013, 6), m = M({ color: S.railColor || 0xaab0b8, roughness: .35, metalness: .7 }, T.MeshStandardMaterial); for (const z of [1, -1]) { const o = new T.Mesh(q, m); o.scale.z = z; root.add(o); } }
  // 사이드미러: 앞은 둥글고 뒤는 거울 면으로 잘린 모양
  { const m = S.mirror, q = new T.SphereGeometry(1, 32, 24), a = q.attributes.position; for (let i = 0; i < a.count; i++) { let x = a.getX(i), y = a.getY(i), z = a.getZ(i); const e = (u, k) => Math.sign(u) * Math.pow(Math.abs(u), k); x = x < 0 ? Math.max(x, -.35) : x; y = e(y, .72); z = e(z, .72); a.setXYZ(i, x * .150 - z * .015, (y < 0 ? y * .055 : y * .075) * (1 - .15 * z), z * .115); } q.computeVertexNormals();
    const stem = new T.BoxGeometry(.10, .022, .12), glass = new T.PlaneGeometry(.18, .10).rotateY(-Math.PI / 2), mm = solid({ color: 0x8fa0b2, roughness: .05, metalness: 1 }), cp = M({ clearcoat: 1, clearcoatRoughness: .04, clippingPlanes: [] }), under = solid({ color: 0x0d0f12, roughness: .5 }); painted.push(cp);
    for (const z of [1, -1]) { const w = new T.Group(); w.position.set(m[0], m[1], z * m[2]); w.scale.z = z; const c = new T.Mesh(q, cp); c.castShadow = true; const s = new T.Mesh(stem, under); s.position.set(.03, -.055, -.10); const b = new T.Mesh(q, under); b.scale.set(.97, .9, .97); b.position.y = -.008; const r = new T.Mesh(glass, mm); r.position.set(-.055, .008, 0); w.add(c, s, b, r); root.add(w); } }
  // 번호판은 빈 판으로 둔다
  if (S.plate) { const ge = new T.BoxGeometry(.012, .11, .52), m = solid({ color: S.plate.color || 0xf4f5f6, roughness: .5 }), hit = (y, d) => { const q = F.cast([d < 0 ? 6 : -1.5, y, 0], [d, 0, 0], 4); return q ? q[0] : null; }; for (const [y, d, grp] of [[S.plate.rear, 1, gate], [S.plate.front, -1, root]]) { if (!y) continue; const a = hit(y - .05, d), b = hit(y + .05, d); if (a == null || b == null) continue; const q = new T.Mesh(ge, m); q.position.set((a + b) / 2 - d * .009, y, 0); q.rotation.z = Math.atan((a - b) / .1); q.castShadow = true; if (grp === gate) { q.position.x -= hx; q.position.y -= hy; } grp.add(q); } }

  // 자른 단면의 흰 테두리: 표면 삼각형과 자르는 면이 만나는 선
  const cut = new T.Group(), white = M({ color: 0xffffff, clippingPlanes: [] }, T.MeshBasicMaterial); root.add(cut);
  const all = Object.values(bins).reduce((a, b) => a.concat(b), []);
  function trace(axis, at, keep, both) { const V = [], Q = mesh.pos, w = .006; for (let t = 0; t < all.length; t += 3) { const h = []; for (let e = 0; e < 3; e++) { const a = all[t + e] * 3, b = all[t + (e + 1) % 3] * 3, u = Q[a + axis] - at, k = Q[b + axis] - at; if (u < 0 !== k < 0) { const s = u / (u - k); h.push([0, 1, 2].map(i => Q[a + i] + (Q[b + i] - Q[a + i]) * s)); } } if (h.length !== 2 || !keep(h[0])) continue;
      const [a, b] = h, d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d); if (l < 1e-6) continue; const n = [0, 0, 0]; n[axis] = 1; const s = [d[1] * n[2] - d[2] * n[1], d[2] * n[0] - d[0] * n[2], d[0] * n[1] - d[1] * n[0]].map(q => q / l * w); for (const o of [s, n.map(q => q * w)]) for (const m of both ? [1, -1] : [1]) { const A = a.map((q, i) => q - o[i]), B = a.map((q, i) => q + o[i]), C = b.map((q, i) => q - o[i]), D = b.map((q, i) => q + o[i]); for (const q of [A, B, C, B, D, C]) V.push(q[0], q[1], q[2] * m); } }
    if (!V.length) return; const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(V, 3)); cut.add(new T.Mesh(q, white)); }
  white.side = T.DoubleSide;
  function setCut(xB, yC, full) { // xB 뒤, 바닥 위, 가까운 쪽 절반을 잘라 낸다. null이면 온전한 차
    clip.length = 0; cut.children.slice().forEach(c => { c.geometry.dispose(); cut.remove(c); }); for (const k in body) body[k].needsUpdate = true;
    if (xB == null) { clip.push(new T.Plane(new T.Vector3(0, 0, 1), 1e4)); return; }
    clip.push(new T.Plane(new T.Vector3(0, 0, -1), full ? -9 : 0), new T.Plane(new T.Vector3(1, 0, 0), -(xB - LIP)), new T.Plane(new T.Vector3(0, -1, 0), yC - floor));
    const xI = xB + E; trace(0, xI, q => q[1] >= yC, full); trace(1, yC, q => q[0] <= xI, full); if (!full) trace(2, .0005, q => q[0] <= xI && q[1] >= yC && q[0] > hx);
  }
  function setPaint(c) { const o = typeof c === 'object' && c ? c : { hex: c || '#f2f3f4' }; for (const m of painted) { m.color.set(o.hex).convertSRGBToLinear(); m.metalness = o.metal ? .55 : 0; m.roughness = o.matte ? .6 : o.metal ? .38 : .5; m.clearcoat = o.matte ? 0 : 1; } return true; }
  for (const m of dispose) if (m.color && !painted.includes(m)) m.color.convertSRGBToLinear(); // 화면에서 보이는 색을 그대로 적기 위해
  setPaint(opt && opt.paint); setCut(null);
  return { root, gate, plan: p, surf: { zAt: (x, y) => F.zAt(x + E, y), yT: x => F.yT(x + E), mouth: (y, z) => skin(y + floor, z) + .04 - IN, belt: F.belt, well: F.zAt(S.axle[0], R + S.archR + .03) - .325 }, setCut, setPaint, M, clip, openGate(t) { gate.rotation.z = -(p.sedan ? 1.18 : 1.42) * t; }, dispose() { dispose.forEach(d => d.dispose()); root.traverse(o => o.geometry && o.geometry.dispose()); } };
}
g.CarShell = { build };
})(window);
