// 제품 전용 모형: 스탠바이미, 미니건조기, 의류 관리기, 창문형 에어컨. 제품 목록과 알아보는 이름은 shapes/p-appliance.js에 있다.
// models의 함수는 (k, s, W, H, D)를 받는다. k는 조각을 모으는 통(furnmodel.js의 kit), s는 빈 곳까지 채운 생김새, W, H, D는 바깥 가로, 높이, 세로(mm).
// 좌표는 x 가로, y 위, z 앞이고 원점은 상자 가운데다. 통이 모든 꼭짓점을 바깥 치수 안으로 누르므로 판정한 크기를 넘지 않는다. 로고와 상표는 그리지 않는다.
// 제조사 사진을 열어 보지 못하고 알려진 생김새대로 만들었다. 치수 비율은 그림용이고 판정에 쓰지 않는다.
(function (g) {
const { clamp, lerp, shade } = g.FurnModel.lib, PI = Math.PI;
// 기록에 색이 없으면 종류의 기본색이 들어온다. 그때는 그 제품의 가장 흔한 색(base)을 쓴다
const PLAIN = ['#eceded', '#f2f3f4', '#17181b', '#d9d3c7'], tone = (s, base) => !s.color || PLAIN.includes(s.color) ? base : s.color;
// 옆모습 [반지름, 높이]를 y축으로 돌린 둥근 조각
const lathe = (k, finish, color, pts, cx, cz, seg = 48) => { const T = g.THREE, q = new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(.01, r), y)), seg); q.translate(cx, 0, cz); k.add(finish, color, q); };
// 앞을 보는 고리(문 테두리)
const ring = (k, finish, color, cx, cy, cz, r, tube) => { const q = new g.THREE.TorusGeometry(r, tube, 10, 56); q.translate(cx, cy, cz); k.add(finish, color, q); };
const DARK = '#25272a';

