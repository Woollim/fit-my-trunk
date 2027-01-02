// 수납 가구를 그리는 법만 담는다. 종류와 변수의 형식은 shapes/storage.js에 있다.
// make의 함수는 (k, s, W, H, D)를 받는다. k는 조각을 모으는 통(furnmodel.js의 kit), s는 빈 곳까지 채운 생김새, W, H, D는 바깥 가로, 높이, 세로(mm).
// 좌표는 x 가로, y 위, z 앞이고 원점은 상자 가운데다. 통이 모든 꼭짓점을 바깥 치수 안으로 누르므로 판정한 크기를 넘지 않는다.
(function (g) {
const { clamp, lerp, shade, rows, HOLD, EDGE, front, legs, legSize } = g.FurnModel.lib, PI = Math.PI;
const THICK = { thin: 12, normal: 18, thick: 32 }, RELIEF = { frame: 5, louver: 6, groove: 5, cane: 5 }, STEEL = '#c6c9cd', WHEEL = '#2b2c30';

// ---- 값싼 조각. 통의 box는 모서리를 둥글려 상자 하나에 삼각형 108개를 쓴다. 철망이나 빗살처럼 많이 놓는 것은 삼각형 12개짜리 상자로 그린다
function cheap(k) {
  if (k.$cheap) return k.$cheap;
  const b = k.round(0, 1, 0, 1, 0, 1, .1, 1), Box = b.constructor, Geo = Object.getPrototypeOf(Box.prototype).constructor, Attr = b.attributes.position.constructor; b.dispose();
  const flat = (finish, color, x0, x1, y0, y1, z0, z1, o) => { const e = [x1 - x0, y1 - y0, z1 - z0]; if (!(e[0] > .3 && e[1] > .3 && e[2] > .3)) return; const q = new Box(e[0], e[1], e[2]); q.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); k.add(finish, color, q, { grain: e.indexOf(Math.max(...e)), ...o }); };
  // 볼록한 다각형 pts를 축 방향으로 c0에서 c1까지 밀어 낸 기둥. axis가 'y'면 점은 [x, z], 'z'면 [x, y]
  const prism = (finish, color, pts, c0, c1, axis, o) => {
    if (!(c1 - c0 > .3) || pts.length < 3) return; const P = (p, c) => axis === 'y' ? [p[0], c, p[1]] : [p[0], p[1], c], v = [], n = pts.length, tri = (a, b, c) => v.push(...a, ...b, ...c);
    for (let i = 1; i < n - 1; i++) { tri(P(pts[0], c1), P(pts[i], c1), P(pts[i + 1], c1)); tri(P(pts[0], c0), P(pts[i + 1], c0), P(pts[i], c0)); }
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; tri(P(a, c0), P(b, c0), P(b, c1)); tri(P(a, c0), P(b, c1), P(a, c1)); }
    const q = new Geo(); q.setAttribute('position', new Attr(v, 3)); q.computeVertexNormals(); k.add(finish, color, q, o);
  };
  return k.$cheap = { flat, prism };
}
// 바퀴 넷. 자리는 기둥 아래
function casters(k, xs, zs, y0, h) { const r = Math.max(6, h * .42); for (const x of xs) for (const z of zs) { k.disc('plastic', WHEEL, x, y0 + r, z, r, Math.min(22, r * .9), 'x', 14); k.rod('metal', '#8c9095', [x, y0 + r, z], [x, y0 + h, z], Math.min(6, r * .4), undefined, 6); } }
// 앞면의 칸마다 앞판이 놓인 자리. furnmodel.js의 front와 같은 식으로 나눈다
function cellsOf(s, list, x0, x1, y0, y1, out = []) {
  const R = rows(list), H = y1 - y0;
  R.forEach((r, i) => { const a = y0 + H * r.y0, b = y0 + H * r.y1, n = r.cells.length, cw = (x1 - x0) / n; [...r.cells].forEach((c, j) => { const l = x0 + cw * j, grip = c === 'D' && s.handle === 'gap' ? Math.min(24, (b - a) * .16) : 0; out.push({ c, l, q: l + cw, a, b, x0: l + (j ? 3 : 1), x1: l + cw - (j < n - 1 ? 3 : 1), y0: a + (i < R.length - 1 ? 3 : 1), y1: b - (i ? 3 : 1) - grip }); }); });
  return out;
}
// 문과 서랍 앞판 위에 덧붙이는 무늬. z는 앞판의 면, rel은 그 앞으로 쓸 수 있는 두께
function dress(k, s, cells, z, rel) {
  const st = cheap(k), style = s.doorStyle, fin = s.frontFinish || (s.frontColor !== s.color && s.finish === 'wood' ? 'paint' : s.finish), fc = s.frontColor, many = cells.length > 6;
  for (const c of cells) {
    if (c.c !== 'D' && c.c !== 'P') continue; const w = c.x1 - c.x0, h = c.y1 - c.y0; if (w < 50 || h < 50) continue;
    if (style === 'groove') { const n = clamp(Math.round(w / 26), 3, 30), p = w / n; for (let i = 0; i < n; i++) st.flat(fin, i % 2 ? fc : shade(fc, .97), c.x0 + p * (i + .14), c.x0 + p * (i + .86), c.y0, c.y1, z - .5, z + rel, { grain: 1 }); continue; }
    const e = clamp(Math.min(w, h) * .17, 12, 62), rim = (a, b, u, v, grain) => many ? st.flat(fin, fc, a, b, u, v, z - .5, z + rel, { grain }) : k.box(fin, fc, a, b, u, v, z - .5, z + rel, { r: 1.5, grain });
    rim(c.x0, c.x0 + e, c.y0, c.y1, 1); rim(c.x1 - e, c.x1, c.y0, c.y1, 1); rim(c.x0 + e, c.x1 - e, c.y0, c.y0 + e, 0); rim(c.x0 + e, c.x1 - e, c.y1 - e, c.y1, 0);
    if (style === 'louver') { const n = clamp(Math.round((h - e * 2) / 46), 2, 16), p = (h - e * 2) / n; for (let i = 0; i < n; i++) st.flat(fin, fc, c.x0 + e, c.x1 - e, c.y0 + e + p * (i + .12), c.y0 + e + p * (i + .8), z - .5, z + rel * .75, { grain: 0, ao: (x, y) => y > c.y0 + e + p * (i + .5) ? 1 : .7 }); }
    if (style === 'cane') { st.flat('fabric', '#dcc79e', c.x0 + e, c.x1 - e, c.y0 + e, c.y1 - e, z - .5, z + 1.5); }
  }
}
// 뚫린 칸에 넣은 상자나 바구니
function baskets(k, s, cells, z0, z1, t) {
  const st = cheap(k), rattan = s.baskets === 'rattan', col = rattan ? '#c49a62' : s.seatColor !== s.color ? s.seatColor : '#b7b0a2';
  for (const c of cells) {
    const w = c.q - c.l, h = c.b - c.a; if (c.c !== 'O' || w < 180 || w > 700 || h < 150 || h > 520 || z1 - z0 < 120) continue;
    const x0 = c.l + t / 2 + 10, x1 = c.q - t / 2 - 10, y0 = c.a + t / 2 + 1, y1 = Math.min(c.b - t / 2 - 14, y0 + 340), zf = z1 - 8, mx = (x0 + x1) / 2;
    k.box(rattan ? 'wood' : 'fabric', col, x0, x1, y0, y1, z0 + 20, zf, { r: rattan ? 8 : 12, seg: 2 });
    if (rattan) { const n = clamp(Math.round((y1 - y0) / 24), 3, 12), p = (y1 - y0 - 16) / n; for (let i = 0; i < n; i++) st.flat('wood', shade(col, i % 2 ? .82 : .92), x0 + 6, x1 - 6, y0 + 8 + p * (i + .2), y0 + 8 + p * (i + .75), zf - 1, zf + 1.2); }
    st.flat('dark', shade(col, .45), mx - Math.min(45, w * .2), mx + Math.min(45, w * .2), y1 - 50, y1 - 30, zf - 1, zf + 1.4);
  }
}
// 미닫이문. 문이 앞뒤 두 줄로 엇갈려 겹치고 옆에 알루미늄 띠가 보인다
function sliding(k, s, letters, x0, x1, y0, y1, zf) {
  const st = cheap(k), n = letters.length, pw = (x1 - x0) / n, fin = s.frontFinish || (s.frontColor !== s.color && s.finish === 'wood' ? 'paint' : s.finish), rail = Math.min(26, (y1 - y0) * .06);
  k.box('dark', shade(s.color, .4), x0, x1, y0, y1, zf - 46, zf - 42, { r: .5 });
  for (const e of [0, 1]) k.box('metal', STEEL, x0, x1, e ? y1 - rail : y0, e ? y1 : y0 + rail, zf - 40, zf, { r: 1 });
  [...letters].forEach((c, j) => {
    const back = j % 2, a = x0 + pw * j - (j && !back ? 14 : 0), b = x0 + pw * (j + 1) + (j < n - 1 && !back ? 14 : 0), z1 = zf - (back ? 20 : 1), z0 = z1 - 17, e = Math.min(16, pw * .08);
    k.box(fin, s.frontColor, a + e, b - e, y0 + rail, y1 - rail, z0, z1 - 2, { r: 1, grain: 1 });
    if (c === 'M') st.flat('mirror', '#dfe6ea', a + e + 4, b - e - 4, y0 + rail + 4, y1 - rail - 4, z1 - 2.5, z1 - .8);
    for (const u of [a, b - e]) st.flat('metal', STEEL, u, u + e, y0 + rail, y1 - rail, z0, z1, { grain: 1 });
  });
}

