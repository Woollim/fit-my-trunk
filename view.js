// 3D 화면. 판정 결과(space, pose)를 그대로 그린다. 1 단위 = 1m, x 앞쪽, y 위, z 가까운 쪽
(function (g) {
const M = .001;
g.View = function (host) {
  if (!g.THREE) return null;
  const T = g.THREE; let ren;
  try { ren = new T.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { return null; }
  ren.setPixelRatio(Math.min(2, devicePixelRatio || 1)); host.appendChild(ren.domElement);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 60);
  scene.add(new T.HemisphereLight(0xffffff, 0x8aa4e8, .85)); const sun = new T.DirectionalLight(0xffffff, .55); sun.position.set(-2, 5, 4); scene.add(sun);
  const tags = [0, 1].map(() => { const e = document.createElement('div'); e.className = 'tag'; e.hidden = true; host.appendChild(e); return { e, p: new T.Vector3() }; });
  let car = null, box = null, S = null, pose = null, opt = null, t = 1, az = -.62, el = .42, zoom = 1, preset = 'iso', dirty = false;
  const mat = (c, o) => new T.MeshLambertMaterial({ color: c, transparent: o < 1, opacity: o == null ? 1 : o, side: T.DoubleSide, depthWrite: o == null || o >= 1 });
  const slab = (grp, x0, x1, y0, y1, z0, z1, m) => { const b = new T.Mesh(new T.BoxGeometry((x1 - x0) * M, (y1 - y0) * M, (z1 - z0) * M), m); b.position.set((x0 + x1) / 2 * M, (y0 + y1) / 2 * M, (z0 + z1) / 2 * M); grp.add(b); return b; };
  const rod = (grp, a, b, r, m) => { const A = new T.Vector3(...a).multiplyScalar(M), B = new T.Vector3(...b).multiplyScalar(M), d = B.clone().sub(A), c = new T.Mesh(new T.CylinderGeometry(r * M, r * M, d.length(), 8), m); c.position.copy(A).add(B).multiplyScalar(.5); c.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); grp.add(c); return c; };
  function rounded(pts, r) { // 모서리를 둥글린 다각형
    const s = new T.Shape(), n = pts.length, v = pts.map(p => new T.Vector2(p[0] * M, p[1] * M));
    for (let i = 0; i < n; i++) {
      const p = v[(i + n - 1) % n], c = v[i], q = v[(i + 1) % n], k = (pts[i][2] == null ? r : pts[i][2]) * M;
      const a = c.clone().add(p.clone().sub(c).setLength(Math.min(k, p.distanceTo(c) / 2.05))), b = c.clone().add(q.clone().sub(c).setLength(Math.min(k, q.distanceTo(c) / 2.05)));
      i ? s.lineTo(a.x, a.y) : s.moveTo(a.x, a.y); s.quadraticCurveTo(c.x, c.y, b.x, b.y);
    }
    s.closePath(); return s;
  }
  function build(v, sp) {
    if (car) { scene.remove(car); car.traverse(o => { o.geometry && o.geometry.dispose(); o.material && o.material.dispose(); }); }
    S = sp; car = new T.Group(); scene.add(car);
    const G = -sp.ground, W = sp.floorW, hw = W / 2, type = v.bodyType, sedan = type === 'sedan';
    const L1 = v.seatModes[1].floorLength.value, L0 = v.seatModes[0].floorLength.value, half = Math.max(hw, sp.openW / 2) + 150;
    const F = L1 + { sedan: 2600, hatch: 1950, suv: 2350, wagon: 2500, van: 2300 }[type], top = sp.sill + sp.oh;
    const roof = Math.max(G + { sedan: 1440, hatch: 1560, suv: 1680, wagon: 1480, van: 1800 }[type], top + (sedan ? 350 : 110));
    const hood = G + (sedan ? 930 : type === 'van' ? 1080 : 1040);
    const back = sedan ? [[-190, G + 560], [-200, sp.sill + 60], [-130, top + 40], [sp.rake + 150, top + 95, 200], [L0 + 520, roof, 700]] : [[-190, G + 480], [-170, sp.sill + 20], [-90, sp.sill + sp.oh * .55, 200], [sp.rake + 30, roof, 220]];
    const body = rounded([[-160, G + 270], ...back, [L1 + 420, roof - 10, 600], [L1 + 1150, hood + 20, 250], [F - 230, hood - 160, 300], [F, G + 520, 150], [F - 60, G + 230]], 90);
    const rw = [L0 * .42 + 120, G + 335], fw = [F - 880, G + 335];
    for (const w of [rw, fw]) { const h = new T.Path(); h.absarc(w[0] * M, w[1] * M, .375, 0, Math.PI * 2, true); body.holes.push(h); }
    const paint = mat(0x8fb2ff), far = new T.Mesh(new T.ExtrudeGeometry(body, { depth: .05, bevelEnabled: false, curveSegments: 10 }), paint); far.position.z = -(half + 50) * M; car.add(far);
    const glassTop = roof - 90, belt = Math.max(hood + 40, sedan ? top + 60 : G + 1010);
    const glass = new T.Mesh(new T.ShapeGeometry(rounded(sedan ? [[sp.rake + 560, belt], [L0 + 560, glassTop, 200], [L1 + 400, glassTop, 200], [L1 + 960, belt, 60]] : [[sp.rake + 120, belt], [sp.rake + 200, glassTop, 120], [L1 + 400, glassTop, 200], [L1 + 960, belt, 60]], 60)), mat(0x24439a)); glass.position.z = -(half - 6) * M; car.add(glass);
    const edge = new T.LineLoop(new T.BufferGeometry().setFromPoints(body.getPoints(10)), new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .55 })); edge.position.z = half * M; car.add(edge);
    const tyre = mat(0x10183a), rim = mat(0xdfe8ff);
    for (const w of [rw, fw]) for (const [r, d, m] of [[335, 200, tyre], [215, 212, rim]]) { const c = new T.Mesh(new T.CylinderGeometry(r * M, r * M, d * M, 32), m); c.rotation.x = Math.PI / 2; c.position.set(w[0] * M, w[1] * M, -(half - 60) * M); car.add(c); }
    // 짐칸
    const fl = mat(0x33457f), seat = mat(0xe8edfb), seatD = mat(0xc3cfee), wall = mat(0xffffff, .16);
    slab(car, 0, L0, -40, 0, -hw, hw, fl); slab(car, -60, 0, -40, sp.sill, -sp.openW / 2, sp.openW / 2, mat(0xffffff));
    slab(car, 0, L0, 0, sp.H, -hw - 12, -hw, wall);
    const lean = (x, y, h, th, z0, z1, m) => { const b = new T.Group(); b.position.set(x * M, y * M, 0); b.rotation.z = Math.atan(1 / 4.7); slab(b, 0, th, 0, h, z0, z1, m); car.add(b); return b; };
    if (sp.folded) { slab(car, L0, sp.L - 200, -90, sp.step, -hw, hw, seat); slab(car, sp.L - 200, sp.L, -90, sp.step - 25, -hw, hw, seatD); }
    else { lean(sp.L, 0, Math.min(sp.H + 80, 620), 130, -hw - 40, hw + 40, seat); slab(car, sp.L + 60, sp.L + 560, -120, 60, -hw - 40, hw + 40, seatD); }
    const fx = sp.folded ? sp.L : L1; for (const s of [-1, 1]) { const c = s * W * .27; const b = lean(fx, -60, 640, 120, c - 235, c + 235, seat); slab(b, 10, 100, 660, 840, c - 130, c + 130, seatD); slab(car, fx + 60, fx + 540, -150, 0, c - 235, c + 235, seatD); }
    // 입구 테두리와 2열 위 보
    const fr = mat(0xffffff), o = sp.openW / 2, a = [0, sp.sill], b = [sp.rake, top];
    rod(car, [a[0], a[1], -o], [a[0], a[1], o], 14, fr); rod(car, [b[0], b[1], -o], [b[0], b[1], o], 14, fr); for (const s of [-o, o]) rod(car, [a[0], a[1], s], [b[0], b[1], s], 14, fr);
    if (sp.folded && sedan) slab(car, L0 - 150, L0 + 80, sp.step + sp.passH, sp.step + sp.passH + 45, -hw, hw, mat(0xffffff, .5));
    const sh = new T.Mesh(new T.PlaneGeometry((F + 900) * M, (half * 2 + 500) * M), mat(0x0a1f66, .28)); sh.rotation.x = -Math.PI / 2; sh.position.set((F - 200) / 2 * M, G * M - .002, 0); car.add(sh);
    car.userData = { F, roof, G, half };
  }
  function setBox(o, p) {
    if (box) { scene.remove(box); box.traverse(q => { q.geometry && q.geometry.dispose(); }); box = null; }
    opt = o; pose = p; if (!o) return;
    const geo = new T.BoxGeometry(o.l * M, o.h * M, o.w * M); box = new T.Group();
    box.add(new T.Mesh(geo, new T.MeshLambertMaterial({ color: p ? 0xffd21f : 0xff7a5c, transparent: !p, opacity: p ? 1 : .85 })), new T.LineSegments(new T.EdgesGeometry(geo), new T.LineBasicMaterial({ color: 0x10183a })));
    scene.add(box);
  }
  function place() {
    if (!box) return;
    if (!pose) { box.quaternion.identity(); box.position.set((-opt.l / 2 - 120) * M, (S.sill + opt.h / 2 + 10) * M, 0); return; }
    const P = pose.path, f = t * (P.length - 1), i = Math.min(P.length - 1, Math.floor(f)), k = f - i, A = P[i], B = P[Math.min(P.length - 1, i + 1)], mix = q => A[q] + (B[q] - A[q]) * k;
    const e = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), mix('a'));
    e.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), pose.roll)).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), pose.yaw));
    box.quaternion.copy(e); box.position.set(mix('x') * M, mix('z') * M, 0);
  }
  function render() {
    dirty = false; const w = host.clientWidth, h = host.clientHeight; if (!w || !h || !car) return;
    if (ren.domElement.width !== Math.round(w * ren.getPixelRatio()) || ren.domElement.height !== Math.round(h * ren.getPixelRatio())) ren.setSize(w, h, false);
    place();
    const u = car.userData, out = opt ? opt.l + 250 : 900, x0 = -Math.min(out, 2100) * .55, x1 = preset === 'side' ? u.F : S.L + 1250, asp = w / h, tan = Math.tan(cam.fov * Math.PI / 360);
    const sx = (x1 - x0) * M, sy = (u.roof - u.G) * M, sz = u.half * 2 * M;
    const wide = Math.abs(Math.cos(az)) * sx + Math.abs(Math.sin(az)) * sz, tall = Math.cos(el) * sy + Math.sin(el) * (Math.abs(Math.sin(az)) * sx + Math.abs(Math.cos(az)) * sz);
    const dist = (Math.max(wide / asp, tall) / 2 / tan * .84 + (Math.abs(Math.sin(az)) * sx + Math.abs(Math.cos(az)) * sz) / 2 * Math.cos(el)) / zoom;
    const c = new T.Vector3((x0 + x1) / 2 * M, (u.roof + u.G) / 2 * M, 0);
    cam.aspect = asp; cam.up.set(0, 1, 0); cam.position.set(c.x + dist * Math.sin(az) * Math.cos(el), c.y + dist * Math.sin(el), dist * Math.cos(az) * Math.cos(el)); cam.lookAt(c); cam.updateProjectionMatrix();
    ren.render(scene, cam);
    for (const g of tags) if (!g.e.hidden) { const q = g.p.clone().project(cam), X = (q.x + 1) / 2 * w, Y = (1 - q.y) / 2 * h, bw = g.e.offsetWidth; g.e.style.transform = `translate(${Math.max(4, Math.min(w - bw - 4, X - bw / 2))}px,${Math.max(4, Math.min(h - 32, Y - 14))}px)`; }
  }
  const ask = () => { if (!dirty) { dirty = true; requestAnimationFrame(render); } };
  let drag = null;
  host.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY, az, el]; host.setPointerCapture(e.pointerId); });
  host.addEventListener('pointermove', e => { if (!drag) return; az = drag[2] - (e.clientX - drag[0]) * .008; el = Math.max(.02, Math.min(1.5, drag[3] + (e.clientY - drag[1]) * .006)); preset = ''; api.onturn && api.onturn(); ask(); });
  for (const n of ['pointerup', 'pointercancel']) host.addEventListener(n, () => { drag = null; });
  const seen = new ResizeObserver(ask); seen.observe(host);
  const api = {
    show(v, sp, o, p) { build(v, sp); setBox(o, p); ask(); },
    time(x) { t = x; ask(); },
    zoom(k) { zoom = Math.max(.6, Math.min(3, zoom * k)); ask(); },
    camera(n) { preset = n; [az, el] = { iso: [-.62, .42], side: [0, .04], back: [-Math.PI / 2 + .02, .16], top: [0, 1.5] }[n]; zoom = 1; ask(); },
    tag(i, text, p, hot) { const g = tags[i]; g.e.hidden = !text; if (text) { g.e.textContent = text; g.e.className = 'tag' + (hot ? ' hot' : ''); g.p.set(p[0] * M, p[1] * M, p[2] * M); } ask(); },
  };
  return api;
};
})(window);
