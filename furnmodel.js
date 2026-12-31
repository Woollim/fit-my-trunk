// 가구 모형. shape.js의 생김새와 바깥 치수(mm)로 판재, 다리, 쿠션을 만들어 붙인다. 외부 모델이나 이미지는 쓰지 않는다.
// 좌표: x 가로, y 위, z 앞(서랍과 문이 있는 쪽). 원점은 상자 가운데. 모든 꼭짓점을 바깥 치수 안으로 눌러 판정한 크기를 넘지 않는다.
(function (g) {
const PI = Math.PI, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k;
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = c => clamp(Math.round(c * k), 0, 255); return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(c => f(c).toString(16).padStart(2, '0')).join(''); };
const rows = list => { const r = list.map(s => ({ cells: s.replace(/\d/g, ''), k: +(s.match(/\d/) || [1])[0] })), t = r.reduce((a, b) => a + b.k, 0); let y = 1; return r.map(q => { const y1 = y; y -= q.k / t; return { cells: q.cells, y0: Math.max(0, y), y1 }; }); };

// ---- 무늬. 밝기만 담고 색은 재질이 입힌다
const maps = {};
function texture(T, kind) {
  if (maps[kind]) return maps[kind]; if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'), W = c.width = kind === 'wood' ? 512 : 128, H = c.height = kind === 'wood' ? 256 : 128, x = c.getContext('2d'); let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  x.fillStyle = kind === 'wood' ? '#ededed' : '#e4e4e4'; x.fillRect(0, 0, W, H);
  if (kind === 'wood') { // u가 결 방향. 양 끝이 이어지도록 한 바퀴 도는 사인만 쓴다
    for (let i = 0; i < 150; i++) { const y = rnd() * H, a = 1 + rnd() * 5, b = rnd() * 6.28, n = 1 + Math.floor(rnd() * 2), dark = rnd() < .75; x.strokeStyle = dark ? `rgba(70,45,25,${.04 + rnd() * .15})` : 'rgba(255,255,255,.35)'; x.lineWidth = .5 + rnd() * 2.2; for (const o of [-H, 0, H]) { x.beginPath(); for (let u = 0; u <= W; u += 16) { const v = y + o + Math.sin(u / W * 6.2832 * n + b) * a; u ? x.lineTo(u, v) : x.moveTo(u, v); } x.stroke(); } }
    for (let i = 0; i < 420; i++) { x.fillStyle = `rgba(60,38,20,${.08 + rnd() * .14})`; x.fillRect(rnd() * W, rnd() * H, 6 + rnd() * 22, .8); }
  } else if (kind === 'fabric') { for (let i = 0; i < 32; i++) for (let k = 0; k < 32; k++) { const v = 200 + ((i + k) % 2 ? 30 : -8) + rnd() * 26; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(i * 4, k * 4, 4, 4); } }
  else { for (let i = 0; i < 900; i++) { const v = rnd() < .5 ? 0 : 255; x.fillStyle = `rgba(${v},${v},${v},.10)`; x.beginPath(); x.arc(rnd() * W, rnd() * H, 1 + rnd() * 3, 0, 7); x.fill(); } }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; t.anisotropy = 4; return maps[kind] = t;
}
const SCALE = { wood: [900, 420], fabric: [110, 110], leather: [160, 160] }; // 무늬 한 장이 덮는 크기 mm
const LOOKS = { paint: { roughness: .5 }, wood: { roughness: .62 }, fabric: { roughness: .95, envMapIntensity: .5 }, leather: { roughness: .42 }, metal: { roughness: .34, metalness: .55 }, plastic: { roughness: .42 }, dark: { roughness: .9, envMapIntensity: .3 }, glass: { roughness: .06, transparent: true, opacity: .26, depthWrite: false }, mirror: { roughness: .04, metalness: 1 }, screen: { roughness: .12 } };

// ---- 조각을 재질별로 모으는 통
function kit(T, W, H, D) {
  const bins = {}, lim = [W / 2, H / 2, D / 2]; let salt = 0;
  // geo는 mm. grain은 무늬의 u가 따라갈 축(0 x, 1 y, 2 z). ao는 꼭짓점 밝기
  function add(finish, color, geo, o = {}) {
    if (finish === 'paint' && o.plain) finish = 'plastic'; const key = finish + color, b = bins[key] || (bins[key] = { finish, color, p: [], n: [], c: [], t: [], i: [] }), P = geo.attributes.position, N = geo.attributes.normal, base = b.p.length / 3, sc = SCALE[finish] || [500, 500], off = finish === 'wood' ? (salt = (salt * 37 + 11) % 97) / 97 : 0;
    const gr = o.grain === undefined ? 0 : o.grain;
    for (let i = 0; i < P.count; i++) {
      const v = [P.getX(i), P.getY(i), P.getZ(i)], n = [N.getX(i), N.getY(i), N.getZ(i)], k = o.ao ? o.ao(v[0], v[1], v[2]) : 1; for (let a = 0; a < 3; a++) b.p.push(clamp(v[a], -lim[a], lim[a]) * .001);
      b.n.push(n[0], n[1], n[2]); b.c.push(k, k, k);
      const m = Math.abs(n[0]) > Math.max(Math.abs(n[1]), Math.abs(n[2])) ? 0 : Math.abs(n[1]) > Math.abs(n[2]) ? 1 : 2, ax = [0, 1, 2].filter(a => a !== m), u = ax.includes(gr) ? gr : ax[0], w = ax.find(a => a !== u); b.t.push(v[u] / sc[0] + off, v[w] / sc[1] + off * 1.7);
    }
    const I = geo.index; if (I) for (let i = 0; i < I.count; i++) b.i.push(base + I.getX(i)); else for (let i = 0; i < P.count; i++) b.i.push(base + i);
    geo.dispose();
  }
  // 모서리를 둥글린 상자
  function round(x0, x1, y0, y1, z0, z1, r, seg, puff) {
    const s = [Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)], c = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]; r = Math.max(.01, Math.min(r, s[0] / 2.01, s[1] / 2.01, s[2] / 2.01));
    const n = seg * 2 + (puff ? 5 : 1), q = new T.BoxGeometry(1, 1, 1, n, n, n), P = q.attributes.position, N = q.attributes.normal, inner = s.map(v => v / 2 - r);
    // 격자 칸을 모서리에 몰아 둔다: 바깥 seg칸은 둥근 부분, 나머지는 평평한 부분
    const at = (t, a) => { const k = Math.round((t + .5) * n), m = n - seg * 2; if (k <= seg) return [-1, 1 - k / seg, -inner[a]]; if (k >= n - seg) return [1, (k - n + seg) / seg, inner[a]]; return [0, 0, lerp(-inner[a], inner[a], (k - seg) / m)]; };
    for (let i = 0; i < P.count; i++) {
      const e = [P.getX(i), P.getY(i), P.getZ(i)].map(at), v = e.map(q => q[0] * Math.tan(q[1] * PI / 4)), l = Math.hypot(v[0], v[1], v[2]) || 1, d = v.map(q => q / l), p = e.map((q, a) => q[2] + d[a] * r);
      if (puff) { const f = 1 - puff * (1 - (1 - Math.pow(Math.abs(2 * p[0] / s[0]), 2.4)) * (1 - Math.pow(Math.abs(2 * p[2] / s[2]), 2.4))); p[1] *= f; }
      P.setXYZ(i, c[0] + p[0], c[1] + p[1], c[2] + p[2]); N.setXYZ(i, d[0], d[1], d[2]);
    }
    if (puff) q.computeVertexNormals(); return q;
  }
  const box = (finish, color, x0, x1, y0, y1, z0, z1, o = {}) => { if (x1 - x0 < .5 || y1 - y0 < .5 || z1 - z0 < .5) return; const s = [x1 - x0, y1 - y0, z1 - z0]; add(finish, color, round(x0, x1, y0, y1, z0, z1, o.r === undefined ? 3 : o.r, o.seg || 1, o.puff), { grain: s.indexOf(Math.max(...s)), ...o }); };
  const pad = (finish, color, x0, x1, y0, y1, z0, z1, r, puff = .12, o) => box(finish, color, x0, x1, y0, y1, z0, z1, { r, seg: 3, puff, ...o });
  // p에서 q까지 가는 원기둥
  function rod(finish, color, p, q, r0, r1 = r0, seg = 12, o) { const a = new T.Vector3(...p), b = new T.Vector3(...q), d = b.clone().sub(a); if (!(d.length() > 1) || !(r0 > 0 && r1 > 0)) return; const geo = new T.CylinderGeometry(r1, r0, d.length(), seg); geo.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize()))); geo.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); add(finish, color, geo, { grain: 1, ...o }); }
  const ball = (finish, color, x, y, z, r, sy = 1) => { const q = new T.SphereGeometry(r, 14, 10); q.scale(1, sy, 1); q.translate(x, y, z); add(finish, color, q); };
  // 띠를 옆모습(z, y) 길을 따라 굽힌다. 두께 t, 가로 x0~x1
  function strip(finish, color, pts, x0, x1, t, o = {}) {
    const cv = new T.CatmullRomCurve3(pts.map(([z, y]) => new T.Vector3(0, y, z)), !!o.closed, 'catmullrom', o.tension === undefined ? .5 : o.tension), n = o.n || 40, P = [], I = [], C = cv.getSpacedPoints(n);
    for (let i = 0; i <= n; i++) { const a = C[o.closed ? (i + n - 1) % n : Math.max(0, i - 1)], b = C[o.closed ? (i + 1) % n : Math.min(n, i + 1)], d = b.clone().sub(a).normalize(), m = [-d.z, d.y], c = C[i]; for (const [x, k] of [[x0, -1], [x1, -1], [x1, 1], [x0, 1]]) P.push([x, c.y + m[0] * k * t / 2, c.z + m[1] * k * t / 2]); }
    const v = [], quad = (a, b, c, d) => { const k = v.length / 3; for (const q of [a, b, c, d]) v.push(...P[q]); I.push(k, k + 1, k + 2, k, k + 2, k + 3); };
    for (let e = 0; e < 4; e++) { const k = v.length / 3, f = (e + 1) % 4; for (let i = 0; i <= n; i++) v.push(...P[i * 4 + e], ...P[i * 4 + f]); for (let i = 0; i < n; i++) { const a = k + i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    if (!o.closed) { quad(0, 1, 2, 3); const e = n * 4; quad(e + 3, e + 2, e + 1, e); }
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(v, 3)); q.setIndex(I); q.computeVertexNormals(); add(finish, color, q, { grain: 2, ...o });
  }
  const tube = (finish, color, pts, r, o = {}) => { const cv = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), !!o.closed, 'catmullrom', o.tension === undefined ? .08 : o.tension); add(finish, color, new T.TubeGeometry(cv, o.n || 48, r, 8, !!o.closed), { grain: 1, ...o }); };
  const disc = (finish, color, x, y, z, r, h, axis, seg = 36, o) => { const q = new T.CylinderGeometry(r, r, h, seg); if (axis === 'z') q.rotateX(PI / 2); if (axis === 'x') q.rotateZ(PI / 2); q.translate(x, y, z); add(finish, color, q, o); };
  function group() {
    const G = new T.Group(); G.userData.tris = 0;
    for (const b of Object.values(bins)) {
      const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3)); q.setAttribute('color', new T.Float32BufferAttribute(b.c, 3)); q.setAttribute('uv', new T.Float32BufferAttribute(b.t, 2)); q.setIndex(b.i);
      const l = LOOKS[b.finish] || LOOKS.paint, map = SCALE[b.finish] ? texture(T, b.finish) : null, c = new T.Color(b.color).convertSRGBToLinear();
      const m = new T.MeshStandardMaterial({ color: c, vertexColors: true, envMapIntensity: .62, side: T.DoubleSide, ...l, ...(map && { map }) }); if (map && b.finish !== 'wood') { m.bumpMap = map; m.bumpScale = .0012; }
      const mesh = new T.Mesh(q, m); mesh.castShadow = b.finish !== 'glass'; mesh.receiveShadow = true; if (b.finish === 'glass') mesh.renderOrder = 3; G.add(mesh); G.userData.tris += b.i.length / 3;
    }
    return G;
  }
  return { add, round, box, pad, rod, ball, strip, tube, disc, group };
}

