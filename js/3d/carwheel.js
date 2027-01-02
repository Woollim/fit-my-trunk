// 바퀴 한 개: 타이어, 테두리, 살, 가운데 캡과 너트, 브레이크. carshell.js가 부른다.
// 차마다 다른 값은 carshapes/<차id>.js의 wheel(또는 같은 키를 담은 wheelLook)에 있다. 로고는 넣지 않는다.
//   rim 테두리 반지름, width 타이어 폭, face 바깥면 위치, spokes 살 수, twin 둘씩 모은 살의 벌어짐 (기존 뜻 그대로)
//   style 살 모양: spoke(곧은 살, 기본) · y(Y자) · turbine(바람개비) · mesh(그물) · aero(접시형 에어로 캡)
//   finish 마감: silver(기본) · cut(두 색 절삭) · dark(건메탈) · black(유광 검정)
//   dish 오목한 정도 0~1, thick 살 굵기 배율, sweep 바람개비가 휘는 각(rad), fork Y자가 갈라지는 자리 0~1
//   nuts 휠 너트 수(0이면 가림), caliper 캘리퍼 색 '#rrggbb'
(function (g) {
const STYLE = ['spoke', 'y', 'turbine', 'mesh', 'aero'];
const FINISH = { // [앞면, 옆면과 안쪽]. 두 색 절삭은 앞면만 밝다
  silver: [{ color: 0xdfe3e8, roughness: .3, metalness: .75 }, { color: 0xaeb4bd, roughness: .38, metalness: .75 }],
  cut: [{ color: 0xeceff2, roughness: .2, metalness: .9 }, { color: 0x1b1d21, roughness: .36, metalness: .55 }],
  dark: [{ color: 0x555a63, roughness: .34, metalness: .8 }, { color: 0x2b2e34, roughness: .4, metalness: .7 }],
  black: [{ color: 0x16171a, roughness: .26, metalness: .6 }, { color: 0x0c0d0f, roughness: .4, metalness: .5 }] };
const num = (x, d, lo, hi) => (x = Number.isFinite(+x) && x !== null && x !== '' && x !== undefined ? +x : d, Math.min(hi, Math.max(lo, x)));

// 여러 도형을 재질 칸별로 한 도형에 모은다. parts: [도형, 행렬 또는 null, 재질 칸 번호 또는 도형의 group별 칸 번호 배열]
function join(T, parts) {
  const bin = [];
  for (const [ge, m, slot] of parts) {
    const q = ge.index ? ge.toNonIndexed() : ge.clone(); if (m) q.applyMatrix4(m);
    const P = q.attributes.position.array, N = q.attributes.normal.array, put = (s, a, n) => { const b = bin[s] || (bin[s] = { p: [], n: [] }); for (let i = a * 3; i < (a + n) * 3; i++) { b.p.push(P[i]); b.n.push(N[i]); } };
    if (Array.isArray(slot)) for (const gr of q.groups) put(slot[gr.materialIndex], gr.start, gr.count); else put(slot, 0, P.length / 3);
  }
  const out = new T.BufferGeometry(), p = [], n = []; let at = 0;
  bin.forEach((b, s) => { if (!b) return; out.addGroup(at, b.p.length / 3, s); at += b.p.length / 3; for (const x of b.p) p.push(x); for (const x of b.n) n.push(x); });
  out.setAttribute('position', new T.Float32BufferAttribute(p, 3)); out.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); return out;
}

function make(T, S, o) {
  const W = Object.assign({}, S.wheel, S.wheelLook), R = S.tyre, rr = W.rim, tw = W.width, h = tw / 2, { small, solid, rubber } = o;
  const style = STYLE.includes(W.style) ? W.style : 'spoke', fin = FINISH[W.finish] || FINISH.silver, N = Math.round(num(W.spokes, 10, 3, 24)), seg = small ? 32 : 48;
  const dish = num(W.dish, style === 'aero' ? .15 : .4, 0, 1), thick = num(W.thick, 1, .5, 1.8), sweep = num(W.sweep, .38, -.8, .8), fork = num(W.fork, style === 'mesh' ? .22 : .45, .1, .8);
  // 모서리가 서야 하는 점은 [r, z, 1]로 적는다. 같은 점을 두 번 넣으면 그 자리에서 빛이 꺾인다
  const lathe = (a, n) => o.lathe(a.flatMap(q => q[2] ? [q, q] : [q]), n), rot = a => new T.Matrix4().makeRotationZ(a), mov = (x, y, z) => new T.Matrix4().makeTranslation(x, y, z);
  const face = solid(Object.assign({ envMapIntensity: 1.5 }, fin[0])), side = solid(Object.assign({ envMapIntensity: 1.1 }, fin[1])), dark = solid({ color: 0x101215, roughness: .6, metalness: .3 }), barrel = solid({ color: 0x3b3e44, roughness: .5, metalness: .6 }), steel = solid({ color: 0x6d737b, roughness: .5, metalness: .85, envMapIntensity: .8 }), cal = solid({ color: W.caliper && /^#[0-9a-f]{6}$/i.test(W.caliper) ? W.caliper : 0x3d4147, roughness: .45, metalness: .4 }), nut = solid({ color: 0xc3c8cf, roughness: .25, metalness: .95, envMapIntensity: 1.4 });
  const MAT = [face, side, dark, steel, cal, nut, barrel];

  // 타이어: 접지면의 세로 홈, 둥근 어깨, 옆면의 띠 단차, 테두리를 감싸는 턱
  const sw = R - rr, half = [[R, 0]];
  for (const c of tw > .2 ? [.09 * tw, .29 * tw] : [.16 * tw]) half.push([R, c - .006], [R - .007, c - .0035], [R - .007, c + .0035], [R, c + .006]);
  half.push([R, h - .038], [R - .003, h - .024], [R - .010, h - .012], [R - .022, h - .004], [R - sw * .34, h], [R - sw * .42, h, 1], [R - sw * .44, h - .004, 1], [R - sw * .70, h - .004, 1], [R - sw * .71, h - .0005, 1], [rr + .020, h - .001], [rr + .013, h - .0005, 1], [rr + .006, h - .006], [rr - .004, h - .014]);
  const tread = half.findIndex(q => q[1] > h - .04), tyre = lathe([[rr - .004, -h + .014], [rr + .02, -h + .002], [R - .03, -h + .002], [R - .006, -h + .018]].concat(half.slice(1, tread + 1).reverse().map(q => [q[0], -q[1]]), half), small ? 32 : 40); // 안쪽 옆면은 보이지 않아 단순하게 둔다

  // 살의 앞면은 테두리에서 가운데로 갈수록 깊어진다(오목한 면)
  const rp = Math.max(.066, Math.min(.085, rr * .31)), r0 = rp - .008, r1 = rr - .008, zr = h - .021, D = .006 + dish * .05, zf = r => zr - D * Math.pow(Math.min(1, Math.max(0, 1 - (r - r0) / (r1 - r0))), 1.3);
  const n = small ? 4 : 6, P = (a, r) => new T.Vector2(r * Math.sin(a), r * Math.cos(a)), rt = t => r0 + (r1 - r0) * t, lerp = (a, b, t) => a + (b - a) * t;
  // 앞면의 법선은 오목한 곡면에서 바로 구해 삼각형 자국 없이 매끈하게 비치게 한다
  const bend = (ge, depth, back) => { ge.translate(0, 0, -depth); const q = ge.attributes.position, nq = ge.attributes.normal; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), r = Math.hypot(x, y) || 1e-6; q.setZ(i, q.getZ(i) + zf(r) - (back || 0)); if (nq.getZ(i) > .9) { const sl = (zf(r + .002) - zf(r - .002)) / .004, k = 1 / Math.hypot(sl, 1); nq.setXYZ(i, -sl * x / r * k, -sl * y / r * k, k); } } return ge; };
  const extrude = (sh, d, back) => bend(new T.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelSize: .0025, bevelThickness: .004, bevelSegments: 1, curveSegments: 4 }), d + .004, back);
  const parts = [], arcR = 2 * Math.PI * r1 / N, arc0 = 2 * Math.PI * r0 / N;
  if (W.art) { // 사진에서 옮긴 휠 모양 한 조각(o = 살, h = 구멍, 테두리 반지름의 1/1000, n = 돌려 붙이는 수). 있으면 style보다 먼저 쓴다
    const pts = q => { const v = []; for (let i = 0; i < q.length; i += 2) v.push(new T.Vector2(q[i] * rr / 1e3, q[i + 1] * rr / 1e3)); return v; }, hole = (W.art.h || []).map(pts), has = (Q, q) => { let c = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) if (Q[i].y > q.y !== Q[j].y > q.y && q.x < (Q[j].x - Q[i].x) * (q.y - Q[i].y) / (Q[j].y - Q[i].y) + Q[i].x) c = !c; return c; };
    const ge = extrude(W.art.o.map(q => { const Q = pts(q), sh = new T.Shape(Q); sh.holes = hole.filter(hh => has(Q, hh[0])).map(hh => new T.Path(hh)); return sh; }), .016);
    for (let k = 0; k < W.art.n; k++) parts.push([ge, rot(k * Math.PI * 2 / W.art.n), [0, 1]]);
  } else if (style === 'aero') { // 접시형 캡: 통판에 길쭉한 창만 뚫는다
    const sh = new T.Shape(), c = small ? 32 : 56; for (let i = 0; i < c; i++) { const q = P(i / c * 2 * Math.PI, r1); i ? sh.lineTo(q.x, q.y) : sh.moveTo(q.x, q.y); } sh.closePath();
    const hole = pts => { const p = new T.Path(); pts.forEach((q, i) => i ? p.lineTo(q.x, q.y) : p.moveTo(q.x, q.y)); p.closePath(); sh.holes.push(p); };
    hole(Array.from({ length: 16 }, (_, i) => P(-i / 16 * 2 * Math.PI, r0 - .01)));
    const ra = lerp(r0, r1, .5), rb = lerp(r0, r1, .9), wa = Math.PI / N * .5 * Math.min(1.4, 1 / thick);
    for (let k = 0; k < N; k++) { const a = (k + .5) * 2 * Math.PI / N, tw_ = r => sweep * .6 * (r - ra) / (rb - ra), pts = []; for (let i = 0; i <= 3; i++) { const r = lerp(ra, rb, i / 3); pts.push(P(a + tw_(r) + wa * (.55 + .45 * i / 3), r)); } for (let i = 3; i >= 0; i--) { const r = lerp(ra, rb, i / 3); pts.push(P(a + tw_(r) - wa * (.55 + .45 * i / 3), r)); } hole(pts); }
    parts.push([extrude(sh, .012), null, [0, 1]]);
  } else {
    const one = thick => { const sh = new T.Shape(), L = [], Rr = []; // 살 하나의 왼쪽과 오른쪽 가장자리를 (각도, 반지름)으로 만든다
    if (style === 'y' || style === 'mesh') {
      const tf = fork, ws = arc0 * (style === 'mesh' ? .5 : .6) * thick, wa = arcR * (style === 'mesh' ? .13 : .17) * thick, spread = Math.PI / N * (style === 'mesh' ? 1 : .62), ar = (t, s) => { const r = rt(t), u = Math.max(0, (t - tf) / (1 - tf)); return P(s * (lerp(ws / 2 / r, spread + wa / 2 / r, u) ), r); };
      const inn = []; for (let i = 0; i <= n; i++) { const t = i / n; L.push(ar(t, -1)); Rr.push(ar(t, 1)); }
      const ta = Math.min(.9, tf + (1 - tf) * .22); for (let i = 0; i <= n; i++) { const t = lerp(1, ta, i / n), r = rt(t), u = (t - ta) / (1 - ta); inn.push(P(-Math.max(0, lerp(0, spread - wa / 2 / r, u)), r)); } for (let i = n - 1; i >= 0; i--) { const t = lerp(1, ta, i / n), r = rt(t), u = (t - ta) / (1 - ta); inn.push(P(Math.max(0, lerp(0, spread - wa / 2 / r, u)), r)); }
      [...L, ...inn, ...Rr.reverse()].forEach((q, i) => i ? sh.lineTo(q.x, q.y) : sh.moveTo(q.x, q.y));
    } else {
      const tur = style === 'turbine', fill = (W.twin ? .2 : tur ? .42 : .3) * thick, wh = Math.min(.05, arc0 * (W.twin ? .42 : .62)) * thick, wr = arcR * fill;
      for (let i = 0; i <= n; i++) { const t = i / n, r = rt(t), c = tur ? sweep * Math.pow(t, 1.5) : 0, w = lerp(wh, wr, Math.pow(t, 1.6)) + wr * .3 * Math.pow(Math.max(0, (t - .78) / .22), 2); L.push(P(c - w / 2 / r * (tur ? 1.25 : 1), r)); Rr.push(P(c + w / 2 / r * (tur ? .75 : 1), r)); }
      [...L, ...Rr.reverse()].forEach((q, i) => i ? sh.lineTo(q.x, q.y) : sh.moveTo(q.x, q.y));
    }
    sh.closePath(); return sh; };
    // 두 색 절삭은 어두운 살 위에 조금 좁은 밝은 면을 얹는다
    const dp = style === 'mesh' ? .018 : .026, two = W.finish === 'cut', sp = two ? extrude(one(thick * .7), .008) : extrude(one(thick), dp), under = two && extrude(one(thick), dp - .006, .006), twin = W.twin && style !== 'y' && style !== 'mesh';
    for (let k = 0; k < N; k++) for (const [ge, sl] of two ? [[sp, [0, 1]], [under, [1, 1]]] : [[sp, [0, 1]]]) parts.push([ge, rot(-(twin ? ((k >> 1) + (k & 1 ? W.twin : -W.twin)) * Math.PI * 4 / N : (k + .5) * Math.PI * 2 / N)), sl]);
  }

  // 테두리 턱과 안쪽 통, 가운데 판과 캡(무늬 없음)
  const z0 = zf(rp) + (style === 'aero' ? .006 : .0015), cs = Math.min(1, (rp - .038) / .037); // 작은 휠은 캡을 줄여 너트 자리를 남긴다
  parts.push([lathe([[rr + .008, h - .012], [rr + .005, h - .004, 1], [rr - .005, h - .003], [rr - .011, h - .008, 1], [rr - .014, h - .024]], seg), null, 0]);
  parts.push([lathe([[rr - .014, h - .024], [rr - .024, h - .06], [rr - .03, 0], [rr - .022, -h + .01]], small ? 24 : 36), null, 6]);
  parts.push([lathe([[rp + .016, z0 - .034], [rp + .004, z0 - .004], [rp, z0, 1], [.037 * cs, z0, 1], [.035 * cs, z0 - .004, 1], [.032 * cs, z0 - .004, 1], [.030 * cs, z0 + .003], [.018 * cs, z0 + .006], [0, z0 + .007]], small ? 20 : 32), null, 0]);
  const nn = Math.round(num(W.nuts, style === 'aero' ? 0 : rr < .2 ? 4 : 5, 0, 8)), rn = rp - .022; // 에어로 캡은 적어 준 때만 너트를 보인다
  if (nn) { const hex = new T.CylinderGeometry(.0085, .0098, .014, 6).rotateX(Math.PI / 2), seat = new T.CircleGeometry(.0145, small ? 10 : 16); for (let k = 0; k < nn; k++) { const a = k / nn * 2 * Math.PI, x = rn * Math.sin(a), y = rn * Math.cos(a); parts.push([seat, mov(x, y, z0 + .0006), 2], [hex, mov(x, y, z0 + .006), 5]); } }

  // 살 사이로 비치는 브레이크 디스크와 캘리퍼
  const rd = Math.min(rr - .052, rr * .82), rh = Math.min(rd * .55, rp + .012), zc = zf(rd) - .036, zd = Math.min(zf(r0) - .052, zc - .034);
  parts.push([lathe([[rd, zd - .024], [rd, zd, 1], [rd - .004, zd + .001, 1], [rh + .004, zd + .001, 1], [rh, zd + .004], [rh, zd + .03, 1], [0, zd + .03]], small ? 24 : 40), null, 3]);
  parts.push([lathe([[rr - .03, zd - .03], [0, zd - .03]], 24), null, 2]); // 디스크 뒤는 어둡게 막는다
  { const sh = new T.Shape(), a0 = -.42, a1 = .42, m = small ? 5 : 8, pts = []; for (let i = 0; i <= m; i++) pts.push(P(lerp(a0, a1, i / m), rd + .02)); for (let i = m; i >= 0; i--) pts.push(P(lerp(a0, a1, i / m), rd * .66)); pts.forEach((q, i) => i ? sh.lineTo(q.x, q.y) : sh.moveTo(q.x, q.y)); sh.closePath();
    const d = Math.max(.02, zc - (zd - .01)), ge = new T.ExtrudeGeometry(sh, { depth: d - .006, bevelEnabled: true, bevelSize: .004, bevelThickness: .003, bevelSegments: 1 }); ge.translate(0, 0, zd - .01 + .003);
    parts.push([ge, rot(num(W.caliperAt, 1.15, -4, 4)), 4]); }

  const all = join(T, parts);
  return () => { // 가운데가 원점이고 바깥쪽이 +z다
    const w = new T.Group(), t = new T.Mesh(tyre, rubber); t.castShadow = true; w.add(t, new T.Mesh(all, MAT)); return w; };
}
g.CarWheel = { make, STYLE, FINISH: Object.keys(FINISH) };
})(typeof window !== 'undefined' ? window : globalThis);
