// 제품 전용 모형: 스탠바이미, 미니건조기, 의류 관리기, 창문형 에어컨. 제품 목록과 알아보는 이름은 shapes/p-appliance.js에 있다.
// models의 함수는 (k, s, W, H, D)를 받는다. k는 조각을 모으는 통(furnmodel.js의 kit), s는 빈 곳까지 채운 생김새, W, H, D는 바깥 가로, 높이, 세로(mm).
// 좌표는 x 가로, y 위, z 앞이고 원점은 상자 가운데다. 통이 모든 꼭짓점을 바깥 치수 안으로 누르므로 판정한 크기를 넘지 않는다. 로고와 상표는 그리지 않는다.
// 스탠바이미 1·2세대, 스탠바이미 Go, 스타일러는 LG전자 제품 페이지의 사진을 보고 맞췄다. 건조기와 창문형 에어컨은 사진을 보지 못해 알려진 생김새대로 만들었다. 모양 값은 판정에 쓰지 않는다.
(function (g) {
const { clamp, lerp, shade } = g.FurnModel.lib, PI = Math.PI;
// 기록에 색이 없으면 종류의 기본색이 들어온다. 그때는 그 제품의 가장 흔한 색(base)을 쓴다
const PLAIN = ['#eceded', '#f2f3f4', '#17181b', '#d9d3c7'], tone = (s, base) => !s.color || PLAIN.includes(s.color) ? base : s.color;
// 옆모습 [반지름, 높이]를 y축으로 돌린 둥근 조각
const lathe = (k, finish, color, pts, cx, cz, seg = 48) => { const T = g.THREE, q = new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(.01, r), y)), seg); q.translate(cx, 0, cz); k.add(finish, color, q); };
// 앞을 보는 고리(문 테두리)
const ring = (k, finish, color, cx, cy, cz, r, tube) => { const q = new g.THREE.TorusGeometry(r, tube, 10, 56); q.translate(cx, cy, cz); k.add(finish, color, q); };
const DARK = '#25272a';

