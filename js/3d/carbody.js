// 차체 3D 모형. 실제 전장, 전폭, 전고, 축거에 맞춰 곡면을 만들고 창, 램프, 문 이음선은 그림으로 입힌다.
// 단위 m. X = 뒤 범퍼에서 앞으로, Y = 땅에서 위로, Z = 가운데에서 옆으로.
// 뒤 범퍼에서 트렁크 턱까지는 LIP만큼 떨어져 있다고 본다.
(function (g) {
const LIP = .16, SEG_SIDE = 26, lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const SIZE = { sedan: [4.75, 1.84, 1.45, 2.8], hatch: [4.0, 1.72, 1.5, 2.55], suv: [4.6, 1.87, 1.66, 2.7], wagon: [4.75, 1.83, 1.47, 2.8], van: [5.15, 1.99, 1.77, 3.09] };

// 꺾은선을 촘촘히 나눈 뒤 꼭짓점마다 정한 반경으로 다듬는다
function curve(pts, step) {
  const P = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1], n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let k = 0; k < n; k++) P.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n), lerp(a[2], b[2], k / n)]);
  }
  P.push(pts[pts.length - 1].slice()); let Q = P;
  for (let pass = 0; pass < 2; pass++) Q = Q.map((p, i) => {
    const w = Math.min(Math.round(p[2] / step), i, Q.length - 1 - i); if (w < 1) return p;
    let x = 0, y = 0, s = 0; for (let k = -w; k <= w; k++) { const c = w + 1 - Math.abs(k); x += Q[i + k][0] * c; y += Q[i + k][1] * c; s += c; }
    return [x / s, y / s, p[2]];
  });
  for (let i = 1; i < Q.length; i++) if (Q[i][0] <= Q[i - 1][0] + 5e-4) Q[i][0] = Q[i - 1][0] + 5e-4;
  return Q;
}
const sampler = C => x => { if (x <= C[0][0]) return C[0][1]; let a = 0, b = C.length - 1; if (x >= C[b][0]) return C[b][1]; while (b - a > 1) { const m = (a + b) >> 1; C[m][0] <= x ? a = m : b = m; } return lerp(C[a][1], C[b][1], (x - C[a][0]) / (C[b][0] - C[a][0])); };

function plan(v, sp) { // 차 한 대의 뼈대 치수
  const t = v.bodyType, B = v.body || {}, S = SIZE[t], L = (B.length || S[0] * 1e3) / 1e3, W = (B.width || S[1] * 1e3) / 1e3, H = (B.height || S[2] * 1e3) / 1e3, wb = (B.wheelbase || S[3] * 1e3) / 1e3;
  const look = v.look || {}, box = !!look.box, sedan = t === 'sedan' || !!look.fastback, van = t === 'van';
  const roh = (L - wb) * (sedan ? .53 : van ? .53 : L < 3.9 ? .40 : .51), a = roh, f = roh + wb;
  const floor = sp.ground / 1e3, sill = floor + sp.sill / 1e3, open = floor + (sp.sill + sp.oh) / 1e3, rake = sp.rake / 1e3;
  const R = look.wheel || (t === 'suv' ? (H > 1.63 ? .378 : .355) : van ? .37 : L < 3.9 ? .305 : .342);
  const cowl = look.cowl || (t === 'sedan' ? H * .675 : van ? 1.12 : box ? 1.06 : t === 'suv' ? H * .672 : H * .655), nose = t === 'sedan' ? .72 : t === 'suv' ? H * .555 : .80;
  let top, gate, glassR, glassF;
  const hx = f - (van ? .62 : t === 'suv' ? 1.02 : 1.0) + (box ? (t === 'suv' ? .14 : .35) : 0), cx = f - (van ? -.18 : box && t !== 'suv' ? -.12 : t === 'suv' ? .26 : .12);
  const front = [[hx, H - (t === 'suv' ? .055 : .070), .15], [cx, cowl, .07], ...(t === 'suv' ? [[L - .30, lerp(nose, cowl, .62), .16], [L - .055, nose - .02, .06], [L - .03, .62, .06]] : [[L - .42, lerp(nose, cowl, .60), .22], [L - .07, nose - .035, .09]]), [L, .54, .05]];
  if (sedan) {
    const deck = clamp(Math.max(open + .045, H * .765), 0, H - .22), xb = Math.max(LIP + rake + .13, t === 'sedan' ? L * .117 : .30);
    top = [[0, .50, .04], [.035, .62, .04], [.055, deck - .05, .035], [.12, deck, .05], [xb, deck + .035, .10], [a + wb * .27, H - .035, .48], [L * .5, H, .5], ...front]; gate = [sill - .02, xb]; glassR = [xb + .035, a + wb * .27 - .10];
  } else {
    const xt = LIP + Math.min(rake, .34) + (box || van ? .02 : .10), belt = lerp(cowl, H, .12);
    top = [[0, .52, .04], [.03, .66, .04], [.075, Math.max(sill, .70), .03], [.10 + (box ? -.02 : .02), belt, .10], [xt - .02, H - .10, .07], [xt + .10, H - .045, .10], [a + wb * .42, H - .004, .5], [L * .52, H, .5], ...front]; gate = [sill - .02, xt + .08]; glassR = [null, null, belt + .05, H - .135];
  }
  const bot = [[0, .50, .04], [.05, .34, .06], [.22, .24, .10], [a, .20, .2], [f, .19, .2], [L - .30, .20, .10], [L - .06, .28, .06], [L, .52, .04]];
  glassF = [hx + .06, cx - .05];
  return { t, L, W, H, wb, a, f, R, cowl, nose, top: curve(top, .012), bot: curve(bot, .02), gate, glassR, glassF, cx, floor, sill, open, rake, look, sedan, van, box, G: floor };
}