// 스탠바이미: 둥근 받침, 뒤쪽에 선 가는 기둥, 기둥 위에서 앞으로 나온 팔, 그 끝의 돌아가는 화면. gen 2는 화면을 떼어 내는 2세대
function stanby(k, s, W, H, D, gen) {
  const x = W / 2, y = H / 2, z = D / 2, y0 = -y, body = tone(s, '#f3f1ec'), two = gen === 2;
  const R = Math.min(D / 2 - 1, W * .42), cz = -z + R + 1, bh = clamp(H * .03, 20, two ? 32 : 40);
  // 받침: 숨은 바퀴 다섯 개 위에 얹힌 원반
  for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI + .3, px = Math.cos(a) * R * .74, pz = cz + Math.sin(a) * R * .74; k.disc('plastic', DARK, px, y0 + 7, pz, 7, 12, 'x', 12); }
  lathe(k, 'plastic', body, [[R * .8, y0 + 9], [R - 5, y0 + 10], [R, y0 + 15], [R, y0 + bh - 9], [R - 3, y0 + bh - 3], [R - 12, y0 + bh], [0, y0 + bh]], 0, cz, 64);
  lathe(k, 'plastic', shade(body, .9), [[R * .8, y0 + 9], [0, y0 + 9]], 0, cz, 32);
  k.disc('dark', DARK, 0, y0 + bh * .55, cz - R + 1.5, 5, 4, 'z', 12); // 전원 꽂는 곳
  // 화면. 가로로 놓은 16:9, 위쪽 끝이 전체 높이
  const sw = W, sh = Math.min(sw * .588, H * .5), st = clamp(D * .06, 14, two ? 19 : 27), yc = y - sh / 2, pw = two ? 34 : 46, pd = two ? 26 : 32, pz = cz - R * .62;
  const sz = Math.min(z - st / 2 - 1, pz + pd / 2 + clamp(R * .55, 40, 130) + st / 2), zb = sz - st / 2, zf = sz + st / 2, bz = two ? 5 : 9;
  k.box('plastic', body, -x, x, yc - sh / 2, y, zb, zf, { r: two ? 6 : 9, seg: 2 });
  k.box('screen', '#0b0d11', -x + bz, x - bz, yc - sh / 2 + bz, y - bz, zf - 2, zf + .8, { r: two ? 3 : 1 });
  k.disc('plastic', shade(body, .8), x * .72, yc - sh / 2 + .5, sz, 4, 3, 'y', 10); // 전원 단추
  // 기둥과 팔
  k.disc('plastic', shade(body, .93), 0, y0 + bh + 2, pz, pw * .78, 6, 'y', 28);
  k.box('plastic', body, -pw / 2, pw / 2, y0 + bh - 2, yc + (two ? 18 : 30), pz - pd / 2, pz + pd / 2, { r: two ? pd / 2.1 : 11, seg: 3 });
  const hub = Math.min(sh * .2, two ? 52 : 70), ah = two ? 20 : 27;
  k.box('plastic', body, -(two ? 24 : 32), two ? 24 : 32, yc - ah, yc + ah, pz, zb - 4, { r: 10, seg: 2 });
  k.disc('plastic', shade(body, .95), 0, yc, zb - 8, hub, 16, 'z', 40); k.disc('plastic', shade(body, .85), 0, yc, zb - 1.5, hub + 5, 3, 'z', 40);
  k.box('plastic', shade(body, .82), -pw / 2 + 8, pw / 2 - 8, lerp(y0 + bh, yc, .3), lerp(y0 + bh, yc, .3) + 44, pz - pd / 2 - 5, pz - pd / 2 + 2, { r: 3 }); // 선을 거는 고리
  if (two) { // 2세대: 평평한 뒷면에 화면을 끼우는 판, 접는 받침대, 위쪽의 손잡이 끈 자리
    const dw = sw * .2, dh = sh * .3; k.box('plastic', shade(body, .9), -dw, dw, yc - dh, yc + dh, zb - 5, zb + 1, { r: 10, seg: 2 });
    k.box('plastic', shade(body, .86), -sw * .16, sw * .16, yc - sh * .42, yc - sh * .42 + 12, zb - 4, zb + 1, { r: 3 });
    for (const e of [-1, 1]) { k.box('plastic', shade(body, .86), e * sw * .16 - 6, e * sw * .16 + 6, yc - sh * .42, yc - dh, zb - 4, zb + 1, { r: 3 }); k.box('fabric', '#b9b2a4', e * sw * .3 - 16, e * sw * .3 + 16, y - 26, y - 2, zb - 3, zb + 1, { r: 2 }); }
  } else { // 1세대: 천 느낌의 도톰한 뒷면과 소리 구멍
    k.pad('fabric', '#d6cdbd', -x + 22, x - 22, yc - sh / 2 + 20, y - 20, zb - 7, zb + 2, 16, .04);
    for (const e of [-1, 1]) for (let i = 0; i < 6; i++) k.box('dark', '#8e8779', e * x * .62 - 26, e * x * .62 + 26, yc - sh * .36 + i * 7, yc - sh * .36 + i * 7 + 2.5, zb - 7.6, zb - 6, { r: .5 });
  }
}

