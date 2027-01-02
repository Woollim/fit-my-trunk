// 적재 판정. 단위 mm. 화면과 무관한 순수 계산.
// 좌표: x = 트렁크 턱에서 앞쪽으로, z = 트렁크 바닥에서 위로.
// 옆에서 본 단면에서 상자를 밀고 기울이며(x, 각도) 넣는 길을 찾고, 좌우 폭은 따로 비교한다.
(function (g) {
const DX = 15, DA = 1.5 * Math.PI / 180, NA = 28, INF = 1e6, LEAN = 4.7, STAND = 10 * Math.PI / 180; // LEAN: 등받이 약 12도. STAND: 눕히면 안 되는 짐이 다 실린 뒤에 기울어도 되는 정도
const val = (d, k) => d.value + k * d.tol;

// 픽업 적재함. 지붕이 없고 x = 0은 뒷문 아래쪽, 앞벽은 x = L0이다. 뒷문을 열면 바닥이 뒤로 G만큼 늘어난다
function bed(v, modeId, k) {
  const D = v.dims, folded = modeId === 'folded', L0 = val(D.lengthUp, folded ? 0 : k), L = folded ? val(D.lengthFolded, k) : L0, G = D.lengthFolded.value - D.lengthUp.value, H = val(D.ceilingHeight, k), ground = D.sillAboveGround.value, back = folded ? L0 - L : 0;
  return { bed: true, tag: [D.lengthUp.value, G].join(), floor: [[-9000, back, -ground, -ground], [back, L0, 0, 0], [L0, L0 + 9000, INF, INF]], ceil: [], lid: [[0, 0], [0, H], [0, H]], L, L0, G, sill: 0, oh: H, H, rake: 0, step: 0, folded, ground, openW: val(D.openingWidth, k), floorW: val(D.floorWidth, k), passW: Infinity, passH: 0, cabinH: 0 };
}
const WELL = 250; // 바퀴집 위에 걸칠 때 그리는 높이(mm). 위가 뚫려 있어 판정은 바꾸지 않는다
// 짐은 기울이지 않고 바닥에 다 놓여야 한다. 높이는 막는 것이 없다. 바퀴집 사이보다 넓으면 바퀴집 위에 걸치고(raised), 길면 바닥에서 비스듬히 튼다
function bedPose(sp, o) {
  const narrow = Math.min(sp.openW, sp.floorW), raised = o.w > narrow, avail = raised ? sp.openW : narrow; if (o.w > avail) return null;
  let c = { roll: 0, yaw: 0, W: o.w, L: o.l, H: o.h };
  if (o.l > sp.L) { const t = raised ? 0 : growAngle(o.l, o.w, avail), L = o.l * Math.cos(t) + o.w * Math.sin(t); if (!t || L > sp.L) return null; c = { roll: 0, yaw: t, W: avail, L, H: o.h }; }
  const z = o.h / 2 + (raised ? WELL : 0), x0 = -Math.max(0, sp.L - sp.L0) - c.L / 2 - 300, x1 = sp.L0 - c.L / 2 - Math.min(20, Math.max(0, sp.L0 - c.L) / 2), n = Math.ceil((x1 - x0) / DX);
  return { ...c, path: Array.from({ length: n + 1 }, (_, i) => ({ x: x0 + (x1 - x0) * i / n, z, a: 0 })), avail, needPass: false, raised };
}

// k: -1 불리하게, 0 표기값, 1 유리하게
function space(v, modeId, k) {
  if (v.bed) return bed(v, modeId, k);
  const o = v.opening, m = v.seatModes.find(s => s.id === modeId), up = v.seatModes.find(s => s.id === 'up');
  const sill = Math.max(0, o.sillAboveFloor.value), oh = val(o.height, k), H = val(v.cabin.ceilingHeight, k), rake = o.rake.value;
  const L0 = val(up.floorLength, k), folded = modeId === 'folded', L = folded ? val(m.floorLength, k) : L0;
  const step = folded ? m.stepHeight.value : 0, base = step;
  // 천장은 기록한 높이 그대로 쓴다. 세단은 입구 윗변이 트렁크 천장(뒷유리 아래 선반)보다 높지만, 안쪽까지 그 높이인 것은 아니다
  const floor = [[-9000, -180, -o.sillAboveGround.value + sill, -o.sillAboveGround.value + sill], [-180, 0, sill, sill], [0, L0, 0, 0]];
  const ceil = [[rake, rake + 60, sill + oh, sill + oh]];
  if (folded) {
    floor.push([L0, L, step, step]);
    ceil.push([rake + 60, L0, H, H], [L0 - 150, L0 + 80, step + val(m.passHeight, k), step + val(m.passHeight, k)], [L0 + 80, L + 9000, step + val(m.cabinHeight, k), step + val(m.cabinHeight, k)]);
  } else ceil.push([rake + 60, L + 9000, H, H]);
  floor.push([L, L + 9000, INF, INF]);
  ceil.push([L - 1500 / LEAN, L, base + 1500, base]);
  // 트렁크 문을 닫았을 때의 안쪽 면 (약간 볼록한 꺾은선)
  const lid = [[0, sill], [rake * .25, sill + oh * .7], [rake, sill + oh]];
  return { floor, ceil, lid, L, L0, sill, oh, H, rake, step, folded, ground: o.sillAboveGround.value - sill,
    openW: val(o.width, k), floorW: val(v.cabin.floorWidth, k), passW: folded ? val(m.passWidth, k) : Infinity, passH: folded ? val(m.passHeight, k) : 0, cabinH: folded ? val(m.cabinHeight, k) : 0 };
}

const at = (p, x) => p[1] === p[0] ? p[2] : p[2] + (p[3] - p[2]) * (x - p[0]) / (p[1] - p[0]);

function boxAt(l, h, a) {
  const c = Math.cos(a), s = Math.sin(a), X = l / 2, Z = h / 2;
  return [[-X, -Z], [X, -Z], [X, Z], [-X, Z]].map(([x, z]) => [x * c - z * s, x * s + z * c]);
}
// 길을 찾을 때 수십만 번 불리므로 배열을 새로 만들지 않는다
let lo1 = 0, hi1 = 0; // envelope의 답: 상대 x에서 상자의 아래/위 높이
function envelope(vs, x) {
  lo1 = Infinity; hi1 = -Infinity;
  for (let i = 0; i < 4; i++) {
    const a = vs[i], b = vs[(i + 1) & 3], ax = a[0], bx = b[0], x0 = ax < bx ? ax : bx, x1 = ax < bx ? bx : ax;
    if (x < x0 - 1e-6 || x > x1 + 1e-6) continue;
    if (x1 - x0 < 1e-6) { lo1 = Math.min(lo1, a[1], b[1]); hi1 = Math.max(hi1, a[1], b[1]); continue; }
    const z = a[1] + (b[1] - a[1]) * (x - ax) / (bx - ax);
    if (z < lo1) lo1 = z; if (z > hi1) hi1 = z;
  }
}
function interval(sp, vs, cx) { // 이 위치와 각도에서 가능한 중심 높이의 범위
  const a = Math.min(vs[0][0], vs[1][0], vs[2][0], vs[3][0]), b = Math.max(vs[0][0], vs[1][0], vs[2][0], vs[3][0]);
  let lo = -INF, hi = INF;
  for (const s of sp.floor) {
    const p0 = Math.max(s[0], cx + a), p1 = Math.min(s[1], cx + b); if (p1 - p0 < 1e-3) continue;
    for (let i = -2; i < 4; i++) { // 겹치는 구간의 두 끝과 그 사이의 꼭짓점
      const x = i === -2 ? p0 : i === -1 ? p1 : cx + vs[i][0]; if (i >= 0 && !(x > p0 && x < p1)) continue;
      envelope(vs, x - cx); const z = at(s, x) - lo1; if (z > lo) lo = z;
    }
  }
  if (lo >= INF / 2) return null;
  for (const s of sp.ceil) {
    const p0 = Math.max(s[0], cx + a), p1 = Math.min(s[1], cx + b); if (p1 - p0 < 1e-3) continue;
    for (let i = -2; i < 4; i++) {
      const x = i === -2 ? p0 : i === -1 ? p1 : cx + vs[i][0]; if (i >= 0 && !(x > p0 && x < p1)) continue;
      envelope(vs, x - cx); const z = at(s, x) - hi1; if (z < hi) { hi = z; if (lo > hi + .01) return null; }
    }
  }
  return [lo, hi];
}
function closed(sp, vs, cx, cz) {
  for (const [x, z] of vs) {
    const X = cx + x, Z = cz + z, p = sp.lid;
    if (X < -.5) return false;
    if (Z > p[2][1]) { if (X < sp.rake - .5) return false; continue; }
    for (let i = 0; i < 2; i++) if (Z > p[i][1] && Z <= p[i + 1][1] && X < p[i][0] + (p[i + 1][0] - p[i][0]) * (Z - p[i][1]) / (p[i + 1][1] - p[i][1]) - .5) return false;
  }
  return true;
}

// 가장 덜 기울이는 길을 찾는다 (다익스트라). far: 상자 앞쪽 끝이 넘으면 안 되는 자리, rest: 마지막 자세가 기울어도 되는 정도
function route(sp, l, h, far = Infinity, rest = Infinity) {
  if (l <= 0 || h <= 0) return { path: [] };
  const x0 = -l / 2 - 300, nx = Math.ceil((sp.L - x0) / DX) + 1, na = 2 * NA + 1, n = nx * na;
  const boxes = []; for (let j = 0; j < na; j++) boxes.push(boxAt(l, h, (j - NA) * DA));
  const memo = new Array(n), dist = new Float64Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1), done = new Uint8Array(n);
  const reach = boxes.map(b => Math.max(...b.map(p => p[0])));
  const iv = q => { if (memo[q] === undefined) { const x = x0 + ((q / na) | 0) * DX; memo[q] = x + reach[q % na] > far ? null : interval(sp, boxes[q % na], x); } return memo[q]; };
  const heap = [], push = (d, q) => { let i = heap.push([d, q]) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const t = heap[0], e = heap.pop(); if (heap.length) { heap[0] = e; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return t; };
  const start = NA; dist[start] = 0; push(0, start);
  while (heap.length) {
    const [d, q] = pop(); if (done[q]) continue; done[q] = 1;
    const i = (q / na) | 0, j = q % na, I = iv(q); if (!I) continue;
    if (Math.abs(j - NA) * DA <= rest && closed(sp, boxes[j], x0 + i * DX, I[0])) {
      const path = []; for (let p = q; p >= 0; p = prev[p]) path.push(p);
      let z = I[0];
      const out = path.map(p => { const r = iv(p); z = Math.min(Math.max(z, r[0]), r[1]); return { x: x0 + ((p / na) | 0) * DX, z, a: (p % na - NA) * DA }; }).reverse();
      return { path: out };
    }
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
      const a = i + di, b = j + dj; if ((!di && !dj) || a < 0 || a >= nx || b < 0 || b >= na) continue;
      const r = a * na + b; if (done[r]) continue;
      const c = d + (di ? 1 : 0) + (dj ? .6 : 0) + Math.abs(b - NA) * .06; if (c >= dist[r]) continue;
      const J = iv(r); if (!J || Math.min(I[1], J[1]) < Math.max(I[0], J[0]) - .01) continue;
      dist[r] = c; prev[r] = q; push(c, r);
    }
  }
  return null;
}

// 폭이 넘치면 비스듬히 세우거나(roll) 평면에서 틀어(yaw) 폭을 맞춘다. 돌린 상자를 감싸는 크기로 보수적으로 계산.
function shrinkAngle(big, small, avail) {
  if (big <= avail) return 0;
  for (let t = .01; t < Math.PI / 2; t += .01) if (big * Math.cos(t) + small * Math.sin(t) <= avail) return t;
  return null;
}
function growAngle(long, thin, avail) { // 틀 수 있는 최대 각
  let best = 0; for (let t = .01; t < .8; t += .01) { if (thin * Math.cos(t) + long * Math.sin(t) <= avail) best = t; else break; } return best;
}
const NAMES = ['가로', '세로', '높이'];
function orientations(size, upright) {
  const seen = new Set(), out = [];
  for (const [w, l, h] of [[0, 1, 2], [1, 0, 2], [0, 2, 1], [2, 0, 1], [1, 2, 0], [2, 1, 0]]) {
    if (upright && h !== 2) continue;
    const key = [size[w], size[l], size[h]].join(); if (seen.has(key)) continue; seen.add(key);
    out.push({ axes: [w, l, h], w: size[w], l: size[l], h: size[h] });
  }
  return out;
}
// 접은 뒷좌석 위는 트렁크보다 좁을 수 있다. 그 통로보다 넓은 짐은 앞쪽 끝이 뒷좌석 자리를 넘지 않는 길만 쓴다(far).
// 길이가 트렁크보다 짧아도 키가 크면 입구 기울기 때문에 앞으로 밀려 통로에 걸린다
function tryPose(sp, o, upright) {
  if (sp.bed) return bedPose(sp, o);
  const wEnter = Math.min(sp.openW, sp.floorW), edge = sp.L0 - 20, rest = upright ? STAND : Infinity, cands = [];
  for (const avail of sp.folded && sp.passW < wEnter ? [wEnter, sp.passW] : [wEnter]) {
    if (o.w <= avail) cands.push({ roll: 0, yaw: 0, W: o.w, L: o.l, H: o.h, avail });
    else if (!upright) { const t = shrinkAngle(o.w, o.h, avail); if (t !== null && t < 1.2) cands.push({ roll: t, yaw: 0, W: o.w * Math.cos(t) + o.h * Math.sin(t), L: o.l, H: o.w * Math.sin(t) + o.h * Math.cos(t), avail }); }
    if (o.l > sp.L - 60 && o.w < avail) { const t = growAngle(o.l, o.w, avail); const L = o.l * Math.cos(t) + o.w * Math.sin(t); if (t > 0 && L < o.l) cands.push({ roll: 0, yaw: t, W: avail, L, H: o.h, avail }); }
  }
  for (const c of cands) {
    const far = sp.folded && c.W > sp.passW ? edge : Infinity;
    if (c.L > Math.hypot(sp.L, sp.H) || c.H > Math.hypot(sp.oh, sp.rake) + 400) continue;
    const r = route(sp, c.L, c.H, far, rest); if (!r) continue;
    const needPass = sp.folded && r.path.some(p => p.x + Math.max(...boxAt(c.L, c.H, p.a).map(q => q[0])) > edge);
    return Object.assign({ path: r.path, needPass, far, rest }, c);
  }
  return null;
}
// a×b 직사각형이 W×H 구멍을 어떤 각도로든 지나는가
function rectThrough(a, b, W, H) {
  for (let t = 0; t <= Math.PI / 2 + 1e-6; t += .01) if (a * Math.cos(t) + b * Math.sin(t) <= W && a * Math.sin(t) + b * Math.cos(t) <= H) return true;
  return false;
}
function search(f, lo, hi, n) { for (let i = 0; i < n; i++) { const m = (lo + hi) / 2; if (f(m)) lo = m; else hi = m; } return lo; }

const FURN_TOL = 10; // 가구 치수도 ±1cm 틀릴 수 있다고 본다
function margins(sp, o, pose, upright) {
  if (sp.bed) { const W = pose ? pose.W : o.w, L = pose ? pose.L : o.l; return [{ id: 'openW', group: 'opening', label: '뒷문 입구 폭', gap: sp.openW - W }, ...(W > sp.floorW ? [] : [{ id: 'floorW', group: 'inside', label: '바퀴집 사이 폭', gap: sp.floorW - W }]) /* 더 넓으면 바퀴집 위에 걸치므로 막는 것은 입구다 */, { id: 'length', group: 'inside', label: '적재함 길이', gap: sp.L - L }]; }
  // 여유 = 다른 치수를 그대로 두고 그 방향만 키우거나 줄여서 들어가는 한계
  const lim = (fn, cur) => { const ok = d => cur + d > 0 && !!fn(d); return ok(0) ? Math.max(0, search(ok, 0, 400, 6)) : -search(d => !ok(-d), 0, cur - 1, 9); };
  const W = pose ? pose.W : o.w, L = pose ? pose.L : o.l, H = pose ? pose.H : o.h, need = pose ? pose.needPass : o.l > sp.L0 - 20 && sp.folded, far = pose ? pose.far : Infinity, rest = pose ? pose.rest : upright ? STAND : Infinity;
  const out = [
    { id: 'openW', group: 'opening', label: '입구 폭', gap: sp.openW - W },
    { id: 'floorW', group: 'inside', label: '안쪽 바닥 폭', gap: sp.floorW - W },
  ];
  if (need) out.push({ id: 'passW', group: 'inside', label: '2열 통로 폭', gap: sp.passW - W });
  out.push({ id: 'openH', group: 'opening', label: '입구 높이', gap: lim(d => passOpening(sp, L, H + d), H) });
  out.push({ id: 'height', group: 'inside', label: '안쪽 높이(넣는 동안)', gap: lim(d => route(sp, L, H + d, far, rest), H) });
  out.push({ id: 'length', group: 'inside', label: '안쪽 길이', gap: lim(d => route(sp, L + d, H, far, rest), L) });
  return out;
}
// 입구만 본다: 턱과 입구 윗변 사이를 (기울여서라도) 지나는가
function passOpening(sp, l, h) {
  const s = { floor: [sp.floor[0], sp.floor[1], [0, 9000, 0, 0]], ceil: [sp.ceil[0]], L: l / 2 + sp.rake + 200, rake: sp.rake, lid: [[sp.rake + 60, -INF], [sp.rake + 60, -INF + 1], [sp.rake + 60, INF]] };
  return !!route(s, l, h); // 상자가 입구 윗변 안쪽까지 다 들어오면 통과
}

function judge(v, size, modeId, opt) {
  const upright = !!(opt && opt.upright), soft = (opt && opt.soft) || 0;
  size = size.map(x => Math.max(5, x - soft)); // 눌리는 여유
  if (!v.bed && modeId === 'folded' && (v.foldType === 'ski' || v.foldType === 'none')) return { mode: modeId, status: 'nofold', options: [] };
  const sp = { '-1': space(v, modeId, -1), 0: space(v, modeId, 0), 1: space(v, modeId, 1) };
  const grow = (o, d) => ({ ...o, w: o.w + d, l: o.l + d, h: o.h + d });
  const options = orientations(size, upright).map(o => {
    const worst = tryPose(sp[-1], grow(o, FURN_TOL), upright);
    const base = tryPose(sp[0], o, upright);
    if (worst && base && !base.raised) return { ...o, status: 'ok', pose: base, k: 0 };
    const best = base || tryPose(sp[1], grow(o, -FURN_TOL), upright);
    return best ? { ...o, status: 'tight', pose: best, k: base ? 0 : 1 } : { ...o, status: 'fail', pose: null, k: 0 };
  });
  const rank = { ok: 0, tight: 1, fail: 2 };
  const cost = o => rank[o.status] * 1e5 + (o.pose ? (o.k * 5e4 + (o.pose.roll || o.pose.yaw ? 2e4 : 0) + Math.max(...o.pose.path.map(p => Math.abs(p.a))) * 3e3 + o.h) : Math.max(0, o.l - sp[0].L) + Math.max(0, o.w - sp[0].openW) * 2 + Math.max(0, o.h - sp[0].oh) * 2);
  options.sort((a, b) => cost(a) - cost(b));
  let status = options[0].status, reason = '';
  if (status === 'fail' && v.bed) { status = 'no'; reason = options.some(o => o.w - FURN_TOL <= sp[1].openW) ? 'length' : 'opening'; }
  if (status === 'fail') {
    const s = sp[1], [a, b, c] = size.map(x => x - FURN_TOL).sort((p, q) => p - q);
    // 세워서만 실을 때는 높이가 고정이므로 입구 단면을 따로 본다
    const cross = upright ? (Math.min(size[0], size[1]) - FURN_TOL <= s.openW && size[2] - FURN_TOL <= Math.hypot(s.oh, s.rake)) : rectThrough(a, b, s.openW, Math.hypot(s.oh, s.rake));
    if (!cross) { status = 'no'; reason = 'opening'; }
    else if (c > Math.hypot(s.L, s.floorW, Math.max(s.H, s.step + s.cabinH))) { status = 'no'; reason = 'length'; }
    else {
      // 어느 한 변을 10cm 줄여도 여전히 길이 없으면 자리가 모자란 것으로 본다
      const near = options.some(o => ['w', 'l', 'h'].some(k => tryPose(s, { ...grow(o, -FURN_TOL), [k]: Math.max(10, o[k] - FURN_TOL - 100) }, upright)));
      status = near ? 'unknown' : 'no'; reason = near ? 'path' : 'space';
    }
  }
  return { mode: modeId, status, reason, options };
}
function details(v, modeId, option, upright) {
  const sp = space(v, modeId, 0);
  const list = margins(sp, option, option.pose, upright);
  return { list, tightest: list.reduce((a, b) => b.gap < a.gap ? b : a), openingOk: list.filter(m => m.group === 'opening').every(m => m.gap >= 0), insideOk: list.filter(m => m.group === 'inside').every(m => m.gap >= 0) };
}
// 입구는 지나는데 안 들어갈 때 높이와 길이 가운데 어느 쪽이 모자란지 고른다. 절반 넘게 줄여야 하는 변은 이유로 보지 않는다.
// 너무 긴 가구는 높이를 아무리 줄여도 안 들어가는데, 그때 높이의 모자란 값이 길이보다 작게 나오기 때문이다
function shortfall(list, o) {
  const part = m => -m.gap / (m.id === 'height' ? o.h : o.l), bad = list.filter(m => (m.id === 'height' || m.id === 'length') && m.gap < 0), can = bad.filter(m => part(m) <= .5);
  return can.length ? can.reduce((a, b) => b.gap > a.gap ? b : a) : bad.length ? bad.reduce((a, b) => part(b) < part(a) ? b : a) : undefined;
}
// 분해한 부품들. 하나씩 들어가는지 보고, 모두 납작하게 포갠 한 덩어리로도 본다.
// 덩어리가 들어가면 한꺼번에 실린다. 안 들어가도 다르게 쌓으면 될 수 있으므로 'each'(하나씩만 확인됨)로 둔다.
// 부품마다 가장 얇은 변을 위로 눕혀 층층이 쌓는다. 같은 층에 자리가 남으면 다리처럼 작은 부품을 나란히 놓는다.
// box: 덩어리의 [가로, 세로, 높이]. pieces: 부품 하나하나의 크기와 덩어리 가운데에서 잰 위치(가로, 세로, 높이 순). axes는 그 세 변이 부품의 w(0), d(1), h(2) 중 무엇인지, index는 같은 부품 중 몇 번째인지, layer는 아래부터 0
function pile(parts) {
  const units = parts.flatMap((p, part) => { const e = [p.w, p.d, p.h], [t, m, l] = [0, 1, 2].sort((a, b) => e[a] - e[b]); return Array.from({ length: p.count || 1 }, (_, index) => ({ part, index, t: e[t], m: e[m], l: e[l], axes: [m, l, t] })); }).sort((a, b) => b.t - a.t || b.m * b.l - a.m * a.l);
  const W = Math.max(...units.map(u => u.m)), L = Math.max(...units.map(u => u.l)), layers = [];
  for (const u of units) {
    let at = null;
    for (const y of layers) {
      let c = y.cols.find(c => u.m <= c.w && c.end + u.l <= L);
      if (!c && y.used + u.m <= W) { c = { x: y.used, w: u.m, end: 0 }; y.cols.push(c); y.used += u.m; }
      if (c) { at = [y, c]; break; }
    }
    if (!at) { const c = { x: 0, w: u.m, end: 0 }, y = { t: u.t, cols: [c], used: u.m, area: 0, items: [] }; layers.push(y); at = [y, c]; }
    const [y, c] = at; y.items.push({ part: u.part, index: u.index, axes: u.axes, size: [u.m, u.l, u.t], x: c.x + u.m / 2, y: c.end + u.l / 2 }); c.end += u.l; y.area += u.m * u.l;
  }
  layers.sort((a, b) => b.area - a.area); // 넓은 판을 아래에
  const T = layers.reduce((s, y) => s + y.t, 0), pieces = []; let z = 0;
  layers.forEach((y, layer) => { for (const q of y.items) pieces.push({ part: q.part, index: q.index, axes: q.axes, layer, size: q.size, at: [q.x - W / 2, q.y - L / 2, z + q.size[2] / 2 - T / 2] }); z += y.t; });
  return { box: [W, L, T], pieces };
}
function judgeParts(v, parts, modeId, opt) {
  const items = parts.map(p => judge(v, [p.w, p.d, p.h], modeId, opt)), one = parts.length === 1 && !(parts[0].count > 1), worst = ['ok', 'tight', 'unknown', 'no', 'nofold'], estimated = !!(opt && opt.estimated) || parts.some(p => p.source === 'estimated'); // opt.estimated: 분해할 수 있다는 것부터 짐작일 때
  const box = one || (opt && opt.upright) ? null : pile(parts).box, stack = box && judge(v, box, modeId, {});
  let status = items.map(r => r.status).reduce((a, b) => worst.indexOf(b) > worst.indexOf(a) ? b : a);
  if (!one && (status === 'ok' || status === 'tight')) status = stack && (stack.status === 'ok' || stack.status === 'tight') ? stack.status : 'each';
  if (status === 'ok' && estimated) status = 'tight'; // 짐작한 치수로는 확실하다고 하지 않는다
  return { status, items, stack, box, estimated };
}
// 재 보면 결과가 바뀌는 치수. 하나씩 오차만큼 바꿔 다시 계산해, 들어가는지가 실제로 달라지는 것만 고른다.
// 추정은 오차보다 더 틀릴 수 있으므로 두 배까지 본다. remake(치수, 값)은 그 값으로 바꾼 차를 돌려준다
function deciding(v, remake, size, modeId, opt) {
  const upright = !!(opt && opt.upright), soft = (opt && opt.soft) || 0, os = orientations(size.map(x => Math.max(5, x - soft)), upright);
  const fits = c => { const sp = space(c, modeId, 0); return os.some(o => tryPose(sp, o, upright)); }, now = fits(v);
  const only = ['lengthFolded', 'stepHeight', 'passHeight', 'passWidth'], est = k => v.dims[k].source === 'estimated';
  return Object.keys(v.dims).filter(k => k !== 'sillAboveGround' && v.dims[k].source !== 'user' && (modeId === 'folded' || !only.includes(k)))
    .filter(k => { const d = v.dims[k], t = d.tol * (est(k) ? 2 : 1); return [t, -t].some(x => fits(remake(k, Math.max(0, d.value + x))) !== now); })
    .sort((a, b) => est(b) - est(a) || v.dims[b].tol - v.dims[a].tol);
}
g.Fit = { space, interval, judge, judgeParts, pile, details, shortfall, deciding, route, passOpening, boxAt, NAMES };
})(typeof window === 'undefined' ? globalThis : window);
