// 가구 모형의 공통 부분. shape.js의 생김새와 바깥 치수(mm)로 판재, 다리, 쿠션을 만들어 붙인다. 종류별 모양은 furn/<묶음>.js에 있다. 외부 모델이나 이미지는 쓰지 않는다.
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
  if (h < 5 || L === 'none') return; if (LEG[L]) return LEG[L](k, s, x0, x1, y0, y1, z0, z1, o);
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

// ---- 종류별 모양은 furn/<묶음>.js가 family로 넣는다. make는 그리는 함수, MODEL은 제품 전용으로 그리는 함수(shape.model), KIND는 다른 종류의 함수를 빌려 쓰는 종류, LEG는 묶음이 더한 다리 모양
const make = {}, KIND = {}, LEG = {}, MODEL = {};
function family(def) { Object.assign(make, def.make); Object.assign(KIND, def.kind); Object.assign(LEG, def.legs); Object.assign(MODEL, def.models); }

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
  if (s.model) s = { ...s, model: undefined }; // 분해한 부품은 공용 모양으로 그린다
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
function shapeInto(k, s, W, H, D) { (MODEL[s.model] || make[KIND[s.type] || s.type] || make.box)(k, s, W, H, D); }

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
g.FurnModel = { build, oriented, dispose, family, make, lib: { clamp, lerp, shade, rows, HOLD, EDGE, front, legs, legSize } };
if (typeof module === 'object' && typeof require === 'function') { require('./furn/storage.js'); require('./furn/table.js'); require('./furn/chair.js'); require('./furn/sofa.js'); require('./furn/bed.js'); require('./furn/appliance.js'); require('./furn/misc.js'); require('./furn/gear.js'); require('./furn/p-sidiz.js'); require('./furn/p-herman.js'); require('./furn/p-seats.js'); require('./furn/p-desker.js'); require('./furn/p-desks.js'); require('./furn/p-sofas.js'); require('./furn/p-storage.js'); require('./furn/p-appliance.js'); } // 브라우저에서는 index.html이 부른다
})(typeof window === 'undefined' ? globalThis : window);