// ---- 상자에 앞면을 붙인 몸통. 책장, 서랍장, 옷장, 거실장, 신발장, 사이드보드, 사물함이 함께 쓴다. 자리는 x0~x1, y0~y1, z0~z1이고 칸마다 앞판이 놓인 자리를 돌려준다
// o.front, o.cols: s의 것 대신 쓸 앞면. o.legs가 false면 다리 없이. o.rel: 앞판을 안으로 들일 만큼
function carcass(k, s, x0, x1, y0, y1, z0, z1, o = {}) {
  const st = cheap(k), W = x1 - x0, H = y1 - y0, D = z1 - z0, cols = o.front ? null : o.cols || s.cols, list = o.front || s.front, all = (cols || list).join(''), hasO = /O/.test(all), cover = !hasO && !/G/.test(all), closed = /[DPGM]/.test(all);
  const slide = s.doorStyle === 'sliding' && !cols && list.length === 1 && !/[DOG]/.test(all) && list[0].replace(/\d/g, '').length > 1, style = slide ? 'flat' : s.doorStyle;
  const t = Math.max(3, Math.min(s.thick || THICK[s.boards] || 18, Math.min(W, H, D) / 5)), tt = Math.max(3, Math.min(s.topThick || t, H / 4)), side = s.caseSide || 'panel', open = side !== 'panel';
  const rel = closed ? Math.max(o.rel || 0, RELIEF[style] || 0) : 0, hp = closed && !slide && HOLD[s.handle] ? HOLD[s.handle] : 0, diff = s.topColor !== s.color || s.topFinish !== s.finish, topKind = s.caseTop || (diff ? 'over' : 'flush');
  const ov = topKind === 'flush' ? 0 : Math.min(topKind === 'crown' ? 26 : s.caseTop ? 16 : 10, W * .05), zf = z1 - Math.max(hp + rel, s.caseTop && topKind !== 'flush' ? ov : 0) + rel, cx0 = x0 + ov, cx1 = x1 - ov; // zf: 옆판 앞 끝
  const lh = o.legs === false ? 0 : open ? (s.legs === 'caster' ? Math.min(60, H * .2) : 0) : Math.min(H * .5, s.legs === 'arch' ? s.legHeight || Math.min(100, H * .1) : legSize(s, H)), yb = y0 + lh + (open ? Math.min(80, H * .06) : 0);
  const deep = (a, b, c) => clamp(1 - (zf - c) / D * .3, .7, 1), tf = diff || topKind !== 'flush' ? s.topFinish : s.finish, tc = diff || topKind !== 'flush' ? s.topColor : s.color;
  // 상판
  let yt = y1 - tt;
  if (topKind === 'crown') { const cap = Math.max(8, tt * .6), step = Math.min(H * .06, tt * .5 + 16); yt = y1 - cap - step; k.box(tf, tc, x0, x1, y1 - cap, y1, z0, z1, { r: 2 }); k.box(tf, tc, x0 + ov * .55, x1 - ov * .55, yt, y1 - cap + 1, z0, z1 - ov * .55, { r: 4, seg: 2 }); }
  else k.box(tf, tc, x0, x1, yt, y1, z0, topKind === 'over' ? z1 : zf, { r: topKind === 'over' ? Math.min(4, tt / 3) : 3 });
  // 옆: 판, 기둥, 철제 틀, 유리
  const fit = s.frontFit === 'overlay' && cover && !open && !slide, zs = fit ? zf - rel - 22 : zf; let a = fit ? 0 : t;
  if (!open) for (const e of [-1, 1]) k.box(s.finish, s.color, e < 0 ? cx0 : cx1 - t, e < 0 ? cx0 + t : cx1, yb, yt, z0, zs, { grain: 1, r: 2, ao: (x, y, z) => x < cx0 + 2 || x > cx1 - 2 ? 1 : deep(x, y, z) });
  else {
    const metal = side === 'frame', pw = Math.max(3, Math.min(side === 'glass' ? clamp(t, 14, 22) : metal ? clamp(W * .03, 14, 24) : Math.max(t * 1.5, 34), W * .16, D * .3)), pf = metal ? 'metal' : s.finish, pc = metal ? s.legColor : s.color, py = y0 + lh; a = pw;
    for (const e of [-1, 1]) { const u = e < 0 ? cx0 : cx1 - pw;
      for (const z of [z0, zf - pw]) k.box(pf, pc, u, u + pw, py, yt, z, z + pw, { grain: 1, r: metal ? 1 : 3 });
      for (const y of side === 'glass' ? [] : [yb, yt - Math.max(pw * .8, t)]) k.box(pf, pc, u + (metal ? 0 : 3), u + pw - (metal ? 0 : 3), y, y + Math.max(pw * .8, t), z0 + pw - 1, zf - pw + 1, { r: 1 });
      if (metal && yt - yb > 700) st.flat(pf, pc, u + pw * .25, u + pw * .75, (yb + yt) / 2 - pw / 2, (yb + yt) / 2 + pw / 2, z0 + pw, zf - pw);
      if (side === 'glass') k.box('glass', '#cfe0e6', u + pw / 2 - 2.5, u + pw / 2 + 2.5, yb, yt, z0 + pw, zf - pw, { r: .5 });
    }
    if (lh) casters(k, [cx0 + pw / 2, cx1 - pw / 2], [z0 + pw / 2, zf - pw / 2], y0, lh);
  }
  k.box(s.finish, s.color, cx0 + a, cx1 - a, yb, yb + t, z0, zf - 1, { r: 2, ao: deep });
  if (!s.openBack) k.box(s.finish, s.color, cx0 + (open ? 2 : t), cx1 - (open ? 2 : t), yb + t, yt, z0, z0 + 4, { r: .5 });
  // 앞면
  const fx0 = cx0 + a, fx1 = cx1 - a, fy0 = yb + (cover ? 2 : t), fy1 = yt - (cover ? 2 : 0), fz = zf - rel - (hasO ? 1 : 2), ft = s.boards === 'thick' ? Math.min(30, t) : Math.min(18, t), cells = [];
  if (slide) sliding(k, s, list[0].replace(/\d/g, ''), fx0, fx1, yb + t, yt, zf - 1);
  else if (cols) { // 왼쪽부터 세로 한 줄씩
    const q = cols.map(c => ({ rows: [...c.replace(/\d/g, '')], k: +(c.match(/\d/) || [1])[0] })), sum = q.reduce((u, v) => u + v.k, 0); let x = fx0;
    q.forEach((c, i) => { const w = (fx1 - fx0) * c.k / sum, u = x + (i ? ft / 2 : 0), v = x + w - (i < q.length - 1 ? ft / 2 : 0);
      if (i) k.box(s.finish, s.color, x - ft / 2, x + ft / 2, fy0, fy1, z0 + 4, fz - 24, { r: 1, ao: deep });
      front(k, s, c.rows, u, v, fy0, fy1, z0 + 4, fz, { t: ft, hingeRight: x + w / 2 > (fx0 + fx1) / 2 }); cellsOf(s, c.rows, u, v, fy0, fy1, cells); x += w; });
  } else { front(k, s, list, fx0, fx1, fy0, fy1, z0 + 4, fz, { t: ft }); cellsOf(s, list, fx0, fx1, fy0, fy1, cells); }
  if (RELIEF[style]) dress(k, s, cells, fz, rel);
  if (s.baskets && s.baskets !== 'none') baskets(k, s, cells, z0 + 4, fz, ft);
  if (!open && lh) legs(k, s, cx0, cx1, y0, yb, z0, zf, { w: s.legs === 'block' ? 45 : 40 });
  return { cells, z: fz, rel };
}