function surface(T, p, sp) {
  const hw = p.W / 2, yT = sampler(p.top), yB = sampler(p.bot), tum = p.t === 'sedan' ? .40 : p.van || p.box ? .16 : .27, waist = p.t === 'suv' ? .74 : .68;
  const belt = x => p.cowl - .045 + .065 * clamp((p.f - x) / p.wb, -.2, 1.35) * (p.t === 'sedan' ? 1 : 1.15);
  const planform = x => { const df = p.L - x, dr = x; let w = 1; const F = .95, Rr = .62; if (df < F) w -= .20 * ((F - df) / F) ** 2.2; if (dr < Rr) w -= .11 * ((Rr - dr) / Rr) ** 2.2; if (df < .30) w -= .24 * ((.30 - df) / .30) ** 2.8; if (dr < .20) w -= .16 * ((.20 - dr) / .20) ** 2.8; return hw * w; };
  const zAt = (x, y) => {
    const w = planform(x), b = belt(x); let z;
    if (y < waist) z = w * (1 - .075 * ((waist - y) / (waist - .2)) ** 2); else if (y < b) z = w * (1 - .035 * ((y - waist) / (b - waist)) ** 1.7); else z = w * .965 - tum * (y - b) - .10 * Math.max(0, y - b) ** 2;
    const mid = smooth((x - p.a - .45) / .35) * smooth((p.f - .45 - x) / .35); const yc = b - .115; z -= .013 * smooth((y - yc + .007) / .014) * smooth((x - .25) / .4) * smooth((p.L - .35 - x) / .4); z -= .034 * mid * Math.exp(-(((y - waist + .20) / .10) ** 2));
    for (const c of [p.a, p.f]) { const d = Math.hypot(x - c, y - p.R); if (y > p.R * .4) z += .016 * Math.exp(-(((d - p.R - .05) / .09) ** 2)); }
    return z - .004;
  };
  // 옆에서 본 윤곽을 따라 고리를 세운다: 휜 곳은 촘촘하게
  const rows = [], C = p.top; let last = null, acc = 0;
  C.forEach((q, i) => { if (!last) { rows.push(q[0]); last = q; return; } const d = Math.hypot(q[0] - last[0], q[1] - last[1]); const end = Math.min(q[0], p.L - q[0]) < .45; if (d >= (end ? .022 : .05) || i === C.length - 1) { rows.push(q[0]); last = q; } });
  const pos = [], uvS = [], uvT = [], uvB = [], edge = [], S = [], SB = []; let s = 0, sb = 0; void acc;
  const nb = 6, nc = 4, nt1 = 3, nt2 = 8, nv = nb + 1 + nc + SEG_SIDE + nc + nt1 + nt2 + 1; let count = 0;
  const gateHalf = sp.openW / 2e3 + .065;
  rows.forEach((x, i) => {
    const yt = yT(x), yb = Math.min(yB(x), yt - .012), h = yt - yb, crown = Math.min(.055, h * .3), rc = Math.min(p.sedan ? .10 : .085, h * .32), rl = Math.min(.05, h * .2);
    if (i) { s += Math.hypot(x - rows[i - 1], yt - yT(rows[i - 1])); sb += Math.hypot(x - rows[i - 1], yb - Math.min(yB(rows[i - 1]), yT(rows[i - 1]) - .012)); }
    S.push(s); SB.push(sb);
    const ye = yt - crown, y1 = ye - rc, y0 = yb + rl, ze = zAt(x, y1), z0 = zAt(x, y0), e = Math.max(.05, ze - rc * 1.05), ring = [];
    for (let k = 0; k <= nb; k++) ring.push([(z0 - rl) * k / nb, yb]);
    for (let k = 1; k <= nc; k++) { const q = k / nc * Math.PI / 2; ring.push([z0 - rl + rl * Math.sin(q), y0 - rl * Math.cos(q)]); }
    { const yc = belt(x) - .115, ys = []; for (let k = 1; k <= SEG_SIDE - 4; k++) ys.push(lerp(y0, y1, k / (SEG_SIDE - 4))); const ok = yc > y0 + .05 && yc < y1 - .05; [-.022, -.007, .007, .022].forEach((d, k) => ys.push(ok ? yc + d : lerp(y0, y1, .2 + k * .2 + .013))); ys.sort((m, q) => m - q).forEach(y => ring.push([zAt(x, y), y])); }
    for (let k = 1; k <= nc; k++) { const q = k / nc, c0 = [ze, y1], c1 = [ze - tum * rc * .5, ye - rc * .06], c2 = [e, ye], m = 1 - q; ring.push([m * m * c0[0] + 2 * m * q * c1[0] + q * q * c2[0], m * m * c0[1] + 2 * m * q * c1[1] + q * q * c2[1]]); }
    const zo = Math.min(gateHalf, e * .97), cr = z => ye + crown * (1 - (z / e) ** 2);
    for (let k = 1; k <= nt1; k++) { const z = lerp(e, zo, k / nt1); ring.push([z, cr(z)]); }
    for (let k = 1; k <= nt2; k++) { const z = zo * (1 - k / nt2); ring.push([z, cr(z)]); }
    edge.push(e);
    ring.forEach(([z, y]) => { pos.push(x, y, z); uvS.push(x, y); uvT.push(s, z); uvB.push(sb, z); });
    count = ring.length;
  });
  const n = rows.length, idx = { side: [], top: [], gate: [], bot: [] }, all = [], vSide0 = nb, vTop0 = nb + nc + SEG_SIDE + nc, vZo = vTop0 + nt1;
  const gi = [rows.findIndex(x => yT(x) >= p.gate[0]), rows.findIndex(x => x >= p.gate[1])];
  for (let i = 0; i + 1 < n; i++) for (let k = 0; k + 1 < count; k++) {
    const A = i * count + k, D = A + count, tri = [A, D, A + 1, D, D + 1, A + 1]; all.push(...tri);
    (k < vSide0 ? idx.bot : k < vTop0 ? idx.side : (k >= vZo && i >= gi[0] && i < gi[1]) ? idx.gate : idx.top).push(...tri);
  }
  const P = new T.Float32BufferAttribute(pos, 3), base = new T.BufferGeometry(); base.setAttribute('position', P); base.setIndex(all); base.computeVertexNormals();
  const N = base.attributes.normal; for (let i = 0; i < n; i++) for (const k of [0, count - 1]) { const q = i * count + k, a = N.getX(q), b = N.getY(q), l = Math.hypot(a, b) || 1; N.setXYZ(q, a / l, b / l, 0); }
  // 법선이 바깥을 보게
  const mk = (ix, uv) => { const G = new T.BufferGeometry(); G.setAttribute('position', P); G.setAttribute('normal', N); G.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); G.setIndex(ix); return G; };
  const sOf = x => { let i = rows.findIndex(r => r >= x); if (i < 1) i = 1; const t = clamp((x - rows[i - 1]) / (rows[i] - rows[i - 1]), 0, 1); return lerp(S[i - 1], S[i], t); };
  const sOfY = y => { for (let i = 1; i < n; i++) if (yT(rows[i]) >= y) return S[i]; return S[n - 1]; }, sOfYF = y => { for (let i = n - 1; i > 0; i--) if (yT(rows[i]) >= y) return S[i]; return 0; };
  const edgeAt = q => { let i = S.findIndex(r => r >= q); if (i < 1) i = i < 0 ? n - 1 : 1; const t = clamp((q - S[i - 1]) / (S[i] - S[i - 1] || 1), 0, 1); return lerp(edge[i - 1], edge[i], t); };
  const hinge = rows[gi[1]];
  return { side: mk(idx.side, uvS), top: mk(idx.top, uvT), gate: mk(idx.gate, uvT), bot: mk(idx.bot, uvB), yT, yB, zAt, belt, S: s, SB: sb, sOf, sOfY, sOfYF, edgeAt, sOfX: sOf, hinge: [hinge, yT(hinge) - .01], rows, gi, pos, count, vZo, vTop0, tum, hw };
}

