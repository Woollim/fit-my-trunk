// 3D 화면. 판정 결과(space, pose)를 그대로 그린다. 1 단위 = 1m, x 앞쪽, y 위, z 가까운 쪽. 원점은 트렁크 턱과 바닥
(function (g) {
const M = .001, VIEW = { iso: [-.95, .34], rear: [-1.28, .36], car: [-.72, .24], side: [0, .05], front: [.80, .20], back: [-Math.PI / 2 + .20, .20], top: [0, 1.5] };
g.View = View;
// 스튜디오 조명: 색이 없는 바탕에 큰 확산판을 띄워 도장면에 위는 밝고 허리 아래는 어두운 반사를 만든다. 화면 배경색과는 무관하다
View.light = (T, ren, scene, phone) => {
  ren.outputEncoding = T.sRGBEncoding; ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = 1.0;
  const studio = new T.Scene(), glow = k => new T.MeshBasicMaterial({ color: new T.Color(k, k, k * 1.02), side: T.DoubleSide }), panel = (w, h, x, y, z, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), glow(k)); m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m); };
  { const q = new T.SphereGeometry(20, 32, 24), c = [], a = q.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i) / 20, k = y > 0 ? .17 + .16 * Math.min(1, y * 1.6) : Math.max(.05, .12 + y * .35); c.push(k, k, k * 1.03); } q.setAttribute('color', new T.Float32BufferAttribute(c, 3)); studio.add(new T.Mesh(q, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide }))); }
  panel(13, 3.6, 0, 9, 0, 2.3); for (const z of [1, -1]) { panel(13, 1.5, 0, 4.4, 10 * z, 1.5); panel(13, .5, 0, 1.2, 12 * z, .35); } panel(3.5, 4, -12, 4, 2, 1.1); panel(3.5, 4, 12, 4, -2, 1.3);
  const pm = new T.PMREMGenerator(ren); scene.environment = pm.fromScene(studio, .02).texture; pm.dispose();
  scene.add(new T.HemisphereLight(0xffffff, 0x9098a8, .10)); const sun = new T.DirectionalLight(0xffffff, 1.1); sun.position.set(-.6, 6.5, 3.4); sun.target.position.set(1.6, 0, 0); sun.castShadow = true; sun.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -4.2, right: 4.2, top: 3.2, bottom: -3.2, near: .5, far: 14 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .012; sun.shadow.radius = 4; scene.add(sun, sun.target);
};
function View(host) {
  if (!g.THREE) return null;
  const T = g.THREE; let ren;
  try { ren = new T.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { return null; }
  const phone = Math.min(screen.width, screen.height) < 600;
  ren.setPixelRatio(Math.min(2, devicePixelRatio || 1)); 
  ren.localClippingEnabled = true; ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap; ren.shadowMap.autoUpdate = false; host.appendChild(ren.domElement);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, .1, 80);
  View.light(T, ren, scene, phone);
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('aria-hidden', 'true'); host.appendChild(svg);
  let marks = { lines: [], tags: [] }, hide = false; // 치수선과 이름표. 자리는 mm로 받아 화면에 옮겨 그린다
  let car = null, cabin = null, key = '', box = null, bits = [], far = 0, side = 0, S = null, V = null, pose = null, opt = null, t = 1, az = -.95, el = .34, zoom = 1, preset = 'iso', dirty = false, paint = null;

  const std = (c, o) => car.M(Object.assign({ color: c, roughness: .9, envMapIntensity: .6, clippingPlanes: [] }, o), T.MeshStandardMaterial);
  // 둥근 모서리 상자
  function pad(w, h, d, r) { r = Math.min(r, w / 2.05, h / 2.05, d / 2.05); const s = new T.Shape(), a = w / 2 - r, b = h / 2 - r; s.absarc(a, b, r * .98, 0, Math.PI / 2); s.absarc(-a, b, r * .98, Math.PI / 2, Math.PI); s.absarc(-a, -b, r * .98, Math.PI, Math.PI * 1.5); s.absarc(a, -b, r * .98, Math.PI * 1.5, Math.PI * 2); const q = new T.ExtrudeGeometry(s, { depth: d - r * 2, bevelEnabled: true, bevelThickness: r, bevelSize: 0.0001 + r * .02, bevelSegments: 1, curveSegments: 5 }); q.translate(0, 0, -(d - r * 2) / 2); return q; }
  // 옆모습을 좌우로 밀어 만든 시트 부품. 모서리는 넉넉히 둥글린다
  function slabSeat(pts, w, r) { const s = new T.Shape(), n = pts.length; for (let i = 0; i < n; i++) { const p = new T.Vector2(...pts[(i + n - 1) % n]), c = new T.Vector2(...pts[i]), q = new T.Vector2(...pts[(i + 1) % n]), a = c.clone().add(p.sub(c).setLength(Math.min(r, p.length() / 2.1))), b = c.clone().add(q.sub(c).setLength(Math.min(r, q.length() / 2.1))); i ? s.lineTo(a.x, a.y) : s.moveTo(a.x, a.y); s.quadraticCurveTo(c.x, c.y, b.x, b.y); } s.closePath(); const bv = Math.min(.035, w / 6), q = new T.ExtrudeGeometry(s, { depth: w - bv * 2, bevelEnabled: true, bevelThickness: bv, bevelSize: bv * .8, bevelOffset: -bv * .8, bevelSegments: 4, curveSegments: 6 }); q.translate(0, 0, -(w - bv * 2) / 2); return q; }
  const put = (grp, geo, m, x, y, z, rz) => { const q = new T.Mesh(geo, m); q.position.set(x, y, z); if (rz) q.rotation.z = rz; q.castShadow = q.receiveShadow = true; grp.add(q); return q; };
  const clampv = (x, a, b) => Math.max(a, Math.min(b, x)), LEAN = Math.atan(1 / 4.7);

  function interior() {
    const G = new T.Group(), p = car.plan, sf = car.surf, sp = S, L0 = sp.L0 * M, L = sp.L * M, W = sp.floorW * M, hw = W / 2, H = sp.H * M, sill = sp.sill * M, step = sp.step * M, oh = sp.oh * M, rake = sp.rake * M, ow = sp.openW * M / 2;
    const xa = p.a - g.CarBody.LIP, L1 = V.seatModes[1].floorLength.value * M; // 뒤차축 위치
    const carpet = std(0x4a505c, { roughness: 1 }), trim = std(0x6a717f), cloth = std(0xe9ebf0, { roughness: .62 }), cloth2 = std(0xd4d8e0, { roughness: .7 }), dark = std(0x22262e), rubber = std(0x15181d, { roughness: .8 }), plate = std(0xaeb5c1, { roughness: .4, metalness: .5 });
    const inner = (x, y) => Math.max(hw + .02, sf.zAt(x + g.CarBody.LIP, y + p.G) - .085); // 차체 안쪽 벽
    // 트렁크 바닥과 턱
    { const s = new T.Shape(), n = 40, e = L0 - .005, r = p.R + .09, half = 2 * p.R + .085 - p.G > .03 ? Math.sqrt(Math.max(0, r * r - (p.R - p.G) ** 2)) : 0, edge = x => Math.abs(x - xa) < half ? hw + .02 : inner(x, .1); /* 바퀴집 자리는 비운다 */ s.moveTo(.02, -ow); for (let i = 0; i <= n; i++) { const x = .02 + (e - .02) * i / n; s.lineTo(x, -edge(x)); } for (let i = n; i >= 0; i--) { const x = .02 + (e - .02) * i / n; s.lineTo(x, edge(x)); } const f = new T.ExtrudeGeometry(s, { depth: .035, bevelEnabled: false }); f.rotateX(Math.PI / 2); put(G, f, carpet, 0, 0, 0); }
    // 범퍼와 바닥 사이는 비어 있어, 가까운 쪽을 자르면 차 밑이 들여다보인다. 범퍼 안쪽까지 바닥을 이어 막는다. 공용 모형은 범퍼 겉면이 계산값보다 안쪽이라 판이 밖으로 나오므로 뺀다
    if (sf.well) { const y = -.04, P = []; for (let x = -1; x < .03; x += .025) { const z = sf.zAt(x + g.CarBody.LIP, y + p.G) - .04; if (z > .1) P.push([x, z]); } if (P.length > 1) { const s = new T.Shape(); P.forEach(([x, z], i) => i ? s.lineTo(x, -z) : s.moveTo(x, -z)); [...P].reverse().forEach(([x, z]) => s.lineTo(x, z)); const f = new T.ShapeGeometry(s); f.rotateX(Math.PI / 2); put(G, f, std(0x4a505c, { side: T.DoubleSide }), 0, y, 0).castShadow = false; } }
    put(G, pad(.06, Math.max(.05, sill + .05), ow * 2 - .12, .02), plate, -.018, sill / 2 - .025, 0);
    // 옆 내장재와 바퀴집. 차체가 바깥 바퀴집을 따로 가지면(surf.well) 그 안쪽까지만 만든다
    const well = Math.min(sf.well || 9, inner(xa, .1) + .02);
    const R = p.R + .085, yW = p.R - p.G, wallTop = Math.min(H, p.cowl - p.G + .02), side = z => {
      const n = 48, m = 16, P = [], I = [], hole = (x, y) => Math.hypot(x - xa, y - yW) < p.R + .05; /* 바퀴집 구멍 앞은 비운다 */ for (let i = 0; i <= n; i++) for (let k = 0; k <= m; k++) { const x = lerp(.05, L0 + (sp.folded ? .02 : -.02), i / n), y = lerp(0, wallTop, k / m); P.push(x, y, z * inner(x, y)); if (i < n && k < m && !hole(x, y) && !hole(x + (L0 - .05) / n, y + wallTop / m)) { const a = i * (m + 1) + k; I.push(a, a + 1, a + m + 1, a + 1, a + m + 2, a + m + 1); } }
      const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setIndex(I); q.computeVertexNormals(); return q; };
    const arch = () => { const s = new T.Shape(), y0 = Math.max(-R + .001, -yW), h = Math.sqrt(R * R - y0 * y0); s.moveTo(-h, y0); const n = 22, a0 = Math.PI - Math.asin(y0 / R), a1 = Math.asin(y0 / R); for (let i = 0; i <= n; i++) { const q = lerp(a0, a1, i / n); s.lineTo(Math.cos(q) * R, Math.sin(q) * R); } s.closePath(); const wide = Math.max(.02, well - hw - .04); const q = new T.ExtrudeGeometry(s, { depth: wide, bevelEnabled: true, bevelThickness: .02, bevelSize: .02, bevelOffset: -.02, bevelSegments: 4, curveSegments: 20 }); return q; };
    const clipT = { clippingPlanes: car.clip, clipIntersection: true };
    for (const z of [-1, 1]) { const w = put(G, side(z), std(0x7d8492, clipT), 0, 0, 0); w.castShadow = false; if (yW + R > .03) { const q = put(G, arch(), std(0x666d7b, clipT), xa, yW, z < 0 ? -(well - .02) : hw + .02); q.castShadow = false; } }
    if (yW + R > .03 && Math.abs(yW) < R) { const wd = well - hw, c = put(G, new T.BoxGeometry(Math.sqrt(R * R - yW * yW) * 2, .004, wd), std(0x8d95a4), xa, .012, hw + wd / 2 - .01); c.castShadow = false; c.name = 'archcut'; } // 잘린 바퀴집 단면
    // 입구 고무 테두리: 실제 판정에 쓰는 크기 그대로
    { const pts = [], c = Math.min(.11, ow * .2, oh * .25), seg = 6, U = oh, fr = (u, z) => [rake * u / U, sill + u, z], corner = (u, z, a0) => { for (let i = 0; i <= seg; i++) { const a = a0 + i / seg * Math.PI / 2; pts.push(new T.Vector3(...fr(u + Math.sin(a) * c, z + Math.cos(a) * c))); } }; corner(U - c, ow - c, 0); corner(U - c, -ow + c, Math.PI / 2); corner(c, -ow + c, Math.PI); corner(c, ow - c, Math.PI * 1.5); const cv = new T.CatmullRomCurve3(pts, true, 'catmullrom', .1); const line = (r, color, side) => { const q = put(G, new T.TubeGeometry(cv, 120, r, 8, true), car.M({ color: new T.Color(color).convertSRGBToLinear(), side, toneMapped: false, clippingPlanes: [] }, T.MeshBasicMaterial), 0, 0, 0); q.castShadow = q.receiveShadow = false; }; line(.011, 0x141b3c, T.FrontSide); line(.019, 0xffffff, T.BackSide); } // 남색 선에 흰 테두리
    // 먼 쪽 창 바로 밖에 회색 막을 대어 화면 색이 유리에 물들지 않게 한다. 안쪽에서만 보인다
    { const P = [], I = [], n = 40, m = 10, a = p.a - (p.van ? .66 : .5), b = p.f - (p.van ? .1 : .3), y0 = p.cowl - .12, at = (x, k) => sf.zAt(x, lerp(y0, Math.max(y0, sf.yT(x) - .07), k / m)), from = Array.from({ length: m + 1 }, (_, k) => { for (let x = a; x < a + .9; x += .02) if ((p.sedan || sf.yT(x) > sf.yT(a + 1) - .15) && at(x, k) > at(a + 1, k) * .85 && at(x + .04, k) - at(x, k) < .03) return x; return a + .9; }); /* 뒤쪽 돌출부가 짧은 차는 벽이 뒤 모서리 밖에서 시작해 조각이 튀어나오므로, 모서리를 돌아선 자리부터 만든다 */ for (let i = 0; i <= n; i++) for (let k = 0; k <= m; k++) { const x = lerp(from[k], b, i / n), y = lerp(y0, Math.max(y0, sf.yT(x) - .07), k / m); P.push(x - g.CarBody.LIP, y - p.G, -(sf.zAt(x, y) + .012)); if (i < n && k < m) { const q = i * (m + 1) + k; I.push(q, q + m + 1, q + 1, q + 1, q + m + 1, q + m + 2); } } 
      const c = P.length / 3, x0 = p.f - 1.7, c1 = 24; for (let i = 0; i <= c1; i++) { const x = lerp(x0, p.f, i / c1), t = sf.yT(x), z = sf.zAt(x, t - .07) + .012, X = x - g.CarBody.LIP; P.push(X, t - .075 - p.G, -z, X, t - .012 - p.G, -z * .86, X, t - .012 - p.G, x > p.f - .8 ? z * .86 : 0); if (i < c1) for (const k of [0, 1]) { const q = c + i * 3 + k; I.push(q, q + 3, q + 1, q + 1, q + 3, q + 4); } } // 앞유리
      const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setIndex(I); const w = put(G, q, car.M({ color: new T.Color(0x8d94a0).convertSRGBToLinear(), side: T.FrontSide, toneMapped: false, clippingPlanes: [] }, T.MeshBasicMaterial), 0, 0, 0); w.castShadow = w.receiveShadow = false; }
    // 뒷좌석
    const seatW = Math.min(1.34, sf.well ? sf.well * 2 : 9, (sf.zAt(L0 + .3, p.G + .3) - .07) * 2), split = [[-seatW / 2, -seatW / 2 + seatW * .4], [-seatW / 2 + seatW * .4, seatW / 2]], bh = clampv(sf.yT(L0 + g.CarBody.LIP - .06) - p.G - .24, .38, .62);
    const headrest = (grp, x, y, z) => { put(grp, slabSeat([[-.05, 0], [.045, 0], [.04, .17], [-.03, .18]], .25, .045), cloth, x, y + .05, z); for (const d of [-.05, .05]) put(grp, new T.CylinderGeometry(.006, .006, .09, 8), plate, x, y + .025, z + d); };
    if (sp.folded) {
      const len = Math.min(.66, L - L0 - .04);
      split.forEach(([a, b]) => { put(G, slabSeat([[0, -.13], [len, -.13], [len, .0], [0, 0]], b - a - .012, .03), carpet, L0 + .01, step, (a + b) / 2); put(G, slabSeat([[0, -.12], [len - .03, -.12], [len - .03, .0], [0, 0]], b - a - .03, .03), cloth, L0 + .025, step - .035, (a + b) / 2); });
      const x1 = L0 + len; if (L - x1 > .06) put(G, slabSeat([[0, -.15], [L - x1 - .02, -.15], [L - x1 - .02, 0], [0, 0]], seatW - .02, .05), cloth, x1 + .01, step - .02, 0);
      if (p.sedan) { put(G, slabSeat([[0, 0], [.23, 0], [.20, .035], [.02, .045]], seatW + .06, .01), std(0x30353f, clipT), L0 - .15, step + sp.passH * M, 0).castShadow = false; }
    } else {
      split.forEach(([a, b]) => { const q = new T.Group(); q.position.set(L0, 0, (a + b) / 2); q.rotation.z = LEAN; put(q, slabSeat([[.0, -.02], [.17, -.02], [.13, bh * .55], [.105, bh], [0, bh]], b - a - .012, .05), cloth, 0, 0, 0); put(q, pad(.012, bh - .06, b - a - .05, .004), carpet, -.002, bh / 2, 0); headrest(q, .06, bh - .01, 0); G.add(q); });
      put(G, slabSeat([[0, -.20], [.50, -.17], [.52, .02], [.44, .055], [0, -.02]], seatW, .06), cloth2, L0 + .07, .02, 0);
    }
    // 앞좌석: 등받이 뒷면이 판정에 쓰는 앞쪽 끝
    const fx = sp.folded ? L : L1, fy = sp.folded ? step : .04, zc = Math.min(.38, W * .38 + .02), fh = clampv((p.H - .075 - p.G - (fy - .10)) / .93, .72, 1), front = z => { const q = new T.Group(); q.position.set(fx + .004, fy - .10, z); const back = new T.Group(); back.rotation.z = LEAN; back.scale.y = fh; put(back, slabSeat([[0, 0], [.17, .02], [.135, .34], [.10, .66], [.02, .67], [0, .5]], .47, .05), cloth, 0, 0, 0); put(back, slabSeat([[0, .10], [.012, .10], [.012, .58], [0, .58]], .36, .004), dark, -.006, 0, 0); headrest(back, .06, .66, 0); for (const s of [-1, 1]) put(back, slabSeat([[.10, .16], [.21, .16], [.17, .50], [.09, .52]], .07, .03), cloth2, 0, 0, s * .205); q.add(back); put(q, slabSeat([[.10, -.15], [.60, -.12], [.63, .04], [.54, .085], [.12, .0]], .47, .06), cloth, 0, 0, 0); for (const s of [-1, 1]) put(q, slabSeat([[.14, -.10], [.56, -.09], [.55, .10], [.16, .07]], .065, .03), cloth2, 0, 0, s * .215); put(q, pad(.40, .10, .38, .02), dark, .36, -.20, 0); G.add(q); };
    front(-zc); front(zc);
    // 실내 바닥, 가운데 수납함, 대시보드, 운전대
    const xf = p.f - g.CarBody.LIP, fl = -(p.G - .27), zw = sf.zAt(p.a + 1, .5) - .08; if (xf - .55 > L0) put(G, new T.BoxGeometry(xf - .55 - L0, .03, zw * 2), dark, (xf - .55 + L0) / 2, fl, 0);
    const dash = Math.max(fx + .98, xf - .48), dy = p.cowl - p.G - .13; let de = .46, dt = .10; const pokes = () => [de, .1].some(d => { const x = dash + d + g.CarBody.LIP, y = dy + dt + p.G; return sf.yT(x) < y + .05 || sf.zAt(x, y + .03) < zw * .94; }); while (de > .22 && pokes()) de -= .02; while (dt > -.06 && pokes()) dt -= .01; /* 보닛이 낮아지는 곳에서는 짧게, 그래도 닿으면 낮게 만들어 보닛 위로 나오지 않게 한다 */ put(G, slabSeat([[0, -.18], [de - .04, -.30], [de, dt], [.10, dt - .03]], zw * 1.86, .07), dark, dash, dy, 0); put(G, slabSeat([[0, 0], [dash - fx - .10, .0], [dash - fx - .10, .26], [0, .22]], .22, .05), dark, fx + .16, fl + .02, 0);
    for (const z of [-1, 1]) { const a = Math.max(dash - .42, L0), b = sf.well ? Math.min(dash + .42, xf - .40) : dash + .42, h = p.cowl - p.G - .03 - fl; put(G, new T.BoxGeometry(b - a, h, .02), std(0x7d8492, clipT), (a + b) / 2, fl + h / 2, z * (zw - .02)).castShadow = false; } // 앞바퀴 안쪽 벽
    put(G, new T.BoxGeometry(.03, dy - .06 - fl + .1, zw * 1.96), dark, dash + .40, (dy - .06 + fl) / 2, 0); // 엔진룸 격벽
    if (V.look.roof === 'glass') put(G, pad(.02, .22, .36, .008), rubber, dash - .03, dy + .12, 0, -.12); else { put(G, pad(.02, .12, .30, .008), rubber, dash - .01, dy + .09, 0, -.15); }
    { const w = put(G, new T.TorusGeometry(.175, .015, 10, 36), rubber, dash - .19, dy + .02, -zc); w.rotation.set(0, Math.PI / 2 - .0, 0); w.rotation.order = 'ZYX'; w.rotation.z = .42; const h = put(G, pad(.04, .09, .15, .02), rubber, dash - .18, dy + .02, -zc, .42); h.castShadow = false; }
    return G;
  }
  const lerp = (a, b, k) => a + (b - a) * k;
  function shadowDisc(p) { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); x.filter = 'blur(9px)'; x.fillStyle = 'rgba(16,20,28,.6)'; x.fillRect(26, 26, 204, 76); const q = new T.Mesh(new T.PlaneGeometry(p.L * 1.24, p.W * 1.62), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false })); q.rotation.x = -Math.PI / 2; q.position.set(p.L / 2 - g.CarBody.LIP, -p.G + .004, 0); q.name = 'shadow'; return q; }
  function free(o) { scene.remove(o); o.traverse(q => { if (q.geometry) q.geometry.dispose(); if (q.name === 'shadow') { q.material.map.dispose(); q.material.dispose(); } }); }
  function build(v, sp) {
    const k = v.id + '|' + ['openW', 'floorW', 'sill', 'oh', 'rake', 'ground'].map(n => sp[n]).join(); S = sp; V = v;
    if (k !== key) { if (car) { free(car.root); car.dispose(); free(car.shadow); } key = k; car = g.CarBody.build(T, v, sp, { small: phone, paint, aniso: Math.min(8, ren.capabilities.getMaxAnisotropy()) }); scene.add(car.root); car.shadow = shadowDisc(car.plan); scene.add(car.shadow); }
    if (cabin) free(cabin); cabin = interior(); scene.add(cabin); cutaway();
  }
  function cutaway() { // 비스듬히/옆/위에서는 가까운 쪽을 잘라 짐칸을 보여 준다
    if (!car) return; const p = car.plan, xB = Math.min((S.folded ? S.L : V.seatModes[1].floorLength.value) * M + g.CarBody.LIP + .30, p.f - .75), open = preset === 'back' || preset === 'rear' || preset === 'car' || preset === 'front';
    car.setCut(open ? null : xB, p.G + .015, preset === 'top'); cabin.traverse(o => { if (o.name === 'archcut') o.visible = !open; }); ren.shadowMap.needsUpdate = true;
  }
  function rim(x, y, z, color) { // 상자의 열두 모서리. 선은 늘 1픽셀이라 흰 가구에서 안 보여 가는 막대로 그린다
    const P = [], I = [], e = .0028, s = [x / 2, y / 2, z / 2], F = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]];
    for (let a = 0; a < 3; a++) for (const u of [-1, 1]) for (const v of [-1, 1]) { const b = (a + 1) % 3, c = (a + 2) % 3, k = P.length / 3; for (let i = 0; i < 8; i++) { const p = []; p[a] = (i & 1 ? 1 : -1) * (s[a] + e); p[b] = u * s[b] + (i & 2 ? e : -e); p[c] = v * s[c] + (i & 4 ? e : -e); P.push(...p); } for (const f of F) I.push(k + f[0], k + f[1], k + f[2], k + f[0], k + f[2], k + f[3]); }
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setIndex(I); return new T.Mesh(q, new T.MeshBasicMaterial({ color: new T.Color(color).convertSRGBToLinear(), side: T.DoubleSide, toneMapped: false }));
  }
  let look = null; // { shape, apart }. 있으면 상자 대신 실제 모양으로 그린다
  function makeBox(l, h, w, color, info) { // 짐 하나. 크기는 mm, 가운데가 원점. info: { part 원본 부품, axes 좌우/앞뒤/위가 부품의 w(0), d(1), h(2) 중 무엇인지, index 같은 부품 중 몇 번째 }
    const q = new T.Group(), real = look && look.shape && info.part && g.FurnModel;
    if (real) q.add(g.FurnModel.oriented(T, { shape: look.shape, part: look.apart ? info.part : null, index: info.index }, { l, h, w, axes: info.axes }));
    else { const m = new T.Mesh(pad(l * M, h * M, w * M, Math.min(.012, h * M / 3, w * M / 3, l * M / 3)), new T.MeshStandardMaterial({ color: new T.Color(color).convertSRGBToLinear(), roughness: .55, envMapIntensity: .55 })); m.castShadow = m.receiveShadow = true; q.add(m); }
    if (real) q.add(rim(l * M, h * M, w * M, color)); // 판정에 쓴 바깥 치수
    else q.add(new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(l * M, h * M, w * M)), new T.LineBasicMaterial({ color: 0x3a2c00, transparent: true, opacity: .7 }))); return q;
  }
  // x.part는 고른 부품(조립한 가구면 그 바깥 크기). 나머지는 분해한 부품을 그릴 때만 준다. color는 고른 부품의 색, pieces는 함께 싣는 덩어리 속 부품들, rest는 바닥에 남겨 두는 무더기들(저마다 { box, pieces })
  function setBox(o, p, x) {
    if (box) { g.FurnModel && g.FurnModel.dispose(box); free(box); box = null; } look = x || null; bits = []; far = side = 0;
    opt = o; pose = p; if (!o) return; x = x || {}; box = new T.Group(); scene.add(box);
    const gx = -o.l / 2 - 300, ground = -car.plan.G / M, turn = v => [v[o.axes[1]], v[o.axes[2]], v[o.axes[0]]]; // 덩어리의 가로/세로/높이를 차의 앞뒤/위/좌우로
    if (pose && x.pieces) far = (o.l + 330) * M; // 차 뒤 바닥에 둔 부품이 닿는 곳
    if (x.pieces) {
      const k = o.axes.indexOf(2); // 쌓은 방향이 놓인 축(0 좌우, 1 앞뒤, 2 위). 위로 쌓을 때는 바닥에서 거꾸로 쌓아 먼저 실을 부품이 위에 온다
      bits = x.pieces.map(q => { const s = turn(q.size), at = turn(q.at), wait = at.slice(), m = makeBox(...s, q.color, { part: q.source, index: q.index, axes: o.axes.map(i => q.axes[i]) }); if (k === 2) wait[1] *= -1; box.add(m); return { m, at, layer: q.layer, wait: [gx + wait[0], ground + o.h / 2 + 6 + wait[1], wait[2]] }; });
      bits.sort((a, b) => (k === 1 ? 0 : a.layer - b.layer) || b.at[0] - a.at[0]); // 아래층부터, 같은 층은 안쪽부터. 층이 앞뒤로 늘어서면 가장 안쪽부터
    } else {
      const m = makeBox(o.l, o.h, o.w, x.color || 0x141b3c, { part: x.part, index: 0, axes: o.axes }); box.add(m); bits = [{ m, at: [0, 0, 0] }];
      // 나머지 부품은 싣는 길 옆 바닥에 무더기로 두고, 옆으로 셋이 차면 뒤로 줄을 바꾼다
      let z = o.w / 2 + 120, back = 150, deep = 0; (x.rest || []).forEach((y, i) => {
        if (i && i % 3 === 0) { z = o.w / 2 + 120; back += deep + 60; deep = 0; } const [W, L, H] = y.box;
        for (const q of y.pieces) { const r = makeBox(q.size[1], q.size[2], q.size[0], q.color, { part: q.source, index: q.index, axes: q.axes }); r.position.set((q.at[1] - back - L / 2) * M, (ground + 6 + H / 2 + q.at[2]) * M, (z + W / 2 + q.at[0]) * M); box.add(r); }
        z += W + 60; deep = Math.max(deep, L); far = Math.max(far, (back + L + 30) * M); side = Math.max(side, z * M);
      });
    }
  }
  function place() { // 앞 88%는 싣는 과정, 나머지는 트렁크 문 닫기
    if (car) car.openGate(pose ? 1 - Math.max(0, (t - .90) / .10) : 1);
    if (!box) return;
    const n = bits.length, run = Math.min(1, t / .88) * n;
    bits.forEach((b, i) => { const f = clampv(run - i, 0, 1), lift = b.wait ? .3 : 0; if (pose && f < lift) carry(b, 0, f / lift); else carry(b, (f - lift) / (1 - lift), 1); });
  }
  function carry(b, u, up) { // u: 길을 따라간 정도, up: 바닥에서 들어 올린 정도
    const at = new T.Vector3(...b.at).multiplyScalar(M);
    if (!pose) { b.m.quaternion.identity(); b.m.position.set((-opt.l / 2 - 260) * M, (S.sill + opt.h / 2 + 10) * M, 0).add(at); return; }
    const P = pose.path, f = u * (P.length - 1), i = Math.min(P.length - 1, Math.floor(f)), k = f - i, A = P[i], B = P[Math.min(P.length - 1, i + 1)], mix = q => A[q] + (B[q] - A[q]) * k;
    const e = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), mix('a'));
    e.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), pose.roll)).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), pose.yaw));
    const to = at.applyQuaternion(e).add(new T.Vector3(mix('x') * M, mix('z') * M, 0));
    if (up < 1) { const w = new T.Vector3(...b.wait).multiplyScalar(M), k = up * up * (3 - 2 * up); to.lerpVectors(w, to, k); e.slerp(new T.Quaternion(), 1 - k); }
    b.m.quaternion.copy(e); b.m.position.copy(to);
  }
  function lid() { // 지금 열린 트렁크 문의 여덟 모서리. 화면 밖으로 잘리지 않게 맞출 때 쓴다
    const q = car.gate; q.updateWorldMatrix(true, true);
    if (!car.lid) { // 문과 차체가 꼭짓점을 함께 쓰므로 문이 실제로 쓰는 점만 잰다
      const b = new T.Box3(), v = new T.Vector3(), inv = q.matrixWorld.clone().invert(); q.traverse(o => { if (!o.geometry) return; const a = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : a.count; for (let i = 0; i < n; i += 3) b.expandByPoint(v.fromBufferAttribute(a, ix ? ix.getX(i) : i).applyMatrix4(o.matrixWorld).applyMatrix4(inv)); });
      car.lid = [0, 1, 2, 3, 4, 5, 6, 7].map(i => new T.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z));
    }
    return car.lid.map(p => p.clone().applyMatrix4(q.matrixWorld));
  }
  function render() {
    dirty = false; const w = host.clientWidth, h = host.clientHeight; if (!w || !h || !car) return;
    if (ren.domElement.width !== Math.floor(w * ren.getPixelRatio()) || ren.domElement.height !== Math.floor(h * ren.getPixelRatio())) ren.setSize(w, h, false);
    place(); ren.shadowMap.needsUpdate = true;
    const p = car.plan, tail = far * (1 - clampv((t - .7) / .18, 0, 1) * (bits.length && bits[0].wait ? 1 : 0)), asp = w / h, tan = Math.tan(cam.fov * Math.PI / 360), load = Math.max(0, ...bits.map(b => (opt ? opt.l / 2 * M : 0) - b.m.position.x)), slant = preset === 'iso' || preset === 'rear', whole = preset === 'front' || preset === 'car' || preset === 'side';
    // 짐이 차 뒤에 있으면 짐 끝까지, 들어가면 차가 크게 보이도록 화면 범위가 짐을 따라간다
    const x0 = preset === 'back' ? -.4 : -Math.max(.45, load + .05, tail), near = S.L * M + (preset === 'top' ? 1.1 : 1.35), x1 = whole ? p.L - .1 : preset === 'back' ? near : Math.max(near, Math.min(p.L - .1, x0 + 4.7)), y0 = -p.G, y1 = p.H - p.G + .06, c = new T.Vector3((x0 + x1) / 2, (y0 + y1) / 2, 0), hz = p.W / 2;
    const dir = new T.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)), up = new T.Vector3(0, 1, 0), right = new T.Vector3().crossVectors(up, dir).normalize(), u2 = new T.Vector3().crossVectors(dir, right);
    // 화면에 실제로 보이는 테두리를 재서 가운데로 옮기고, 가로세로 중 먼저 닿는 쪽에 꽉 차게 다가간다
    const pts = [], push = (X, Y, Z) => { for (const z of [-Z, Z]) pts.push(new T.Vector3(X, Y, z)); }, fit = asp < 1.2 && !tail ? 1.02 : .95; for (const X of [x0, x1]) for (const Y of [y0, whole || slant ? p.cowl - p.G : y1]) push(X, Y, hz); if (whole) { push(p.a - .3, y1 - .12, hz * .66); push(p.f - 1.2, y1, hz * .66); push(x0, y1 - .1, hz * .7); } if (side > hz) pts.push(new T.Vector3(x0, y0, side), new T.Vector3(-.2, y0, side)); /* 옆 바닥에 둔 부품 */ if (slant) { push(p.a - .3, y1, hz * .66); push(Math.min(x1, p.f - 1.2), y1, hz * .66); for (const q of lid()) pts.push(q); } if (preset === 'back') push(0, y1 + (p.sedan ? .2 : .35), hz * .7); /* 열린 트렁크 문 */
    let dist = 6; for (let i = 0; i < 6; i++) { let l = 9, r = -9, b = 9, u = -9; for (const q of pts) { const v = q.clone().sub(c), z = dist - v.dot(dir), X = v.dot(right) / z / (tan * asp), Y = v.dot(u2) / z / tan; l = Math.min(l, X); r = Math.max(r, X); b = Math.min(b, Y); u = Math.max(u, Y); } c.addScaledVector(right, (l + r) / 2 * dist * tan * asp).addScaledVector(u2, (b + u) / 2 * dist * tan); dist = Math.max(3, dist * Math.max((r - l) / 2, (u - b) / 2) / fit); }
    dist /= zoom; cam.aspect = asp; cam.position.copy(c).addScaledVector(dir, dist); cam.lookAt(c); cam.updateProjectionMatrix();
    ren.render(scene, cam);
    draw(w, h);
  }
  function draw(w, h) { // 3D 위에 치수선과 이름표를 얹는다
    const at = p => { const v = new T.Vector3(p[0] * M, p[1] * M, p[2] * M).project(cam); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h]; }, on = !hide;
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    const L = on ? marks.lines.map(l => [...at(l[0]), ...at(l[1])].map(n => n.toFixed(1))) : [], one = (l, c) => `<line class="${c}" x1="${l[0]}" y1="${l[1]}" x2="${l[2]}" y2="${l[3]}"/>`;
    svg.innerHTML = L.map(l => one(l, 'halo')).join('') + L.map(l => one(l, '')).join('');
    for (const q of marks.tags) { q.e.hidden = !on; if (!on) continue; const [X, Y] = at(q.p), bw = q.e.offsetWidth; q.e.style.transform = `translate(${Math.max(8, Math.min(w - bw - 8, X - bw / 2)).toFixed(1)}px,${Math.max(4, Math.min(h - 36, Y + q.dy)).toFixed(1)}px)`; }
  }
  const ask = () => { if (!dirty) { dirty = true; requestAnimationFrame(() => { if (dirty) render(); }); } };
  // 한 손가락으로 돌리고 두 손가락을 벌려 키운다
  let drag = null, pinch = null; const api = {}, down = new Map(), size = k => { zoom = Math.max(.6, Math.min(4, k)); ask(); };
  const grip = () => { const p = [...down.values()]; pinch = p.length > 1 ? [Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) || 1, zoom] : null; drag = p.length === 1 ? [...p[0], az, el] : null; };
  host.addEventListener('pointerdown', e => { down.set(e.pointerId, [e.clientX, e.clientY]); host.setPointerCapture(e.pointerId); grip(); });
  host.addEventListener('pointermove', e => {
    if (!down.has(e.pointerId)) return; down.set(e.pointerId, [e.clientX, e.clientY]);
    if (pinch) { const p = [...down.values()]; size(pinch[1] * Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) / pinch[0]); return; }
    if (Math.hypot(e.clientX - drag[0], e.clientY - drag[1]) < 4 && !drag[4]) return; drag[4] = true; // 살짝 스친 것은 돌린 것이 아니다
    az = drag[2] - (e.clientX - drag[0]) * .008; el = Math.max(.02, Math.min(1.5, drag[3] + (e.clientY - drag[1]) * .006)); if (api.onturn) api.onturn(); ask();
  });
  for (const n of ['pointerup', 'pointercancel']) host.addEventListener(n, e => { down.delete(e.pointerId); grip(); });
  host.addEventListener('touchmove', e => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); }, { passive: false }); // 벌리는 동안 화면이 밀리지 않게 한다
  host.addEventListener('keydown', e => { const k = { ArrowLeft: [.12, 0], ArrowRight: [-.12, 0], ArrowUp: [0, .08], ArrowDown: [0, -.08] }[e.key]; if (!k) return; e.preventDefault(); az += k[0]; el = Math.max(.02, Math.min(1.5, el + k[1])); if (api.onturn) api.onturn(); ask(); });
  const seen = new ResizeObserver(ask); seen.observe(host);
  return Object.defineProperties(api, Object.getOwnPropertyDescriptors({ // assign은 get을 그때 값으로 굳혀 버린다
    show(v, sp, o, p, x) { build(v, sp); setBox(o, p, x); ask(); },
    time(x) { t = x; ask(); },
    paint(o) { if (o === paint) return; paint = o; if (car && !car.setPaint(o)) { key = ''; build(V, S); } ask(); }, // 색만 바꾼다. 공용 모형은 색을 그림에 칠하므로 다시 만든다
    zoom(k) { size(zoom * k); },
    camera(n) { preset = n; [az, el] = VIEW[n]; zoom = 1; cutaway(); ask(); },
    get at() { return t; },
    get look() { return [preset, az, el, zoom]; }, set look(x) { [preset, az, el, zoom] = x; cutaway(); ask(); }, // 보던 각도와 크기
    mark(lines, tags) { for (const q of marks.tags) q.e.remove(); marks = { lines, tags: tags.map(q => { const e = document.createElement('div'); e.className = 'tag'; e.textContent = q.text; host.appendChild(e); return { e, p: q.p, dy: q.dy || 0 }; }) }; ask(); },
    marks(on) { hide = !on; ask(); },
    // 지금 장면을 시각 x로 그려 작은 그림에 담는다. 보던 각도와 시각은 되돌린다
    snap(canvas, x) { const was = [t, az, el, zoom]; [az, el] = VIEW[preset]; zoom = 1; t = x; render(); const d = ren.domElement, h = Math.min(300, d.height), w = Math.round(h * d.width / d.height), c = canvas.getContext('2d'); canvas.width = w; canvas.height = h; if (w && h) c.drawImage(d, 0, 0, w, h); [t, az, el, zoom] = was; ask(); },
  }));
}
})(window);
