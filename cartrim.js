// 손잡이, 와이퍼, 안테나, 배기구, 옆면 캐릭터 라인 같은 장식을 차체 위에 얹는다. carshell.js가 부른다. 판정과 무관한 화면용이다
// 차마다의 값은 carshapes/<차id>.js의 trim 키에 둔다. 없으면 이미 있는 값(손잡이 이음선, 유리 도형, 어깨선)에서 자리를 찾아 기본 모양을 그린다
// 단위 m, 좌표는 carform.js와 같다. +Z가 조수석 쪽(차의 오른쪽)이다
(function (g) {
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t, smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mad = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const NL = 3, NP = 12; // 캐릭터 라인은 세 줄까지, 한 줄은 점 12개로 다시 나눈다

// 옆면 캐릭터 라인: 도장 셰이더에서 선 위아래의 법선을 꺾어 빛이 접히게 한다. 표면 삼각형은 그대로다
const VERT = 'vTrimP = position; vTrimUp = normalize(normalMatrix * vec3(0., 1., 0.)); vTrimS = abs(normal.z);';
const FRAG = `{ float ta = 0.;
  for (int l = 0; l < ${NL}; l++) { vec4 q = uTrimK[l]; vec3 e = uTrimE[l]; if (q.x == 0. || vTrimP.x <= e.x || vTrimP.x >= e.y) continue;
    for (int i = 0; i < ${NP - 1}; i++) { vec2 A = uTrimL[l * ${NP} + i], B = uTrimL[l * ${NP} + i + 1]; if (B.x <= A.x || vTrimP.x < A.x || vTrimP.x > B.x) continue;
      float s = (B.y - A.y) / (B.x - A.x), d = (vTrimP.y - mix(A.y, B.y, (vTrimP.x - A.x) / (B.x - A.x))) / sqrt(1. + s * s), aa = fwidth(vTrimP.y) * 1.2 + .0008;
      ta += q.x * smoothstep(0., e.z, vTrimP.x - e.x) * smoothstep(0., e.z, e.y - vTrimP.x) * mix(-q.w * exp(min(d, 0.) / q.z), exp(-max(d, 0.) / q.y), smoothstep(-aa, aa, d)); break; } }
  normal = normalize(normal + vTrimUp * ta * smoothstep(.35, .7, vTrimS)); geometryNormal = normal; }`;
function crease(T, mats, lines) {
  const L = [], K = [], E = [];
  for (let l = 0; l < NL; l++) { const o = lines[l], P = o && o.at.slice().sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < NP; i++) { if (!o) { L.push(new T.Vector2()); continue; } const x = lerp(P[0][0], P[P.length - 1][0], i / (NP - 1)); let k = 0; while (k < P.length - 2 && x > P[k + 1][0]) k++; // 점 사이는 부드러운 곡선으로 잇는다
      const a = P[Math.max(0, k - 1)], b = P[k], c = P[k + 1], d = P[Math.min(P.length - 1, k + 2)], t = clamp((x - b[0]) / (c[0] - b[0] || 1), 0, 1), m0 = (c[1] - a[1]) / (c[0] - a[0] || 1) * (c[0] - b[0]), m1 = (d[1] - b[1]) / (d[0] - b[0] || 1) * (c[0] - b[0]), t2 = t * t, t3 = t2 * t;
      L.push(new T.Vector2(x, (2 * t3 - 3 * t2 + 1) * b[1] + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * c[1] + (t3 - t2) * m1)); }
    K.push(o ? new T.Vector4(o.k == null ? .2 : o.k, o.up || .05, o.down || .08, o.under == null ? .7 : o.under) : new T.Vector4());
    E.push(o ? new T.Vector3(P[0][0], P[P.length - 1][0], o.fade == null ? .2 : o.fade) : new T.Vector3()); }
  for (const m of mats) { const before = m.onBeforeCompile; m.onBeforeCompile = function (sh, r) { if (before) before.call(this, sh, r); if (!sh.fragmentShader.includes('#include <normal_fragment_begin>')) return;
    Object.assign(sh.uniforms, { uTrimL: { value: L }, uTrimK: { value: K }, uTrimE: { value: E } });
    sh.vertexShader = 'varying vec3 vTrimP; varying vec3 vTrimUp; varying float vTrimS;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VERT);
    sh.fragmentShader = `varying vec3 vTrimP; varying vec3 vTrimUp; varying float vTrimS; uniform vec2 uTrimL[${NL * NP}]; uniform vec4 uTrimK[${NL}]; uniform vec3 uTrimE[${NL}];\n` + sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n' + FRAG); }; m.needsUpdate = true; }
}

// 고리(점 배열)를 차례로 이어 겉면을 만든다. shut이면 고리가 닫힌 것이고, cap이면 양 끝을 막는다
function loft(T, rings, shut, cap) {
  const n = rings[0].length, V = [], I = []; for (const r of rings) for (const p of r) V.push(...p);
  for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < (shut ? n : n - 1); j++) { const a = i * n + j, b = i * n + (j + 1) % n, c = a + n, d = b + n; I.push(a, c, b, b, c, d); }
  if (cap) for (const [i, f] of [[0, 0], [rings.length - 1, 1]]) { const o = V.length / 3, r = rings[i], m = [0, 1, 2].map(k => r.reduce((s, p) => s + p[k], 0) / n); V.push(...m); for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n; f ? I.push(o, a, b) : I.push(o, b, a); } }
  const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(V, 3)); q.setIndex(I); q.computeVertexNormals(); return q;
}
// 길(점과 그 자리의 바깥 방향)을 따라 단면 [옆, 바깥]을 끌고 간다. size(i)는 자리마다의 배율
function sweep(T, P, N, prof, size) {
  const rings = P.map((p, i) => { const t = unit(sub(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)])), b = unit(cross(t, N[i])), n = unit(cross(b, t)), s = size ? size(i) : 1; return prof.map(q => mad(mad(p, b, q[0] * s), n, q[1] * s)); });
  return loft(T, rings, true, true);
}