// ---- 공통 부품
const HOLD = { knob: 24, bar: 26 }; // 손잡이가 앞으로 나오는 만큼 앞면을 안으로 들인다
const EDGE = '#2f2d2b';
// 앞면: 칸막이, 서랍, 문. 상자 x0~x1, y0~y1, 뒤 z0, 앞면 z1
function front(k, s, list, x0, x1, y0, y1, z0, z1, o = {}) {
  const t = o.t || 18, R = rows(list), H = y1 - y0, wood = s.frontFinish || (s.frontColor !== s.color && s.finish === 'wood' ? 'paint' : s.finish), fc = s.frontColor, gap = 6, in2 = z => clamp(1 - (z1 - z) / Math.max(1, z1 - z0) * .5, .5, 1), depth = (x, y, z) => in2(z);
  R.forEach((r, i) => {
    const a = y0 + H * r.y0, b = y0 + H * r.y1, n = r.cells.length, cw = (x1 - x0) / n, up = i === 0 ? 0 : t / 2, dn = i === R.length - 1 ? 0 : t / 2;
    if (i) k.box(s.finish, s.color, x0, x1, b - t / 2, b + t / 2, z0, z1 - (/^O/.test(r.cells + R[i - 1].cells) || r.cells.includes('O') || R[i - 1].cells.includes('O') ? 2 : 26), { ao: depth, r: 2 });
    [...r.cells].forEach((c, j) => {
      const l = x0 + cw * j, q = l + cw, open = c === 'O' || c === 'G', prev = j && r.cells[j - 1], cl = l + (j ? t / 2 : 0), cq = q - (j < n - 1 ? t / 2 : 0);
      if (j) k.box(s.finish, s.color, l - t / 2, l + t / 2, a + dn, b - up, z0, z1 - (open || prev === 'O' ? 3 : 26), { ao: depth, r: 2 });
      if (open && !s.openBack) k.box(s.finish, s.color, cl, cq, a + dn, b - up, z0, z0 + 5, { r: .5, ao: () => .55 });
      if (c === 'G') { const m = Math.max(1, Math.round((b - a) / 340)); for (let e = 1; e < m; e++) { const y = lerp(a, b, e / m); k.box(s.finish, s.color, cl, cq, y - 8, y + 8, z0 + 6, z1 - 40, { ao: depth, r: 1 }); } }
      if (c === 'O') return;
      // 칸 전체를 덮는 앞판. 틈으로 어두운 안쪽이 보인다
      const g0 = gap / 2, own = !(o.flushTop && !i), f0 = l + (j ? g0 : 1), f1 = q - (j < n - 1 ? g0 : 1), grip = s.handle === 'gap' && own ? Math.min(24, (b - a) * .16) : 0, h0 = a + (i < R.length - 1 ? g0 : 1), h1 = b - (i ? g0 : 1) - (c === 'D' ? grip : 0), zf = z1 - 19;
      if (c !== 'G') !o.bare && k.box('dark', shade(s.color, grip || s.handle === 'gap' ? .76 : .36), cl, cq, a + dn, b - up, zf - 14, zf - 9, { r: .5 });
      if (c === 'G') { const e = Math.min(48, cw * .16); for (const [p, w, u, v] of [[f0, f0 + e, h0, h1], [f1 - e, f1, h0, h1], [f0 + e, f1 - e, h0, h0 + e], [f0 + e, f1 - e, h1 - e, h1]]) k.box(wood, fc, p, w, u, v, zf, z1); k.box('glass', '#cfe0e6', f0 + e, f1 - e, h0 + e, h1 - e, zf + 6, zf + 11, { r: .5 }); }
      else if (c === 'M') { k.box(wood, fc, f0, f1, h0, h1, zf, z1 - 3); k.box('mirror', '#dfe6ea', f0 + 14, f1 - 14, h0 + 14, h1 - 14, z1 - 4, z1, { r: 1 }); }
      else k.box(wood, fc, f0, f1, h0, h1, zf, z1, { r: 3, grain: c === 'P' ? 1 : 0 });
      // 손잡이
      const hc = o.metalFront ? '#8e9296' : s.handleColor || EDGE, mx = (f0 + f1) / 2, my = (h0 + h1) / 2;
      if (c === 'D') { if (s.handle === 'knob') for (const x of f1 - f0 > 700 ? [lerp(f0, f1, .22), lerp(f0, f1, .78)] : [mx]) { k.rod('metal', hc, [x, my, z1 - 1], [x, my, z1 + 12], 6); k.ball('metal', hc, x, my, z1 + 14, 13, 1); }
        if (s.handle === 'bar') { const w = Math.min(160, (f1 - f0) * .3); k.rod('metal', hc, [mx - w / 2, my, z1 + 19], [mx + w / 2, my, z1 + 19], 5.5); for (const x of [-1, 1]) k.rod('metal', hc, [mx + x * w * .4, my, z1 - 1], [mx + x * w * .4, my, z1 + 19], 4.5); } }
      else { // 문은 가운데에서 만나는 쪽에 손잡이가 온다
        const right = n === 1 ? !o.hingeRight : j % 2 === 0 && !(n % 2 && j === n - 1), x = right ? f1 - 34 : f0 + 34, y = o.high === undefined ? (h1 - h0 > 1100 ? lerp(h0, h1, .48) : h1 - Math.min(110, (h1 - h0) * .25)) : lerp(h0, h1, i ? .82 : .18);
        if (s.handle === 'knob') { k.rod('metal', hc, [x, y, z1 - 1], [x, y, z1 + 12], 6); k.ball('metal', hc, x, y, z1 + 14, 13); }
        if (s.handle === 'bar') { const w = Math.min(h1 - h0 > 900 ? 260 : 130, (h1 - h0) * .4); k.rod('metal', hc, [x, y - w / 2, z1 + 19], [x, y + w / 2, z1 + 19], 5.5); for (const e of [-1, 1]) k.rod('metal', hc, [x, y + e * w * .4, z1 - 1], [x, y + e * w * .4, z1 + 19], 4.5); }
        if (s.handle === 'gap') { const e = right ? f1 : f0; o.metalFront ? k.box('dark', '#55595e', right ? e - 13 : e, right ? e : e + 13, h0 + 14, h1 - 14, z1 - 10, z1 + .6, { r: 1 }) : own && k.box('dark', shade(s.color, .72), f0 + 2, f1 - 2, h1 - Math.min(26, (h1 - h0) * .1), h1 + .5, z1 - 14, z1 + .6, { r: .5 }); }
      }
    });
  });
}
const legSize = (s, h) => s.legs === 'none' ? 0 : s.legHeight || (s.legs === 'plinth' ? Math.min(60, h * .08) : s.legs === 'caster' ? 60 : Math.min(150, h * .25));
// 네 귀퉁이 다리. y0은 바닥, y1은 다리 위
function legs(k, s, x0, x1, y0, y1, z0, z1, o = {}) {
  const f = s.legFinish, c = s.legColor, h = y1 - y0, w = o.w || 45, L = s.legs, xs = s.midLeg ? [x0, (x0 + x1 - w) / 2, x1 - w] : [x0, x1 - w];
  if (h < 5 || L === 'none') return;
  if (L === 'plinth') { k.box(s.finish, shade(s.color, .93), x0 + 4, x1 - 4, y0, y1 + 1, z0 + 10, z1 - 22, { r: 1, ao: (x, y) => y < (y0 + y1) / 2 ? .75 : .9 }); return; }
  if (L === 'panel') { for (const x of xs) k.box(f, c, x, x + Math.min(w, 40), y0, y1, z0, z1, { grain: 1 }); return; }
  if (L === 'caster') { for (const x of [x0 + 30, x1 - 30]) for (const z of [z0 + 30, z1 - 30]) { k.disc('plastic', '#33353a', x, y0 + 25, z, 25, 20, 'x', 20); k.rod('metal', '#8c9095', [x, y0 + 25, z], [x, y1, z], 7); } return; }
  if (L === 'pedestal') { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, r = Math.min(x1 - x0, z1 - z0) * .31; k.disc(f, c, cx, y0 + 10, cz, r, 20, 'y', 40); k.rod(f, c, [cx, y0 + 18, cz], [cx, y1, cz], Math.max(28, r * .16), Math.max(26, r * .14), 24); k.disc(f, c, cx, y1 - 8, cz, r * .55, 14, 'y', 32); return; }
  if (L === 'sled') { const r = 14; for (const x of o.only || [x0 + r, x1 - r]) k.tube(f, c, [[x, y1 - 2, z1 - r], [x, y0 + r, z1 - r], [x, y0 + r, z0 + r], [x, y1 - 2, z0 + r]].flatMap((p, i, a) => { const q = a[(i + 1) % 4]; return i === 3 ? [p] : [p, p.map((v, e) => lerp(v, q[e], .04)), p.map((v, e) => lerp(v, q[e], .96))]; }), r, { n: 60, tension: .02 }); return; }
  for (const x of xs) for (const z of [z0, z1 - w]) {
    const cx = x + w / 2, cz = z + w / 2, sx = Math.sign(cx - (x0 + x1) / 2), sz = Math.sign(cz - (z0 + z1) / 2);
    if (L === 'taper') { const r = Math.min(w / 2, 24), e = Math.min(h * .1, 34); k.rod(f, c, [cx + sx * (w / 2 - r * .55), y0, cz + sz * (w / 2 - r * .55)], [cx - sx * e, y1, cz - sz * e], r * .55, r, 14); }
    else if (L === 'metal') { const r = Math.min(14, w / 2); k.rod(f, c, [x0 > x - 1 ? x + r : x + w - r, y0 + 4, z === z0 ? z + r : z + w - r], [x0 > x - 1 ? x + r : x + w - r, y1, z === z0 ? z + r : z + w - r], r); k.rod('plastic', '#2a2b2e', [x0 > x - 1 ? x + r : x + w - r, y0, z === z0 ? z + r : z + w - r], [x0 > x - 1 ? x + r : x + w - r, y0 + 8, z === z0 ? z + r : z + w - r], r * .9); }
    else k.box(f, c, x, x + w, y0, y1, z, z + w, { grain: 1, r: 4 });
  }
}

