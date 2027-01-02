// 램프 속 구조와 그릴 무늬를 차체 위에 얹는다. carshell.js가 부른다. 판정과 무관한 화면용이다
// 자리는 carshapes/<차id>.js의 parts가 잘라 둔 표면 조각(lamp, lens, lit, tail, glow, red, black)에서 얻는다.
// 차마다 다른 값은 같은 파일의 grille, headlamp, taillamp에 있고, 없으면 아래 기본값으로 그린다. 단위 m
(function (g) {
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// ---- 무늬 그림. 밝은 곳이 튀어나온 살이고 어두운 곳이 구멍이다. 한 장을 색과 요철에 함께 쓴다
const TONE = { black: ['#040506', '#23272e', '#4b525d'], dark: ['#040506', '#15181c', '#2a2e35'], chrome: ['#07080a', '#8d95a0', '#f1f3f6'], red: ['#620a0e', '#780c12', '#8e1519'], prism: ['#6a0a10', '#8c0f16', '#b2242a'], amber: ['#6a3a05', '#c98212', '#ffd27a'], clear: ['#6d747e', '#b9c0ca', '#ffffff'] };
const TILE = { // [한 칸의 가로, 세로, 그리는 함수(x, 살 그리기)]
  mesh: [1, 1, (x, line) => { for (let k = -1; k <= 2; k++) { line([[-1, k - 1], [2, k + 2]], .13); line([[-1, k + 1], [2, k - 2]], .13); } }],
  hex: [3, Math.sqrt(3), (x, line) => { const h = Math.sqrt(3) / 2; for (const [cx, cy] of [[0, 0], [3, 0], [0, 2 * h], [3, 2 * h], [1.5, h]]) line([0, 1, 2, 3, 4, 5, 6].map(i => [cx + Math.cos(i * Math.PI / 3), cy + Math.sin(i * Math.PI / 3)]), .2); }],
  hbar: [1, 1, (x, line, fill) => fill(0, .26, 1, .5, 0, 1)],
  vbar: [1, 1, (x, line, fill) => fill(.28, 0, .44, 1, 1, 0)],
  dot: [1, 1, (x, line, fill) => fill(.16, .2, .68, .6, 0, 1)],
  brick: [2, 2, (x, line, fill) => { fill(.12, .2, 1.76, .6, 0, 1); fill(-.88, 1.2, 1.76, .6, 0, 1); fill(1.12, 1.2, 1.76, .6, 0, 1); }],
  flute: [1, 1, (x, line, fill, c) => { const q = x.createLinearGradient(0, 0, 1, 0); q.addColorStop(0, c[0]); q.addColorStop(.35, c[1]); q.addColorStop(.55, c[2]); q.addColorStop(1, c[0]); x.fillStyle = q; x.fillRect(0, 0, 1, 1); }],
  rib: [1, 1, (x, line, fill, c) => { const q = x.createLinearGradient(0, 0, 0, 1); q.addColorStop(0, c[0]); q.addColorStop(.4, c[2]); q.addColorStop(.6, c[1]); q.addColorStop(1, c[0]); x.fillStyle = q; x.fillRect(0, 0, 1, 1); }],
  prism: [1, 1, (x, line) => { for (let k = -1; k <= 2; k++) { line([[-1, k - 1], [2, k + 2]], .3); line([[-1, k + 1], [2, k - 2]], .3); } }],
};
const made = new Map(); // 무늬 그림은 차를 바꿔도 다시 쓴다
function texture(T, kind, tone, small) {
  const key = kind + tone + (small ? 1 : 0); if (made.has(key)) return made.get(key);
  const [tw, th, draw] = TILE[kind], H = small ? 64 : 128, W = tw / th > 1.4 ? H * 2 : H, cv = document.createElement('canvas'), c = TONE[tone]; cv.width = W; cv.height = H;
  const x = cv.getContext('2d'); x.fillStyle = c[0]; x.fillRect(0, 0, W, H); x.setTransform(W / tw, 0, 0, H / th, 0, 0); x.lineJoin = x.lineCap = 'round';
  const line = (p, w) => { for (const [col, k] of [[c[1], 1], [c[2], .4]]) { x.strokeStyle = col; x.lineWidth = w * k; x.beginPath(); p.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.stroke(); } };
  const fill = (a, b, w, h, dx, dy) => { const q = x.createLinearGradient(a, b, a + w * dx, b + h * dy); q.addColorStop(0, c[1]); q.addColorStop(.22, c[2]); q.addColorStop(.5, c[1]); q.addColorStop(1, c[0]); x.fillStyle = q; x.fillRect(a, b, w, h); };
  draw(x, line, fill, c);
  const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; t.anisotropy = 4; t.userData = { ar: tw / th }; made.set(key, t); return t;
}

// ---- parts의 도형을 투영면에서 다시 읽는다(carform.js의 plane, pattern과 같은 방식. 모서리 둥글림은 뺐다)
function plane(d) { const D = g.CarForm.DIR[d] || [0, 0, 1], n = unit(D), h = Math.hypot(n[0], n[2]) || 1, u = Math.abs(n[1]) > .9 ? [1, 0, 0] : [n[2] / h, 0, -n[0] / h], v = cross(n, u); return { n, to: p => [dot(p, u), dot(p, v)] }; }
function zone(k) {
  const P = plane(k.from), C = k.at.map(P.to), n = C.length; let a = 0, y = 0, bb = [1e9, 1e9, -1e9, -1e9]; C.forEach((p, i) => { const q = C[(i + 1) % n]; a += p[0] * q[1] - q[0] * p[1]; bb = [Math.min(bb[0], p[0]), Math.min(bb[1], p[1]), Math.max(bb[2], p[0]), Math.max(bb[3], p[1])]; }); k.at.forEach(p => y += p[1] / n);
  const face = k.face || .08, has = (p, nor) => { const [s, t] = P.to(p); if (s < bb[0] || t < bb[1] || s > bb[2] || t > bb[3] || dot(nor, P.n) < face) return false; let inn = false; for (let i = 0, j = n - 1; i < n; j = i++) { const A = C[i], B = C[j]; if (A[1] > t !== B[1] > t && s < (B[0] - A[0]) * (t - A[1]) / (B[1] - A[1]) + A[0]) inn = !inn; } return inn; };
  return { area: Math.abs(a) / 2, y, has };
}

function build(T, c) {
  const { S, root, gate, body, door, M, small, mesh, bins, lid, add } = c, Q = mesh.pos, QN = mesh.nor, nv = Q.length / 3;
  const G = S.grille || {}, HL = S.headlamp || {}, TL = S.taillamp || {}, front = x => x > S.length / 2;
  const P = i => [Q[i * 3], Q[i * 3 + 1], Q[i * 3 + 2]], N = i => [QN[i * 3], QN[i * 3 + 1], QN[i * 3 + 2]];
  const mat = (own, o, C) => M(own ? Object.assign({ clippingPlanes: [] }, o) : o, C); // own: 트렁크 문에 붙는 것은 단면으로 자르지 않는다
  // 꼭짓점 번호로 된 삼각형 묶음을 작은 도형으로 옮긴다. at이 있으면 자리를 바꾸고, uv가 있으면 무늬 좌표를 붙인다
  const make = (tri, at, uv, own) => { const id = new Map(), p = [], n = [], u = [], ix = []; for (const i of tri) { let j = id.get(i); if (j == null) { id.set(i, j = p.length / 3); p.push(...(at ? at(i) : P(i))); n.push(...N(i)); if (uv) u.push(...uv(P(i))); } ix.push(j); }
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(p, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); if (uv) q.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); q.setIndex(ix); if (own) q.computeVertexNormals(); return q; };
  const put = (grp, ge, m, cast) => { for (const z of [1, -1]) add(grp, ge, m, cast, z); };
  const skin = (own, kind, tone, o) => { const t = texture(T, kind, tone, small); return mat(own, Object.assign({ map: t, bumpMap: small ? null : t, bumpScale: .006, roughness: .4, metalness: tone === 'chrome' ? .9 : .35, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, o), T.MeshStandardMaterial); };
  const coords = (kind, pitch, u) => { const ar = TILE[kind][0] / TILE[kind][1]; return p => [u(p) / (pitch * ar), p[1] / pitch]; };
  // 이웃한 삼각형끼리 묶는다
  const groups = lists => { const par = new Int32Array(nv).fill(-1), find = a => { let r = a; while (par[r] >= 0 && par[r] !== r) r = par[r]; while (par[a] >= 0 && par[a] !== r) { const q = par[a]; par[a] = r; a = q; } return r; }; for (const k in lists) { const t = lists[k]; for (let i = 0; i < t.length; i++) if (par[t[i]] < 0) par[t[i]] = t[i]; for (let i = 0; i < t.length; i += 3) { const a = find(t[i]); for (const o of [t[i + 1], t[i + 2]]) { const b = find(o); if (b !== a) par[b] = a; } } }
    const out = new Map(); for (const k in lists) { const t = lists[k]; for (let i = 0; i < t.length; i += 3) { const r = find(t[i]); let o = out.get(r); if (!o) out.set(r, o = {}); (o[k] = o[k] || []).push(t[i], t[i + 1], t[i + 2]); } } return [...out.values()]; };
  // 묶음의 가장자리 변. 차 가운데(z=0)는 반쪽끼리 만나는 곳이라 가장자리가 아니다
  const rim = tri => { const n = new Map(); for (let t = 0; t < tri.length; t += 3) for (let e = 0; e < 3; e++) { const a = tri[t + e], b = tri[t + (e + 1) % 3], k = a < b ? a * 4194304 + b : b * 4194304 + a, o = n.get(k); o ? o[3]++ : n.set(k, [a, b, tri[t + (e + 2) % 3], 1]); } return [...n.values()].filter(o => o[3] === 1 && (Q[o[0] * 3 + 2] > 1e-5 || Q[o[1] * 3 + 2] > 1e-5)); };

  // ---- 빛 번짐: 켜진 띠의 가장자리에서 바깥으로 옅어지는 테를 두른다
  const halo = (grp, own, tri, at, col, w) => { const E = rim(tri), dir = new Map(), p = [], cl = []; if (!E.length) return; at = at || P;
    for (const e of E) { const a = at(e[0]), b = at(e[1]), n = unit(N(e[0]).map((q, i) => q + QN[e[1] * 3 + i])); let o = unit(cross(sub(b, a), n)); if (dot(o, sub(at(e[2]), a)) > 0) o = o.map(q => -q); e.o = o; e.n = n; for (const i of [e[0], e[1]]) { const d = dir.get(i); d ? d.forEach((q, j) => d[j] = q + o[j]) : dir.set(i, o.slice()); } }
    for (const e of E) { const lift = e.n.map(q => q * .0015), A = at(e[0]).map((q, i) => q + lift[i]), B = at(e[1]).map((q, i) => q + lift[i]), da = unit(dir.get(e[0])), db = unit(dir.get(e[1])), C = A.map((q, i) => q + da[i] * w), D = B.map((q, i) => q + db[i] * w); const out = dot(cross(sub(B, A), sub(C, A)), e.n) > 0; /* 바깥을 보게 감아 실내 쪽에서는 보이지 않게 한다 */ out ? p.push(...A, ...B, ...C, ...B, ...D, ...C) : p.push(...B, ...A, ...C, ...D, ...B, ...C); cl.push(...col, ...col, 0, 0, 0, ...(out ? col : [0, 0, 0]), ...(out ? [0, 0, 0] : col), 0, 0, 0); }
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(p, 3)); q.setAttribute('color', new T.Float32BufferAttribute(cl, 3)); put(grp, q, mat(own, { vertexColors: true, blending: T.AdditiveBlending, transparent: true, depthWrite: false }, T.MeshBasicMaterial)); };
  const GLOW = { lit: [[.3, .33, .38], .014], glow: [[.42, .03, .015], .012] }, spill = clamp(S.lampGlow == null ? 1 : S.lampGlow, 0, 2);

  // ---- 그릴과 흡기구: 앞에서 본 검은 면에 무늬를 입힌다
  { const Z = S.parts.filter(k => k.name === 'black' && k.at && /^f/.test(k.from) && !(k.face < 0)).map(zone).filter(z => z.area > .012).sort((a, b) => b.y - a.y), by = {};
    Z.forEach((z, i) => { z.kind = i === 0 && (Z.length > 1 || z.y > .3 * S.height) ? G.main || 'mesh' : G.low || 'hbar'; z.tone = i === 0 && (Z.length > 1 || z.y > .3 * S.height) ? G.tone || 'black' : G.lowTone || G.tone || 'black'; /* lowTone: 아래 흡기구만 다른 색일 때 */ z.pitch = (z.kind === (G.main || 'mesh') && i === 0 ? G.pitch : G.lowPitch) || { mesh: .034, hex: .04, hbar: .03, vbar: .03, dot: .03, brick: .03 }[z.kind]; });
    const t = bins.black || []; if (Z.length) for (let i = 0; i < t.length; i += 3) { const a = P(t[i]), b = P(t[i + 1]), d = P(t[i + 2]), m = [0, 1, 2].map(j => (a[j] + b[j] + d[j]) / 3); if (!front(m[0])) continue; const n = unit([0, 1, 2].map(j => QN[t[i] * 3 + j] + QN[t[i + 1] * 3 + j] + QN[t[i + 2] * 3 + j])), z = Z.find(z => z.has(m, n)); if (!z) continue;
      let kind = z.kind, pitch = z.pitch; for (const o of G.zones || []) if (m[1] >= o[0] && m[1] < o[1]) { kind = o[2]; pitch = o[3] || pitch; } if (!TILE[kind]) continue; const k = kind + '|' + pitch + '|' + z.tone; (by[k] = by[k] || []).push(t[i], t[i + 1], t[i + 2]); }
    for (const k in by) { const [kind, pitch, tone] = k.split('|'); put(root, make(by[k], null, coords(kind, +pitch, p => p[2])), skin(false, kind, tone)); } }

  // ---- 램프: 표면은 투명한 덮개로 바꾸고, 그 안쪽에 움푹한 바닥과 반사판, 렌즈, 빛나는 띠를 둔다
  for (const [grp, set, B, own] of [[root, body, bins, false], [gate, door, lid, true]]) {
    const names = ['lamp', 'lens', 'lit', 'tail', 'glow'].filter(k => B[k] && B[k].length); if (!names.length) continue;
    for (const o of grp.children) if (o.isMesh && names.some(k => o.material === set[k])) o.visible = false; // 평평하게 칠한 원래 면은 숨기고 아래에서 다시 만든다
    const lists = {}; for (const k of names) lists[k] = B[k]; const loose = {}, keep = (k, t) => { loose[k] = (loose[k] || []).concat(t); };
    const glassM = mat(own, { color: 0, roughness: .04, clearcoat: 1, clearcoatRoughness: .02, reflectivity: .35, envMapIntensity: .9, blending: T.AdditiveBlending, transparent: true, depthWrite: false }); // 검은 바탕에 비친 빛만 더하면 유리처럼 보인다
    const smokeM = o => mat(own, { color: 0x05070a, transparent: true, opacity: o, depthWrite: false }, T.MeshBasicMaterial), chrome = mat(own, { color: 0x4a505a, roughness: .28, metalness: 1, side: T.DoubleSide }), eye = mat(own, { color: 0x0b1118, roughness: .03, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 2.4, side: T.DoubleSide }), chip = mat(own, { color: 0xf2e7b0, roughness: .4, emissive: 0x3a3418 });
    const bezel = mat(own, HL.bezel === 'chrome' ? { color: 0xaeb6c1, roughness: .16, metalness: 1 } : { color: 0x16191e, roughness: .42, metalness: .35 }), bowl = mat(own, { color: 0x545b66, roughness: .24, metalness: 1 });
    const parts = { chrome: [], eye: [], chip: [] }, unitM = { chrome, eye, chip };
    for (const U of groups(lists)) {
      const all = names.reduce((a, k) => a.concat(U[k] || []), []), m = P(all[0]), head = front(m[0]), O = head ? HL : TL;
      if (!(U.lamp || U.tail) || O.flat) { for (const k in U) keep(k, U[k]); continue; }
      // 가장자리에서 멀수록 깊다
      const E = rim(all).map(e => [P(e[0]), P(e[1])]), dist = new Map(); let far = 0; for (const i of all) { if (dist.has(i)) continue; const p = P(i); let d = 1e9; for (const [a, b] of E) { const ab = sub(b, a), ap = sub(p, a), t = clamp(dot(ap, ab) / (dot(ab, ab) || 1), 0, 1), q = Math.hypot(ap[0] - ab[0] * t, ap[1] - ab[1] * t, ap[2] - ab[2] * t); if (q < d) d = q; } dist.set(i, d); if (d < 1e8 && d > far) far = d; }
      if (far < .005) { for (const k in U) keep(k, U[k]); continue; }
      const D = Math.min(O.depth || (head ? .032 : .02), far * .9), edge = Math.min(.012, far * .7), dep = i => D * smooth(dist.get(i) / edge), sink = f => i => { const p = P(i), d = dep(i) * f; return [p[0] - QN[i * 3] * d, p[1] - QN[i * 3 + 1] * d, p[2] - QN[i * 3 + 2] * d]; }, deep = sink(1), mid = sink(.4);
      put(grp, make(all), glassM, true); if (O.cover === 'smoke') put(grp, make(all), smokeM(.45));
      if (head) { const f = (U.lamp || []).concat(U.lit || [], U.tail || [], U.glow || []); put(grp, make(f, deep), bezel); if (U.lens) put(grp, make(U.lens, deep), bowl); }
      else { const f = (U.tail || []).concat(U.glow || [], U.lamp || [], U.lit || []), kind = O.optic || 'flute', pitch = O.pitch || (kind === 'flute' || kind === 'rib' ? .014 : .014);
        put(grp, make(f, deep, TILE[kind] ? coords(kind, pitch, p => p[2] + p[0]) : null), TILE[kind] ? skin(own, kind, O.cover === 'clear' ? 'clear' : 'red', { roughness: .3, metalness: .3, bumpMap: null, polygonOffset: false }) : mat(own, { color: O.cover === 'clear' ? 0xc4cad3 : 0x93101a, roughness: .2, metalness: .75 }));
        if (U.lens) put(grp, make(U.lens, deep), bowl); }
      for (const k of ['lit', 'glow']) if (U[k]) { put(grp, make(U[k], mid), set[k]); if (spill) halo(grp, own, U[k], mid, GLOW[k][0].map(q => q * spill), GLOW[k][1]); }
      // 렌즈 자리마다 프로젝터나 LED 칸을 놓는다
      const kindU = HL.unit || 'auto'; if (head && U.lens && kindU !== 'none' && D > .008) for (const L of groups({ lens: U.lens })) {
        const V = [...new Set(L.lens)], C = [0, 0, 0], n0 = [0, 0, 0]; for (const i of V) for (let j = 0; j < 3; j++) { C[j] += Q[i * 3 + j] / V.length; n0[j] += QN[i * 3 + j]; }
        const d = unit(unit(n0).map((q, j) => q * .6 + (j ? 0 : .4))), t1 = unit(cross([0, 1, 0], d)), t2 = cross(t1, d), ex = [1e9, -1e9, 1e9, -1e9], uv = V.map(i => { const r = sub(P(i), C), a = dot(r, t1), b = dot(r, t2); ex[0] = Math.min(ex[0], a); ex[1] = Math.max(ex[1], a); ex[2] = Math.min(ex[2], b); ex[3] = Math.max(ex[3], b); return [a, b]; });
        const wide = ex[1] - ex[0] >= ex[3] - ex[2], L1 = wide ? ex[1] - ex[0] : ex[3] - ex[2], L2 = wide ? ex[3] - ex[2] : ex[1] - ex[0], lo = wide ? ex[0] : ex[2]; if (L2 < .012) continue;
        const type = kindU === 'auto' ? (L1 / L2 > 1.7 ? 'led' : 'projector') : kindU, n = clamp(HL.count || Math.round(L1 / L2 / (type === 'led' ? 1.15 : 1.5)), 1, small ? 3 : 5), s = Math.min(L2, L1 / n) * .8;
        for (let k = 0; k < n; k++) { const a0 = lo + L1 * k / n, a1 = a0 + L1 / n, c0 = [0, 0, 0], nn = [0, 0, 0]; let w = 0, dp = 0; V.forEach((i, j) => { const a = uv[j][wide ? 0 : 1]; if (a < a0 || a > a1) return; w++; dp += dep(i); for (let e = 0; e < 3; e++) { c0[e] += Q[i * 3 + e]; nn[e] += QN[i * 3 + e]; } }); if (!w) continue; dp /= w; if (dp < .008) continue;
          const nm = unit(nn), base = c0.map((q, e) => q / w - nm[e] * (dp - .0005)), r = s / 2, hh = Math.min(r * .55, dp * .65), X = new T.Matrix4().makeBasis(new T.Vector3(...t1), new T.Vector3(...d), new T.Vector3(...t2)).setPosition(...base), seg = small ? 14 : 24, lathe = (pts, n) => new T.LatheGeometry(pts.map(q => new T.Vector2(q[0], q[1])), n);
          if (type === 'led') { const a = r * Math.SQRT2; parts.chrome.push(lathe([[a * .34, .001], [a * .94, hh], [a, hh], [a, 0]], 4).rotateY(Math.PI / 4).applyMatrix4(X)); parts.chip.push(new T.BoxGeometry(r * .5, .002, r * .5).translate(0, .002, 0).applyMatrix4(X)); }
          else if (type === 'reflector') { parts.chrome.push(lathe([0, 1, 2, 3, 4, 5, 6].map(i => [r * (.16 + .84 * i / 6), hh * Math.pow(i / 6, 2)]), seg).applyMatrix4(X)); parts.chip.push(new T.SphereGeometry(r * .16, 10, 8).translate(0, r * .2, 0).applyMatrix4(X)); }
          else { const rs = (r * r * .64 + hh * hh) / (2 * hh), am = Math.asin(Math.min(1, r * .8 / rs)); parts.eye.push(lathe([0, 1, 2, 3, 4, 5, 6].map(i => [Math.max(1e-4, rs * Math.sin(am * i / 6)), hh - rs * (1 - Math.cos(am * i / 6))]), seg).applyMatrix4(X)); parts.chrome.push(lathe([[r * .8, 0], [r * .84, hh * .5], [r * .97, hh * .5], [r, 0]], seg).applyMatrix4(X)); } } }
    }
    // 램프 단위가 아닌 조각(범퍼의 띠 조명, 보조 제동등, 장식 띠)은 그대로 두고 빛 번짐만 더한다
    for (const k in loose) { put(grp, make(loose[k]), set[k], true); if (GLOW[k] && spill) for (const U of groups({ a: loose[k] })) halo(grp, own, U.a, null, GLOW[k][0].map(q => q * spill), GLOW[k][1]); }
    for (const k in parts) { if (!parts[k].length) continue; const p = [], n = []; for (const q of parts[k]) { const f = q.toNonIndexed(); if (k === 'chrome') f.computeVertexNormals(); p.push(...f.attributes.position.array); n.push(...f.attributes.normal.array); q.dispose(); f.dispose(); } const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(p, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); put(grp, q, unitM[k]); }
    // 반사판(red)에는 잔 무늬를 입힌다
    if (B.red && B.red.length && !small) put(grp, make(B.red, null, coords('prism', .007, p => p[2] + p[0])), skin(own, 'prism', 'prism', { roughness: .25, bumpScale: .002 }));
  }
}
g.CarLamp = { build };
})(window);