// ---- 그림
function canvas(w, h, px) { const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w); const x = c.getContext('2d'); return { c, x, k: px / w, W: w, H: h }; }
function poly(x, pts, r) { x.beginPath(); const n = pts.length; for (let i = 0; i < n; i++) { const p = pts[(i + n - 1) % n], c = pts[i], q = pts[(i + 1) % n], rr = Math.min(c[2] != null ? c[2] : r || 0, Math.hypot(p[0] - c[0], p[1] - c[1]) / 2.02, Math.hypot(q[0] - c[0], q[1] - c[1]) / 2.02), u = (m) => { const d = Math.hypot(m[0] - c[0], m[1] - c[1]) || 1; return [c[0] + (m[0] - c[0]) / d * rr, c[1] + (m[1] - c[1]) / d * rr]; }; const a = u(p), b = u(q); i ? x.lineTo(a[0], a[1]) : x.moveTo(a[0], a[1]); x.quadraticCurveTo(c[0], c[1], b[0], b[1]); } x.closePath(); }
const DARK = '#14171d', TRIM = '#23272f', LINE = 'rgba(35,42,58,.62)';

function drawSide(p, s, paint, px) {
  const w = p.L + .1, h = p.H + .06, A = canvas(w, h, px), B = canvas(w, h, px / 2);
  for (const q of [A, B]) q.x.setTransform(q.k, 0, 0, -q.k, .05 * q.k, q.c.height);
  const x = A.x, y = B.x, suv = p.t === 'suv' || p.look.clad;
  x.fillStyle = paint; x.fillRect(-.05, 0, w, h);
  // 아래쪽: SUV는 무도장 몰딩, 나머지는 사이드스커트
  x.fillStyle = suv ? TRIM : '#1b1f27'; x.fillRect(-.05, 0, w, suv ? .335 : .255);
  if (suv) for (const c of [p.a, p.f]) { x.beginPath(); x.arc(c, p.R, p.R + .095, 0, 7); x.fill(); }
  // 창: 벨트라인 위, 지붕선 아래
  const gapTop = p.sedan ? .092 : .10, x0 = p.sedan ? p.a + p.wb * (p.t === 'sedan' ? .025 : -.08) : p.van ? .42 : p.box ? .42 : .47 + Math.min(p.rake, .3) * .5, x1 = p.f - (p.van ? -.02 : p.box ? .02 : .30);
  const up = q => Math.max(s.belt(q) + .012, s.yT(q) - gapTop - .035), dn = q => s.belt(q) + .012;
  const outline = (m) => { const a = [], n = 60; for (let i = 0; i <= n; i++) { const q = lerp(x0, x1, i / n); a.push([q, up(q) + m]); } for (let i = n; i >= 0; i--) { const q = lerp(x0, x1, i / n); a.push([q, Math.min(dn(q) - m, up(q) + m)]); } return a; };
  const path = (c, a) => { c.beginPath(); a.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); };
  // A필러: 앞유리와 만나는 선
  x.fillStyle = DARK; x.strokeStyle = DARK; x.lineJoin = 'round'; x.lineWidth = .022; path(x, outline(.004)); x.fill(); x.stroke();
  const front = lerp(p.a, p.f, .545) - (p.van ? .08 : 0), rearDoor = p.sedan ? p.a + p.wb * .155 : p.a + p.wb * (p.box ? .16 : .13), bp = .045;
  const panes = [[front + bp, x1], [rearDoor + .035, front - bp], [x0, rearDoor - .02]];
  for (const [c, fill] of [[x, null], [y, 'rgba(14,20,30,.62)']]) {
    c.save(); path(c, outline(-.006)); c.clip(); if (!fill) { c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; } else c.fillStyle = fill;
    for (const q of panes) if (q[1] - q[0] > .10) c.fillRect(q[0], 0, q[1] - q[0], 3); c.restore();
  }
  // 문 이음선, 손잡이
  x.strokeStyle = LINE; x.lineWidth = .0055; const dk = .30, hb = q => s.belt(q);
  const fHinge = p.f - .50, rEnd = Math.max(p.a + p.R + .06, rearDoor - .02);
  x.beginPath(); x.moveTo(fHinge + .05, hb(fHinge) - .02); x.quadraticCurveTo(fHinge, .70, fHinge, dk); x.lineTo(front, dk); x.lineTo(front, hb(front)); x.stroke();
  if (p.van) { x.strokeRect(rearDoor - .02, dk, front - rearDoor, 0); x.beginPath(); x.moveTo(front, dk); x.lineTo(rearDoor - .02, dk); x.lineTo(rearDoor - .02, hb(rearDoor)); x.stroke(); x.beginPath(); x.moveTo(rearDoor, hb(rearDoor) - .10); x.lineTo(.35, hb(.35) - .10); x.stroke(); }
  else { x.beginPath(); x.moveTo(front, dk); x.lineTo(rEnd + .10, dk); x.quadraticCurveTo(rEnd + .02, .42, p.a + p.R + .02, .60); x.quadraticCurveTo(p.a + p.R * .75, .82, rearDoor - .01, hb(rearDoor)); x.stroke(); }
  for (const q of [front + .12, (p.van ? front - .24 : rearDoor + .10)]) { const Y = hb(q) - .085; x.fillStyle = 'rgba(30,36,50,.35)'; poly(x, [[q, Y - .014], [q + .20, Y - .010], [q + .20, Y + .018], [q, Y + .014]], .012); x.fill(); x.fillStyle = 'rgba(255,255,255,.75)'; x.fillRect(q + .01, Y + .004, .18, .008); }
  // 캐릭터 라인
  const cl = x.createLinearGradient(0, .60, 0, .69); cl.addColorStop(0, 'rgba(20,30,60,0)'); cl.addColorStop(1, 'rgba(20,30,60,.13)');
  // 뒤펜더 주유구, 보닛과 펜더 경계
  x.beginPath(); x.moveTo(p.f - .34, p.cowl - .02); x.quadraticCurveTo(p.f + .25, s.yT(p.f + .25) - .115, p.L - .42, s.yT(p.L - .42) - .10); x.stroke();
  // 램프가 옆으로 감기는 부분
  const L = p.look, lampF = L.front || 'slim', Yl = p.nose - .05;
  const lamp = (pts, r) => { poly(x, pts, r); x.fillStyle = '#10141c'; x.fill(); poly(x, pts.map(q => [q[0], q[1]]), r); x.save(); x.clip(); x.strokeStyle = '#f4f8ff'; x.lineWidth = .034; x.beginPath(); (lampF === 'vertical' ? [pts[1], pts[2]] : [pts[2], pts[3]]).forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0] + (lampF === 'vertical' ? -.05 : 0), q[1])); if (lampF === 'vertical') { x.beginPath(); x.moveTo(p.L - .09, pts[0][1]); x.lineTo(p.L - .11, pts[2][1] + .1); } x.stroke(); x.restore(); };
  if (lampF === 'round') { x.fillStyle = '#10141c'; x.beginPath(); x.ellipse(p.L - .20, Yl + .02, .10, .085, 0, 0, 7); x.fill(); }
  else if (lampF === 'vertical') lamp([[p.L - .26, Yl - .16], [p.L, Yl - .16], [p.L, Yl + .08], [p.L - .30, Yl + .10]], .02);
  else lamp([[p.L - .16, Yl - .055], [p.L + .02, Yl - .06], [p.L + .02, Yl + .05], [p.L - (p.t === 'sedan' ? .52 : .40), Yl + .085], [p.L - .36, Yl + .02]], .015);
  // 뒤램프
  const rt = L.rear || (p.sedan ? 'wide' : 'wide'), Yr = p.sedan ? Math.min(p.gate[0] + .30, s.yT(.14) - .06) : Math.max(p.sill + .22, .93), red = '#b3121d';
  const tail = pts => { poly(x, pts, .015); x.fillStyle = '#5d0a12'; x.fill(); x.save(); x.clip(); x.fillStyle = red; x.fillRect(-1, pts[0][1] + .015, 3, .035); x.restore(); };
  if (rt === 'tall') tail([[-.05, Yr - .10], [.20, Yr - .10], [.26, Yr + .36], [-.05, Yr + .36]]); else tail([[-.05, Yr - .06], [.20, Yr - .05], [.40, Yr + .05], [.30, Yr + .085], [-.05, Yr + .085]]);
  // 바퀴 구멍
  for (const c of [p.a, p.f]) { x.beginPath(); x.arc(c, p.R, p.R + .05, 0, 7); x.fillStyle = '#0b0d11'; x.fill(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(c, p.R, p.R + .036, 0, 7); x.fill(); x.fillRect(c - p.R * .9, 0, p.R * 1.8, p.R * .55); x.globalCompositeOperation = 'source-over'; }
  void cl; return { body: A, glass: B, ox: .05, w, h };
}
function drawTop(p, s, paint, px) { // 앞뒤로 펼친 윗면: 뒤 범퍼에서 지붕을 넘어 앞 범퍼까지
  const w = s.S, h = s.hw, A = canvas(w, h, px), B = canvas(w, h, px / 2); for (const q of [A, B]) q.x.setTransform(q.k, 0, 0, -q.k, 0, q.c.height);
  const x = A.x, y = B.x, L = p.look; x.fillStyle = paint; x.fillRect(0, 0, w, h);
  const strip = (c, s0, s1, m, m1) => { c.beginPath(); c.moveTo(s0, 0); const n = 24; for (let i = 0; i <= n; i++) { const q = lerp(s0, s1, i / n); c.lineTo(q, Math.max(.05, s.edgeAt(q) - lerp(m, m1 == null ? m : m1, i / n))); } c.lineTo(s1, 0); c.closePath(); };
  const f0 = s.sOf(p.glassF[0]), f1 = s.sOf(p.glassF[1]), r0 = p.glassR[0] != null ? s.sOf(p.glassR[0]) : s.sOfY(p.glassR[2]), r1 = p.glassR[1] != null ? s.sOf(p.glassR[1]) : s.sOfY(p.glassR[3]);
  if (L.roof === 'glass') { x.fillStyle = '#0c0f15'; strip(x, r1 - .02, f0 + .02, -.05); x.fill(); } else if (!p.van) { x.fillStyle = '#0d1016'; strip(x, lerp(r1, f0, .38), f0 - .16, .12); x.fill(); }
  for (const [a, b] of [[r0, r1], [f0, f1]]) { x.fillStyle = '#0c0f15'; strip(x, a - .02, b + .02, -.004); x.fill(); x.globalCompositeOperation = 'destination-out'; strip(x, a + .02, b - .02, .035); x.fill(); x.globalCompositeOperation = 'source-over'; y.fillStyle = 'rgba(16,24,36,.55)'; strip(y, a + .012, b - .012, .028); y.fill(); }
  // 보닛 선, 와이퍼 자리
  x.fillStyle = DARK; strip(x, f1 + .01, f1 + .06, 0); x.fill(); x.strokeStyle = LINE; x.lineWidth = .006; const n1 = s.sOfYF(p.nose + .015); x.beginPath(); x.moveTo(f1 + .07, s.edgeAt(f1 + .07) - .01); x.lineTo(n1, s.edgeAt(n1) - .03); x.lineTo(n1, 0); x.stroke();
  // 앞 얼굴
  const y1 = s.sOfYF(p.nose - .115), y0 = s.sOfYF(p.nose - .005), e = s.edgeAt(y0), F = L.front || 'slim', gr = L.grille || 'none';
  const Yl2 = p.nose - .05, CR = .05;
  const rect = (a, b, z0, z1, col, r) => { poly(x, [[a, z0], [b, z0], [b, z1], [a, z1]], r || 0); x.fillStyle = col; x.fill(); };
  if (gr === 'wide') { rect(y0 + .01, w, -.05, e * .62, '#0d1016', .03); x.strokeStyle = '#6d7480'; x.lineWidth = .004; for (let q = y0 + .03; q < w; q += .03) { x.beginPath(); x.moveTo(q, 0); x.lineTo(q, e * .60); x.stroke(); } }
  if (gr === 'kidney') { rect(y0, w, .02, .30, '#0d1016', .03); x.strokeStyle = '#d6dbe4'; x.lineWidth = .012; poly(x, [[y0, .02], [w - .01, .02], [w - .01, .30], [y0, .30]], .03); x.stroke(); }
  if (gr === 'crest') { poly(x, [[y0 - .01, -.1], [y0 - .01, .36], [lerp(y0, w, .55), .42], [w, .20], [w, -.1]], .03); x.fillStyle = '#0d1016'; x.fill(); x.strokeStyle = '#cfd5df'; x.lineWidth = .008; x.stroke(); }
  if (gr === 'slot') rect(y0 + .01, y0 + .055, -.05, e * .60, '#0d1016', .015);
  if (F === 'bar') rect(y0 + .012, y0 + .034, -.05, e + .1, '#eef4ff');
  if (F === 'round') { x.fillStyle = '#10141c'; x.beginPath(); x.ellipse(y0 + .05, e * .84, .085, .10, 0, 0, 7); x.fill(); x.strokeStyle = '#f4f8ff'; x.lineWidth = .016; x.beginPath(); x.ellipse(y0 + .05, e * .84, .06, .072, 0, 0, 7); x.stroke(); }
  else if (F === 'vertical') { rect(y0 - .02, w, e * .78, e + .2, '#10141c', .02); rect(y0, w, e * .81, e * .84, '#f4f8ff'); rect(y0, y0 + .02, e * .81, e + .1, '#f4f8ff'); }
  else { const o0 = s.sOfYF(Yl2 + .05 + CR), o1 = s.sOfYF(Yl2 - .055 + CR); poly(x, [[lerp(o0, y1, .45), e * .60], [o0, e * .95], [o0, e + .2], [o1, e + .2], [o1, e * .95], [lerp(o0, y1, .8), e * .64]], .015); x.fillStyle = '#10141c'; x.fill(); poly(x, [[lerp(o0, y1, .47), e * .63], [o0 + .004, e * .95], [o0 + .004, e + .2], [o0 + .022, e + .2], [o0 + .022, e * .95], [lerp(o0, y1, .60), e * .65]], .005); x.fillStyle = '#f4f8ff'; x.fill(); }
  // 뒤 얼굴
  const Yr = p.sedan ? Math.min(p.gate[0] + .30, s.yT(.14) - .06) : Math.max(p.sill + .22, .93), a0 = s.sOfY(Yr - .055 + CR), a1 = s.sOfY(Yr + .085 + CR), er = s.edgeAt(a0), rt = L.rear || 'wide';
  if (rt === 'tall') { const a = s.sOfY(Yr - .10 + CR), b = s.sOfY(Yr + .36 + CR); rect(a, b, er * .84, er + .2, '#5d0a12', .02); rect(a + .02, b - .02, er * .88, er * .92, '#ff3140', .01); }
  else if (rt === 'c') { rect(a0, a1, er * .60, er + .2, '#4d0910', .03); x.strokeStyle = '#ff3140'; x.lineWidth = .014; x.beginPath(); x.moveTo(a0 + .018, er + .05); x.lineTo(a0 + .018, er * .64); x.lineTo(a1 - .018, er * .64); x.lineTo(a1 - .018, er + .05); x.stroke(); }
  else { rect(a0, a1, er * .62, er + .2, '#5d0a12', .025); rect(lerp(a0, a1, .35), lerp(a0, a1, .62), er * .65, er + .1, '#ff3140', .01); if (rt === 'bar') { rect(lerp(a0, a1, .28), lerp(a0, a1, .72), -.05, er * .66, '#5d0a12'); rect(lerp(a0, a1, .42), lerp(a0, a1, .58), -.05, er * .66, '#ff3140'); } }
  const pl = p.sedan ? Math.max(p.gate[0] + .05, .74) : Math.max(p.sill + .03, .76), q0 = s.sOfY(pl), q1 = s.sOfY(pl + .115); rect(q0 - .02, q1 + .02, -.05, .30, 'rgba(20,26,40,.35)', .02); rect(q0, q1, -.05, .26, '#f7f8fa', .01);
  x.strokeStyle = LINE; x.lineWidth = .007; const g0 = s.sOfY(p.gate[0]), g1 = s.sOf(p.gate[1]); void g1; x.beginPath(); x.moveTo(g0, 0); x.lineTo(g0, s.edgeAt(g0)); x.stroke();
  if (p.t !== 'sedan') { x.fillStyle = TRIM; x.fillRect(0, 0, s.sOfY(.62), h); }
  return { body: A, glass: B, w, h };
}
function drawBottom(p, s, paint) {
  const A = canvas(s.SB, s.hw, 1024), x = A.x; x.setTransform(A.k, 0, 0, -A.k, 0, A.c.height); x.fillStyle = '#0e1116'; x.fillRect(0, 0, s.SB, s.hw);
  const e = s.SB; x.fillStyle = paint; x.fillRect(e - .32, 0, .32, s.hw); x.fillStyle = p.t === 'suv' ? '#8b93a1' : '#0e1116'; x.fillRect(e - .32, 0, .05, s.hw); x.fillStyle = '#0d1016'; poly(x, [[e - .24, -.1], [e - .24, .52], [e - .10, .44], [e - .10, -.1]], .03); x.fill(); x.fillStyle = '#f7f8fa'; x.fillRect(e - .09, 0, .085, .26); x.fillStyle = p.t === 'sedan' ? paint : TRIM; x.fillRect(0, 0, .16, s.hw); return A;
}