// ---- 종류별 모양. W, H, D는 바깥 치수
const make = {
  // 책장, 서랍장, 옷장, 거실장, 냉장고: 상자에 앞면을 붙인다
  case(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, fridge = s.type === 'fridge', t = s.thick || (fridge ? 22 : 18), tt = s.topThick || t, lh = legSize(s, H), hp = HOLD[s.handle] && s.front.some(r => /[DPGM]/.test(r)) ? HOLD[s.handle] : 0, top = s.topColor !== s.color || s.topFinish !== s.finish, over = top ? 10 : 0, zf = z - hp, cx = x - over, post = s.legs === 'block' && lh > 0;
    if (fridge) k.box('dark', '#4b4f54', -x + 3, x - 3, -y + lh, y - 6, -z, zf - 60, { r: 6 });
    k.box(top ? s.topFinish : s.finish, top ? s.topColor : s.color, -x, x, y - tt, y, -z, top ? z : zf, { r: 3 });
    const yb = -y + lh, deep = (a, b, c) => clamp(1 - (zf - c) / D * .3, .7, 1);
    for (const e of [-1, 1]) k.box(s.finish, s.color, e < 0 ? -cx : cx - t, e < 0 ? -cx + t : cx, yb, y - tt, -z, zf, { grain: 1, r: 2, ao: (a, b, c) => Math.abs(a) > cx - 2 ? 1 : deep(a, b, c) });
    k.box(s.finish, s.color, -cx + t, cx - t, yb, yb + t, -z, zf - 1, { r: 2, ao: deep });
    if (!s.openBack && !fridge) k.box(s.finish, s.color, -cx + t, cx - t, yb + t, y - tt, -z, -z + 4, { r: .5 });
    const cover = s.front.every(r => !/O/.test(r)) && !s.front.some(r => /G/.test(r)), a = fridge ? 0 : t; // 문이나 서랍은 옆판 사이에 끼운다
    front(k, s, s.front, -cx + a, cx - a, yb + (cover ? 2 : t), y - tt - (cover ? 2 : 0), -z + 4, zf - (s.front.some(r => /O/.test(r)) && !cover ? 1 : fridge ? 0 : 2), { t: s.type === 'shelf' && s.thick ? Math.min(18, s.thick) : 18, metalFront: fridge, high: fridge ? 1 : undefined });
    legs(k, s, -cx, cx, -y, yb, -z, zf, { w: post ? 45 : 40 });
  },
  // 책상, 식탁, 화장대
  table(k, s, W, H, D) {
    const x = W / 2, z = D / 2, y = H / 2, mirror = s.type === 'vanity' && H > 1000, base = mirror ? Math.min(760, H * .56) : H, yt = -y + base, tt = s.topThick || (s.type === 'desk' ? 25 : Math.min(36, base * .09)), yu = yt - tt, lw = s.legs === 'block' ? clamp(Math.min(W, D) * .09, 40, 70) : 45, over = ['taper', 'metal'].includes(s.legs) ? 20 : 0, edge = s.edgeColor;
    if (s.round) { const q = new g.THREE.CylinderGeometry(1, 1, tt, 64); q.scale(x, 1, z); q.translate(0, yt - tt / 2, 0); k.add(s.topFinish, s.topColor, q, { grain: 0 }); }
    else { const i = edge ? 3 : 0; if (edge) k.box('wood', edge, -x, x, yu, yt - 1, -z, z, { r: 2 }); k.box(s.topFinish, s.topColor, -x + i, x - i, edge ? yt - 4 : yu, yt, -z + i, z - i, { r: edge ? 1 : Math.min(6, tt / 3) }); }
    const lx = s.round ? x * .72 : x, lz = s.round ? z * .72 : z, sides = { left: s.left, right: s.right }, cw = Math.min(W * .34, 420), has = s.left || s.right;
    for (const e of ['left', 'right']) if (sides[e]) { // 책상 아래 서랍장
      const a = e === 'left' ? -x : x - cw, b = a + cw, hp = HOLD[s.handle] || 0, zf = z - 4 - hp, t = 18; for (const q of [a, b - t]) k.box(s.finish, s.color, q, q + t, -y, yu, -z + 2, zf, { grain: 1, r: 2 }); k.box(s.finish, s.color, a + t, b - t, -y + 30, -y + 48, -z + 2, zf - 4, { r: 1 }); k.box(s.finish, s.color, a + t, b - t, -y, -y + 32, zf - 34, zf - 16, { r: 1 }); k.box(s.finish, s.color, a + t, b - t, -y + 30, yu, -z + 2, -z + 8, { r: .5 });
      front(k, s, sides[e], a + t, b - t, -y + 34, yu, -z + 6, zf, { flushTop: true });
    }
    if (s.mid) { const a = (s.left ? -x + cw : -lx + lw + over) + 2, b = (s.right ? x - cw : lx - lw * .7 - over) - 2, h = Math.min(120, base * .16), hp = HOLD[s.handle] || 0; k.box(s.finish, s.color, a, b, yu - h, yu - h + 12, -z + 60, z - 30 - hp, { r: 1 }); for (const q of [a, b - 14]) k.box(s.finish, s.color, q, q + 14, yu - h, yu, -z + 60, z - 26 - hp, { r: 1 }); front(k, s, [s.mid], a, b, yu - h, yu - 1, -z + 60, z - 6 - hp, { flushTop: true }); }
    else if (['block', 'taper'].includes(s.legs) && s.type !== 'desk' && !s.shelf && base > 500 && !s.round) for (const e of [-1, 1]) { const h = 70, i = over + lw * .3; k.box(s.legFinish, s.legColor, -lx + lw + i * .5, lx - lw - i * .5, yu - h, yu, e < 0 ? -lz + i : lz - i - 20, e < 0 ? -lz + i + 20 : lz - i, { r: 1, ao: () => .85 }); k.box(s.legFinish, s.legColor, e < 0 ? -lx + i : lx - i - 20, e < 0 ? -lx + i + 20 : lx - i, yu - h, yu, -lz + lw, lz - lw, { r: 1, ao: () => .85 }); }
    if (s.shelf) { const y1 = -y + base * (base < 420 ? .36 : .28); k.box(s.topFinish, s.topColor, -lx + 4, lx - 4, y1 - 16, y1 + 16, -lz + 6, lz - 6, { r: 2, ao: () => .85 }); }
    if (s.screen) { const h = Math.min(300, base * .42); k.box('paint', s.screen, -lx + lw, lx - lw, yu - h, yu - 4, -lz + 34, -lz + 50, { r: 2 }); }
    if (has && s.left && s.right) { /* 양쪽 서랍장이 다리다 */ }
    else if (has) { const q = { ...s, midLeg: false }; if (s.legs === 'sled') legs(k, q, -x, x, -y, yu, -z + 10, z - 10, { only: [s.left ? x - 16 : -x + 16] }); else legs(k, q, s.left ? x - lw : -x, s.left ? x : -x + lw, -y, yu, -z + 4, z - 4, { w: lw }); }
    else legs(k, s, -lx + over, lx - over, -y, yu, -lz + over, lz - over, { w: lw });
    if (['metal', 'sled'].includes(s.legs) && !has) for (const e of [-1, 1]) { k.box('metal', s.legColor, -lx + over + 14, lx - over - 14, yu - 28, yu, e < 0 ? -lz + over + 4 : lz - over - 24, e < 0 ? -lz + over + 24 : lz - over - 4, { r: 2 }); k.box('metal', s.legColor, e < 0 ? -lx + over + 4 : lx - over - 24, e < 0 ? -lx + over + 24 : lx - over - 4, yu - 28, yu, -lz + over + 14, lz - over - 14, { r: 2 }); }
    if (mirror) { const w = Math.min(W * .62, 620) / 2, a = yt + 14, b = y; k.box(s.finish, s.color, -w, w, a, b, -z + 4, -z + 24, { r: 6, seg: 2 }); k.box('mirror', '#dfe6ea', -w + 20, w - 20, a + 20, b - 20, -z + 23, -z + 26, { r: 1 }); for (const e of [-1, 1]) k.box(s.finish, s.color, e * w * .6 - 12, e * w * .6 + 12, yt - 2, a + 20, -z + 2, -z + 20, { r: 2 }); }
  },
  chair(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, back = s.type !== 'stool', sh = back ? clamp(H * .52, Math.min(H * .5, 400), 470) : H, ys = -y + sh, soft = s.seatColor !== s.color && ['fabric', 'leather'].includes(s.seatFinish || 'fabric'), ax = s.arms ? 30 : 0, sf = soft ? s.seatFinish || 'fabric' : s.finish, sc = s.seatColor || s.color;
    if (!back && s.round !== false && Math.abs(W - D) < 60) { const q = new g.THREE.CylinderGeometry(1, 1, 34, 48); q.scale(x, 1, z); q.translate(0, y - 17, 0); k.add(sf, sc, q); } else k.box(sf, sc, -x + ax, x - ax, ys - (soft ? 55 : 28), ys, -z + (back ? 30 : 0), z, { r: soft ? 22 : 9, seg: 3, puff: soft ? .12 : 0 });
    const i = W * .1, disc = !back && s.round !== false && Math.abs(W - D) < 60 ? W * .13 : 0; legs(k, { ...s, midLeg: false }, -x + disc + (s.legs === 'block' ? 4 : i * .3), x - disc - (s.legs === 'block' ? 4 : i * .3), -y, ys - (soft ? 45 : 26), back ? -z + 60 : -z + 6 + disc, z - (back ? 12 : 6) - disc, { w: 38 });
    if (back && ['taper', 'block'].includes(s.legs)) { for (const e of [-1, 1]) k.rod(s.legFinish, s.legColor, [e * (x - i * .8), -y + sh * .38, -z + 74], [e * (x - i * .8), -y + sh * .38, z - 32], 9); }
    if (!back) return;
    const tilt = D * .1, zb = u => -z + 58 - (tilt + 18) * u, bw = x - i * .45; // 등받이는 위로 갈수록 뒤로
    for (const e of [-1, 1]) k.rod(s.legFinish, s.legs === 'metal' ? s.legColor : s.color, [e * bw, ys - 26, zb(0)], [e * bw * .98, y - 16, zb(1) + 14], 15, 12, 14);
    const pan = (u0, u1, f, c, t) => { const q = k.round(-bw, bw, -(u1 - u0) * (y - ys) / 2, (u1 - u0) * (y - ys) / 2, -t / 2, t / 2, soft ? 16 : 7, 3), a = Math.atan2(tilt + 18, y - ys), m = (u0 + u1) / 2; const P = q.attributes.position; for (let n = 0; n < P.count; n++) P.setZ(n, P.getZ(n) - 26 * (1 - Math.pow(P.getX(n) / bw, 2)) + 8); q.rotateX(-a); q.translate(0, lerp(ys, y, m), zb(m) + 14); q.computeVertexNormals(); k.add(f, c, q); };
    soft ? pan(.36, .97, sf, sc, 40) : (pan(.72, .98, s.finish, s.color, 18), pan(.36, .56, s.finish, s.color, 14));
    if (s.arms) for (const e of [-1, 1]) { k.rod(s.legFinish, s.legColor, [e * (x - 16), ys - 20, z - 90], [e * (x - 16), ys + 190, z - 100], 13); k.box(s.finish === 'fabric' ? 'wood' : s.finish, s.legColor, e < 0 ? -x : x - 38, e < 0 ? -x + 38 : x, ys + 185, ys + 210, -z + 40, z - 60, { r: 8, seg: 2 }); }
  },
  office(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, R = Math.min(x, z), f = s.finish, c = s.color, lc = s.legColor, ys = -y + clamp(H * .44, 380, 500), q = { ...s };
    for (let i = 0; i < 5; i++) { const a = PI / 2 + i * PI * .4, px = Math.cos(a) * (R - 30), pz = Math.sin(a) * (R - 30); k.rod('plastic', lc, [0, -y + 95, 0], [px, -y + 66, pz], 24, 15, 10); k.disc('plastic', '#1d1e21', px, -y + 27, pz, 27, 34, 'x', 20); k.rod('plastic', lc, [px, -y + 30, pz], [px, -y + 70, pz], 9); }
    k.rod('metal', '#8b8f95', [0, -y + 80, 0], [0, ys - 70, 0], 15); k.rod('plastic', lc, [0, -y + 70, 0], [0, -y + 200, 0], 26); k.box('plastic', '#2a2c30', -90, 90, ys - 100, ys - 66, -110, 90, { r: 8 });
    const sw = Math.max(1, Math.min(x - (s.arms ? 62 : 4), 260)); k.pad(f, c, -sw, sw, ys - 76, ys, -z + 110, z - 20, 34, .1);
    const bh = y - ys, t = 60, bw = sw * .95, back = k.round(-bw, bw, 0, bh - 50, -t / 2, t / 2, 28, 3, 0), P = back.attributes.position; for (let i = 0; i < P.count; i++) { const u = P.getY(i) / bh, e = P.getX(i) / bw; P.setX(i, P.getX(i) * (1 - .16 * u * u)); P.setZ(i, P.getZ(i) - 70 * u + 30 * Math.sin(u * PI) + 34 * e * e); } back.translate(0, ys + 50, -z + 108); back.computeVertexNormals(); k.add(f, c, back);
    k.strip('plastic', lc, [[-20, ys - 84], [-z + 70, ys - 70], [-z + 48, ys + 40], [-z + 40, ys + bh * .5]], -30, 30, 16);
    if (s.arms) for (const e of [-1, 1]) { k.rod('plastic', lc, [e * (sw - 6), ys - 66, -10], [e * (x - 34), ys - 40, -10], 13); k.rod('plastic', lc, [e * (x - 34), ys - 48, -10], [e * (x - 34), ys + 170, -10], 14); k.box('plastic', '#24262a', e < 0 ? -x : x - 76, e < 0 ? -x + 76 : x, ys + 165, ys + 194, -130, 120, { r: 12, seg: 2 }); }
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
  sofa(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, f = s.finish, c = s.color, one = s.type === 'armchair', n = one ? 1 : s.seats, lh = s.legs === 'none' ? 0 : s.legHeight || Math.min(110, H * .14), arm = clamp(W * (one ? .17 : .1), 70, 230), sh = clamp(H * .54, 300, 460), ys = -y + sh, ah = -y + clamp(H * .72, sh + 60, 660), bt = clamp(D * .24, 130, 260), base = -y + lh, L = -x + arm, R = x - arm, dd = c2 => shade(c, c2), reach = s.chaise && D > 1200 ? Math.min(950, D * .6) : D, zf = -z + reach;
    k.box(f, dd(.92), -x + 6, x - 6, base, ys - 130, -z + 8, zf - 8, { r: 14, seg: 2 });
    k.box(f, c, -x + 10, x - 10, base, -y + H * .9, -z, -z + bt * .7, { r: 34, seg: 3 }); // 등받이 틀
    for (const e of [-1, 1]) if (!(s.chaise && reach < D && e === (s.chaise === 'right' ? 1 : -1))) k.box(f, c, e < 0 ? -x : R, e < 0 ? L : x, base, ah, -z + 4, zf, { r: Math.min(45, arm * .32), seg: 3 }); else k.box(f, c, e < 0 ? -x : R, e < 0 ? L : x, base, ah, -z + 4, -z + reach * .9, { r: 40, seg: 3 });
    const sw = (R - L) / n;
    if (sw > 12) for (let i = 0; i < n; i++) { const a = L + sw * i + 3, b = a + sw - 6, long = s.chaise && i === (s.chaise === 'right' ? n - 1 : 0); k.pad(f, c, a, b, ys - 145, ys, -z + bt * .7, long ? z - 2 : zf - 2, 42, .1); if (long && reach < D) k.box(f, dd(.92), a, b, base, ys - 130, zf - 20, z - 8, { r: 14, seg: 2 }); // 등 쿠션은 살짝 눕힌다
      const h = y - ys + 20, q = k.round(a + 2, b - 2, -h / 2, h / 2, -bt * .36, bt * .36, 52, 3, 0), P = q.attributes.position; for (let v = 0; v < P.count; v++) { const u = 2 * (P.getX(v) - (a + b) / 2) / (b - a), w = 2 * P.getY(v) / h; P.setZ(v, P.getZ(v) * (1 + .22 * (1 - u * u) * (1 - w * w))); } q.rotateX(-.14); q.translate(0, ys + h / 2 - 22, -z + bt * .92); q.computeVertexNormals(); k.add(f, c, q); }
    if (lh) for (const px of n > 2 ? [-x + 40, 0, x - 40] : [-x + 40, x - 40]) for (const pz of [-z + 50, zf - 50]) s.legs === 'block' ? k.box(s.legFinish, s.legColor, px - 24, px + 24, -y, base + 4, pz - 24, pz + 24, { grain: 1 }) : k.rod(s.legs === 'metal' ? 'metal' : s.legFinish, s.legColor, [px, -y, pz], [px, base + 4, pz], s.legs === 'metal' ? 11 : 13, s.legs === 'metal' ? 11 : 22);
  },
  bed(k, s, W, H, D) {
    const flip = W > D * 1.25, w = flip ? D : W, l = flip ? W : D, G = []; // 긴 쪽이 길이. 머리는 뒤
    const q = !flip ? k : { box: (f, c, a, b, d, e, h, i, o = {}) => k.box(f, c, h, i, d, e, a, b, { ...o, grain: o.grain === 2 ? 0 : o.grain === 0 ? 2 : o.grain }), pad: (f, c, a, b, d, e, h, i, r, p) => k.pad(f, c, h, i, d, e, a, b, r, p) };
    const x = w / 2, y = H / 2, z = l / 2, head = s.headboard && H > 450, low = head ? Math.min(H * .42, 400) : s.mattress ? H * .55 : H, yr = -y + low, mt = head ? Math.min(240, Math.max(110, y - yr - 100)) : H - low, th = head ? 50 : 0;
    if (head) q.box(s.finish, s.color, -x, x, -y + 40, y, -z, -z + th, { r: 10, seg: 2, grain: 0 });
    for (const e of [-1, 1]) q.box(s.finish, s.color, e < 0 ? -x : x - 30, e < 0 ? -x + 30 : x, yr - Math.min(190, low * .55), yr, -z + th, z, { grain: 2, r: 4 });
    q.box(s.finish, s.color, -x + 30, x - 30, yr - Math.min(190, low * .55), yr, z - 30, z, { r: 4, grain: 0 });
    if (s.front) front(k, s, s.front, -W / 2 + 20, W / 2 - 20, -y + 20, yr - 20, -D / 2 + 60, D / 2);
    const lw = 60; for (const a of [-x, x - lw]) for (const b of [-z, z - lw]) q.box(s.legFinish, s.legColor, a, a + lw, -y, yr - 20, b, b + lw, { grain: 1 });
    if (s.mattress) { q.pad('fabric', '#f4f2ed', -x + 32, x - 32, yr - 60, yr + mt - 8, -z + th + 4, z - 32, 46, .04); q.pad('fabric', s.seatColor && s.seatColor !== s.color ? s.seatColor : '#dcd8cf', -x + 22, x - 22, yr - 20, yr + mt + 10, -z + th + l * .32, z - 24, 40, .05); for (const e of [-1, 1]) if (w > 1250 || e < 0) { const c = w > 1250 ? e * w * .23 : 0; q.pad('fabric', '#fbfaf7', c - 270, c + 270, yr + mt - 30, yr + mt + 95, -z + th + 30, -z + th + 400, 55, .45); } }
    else for (let i = 0; i < 13; i++) { const b = lerp(-z + th + 60, z - 110, i / 12); q.box('wood', '#d9bf94', -x + 30, x - 30, yr - 40, yr - 24, b, b + 60, { r: 2, grain: 0 }); }
  },
  mattress(k, s, W, H, D) { // 가장 얇은 변이 두께
    const x = W / 2, y = H / 2, z = D / 2, m = Math.min(W, H, D), r = Math.min(60, m * .3); k.box('fabric', s.color, -x, x, -y, y, -z, z, { r, seg: 3 });
    const e = shade(s.color, .72), a = [x, y, z].indexOf(m / 2), F = [x, y, z], ring = v => { const [u, w] = [0, 1, 2].filter(i => i !== a), c = r * .9, P = []; for (const [p, q] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) { const t = [[p * F[u], q * (F[w] - c)], [p * (F[u] - c * .3), q * (F[w] - c * .3)], [p * (F[u] - c), q * F[w]]]; for (const i of p * q > 0 ? [0, 1, 2] : [2, 1, 0]) { const o = [0, 0, 0]; o[u] = t[i][0] * .999; o[w] = t[i][1] * .999; o[a] = v; P.push(o); } } k.tube('fabric', e, P, 5, { closed: true, n: 90, tension: .1 }); }; ring(m / 2 - r * .75); ring(-m / 2 + r * .75);
  },
  washer(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, n = H > W * 2.4 ? 2 : 1, h = H / n;
    for (let i = 0; i < n; i++) { const a = -y + h * i, b = a + h - (n > 1 ? 4 : 0), zf = z - 42, r = W * .285, cy = a + h * .47; k.box(s.finish, s.color, -x, x, a + 14, b, -z, zf, { r: 12, seg: 2 }); for (const p of [-1, 1]) for (const q of [-z + 50, zf - 50]) k.rod('plastic', '#2a2b2e', [p * (x - 50), a, q], [p * (x - 50), a + 20, q], 18);
      const t = new g.THREE.TorusGeometry(r, 24, 12, 48); t.translate(0, cy, zf + 14); k.add('metal', '#a9adb2', t); k.disc('screen', '#1b2026', 0, cy, zf + 8, r - 6, 18, 'z', 48); const d = new g.THREE.SphereGeometry(r * .82, 32, 12, 0, 2 * PI, 0, PI / 2); d.rotateX(PI / 2); d.scale(1, 1, .16); d.translate(0, cy, zf + 16); k.add('screen', '#2b333c', d);
      k.box('plastic', shade(s.color, .9), -x + 8, x - 8, b - h * .145, b - 12, zf - 2, zf + 3, { r: 2 }); k.disc('metal', '#9a9ea4', 0, b - h * .08, zf + 14, h * .038, 26, 'z', 32); k.box('screen', '#14171b', x * .3, x * .84, b - h * .11, b - h * .05, zf, zf + 5, { r: 1 }); k.box('plastic', shade(s.color, .82), -x + 22, -x * .32, b - h * .125, b - 26, zf, zf + 5, { r: 2 }); }
  },
  appliance(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, r = Math.min(22, Math.min(W, H, D) * .12); k.box(s.finish, s.color, -x, x, -y + Math.min(14, H * .03), y, -z, z - 8, { r, seg: 3 }); for (const p of [-1, 1]) for (const q of [-1, 1]) k.rod('plastic', '#2a2b2e', [p * (x - r - 14), -y, q * (z - r - 18)], [p * (x - r - 14), -y + 20, q * (z - r - 18)], Math.min(14, W * .05));
    const tall = H > W * 1.3; k.box(s.finish, shade(s.color, .97), -x + r, x - r, -y + H * .1, y - H * (tall ? .16 : .1), z - 12, z - 2, { r: 4 }); k.box('screen', '#15181c', tall ? -x * .5 : x * .42, x * (tall ? .5 : .86), y - H * (tall ? .12 : .75), y - H * (tall ? .06 : .2), z - 10, z, { r: 2 }); if (tall) for (let i = 0; i < 9; i++) k.box('dark', shade(s.color, .55), -x + r + 24, x - r - 24, -y + H * .15 + i * H * .022, -y + H * .15 + i * H * .022 + 5, z - 6, z - 1, { r: .5 });
  },
  tv(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, st = D > 90 ? Math.min(H * .14, 110) : 0, t = st ? Math.min(D * .3, 55) : D; k.box('plastic', s.color, -x, x, -y + st, y, -t / 2, t / 2, { r: Math.min(5, t / 3) }); k.box('screen', '#0c0f14', -x + 9, x - 9, -y + st + 14, y - 9, t / 2 - 3, t / 2 + (st ? 1 : 0), { r: .5 });
    if (st) for (const e of W > 800 ? [-1, 1] : [0]) { k.box('metal', '#3a3c40', e * x * .66 - (e ? 14 : 40), e * x * .66 + (e ? 14 : 40), -y + 8, -y + st + 20, -12, 12, { r: 2 }); k.box('metal', '#3a3c40', e * x * .66 - (e ? 16 : 130), e * x * .66 + (e ? 16 : 130), -y, -y + 12, -z, z, { r: 4 }); }
  },
  mirror(k, s, W, H, D) { const x = W / 2, y = H / 2, z = D / 2, e = Math.min(45, Math.min(W, H) * .08), zb = Math.min(D, 40), a = -z, b = D > 160 ? -z + 40 : z; for (const [p, q, u, v] of [[-x, -x + e, -y, y], [x - e, x, -y, y], [-x + e, x - e, -y, -y + e], [-x + e, x - e, y - e, y]]) k.box(s.finish, s.color, p, q, u, v, D > 160 ? z - zb : a, z, { r: 4 }); k.box('mirror', '#dfe6ea', -x + e - 2, x - e + 2, -y + e - 2, y - e + 2, z - Math.min(16, D * .5), z - Math.min(8, D * .25), { r: .5 }); k.box('wood', '#b99a70', -x + e * .5, x - e * .5, -y + e * .5, y - e * .5, z - Math.min(D * .8, 30), z - Math.min(16, D * .5) - 1, { r: .5 }); if (D > 160) for (const q of [-1, 1]) k.rod(s.finish, s.color, [q * (x - e), -y + 10, -z + 12], [q * (x - e), y * .3, z - zb], 11); },
  rack(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, r = 14, f = s.finish, c = s.color; for (const e of [-1, 1]) { k.rod(f, c, [e * (x - r), -y + 50, 0], [e * (x - r), y - r, 0], r); k.rod(f, c, [e * (x - r), -y + 55, -z + r], [e * (x - r), -y + 55, z - r], r); for (const q of [-1, 1]) k.disc('plastic', '#2a2b2e', e * (x - r), -y + 24, q * (z - 26), 24, 20, 'x', 18); }
    k.rod(f, c, [-x + r, y - r, 0], [x - r, y - r, 0], r); for (const q of [-1, 1]) k.rod(f, c, [-x + r, -y + 90, q * z * .5], [x - r, -y + 90, q * z * .5], 8);
  },
  box(k, s, W, H, D) { const x = W / 2, y = H / 2, z = D / 2, flat = Math.min(W, H, D) < 60, r = Math.min(flat ? 4 : 14, Math.min(W, H, D) * .2); if (flat) { k.box(s.finish, s.color, -x, x, -y, y, -z, z, { r }); return; } const h = Math.min(50, H * .16); k.box(s.finish, s.color, -x + 6, x - 6, -y, y - h - 3, -z + 6, z - 6, { r, seg: 2 }); k.box(s.finish, shade(s.color, .94), -x, x, y - h, y, -z, z, { r: Math.min(10, h * .3), seg: 2 }); for (const e of [-1, 1]) k.box('dark', shade(s.color, .5), e < 0 ? -x + 4 : x - 8, e < 0 ? -x + 8 : x - 4, y - h - 60, y - h - 34, -55, 55, { r: 1 }); },
};
const KIND = { shelf: 'case', drawers: 'case', cabinet: 'case', wardrobe: 'case', tvbench: 'case', fridge: 'case', desk: 'table', vanity: 'table', table: 'table', stool: 'chair', armchair: 'sofa' };

// ---- 분해한 부품. 긴 변을 x, 가운데 변을 y, 얇은 변을 z로 놓고 그린 뒤 실제 변에 맞춘다
const parts = {
  board(k, s, L, M, S) { k.box(s.finish, s.color, -L / 2, L / 2, -M / 2, M / 2, -S / 2, S / 2, { grain: 0 }); },
  top(k, s, L, M, S) { const e = s.edgeColor, i = e ? 3 : 0; if (e) k.box('wood', e, -L / 2, L / 2, -M / 2, M / 2, -S / 2 + 1, S / 2 - 1, { grain: 0, r: 2 }); k.box(s.topFinish, s.topColor, -L / 2 + i, L / 2 - i, -M / 2 + i, M / 2 - i, -S / 2, S / 2, { grain: 0, r: e ? 1 : Math.min(6, S / 3) }); },
  leg(k, s, L, M, S) {
    const f = s.legFinish, c = s.legColor; if (M > S * 3.5) { const r = Math.min(S / 2, 16); k.tube(f, c, [[-L / 2 + r, -M / 2 + r, 0], [L / 2 - r, -M / 2 + r, 0], [L / 2 - r, M / 2 - r, 0], [-L / 2 + r, M / 2 - r, 0]].flatMap((p, i, a) => { const q = a[(i + 1) % 4]; return [p, p.map((v, e) => lerp(v, q[e], .05)), p.map((v, e) => lerp(v, q[e], .95))]; }), r, { closed: true, n: 90, tension: .02 }); return; } // 두 다리를 이은 틀
    if (s.legs === 'block' || s.legs === 'panel' || s.legs === 'plinth') k.box(f, c, -L / 2, L / 2, -M / 2, M / 2, -S / 2, S / 2, { grain: 0, r: 4 }); else k.rod(f, c, [-L / 2, 0, 0], [L / 2, 0, 0], S / 2, s.legs === 'taper' ? S * .3 : S / 2, 16, { grain: 0 });
    if (s.legs !== 'block') k.disc('metal', '#9a9ea3', -L / 2 + 2, 0, 0, Math.min(M, S) / 2, 4, 'x', 16);
  },
  door(k, s, L, M, S) { const hp = HOLD[s.handle] && S > 38 ? Math.min(24, S * .5) : 0, q = { ...s, handle: hp ? s.handle : s.handle === 'gap' ? 'gap' : 'none' }; k.box(s.frontColor === s.color ? s.finish : 'paint', s.frontColor, -L / 2, L / 2, -M / 2, M / 2, -S / 2, S / 2 - hp, { grain: 0 }); if (q.handle === 'knob') k.ball('metal', EDGE, L * .1, M / 2 - 34, S / 2 - hp / 2, hp / 2); if (q.handle === 'bar') k.rod('metal', EDGE, [-60, M / 2 - 34, S / 2 - 6], [60, M / 2 - 34, S / 2 - 6], 5.5); for (const e of [-1, 1]) k.disc('metal', '#a5a9ad', e * L * .38, -M / 2 + 24, -S / 2 + 1.5, 17, 3, 'z', 18); },
  back(k, s, L, M, S) { ['fabric', 'leather'].includes(s.finish) ? k.pad(s.finish, s.color, -L / 2, L / 2, -M / 2, M / 2, -S / 2, S / 2, Math.min(50, S * .4), .06) : k.box(s.finish, s.color, -L / 2, L / 2, -M / 2, M / 2, -S / 2, S / 2, { r: 8, seg: 2 }); },
  cushion(k, s, L, M, S) { const f = ['fabric', 'leather'].includes(s.finish) ? s.finish : 'fabric', c = s.seatColor || s.color, q = k.round(-L / 2, L / 2, -S / 2, S / 2, -M / 2, M / 2, Math.min(50, S * .45), 3, .18); q.rotateX(PI / 2); k.add(f, c, q); },
  // 제조사 포장처럼 납작하게 포갠 판재. 끈으로 묶는다
  bundle(k, s, L, M, S, o) {
    const e = 4, l = L, m = M - e * 2, T = S - e * 2, soft = ['fabric', 'leather'].includes(s.finish), c = soft ? s.legColor : s.color, n = Math.max(2, Math.round(T / 19)), t = T / n, i0 = (o && o.index || 0); let y;
    for (let i = 0; i < n; i++) { const z = -T / 2 + t * i, k1 = (i * 7 + i0 * 3) % 5, top = i === n - 1, len = top ? l : l * [1, .97, 1, .94, .99][k1], w = top ? m : m * [1, .98, .95, 1, .93][k1], col = i % 3 === 1 ? shade(c, .95) : c, f = soft ? s.legFinish : s.finish;
      if (!top && k1 === 3) { const g0 = 8; k.box(f, col, -len / 2, -g0, -w / 2, w / 2, z + .8, z + t - .8, { r: 1.5 }); k.box(f, col, g0, len / 2, -w / 2, w / 2, z + .8, z + t - .8, { r: 1.5 }); } else k.box(f, top && !soft ? s.frontColor : col, -len / 2, len / 2, -w / 2, w / 2, z + .8, z + t - .8, { r: 1.5 }); }
    for (const u of [-.3, .3]) { const a = u * L - 11, b = a + 22; for (const v of [-1, 1]) { k.box('fabric', '#39424f', a, b, -M / 2, M / 2, v < 0 ? -S / 2 : S / 2 - 3, v < 0 ? -S / 2 + 3 : S / 2, { r: .8 }); k.box('fabric', '#39424f', a, b, v < 0 ? -M / 2 : M / 2 - 3, v < 0 ? -M / 2 + 3 : M / 2, -S / 2, S / 2, { r: .8 }); } k.box('plastic', '#22262c', a - 4, b + 4, -14, 14, S / 2 - 4, S / 2, { r: 1 }); }
  },
};
function part(T, s, p, w, d, h, o) {
  const kind = g.Shape.partKind(p), size = [w, h, d]; // x, y, z
  if (kind === 'body' || kind === 'drawer' || kind === 'mattress' || kind === 'frame') {
    const k = kit(T, w, h, d);
    if (kind === 'mattress') make.mattress(k, { ...s, color: '#f3f1ec' }, w, h, d);
    else if (kind === 'drawer') { const hp = HOLD[s.handle] || 0, x = w / 2, y = h / 2, z = d / 2, c = '#e9e4da', f = s.finish; front(k, { ...s, front: ['D'] }, ['D'], -x, x, -y, y, -z, z - hp, { bare: true }); for (const e of [-1, 1]) k.box('paint', c, e < 0 ? -x + 12 : x - 26, e < 0 ? -x + 26 : x - 12, -y + 8, y - Math.min(30, h * .2), -z, z - hp - 19, { r: 1 }); k.box('paint', c, -x + 12, x - 12, -y + 8, y - Math.min(30, h * .2), -z, -z + 14, { r: 1 }); k.box('paint', c, -x + 14, x - 14, -y + 8, -y + 14, -z + 4, z - hp - 19, { r: .5 }); }
    else if (kind === 'frame' && Math.min(w, d, h) > 200) shapeInto(k, { ...s, mattress: false }, w, h, d);
    else if (kind === 'frame') return canonical(T, w, d, h, (q, L, M, S) => { const a = Math.min(60, M * .12); for (const e of [-1, 1]) { q.box(s.finish === 'fabric' ? s.legFinish : s.finish, s.legColor, -L / 2, L / 2, e < 0 ? -M / 2 : M / 2 - a, e < 0 ? -M / 2 + a : M / 2, -S / 2, S / 2, { grain: 0 }); q.box(s.finish === 'fabric' ? s.legFinish : s.finish, s.legColor, e < 0 ? -L / 2 : L / 2 - a, e < 0 ? -L / 2 + a : L / 2, -M / 2 + a, M / 2 - a, -S / 2, S / 2, { grain: 1 }); } for (let i = 1; i < 6; i++) q.box('wood', '#d9bf94', lerp(-L / 2, L / 2, i / 6) - 25, lerp(-L / 2, L / 2, i / 6) + 25, -M / 2 + a, M / 2 - a, -S * .2, S * .2, { grain: 1, r: 2 }); });
    else { const none = { ...s, legs: 'none', legHeight: undefined }; if (['desk', 'table'].includes(s.type) && h < 120) return canonical(T, w, d, h, (q, L, M, S) => parts.top(q, s, L, M, S)); shapeInto(k, ['desk', 'table', 'vanity', 'chair', 'stool'].includes(s.type) && h > 300 ? s : none, w, h, d); } // 다리나 상판을 떼고 남은 몸통
    return k.group();
  }
  return canonical(T, w, d, h, (k, L, M, S) => parts[kind](k, s, L, M, S, o));
}
function canonical(T, w, d, h, draw) {
  const size = [w, h, d], ord = [0, 1, 2].sort((a, b) => size[b] - size[a] || a - b), [L, M, S] = ord.map(i => size[i]), k = kit(T, L, M, S); draw(k, L, M, S);
  const e = [new T.Vector3(1, 0, 0), new T.Vector3(0, 1, 0), new T.Vector3(0, 0, 1)], X = e[ord[0]].clone(), Y = e[ord[1]].clone(), Z = e[ord[2]].clone(); if (X.clone().cross(Y).dot(Z) < 0) X.negate();
  const inner = k.group(), G = new T.Group(); inner.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(X, Y, Z)); G.add(inner); G.userData.tris = inner.userData.tris; return G;
}
function shapeInto(k, s, W, H, D) { (make[s.type === 'armchair' && s.bent ? 'bent' : KIND[s.type] || s.type] || make.box)(k, s, W, H, D); }

