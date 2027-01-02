// 차종별 모양(carshapes/<차id>.js)으로 만든 표면에 도장, 유리, 램프, 바퀴를 입힌다. 쓰임새는 carbody.js의 build와 같다
(function (g) {
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const cache = new Map(); // 같은 차를 다시 그릴 때 표면을 또 계산하지 않는다
function build(T, v, sp, opt, S, LIP) {
  const bed = S.bed ? g.CarForm.bed(S, v, sp, LIP) : null; if (bed) S = bed.S; // 픽업은 적재함 자리를 판정 치수에서 얻는다
  const small = opt && opt.small, key = v.id + small + (bed ? bed.key : ''); if (!cache.has(key)) { cache.clear(); cache.set(key, g.CarForm.build(S, small ? .040 : .034, small ? [[.018], [.010]] : [[.014], [.007]])); }
  const { F, M: mesh, bins, gate: lid, edge, seams } = cache.get(key), dispose = [], clip = [];
  const M = (o, C) => { const m = new (C || T.MeshPhysicalMaterial)(Object.assign({ clippingPlanes: clip, clipIntersection: true, clipShadows: true }, o)); dispose.push(m); return m; };
  const floor = bed ? bed.G : sp.ground / 1e3, sill = floor + sp.sill / 1e3, open = floor + (sp.sill + sp.oh) / 1e3, rake = sp.rake / 1e3, van = v.bodyType === 'van', ow = sp.openW / 2e3;
  // 차체를 E만큼 뒤로 물린다(CarForm.inset). 바깥에 알려 주는 값(plan, surf)은 E를 뺀 좌표다
  const E = bed ? bed.E : g.CarForm.inset(F, sp, LIP);
  const IN = LIP + E;
  const p = { t: v.bodyType, L: S.length, W: 2 * Math.max(...S.width.map(q => q[1])) + .02, H: S.height, wb: S.axle[1] - S.axle[0], a: S.axle[0] - E, f: S.axle[1] - E, R: S.tyre, cowl: S.cowl, G: floor, sill, open, rake, look: v.look || {}, sedan: v.bodyType === 'sedan', van, box: !!(v.look && v.look.box) };
  if (bed) Object.assign(p, { rail: bed.rail, front: bed.front - E, in_: bed.in_, well: bed.well, len: bed.len, depth: bed.depth, half: p.W / 2 });

  // 재질
  // 도장: 색을 내는 바탕층에 작은 금속 조각(입자)이 저마다 다른 쪽을 보며 박혀 있고, 그 위를 매끈한 투명층이 덮는다. 바탕층의 법선만 자리마다 조금씩 흩어 입자가 반짝이게 하고 투명층 반사는 그대로 둔다. 입자 크기는 화면에서 두 화소쯤 되게 거리에 맞춘다. 세기는 setPaint가 정한다
  const flaky = m => { const u = m.userData.flake = { value: 0 }; m.onBeforeCompile = sh => { sh.uniforms.flake = u;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFlk;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlk = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFlk; uniform float flake;\nvec3 flk3(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx) - .5; }')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (flake > 0.) { float lv = log2(max(length(fwidth(vFlk)) * .75, .0006)), s = exp2(floor(lv)); normal = normalize(normal + flake * mix(flk3(floor(vFlk / s)), flk3(floor(vFlk / s * .5)), fract(lv))); }'); };
    m.customProgramCacheKey = () => 'flake'; return m; };
  // 유리: 정면으로 보면 실내가 비치고, 조명이 맺힌 자리와 비스듬히 본 자리는 반사가 비침을 덮는다
  const sheer = m => { m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', 'float gl = dot(reflectedLight.directSpecular + reflectedLight.indirectSpecular, vec3(.3, .6, .1)), gf = pow(1. - saturate(abs(dot(normalize(vViewPosition), normal))), 3.);\ngl_FragColor = vec4( outgoingLight, saturate(diffuseColor.a + gl * .45 + gf * .5) );'); }; m.customProgramCacheKey = () => 'sheer'; return m; };
  const coat = { clearcoat: 1, clearcoatRoughness: .03 }, gloss = { roughness: .5, metalness: 0, reflectivity: 0, ...coat }, make = own => { const c = own ? { clippingPlanes: [] } : {}; return {
    paint: flaky(M({ ...coat, ...c })), glass: sheer(M({ color: 0x0a1016, ...gloss, transparent: true, opacity: .58, depthWrite: false, side: T.DoubleSide, envMapIntensity: 1.25, ...c })), tint: sheer(M({ color: 0x07090c, ...gloss, transparent: true, opacity: .88, side: T.DoubleSide, envMapIntensity: 1.25, ...c })),
    roof: M({ color: S.roofTone || 0x0d0f12, roughness: .4, ...coat, ...c }), trim: M({ color: 0x0b0d10, ...gloss, ...c }), black: M({ color: 0x0d0f12, roughness: .55, ...c }), handle: M({ color: 0x23272e, roughness: .3, metalness: .5, ...c }),
    lamp: M({ color: 0x14181e, ...gloss, ...c }), lens: M({ color: 0x7e8a99, roughness: .18, metalness: .8, clearcoat: 1, ...c }), lit: M({ color: 0xffffff, ...c }, T.MeshBasicMaterial), tail: M({ color: 0x3a050a, ...gloss, ...c }), glow: M({ color: 0xff2413, ...c }, T.MeshBasicMaterial), red: M({ color: 0xa30d16, ...gloss, ...c }), gray: M({ color: 0x585d64, roughness: .6, ...c }), silver: M({ color: 0xb4b9c0, roughness: .42, metalness: .15, clearcoat: .4, ...c }), chrome: M({ color: 0xd5dae1, roughness: .12, metalness: 1, ...c }),
    back: M({ color: 0x8f97a5, roughness: .95, side: T.BackSide, envMapIntensity: .35, ...c }, T.MeshStandardMaterial), seam: M({ color: 0x33373e, roughness: 1, envMapIntensity: .4, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, ...c }, T.MeshStandardMaterial) }; };
  const body = make(false), door = make(true), painted = [body.paint, door.paint], solid = o => M(Object.assign({ clippingPlanes: [] }, o), T.MeshStandardMaterial);

  // 표면
  const root = new T.Group(), gate = new T.Group(), hx = bed ? bed.x0 : S.lid.hinge, hy = bed ? floor : F.yT(hx) - .01; root.position.set(-IN, -floor, 0); gate.position.set(hx, hy, 0); root.add(gate);
  const P = new T.Float32BufferAttribute(mesh.pos, 3), N = new T.Float32BufferAttribute(mesh.nor, 3), geo = ix => { const q = new T.BufferGeometry(); q.setAttribute('position', P); q.setAttribute('normal', N); q.setIndex(ix); return q; };
  const add = (grp, ge, m, cast, z) => { const q = new T.Mesh(ge, m); q.scale.z = z; q.castShadow = q.receiveShadow = !!cast; if (grp === gate) q.position.set(-hx, -hy, 0); if (m.transparent) q.renderOrder = 3; grp.add(q); return q; };
  for (const [grp, set, B] of [[root, body, bins], [gate, door, lid]]) for (const k in B) { if (!B[k].length || k === 'open') continue; const ge = geo(B[k]), clear = k === 'glass' || k === 'tint'; for (const z of [1, -1]) { add(grp, ge, set[k], !clear, z); if (!clear) add(grp, ge, set.back, false, z).receiveShadow = true; } }
  for (const s of seams) { const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(s.pos, 3)); q.setIndex(s.idx); q.computeVertexNormals(); for (const z of [1, -1]) add(s.gate ? gate : root, q, s.gate ? door.seam : body.seam, false, z); }

  // 트렁크 문 둘레의 틈
  { const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(edge.flat(), 3)); const m = M({ color: 0x33373e, transparent: true, opacity: .55, polygonOffset: true }, T.LineBasicMaterial); if (S.back || bed) for (const z of [1, -1]) { const l = new T.LineSegments(q, m); l.scale.z = z; root.add(l); } }

  // 이음선은 멀리서 화소보다 가늘어져 끊겨 보이므로 한 화소짜리 선을 겹친다
  for (const s of seams) { const V = []; for (let i = 0; i + 5 < s.pos.length; i += 6) V.push((s.pos[i] + s.pos[i + 3]) / 2, (s.pos[i + 1] + s.pos[i + 4]) / 2, (s.pos[i + 2] + s.pos[i + 5]) / 2); const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(V, 3)); const m = M({ color: 0x33373e, transparent: true, opacity: .55, clippingPlanes: s.gate ? [] : clip }, T.LineBasicMaterial); for (const z of [1, -1]) { const l = new T.Line(q, m); l.scale.z = z; const G = s.gate ? gate : root; if (s.gate) l.position.set(-hx, -hy, 0); G.add(l); } }

  // 트렁크 문이 열린 자리: 바깥 철판과 판정에 쓰는 실제 입구 사이를 잇는다
  if (!bed) { const frame = q => { const y = clamp(q[1], sill, open), u = (y - sill) / (open - sill); return [IN + rake * u, y, Math.min(ow, q[2])]; }, strip = to => { const V = []; for (let i = 0; i < edge.length; i += 2) { const a = edge[i], b = edge[i + 1], c = to(a), d = to(b); V.push(...a, ...b, ...c, ...b, ...d, ...c); } const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(V, 3)); q.computeVertexNormals();
      return q; };
    // 가늘고 긴 조각이라 빛을 계산하면 빗살무늬가 생긴다. 입구 가운데를 보는 방향으로 명암을 미리 칠해 둔다
    const jamb = strip(frame), q = jamb.attributes.position, col = new Float32Array(q.count * 3), my = (sill + open) / 2; for (let i = 0; i < q.count; i++) { const n = [-.5, (my - q.getY(i)) * 1.3, q.getZ(i)], c = .115 + .085 * n[1] / Math.hypot(...n); col.set([c, c * 1.08, c * 1.22], i * 3); } jamb.setAttribute('color', new T.BufferAttribute(col, 3));
    const lip = strip(q => [q[0] + .035, q[1] - .03, q[2] * .94]), mj = M({ vertexColors: true, side: T.DoubleSide }, T.MeshBasicMaterial), ml = solid({ color: 0x5a606b, roughness: .8, side: T.DoubleSide }); for (const z of [1, -1]) { add(root, jamb, mj, false, z); add(gate, lip, ml, false, z); } }

  // 바퀴: 테두리와 살
  const R = S.tyre, W = S.wheel, rr = W.rim, tw = W.width, rubber = solid({ color: 0x131518, roughness: .9, envMapIntensity: .4 }), alloy = solid({ color: 0xdfe3e8, roughness: .32, metalness: .7, envMapIntensity: 1.5 }), dark = solid({ color: 0x14161a, roughness: .5, metalness: .4 }), void_ = M({ color: 0x07090c, side: T.DoubleSide, clippingPlanes: [], polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }, T.MeshBasicMaterial), liner = [T.FrontSide, T.BackSide].map(side => solid({ color: 0x9aa1ad, roughness: .95, envMapIntensity: .5, side, clippingPlanes: [new T.Plane(new T.Vector3(0, 1, 0), floor - S.tyre)] })), lathe = (a, n) => new T.LatheGeometry(a.map(q => new T.Vector2(q[0], q[1])), n).rotateX(Math.PI / 2), h = tw / 2;
  const wheel = g.CarWheel.make(T, S, { small, solid, rubber, alloy, dark, lathe }); // 바퀴 한 개를 만드는 함수. 모양은 carwheel.js
  const wr = S.archR + .012, tub = (f, r) => new T.CylinderGeometry(wr, wr, .30, 36, 1, true, Math.PI * .5 - f, Math.PI + f + r).rotateX(Math.PI / 2), cap = (f, r) => new T.CircleGeometry(wr, 36, -f, Math.PI + f + r);
  // 바퀴집은 그 자리 차체 아랫선까지만 내린다. 더 내려오면 바퀴 뒤로 검은 판이 삐져나와 보인다
  const dip = (X, z, s) => { let d = .9; for (; d > 0; d -= .02) { const x = X + s * wr * Math.cos(d), q = [.02, .06, .12].flatMap(i => [0, .05].map(o => F.cast([x + s * o, -.5, z - i], [0, 1, 0], 1.5))).filter(Boolean); if (q.length && R - wr * Math.sin(d) > Math.min(...q.map(p => p[1])) - .01) break; } return Math.max(0, d); };
  for (const X of S.axle) { const zw = F.zAt(X, R + S.archR + .03), f = dip(X, zw, 1), r = dip(X, zw, -1); for (const z of [1, -1]) {
    const w = wheel(); w.position.set(X, R, z * (W.face - h)); w.scale.z = z; root.add(w);
    // 바퀴집 안쪽은 어둡게 막는다
    const y0 = Math.max(R, 0), t = new T.Mesh(tub(f, r), void_), zt = zw - .165, q = t.geometry.attributes.position; t.position.set(X, y0, z * zt);
    for (let i = 0; i < q.count; i++) if (q.getZ(i) * z > 0) q.setZ(i, z * (g.CarForm.wellZ(F, X + q.getX(i), y0 + q.getY(i), zt - .15) - zt)); // 바깥 끝을 차 옆면에 맞춰 틈으로 안쪽이 비치지 않게 한다
    const c = new T.Mesh(cap(f, r), void_); c.position.set(X, y0, z * (zw - .315)); root.add(t, c);
    // 실내 쪽에서 보이는 면은 바퀴 가운데보다 위만 내장재 색이다. 단면을 잘라도 통째로 남겨 시커먼 속이 보이지 않게 한다
    if (!bed) for (const q of [t, c]) { const o = new T.Mesh(q.geometry, q === t || z < 0 ? liner[0] : liner[1]); o.position.copy(q.position); root.add(o); }
  } }
  // 루프랙: 지붕 옆선을 따라가는 막대
  if (S.rails) { const [x0, x1, z0, up] = S.rails, n = 24, pts = []; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, e = Math.min(1, Math.min(i, n - i) / 2.5), top = F.cast([x, 3, z0], [0, -1, 0], 3); if (top) pts.push(new T.Vector3(x, top[1] - .012 + (up + .012) * e, z0)); }
    const q = new T.TubeGeometry(new T.CatmullRomCurve3(pts), small ? 24 : 40, .013, 6), m = M({ color: S.railColor || 0xaab0b8, roughness: .35, metalness: .7 }, T.MeshStandardMaterial); for (const z of [1, -1]) { const o = new T.Mesh(q, m); o.scale.z = z; root.add(o); } }
  // 사이드미러: 앞은 둥글고 뒤는 거울 면으로 잘린 모양
  { const m = S.mirror, q = new T.SphereGeometry(1, 32, 24), a = q.attributes.position; for (let i = 0; i < a.count; i++) { let x = a.getX(i), y = a.getY(i), z = a.getZ(i); const e = (u, k) => Math.sign(u) * Math.pow(Math.abs(u), k); x = x < 0 ? Math.max(x, -.35) : x; y = e(y, .72); z = e(z, .72); a.setXYZ(i, x * (m[3] ? .105 : .150) - z * .015, (y < 0 ? y * .055 : y * .075) * (1 - .15 * z), z * .115); } q.computeVertexNormals();
    const stem = new T.BoxGeometry(.10, .022, .12), glass = new T.PlaneGeometry(.18, .10).rotateY(-Math.PI / 2), mm = solid({ color: 0x8fa0b2, roughness: .05, metalness: 1 }), cp = flaky(M({ ...coat, clippingPlanes: [] })), under = solid({ color: 0x0d0f12, roughness: .5 }); painted.push(cp);
    for (const z of [1, -1]) { const w = new T.Group(); w.position.set(m[0], m[1], z * m[2]); w.scale.set(1, m[3] || 1, z * (m[4] || 1)); // m[3], m[4]는 사진에서 잰 높이와 폭의 배율
      const c = new T.Mesh(q, cp); c.castShadow = false; const s = new T.Mesh(stem, under); s.position.set(.03, -.055, -.10); const b = new T.Mesh(q, under); b.scale.set(.97, .9, .97); b.position.y = -.008; const r = new T.Mesh(glass, mm); r.position.set(-.055, .008, 0); w.add(c, s, b, r); root.add(w); } }
  // 번호판은 빈 판으로 둔다. 트렁크 문보다 아래(범퍼)에 달린 것은 문과 함께 올라가지 않는다
  if (S.plate) { const ge = new T.BoxGeometry(.012, .11, .52), m = solid({ color: S.plate.color || 0xf4f5f6, roughness: .5 }), hit = (y, d) => { const q = F.cast([d < 0 ? 6 : -1.5, y, 0], [d, 0, 0], 4); return q ? q[0] : null; }; for (const [y, d, grp] of [[S.plate.rear, 1, S.plate.rear < S.lid.from ? root : gate], [S.plate.front, -1, root]]) { if (!y) continue; const a = hit(y - .05, d), b = hit(y + .05, d), c = hit(y, d); if (a == null || b == null || c == null) continue; const q = new T.Mesh(ge, m); q.position.set((d > 0 ? Math.min : Math.max)((a + b) / 2, c) - d * .009, y, 0); q.rotation.z = Math.atan((a - b) / .1); q.castShadow = true; if (grp === gate) { q.position.x -= hx; q.position.y -= hy; } grp.add(q); } }

  // 램프 속과 그릴 무늬(carlamp.js), 손잡이와 와이퍼 같은 장식(cartrim.js)을 얹는다. 없으면 건너뛴다
  { const ctx = { S, F, v, sp, root, gate, body, door, solid, M, small, painted, floor, hinge: [hx, hy], mesh, bins, lid, add }; for (const k of ['CarLamp', 'CarTrim']) if (g[k] && g[k].build) g[k].build(T, ctx); }

  const inner = bed && g.CarBed.inner(T, { S, F, bed, root, gate, solid, paint: door.paint, small, sp }); // 픽업의 적재함 안쪽(carbed.js)

  // 자른 단면의 흰 테두리: 표면 삼각형과 자르는 면이 만나는 선
  const cut = new T.Group(), white = M({ color: 0xffffff, clippingPlanes: [] }, T.MeshBasicMaterial); root.add(cut);
  const all = Object.values(bins).reduce((a, b) => a.concat(b), []);
  function trace(axis, at, keep, both) { const V = [], Q = mesh.pos, w = .006; for (let t = 0; t < all.length; t += 3) { const h = []; for (let e = 0; e < 3; e++) { const a = all[t + e] * 3, b = all[t + (e + 1) % 3] * 3, u = Q[a + axis] - at, k = Q[b + axis] - at; if (u < 0 !== k < 0) { const s = u / (u - k); h.push([0, 1, 2].map(i => Q[a + i] + (Q[b + i] - Q[a + i]) * s)); } } if (h.length !== 2 || !keep(h[0])) continue;
      const [a, b] = h, d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d); if (l < 1e-6) continue; const n = [0, 0, 0]; n[axis] = 1; const s = [d[1] * n[2] - d[2] * n[1], d[2] * n[0] - d[0] * n[2], d[0] * n[1] - d[1] * n[0]].map(q => q / l * w); for (const o of [s, n.map(q => q * w)]) for (const m of both ? [1, -1] : [1]) { const A = a.map((q, i) => q - o[i]), B = a.map((q, i) => q + o[i]), C = b.map((q, i) => q - o[i]), D = b.map((q, i) => q + o[i]); for (const q of [A, B, C, B, D, C]) V.push(q[0], q[1], q[2] * m); } }
    if (!V.length) return; const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(V, 3)); cut.add(new T.Mesh(q, white)); }
  white.side = T.DoubleSide;
  function setCut(xB, yC, full) { // xB 뒤, 바닥 위, 가까운 쪽 절반을 잘라 낸다. null이면 온전한 차
    if (bed) { const hide = xB != null && !full; clip.length = 0; for (const k in body) body[k].needsUpdate = true; inner.show(!hide); // 픽업은 가까운 쪽 적재함 옆벽만 바닥 위로 걷어 낸다
      if (hide) clip.push(new T.Plane(new T.Vector3(0, 0, -1), 0), new T.Plane(new T.Vector3(1, 0, 0), -(S.cabinX[0] - .03 - IN)), new T.Plane(new T.Vector3(0, -1, 0), -.003)); else clip.push(new T.Plane(new T.Vector3(0, 0, 1), 1e4)); return; }
    clip.length = 0; cut.children.slice().forEach(c => { c.geometry.dispose(); cut.remove(c); }); for (const k in body) body[k].needsUpdate = true;
    if (xB == null) { clip.push(new T.Plane(new T.Vector3(0, 0, 1), 1e4)); return; }
    clip.push(new T.Plane(new T.Vector3(0, 0, -1), full ? -9 : 0), new T.Plane(new T.Vector3(1, 0, 0), -(xB - LIP)), new T.Plane(new T.Vector3(0, -1, 0), yC - floor));
    const xI = xB + E; trace(0, xI, q => q[1] >= yC, full); trace(1, yC, q => q[0] <= xI, full); if (!full) trace(2, .0005, q => q[0] <= xI && q[1] >= yC && q[0] > hx);
  }
  // 도장 색과 질감. c는 '#rrggbb'이거나 { hex, metal 금속 입자, pearl 펄, matte 무광, flake 입자 세기(0~1) }. pearl을 적지 않으면 색 이름에 "펄"이 있는지로 정한다
  function setPaint(c) { const o = typeof c === 'object' && c ? c : { hex: c || '#f2f3f4' }, metal = !!o.metal, matte = !!o.matte, pearl = o.pearl === undefined ? !metal && /펄/.test(o.name || '') : !!o.pearl, fl = o.flake === undefined ? (metal ? .55 : pearl ? .3 : 0) : clamp(+o.flake || 0, 0, 1);
    for (const m of painted) { m.color.set(o.hex).convertSRGBToLinear(); m.metalness = metal ? .55 : pearl ? .18 : 0; m.roughness = matte ? .62 : metal ? .34 : pearl ? .36 : .46; m.clearcoat = matte ? 0 : 1; m.envMapIntensity = matte ? .8 : 1.1; if (m.userData.flake) m.userData.flake.value = fl * (matte ? .06 : .09); } return true; }
  for (const m of dispose) if (m.color && !painted.includes(m)) m.color.convertSRGBToLinear(); // 화면에서 보이는 색을 그대로 적기 위해
  setPaint(opt && opt.paint); setCut(null);
  return { root, gate, plan: p, surf: { zAt: (x, y) => F.zAt(x + E, y), yT: x => F.yT(x + E), belt: F.belt, well: F.zAt(S.axle[0], R + S.archR + .03) - .325 }, setCut, setPaint, M, clip: bed ? [] : clip, openGate(t) { gate.rotation.z = bed ? Math.PI / 2 * t : -(p.sedan ? 1.18 : 1.42) * t; }, dispose() { dispose.forEach(d => d.dispose()); root.traverse(o => o.geometry && o.geometry.dispose()); } };
}
g.CarShell = { build };
})(window);