function build(T, v, sp, opt) {
  if (v.bed) return g.CarShell && g.CarShapes && g.CarShapes[v.id] && g.CarShapes[v.id].bed ? g.CarShell.build(T, v, sp, opt, g.CarShapes[v.id], LIP) : g.CarBed.build(T, v, sp, opt, LIP); // 픽업. 차종별 모양이 없으면 치수로 만든 공용 모형
  if (g.CarShell && g.CarShapes && g.CarShapes[v.id]) return g.CarShell.build(T, v, sp, opt, g.CarShapes[v.id], LIP); // 차종별 모양이 있으면 그것을 쓴다
  const p = plan(v, sp), s = surface(T, p, sp), paint = (opt && opt.paint && opt.paint.hex) || '#e9edf4', px = opt && opt.small ? 1536 : 2048, dispose = [];
  const tex = (A, w, h, ox) => { const t = new T.CanvasTexture(A.c); t.encoding = T.sRGBEncoding; t.repeat.set(1 / w, 1 / h); t.offset.set((ox || 0) / w, 0); t.anisotropy = opt && opt.aniso || 4; dispose.push(t); return t; };
  const D = drawSide(p, s, paint, px), U = drawTop(p, s, paint, px), O = drawBottom(p, s, paint);
  const clip = []; const M = (o, C) => { const m = new (C || T.MeshPhysicalMaterial)(Object.assign({ side: T.DoubleSide, clippingPlanes: clip, clipIntersection: true, clipShadows: true }, o)); dispose.push(m); return m; };
  const coat = { roughness: .34, metalness: .12, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: .8, alphaTest: .5 };
  const mSide = M({ map: tex(D.body, D.w, D.h, D.ox), ...coat }), mTop = M({ map: tex(U.body, U.w, U.h), ...coat }), mBot = M({ map: tex(O, s.SB, s.hw), roughness: .7 });
  const gl = { transparent: true, roughness: .04, metalness: .1, envMapIntensity: 1.5, depthWrite: false }, gSide = M({ map: tex(D.glass, D.w, D.h, D.ox), ...gl }), gTop = M({ map: tex(U.glass, U.w, U.h), ...gl });
  const mGate = M({ map: mTop.map, ...coat, clippingPlanes: [] }), gGate = M({ map: gTop.map, ...gl, clippingPlanes: [] });
  const root = new T.Group(), gate = new T.Group(); root.position.set(-LIP, -p.G, 0);
  const add = (grp, geo, m, sz, cast) => { const q = new T.Mesh(geo, m); q.scale.z = sz; q.castShadow = !!cast; q.receiveShadow = !!cast; grp.add(q); return q; };
  const inner = M({ color: 0xc9ced8, roughness: .95, alphaMap: null, map: mSide.map, alphaTest: .5, envMapIntensity: .35 }, T.MeshStandardMaterial);
  inner.onBeforeCompile = c => { c.fragmentShader = c.fragmentShader.replace('#include <map_fragment>', 'vec4 q=mapTexelToLinear(texture2D(map,vUv)); diffuseColor.a=q.a;'); };
  for (const z of [1, -1]) {
    add(root, s.side, mSide, z, true); add(root, s.top, mTop, z, true); add(root, s.bot, mBot, z, true); add(root, s.side, gSide, z).renderOrder = 3; add(root, s.top, gTop, z).renderOrder = 3;
    const w = add(root, s.side, inner, z * .955, false); w.position.y = .012; w.scale.x = .982; w.position.x = p.L * .009; w.receiveShadow = true;
    gate.add(...[[s.gate, mGate], [s.gate, gGate]].map(([a, m], i) => { const q = new T.Mesh(a, m); q.scale.z = z; q.position.set(-s.hinge[0], -s.hinge[1], 0); q.castShadow = !i; if (i) q.renderOrder = 3; return q; }));
  }
  gate.position.set(s.hinge[0], s.hinge[1], 0); root.add(gate);
  // 트렁크 문 안쪽 판
  { const g2 = s.gate.clone(); const q = new T.Mesh(g2, M({ color: 0x3a404c, roughness: .9, clippingPlanes: [], alphaTest: .5, map: mTop.map }, T.MeshStandardMaterial)); q.material.onBeforeCompile = inner.onBeforeCompile; for (const z of [.93, -.93]) { const r = q.clone(); r.scale.z = z; r.position.set(-s.hinge[0] + .035, -s.hinge[1] - .03, 0); gate.add(r); } }
  // 문 테두리와 입구 둘레 면: 바깥 철판과 실제 입구 사이를 잇는다
  { const at = (i, k) => { const o = (i * s.count + k) * 3; return [s.pos[o], s.pos[o + 1], s.pos[o + 2]]; }, strip = (A, B) => { const P = [], I = []; A.forEach((a, i) => { P.push(...a, ...B[i]); if (i) { const q = i * 2; I.push(q - 2, q - 1, q, q, q - 1, q + 1); } }); const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setIndex(I); q.computeVertexNormals(); return q; };
    const [i0, i1] = s.gi, ow = sp.openW / 2e3, rim = [], hole = [], seal = M({ color: 0xaab1be, roughness: .6, envMapIntensity: .5 }, T.MeshStandardMaterial), skin = M({ color: 0xcfd5df, roughness: .5, clippingPlanes: [] }, T.MeshStandardMaterial);
    const frame = q => { const y = clamp(q[1], p.sill, p.open), u = (y - p.sill) / (p.open - p.sill); return [LIP + p.rake * u, y, Math.min(ow, q[2])]; };
    for (let k = s.count - 1; k >= s.vZo; k--) rim.push(at(i0, k)); for (let i = i0 + 1; i <= i1; i++) rim.push(at(i, s.vZo)); hole.push(...rim); for (let k = s.vZo + 1; k < s.count; k++) hole.push(at(i1, k));
    const inR = rim.map(q => [q[0] + .035, q[1] - .03, q[2] * .93]), n0 = s.count - s.vZo, H2 = hole.map((q, i) => i < n0 ? [LIP, p.sill, Math.min(ow, q[2])] : i > rim.length ? [LIP + p.rake, p.open, Math.min(ow, q[2])] : frame(q));
    for (const z of [1, -1]) { const a = new T.Mesh(strip(rim, inR), skin); a.scale.z = z; a.position.set(-s.hinge[0], -s.hinge[1], 0); gate.add(a); const b = add(root, strip(hole, H2), seal, z); b.receiveShadow = true; } }
  // 바퀴
  const R = p.R, tyre = M({ color: 0x15171b, roughness: .92, envMapIntensity: .35, clippingPlanes: [] }, T.MeshStandardMaterial), alloy = M({ color: 0xb9c0cb, roughness: .28, metalness: .85, clippingPlanes: [] }, T.MeshStandardMaterial), dark = M({ color: 0x1a1d23, roughness: .6, metalness: .4, clippingPlanes: [] }, T.MeshStandardMaterial);
  const tw = p.t === 'suv' ? .235 : p.L < 3.9 ? .175 : .225, rr = R * .72, tg = new T.LatheGeometry([[rr, -tw / 2 + .012], [rr + .02, -tw / 2], [R - .03, -tw / 2 + .004], [R - .006, -tw / 2 + .03], [R, 0], [R - .006, tw / 2 - .03], [R - .03, tw / 2 - .004], [rr + .02, tw / 2], [rr, tw / 2 - .012]].map(q => new T.Vector2(q[0], q[1])), 48).rotateX(Math.PI / 2);
  const rim = new T.LatheGeometry([[rr, -tw / 2 + .012], [rr - .014, -tw / 2 + .02], [rr - .03, 0], [rr - .014, tw / 2 - .02], [rr, tw / 2 - .012]].map(q => new T.Vector2(q[0], q[1])), 48).rotateX(Math.PI / 2), disc = new T.CylinderGeometry(rr * .72, rr * .72, .02, 32).rotateX(Math.PI / 2), hub = new T.CylinderGeometry(.035, .042, .02, 20).rotateX(Math.PI / 2);
  const sh = new T.Shape(); sh.moveTo(-.030, .03); sh.lineTo(-.046, rr - .012); sh.lineTo(-.012, rr - .012); sh.lineTo(0, rr * .55); sh.lineTo(.012, rr - .012); sh.lineTo(.046, rr - .012); sh.lineTo(.030, .03); sh.closePath(); const spoke = new T.ExtrudeGeometry(sh, { depth: .018, bevelEnabled: true, bevelSize: .005, bevelThickness: .006, bevelSegments: 2 });
  const tub = new T.CylinderGeometry(R + .034, R + .034, .30, 36, 1, true, Math.PI * .53, Math.PI * .94).rotateX(Math.PI / 2), black = M({ color: 0x0b0e14, clippingPlanes: [] }, T.MeshBasicMaterial);
  for (const X of [p.a, p.f]) for (const z of [1, -1]) {
    const w = new T.Group(), zc = s.zAt(X, R + .05) - tw / 2 - .022; w.position.set(X, R, z * zc); w.scale.z = z;
    for (const [ge, m] of [[tg, tyre], [rim, alloy], [disc, dark]]) { const q = new T.Mesh(ge, m); q.castShadow = m === tyre; w.add(q); }
    for (let k = 0; k < 5; k++) { const q = new T.Mesh(spoke, alloy); q.rotation.z = k * Math.PI * 2 / 5; q.position.z = tw / 2 - .045; w.add(q); } const c = new T.Mesh(hub, dark); c.position.z = tw / 2 - .02; w.add(c); root.add(w);
    const tb = new T.Mesh(tub, black); tb.position.set(X, R, z * (zc - .06)); root.add(tb);
  }
  // 사이드미러
  const mm = M({ color: paint, ...coat, alphaTest: 0, clippingPlanes: [] }), mx = p.glassF[1] - .33 + (p.van ? .1 : 0); for (const z of [1, -1]) { const q = new T.Mesh(new T.SphereGeometry(1, 24, 16), mm); q.scale.set(.07, .062, .105); q.position.set(mx, s.belt(mx) + .075, z * (s.zAt(mx, s.belt(mx)) + .085)); q.castShadow = true; root.add(q); }
  // 자른 단면의 테두리
  const cut = new T.Group(), white = M({ color: 0xffffff, clippingPlanes: [] }, T.MeshBasicMaterial); root.add(cut);
  const tube = pts => { if (pts.length < 2) return; const c = new T.CatmullRomCurve3(pts.map(q => new T.Vector3(...q))); cut.add(new T.Mesh(new T.TubeGeometry(c, pts.length * 2, .007, 6), white)); };
  function setCut(xB, yC, full) { // xB 뒤, 바닥 위, 가까운 쪽 절반을 잘라 낸다. null이면 온전한 차
    clip.length = 0; cut.children.slice().forEach(c => { c.geometry.dispose(); cut.remove(c); }); for (const m of [mSide, mTop, mBot, gSide, gTop, inner]) m.needsUpdate = true;
    if (xB == null) { clip.push(new T.Plane(new T.Vector3(0, 0, 1), 1e4)); return; }
    clip.push(new T.Plane(new T.Vector3(0, 0, -1), full ? -9 : 0), new T.Plane(new T.Vector3(1, 0, 0), -(xB - LIP)), new T.Plane(new T.Vector3(0, -1, 0), yC - p.G));
    const i = Math.max(1, s.rows.findIndex(x => x >= xB)), ring = []; for (let k = 0; k < s.count; k++) { const o = (i * s.count + k) * 3; if (s.pos[o + 1] >= yC && k > 6) ring.push([xB, s.pos[o + 1], s.pos[o + 2]]); } if (full) ring.push(...ring.slice(0, -1).reverse().map(q => [q[0], q[1], -q[2]])); tube(ring);
    const lo = []; for (let x = .10; x <= xB; x += .08) if (Math.abs(x - p.a) > R + .03 || yC > R * 2) lo.push([x, yC, s.zAt(x, yC) + .002]); else { if (lo.length > 1) tube(lo.splice(0)); else lo.length = 0; } tube(lo); if (full) return;
    const up = []; for (let x = s.hinge[0]; x <= xB; x += .06) up.push([x, s.yT(x) + .002, 0]); tube(up);
  }
  setCut(null);
  return { root, gate, plan: p, surf: s, setCut, setPaint: () => false, M, clip, openGate(t) { gate.rotation.z = -(p.sedan ? 1.18 : 1.42) * t; }, dispose() { dispose.forEach(d => d.dispose()); root.traverse(o => o.geometry && o.geometry.dispose()); } };
}
g.CarBody = { build, LIP, SIZE };
})(window);
