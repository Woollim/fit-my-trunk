// 가구 모형의 공통 부분. shape.js의 생김새와 바깥 치수(mm)로 판재, 다리, 쿠션을 만들어 붙인다. 종류별 모양은 furn/<묶음>.js에 있다. 외부 모델이나 이미지는 쓰지 않는다.
// 좌표: x 가로, y 위, z 앞(서랍과 문이 있는 쪽). 원점은 상자 가운데. 모든 꼭짓점을 바깥 치수 안으로 눌러 판정한 크기를 넘지 않는다.
(function (g) {
const PI = Math.PI, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k;
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = c => clamp(Math.round(c * k), 0, 255); return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(c => f(c).toString(16).padStart(2, '0')).join(''); };
const rows = list => { const r = list.map(s => ({ cells: s.replace(/\d/g, ''), k: +(s.match(/\d/) || [1])[0] })), t = r.reduce((a, b) => a + b.k, 0); let y = 1; return r.map(q => { const y1 = y; y -= q.k / t; return { cells: q.cells, y0: Math.max(0, y), y1 }; }); };

// ---- 무늬. 밝기만 담고 색은 재질이 입힌다. 모두 캔버스에 직접 그리고 한 변이 512px을 넘지 않는다. 이어 붙여도 가장자리가 맞는다
const maps = {}, TAU = PI * 2;
// 결 한 줄. 양 끝이 이어지도록 한 바퀴 도는 사인만 쓴다
const grain = (x, W, y, a, b, n) => { x.beginPath(); for (let u = 0; u <= W; u += 16) { const v = y + Math.sin(u / W * TAU * n + b) * a; u ? x.lineTo(u, v) : x.moveTo(u, v); } x.stroke(); };
// [가로, 세로, 바탕, 그리기, 아홉 번 옮겨 그려 가장자리를 잇는지]
const PAINT = {
  // 무늬목: u가 결 방향. 넓은 색띠 위에 가는 결과 물관 자국
  wood: [512, 256, '#ededed', (x, W, H, rnd) => {
    for (let i = 0; i < 10; i++) { const y = rnd() * H, h = 14 + rnd() * 44; x.fillStyle = `rgba(90,60,35,${.025 + rnd() * .04})`; for (const o of [-H, 0, H]) x.fillRect(0, y + o, W, h); }
    for (let i = 0; i < 150; i++) { const y = rnd() * H, a = 1 + rnd() * 5, b = rnd() * TAU, n = 1 + Math.floor(rnd() * 2), dark = rnd() < .75; x.strokeStyle = dark ? `rgba(70,45,25,${.04 + rnd() * .15})` : 'rgba(255,255,255,.35)'; x.lineWidth = .5 + rnd() * 2.2; for (const o of [-H, 0, H]) grain(x, W, y + o, a, b, n); }
    for (let i = 0; i < 420; i++) { x.fillStyle = `rgba(60,38,20,${.08 + rnd() * .14})`; x.fillRect(rnd() * W, rnd() * H, 6 + rnd() * 22, .8); }
  }],
  // 원목(집성목): 폭이 좁은 판을 이어 붙여 판마다 밝기와 결이 다르고 이음이 보인다
  solid: [512, 256, '#e6e6e6', (x, W, H, rnd) => {
    for (let s = 0; s < 8; s++) {
      const y0 = s * 32, v = 204 + Math.floor(rnd() * 44), b = rnd() * TAU, n = 1 + Math.floor(rnd() * 2), a = 2 + rnd() * 7; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(0, y0, W, 32);
      x.save(); x.beginPath(); x.rect(0, y0, W, 32); x.clip();
      for (let i = 0; i < 15; i++) { x.strokeStyle = `rgba(70,45,25,${.06 + rnd() * .17})`; x.lineWidth = .6 + rnd() * 1.9; grain(x, W, y0 - 6 + rnd() * 44, a, b, n); }
      for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(60,38,20,${.08 + rnd() * .12})`; x.fillRect(rnd() * W, y0 + rnd() * 32, 6 + rnd() * 20, .8); }
      x.restore(); x.fillStyle = 'rgba(50,30,15,.3)'; x.fillRect(0, y0, W, 1); x.fillRect(rnd() * W, y0, 1.2, 32);
    }
  }],
  // 천: 위아래로 엇갈리는 씨실과 날실
  fabric: [128, 128, '#dcdcdc', (x, W, H, rnd) => {
    const c = 8; for (let i = 0; i < W / c; i++) for (let k = 0; k < H / c; k++) { const o = (i + k) % 2, v = (o ? 228 : 204) + Math.floor(rnd() * 20); x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(i * c, k * c, c, c); x.fillStyle = 'rgba(0,0,0,.2)'; if (o) { x.fillRect(i * c, k * c, c, 1); x.fillRect(i * c, k * c + c - 1, c, 1); } else { x.fillRect(i * c, k * c, 1, c); x.fillRect(i * c + c - 1, k * c, 1, c); } }
  }],
  // 벨벳: 무늬는 거의 없고 털이 누운 자국만 옅게
  velvet: [128, 128, '#e4e4e4', (x, W, H, rnd) => { for (let i = 0; i < 700; i++) { const v = rnd() < .5 ? 0 : 255; x.fillStyle = `rgba(${v},${v},${v},.05)`; x.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 2, 3 + rnd() * 9); } }, 1],
  // 부클: 꼬불꼬불한 실 고리
  boucle: [256, 256, '#cfcfcf', (x, W, H, rnd) => { x.lineCap = 'round'; for (let i = 0; i < 620; i++) { const px = rnd() * W, py = rnd() * H, r = 3.5 + rnd() * 5, a = rnd() * TAU, e = a + 3 + rnd() * 3; x.lineWidth = 3.4; x.strokeStyle = 'rgba(0,0,0,.28)'; x.beginPath(); x.arc(px + 1, py + 1.6, r, a, e); x.stroke(); x.lineWidth = 2.6; x.strokeStyle = `rgba(255,255,255,${.6 + rnd() * .35})`; x.beginPath(); x.arc(px, py, r, a, e); x.stroke(); } }, 1],
  // 가죽: 주름 없이 잔잔한 알갱이
  leather: [256, 256, '#e6e6e6', (x, W, H, rnd) => { for (let i = 0; i < 1300; i++) { const px = rnd() * W, py = rnd() * H; x.beginPath(); x.ellipse(px, py, 2.5 + rnd() * 4, 2 + rnd() * 3, rnd() * PI, 0, TAU); x.fillStyle = 'rgba(255,255,255,.06)'; x.fill(); x.strokeStyle = `rgba(0,0,0,${.05 + rnd() * .07})`; x.lineWidth = .8; x.stroke(); } }, 1],
  // 라탄 망: 어두운 구멍 위로 대각선, 세로, 가로 줄기가 지나간다
  rattan: [128, 128, '#6a6a6a', (x, W, H) => {
    const line = (a, b, c, d, w, v) => { x.lineWidth = w + 2; x.strokeStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); x.lineWidth = w; x.strokeStyle = `rgb(${v},${v},${v})`; x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); };
    for (let i = -2; i <= 3; i++) { line(i * 64 - 8, -8, i * 64 + 136, 136, 5, 214); line(i * 64 + 8, -8, i * 64 - 136, 136, 5, 206); }
    for (let i = 0; i < 2; i++) for (const o of [20, 38]) line(i * 64 + o + 3, -4, i * 64 + o + 3, H + 4, 6, 232);
    for (let i = 0; i < 2; i++) for (const o of [20, 38]) line(-4, i * 64 + o + 3, W + 4, i * 64 + o + 3, 6, 244);
  }],
  // 대리석: 옅은 구름 위로 굵고 가는 결이 비스듬히 지나간다
  marble: [512, 512, '#f1f1f1', (x, W, H, rnd) => {
    for (let i = 0; i < 26; i++) { const px = rnd() * W, py = rnd() * H, r = 60 + rnd() * 120, q = x.createRadialGradient(px, py, 0, px, py, r); q.addColorStop(0, `rgba(120,124,130,${.05 + rnd() * .06})`); q.addColorStop(1, 'rgba(120,124,130,0)'); x.fillStyle = q; x.fillRect(px - r, py - r, r * 2, r * 2); }
    x.lineCap = 'round'; for (let i = 0; i < 22; i++) { let px = rnd() * W, py = rnd() * H, a = .5 + (rnd() - .5) * .9; const big = i < 7, n = big ? 26 : 14; for (let e = 0; e < n; e++) { const l = 8 + rnd() * 10, nx = px + Math.cos(a) * l, ny = py + Math.sin(a) * l, k = Math.sin(e / n * PI); x.strokeStyle = `rgba(84,88,98,${(big ? .5 : .3) * k})`; x.lineWidth = (big ? .8 + rnd() * 3 : .5 + rnd() * .9) * (.4 + k); x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke(); px = nx; py = ny; a += (rnd() - .5) * .7; } }
  }, 1],
};
function texture(T, kind) {
  if (maps[kind]) return maps[kind]; if (typeof document === 'undefined' || !PAINT[kind]) return null;
  const [W, H, bg, draw, wrap] = PAINT[kind], c = document.createElement('canvas'), x = c.getContext('2d'); c.width = W; c.height = H; x.fillStyle = bg; x.fillRect(0, 0, W, H);
  for (const ox of wrap ? [-W, 0, W] : [0]) for (const oy of wrap ? [-H, 0, H] : [0]) { let seed = 7 + kind.length * 131; x.save(); x.translate(ox, oy); draw(x, W, H, () => (seed = seed * 16807 % 2147483647) / 2147483647); x.restore(); } // 같은 난수로 아홉 번 그려 가장자리를 잇는다
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; t.anisotropy = 4; return maps[kind] = t;
}
const SCALE = { wood: [900, 420], solid: [960, 480], fabric: [90, 90], velvet: [180, 180], boucle: [240, 240], leather: [300, 300], rattan: [58, 58], marble: [950, 950] }; // 무늬 한 장이 덮는 크기 mm
const BUMP = { fabric: .0013, velvet: .0004, boucle: .006, leather: .0009, rattan: .003 }; // 무늬를 요철로도 쓰는 재질
// 재질마다의 빛 반응. tint가 있으면 받은 색 대신 그 색을 쓴다(크롬, 황동, 무광 검정 철). sheen은 비스듬히 볼 때 밝아지는 벨벳의 결
const LOOKS = { paint: { roughness: .5 }, wood: { roughness: .62 }, solid: { roughness: .58 }, fabric: { roughness: .95, envMapIntensity: .5 }, velvet: { roughness: 1, envMapIntensity: .2, sheen: 1 }, boucle: { roughness: 1, envMapIntensity: .35 }, leather: { roughness: .4, envMapIntensity: .7 }, rattan: { roughness: .7 }, marble: { roughness: .16, envMapIntensity: .9 },
  metal: { roughness: .34, metalness: .55 }, chrome: { roughness: .08, metalness: .92, envMapIntensity: 1.7, tint: '#eef0f2' }, brass: { roughness: .3, metalness: .82, envMapIntensity: 1.5, tint: '#d6ae5c' }, iron: { roughness: .62, metalness: .3, tint: '#232427' },
  plastic: { roughness: .42 }, dark: { roughness: .9, envMapIntensity: .3 }, glass: { roughness: .06, transparent: true, opacity: .26, depthWrite: false }, mirror: { roughness: .14, metalness: .3, envMapIntensity: 1.4 }, screen: { roughness: .12 } };
const SOFT = ['fabric', 'leather', 'velvet', 'boucle'], soft = f => SOFT.includes(f), woody = f => f === 'wood' || f === 'solid';
function sheen(sh) { sh.fragmentShader = sh.fragmentShader.replace('vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;', 'vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance + diffuseColor.rgb * pow(1.0 - saturate(abs(dot(normalize(normal), normalize(vViewPosition)))), 2.0) * 0.9;'); }

// ---- 조각을 재질별로 모으는 통
// flat이면 바닥에 놓인 것이 아니라서(분해한 판재) 바닥 쪽을 어둡게 하지 않는다
function kit(T, W, H, D, flat) {
  const bins = {}, lim = [W / 2, H / 2, D / 2], low = Math.min(H, 200); let salt = 0;
  // geo는 mm. grain은 무늬의 u가 따라갈 축(0 x, 1 y, 2 z). ao는 꼭짓점 밝기. 주지 않으면 바닥 가까이와 아래를 보는 면을 조금 어둡게 한다
  function add(finish, color, geo, o = {}) {
    if (finish === 'paint' && o.plain) finish = 'plastic'; const key = finish + color, b = bins[key] || (bins[key] = { finish, color, p: [], n: [], c: [], t: [], i: [] }), P = geo.attributes.position, N = geo.attributes.normal, base = b.p.length / 3, sc = SCALE[finish] || [500, 500], wd = woody(finish), off = wd || finish === 'marble' ? (salt = (salt * 37 + 11) % 97) / 97 : 0;
    const gr = o.grain === undefined ? 0 : o.grain;
    for (let i = 0; i < P.count; i++) {
      const v = [P.getX(i), P.getY(i), P.getZ(i)], n = [N.getX(i), N.getY(i), N.getZ(i)], m = Math.abs(n[0]) > Math.max(Math.abs(n[1]), Math.abs(n[2])) ? 0 : Math.abs(n[1]) > Math.abs(n[2]) ? 1 : 2, end = wd && m === gr; // 마구리면: 결이 끊긴 면은 조금 어둡고 결이 촘촘하다
      const k = (o.ao ? o.ao(v[0], v[1], v[2]) : flat ? 1 : (.88 + .12 * clamp((v[1] + lim[1]) / low, 0, 1)) * (n[1] < -.7 ? .84 : 1)) * (end ? .87 : 1); for (let a = 0; a < 3; a++) b.p.push(clamp(v[a], -lim[a], lim[a]) * .001);
      b.n.push(n[0], n[1], n[2]); b.c.push(k, k, k);
      const ax = [0, 1, 2].filter(a => a !== m), u = ax.includes(gr) ? gr : ax[0], w = ax.find(a => a !== u); b.t.push(v[u] / sc[0] + off, v[w] / sc[1] * (end ? 3 : 1) + off * 1.7);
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
  const ball = (finish, color, x, y, z, r, sy = 1) => { const q = new T.SphereGeometry(r, r < 8 ? 8 : r < 16 ? 12 : 14, r < 8 ? 6 : r < 16 ? 8 : 10); q.scale(1, sy, 1); q.translate(x, y, z); add(finish, color, q); };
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
  // 세로 홈이 난 면(템바). x0~x1에 골을 나란히 세운다. 골 바닥이 z0, 마루가 z1
  function ribs(finish, color, x0, x1, y0, y1, z0, z1, o) {
    if (x1 - x0 < 8 || y1 - y0 < 1) return; const n = clamp(Math.round((x1 - x0) / 26), 2, 48), p = (x1 - x0) / n, P = [], N = [], put = (a, za, b, zb) => { const l = Math.hypot(b - a, zb - za) || 1; P.push(a, y0, za, b, y0, zb, b, y1, zb, a, y0, za, b, y1, zb, a, y1, za); for (let i = 0; i < 6; i++) N.push((za - zb) / l, 0, (b - a) / l); };
    for (let i = 0; i < n; i++) { const a = x0 + p * i; put(a, z0, a + p * .16, z1); put(a + p * .16, z1, a + p * .84, z1); put(a + p * .84, z1, a + p, z0); }
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); add(finish, color, q, { grain: 1, ...o });
  }
  // 검정에 가까운 색은 조금 밝혀 그린다. 그대로 두면 빛을 받은 면과 그늘진 면이 똑같이 까맣게 나와 한 덩어리로 뭉친다
  const lift = c => { for (const k of ['r', 'g', 'b']) if (c[k] < .376) c[k] += Math.pow(1 - c[k] / .376, 2) * .1; return c; };
  function group() {
    const G = new T.Group(); G.userData.tris = 0;
    for (const b of Object.values(bins)) {
      const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3)); q.setAttribute('color', new T.Float32BufferAttribute(b.c, 3)); q.setAttribute('uv', new T.Float32BufferAttribute(b.t, 2)); q.setIndex(b.i);
      const { tint, sheen: sh, ...l } = LOOKS[b.finish] || LOOKS.paint, map = SCALE[b.finish] ? texture(T, b.finish) : null, c = lift(new T.Color(tint || b.color)).convertSRGBToLinear();
      const m = new T.MeshStandardMaterial({ color: c, vertexColors: true, envMapIntensity: .62, side: T.DoubleSide, ...l, ...(map && { map }) }); if (map && BUMP[b.finish]) { m.bumpMap = map; m.bumpScale = BUMP[b.finish]; } if (sh) m.onBeforeCompile = sheen;
      const mesh = new T.Mesh(q, m); mesh.castShadow = b.finish !== 'glass'; mesh.receiveShadow = true; if (b.finish === 'glass') mesh.renderOrder = 3; G.add(mesh); G.userData.tris += b.i.length / 3;
    }
    return G;
  }
  return { add, round, box, pad, rod, ball, strip, tube, disc, ribs, group, T };
}

// ---- 공통 부품
const HOLD = { knob: 24, bar: 26, long: 26, cup: 24, ring: 14, edge: 9 }; // 손잡이가 앞으로 나오는 만큼 앞면을 안으로 들인다
const EDGE = '#2f2d2b', CANE = '#d9bd8e';
// 손잡이 하나. f0~f1, h0~h1은 서랍이나 문의 앞판, z1은 앞면, kind는 'D' 서랍이거나 'P' 문. o.right는 문 손잡이가 오른쪽에 오는지, o.y는 문 손잡이 높이, o.color는 색
function handle(k, s, kind, f0, f1, h0, h1, z1, o = {}) {
  const L = s.handle, T = k.T, hc = o.color || s.handleColor || EDGE, hf = 'metal', fw = f1 - f0, fh = h1 - h0, mx = (f0 + f1) / 2, my = (h0 + h1) / 2, door = kind !== 'D', in0 = Math.min(34, fw * .3);
  if (!L || L === 'none' || L === 'gap' || fw < 30 || fh < 24) return;
  const x = door ? (o.right ? f1 - in0 : f0 + in0) : mx, y = door ? (o.y === undefined ? my : o.y) : my, spots = door ? [[x, y]] : fw > 700 ? [[lerp(f0, f1, .22), my], [lerp(f0, f1, .78), my]] : [[mx, my]], pit = shade(s.frontColor || s.color, .4);
  if (L === 'knob') for (const [a, b] of spots) { k.disc(hf, hc, a, b, z1 + 1, 8, 2.4, 'z', 14); k.rod(hf, hc, [a, b, z1 - 1], [a, b, z1 + 12], 5.5, 4.5); k.ball(hf, hc, a, b, z1 + 14, 13, 1); }
  if (L === 'bar' || L === 'long') { // 막대와 두 기둥. long은 앞판을 거의 다 가로지른다
    const w = door ? (L === 'long' ? fh * .62 : Math.min(fh > 900 ? 260 : 130, fh * .4)) : L === 'long' ? fw * .72 : Math.min(160, fw * .3), c = door ? clamp(y, h0 + w / 2 + 8, Math.max(h0 + w / 2 + 8, h1 - w / 2 - 8)) : 0, at = e => door ? [x, c + e, 0] : [mx + e, my, 0], z = (p, v) => [p[0], p[1], v];
    k.rod(hf, hc, z(at(-w / 2), z1 + 19), z(at(w / 2), z1 + 19), 5.5); for (const e of [-1, 1]) { k.rod(hf, hc, z(at(e * w * .4), z1 - 1), z(at(e * w * .4), z1 + 19), 4.5); k.ball(hf, hc, ...z(at(e * w / 2), z1 + 19), 5.5); }
  }
  if (L === 'cup') for (const [a, b] of spots) { const q = new T.SphereGeometry(1, 14, 7, 0, PI * 2, 0, PI / 2); q.scale(Math.min(46, fw * .22), Math.min(26, fh * .4), 22); q.translate(a, b - Math.min(9, fh * .12), z1 - 1); k.add(hf, hc, q); } // 아래가 뚫린 반쪽 종
  if (L === 'ring') for (const [a, b] of spots) { const r = Math.min(15, fh * .2), q = new T.TorusGeometry(r, 2.6, 6, 18); q.translate(a, b - r, z1 + 6); k.add(hf, hc, q); k.disc(hf, hc, a, b, z1 + 1.5, 9, 3, 'z', 14); k.ball(hf, hc, a, b, z1 + 6, 4.5); }
  if (L === 'edge') { const w = Math.min(180, (door ? fh : fw) * .5); if (door) { const e = o.right ? f1 : f0; k.box(hf, hc, e - (o.right ? 13 : 1.5), e + (o.right ? 1.5 : 13), y - w / 2, y + w / 2, z1 - 1, z1 + 8, { r: 1.2 }); } else k.box(hf, hc, mx - w / 2, mx + w / 2, h1 - 13, h1 + 1.5, z1 - 1, z1 + 8, { r: 1.2 }); } // 앞판 모서리에 얹은 얇은 금속
  if (L === 'groove') { const w = Math.min(150, (door ? fh : fw) * .45), e = Math.min(8, fh * .12); if (door) { const c = o.right ? f1 - Math.min(26, fw * .25) : f0 + Math.min(26, fw * .25); k.box('dark', pit, c - e, c + e, y - w / 2, y + w / 2, z1 - 8, z1 + .6, { r: 6, seg: 2 }); } else { const c = h1 - Math.min(24, fh * .25); k.box('dark', pit, mx - w / 2, mx + w / 2, c - e, c + e, z1 - 8, z1 + .6, { r: 6, seg: 2 }); } }
  if (L === 'hole') for (const [a, b] of spots) k.disc('dark', pit, a, door ? b : Math.max(my, h1 - Math.max(34, fh * .3)), z1 - 3, Math.min(15, fh * .3), 7.2, 'z', 20);
}
// 서랍이나 문의 앞판 한 장. style은 flat 평평한 판, frame 테두리 안이 들어간 판, slat 세로 홈, cane 테두리 안에 라탄 망
function panel(k, f, c, style, cell, x0, x1, y0, y1, z0, z1) {
  const w = x1 - x0, h = y1 - y0, e = Math.min(64, w * .16, h * .3), gr = cell === 'P' ? 1 : 0;
  if (!style || style === 'flat' || e < 12 || z1 - z0 < 12) return k.box(f, c, x0, x1, y0, y1, z0, z1, { r: 3, grain: gr });
  if (style === 'slat') { k.box(f, c, x0, x1, y0, y1, z0, z1 - 5, { r: 1, grain: 1 }); k.ribs(f, c, x0 + 1, x1 - 1, y0 + 1, y1 - 1, z1 - 5, z1); return; }
  for (const [a, b, u, v, g] of [[x0, x0 + e, y0, y1, 1], [x1 - e, x1, y0, y1, 1], [x0 + e, x1 - e, y0, y0 + e, 0], [x0 + e, x1 - e, y1 - e, y1, 0]]) k.box(f, c, a, b, u, v, z0, z1, { r: 2, grain: g });
  if (style === 'cane') k.box('rattan', CANE, x0 + e - 2, x1 - e + 2, y0 + e - 2, y1 - e + 2, z0 + 5, z0 + 9, { r: .5, ao: () => 1 });
  else k.box(f, c, x0 + e - 2, x1 - e + 2, y0 + e - 2, y1 - e + 2, z0, z1 - 7, { r: 1, grain: gr, ao: (a, b) => .8 + .2 * clamp(Math.min(a - x0 - e, x1 - e - a, b - y0 - e, y1 - e - b) / 30, 0, 1) });
}
// 앞면: 칸막이, 서랍, 문. 상자 x0~x1, y0~y1, 뒤 z0, 앞면 z1
function front(k, s, list, x0, x1, y0, y1, z0, z1, o = {}) {
  const t = o.t || 18, R = rows(list), H = y1 - y0, wood = s.frontFinish || (s.frontColor !== s.color && woody(s.finish) ? 'paint' : s.finish), fc = s.frontColor, gap = 6, in2 = z => clamp(1 - (z1 - z) / Math.max(1, z1 - z0) * .5, .5, 1), depth = (x, y, z) => in2(z);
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
      if (c === 'G') { const e = Math.min(48, cw * .16); for (const [p, w, u, v] of [[f0, f0 + e, h0, h1], [f1 - e, f1, h0, h1], [f0 + e, f1 - e, h0, h0 + e], [f0 + e, f1 - e, h1 - e, h1]]) k.box(wood, fc, p, w, u, v, zf, z1, { grain: w - p < v - u ? 1 : 0 }); k.box('glass', '#cfe0e6', f0 + e, f1 - e, h0 + e, h1 - e, zf + 6, zf + 11, { r: .5, ao: () => 1 }); }
      else if (c === 'M') { k.box(wood, fc, f0, f1, h0, h1, zf, z1 - 3); k.box('mirror', '#dfe6ea', f0 + 14, f1 - 14, h0 + 14, h1 - 14, z1 - 4, z1, { r: 1, ao: () => 1 }); }
      else panel(k, wood, fc, o.metalFront ? 'flat' : s.frontStyle, c, f0, f1, h0, h1, zf, z1);
      // 손잡이
      const hc = o.metalFront ? '#8e9296' : s.handleColor || EDGE;
      if (c === 'D') handle(k, s, 'D', f0, f1, h0, h1, z1, { color: hc });
      else { // 문은 가운데에서 만나는 쪽에 손잡이가 온다
        const right = n === 1 ? !o.hingeRight : j % 2 === 0 && !(n % 2 && j === n - 1), y = o.high === undefined ? (h1 - h0 > 1100 ? lerp(h0, h1, .48) : h1 - Math.min(110, (h1 - h0) * .25)) : lerp(h0, h1, i ? .82 : .18);
        handle(k, s, 'P', f0, f1, h0, h1, z1, { color: hc, right, y });
        if (s.handle === 'gap') { const e = right ? f1 : f0; o.metalFront ? k.box('dark', '#55595e', right ? e - 13 : e, right ? e : e + 13, h0 + 14, h1 - 14, z1 - 10, z1 + .6, { r: 1 }) : own && k.box('dark', shade(s.color, .72), f0 + 2, f1 - 2, h1 - Math.min(26, (h1 - h0) * .1), h1 + .5, z1 - 14, z1 + .6, { r: .5 }); }
      }
    });
  });
}
const legSize = (s, h) => s.legs === 'none' ? 0 : s.legHeight || (s.legs === 'plinth' ? Math.min(60, h * .08) : s.legs === 'caster' ? 60 : s.legs === 'glide' ? Math.min(28, h * .06) : s.legs === 'bun' ? Math.min(70, h * .12) : Math.min(150, h * .25));
// 네 귀퉁이 다리. y0은 바닥, y1은 다리 위
function legs(k, s, x0, x1, y0, y1, z0, z1, o = {}) {
  const f = s.legFinish, c = s.legColor, h = y1 - y0, w = o.w || 45, L = s.legs, xs = s.midLeg ? [x0, (x0 + x1 - w) / 2, x1 - w] : [x0, x1 - w];
  if (h < 5 || L === 'none') return; if (LEG[L]) return LEG[L](k, s, x0, x1, y0, y1, z0, z1, o);
  if (L === 'plinth') { k.box(s.finish, shade(s.color, .93), x0 + 4, x1 - 4, y0, y1 + 1, z0 + 10, z1 - 22, { r: 1, ao: (x, y) => y < (y0 + y1) / 2 ? .75 : .9 }); return; }
  if (L === 'panel') { for (const x of xs) k.box(f, c, x, x + Math.min(w, 40), y0, y1, z0, z1, { grain: 1 }); return; }
  if (L === 'caster') { const r = Math.min(25, h * .42); for (const x of [x0 + 30, x1 - 30]) for (const z of [z0 + 30, z1 - 30]) { for (const e of [-1, 1]) k.disc('plastic', '#2c2e33', x + e * 8, y0 + r, z, r, 9, 'x', 20); k.disc('metal', '#9da1a6', x, y0 + r, z, r * .34, 28, 'x', 12); if (h > r * 2 + 6) { k.box('metal', '#8c9095', x - 15, x + 15, y0 + r * 1.25, y0 + r * 2 + 3, z - r * .8, z + r * .5, { r: 3 }); k.rod('metal', '#8c9095', [x, y0 + r * 2, z + r * .3], [x, y1, z + r * .3], 7); } } return; } // 쌍바퀴와 덮개
  if (L === 'pedestal') { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, r = Math.min(x1 - x0, z1 - z0) * .31; k.disc(f, c, cx, y0 + 10, cz, r, 20, 'y', 40); k.rod(f, c, [cx, y0 + 18, cz], [cx, y1, cz], Math.max(28, r * .16), Math.max(26, r * .14), 24); k.disc(f, c, cx, y1 - 8, cz, r * .55, 14, 'y', 32); return; }
  if (L === 'sled') { const r = 14; for (const x of o.only || [x0 + r, x1 - r]) k.tube(f, c, [[x, y1 - 2, z1 - r], [x, y0 + r, z1 - r], [x, y0 + r, z0 + r], [x, y1 - 2, z0 + r]].flatMap((p, i, a) => { const q = a[(i + 1) % 4]; return i === 3 ? [p] : [p, p.map((v, e) => lerp(v, q[e], .04)), p.map((v, e) => lerp(v, q[e], .96))]; }), r, { n: 60, tension: .02 }); return; }
  for (const x of xs) for (const z of [z0, z1 - w]) {
    const cx = x + w / 2, cz = z + w / 2, sx = Math.sign(cx - (x0 + x1) / 2), sz = Math.sign(cz - (z0 + z1) / 2);
    if (L === 'taper') { const r = Math.min(w / 2, 24), e = Math.min(h * .1, 34); k.rod(f, c, [cx + sx * (w / 2 - r * .55), y0, cz + sz * (w / 2 - r * .55)], [cx - sx * e, y1, cz - sz * e], r * .55, r, 14); }
    else if (L === 'metal') { const r = Math.min(14, w / 2); k.rod(f, c, [x0 > x - 1 ? x + r : x + w - r, y0 + 4, z === z0 ? z + r : z + w - r], [x0 > x - 1 ? x + r : x + w - r, y1, z === z0 ? z + r : z + w - r], r); k.rod('plastic', '#2a2b2e', [x0 > x - 1 ? x + r : x + w - r, y0, z === z0 ? z + r : z + w - r], [x0 > x - 1 ? x + r : x + w - r, y0 + 8, z === z0 ? z + r : z + w - r], r * .9); }
    else if (L === 'dowel') { const r = Math.min(w / 2, 21); k.rod(f, c, [cx, y0, cz], [cx, y1, cz], r * .86, r, 16); } // 곧은 둥근 목봉
    else if (L === 'pipe') { const e = Math.min(w, 28), px = sx < 0 ? x : x + w - e, pz = sz < 0 ? z : z + w - e; k.box(f, c, px, px + e, y0 + 3, y1, pz, pz + e, { grain: 1, r: 2.5 }); k.box('plastic', '#2a2b2e', px + 1, px + e - 1, y0, y0 + 4, pz + 1, pz + e - 1, { r: 1 }); } // 각진 철제 파이프와 발캡
    else if (L === 'bun') { const r = Math.min(40, w * .85, (x1 - x0) / 5, (z1 - z0) / 5), px = cx + sx * (w / 2 - r), pz = cz + sz * (w / 2 - r); k.ball(f, c, px - sx * 6, y0 + h * .46, pz - sz * 6, r, h * .46 / r); k.disc(f, c, px - sx * 6, y1 - h * .06, pz - sz * 6, r * .62, h * .12, 'y', 16); } // 눌린 공 모양 발
    else if (L === 'glide') { const r = Math.min(19, w / 2); k.rod('plastic', '#2a2b2e', [cx + sx * (w / 2 - r - 8), y0, cz + sz * (w / 2 - r - 8)], [cx + sx * (w / 2 - r - 8), y1, cz + sz * (w / 2 - r - 8)], r, r * .8, 14); } // 낮은 조절 발
    else if (L === 'hairpin') { // 철사를 V자로 접은 다리. 위는 몸통 아래에 벌려 붙이고 발은 귀퉁이에 모인다
      const r = Math.min(6, w / 6), sp = Math.min(90, h * .4, (x1 - x0) * .22, (z1 - z0) * .45), foot = [cx + sx * (w / 2 - r - 2), y0 + r, cz + sz * (w / 2 - r - 2)], a = [foot[0] - sx * sp, y1, foot[2] - sz * 6], b = [foot[0] - sx * 6, y1, foot[2] - sz * sp], mix = (p, q, t) => p.map((v, e) => lerp(v, q[e], t));
      k.tube(f, c, [a, mix(a, foot, .9), foot, mix(b, foot, .9), b], r, { n: 20, tension: .35 }); k.box(f, c, Math.min(a[0], b[0]) - 10, Math.max(a[0], b[0]) + 10, y1 - 3, y1, Math.min(a[2], b[2]) - 10, Math.max(a[2], b[2]) + 10, { r: 1 });
    }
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
  door(k, s, L, M, S) { const hp = HOLD[s.handle] && S > 38 ? Math.min(24, S * .5) : 0, q = { ...s, handle: hp ? s.handle : s.handle === 'gap' ? 'gap' : 'none' }; k.box(s.frontColor === s.color || !woody(s.finish) ? s.finish : 'paint', s.frontColor, -L / 2, L / 2, -M / 2, M / 2, -S / 2, S / 2 - hp, { grain: 0 }); const hc = s.handleColor || EDGE; if (['knob', 'cup', 'ring'].includes(q.handle)) k.ball('metal', hc, L * .1, M / 2 - 34, S / 2 - hp / 2, hp / 2, q.handle === 'cup' ? .6 : 1); if (['bar', 'long', 'edge'].includes(q.handle)) { const w = q.handle === 'long' ? L * .3 : 60; k.rod('metal', hc, [-w, M / 2 - 34, S / 2 - Math.min(6, hp / 2)], [w, M / 2 - 34, S / 2 - Math.min(6, hp / 2)], Math.min(5.5, hp / 2)); } for (const e of [-1, 1]) k.disc('metal', '#a5a9ad', e * L * .38, -M / 2 + 24, -S / 2 + 1.5, 17, 3, 'z', 18); },
  back(k, s, L, M, S) { soft(s.finish) ? k.pad(s.finish, s.color, -L / 2, L / 2, -M / 2, M / 2, -S / 2, S / 2, Math.min(50, S * .4), .06) : k.box(s.finish, s.color, -L / 2, L / 2, -M / 2, M / 2, -S / 2, S / 2, { r: 8, seg: 2 }); },
  cushion(k, s, L, M, S) { const f = soft(s.finish) ? s.finish : 'fabric', c = s.seatColor || s.color, q = k.round(-L / 2, L / 2, -S / 2, S / 2, -M / 2, M / 2, Math.min(50, S * .45), 3, .18); q.rotateX(PI / 2); k.add(f, c, q); },
  // 제조사 포장처럼 납작하게 포갠 판재. 끈으로 묶는다
  bundle(k, s, L, M, S, o) {
    const e = 4, l = L, m = M - e * 2, T = S - e * 2, sf = soft(s.finish), c = sf ? s.legColor : s.color, n = Math.max(2, Math.round(T / 19)), t = T / n, i0 = (o && o.index || 0); let y;
    for (let i = 0; i < n; i++) { const z = -T / 2 + t * i, k1 = (i * 7 + i0 * 3) % 5, top = i === n - 1, len = top ? l : l * [1, .97, 1, .94, .99][k1], w = top ? m : m * [1, .98, .95, 1, .93][k1], col = i % 3 === 1 ? shade(c, .95) : c, f = sf ? s.legFinish : s.finish;
      if (!top && k1 === 3) { const g0 = 8; k.box(f, col, -len / 2, -g0, -w / 2, w / 2, z + .8, z + t - .8, { r: 1.5 }); k.box(f, col, g0, len / 2, -w / 2, w / 2, z + .8, z + t - .8, { r: 1.5 }); } else k.box(f, top && !sf ? s.frontColor : col, -len / 2, len / 2, -w / 2, w / 2, z + .8, z + t - .8, { r: 1.5 }); }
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
    else if (kind === 'frame') return canonical(T, w, d, h, (q, L, M, S) => { const a = Math.min(60, M * .12); for (const e of [-1, 1]) { q.box(soft(s.finish) ? s.legFinish : s.finish, s.legColor, -L / 2, L / 2, e < 0 ? -M / 2 : M / 2 - a, e < 0 ? -M / 2 + a : M / 2, -S / 2, S / 2, { grain: 0 }); q.box(soft(s.finish) ? s.legFinish : s.finish, s.legColor, e < 0 ? -L / 2 : L / 2 - a, e < 0 ? -L / 2 + a : L / 2, -M / 2 + a, M / 2 - a, -S / 2, S / 2, { grain: 1 }); } for (let i = 1; i < 6; i++) q.box('wood', '#d9bf94', lerp(-L / 2, L / 2, i / 6) - 25, lerp(-L / 2, L / 2, i / 6) + 25, -M / 2 + a, M / 2 - a, -S * .2, S * .2, { grain: 1, r: 2 }); });
    else { const none = { ...s, legs: 'none', legHeight: undefined }; if (['desk', 'table'].includes(s.type) && h < 120) return canonical(T, w, d, h, (q, L, M, S) => parts.top(q, s, L, M, S)); shapeInto(k, ['desk', 'table', 'vanity', 'chair', 'stool'].includes(s.type) && h > 300 ? s : none, w, h, d); } // 다리나 상판을 떼고 남은 몸통
    return k.group();
  }
  return canonical(T, w, d, h, (k, L, M, S) => parts[kind](k, s, L, M, S, o));
}
function canonical(T, w, d, h, draw) {
  const size = [w, h, d], ord = [0, 1, 2].sort((a, b) => size[b] - size[a] || a - b), [L, M, S] = ord.map(i => size[i]), k = kit(T, L, M, S, true); draw(k, L, M, S);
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
g.FurnModel = { build, oriented, dispose, family, make, lib: { clamp, lerp, shade, rows, HOLD, EDGE, CANE, front, panel, handle, legs, legSize, soft, woody } };
if (typeof module === 'object' && typeof require === 'function') { require('./furn/storage.js'); require('./furn/table.js'); require('./furn/chair.js'); require('./furn/sofa.js'); require('./furn/bed.js'); require('./furn/appliance.js'); require('./furn/misc.js'); require('./furn/gear.js'); require('./furn/p-sidiz.js'); require('./furn/p-herman.js'); require('./furn/p-seats.js'); require('./furn/p-desker.js'); require('./furn/p-desks.js'); require('./furn/p-sofas.js'); require('./furn/p-storage.js'); require('./furn/p-appliance.js'); } // 브라우저에서는 index.html이 부른다
})(typeof window === 'undefined' ? globalThis : window);