// 스탠바이미: 얇고 둥근 받침, 뒤쪽 가장자리에 선 둥근 기둥, 기둥에서 앞으로 나온 팔, 그 끝의 돌아가는 화면. 온통 따뜻한 흰색이다
// 1세대는 기둥이 팔 위로 조금 솟고 팔이 은색 봉이다. 2세대(gen 2)는 받침이 작고 기둥이 가늘며 팔이 몸통과 같은 색이고 화면이 얇다
function stanby(k, s, W, H, D, gen) {
  const x = W / 2, y = H / 2, z = D / 2, y0 = -y, two = gen === 2, body = tone(s, two ? '#ece6df' : '#e8e1d4');
  const R = two ? Math.min(D * .4, W * .34) : Math.min(D / 2 - 1, W * .42), cz = -z + R + 1, bh = clamp(H * .028, 20, two ? 40 : 34);
  for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI + .3; k.disc('plastic', DARK, Math.cos(a) * R * .74, y0 + 6, cz + Math.sin(a) * R * .74, 6, 12, 'x', 12); } // 숨은 바퀴
  lathe(k, 'plastic', body, [[R * .86, y0 + 7], [R - 4, y0 + 8], [R, y0 + 13], [R, y0 + bh - 8], [R - 3, y0 + bh - 2.5], [R - 11, y0 + bh], [0, y0 + bh]], 0, cz, 64);
  lathe(k, 'plastic', shade(body, .88), [[R * .86, y0 + 7], [0, y0 + 7]], 0, cz, 32);
  k.disc('dark', DARK, 0, y0 + bh * .55, cz - R + 1.5, 5, 4, 'z', 12); // 전원 꽂는 곳
  // 화면. 가로로 놓은 16:9, 위쪽 끝이 전체 높이, 앞면이 전체 세로의 끝
  const sw = W, sh = Math.min(sw * .585, H * .5), st = clamp(D * .06, 14, two ? 18 : 26), yc = y - sh / 2, pr = two ? 13 : 19, pz = cz - R + pr + (two ? R * .3 : 12);
  const zf = z - 1, zb = zf - st, sz = (zf + zb) / 2, bz = two ? 7 : 10;
  k.box('plastic', body, -x, x, yc - sh / 2, y, zb, zf, { r: two ? 6 : 9, seg: 2 });
  k.box('screen', '#0b0d11', -x + bz, x - bz, yc - sh / 2 + bz, y - bz, zf - 2, zf + .8, { r: 1 });
  // 기둥과 팔
  const ay = yc - (two ? 0 : sh * .12), ptop = two ? ay : Math.min(y - pr - 2, ay + 70);
  k.disc('plastic', shade(body, .95), 0, y0 + bh + 2, pz, pr * 1.5, 5, 'y', 28);
  k.rod('plastic', body, [0, y0 + bh - 2, pz], [0, ptop, pz], pr, pr, 24); k.ball('plastic', body, 0, ptop, pz, pr);
  if (two) { // 몸통 색의 굵은 팔이 기둥 뒤로 조금 나오고, 화면 뒤의 둥근 판에 붙는다
    k.rod('plastic', body, [0, ay, pz - pr - 14], [0, ay, zb - 6], pr + 1, pr + 1, 20); k.ball('plastic', body, 0, ay, pz - pr - 14, pr + 1);
    k.disc('plastic', shade(body, .96), 0, ay, zb - 5, Math.min(sh * .16, 46), 10, 'z', 36);
    for (let i = 0; i < 12; i++) k.box('dark', shade(body, .6), -x + 1, -x + 2.6, yc + sh * .1 + i * 6, yc + sh * .1 + i * 6 + 2.4, zb + 3, zf - 4, { r: .3 }); // 옆의 소리 구멍
    for (let i = 0; i < 3; i++) k.box('dark', shade(body, .55), -x + 1, -x + 2.6, yc - sh * .3 + i * 22, yc - sh * .3 + i * 22 + 12, sz - 3, sz + 3, { r: 1 }); // 단자와 단추
    const dw = sw * .3; k.box('plastic', shade(body, .97), -dw, dw, yc - sh * .4, yc + sh * .4, zb - 3, zb + 1, { r: 8, seg: 2 }); // 떼어 내 세울 때 쓰는 뒤판
  } else { // 은색 봉 팔과 화면 뒤의 둥근 돌림판, 천 느낌의 도톰한 뒷면
    k.rod('metal', '#b4b8bc', [0, ay, pz], [0, ay, zb - 6], 11, 11, 20); k.disc('metal', '#a9adb1', 0, ay, pz + pr + 3, 14, 8, 'z', 20);
    k.disc('plastic', shade(body, .95), 0, ay, zb - 8, Math.min(sh * .2, 66), 12, 'z', 40);
    k.pad('fabric', shade(body, .9), -x + 20, x - 20, yc - sh / 2 + 18, y - 18, zb - 6, zb + 2, 16, .04);
    k.box('plastic', shade(body, .8), -9, 9, lerp(y0 + bh, ay, .3), lerp(y0 + bh, ay, .3) + 40, pz - pr - 4, pz - pr + 3, { r: 3 }); // 선을 거는 고리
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
  // 스탠바이미 Go: 모서리가 둥근 밝은 베이지 가방을 닫은 모습. 손잡이 쪽 옆면에 갈색 손잡이와 양쪽 걸쇠, 단자가 있고 반대쪽에 경첩이 있다
  // 얇은 변이 세로(앞뒤)면 손잡이를 위로 세우고, 높이면 뚜껑을 위로 눕혀 손잡이가 앞을 본다
  'lg-stanbyme-go'(k, s, W, H, D) {
    const up = D <= H, A = up ? H : D, Tk = up ? D : H, x = W / 2, a = A / 2, t = Tk / 2, col = tone(s, '#dcd1c6'), edge = shade(col, .93), metal = '#9a9da1';
    const B = (f, c, x0, x1, a0, a1, t0, t1, o) => up ? k.box(f, c, x0, x1, a0, a1, t0, t1, o) : k.box(f, c, x0, x1, t0, t1, a0, a1, o);
    const ft = Math.min(5, Tk * .05), seam = t * .3, r = Math.min(30, Tk * .3), top = a - 3, b0 = -t + ft;
    B('plastic', col, -x, x, -a + 2, top, b0, seam - 1.5, { r, seg: 3 }); B('plastic', col, -x, x, -a + 2, top, seam + 1.5, t, { r, seg: 3 });
    B('dark', '#2b2c2e', -x + 5, x - 5, -a + 6, top - 4, seam - 3, seam + 3, { r: 2 });
    // 바닥의 고무 발
    for (const px of [-1, 1]) for (const pa of [-1, 1]) B('plastic', '#3a3a3b', px * (x - 70) - 22, px * (x - 70) + 22, pa * (a - 60) - 9, pa * (a - 60) + 9, -t, b0 + 2, { r: 4 });
    // 손잡이 쪽 옆면: 갈색 손잡이, 양쪽 걸쇠, 작은 단자
    const hm = (b0 + seam) / 2, hw = W * .19, hh = Math.min((seam - b0) * .3, 16);
    B('plastic', edge, -hw - 14, hw + 14, top - 2, top + 1.2, hm - hh - 7, hm + hh + 7, { r: 6, seg: 2 });
    B('leather', '#8b6a5c', -hw, hw, top - 1, a, hm - hh, hm + hh, { r: Math.min(hh, 12), seg: 3 });
    for (const e of [-1, 1]) { B('plastic', edge, e * (x - 52) - 24, e * (x - 52) + 24, top - 3, a - .5, b0 + 6, t - 6, { r: 4, seg: 2 }); B('metal', metal, e * (x - 52) - 15, e * (x - 52) + 15, top, a, seam - 9, seam + 9, { r: 2 });
      B('metal', metal, e * x * .62 - 20, e * x * .62 + 20, -a, -a + 5, seam - 12, seam + 12, { r: 2 }); } // 반대쪽 경첩
    B('dark', '#232425', hw + 38, hw + 58, top, top + 1.6, hm - 5, hm + 5, { r: 4 }); k.disc('dark', '#232425', ...(up ? [hw + 84, top + .8, hm] : [hw + 84, hm, top + .8]), 4, 1.6, up ? 'y' : 'z', 12);
  },
  'minix-dryer'(k, s, W, H, D) { dryer(k, s, W, H, D, 'minix'); },
  'winix-dryer'(k, s, W, H, D) { dryer(k, s, W, H, D, 'winix'); },
  'winia-dryer'(k, s, W, H, D) { dryer(k, s, W, H, D, 'winia'); },
  // 스타일러: 손잡이 없는 밋밋한 통문의 키 큰 장. 문 왼쪽에 세로로 긴 검은 유리 띠가 있고 그 가운데쯤에 터치 단추가 세로로 놓인다. 받침은 검고 옆면은 밝은 회색
  'lg-styler'(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, panel = tone(s, '#ece4d5'), side = '#dfe1e3', ft = clamp(H * .016, 14, 34), dt = Math.min(24, D * .045), zf = z - dt - 1.5, zb = -z + 9, top = y - 3, sw = clamp(W * .1, 34, 64), d0 = -y + ft + 5;
    k.box('paint', side, -x, x, -y + ft, top, zb, zf, { r: 5, seg: 2, plain: true });
    k.box('plastic', '#1b1b1c', -x + 3, x - 3, -y + 3, -y + ft + 3, zb + 24, z - 14, { r: 2 }); // 검은 받침
    for (const p of [-1, 1]) for (const q of [zb + 40, zf - 40]) k.disc('plastic', DARK, p * (x - 42), -y + 2.5, q, 15, 5, 'y', 16);
    // 문: 검은 틀 위에 왼쪽 유리 띠와 넓은 색 판
    k.box('plastic', '#1a1a1b', -x + 1, x - 1, d0, y - 1, zf + 1.5, z - 2, { r: 2.5 });
    k.box('screen', '#121314', -x + 1.5, -x + sw, d0 + 1, y - 2, z - 3, z, { r: 2 });
    k.box('screen', panel, -x + sw + 2, x - 1.5, d0 + 1, y - 2, z - 3, z, { r: 2 });
    const cx = -x + sw / 2 + .75, cy = -y + H * .64, step = Math.min(24, H * .013), ir = Math.min(4.5, sw * .12);
    for (let i = 0; i < 6; i++) { k.disc('screen', '#aeb4ba', cx, cy - i * step, z - .4, ir, 1, 'z', 12); k.disc('screen', '#121314', cx, cy - i * step, z - .25, ir * .7, 1, 'z', 12); }
    k.box('screen', '#aeb4ba', cx - ir * 1.6, cx + ir * 1.6, cy + step * 1.1, cy + step * 1.1 + 1.6, z - 1, z, { r: .3 });
    // 위의 김 빠지는 곳, 뒤의 덮개와 숨구멍, 전선
    k.box('dark', '#232222', -x + 34, x - 34, top - 2, y, zb + 26, zb + 84, { r: 3 });
    for (let i = 0; i < 5; i++) k.box('paint', side, -x + 44, x - 44, y - .6, y, zb + 34 + i * 9, zb + 38 + i * 9, { r: .3, plain: true });
    k.box('paint', shade(side, .93), -x + 24, x - 24, -y + ft + H * .2, top - 50, zb - 6, zb + 2, { r: 5, plain: true });
    k.box('paint', shade(side, .87), -x + 24, x - 24, -y + ft + 24, -y + ft + H * .19, zb - 8, zb + 2, { r: 5, plain: true });
    for (let i = 0; i < 9; i++) k.box('dark', '#3a3b3d', -x * .6, x * .6, -y + ft + 50 + i * 13, -y + ft + 55 + i * 13, zb - 9, zb - 7.4, { r: .4 });
    k.rod('plastic', DARK, [x * .6, -y + ft + H * .24, zb - 8], [x * .6, -y + ft + H * .24, zb + 2], 6);
  },
  'samsung-window-ac'(k, s, W, H, D) { windowAc(k, s, W, H, D, 'samsung'); },
  'paseco-window-ac'(k, s, W, H, D) { windowAc(k, s, W, H, D, 'paseco'); },
} });
})(typeof window === 'undefined' ? globalThis : window);
