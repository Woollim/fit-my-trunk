// 의자: 식탁 의자, 스툴, 바퀴 달린 의자, 휘어진 나무 의자. 그리는 법만 담는다. 종류와 변수의 형식은 shapes/chair.js에 있다.
// make의 함수는 (k, s, W, H, D)를 받는다. k는 조각을 모으는 통(furnmodel.js의 kit), s는 빈 곳까지 채운 생김새, W, H, D는 바깥 가로, 높이, 세로(mm).
// 좌표는 x 가로, y 위, z 앞이고 원점은 상자 가운데다. 통이 모든 꼭짓점을 바깥 치수 안으로 누르므로 판정한 크기를 넘지 않는다.
(function (g) {
const { clamp, lerp, shade, HOLD, EDGE, front, legs, legSize } = g.FurnModel.lib, PI = Math.PI;
g.FurnModel.family({ kind: { stool: 'chair' }, make: {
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
} });
})(typeof window === 'undefined' ? globalThis : window);