// 미니건조기: 모서리가 둥근 흰 상자, 앞의 큰 둥근 문, 위쪽 조작부, 뒤의 배기구. v는 회사마다 다른 문 테두리와 조작부
function dryer(k, s, W, H, D, v) {
  const x = W / 2, y = H / 2, z = D / 2, col = tone(s, v === 'minix' ? '#efece3' : '#f4f4f1'), ft = clamp(H * .03, 10, 20), zf = z - 28, zb = -z + 13, ch = H * .13, top = y - 1.5;
  k.box('plastic', col, -x + 1.5, x - 1.5, -y + ft, top, zb, zf, { r: Math.min(30, W * .07), seg: 3 });
  for (const p of [-1, 1]) for (const q of [zb + 45, zf - 45]) k.rod('plastic', DARK, [p * (x - 48), -y, q], [p * (x - 48), -y + ft + 4, q], 17, 15);
  // 둥근 문: 테두리, 어두운 유리, 볼록한 창, 여는 손잡이
  const fh = top - ch + y - ft, r = Math.min(W * .4, fh * .44), cy = -y + ft + fh * .49, rim = v === 'winix' ? ['metal', '#c9cdd1'] : v === 'winia' ? ['plastic', '#2c2e32'] : ['plastic', shade(col, .93)], dd = Math.min(r * .12, 13);
  k.disc(rim[0], rim[1], 0, cy, zf + 5, r, 12, 'z', 56); ring(k, rim[0], shade(rim[1], v === 'winia' ? 1.5 : .94), 0, cy, zf + 10, r * .87, 7);
  k.disc('screen', '#14181d', 0, cy, zf + 11, r * .76, 6, 'z', 48);
  const dome = new g.THREE.SphereGeometry(r * .62, 32, 10, 0, 2 * PI, 0, PI / 2); dome.rotateX(PI / 2); dome.scale(1, 1, dd / (r * .62)); dome.translate(0, cy, zf + 14); k.add('screen', '#28313a', dome);
  k.box(rim[0], shade(rim[1], .9), r * .84, Math.min(x - 6, r + 12), cy - r * .17, cy + r * .17, zf + 3, zf + 19, { r: 5, seg: 2 });
  k.box('plastic', shade(col, .8), -r - 10, -r + 4, cy - r * .3, cy + r * .3, zf - 1, zf + 6, { r: 3 }); // 경첩
  // 조작부와 그 아래 이음선
  const my = top - ch * .52; k.box('dark', shade(col, .72), -x + 12, x - 12, top - ch - 1.2, top - ch + 1.2, zf - 1, zf + .9, { r: .5 });
  if (v === 'minix') { // 오른쪽의 검은 터치 띠와 둥근 전원 단추
    k.box('screen', '#17191d', x * .08, x * .68, my - ch * .2, my + ch * .2, zf - 1, zf + 2, { r: ch * .19, seg: 2 }); k.disc('plastic', shade(col, .9), x * .82, my, zf + 2, ch * .17, 6, 'z', 24);
    for (let i = 0; i < 4; i++) k.disc('screen', '#aeb6bd', x * (.18 + i * .13), my, zf + 2, 4, 1.2, 'z', 12);
  } else { // 돌리는 손잡이와 표시창, 작은 단추
    const kx = v === 'winix' ? x * .68 : x * .2, kr = ch * .3; k.disc('metal', '#c3c7cb', kx, my, zf + 3, kr + 5, 6, 'z', 32); k.disc(v === 'winia' ? 'plastic' : 'metal', v === 'winia' ? '#303236' : '#d8dbde', kx, my, zf + 11, kr, 14, 'z', 32); k.box('dark', v === 'winia' ? '#d0d3d6' : '#4a4e53', kx - 1.5, kx + 1.5, my + kr * .35, my + kr * .95, zf + 17, zf + 19, { r: .5 });
    const dx = v === 'winix' ? -x * .1 : x * .52; k.box('screen', '#15181c', dx - x * .2, dx + x * .2, my - ch * .2, my + ch * .2, zf - 1, zf + 2, { r: 3 });
    for (let i = 0; i < 3; i++) k.disc('plastic', shade(col, .88), (v === 'winix' ? -x * .78 : -x * .78) + i * x * .16, my, zf + 2, ch * .1, 5, 'z', 16);
  }
  // 옆의 들 때 잡는 홈, 위의 얕은 판
  for (const e of [-1, 1]) k.box('plastic', shade(col, .78), e < 0 ? -x + .3 : x - 2.5, e < 0 ? -x + 2.5 : x - .3, y - H * .3, y - H * .3 + 32, -W * .12, W * .12, { r: 2 });
  k.box('plastic', shade(col, .975), -x + 22, x - 22, top - 2, y, zb + 22, zf - 22, { r: 6, seg: 2 });
  // 뒤: 배기구, 숨구멍, 전선
  const vr = Math.min(W * .11, 55); k.disc('plastic', shade(col, .88), x * .42, y - H * .26, zb - 5, vr, 14, 'z', 32); k.disc('dark', '#33363a', x * .42, y - H * .26, zb - 11.5, vr - 8, 2, 'z', 32);
  k.box('plastic', shade(col, .93), -x + 26, x - 26, -y + ft + 24, y - H * .5, zb - 4, zb + 2, { r: 6 });
  for (let i = 0; i < 7; i++) k.box('dark', '#3a3d41', -x * .7, -x * .05, -y + ft + 50 + i * 11, -y + ft + 54 + i * 11, zb - 5, zb - 3.5, { r: .5 });
  k.rod('plastic', DARK, [-x * .55, y - H * .22, zb - 9], [-x * .55, y - H * .22, zb + 2], 6);
}

