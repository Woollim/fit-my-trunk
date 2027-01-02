// 싣는 과정을 단계로 나눈다. 판정이 찾은 길(pose.path)을 그대로 따라가고 새 길을 만들지 않는다. 화면과 무관하다.
// 시각은 단계 번호와 그 안의 정도를 더한 값이다. 2.5면 세 번째 단계를 반쯤 한 순간이고, 정수는 그 단계의 시작이자 앞 단계의 끝이다.
(function (g) {
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const EDGE = 150, TILT = 4 * Math.PI / 180; // 앞쪽 끝이 턱을 넘어 이만큼 들어오면 걸쳐졌다고 본다. 이보다 적게 기울이면 단계를 나누지 않는다
const LIFT = .45; // 한 짐을 싣는 단계에서 바닥에서 들어 올리는 데 쓰는 몫

const front = (p, L, H) => p.x + Math.abs(Math.cos(p.a)) * L / 2 + Math.abs(Math.sin(p.a)) * H / 2;
// 턱을 넘어 내려앉는 곳처럼 높이가 한 번에 바뀌면, 먼저 밀고 그다음에 높이를 바꾼다. 비스듬히 이으면 턱을 파고든다. 판정은 앞 점의 높이로 다음 점까지 갈 수 있음을 확인해 두었다
const settle = path => path.flatMap((p, i) => i && Math.abs(p.z - path[i - 1].z) > 8 ? [{ ...p, z: path[i - 1].z }, p] : [p]);
// 길을 따라 움직인 양. 밀기, 오르내리기, 기울이기를 모두 길이로 친다. 그래야 턱에서 내려앉거나 기울일 때 순간 이동하지 않는다
function lengths(path, L) { const s = [0]; for (let i = 1; i < path.length; i++) { const a = path[i - 1], b = path[i]; s.push(s[i - 1] + Math.abs(b.x - a.x) + Math.abs(b.z - a.z) + Math.abs(b.a - a.a) * L / 2); } return s; }
// 길의 i0번째 점에서 i1번째 점까지 k만큼 간 자리. 이웃한 두 점 사이만 잇는다
function along(plan, i0, i1, k) {
  const { path, s } = plan, d = s[i0] + (s[i1] - s[i0]) * k; let i = i0; while (i < i1 - 1 && s[i + 1] <= d) i++;
  const a = path[i], b = path[Math.min(i + 1, path.length - 1)], w = s[i + 1] - s[i], t = w > 0 ? clamp((d - s[i]) / w, 0, 1) : 0, mix = n => a[n] + (b[n] - a[n]) * t; return { x: mix('x'), z: mix('z'), a: mix('a') };
}
// 바닥에 놓인 처음 자세에서 어떻게 돌려야 하나. tip 눕히거나 세우기, yaw 세운 채 방향만 돌리기
function turning(o, flat, upright) { // upright: 세워서만 실을 때는 눕혀 두지도 않는다. flat: 분해한 부품은 가장 얇은 쪽이 위로 가게 놓여 있다
  if (flat && !upright) return o.h <= Math.min(o.w, o.l) ? '' : 'tip';
  return o.axes[2] !== 2 ? 'tip' : o.axes[1] === 0 ? 'yaw' : '';
}
// o: 판정이 고른 방향(pose 포함). x.seat 뒷좌석을 접는지, x.detach 떼어 낼 부품 수(없으면 0), x.flat 분해한 부품 하나인지, x.upright 세워서만 실어야 하는지,
// x.keep 픽업의 뒷문을 연 채 두는지, x.bits 함께 싣는 부품들의 번호(싣는 순서대로), x.left 바닥에 남는 부품이 있는지
function make(o, x) {
  const { pose } = o, path = settle(pose.path), n = path.length, steps = [], add = (id, sec, more) => steps.push({ id, sec, pic: 1, ...more }), plan = { steps, path, s: lengths(path, pose.L), bits: x.bits ? x.bits.length : 1, turn: x.bits ? '' : turning(o, x.flat, x.upright) };
  if (x.detach) add('detach', clamp(1 + .45 * x.detach, 1.6, 5), { pic: .6 });
  add('open', x.seat ? 2.4 : 1.5, { pic: x.seat ? .72 : 1 });
  if (x.bits) { // 같은 부품끼리 한 단계로 묶고, 그래도 많으면 한 단계에서 모두 싣는다
    const runs = []; x.bits.forEach((part, i) => { const r = runs[runs.length - 1]; if (r && r.part === part) r.to = i + 1; else runs.push({ part, from: i, to: i + 1 }); });
    for (const r of runs.length > 4 ? [{ part: -1, from: 0, to: x.bits.length }] : runs) { const m = r.to - r.from; add('load', m * clamp(14 / x.bits.length, .6, 2), r); }
  } else {
    if (plan.turn) add('turn', 1.6, { pic: .6 });
    const end = n - 1, on = clamp(path.findIndex(p => front(p, pose.L, pose.H) >= EDGE), 1, end), top = path.reduce((m, p) => Math.abs(p.a) > Math.abs(m) ? p.a : m, 0), last = path[end].a, time = (a, b) => clamp((plan.s[b] - plan.s[a]) / 550, 1.2, 3.4);
    let peak = end; while (peak > 0 && Math.abs(path[peak].a) < Math.abs(top) * .9) peak--;
    const split = Math.abs(top) > TILT && peak > on && peak < end && Math.abs(last) < Math.abs(top) * .6;
    Object.assign(plan, { top, last, rise: path[on].a });
    add('rest', 2.2, { i0: 0, i1: on });
    if (split) { add('tilt', time(on, peak), { i0: on, i1: peak }); add('level', time(peak, end), { i0: peak, i1: end }); } else if (on < end) add('push', time(on, end), { i0: on, i1: end });
  }
  plan.done = steps.length; // 다 싣고 문은 아직 열린 순간
  if (!x.left && !x.keep) add('shut', 1.5);
  return plan;
}
// 시각 t의 장면. gate와 seat는 0에서 1(다 열림, 다 접힘), detach는 떼어 낸 정도, bits는 짐마다 { turn 눕힌 정도, up 들어 올린 정도, at 길 위의 자리 }
function at(plan, t) {
  const n = plan.steps.length, i = clamp(Math.floor(t), 0, n - 1), u = clamp(t - i, 0, 1), now = plan.steps[i], idx = id => plan.steps.findIndex(s => s.id === id), past = id => { const k = idx(id); return k < 0 || i > k ? 1 : i < k ? 0 : u; };
  const shut = idx('shut') >= 0 ? past('shut') : 0, open = past('open'), start = plan.path[0], end = plan.path[plan.path.length - 1];
  const bits = Array.from({ length: plan.bits }, (_, k) => {
    if (i < idx('open') + 1) return { turn: 0, up: 0, at: start };
    if (now.id === 'shut') return { turn: 1, up: 1, at: end };
    if (now.id === 'turn') return { turn: ease(u), up: 0, at: start };
    if (now.id === 'load') { const f = k < now.from ? 1 : k >= now.to ? 0 : clamp(u * (now.to - now.from) - (k - now.from), 0, 1); return { turn: 1, up: ease(f / .35), at: f < .35 ? start : along(plan, 0, plan.path.length - 1, ease((f - .35) / .65)) }; }
    if (now.id === 'rest') return { turn: 1, up: ease(u / LIFT), at: u < LIFT ? start : along(plan, now.i0, now.i1, ease((u - LIFT) / (1 - LIFT))) };
    return { turn: 1, up: 1, at: along(plan, now.i0, now.i1, ease(u)) };
  });
  return { step: i, gate: ease(open / .5) * (1 - ease(shut)), seat: clamp((open - .35) / .65, 0, 1), detach: past('detach'), bits, turn: plan.turn };
}
// 포갠 부품을 싣는 순서. 아래층부터, 같은 층은 안쪽부터. 층이 앞뒤로 늘어서면 가장 안쪽부터
function order(o, pieces) { const deep = q => q.at[o.axes[1]], k = o.axes.indexOf(2); return [...pieces].sort((a, b) => (k === 1 ? 0 : a.layer - b.layer) || deep(b) - deep(a)); }
g.LoadPlan = { make, at, along, order, ease };
})(typeof window === 'undefined' ? globalThis : window);