g.FurnModel.family({ kind: { shelf: 'case', drawers: 'case', cabinet: 'case', wardrobe: 'case', tvbench: 'case', shoecabinet: 'case', display: 'case', sideboard: 'case', slimcabinet: 'case' }, make: {
  // 책장, 서랍장, 수납장, 옷장, 거실장, 신발장, 유리 장식장, 사이드보드, 틈새 수납장
  case(k, s, W, H, D) { if (s.type === 'fridge') return plain(k, s, W, H, D); carcass(k, s, -W / 2, W / 2, -H / 2, H / 2, -D / 2, D / 2); },
  // 철제 사물함: 문마다 숨구멍, 이름표, 손잡이
  locker(k, s, W, H, D) {
    const st = cheap(k), c = carcass(k, { ...s, handle: 'none', doorStyle: 'flat', caseSide: 'panel' }, -W / 2, W / 2, -H / 2, H / 2, -D / 2, D / 2, { rel: 3 }), z = c.z, dark = shade(s.color, .35);
    for (const d of c.cells) { if (d.c !== 'P' && d.c !== 'D') continue; const w = d.x1 - d.x0, h = d.y1 - d.y0, mx = (d.x0 + d.x1) / 2; if (w < 60 || h < 90) continue;
      const vw = Math.min(w * .5, 140), vy = d.y1 - Math.min(h * .12, 110); for (let i = 0; i < 4; i++) st.flat('dark', dark, mx - vw / 2, mx + vw / 2, vy - i * 13 - 5, vy - i * 13, z - .5, z + .8);
      if (h > 260) { const ny = d.y1 - Math.min(h * .3, 260); st.flat('metal', STEEL, mx - Math.min(38, w * .2), mx + Math.min(38, w * .2), ny - 24, ny, z - .5, z + 1.6); st.flat('paint', '#f4f3ef', mx - Math.min(32, w * .17), mx + Math.min(32, w * .17), ny - 20, ny - 4, z, z + 2.2); }
      const hx = d.x1 - Math.min(34, w * .16), hy = lerp(d.y0, d.y1, h > 1000 ? .52 : .45); st.flat('dark', dark, hx - 11, hx + 11, hy - 34, hy + 34, z - .5, z + .8); k.box('metal', STEEL, hx - 5, hx + 5, hy - 22, hy + 22, z, z + 3, { r: 1.5 });
    }
  },
  // 수납 벤치: 낮은 상자 위에 앉는 판이나 쿠션
  storagebench(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, soft = s.benchSeat === 'cushion', ch = soft ? Math.min(70, H * .2) : 0;
    carcass(k, soft ? { ...s, topColor: s.color, topFinish: s.finish } : s, -x, x, -y, y - ch, -z, z);
    if (soft) { const n = W > 1300 ? 2 : 1; for (let i = 0; i < n; i++) k.pad(['fabric', 'leather'].includes(s.topFinish) ? s.topFinish : 'fabric', s.seatColor, lerp(-x + 3, x - 3, i / n) + (i ? 2 : 0), lerp(-x + 3, x - 3, (i + 1) / n) - (i < n - 1 ? 2 : 0), y - ch - 2, y, -z + 3, z - 3, Math.min(22, ch * .45), .1); }
  },
  // 철제 선반: 네 기둥에 철망, 나무판, 철판을 단마다 건다
  wirerack(k, s, W, H, D) {
    const st = cheap(k), x = W / 2, y = H / 2, z = D / 2, n = clamp(s.front.length, 2, 8), deck = s.deck || 'wire', angle = deck === 'board', c = s.color, lh = s.legs === 'caster' ? Math.min(75, H * .12) : 0;
    const pr = Math.max(2, Math.min(angle ? 19 : 12.5, W * .04, D * .08)), px = [-x + pr, x - pr], pz = [-z + pr, z - pr], yb = -y + lh, lift = Math.min(150, H * .09), top = y - (angle ? 0 : Math.min(28, H * .03));
    for (const u of px) for (const v of pz) { if (angle) k.box('metal', c, u - pr, u + pr, yb, y, v - pr, v + pr, { r: 1.5, grain: 1 }); else { k.rod('metal', c, [u, yb + (lh ? 0 : 6), v], [u, y, v], pr, pr, 10); if (!lh) k.rod('plastic', WHEEL, [u, -y, v], [u, -y + 8, v], pr * .95, pr * .95, 10); } }
    if (lh) casters(k, px, pz, -y, lh);
    for (let i = 0; i < n; i++) { const yy = lerp(yb + lift, top, i / (n - 1));
      if (deck === 'wire') { const rim = Math.min(30, H * .04), m = clamp(Math.round((W - pr * 2) / 27), 3, 40), w = 1.7;
        for (const v of pz) for (const e of [0, 1]) k.rod('metal', c, [-x + pr, yy - 3 - e * (rim - 6), v], [x - pr, yy - 3 - e * (rim - 6), v], 3, 3, 6);
        for (const u of px) for (const e of [0, 1]) k.rod('metal', c, [u, yy - 3 - e * (rim - 6), -z + pr], [u, yy - 3 - e * (rim - 6), z - pr], 3, 3, 6);
        for (let j = 1; j < m; j++) { const u = lerp(-x + pr, x - pr, j / m); st.flat('metal', c, u - w, u + w, yy - 3.4, yy, -z + pr, z - pr); }
        for (const f of [.25, .5, .75]) { const v = lerp(-z + pr, z - pr, f); st.flat('metal', c, -x + pr, x - pr, yy - 9, yy - 3.4, v - 2.2, v + 2.2); }
        for (const u of px) for (const v of pz) k.rod('metal', shade(c, .9), [u, yy - rim, v], [u, yy, v], pr + 3.5, pr + 3.5, 10);
      } else if (angle) { const bh = Math.min(48, H * .05);
        for (const v of [-z, z - 14]) k.box('metal', c, -x + pr * 2 - 2, x - pr * 2 + 2, yy - bh, yy - 2, v, v + 14, { r: 1.5 });
        for (const u of [-x, x - 14]) k.box('metal', c, u, u + 14, yy - bh, yy - 2, -z + pr * 2 - 2, z - pr * 2 + 2, { r: 1.5 });
        k.box(s.topFinish, s.topColor, -x + 12, x - 12, yy - 13, yy, -z + 12, z - 12, { r: 1 });
      } else { k.box('metal', c, -x + 2, x - 2, yy - Math.min(28, H * .04), yy, -z + 2, z - 2, { r: 2.5 }); st.flat('metal', shade(c, .9), -x + 12, x - 12, yy, yy + .6, -z + 12, z - 12); }
    }
  },
  // 사다리 선반: 벽에 기대는 것, A자로 서는 것, 수직 틀에 가로살을 댄 것
  laddershelf(k, s, W, H, D) {
    const st = cheap(k), x = W / 2, y = H / 2, z = D / 2, n = clamp(s.front.length, 2, 8), mode = s.ladder || 'lean', f = s.finish, c = s.color, rt = Math.max(3, Math.min(clamp(W * .035, 16, 30), W * .2)), rd = Math.max(4, Math.min(clamp(D * .11, 24, 44), D * .3)), bt = Math.min(18, H * .05);
    const board = (x0, x1, yy, z0, z1, lip) => { k.box(s.topFinish, s.topColor, x0, x1, yy - bt, yy, z0, z1, { r: 2 }); if (lip) k.box(s.topFinish, s.topColor, x0, x1, yy, yy + Math.min(38, H * .03), z0, z0 + Math.min(12, bt), { r: 1.5 }); };
    if (mode === 'flat') { // 앞뒤 기둥 사이에 가로살
      const pw = Math.min(rt, rd);
      for (const u of [-x, x - pw]) { for (const v of [-z, z - pw]) k.box(f, c, u, u + pw, -y, y, v, v + pw, { grain: 1, r: 2 }); const m = clamp(Math.round(H / 260), 2, 9); for (let i = 0; i <= m; i++) { const yy = lerp(-y + pw, y - pw, i / m); st.flat(f, c, u + pw * .2, u + pw * .8, yy - pw * .3, yy + pw * .3, -z + pw, z - pw); } }
      for (let i = 0; i < n; i++) board(-x + pw - 1, x - pw + 1, lerp(-y + Math.min(140, H * .1), y - Math.min(30, H * .04), i / (n - 1)), -z, z, false);
      return;
    }
    const a = mode === 'aframe', zt = a ? 0 : -z + rd / 2; // 윗끝이 모이는 자리
    for (const u of [-x, x - rt]) { k.strip(f, c, [[z - rd * .55, -y], [zt + (a ? rd * .5 : 0), y]], u, u + rt, rd, { n: 1 }); if (a) k.strip(f, c, [[-z + rd * .55, -y], [-rd * .5, y]], u, u + rt, rd, { n: 1 }); }
    if (a) k.box(f, c, -x, x, y - bt, y, -rd * 1.3, rd * 1.3, { r: 2 }); else k.box(f, c, -x + rt, x - rt, y - Math.min(60, H * .05), y, -z, -z + Math.min(18, rd), { r: 2 });
    for (let i = 0; i < n; i++) { const yy = lerp(-y + Math.min(170, H * .12), y - H * (a ? .16 : .11), i / (n - 1)), u = (yy + y) / H, zr = lerp(z, zt + (a ? rd : rd / 2), u); board(-x + rt - 1, x - rt + 1, yy, a ? -zr : -z, zr, !a); if (a && i === 0) for (const e of [-x, x - rt]) st.flat(f, c, e + rt * .2, e + rt * .8, yy - bt - rd * .5, yy - bt, -zr, zr); }
  },
  // 문 없이 봉이 보이는 옷장. 옆이 판이거나 철제 기둥이고 봉 아래가 비거나, 선반이거나, 서랍이다
  openwardrobe(k, s, W, H, D) {
    const st = cheap(k), x = W / 2, y = H / 2, z = D / 2, bays = clamp(s.bays || Math.round(W / 800), 1, 4), pipe = s.caseSide === 'frame' || s.caseSide === 'post', t = Math.max(3, Math.min(THICK[s.boards] || 18, W / 8, H / 8)), f = s.finish, c = s.color, under = s.hangUnder || 'shelf';
    const lh = s.legs === 'caster' ? Math.min(60, H * .1) : 0, yb = -y + lh, pr = Math.max(2, Math.min(13, W * .03, D * .1)), bw = (W - (pipe ? pr * 2 : t)) / bays, bx = i => -x + (pipe ? pr : t / 2) + bw * i, topY = pipe ? y - Math.min(260, H * .14) : y, uh = under === 'none' ? 0 : Math.min(H * .34, under === 'drawers' ? 520 : 380), deep = (a, b, q) => clamp(1 - (z - q) / D * .3, .7, 1);
    if (pipe) { // 기둥은 끝까지 올라가고 그 사이에 선반을 건다
      for (let i = 0; i <= bays; i++) for (const v of [-z + pr, z - pr]) { const u = clamp(bx(i), -x + pr, x - pr); k.rod('metal', s.legColor, [u, yb + (lh ? 0 : 5), v], [u, y, v], pr, pr, 10); if (!lh) k.rod('plastic', WHEEL, [u, -y, v], [u, -y + 7, v], pr, pr, 10); k.ball('metal', s.legColor, u, y - pr * .4, v, pr * 1.15, .8); }
      for (const e of [0, 1]) for (const v of [-z + pr, z - pr]) k.rod('metal', s.legColor, [-x + pr, e ? topY - t - 14 : yb + 60, v], [x - pr, e ? topY - t - 14 : yb + 60, v], pr * .6, pr * .6, 6);
      k.box(f, c, -x + 2, x - 2, topY - t, topY, -z + 2, z - 2, { r: 2 }); k.box(f, c, -x + 2, x - 2, yb + 66, yb + 66 + t, -z + 2, z - 2, { r: 2 });
    } else {
      k.box(f, c, -x, x, y - t, y, -z, z, { r: 3 }); k.box(f, c, -x + t, x - t, yb + Math.min(50, H * .04), yb + Math.min(50, H * .04) + t, -z, z - 1, { r: 2, ao: deep });
      if (!lh) k.box(f, shade(c, .93), -x + 4, x - 4, -y, yb + Math.min(50, H * .04) + 1, -z + 10, z - 22, { r: 1 });
      for (let i = 0; i <= bays; i++) { const u = clamp(bx(i) - t / 2, -x, x - t); k.box(f, c, u, u + t, yb, y - t, -z, z - (i && i < bays ? 14 : 0), { grain: 1, r: 2, ao: (a, b, q) => Math.abs(a) > x - 2 ? 1 : deep(a, b, q) }); }
      if (!s.openBack) k.box(f, c, -x + t, x - t, yb + 30, y - t, -z, -z + 4, { r: .5, ao: () => .8 });
      if (lh) casters(k, [-x + 30, x - 30], [-z + 30, z - 30], -y, lh);
    }
    const base = pipe ? yb + 66 + t : yb + Math.min(50, H * .04) + t;
    for (let i = 0; i < bays; i++) { const a = bx(i) + (pipe ? pr : t / 2), b = bx(i + 1) - (pipe ? pr : t / 2), shelves = bays > 2 && i === 1, ry = topY - t - Math.min(90, H * .06), hold = pipe ? 0 : 6;
      if (uh && under === 'drawers' && !shelves) carcass(k, { ...s, caseSide: 'panel', caseTop: 'flush', topColor: c, topFinish: f, doorStyle: 'flat', frontFit: 'inset', cols: undefined, baskets: 'none', handle: s.handle === 'none' ? 'gap' : s.handle, openBack: false }, a + (pipe ? 6 : 0), b - (pipe ? 6 : 0), base, base + uh, -z + (pipe ? 6 : 4), z - (pipe ? 6 : 0), { front: uh > 380 ? ['D', 'D', 'D'] : ['D', 'D'], legs: false });
      else if (uh && !shelves) k.box(f, c, a - hold, b + hold, base + uh - t, base + uh, -z + 4, z - 14, { r: 2, ao: deep });
      if (shelves) { const m = clamp(Math.round((topY - base) / 380), 2, 6); for (let j = 1; j < m; j++) { const yy = lerp(base, topY - t, j / m); k.box(f, c, a - hold, b + hold, yy - t / 2, yy + t / 2, -z + 4, z - 14, { r: 2, ao: deep }); } continue; }
      if (ry - base - uh < 250) continue;
      k.rod('metal', STEEL, [a - 2, ry, 0], [b + 2, ry, 0], Math.min(12, D * .06), undefined, 10);
      const hw = Math.min(205, D * .44), m = Math.min(3, Math.floor((b - a) / 150)); for (let j = 0; j < m; j++) { const u = lerp(a, b, [.22, .36, .7][j]), hy = ry - 14; // 옷걸이
        st.flat('wood', '#cfa877', u - 5, u + 5, hy - 20, hy - 8, -hw * .2, hw * .2); for (const e of [-1, 1]) k.rod('wood', '#cfa877', [u, hy - 12, e * hw * .15], [u, hy - Math.min(95, hw * .5), e * hw], 5.5, 5.5, 5); st.flat('wood', '#cfa877', u - 4, u + 4, hy - Math.min(95, hw * .5) - 5, hy - Math.min(95, hw * .5) + 4, -hw, hw); k.rod('metal', '#8c9095', [u, hy - 10, 0], [u, ry + 13, 0], 2.2, 2.2, 5); }
    }
  },
  // 플라스틱 서랍장: 얇은 틀에 속이 비치는 서랍
  plasticdrawers(k, s, W, H, D) {
    const x = W / 2, y = H / 2, z = D / 2, c = s.color, clear = s.seeThrough !== false, R = rows(s.front), lh = s.legs === 'caster' ? Math.min(55, H * .1) : 0, cap = Math.min(24, H * .06), w = Math.max(2, Math.min(7, W * .03)), yb = -y + lh, y0 = yb + Math.min(12, cap), y1 = y - cap;
    k.box('plastic', c, -x, x, y1, y, -z, z, { r: Math.min(9, cap * .4), seg: 2 }); k.box('plastic', c, -x, x, yb, y0, -z, z, { r: 3 });
    for (const e of [-1, 1]) k.box('plastic', c, e < 0 ? -x + 2 : x - 2 - w, e < 0 ? -x + 2 + w : x - 2, y0, y1, -z + 2, z - 6, { r: 2 }); k.box('plastic', c, -x + 2, x - 2, y0, y1, -z + 2, -z + 2 + w, { r: 1 });
    R.forEach((r, i) => { const a = y0 + (y1 - y0) * r.y0, b = y0 + (y1 - y0) * r.y1, n = r.cells.length, cw = (W - 4 - w * 2) / n;
      if (i) k.box('plastic', c, -x + 2, x - 2, b - 4, b + 4, -z + 4, z - 4, { r: 1.5 });
      for (let j = 0; j < n; j++) { const l = -x + 2 + w + cw * j + 3, q = l + cw - 6, lo = a + 6, hi = b - 6, mx = (l + q) / 2, hwid = Math.min(150, cw * .42), hh = Math.min(20, (hi - lo) * .2); if (q - l < 8 || hi - lo < 8) continue;
        if (j) k.box('plastic', c, l - 7, l - 3, a, b, -z + 4, z - 4, { r: 1 });
        if (clear) { k.box('plastic', shade(c, .88), l + 4, q - 4, lo + 3, lerp(lo, hi, .45), -z + w + 8, z - 26, { r: 6, ao: () => .85 }); k.box('glass', s.frontColor, l, q, lo, hi, z - 20, z - 3, { r: 6 }); } // 속에 든 것이 비친다
        else k.box('plastic', s.frontColor, l, q, lo, hi, z - 22, z - 3, { r: 6, seg: 2 });
        k.box('plastic', clear ? c : shade(s.frontColor, .86), mx - hwid / 2, mx + hwid / 2, hi - hh - Math.min(16, (hi - lo) * .12), hi - Math.min(16, (hi - lo) * .12), z - 6, z, { r: 2.5 });
      } });
    if (lh) casters(k, [-x + 28, x - 28], [-z + 28, z - 28], -y, lh);
  },
  // 트롤리: 턱이 있는 쟁반을 기둥 넷에 걸고 바퀴를 단다
  trolley(k, s, W, H, D) {
    const st = cheap(k), x = W / 2, y = H / 2, z = D / 2, n = clamp(s.front.length, 2, 5), deck = s.deck || 'solid', c = s.color, lh = s.legs === 'none' ? 0 : Math.min(85, H * .13), pr = Math.max(2, Math.min(9, W * .04, D * .05)), rim = clamp(H * .1, 12, deck === 'board' ? 40 : 88), grip = Math.min(95, H * .1), yb = -y + lh, top = y - grip, px = [-x + pr, x - pr], pz = [-z + pr, z - pr];
    for (const u of px) for (const v of pz) k.rod('metal', c, [u, yb, v], [u, u < 0 ? y - pr : top, v], pr, pr, 8);
    k.rod('metal', c, [-x + pr, y - pr, -z + pr], [-x + pr, y - pr, z - pr], pr, pr, 8); // 미는 손잡이
    if (lh) casters(k, px, pz, -y, lh);
    for (let i = 0; i < n; i++) { const y1 = lerp(yb + rim + Math.min(30, H * .03), top, i / (n - 1)), y0 = y1 - rim, i0 = pr * 2 - 1;
      if (deck === 'wire') { const m = clamp(Math.round(W / 30), 3, 28), q = clamp(Math.round(D / 30), 3, 22);
        for (const e of [0, .5, 1]) { const yy = lerp(y0 + 2, y1 - 2, e); for (const v of pz) st.flat('metal', c, -x + pr, x - pr, yy - 2, yy + 2, v - 2, v + 2); for (const u of px) st.flat('metal', c, u - 2, u + 2, yy - 2, yy + 2, -z + pr, z - pr); }
        for (let j = 1; j < m; j++) { const u = lerp(-x + pr, x - pr, j / m); st.flat('metal', c, u - 1.4, u + 1.4, y0, y0 + 2.8, -z + pr, z - pr); for (const v of pz) st.flat('metal', c, u - 1.4, u + 1.4, y0, y1 - 2, v - 1.4, v + 1.4); }
        for (let j = 1; j < q; j++) { const v = lerp(-z + pr, z - pr, j / q); for (const u of px) st.flat('metal', c, u - 1.4, u + 1.4, y0, y1 - 2, v - 1.4, v + 1.4); }
      } else if (deck === 'board') { k.box(s.topFinish === 'metal' ? 'wood' : s.topFinish, s.topColor === c ? '#d9bd8e' : s.topColor, -x + 3, x - 3, y0, y0 + Math.min(16, rim * .5), -z + 3, z - 3, { r: 2 }); for (const v of pz) k.rod('metal', c, [-x + pr, y1 - 3, v], [x - pr, y1 - 3, v], 3.5, 3.5, 6); for (const u of px) k.rod('metal', c, [u, y1 - 3, -z + pr], [u, y1 - 3, z - pr], 3.5, 3.5, 6); }
      else { k.box('metal', c, -x + 1, x - 1, y0, y0 + 4, -z + 1, z - 1, { r: 1, ao: () => .86 });
        for (const v of [-z + 1, z - 4]) k.box('metal', c, -x + 1, x - 1, y0, y1, v, v + 3, { r: 1.4 }); for (const u of [-x + 1, x - 4]) k.box('metal', c, u, u + 3, y0, y1, -z + 3, z - 3, { r: 1.4 }); }
    }
  },
  // 코너 선반: 모서리(왼쪽 뒤)에 붙는 삼각이나 부채꼴 판
  cornershelf(k, s, W, H, D) {
    const st = cheap(k), x = W / 2, y = H / 2, z = D / 2, n = clamp(s.front.length, 2, 8), bt = Math.min(18, H * .05), f = s.finish, c = s.color, post = s.caseSide && s.caseSide !== 'panel', tip = Math.min(34, W * .12, D * .12), e = post ? 0 : Math.min(12, W * .1);
    const poly = s.round ? [[-x + e, -z + e], ...Array.from({ length: 13 }, (_, i) => [-x + e + (W - e) * Math.cos(i / 12 * PI / 2), -z + e + (D - e) * Math.sin(i / 12 * PI / 2)])] : [[-x + e, -z + e], [x, -z + e], [x, -z + e + tip], [-x + e + tip, z], [-x + e, z]];
    for (let i = 0; i < n; i++) { const yy = lerp(-y + Math.max(bt, Math.min(90, H * .07)), y - (post ? Math.min(40, H * .04) : 0), i / (n - 1)); st.prism(s.topFinish, s.topColor, poly, yy - bt, yy, 'y'); }
    if (post) { const r = Math.max(2, Math.min(11, W * .05, D * .05)); for (const [u, v] of [[-x + r, -z + r], [x - r, -z + r], [-x + r, z - r]]) k.rod(f === 'wood' || f === 'paint' ? f : 'metal', s.legColor, [u, -y, v], [u, y, v], r, r, 10); }
    else { k.box(f, c, -x, x, -y, y, -z, -z + e, { grain: 1, r: 2 }); k.box(f, c, -x, -x + e, -y, y, -z + e, z, { grain: 1, r: 2 }); }
  },
}, legs: {
  // 가운데가 아치로 파인 받침. 양 끝은 발, 그 사이는 위로 굽은 앞판
  arch(k, s, x0, x1, y0, y1, z0, z1) {
    const st = cheap(k), h = y1 - y0, W = x1 - x0, f = s.finish, c = s.color, fw = clamp(W * .09, 24, 80), rail = Math.max(8, h * .3), aw = Math.min((W - fw * 2) * .45, h * 1.7), ah = h - rail, zb = z1 - 24, zf = z1 - 5, side = Math.min(18, W * .1);
    for (const e of [-1, 1]) { const o = e < 0 ? x0 + 2 : x1 - 2, xb = o + e * (fw + aw), pt = i => [xb - e * aw * Math.cos(i / 6 * PI / 2), y0 + ah * Math.sin(i / 6 * PI / 2)];
      k.box(f, c, Math.min(o, o + e * side), Math.max(o, o + e * side), y0, y1 + 1, z0 + 6, zb, { grain: 2, r: 1 });
      st.prism(f, c, [[o, y0], [o + e * fw, y0], [o + e * fw, y1 + 1], [o, y1 + 1]], zb, zf, 'z');
      for (let i = 0; i < 6; i++) { const a = pt(i), b = pt(i + 1); st.prism(f, c, [a, b, [b[0], y1 + 1], [a[0], y1 + 1]], zb, zf, 'z'); }
    }
    st.flat(f, c, x0 + 2 + fw + aw, x1 - 2 - fw - aw, y0 + ah, y1 + 1, zb, zf);
  },
} });