// 창문형 에어컨: 세로로 긴 흰 몸통, 위쪽의 바람 나오는 곳, 옆의 숨구멍, 뒤의 방열판
function windowAc(k, s, W, H, D, v) {
  const x = W / 2, y = H / 2, z = D / 2, sam = v === 'samsung', col = tone(s, '#f4f4f2'), bx = x - 2, zf = z - 6, zb = -z + 15, top = y - 2.5;
  k.box('plastic', col, -bx, bx, -y, top, zb, zf, { r: sam ? Math.min(22, W * .07) : 11, seg: 3 });
  k.box('plastic', shade(col, .8), -bx + 6, bx - 6, -y, -y + 7, zb + 8, zf + 2, { r: 2 }); // 바닥 띠
  if (sam) { // 위쪽 덮개가 열리며 바람이 나오고, 아래는 색을 고르는 넓은 판
    const fy = y - H * .36, panel = s.frontColor && s.frontColor !== s.color ? s.frontColor : '#d5d9d6';
    k.box('plastic', shade(col, .985), -bx + 9, bx - 9, fy, top - 12, zf - 2, z - 1.5, { r: 8, seg: 2 });
    k.box('dark', '#2a2d30', -bx + 16, bx - 16, fy - 11, fy - 2, zf - 2, zf + 2.5, { r: 2 });
    for (let j = 0; j < 9; j++) for (let i = 0; i < 12; i++) k.disc('dark', shade(col, .72), lerp(-bx + 34, bx - 34, i / 11), lerp(fy + 30, top - 58, j / 8), z - 1.4, 1.6, 1, 'z', 6); // 잔구멍
    for (let i = 0; i < 3; i++) k.disc('screen', '#9fb4c2', bx - 40 - i * 13, top - 32, z - 1.2, 2.6, 1, 'z', 10);
    k.box('paint', panel, -bx + 9, bx - 9, -y + H * .05, fy - 15, zf - 2, z, { r: 10, seg: 2 });
    for (let i = 0; i < 5; i++) k.disc('plastic', shade(col, .86), -30 + i * 15, top + .5, zf - 34, 4.5, 4, 'y', 14); // 위의 단추
  } else { // 위쪽의 열린 바람 구멍과 날개, 표시창, 아래의 가는 줄이 난 넓은 판
    const o1 = top - H * .04, o0 = top - H * .19, by = o0 - H * .045;
    k.box('dark', '#222528', -bx + 18, bx - 18, o0, o1, zf - 3, zf + 1.5, { r: 4 });
    for (let i = 0; i < 4; i++) { const a = lerp(o0, o1, (i + .5) / 4); k.box('plastic', shade(col, .96), -bx + 22, bx - 22, a - 3, a + 3, zf - 1, z - 1, { r: 1.5 }); }
    k.box('screen', '#1b1e22', -x * .55, x * .55, by - H * .022, by + H * .022, zf - 2, zf + 2.5, { r: 4, seg: 2 });
    for (let i = 0; i < 4; i++) k.disc('screen', '#aab3ba', -x * .3 + i * x * .2, by, zf + 2.6, 3, 1, 'z', 10);
    const p1 = by - H * .05, p0 = -y + H * .07, n = clamp(Math.round((p1 - p0) / 26), 6, 24);
    k.box('plastic', shade(col, .975), -bx + 10, bx - 10, p0, p1, zf - 2, z - 2.5, { r: 7, seg: 2 });
    for (let i = 0; i < n; i++) { const a = lerp(p0 + 22, p1 - 22, i / (n - 1)); k.box('dark', shade(col, .6), -bx + 28, bx - 28, a - 2.2, a + 2.2, z - 3.2, z - 1.6, { r: .5 }); }
    for (let i = 0; i < 4; i++) k.disc('plastic', shade(col, .86), -24 + i * 16, top + .5, zf - 30, 5, 4, 'y', 14);
  }
  // 옆: 뒤쪽 절반의 숨구멍과 들 때 잡는 홈
  const m = clamp(Math.round(H * .5 / 22), 6, 22);
  for (const e of [-1, 1]) { for (let i = 0; i < m; i++) { const a = lerp(-y + H * .2, y - H * .3, i / (m - 1)); k.box('dark', shade(col, .55), e < 0 ? -x + .4 : bx - .6, e < 0 ? -bx + .6 : x - .4, a - 3, a + 3, zb + 18, lerp(zb, zf, .48), { r: .5 }); }
    k.box('plastic', shade(col, .76), e < 0 ? -x + .4 : bx - 1, e < 0 ? -bx + 1 : x - .4, y - H * .2, y - H * .2 + 30, lerp(zb, zf, .58), lerp(zb, zf, .58) + Math.min(90, D * .3), { r: 3 }); }
  // 뒤: 어두운 방열판과 세로 살, 가로 받침살, 물 빼는 꼭지
  const f = Math.max(4, Math.round((W - 60) / 15));
  k.box('dark', '#3b3f43', -bx + 18, bx - 18, -y + H * .07, top - H * .07, zb - 8, zb + 2, { r: 3 });
  for (let i = 0; i < f; i++) { const a = lerp(-bx + 26, bx - 26, i / (f - 1)); k.box('metal', '#8f959b', a - 1.4, a + 1.4, -y + H * .075, top - H * .075, zb - 12, zb - 7, { r: .3 }); }
  for (const a of [.27, .5, .73]) k.box('plastic', shade(col, .7), -bx + 18, bx - 18, lerp(-y, top, a) - 5, lerp(-y, top, a) + 5, zb - 14, zb - 7, { r: 1 });
  k.rod('plastic', shade(col, .7), [x * .5, -y + H * .035, zb - 11], [x * .5, -y + H * .035, zb + 2], 7);
}