function build(T, c) { /* c: carshell.js의 ctx */
  const { S, F, root, gate, body, door, solid, M, small } = c, O = S.trim || {}, [hx, hy] = c.hinge, tmp = [0, 0, 0];
  const std = o => M(o, T.MeshStandardMaterial); // 차체와 함께 잘리는 재질. 트렁크 문에 붙는 것은 solid를 쓴다
  const put = (ge, m, z, grp) => { const q = new T.Mesh(ge, m); q.scale.z = z || 1; (grp || root).add(q); return q; };
  const side = (x, y) => { const z = F.zAt(x, y); F.grad(x, y, z, tmp); return { p: [x, y, z], n: tmp.slice() }; }; // 옆면의 한 점과 바깥 방향
  const drop = (x, z) => { const a = Math.abs(z), p = F.cast([x, 3, a], [0, -1, 0], 3.5); if (!p) return null; F.grad(p[0], p[1], p[2], tmp); return { p: [p[0], p[1], z], n: [tmp[0], tmp[1], z < 0 ? -tmp[2] : tmp[2]] }; }; // 위에서 내려다본 자리의 표면
  const rear = (y, z) => { const a = Math.abs(z), p = F.cast([-1.5, y, a], [1, 0, 0], 4); if (!p) return null; F.grad(p[0], p[1], p[2], tmp); return { p: [p[0], p[1], z], n: [tmp[0], tmp[1], z < 0 ? -tmp[2] : tmp[2]] }; }; // 뒤에서 본 자리의 표면
  // 앞유리와 뒷유리 도형. 투명한 안쪽(glass)이 있으면 그것을, 없으면 검은 띠까지 포함한 바깥(tint)을 쓴다
  const pane = front => { const P = S.parts.filter(k => k.at && (k.name === 'glass' || k.name === 'tint') && k.from !== 'side').filter(k => { const x = k.at.reduce((s, p) => s + p[0], 0) / k.at.length; return front ? x > S.length * .5 : x < S.length * .42; }); return P.find(k => k.name === 'glass') || P[0]; };
  const dark = std({ color: 0x0c0d0f, roughness: .6 }), finish = (k, set) => k === 'chrome' ? set.chrome : k === 'black' ? set.trim : set.paint;

  // 캐릭터 라인. 값이 없으면 어깨선(옆면이 안으로 눕기 시작하는 높이)을 따라 약하게 한 줄 넣는다
  { let lines = O.lines; if (!lines && S.shoulder) { const f = g.CarForm.table(S.shoulder, S.soft && S.soft.shoulder || .06), a = S.axle[0] - S.archR * .5, b = S.axle[1] + S.archR * .5; lines = [{ at: Array.from({ length: NP }, (_, i) => { const x = lerp(a, b, i / (NP - 1)); return [x, f(x)]; }), k: .3, up: .04, down: .07, under: .6, fade: .35 }]; }
    lines = (lines || []).filter(o => o && o.at && o.at.length > 1).slice(0, NL); if (lines.length) crease(T, [body.paint, door.paint], lines); }

  // 문 손잡이. 자리는 trim.handle.at, 없으면 사진에서 옮긴 손잡이 테두리(옆면의 닫힌 이음선)에서 얻는다
  { const H = O.handle || {}, type = H.type || 'bar', spots = []; // [가운데 x, y, 길이, 높이, 기울기]
    if (H.at) for (const a of H.at) spots.push([a[0], a[1], a[2] || .2, a[3] || .045, (a[4] || 0) * Math.PI / 180]);
    else for (const k of S.parts) { const s = k.seam; if (!s || k.from !== 'side' || s.length < 4 || Math.hypot(s[0][0] - s[s.length - 1][0], s[0][1] - s[s.length - 1][1]) > .01) continue;
      let far = 0, A, B; for (const p of s) for (const q of s) { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d > far) { far = d; A = p[0] < q[0] ? p : q; B = A === p ? q : p; } }
      const t = Math.atan2(B[1] - A[1], B[0] - A[0]), u = [-Math.sin(t), Math.cos(t)], e = s.map(p => (p[0] - A[0]) * u[0] + (p[1] - A[1]) * u[1]), h = Math.max(...e) - Math.min(...e), m = (Math.max(...e) + Math.min(...e)) / 2;
      if (far > .12 && far < .42 && h < .095 && Math.abs(t) < .5) spots.push([(A[0] + B[0]) / 2 + u[0] * m, (A[1] + B[1]) / 2 + u[1] * m, far, h, t]); }
    if (type !== 'none' && spots.length) { const n = small ? 8 : 14, ring = small ? 8 : 12, cup = std({ color: 0x3a3e46, roughness: .7, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), skin = finish(H.finish, body);
      for (const [x, y, len, hgt, t] of spots) { const ax = [Math.cos(t), Math.sin(t)], up = [-ax[1], ax[0]], at = (u, v) => side(x + ax[0] * u + up[0] * v, y + ax[1] * u + up[1] * v);
        const flush = type === 'flush', L = len * (flush ? .47 : .45), hh = hgt * (flush ? .40 : .24), out = flush ? .0035 : .021, rings = [];
        for (let i = 0; i <= n; i++) { const u = -1 + 2 * i / n, e = Math.pow(1 - Math.pow(Math.abs(u), flush ? 8 : 4), flush ? .5 : .6), q = at(u * L, 0), b = unit(cross(q.n, [ax[0], ax[1], 0])), r = [];
          // 잡는 막대는 가운데가 떠 있고 양 끝이 차체로 들어간다. 매립형은 얇은 판이다
          for (let j = 0; j < ring; j++) { const a = j / ring * 2 * Math.PI, cz = Math.cos(a), sz = Math.sin(a), w = hh * (.55 + .45 * e) * Math.sign(cz) * Math.pow(Math.abs(cz), .6), o = flush ? (sz > 0 ? out * e : -.002) : out * e * (.62 + .38 * sz) - .003 * (1 - e) - (sz < 0 ? .004 * (1 - e) : 0); r.push(mad(mad(q.p, b, w), q.n, o)); }
          rings.push(r); }
        const bar = loft(T, rings, true, true);
        // 막대 뒤의 오목한 자리는 어두운 판으로 나타낸다
        let bowl = null; if (!flush) { const V = [], I = [], m = 16, o = at(0, 0); V.push(...mad(o.p, o.n, .001)); for (let j = 0; j < m; j++) { const a = j / m * 2 * Math.PI, cz = Math.cos(a), sz = Math.sin(a), q = at(len * .47 * Math.sign(cz) * Math.pow(Math.abs(cz), .45), hgt * .36 * Math.sign(sz) * Math.pow(Math.abs(sz), .6)); V.push(...mad(q.p, q.n, .001)); I.push(0, 1 + (j + 1) % m, 1 + j); } bowl = new T.BufferGeometry(); bowl.setAttribute('position', new T.Float32BufferAttribute(V, 3)); bowl.setIndex(I); bowl.computeVertexNormals(); }
        for (const z of [1, -1]) { put(bar, skin, z); if (bowl) put(bowl, cup, z); } } } }

  // 앞 와이퍼: 운전석 쪽에 축이 있고 날이 조수석 쪽으로 눕는다
  { const W = O.wiper || {}, G = pane(true);
    if (W.front !== 'none' && G) { const Q = G.at, zm = Math.max(...Q.map(p => p[2])), back = G.name === 'tint' ? -.04 : 0;
      const xf = z => { let m = -1e9; z = clamp(Math.abs(z), 0, zm - .001); for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) { const a = Q[j], b = Q[i]; if (a[2] === b[2] || z < Math.min(a[2], b[2]) || z > Math.max(a[2], b[2])) continue; m = Math.max(m, lerp(a[0], b[0], (z - a[2]) / (b[2] - a[2]))); } return m + back; }; // 유리 앞끝(아래쪽 가장자리)
      const hw = zm * .9, len = W.len || [Math.min(.65, hw * .98), Math.min(.48, hw * .78)], rub = std({ color: 0x0a0b0c, roughness: .8 }), n = small ? 6 : 10;
      const blade = [[-.007, .003], [-.009, .011], [-.002, .021], [.006, .014], [.007, .003]], arm = [[-.007, .0], [-.007, .007], [.007, .007], [.007, 0]];
      for (const [z0, l] of [[-hw, len[0]], [.03, len[1]]]) { const P = [], N = []; for (let i = 0; i <= n; i++) { const z = z0 + .05 + l * i / n, q = drop(xf(z) + .004, z); if (q) { P.push(q.p); N.push(q.n); } } if (P.length < 3) continue;
        put(sweep(T, P, N, blade, i => .75 + .25 * Math.sin(Math.PI * i / (P.length - 1))), rub);
        const piv = drop(xf(z0) + .05, z0) || drop(xf(z0) + .02, z0), k = Math.round((P.length - 1) * .45); if (!piv) continue;
        const a = mad(piv.p, piv.n, .012), b = mad(P[k], N[k], .024), mid = mad([lerp(a[0], b[0], .5), lerp(a[1], b[1], .5), lerp(a[2], b[2], .5)], N[k], .012);
        put(sweep(T, [a, mid, b, mad(P[k], N[k], .018)], [piv.n, N[k], N[k], N[k]], arm, i => 1.25 - .15 * i), dark);
        const cap = put(new T.CylinderGeometry(.013, .016, .016, small ? 10 : 16), dark); cap.position.set(...mad(piv.p, piv.n, .008)); cap.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(...piv.n)); } }
    // 뒤 와이퍼: 뒷유리가 서 있는 차만. 유리 아래 가운데에 축이 있고 날이 옆으로 눕는다
    const R = pane(false), mode = W.rear || (S.back ? 'low' : 'none');
    if (mode === 'low' && R) { const low = R.at.filter(p => p[2] < .2), yb = Math.min(...(low.length ? low : R.at).map(p => p[1])) + (R.name === 'tint' ? .03 : 0), zm = Math.max(...R.at.map(p => p[2])), l = Math.min(.34, zm * .62), P = [], N = [], n = small ? 4 : 6, rub = solid({ color: 0x0a0b0c, roughness: .8 }), blk = solid({ color: 0x0c0d0f, roughness: .6 }), gg = new T.Group(); gg.position.set(-hx, -hy, 0); gate.add(gg);
      for (let i = 0; i <= n; i++) { const q = rear(yb + .03 + .012 * i / n, .05 + l * i / n); if (q) { P.push(q.p); N.push(q.n); } }
      const piv = rear(yb - .02, 0);
      if (P.length > 2 && piv) { put(sweep(T, P, N, [[-.006, .003], [-.007, .010], [0, .018], [.007, .010], [.006, .003]]), rub, 1, gg); const k = P.length >> 1, a = mad(piv.p, piv.n, .016), b = mad(P[k], N[k], .022);
        put(sweep(T, [a, [lerp(a[0], b[0], .5), lerp(a[1], b[1], .5), lerp(a[2], b[2], .5)].map((v, i) => v + N[k][i] * .008), b, mad(P[k], N[k], .016)], [piv.n, N[k], N[k], N[k]], [[-.008, 0], [-.008, .008], [.008, .008], [.008, 0]], i => 1.3 - .17 * i), blk, 1, gg);
        const cap = put(new T.CylinderGeometry(.017, .021, .022, small ? 10 : 16), blk, 1, gg); cap.position.set(...mad(piv.p, piv.n, .011)); cap.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(...piv.n)); } } }

  // 지붕 안테나: 샤크핀(기본) 또는 짧은 막대. 뒷유리 위끝 바로 앞, 트렁크 문 경첩보다 앞에 둔다
  { const A = O.antenna || {}, type = A.type || 'fin', R = pane(false);
    if (type !== 'none') { let x0 = A.x; if (x0 == null) { const top = R ? R.at.filter(p => p[2] < .25) : []; x0 = top.length ? Math.max(...top.map(p => p[0])) + .07 : null; if (x0 == null) { const peak = Math.max(...S.roof.map(p => p[1])); x0 = 0; while (x0 < S.length / 2 && F.yT(x0) < peak - .04) x0 += .02; x0 += .1; } if (S.back) x0 = Math.max(x0, hx + .09); }
      const skin = finish(A.color === 'paint' || !A.color ? 'paint' : 'black', body);
      if (type === 'pole') { const q = put(new T.CylinderGeometry(.0025, .004, .28, 6), dark), b = put(new T.CylinderGeometry(.014, .02, .018, 12), dark), y = F.yT(x0); q.position.set(x0 - .05, y + .13, 0); q.rotation.z = .38; b.position.set(x0, y + .005, 0); }
      else { const len = A.len || .19, hgt = A.h || .064, n = small ? 8 : 14, m = small ? 7 : 11, rings = [];
        for (let i = 0; i <= n; i++) { const s = i / n, x = x0 + s * len, y = F.yT(x) - .004, h = hgt * smooth(s / .2) * Math.pow(1 - s, .8) * 1.28 + .004 * Math.sin(Math.PI * s), w = .027 * Math.sqrt(Math.sin(Math.PI * clamp(.05 + .95 * s, 0, 1))) * (.65 + .35 * s), r = [];
          for (let j = 0; j <= m; j++) { const a = Math.PI * j / m, cz = Math.cos(a); r.push([x - .012 * Math.sin(a) * (1 - s), y + h * Math.pow(Math.sin(a), .75), w * Math.sign(cz) * Math.pow(Math.abs(cz), .8)]); } rings.push(r); }
        put(loft(T, rings, false, false), skin).castShadow = true; } } }

  // 사이드미러 방향지시등: 거울 집 앞면을 감싸는 얇은 띠
  if (O.mirrorLamp !== false && S.mirror) { const P = [], e = u => Math.sign(u) * Math.pow(Math.abs(u), .72), sy = -.1, cr = Math.sqrt(1 - sy * sy); for (let i = 0; i <= 10; i++) { const a = (12 + 70 * i / 10) * Math.PI / 180, z = e(Math.sin(a) * cr), y = e(sy); P.push(new T.Vector3((Math.cos(a) * cr * .150 - z * .015) * 1.015, y * .055 * (1 - .15 * z) * 1.015, z * .115 * 1.015)); }
    const ge = new T.TubeGeometry(new T.CatmullRomCurve3(P), small ? 8 : 14, .0045, 5), m = solid({ color: 0xf0a23a, roughness: .2, metalness: .1, emissive: 0x3a1c00 });
    for (const z of [1, -1]) { const w = new T.Group(); w.position.set(S.mirror[0], S.mirror[1], z * S.mirror[2]); w.scale.set(S.mirror[3] ? .7 : 1, S.mirror[3] || 1, z * (S.mirror[4] || 1)); /* carshell.js의 거울과 같은 배율 */ w.add(new T.Mesh(ge, m)); root.add(w); } }

  // 번호판 테두리: 빈 판 뒤에 조금 큰 검은 판을 대고 나사 머리 두 개를 얹는다. 자리는 carshell.js의 번호판과 같게 잰다
  if (O.plateFrame !== false && S.plate) { const ge = new T.BoxGeometry(.012, .124, .534), bolt = new T.CylinderGeometry(.006, .006, .004, 8).rotateZ(Math.PI / 2), hit = (y, d) => { const q = F.cast([d < 0 ? 6 : -1.5, y, 0], [d, 0, 0], 4); return q ? q[0] : null; };
    for (const [y, d, onGate] of [[S.plate.rear, 1, S.plate.rear >= S.lid.from], [S.plate.front, -1, false]]) { if (!y) continue; const a = hit(y - .05, d), b = hit(y + .05, d), m = hit(y, d); if (a == null || b == null || m == null) continue;
      const w = new T.Group(), mat = onGate ? solid : std, fr = new T.Mesh(ge, mat({ color: 0x101215, roughness: .5 })); w.position.set((d > 0 ? Math.min : Math.max)((a + b) / 2, m) - d * .009, y, 0); w.rotation.z = Math.atan((a - b) / .1); fr.position.x = d * .004; w.add(fr);
      const bm = mat({ color: 0x8e949c, roughness: .4, metalness: .6 }); for (const z of [.17, -.17]) { const q = new T.Mesh(bolt, bm); q.position.set(-d * .007, .03, z); w.add(q); }
      if (onGate) { w.position.x -= hx; w.position.y -= hy; gate.add(w); } else root.add(w); } }

  // 주유구(또는 충전구) 덮개: 값이 있을 때만 그린다. 한쪽에만 있다
  if (O.fuel && O.fuel.at) { const f = O.fuel, [x, y] = f.at, r = (f.size || .15) / 2, k = f.shape === 'round' ? 2 : 5, n = small ? 20 : 32, V = [], I = [], w = .0022;
    for (let i = 0; i <= n; i++) { const a = i / n * 2 * Math.PI, cz = Math.cos(a), sz = Math.sin(a), e = 2 / k, u = [r * Math.sign(cz) * Math.pow(Math.abs(cz), e), r * Math.sign(sz) * Math.pow(Math.abs(sz), e)], l = Math.hypot(...u) || 1;
      for (const s of [1 + w / l, 1 - w / l]) { const q = side(x + u[0] * s, y + u[1] * s); V.push(...mad(q.p, q.n, .0012)); } if (i) { const o = i * 2; I.push(o - 2, o - 1, o, o, o - 1, o + 1); } }
    const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(V, 3)); ge.setIndex(I); ge.computeVertexNormals(); put(ge, body.seam, f.side === 'r' ? 1 : -1); }

  // 배기구: 값이 있을 때만 그린다. [가운데에서 옆으로 z, 높이 y, 폭, 높이(없으면 둥근 관)]
  if (O.exhaust) { const chrome = std({ color: 0xcfd4da, roughness: .2, metalness: 1, side: T.DoubleSide }), hole = std({ color: 0x050506, roughness: 1 });
    for (const [z, y, wd, ht] of O.exhaust) { const q = rear(y, z); if (!q) continue; const rw = (wd || .07) / 2, rh = (ht || wd || .07) / 2, k = ht ? 4 : 2, n = small ? 12 : 20, ring = d => Array.from({ length: n }, (_, j) => { const a = j / n * 2 * Math.PI, cz = Math.cos(a), sz = Math.sin(a); return [q.p[0] + d, y + rh * Math.sign(sz) * Math.pow(Math.abs(sz), 2 / k), z + rw * Math.sign(cz) * Math.pow(Math.abs(cz), 2 / k)]; });
      put(loft(T, [ring(.05), ring(-.012)], true, false), chrome); const inner = ring(.03).map(p => [p[0], y + (p[1] - y) * .9, z + (p[2] - z) * .9]); put(loft(T, [inner, inner], true, true), hole); } }
  // 뒷문에 다는 예비 바퀴: 값이 있을 때만 그린다. { y: 가운데 높이, z: 가운데에서 옆으로, r: 반지름, w: 두께 }
  if (O.spare) { const sp = O.spare, z = sp.z || 0, r = sp.r || .36, wd = sp.w || .2, q = rear(sp.y, z);
    if (q) { const n = small ? 24 : 40, cyl = (rr, d) => new T.CylinderGeometry(rr, rr, d, n).rotateZ(Math.PI / 2), x = q.p[0] - wd / 2 + .03, w = new T.Group();
      for (const [ge, m, dx] of [[cyl(r, wd), solid({ color: 0x0a0b0c, roughness: .9 }), 0], [cyl(r * .87, wd), door.paint, -.012], [cyl(r * .93, .012), solid({ color: 0xcfd4da, roughness: .2, metalness: 1 }), -wd / 2 - .002], [cyl(r * .13, .01), solid({ color: 0x0d0f12, roughness: .5 }), -wd / 2 - .016]]) { const c = new T.Mesh(ge, m); c.position.set(x + dx - hx, sp.y - hy, z); w.add(c); }
      gate.add(w); } }
}
g.CarTrim = { build };
})(window);