// what: { shape, part }. part가 있으면 분해한 부품을 그린다. w, d, h는 판정에 쓴 가로, 세로, 높이(mm)
function build(T, what, w, d, h) {
  if (what.part) return part(T, what.shape, what.part, w, d, h, { index: what.index }); const k = kit(T, w, h, d); shapeInto(k, what.shape, w, h, d); return k.group();
}
// 판정한 방향(axes: 좌우, 앞뒤, 위아래로 놓은 변)에 맞춰 돌린 모형. 화면의 상자는 x가 앞뒤, y가 위아래, z가 좌우다
function oriented(T, what, o) {
  const size = []; size[o.axes[0]] = o.w; size[o.axes[1]] = o.l; size[o.axes[2]] = o.h; const m = build(T, what, size[0], size[1], size[2]), to = { [o.axes[0]]: new T.Vector3(0, 0, 1), [o.axes[1]]: new T.Vector3(-1, 0, 0), [o.axes[2]]: new T.Vector3(0, 1, 0) };
  // 세로(앞면)와 높이의 방향을 먼저 정하고 가로는 뒤집히지 않게 맞춘다. 눕히면 앞면이 위, 윗부분이 트렁크 문 쪽이다
  const Y = to[2], Z = to[1]; if (o.axes[0] === 2 && KIND[what.shape.type] === 'table' && !what.part) Y.negate(); // 옆으로 세운 책상은 상판이 다리를 가리지 않게 다리 쪽을 보인다
  const X = Y.clone().cross(Z); m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(X, Y, Z)); const G = new T.Group(); G.add(m); G.userData.tris = m.userData.tris; return G;
}
function dispose(o) { o.traverse(q => { if (q.geometry) q.geometry.dispose(); if (q.material) q.material.dispose(); }); }
g.FurnModel = { build, oriented, dispose };
})(typeof window === 'undefined' ? globalThis : window);