g.FurnModel.family({ models: {
  'lg-stanbyme'(k, s, W, H, D) { stanby(k, s, W, H, D, 1); },
  'lg-stanbyme-2'(k, s, W, H, D) { stanby(k, s, W, H, D, 2); },
  // 스탠바이미 Go: 화면이 든 단단한 가방을 닫은 모습. 얇은 변이 세로(앞뒤)면 손잡이를 위로 세우고, 높이면 뚜껑을 위로 눕힌다
  'lg-stanbyme-go'(k, s, W, H, D) {
    const up = D <= H, A = up ? H : D, Tk = up ? D : H, x = W / 2, a = A / 2, t = Tk / 2, col = tone(s, '#d8d3c2'), dk = shade(col, .78), metal = '#85898e';
    const B = (f, c, x0, x1, a0, a1, t0, t1, o) => up ? k.box(f, c, x0, x1, a0, a1, t0, t1, o) : k.box(f, c, x0, x1, t0, t1, a0, a1, o), P = (px, pa, pt) => up ? [px, pa, pt] : [px, pt, pa];
    const hh = clamp(A * .065, 14, 30), top = a - hh, seam = t * .12, e = Math.min(4, Tk * .05), r = Math.min(24, Tk * .28);
    B('plastic', col, -x + 3, x - 3, -a + 3, top, -t + e, seam - 1.5, { r, seg: 3 }); B('plastic', col, -x + 3, x - 3, -a + 3, top, seam + 1.5, t - e, { r, seg: 3 });
    B('dark', '#303234', -x + 7, x - 7, -a + 7, top - 4, seam - 3, seam + 3, { r: 2 });
    // 모서리 보호대와 앞뒤 면의 도드라진 줄
    const c = Math.min(W * .1, A * .16, 70);
    for (const sx of [-1, 1]) for (const sa of [-1, 1]) B('plastic', dk, sx < 0 ? -x : x - c, sx < 0 ? -x + c : x, sa < 0 ? -a : top - c + 3, sa < 0 ? -a + c : top + 3, -t, t, { r: Math.min(16, c * .3), seg: 2 });
    const n = clamp(Math.round((top + a) / 70), 3, 7);
    for (const f of [-1, 1]) { B('plastic', shade(col, .95), -x + c + 10, x - c - 10, -a + c * .6, top - c * .6, f < 0 ? -t + e - 1.5 : t - e - .5, f < 0 ? -t + e + .5 : t - e + 1.5, { r: 8 });
      for (let i = 0; i < n; i++) { const m = lerp(-a + c * .6 + 22, top - c * .6 - 22, i / (n - 1)); B('plastic', shade(col, .9), -x + c + 26, x - c - 26, m - 7, m + 7, f < 0 ? -t : t - e, f < 0 ? -t + e : t, { r: 2.5 }); } }
    // 잠금쇠(위와 양옆), 경첩(아래), 손잡이
    for (const px of [-x * .56, x * .56]) { B('metal', metal, px - 24, px + 24, top - 5, top + 5, seam - 17, seam + 17, { r: 3 }); B('plastic', DARK, px - 15, px + 15, top + 2, top + 8, seam - 7, seam + 7, { r: 2 }); B('metal', metal, px - 26, px + 26, -a, -a + 6, seam - 13, seam + 13, { r: 2 }); }
    for (const sx of [-1, 1]) B('metal', metal, sx < 0 ? -x : x - 6, sx < 0 ? -x + 6 : x, -22, 22, seam - 16, seam + 16, { r: 3 });
    const hw = Math.min(W * .13, 95), hr = Math.min(8, hh * .3);
    for (const px of [-hw, hw]) { B('plastic', DARK, px - 15, px + 15, top - 2, top + 6, -Math.min(t - e, 17), Math.min(t - e, 17), { r: 3 }); k.rod('plastic', DARK, P(px, top, 0), P(px, a - hr, 0), hr); k.ball('plastic', DARK, ...P(px, a - hr, 0), hr); }
    k.rod('plastic', '#3a3c40', P(-hw, a - hr, 0), P(hw, a - hr, 0), hr); k.rod('plastic', '#4a4d52', P(-hw * .62, a - hr, 0), P(hw * .62, a - hr, 0), Math.min(hr + 2.5, hh * .45));
    B('plastic', dk, x - 5, x - .5, -a * .62, -a * .62 + 60, -t * .5, seam - 6, { r: 2 }); // 전원과 단자 덮개
  },
  'minix-dryer'(k, s, W, H, D) { dryer(k, s, W, H, D, 'minix'); },
  'winix-dryer'(k, s, W, H, D) { dryer(k, s, W, H, D, 'winix'); },
  'winia-dryer'(k, s, W, H, D) { dryer(k, s, W, H, D, 'winia'); },
  // 스타일러: 앞면 전체가 거울이나 유리인 키 큰 장. 손잡이가 없고 문 가운데쯤에 터치 단추가 한 줄 있다
  'lg-styler'(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, given = tone(s, null), side = given ? shade(given, .93) : '#2e2a29', door = given ? ['screen', given] : ['screen', '#3b3533'], ft = clamp(H * .018, 16, 38), dt = Math.min(24, D * .05), zf = z - dt - 1.5, zb = -z + 9, top = y - 3;
    k.box('paint', side, -x, x, -y + ft, top, zb, zf, { r: 6, seg: 2, plain: true });
    k.box('dark', '#1c1b1b', -x + 12, x - 12, -y + 5, -y + ft + 3, zb + 30, zf - 26, { r: 2 });
    for (const p of [-1, 1]) for (const q of [zb + 40, zf - 40]) k.disc('plastic', DARK, p * (x - 42), -y + ft / 2, q, 17, ft, 'y', 16);
    // 문: 몸통보다 살짝 작고 바닥에서 떠 있다
    k.box('dark', '#171616', -x + 4, x - 4, -y + ft + 6, top - 2, zf - 1, zf + 2, { r: 1 });
    k.box(door[0], door[1], -x + 1.5, x - 1.5, -y + ft + 5, y - 1, zf + 1.5, z, { r: 3.5, seg: 2 });
    k.box('dark', '#121212', x - 2.5, x - .3, -H * .09, H * .09, zf + 6, z - 6, { r: 1 }); // 문 옆의 잡는 홈
    // 터치 단추 한 줄과 작은 표시
    const cy = -y + H * .6, step = Math.min(30, W * .075), lit = given && parseInt(given.slice(1, 3), 16) > 150 ? '#6c7278' : '#d9dee2';
    for (let i = -3; i <= 3; i++) { k.disc('screen', lit, i * step, cy, z - .5, i === 3 ? 6 : 4.5, 1, 'z', 14); k.disc(door[0], door[1], i * step, cy, z - .3, i === 3 ? 4.8 : 3.4, 1, 'z', 14); if (Math.abs(i) < 3) k.box('screen', lit, i * step - 3.5, i * step + 3.5, cy + 15, cy + 16.6, z - 1, z, { r: .3 }); }
    k.box('screen', lit, -step * .8, step * .8, cy + 34, cy + 36, z - 1, z, { r: .4 });
    // 위의 김 빠지는 곳, 뒤의 덮개와 숨구멍, 전선
    k.box('dark', '#232222', -x + 34, x - 34, top - 2, y, zb + 26, zb + 84, { r: 3 });
    for (let i = 0; i < 5; i++) k.box('paint', shade(side, 1.5), -x + 44, x - 44, y - .6, y, zb + 34 + i * 9, zb + 38 + i * 9, { r: .3, plain: true });
    k.box('paint', shade(side, given ? .9 : 1.45), -x + 24, x - 24, -y + ft + H * .2, top - 50, zb - 6, zb + 2, { r: 5, plain: true });
    k.box('paint', shade(side, given ? .84 : 1.7), -x + 24, x - 24, -y + ft + 24, -y + ft + H * .19, zb - 8, zb + 2, { r: 5, plain: true });
    for (let i = 0; i < 9; i++) k.box('dark', '#141414', -x * .6, x * .6, -y + ft + 50 + i * 13, -y + ft + 55 + i * 13, zb - 9, zb - 7.4, { r: .4 });
    k.rod('plastic', DARK, [x * .6, -y + ft + H * .24, zb - 8], [x * .6, -y + ft + H * .24, zb + 2], 6);
  },
  'samsung-window-ac'(k, s, W, H, D) { windowAc(k, s, W, H, D, 'samsung'); },
  'paseco-window-ac'(k, s, W, H, D) { windowAc(k, s, W, H, D, 'paseco'); },
} });
})(typeof window === 'undefined' ? globalThis : window);