// 가전 묶음이 냉장고를 제 손으로 그리기 전까지 쓰는 옛 상자. 모양을 바꾸지 않는다
function plain(k, s, W, H, D) {
  const x = W / 2, y = H / 2, z = D / 2, fridge = s.type === 'fridge', t = s.thick || (fridge ? 22 : 18), tt = s.topThick || t, lh = legSize(s, H), hp = HOLD[s.handle] && s.front.some(r => /[DPGM]/.test(r)) ? HOLD[s.handle] : 0, top = s.topColor !== s.color || s.topFinish !== s.finish, over = top ? 10 : 0, zf = z - hp, cx = x - over, post = s.legs === 'block' && lh > 0;
  if (fridge) k.box('dark', '#4b4f54', -x + 3, x - 3, -y + lh, y - 6, -z, zf - 60, { r: 6 });
  k.box(top ? s.topFinish : s.finish, top ? s.topColor : s.color, -x, x, y - tt, y, -z, top ? z : zf, { r: 3 });
  const yb = -y + lh, deep = (a, b, c) => clamp(1 - (zf - c) / D * .3, .7, 1);
  for (const e of [-1, 1]) k.box(s.finish, s.color, e < 0 ? -cx : cx - t, e < 0 ? -cx + t : cx, yb, y - tt, -z, zf, { grain: 1, r: 2, ao: (a, b, c) => Math.abs(a) > cx - 2 ? 1 : deep(a, b, c) });
  k.box(s.finish, s.color, -cx + t, cx - t, yb, yb + t, -z, zf - 1, { r: 2, ao: deep });
  if (!s.openBack && !fridge) k.box(s.finish, s.color, -cx + t, cx - t, yb + t, y - tt, -z, -z + 4, { r: .5 });
  const cover = s.front.every(r => !/O/.test(r)) && !s.front.some(r => /G/.test(r)), a = fridge ? 0 : t;
  front(k, s, s.front, -cx + a, cx - a, yb + (cover ? 2 : t), y - tt - (cover ? 2 : 0), -z + 4, zf - (s.front.some(r => /O/.test(r)) && !cover ? 1 : fridge ? 0 : 2), { t: s.type === 'shelf' && s.thick ? Math.min(18, s.thick) : 18, metalFront: fridge, high: fridge ? 1 : undefined });
  legs(k, s, -cx, cx, -y, yb, -z, zf, { w: post ? 45 : 40 });
}
})(typeof window === 'undefined' ? globalThis : window);
