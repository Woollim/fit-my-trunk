// 분해한 부품의 모양. 부품 이름과 가구 종류로 무엇인지 알아보고, 가구의 색과 재질을 물려받아 그린다. 모두 3D용이고 판정에는 쓰지 않는다
// 좌표는 furnmodel.js와 같다. 판과 막대는 긴 변 L, 가운데 변 M, 얇은 변 S로 놓고 그린 뒤 실제 변에 맞춰 돌린다(lay)
(function (g) {
const F = g.FurnModel, { clamp, lerp, shade, HOLD, EDGE, CANE, front, panel, handle, legs, soft, woody, kit, shapeInto } = F.lib, PI = Math.PI, make = F.make;
const STEEL = '#a5a9ad', BLACK = '#26282c', HOLE = '#4a443d', BARE = '#d9bf94';
const TABLE = ['desk', 'table', 'vanity', 'lowtable', 'foldtable', 'standdesk', 'ldesk', 'hdesk', 'carrel', 'pcdesk', 'consoletable', 'sidetable', 'extable', 'bartable', 'camptable', 'islandtable', 'nesttable'];
const CHAIR = ['office', 'stool', 'chair', 'barstool', 'bench', 'folding', 'shell', 'highchair', 'rocker', 'camping', 'floor'], SOFA = ['armchair', 'sofa', 'cornersofa', 'recliner', 'wingchair', 'sofabed', 'sofamodule', 'sofabench', 'floorsofa', 'daysofa', 'chaiselongue', 'ottoman'], BED = ['bed', 'lowbed', 'platformbed', 'stonebed', 'motionbed', 'daybed', 'bunk', 'loftbed', 'crib', 'bedhead'];
const sortOf = t => TABLE.includes(t) ? 'table' : CHAIR.includes(t) ? 'chair' : SOFA.includes(t) ? 'sofa' : BED.includes(t) ? 'bed' : ['tv', 'monitor'].includes(t) ? 'screen' : 'case';
// 천이나 가죽 가구의 뼈대는 다리와 같은 재질로 본다
const hard = s => soft(s.finish) ? [s.legFinish, s.legColor] : [s.finish, s.color], cloth = s => soft(s.finish) ? [s.finish, s.seatColor || s.color] : ['fabric', s.seatColor || s.color];
const steel = s => ['metal', 'sled', 'caster', 'hairpin', 'pipe', 'cantilever', 'pedestal', 'star', 'wire'].includes(s.legs) || ['metal', 'chrome', 'brass', 'iron'].includes(s.legFinish);

// 나사 구멍. 면에 붙인 얇은 원이라 면과 겹쳐 깜빡이지 않게 조금 띄운다. 판은 그만큼(SKIN) 안으로 들여 그린다
const SKIN = .8, hole = (k, x, y, z, r = 4, axis = 'z', c = HOLE) => k.disc('dark', c, x, y, z, r, SKIN, axis, 10, { ao: () => 1 });
// 납작한 판 한 장과 뒷면의 구멍. 얇은 판은 구멍을 내지 않는다
function plate(k, f, c, L, M, S, holes = [], o = {}) { const in0 = S > 6 && holes.length ? SKIN : 0; k.box(f, c, -L / 2, L / 2, -M / 2, M / 2, -S / 2 + in0, S / 2, { grain: 0, r: Math.min(2.5, S / 4), ...o }); if (in0) for (const [x, y, r] of holes) hole(k, x, y, -S / 2 + in0 / 2, r || 4); }
// 네 귀퉁이 e만큼 안쪽에 나사 네 개씩
const fours = (L, M, ex, ey, gap = 26) => [-1, 1].flatMap(a => [-1, 1].flatMap(b => [-1, 1].flatMap(p => [-1, 1].map(q => [a * (L / 2 - ex) + p * gap / 2, b * (M / 2 - ey) + q * gap / 2, 3.5]))));
// 사각이나 둥근 철제 파이프 한 대
const bar = (k, f, c, p, q, r, round) => { if (round) return k.rod(f, c, p, q, r, r, 12); const a = [0, 1, 2].map(i => Math.min(p[i], q[i]) - r), b = [0, 1, 2].map(i => Math.max(p[i], q[i]) + r), ax = [0, 1, 2].reduce((m, i) => b[i] - a[i] > b[m] - a[m] ? i : m, 0); a[ax] += r; b[ax] -= r; k.box(f, c, a[0], b[0], a[1], b[1], a[2], b[2], { r: Math.min(3, r / 3), grain: ax }); };

// ---- 긴 변 L, 가운데 변 M, 얇은 변 S로 놓고 그리는 것. o.up은 실제로 위를 보는 변(0 L, 1 M, 2 S)
const flat = {
  // 상판. 둥근 것과 모서리를 굴린 것도 조립한 가구와 같은 모양이다
  top(k, s, L, M, S, o) {
    const t = F.lib.tableTop, shape = s.topShape || (s.round && M > L * .6 ? 'oval' : 'rect'), glass = s.topFinish === 'glass', bore = S > 10 && !glass && s.topLook !== 'slat', in0 = bore ? SKIN : 0;
    if (!t) return plate(k, s.topFinish, s.topColor, L, M, S); const q = turned(k); t(q, s, -L / 2, L / 2, -M / 2, M / 2, -S / 2 + in0, S / 2, shape); if (!bore) return;
    const cur = shape !== 'rect' && shape !== 'soft', list = ['pedestal', 'star'].includes(s.legs) ? [0, 1, 2, 3].map(i => [Math.cos(i * PI / 2 + .78) * M * .14, Math.sin(i * PI / 2 + .78) * M * .14, 4.5]) : fours(L, M, cur ? L * .2 : Math.min(70, L * .12), cur ? M * .2 : Math.min(70, M * .16));
    for (const [x, y, r] of list) hole(k, x, y, -S / 2 + in0 / 2, r);
  },
  glass(k, s, L, M, S) { k.box('glass', '#cfe0e6', -L / 2, L / 2, -M / 2, M / 2, -S / 2, S / 2, { r: Math.min(2, S / 3), ao: () => 1 }); const e = Math.min(3, S / 2, M / 8); for (const u of [-1, 1]) { k.box('glass', '#5f9c92', -L / 2, L / 2, u < 0 ? -M / 2 : M / 2 - e, u < 0 ? -M / 2 + e : M / 2, -S / 2, S / 2, { r: .5, ao: () => 1 }); k.box('glass', '#5f9c92', u < 0 ? -L / 2 : L / 2 - e, u < 0 ? -L / 2 + e : L / 2, -M / 2 + e, M / 2 - e, -S / 2, S / 2, { r: .5, ao: () => 1 }); } }, // 옆에서 보면 푸른 유리 단면
  mirror(k, s, L, M, S) { const [f, c] = hard(s), e = clamp(M * .04, 4, 26); k.box(f, c, -L / 2, L / 2, -M / 2, M / 2, -S / 2, S / 2 - Math.min(4, S * .3), { r: 2, grain: 0 }); k.box('mirror', '#dfe6ea', -L / 2 + e, L / 2 - e, -M / 2 + e, M / 2 - e, S / 2 - Math.min(5, S * .4), S / 2, { r: 1, ao: () => 1 }); },
  // 옆판: 선반 핀 구멍 두 줄, 위아래 결합 구멍, 뒤판이 끼는 홈
  side(k, s, L, M, S) {
    const [f, c] = hard(s), list = []; if (S < 9 || L < 200 || M < 90) return plate(k, f, c, L, M, S); const n = clamp(Math.round(L / 64), 4, 28), yy = Math.min(50, M * .18), z = S / 2 - SKIN;
    k.box(f, c, -L / 2, L / 2, -M / 2, M / 2, -S / 2, z, { grain: 0, r: Math.min(2, S / 4) }); for (const v of [-1, 1]) { for (let i = 2; i < n - 1; i++) list.push([lerp(-L / 2, L / 2, i / n), v * (M / 2 - yy), 2.6]); for (const e of [-1, 1]) list.push([e * (L / 2 - 34), v * (M / 2 - yy), 7.5]); }
    for (const [x, y, r] of list) hole(k, x, y, z + SKIN / 2, r); k.box('dark', shade(c, .5), -L / 2 + 4, L / 2 - 4, -M / 2 + 12, -M / 2 + 16, z, S / 2, { r: .2, ao: () => 1 });
  },
  // 뒤판: 얇은 판. 길면 가운데를 접어 포장한다
  rear(k, s, L, M, S) { const [f, c] = hard(s), col = woody(f) ? shade(c, 1.04) : shade(c, .96), cut = L > 900 && S < 12 ? [[-L / 2, -1.5], [1.5, L / 2]] : [[-L / 2, L / 2]]; for (const [a, b] of cut) { k.box(f, col, a, b, -M / 2, M / 2, -S / 2 + S * .25, S / 2, { r: .6, grain: 0 }); k.box('wood', '#a98258', a, b, -M / 2, M / 2, -S / 2, -S / 2 + S * .25, { r: .3, grain: 0 }); } if (cut.length > 1) k.box('fabric', '#e9e4d8', -16, 16, -M / 2 + 2, M / 2 - 2, S / 2 - S * .3, S / 2, { r: .3 }); },
  // 선반: 양 끝에 결합 구멍
  shelf(k, s, L, M, S) { const [f, c] = hard(s); plate(k, f, c, L, M, S, S > 12 && L > 200 ? [-1, 1].flatMap(a => [-1, 1].map(b => [a * (L / 2 - 34), b * M * .3, 7.5])) : []); if (S > 12 && M > 120) for (const a of [-1, 1]) for (const b of [-1, 1]) k.disc('metal', STEEL, a * (L / 2 - 1), b * M * .3, 0, Math.min(3.5, S * .2), 2, 'x', 10); },
  // 철망 선반과 철판 선반
  wire(k, s, L, M, S) {
    const c = s.color, r = Math.min(4, S / 6), ro = (p, q, e = r) => k.rod('metal', c, p, q, e, e, 6), x = L / 2 - r * 4, y = M / 2 - r * 4, n = clamp(Math.round(L / 30), 4, 44);
    for (const z of [-S / 2 + r, S / 2 - r]) { for (const v of [-1, 1]) { ro([-x, v * y, z], [x, v * y, z]); ro([v * x, -y, z], [v * x, y, z]); } }
    for (let i = 1; i < n; i++) ro([lerp(-x, x, i / n), -y, S / 2 - r * 2], [lerp(-x, x, i / n), y, S / 2 - r * 2], 1.8); for (const v of [-.33, .33]) ro([-x, v * M, S / 2 - r * 3], [x, v * M, S / 2 - r * 3], 2.6);
    const m = Math.max(3, Math.round(L / 90)); for (const v of [-1, 1]) for (let i = 0; i < m; i++) { const a = lerp(-x, x, i / m), b = lerp(-x, x, (i + 1) / m), h = (a + b) / 2; ro([a, v * y, S / 2 - r], [h, v * y, -S / 2 + r], 1.8); ro([h, v * y, -S / 2 + r], [b, v * y, S / 2 - r], 1.8); } // 테두리의 지그재그
    for (const a of [-1, 1]) for (const b of [-1, 1]) k.disc('metal', c, a * x, b * y, 0, r * 4, S, 'z', 14);
  },
  tray(k, s, L, M, S) { const c = s.color, t = Math.min(3, S / 4); k.box('metal', c, -L / 2, L / 2, -M / 2, M / 2, S / 2 - t, S / 2, { r: 1 }); for (const v of [-1, 1]) { k.box('metal', c, -L / 2, L / 2, v < 0 ? -M / 2 : M / 2 - t, v < 0 ? -M / 2 + t : M / 2, -S / 2, S / 2, { r: 1 }); k.box('metal', c, v < 0 ? -L / 2 : L / 2 - t, v < 0 ? -L / 2 + t : L / 2, -M / 2, M / 2, -S / 2, S / 2, { r: 1 }); } },
  // 갈빗살: 나무 살을 천 띠 두 줄로 이었다
  slats(k, s, L, M, S) { const n = clamp(Math.round(L / 125), 4, 22), w = L / n, c = woody(s.finish) ? s.color : BARE; for (let i = 0; i < n; i++) k.box('wood', i % 3 === 1 ? shade(c, .95) : c, -L / 2 + w * i + w * .17, -L / 2 + w * (i + 1) - w * .17, -M / 2, M / 2, -S / 2 + S * .15, S / 2, { r: Math.min(3, S / 4), grain: 1 }); for (const v of [-1, 1]) k.box('fabric', '#d8d3c8', -L / 2, L / 2, v * M * .34 - 14, v * M * .34 + 14, -S / 2, -S / 2 + Math.max(.6, S * .17), { r: .4 }); },
  // 갈빗살을 모아 묶은 것
  slatpack(k, s, L, M, S) { const a = Math.max(2, Math.round(M / 72)), b = Math.max(1, Math.round(S / 20)), c = woody(s.finish) ? s.color : BARE; for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) { const e = (i * 5 + j * 3) % 4 * L * .004; k.box('wood', (i + j) % 3 ? c : shade(c, .94), -L / 2 + e, L / 2 - e, lerp(-M / 2, M / 2, i / a) + 1.5, lerp(-M / 2, M / 2, (i + 1) / a) - 1.5, lerp(-S / 2, S / 2, j / b) + 1, lerp(-S / 2, S / 2, (j + 1) / b) - 1, { r: 2.5, grain: 0 }); } straps(k, L, M, S); },
  // 침대 옆 프레임: 안쪽에 갈빗살을 받치는 턱, 양 끝에 거는 철물
  rail(k, s, L, M, S) {
    const [f, c] = hard(s), sf = soft(s.finish), t = S > 24 ? Math.min(20, S * .4) : 0, h = Math.min(70, M * .5); if (sf) k.pad(s.finish, s.color, -L / 2 + 8, L / 2 - 8, -M / 2, M / 2, -S / 2 + t, S / 2, Math.min(14, S * .3), 0); else k.box(f, c, -L / 2 + 8, L / 2 - 8, -M / 2, M / 2, -S / 2 + t, S / 2, { grain: 0, r: 4 });
    if (t) k.box('wood', BARE, -L / 2 + 60, L / 2 - 60, -M * .2, -M * .2 + Math.min(30, M * .2), -S / 2, -S / 2 + t, { grain: 0, r: 2 }); for (const e of [-1, 1]) { k.box('metal', STEEL, e < 0 ? -L / 2 : L / 2 - 12, e < 0 ? -L / 2 + 12 : L / 2, -h / 2, h / 2, -S / 2 + t + 2, S / 2 - 3, { r: 1 }); for (const v of [-.28, .28]) hole(k, e * (L / 2 - .3), v * h, 0, 4, 'x', '#2b2d30'); }
  },
  // 가로대: 양 끝에 볼트를 끼우는 판이 달린 파이프나 각재
  beam(k, s, L, M, S) { const st = steel(s), f = st ? s.legFinish === 'wood' ? 'metal' : s.legFinish : hard(s)[0], c = st ? s.legColor : hard(s)[1], t = Math.min(5, L * .02); k.box(f, c, -L / 2 + t, L / 2 - t, -M / 2 * .86, M / 2 * .86, -S / 2 * .86, S / 2 * .86, { grain: 0, r: 3 }); for (const e of [-1, 1]) { k.box(st ? 'metal' : f, st ? shade(c, .92) : shade(c, .94), e < 0 ? -L / 2 : L / 2 - t, e < 0 ? -L / 2 + t : L / 2, -M / 2, M / 2, -S / 2, S / 2, { r: 1 }); for (const v of [-.26, .26]) hole(k, e * (L / 2 - .3), v * M, 0, Math.min(5, S * .16), 'x', '#2b2d30'); } },
  // 봉: 양 끝에 받침 고리
  rod(k, s, L, M, S) { const r = S / 2, c = s.handleColor || '#c9ccd0'; k.rod('chrome', c, [-L / 2, 0, 0], [L / 2, 0, 0], r * .82, r * .82, 18, { grain: 0 }); for (const e of [-1, 1]) k.disc('metal', '#8e9296', e * (L / 2 - Math.min(5, L * .02)), 0, 0, r, Math.min(10, L * .04), 'x', 18); },
  // 철제 선반의 기둥: 홈이 일정한 간격으로 파였다
  post(k, s, L, M, S) { const c = s.color, angle = s.deck === 'board' || M > S * 1.3, n = clamp(Math.round(L / 50), 4, 46); if (!angle) { k.rod('metal', c, [-L / 2 + 8, 0, 0], [L / 2, 0, 0], S / 2 * .9, S / 2 * .9, 14); for (let i = 1; i < n; i++) k.disc('metal', shade(c, .6), lerp(-L / 2, L / 2, i / n), 0, 0, S / 2, 2.4, 'x', 14); return k.rod('plastic', BLACK, [-L / 2, 0, 0], [-L / 2 + 12, 0, 0], S / 2, S / 2, 14); }
    const t = Math.min(3, S / 5); k.box('metal', c, -L / 2, L / 2, -M / 2, M / 2, -S / 2, -S / 2 + t, { r: .6 }); k.box('metal', c, -L / 2, L / 2, -M / 2, -M / 2 + t, -S / 2, S / 2, { r: .6 }); for (let i = 0; i < n; i++) hole(k, lerp(-L / 2, L / 2, (i + .5) / n), 0, -S / 2 + t + .3, Math.min(4, M * .14)); },
  // 다리 하나. 위(-L 쪽)에 나사나 판, 아래에 발
  leg(k, s, L, M, S) {
    const f = s.legFinish, c = s.legColor, r = S / 2, a = -L / 2, b = L / 2, t = s.legs; if (M > S * 3.5) return flat.frame(k, s, L, M, S);
    if (t === 'hairpin' && M > 40) { k.tube(f, c, [[a + 4, -M / 2 + 6, 0], [b - 20, -5, 0], [b - 5, 0, 0], [b - 20, 5, 0], [a + 4, M / 2 - 6, 0]], Math.min(6, r), { n: 40, tension: .2 }); return k.box('metal', shade(c, .95), a, a + 4, -M / 2, M / 2, -r, r, { r: 1 }); }
    if (steel(s) || !woody(f) && f !== 'paint' && f !== 'plastic') { const sq = t === 'pipe', p = Math.min(5, L * .03), q = Math.min(12, L * .08), R = r * .78; sq ? k.box(f, c, a + p, b - q, -M / 2 * .78, M / 2 * .78, -R, R, { r: 2, grain: 0 }) : k.rod(f, c, [a + p, 0, 0], [b - q, 0, 0], R, R, 18, { grain: 0 }); k.box('metal', shade(c, .94), a, a + p, -M / 2, M / 2, -r, r, { r: 1 }); for (const u of [-1, 1]) for (const v of [-1, 1]) hole(k, a + .3, u * M * .36, v * S * .36, Math.min(3.4, S * .08), 'x', '#2b2d30'); return k.rod('plastic', BLACK, [b - q, 0, 0], [b, 0, 0], R * 1.06, R * .9, 18); } // 나사판, 관, 발캡
    const bolt = Math.min(22, L * .1), pad = Math.min(5, L * .03), A = a + bolt, B = b - pad, col = [f, c];
    if (['block', 'panel', 'plinth', 'none'].includes(t) || M > S * 1.3) { k.box(...col, A, B, -M / 2, M / 2, -r, r, { grain: 0, r: Math.min(4, r / 3) }); k.box('plastic', BLACK, B, b, -M / 2 * .7, M / 2 * .7, -r * .7, r * .7, { r: 1 }); }
    else if (t === 'bun') { k.disc(...col, A + 4, 0, 0, r * .62, 8, 'x', 20); const q = new k.T.SphereGeometry(1, 20, 12); q.scale((B - A - 6) / 2, r, r); q.translate((A + B + 6) / 2, 0, 0); k.add(...col, q, { grain: 0 }); }
    else { k.rod(...col, [A, 0, 0], [B, 0, 0], r, t === 'taper' ? r * .58 : r * .94, 20, { grain: 0 }); k.disc('plastic', BLACK, (B + b) / 2, 0, 0, r * (t === 'taper' ? .5 : .8), pad, 'x', 16); }
    k.disc('metal', STEEL, A, 0, 0, r * .55, 1.6, 'x', 16); k.rod('metal', '#8b8f94', [a, 0, 0], [A, 0, 0], Math.min(4, r * .3), Math.min(4, r * .3), 8); for (let i = 0; i < 5; i++) k.disc('metal', '#74787d', lerp(a, A, (i + .5) / 5), 0, 0, Math.min(5, r * .36), 1.2, 'x', 8); // 나사산이 보이는 볼트
  },
  // 두 다리를 이은 틀
  frame(k, s, L, M, S, o = {}) {
    const st = steel(s), f = st ? s.legFinish : hard(s)[0], c = st ? s.legColor : hard(s)[1], rnd = st && s.legs !== 'pipe', r = st ? Math.min(S / 2, 15) : Math.min(S / 2, 24), x = L / 2 - r, y = M / 2 - r, up = o.up === 1 ? 1 : 0, shoe = Math.min(6, r * .5), R = Math.min(r * 1.1, S / 2);
    if (rnd && s.legs === 'sled') return k.tube(f, c, F.lib.bend ? F.lib.bend([[-x, -y, 0], [x, -y, 0], [x, y, 0], [-x, y, 0]], 46, true) : [[-x, -y, 0], [x, -y, 0], [x, y, 0], [-x, y, 0]], r, { closed: true, n: 96, tension: .1 });
    // 위는 상판에 붙는 가로대, 아래는 발이 땅에 닿고 그 위로 가로대 하나
    const P = (u, v) => up ? [v * x, lerp(-y, y, u), 0] : [lerp(-x, x, u), v * y, 0], long = up ? M : L, e = (shoe + 1) / long; for (const v of [-1, 1]) { bar(k, f, c, P(e, v), P(1, v), r * (rnd ? .95 : 1), rnd); const q = P(0, v); k.disc('plastic', BLACK, q[0] + (up ? 0 : -r + shoe / 2), q[1] + (up ? -r + shoe / 2 : 0), 0, R, shoe, up ? 'y' : 'x', 14); }
    bar(k, f, c, P(1, -1), P(1, 1), r * (rnd ? .95 : 1), rnd); bar(k, f, c, P(.16, -1), P(.16, 1), r * .8, rnd); for (const v of [-1, 1]) k.box('metal', shade(c, .85), ...(up ? [v * x * .7 - 26, v * x * .7 + 26, M / 2 - 3, M / 2] : [L / 2 - 3, L / 2, v * y * .7 - 26, v * y * .7 + 26]), -S / 2, S / 2, { r: 1 });
  },
  // 문짝. 가운데 변이 폭, 긴 변이 높이인 면을 앞으로 본다. 손잡이까지의 두께가 안 되면 나사 구멍만 남긴다
  door(k, s, W, H, S, o = {}) {
    const x = W / 2, y = H / 2, z = S / 2, hp = HOLD[s.handle] && S > 34 ? Math.min(HOLD[s.handle], S * .55) : 0, zf = z - hp, f = s.frontFinish || (s.frontColor !== s.color && woody(s.finish) ? 'paint' : s.finish), c = s.frontColor, zb = -z + (S > 12 ? SKIN : 0), kind = o.kind || 'P', drawer = kind === 'D';
    if (kind === 'G') { const e = clamp(W * .13, 12, 56); for (const [a, b, u, v] of [[-x, -x + e, -y, y], [x - e, x, -y, y], [-x + e, x - e, -y, -y + e], [-x + e, x - e, y - e, y]]) k.box(f, c, a, b, u, v, zb, zf, { r: 2, grain: b - a < v - u ? 1 : 0 }); k.box('glass', '#cfe0e6', -x + e - 3, x - e + 3, -y + e - 3, y - e + 3, lerp(zb, zf, .35), lerp(zb, zf, .6), { r: .4, ao: () => 1 }); }
    else if (kind === 'M') { k.box(f, c, -x, x, -y, y, zb, zf - Math.min(3, S * .2), { r: 2 }); k.box('mirror', '#dfe6ea', -x + 10, x - 10, -y + 10, y - 10, zf - Math.min(4, S * .25), zf, { r: 1, ao: () => 1 }); }
    else panel(k, f, c, s.frontStyle || ({ frame: 'frame', slat: 'slat', cane: 'cane' })[s.doorStyle], drawer ? 'D' : 'P', -x, x, -y, y, zb, zf);
    if (hp) handle(k, { ...s, color: c }, drawer ? 'D' : 'P', -x, x, -y, y, zf, { right: true });
    else if (s.handle && !['none', 'gap'].includes(s.handle) && S > 9 && W > 80) { const at = drawer ? [[-48, 0], [48, 0]] : ['knob', 'ring', 'cup'].includes(s.handle) ? [[x - 34, 0]] : [[x - 34, -64], [x - 34, 64]]; for (const [a, b] of at) hole(k, a, b, zf + .1, 3.2); }
    if (S > 12 && W > 120) { const n = drawer ? 0 : H > 1500 ? 4 : H > 900 ? 3 : 2; for (let i = 0; i < n; i++) { const v = lerp(-y + Math.min(110, H * .16), y - Math.min(110, H * .16), i / (n - 1)); k.disc('metal', STEEL, -x + 24, v, -z + SKIN / 2, 17.5, SKIN, 'z', 20, { ao: () => 1 }); k.disc('dark', '#5b5f64', -x + 24, v, -z + SKIN * .3, 9, SKIN * .6, 'z', 14, { ao: () => 1 }); } } // 뒷면의 경첩 자리
  },
  // 방석: 위아래로 볼록하고 옆면 가운데로 바느질 선이 돈다
  cushion(k, s, L, M, S, o = {}) {
    const [f, c] = cloth(s), sf = F.lib.puffy, r = Math.min(60, S * (S > 70 ? .3 : .42)), edge = s.piping ? s.legColor : shade(c, .74); if (!sf || S < 20) { k.box(f, c, -L / 2, L / 2, -M / 2, M / 2, -S / 2, S / 2, { r: Math.min(8, S * .4), seg: 2 }); return; }
    const lat = s.tufting && s.tufting !== 'none' && L > 300; sf(k, f, c, -L / 2 + 1, L / 2 - 1, -M / 2 + 1, M / 2 - 1, -S / 2, S / 2, { r, seg: 3, m: lat ? F.lib.lattice(s.tufting, L, M).concat(1) : [4, 4, 1], warp: F.lib.warps.all(F.lib.warps.crown(2, o.back ? .34 : .2), lat && F.lib.warps.tuft(2, s.tufting, Math.min(14, S * .1))) });
    // 봉긋하게 부풀린 만큼 가장자리의 띠는 가운데로 내려와 있다
    const am = o.back ? .34 : .2, X = L / 2 - 1.5, Y = M / 2 - 1.5, z0 = S > 70 ? (S / 2 - r) * (1 - am) : 0, ring = []; for (const [a, b, t] of [[1, -1, -.5], [1, 1, 0], [-1, 1, .5], [-1, -1, 1]]) for (let i = 0; i <= 5; i++) { const e = PI * (t + i / 10); ring.push([a * (X - r) + Math.cos(e) * r, b * (Y - r) + Math.sin(e) * r]); }
    for (const z of z0 > 4 ? [-z0, z0] : [0]) k.tube(f, edge, ring.map(([a, b]) => [a, b, z]), Math.min(3, S * .03), { closed: true, tension: .1, n: 140 });
  },
  // 제조사 포장처럼 납작하게 포갠 판재. 큰 판을 바깥에 두고 좁은 판은 나란히 채운다. 모서리 보호대와 끈, 부속 봉투
  bundle(k, s, L, M, S, o = {}) {
    const sf = soft(s.finish), [f, c] = hard(s), e = 4, m = M - e * 2, T0 = S - e * 2, n = Math.max(1, Math.min(9, Math.round(T0 / 20))), t = T0 / n, i0 = o.index || 0, fc = sf ? c : s.frontColor, X = L / 2 - e, Y = m / 2, tc = sf ? c : s.topColor, tf = sf ? f : s.topFinish;
    for (let i = 0; i < n; i++) {
      const z0 = -S / 2 + e + t * i + .6, z1 = z0 + t - 1.2, last = i === n - 1, k1 = last ? 0 : (i * 3 + i0 * 2) % 4, B = (a, b, u, v, ff = f, cc = c) => k.box(ff, cc, a, b, u, v, z0, last ? z1 - SKIN : z1, { r: 1.6, grain: 0, ao: last ? () => 1 : () => .9 });
      if (k1 === 0) { B(-X, X, -Y, Y, last && tf !== 'glass' && tf !== 'marble' ? tf : f, last ? tc : c); if (last) for (const a of [-1, 1]) for (const b of [-1, 1]) hole(k, a * (X - 34), b * (Y - Math.min(50, m * .2)), z1 - SKIN / 2, 7); }
      if (k1 === 1) { const q = Y * .16; B(-X, X * .97, -Y, q - 1.5); B(-X * .96, X, q + 1.5, Y, f, shade(c, .96)); }
      if (k1 === 2) for (const [a, b, d] of [[-X, -X * .36, fc], [-X * .345, X * .3, fc], [X * .315, X, fc]]) B(a, b, -Y * .98, Y * .98, f, d);
      if (k1 === 3) { B(-X * .98, X * .98, -Y, -Y * .2, f, shade(c, .97)); B(-X * .9, X, -Y * .17, Y * .99); }
    }
    for (const a of [-1, 1]) for (const b of [-1, 1]) k.box('paint', '#b98f5e', a < 0 ? -L / 2 : L / 2 - 58, a < 0 ? -L / 2 + 58 : L / 2, b < 0 ? -M / 2 : M / 2 - 58, b < 0 ? -M / 2 + 58 : M / 2, -S / 2 + 1, S / 2 - 1, { r: 3 }); // 골판지 모서리 보호대
    straps(k, L, M, S);
  },
  // 등받이나 뼈대의 나무 틀
  lattice(k, s, L, M, S) { const [f, c] = hard(s), a = Math.min(60, M * .14), n = clamp(Math.round(L / 260), 2, 9); for (const e of [-1, 1]) { k.box(f, c, -L / 2, L / 2, e < 0 ? -M / 2 : M / 2 - a, e < 0 ? -M / 2 + a : M / 2, -S / 2, S / 2, { grain: 0, r: 3 }); k.box(f, c, e < 0 ? -L / 2 : L / 2 - a, e < 0 ? -L / 2 + a : L / 2, -M / 2 + a, M / 2 - a, -S / 2, S / 2, { grain: 1, r: 3 }); } for (let i = 1; i < n; i++) { const u = lerp(-L / 2, L / 2, i / n); k.box('wood', BARE, u - 25, u + 25, -M / 2 + a, M / 2 - a, -S * .2, S * .2, { grain: 1, r: 2 }); } },
  // 휘어진 나무 의자의 틀을 눕혀 포갠 것
  bent(k, s, L, M, S) {
    const c = s.legColor, r = Math.min(13, M * .02), n = 2, t = S / n, x = L / 2 - r - 1, y = M / 2 - r - 1, line = [[-1, -.98], [-.2, -.99], [.6, -.98], [.92, -.8], [1, -.4], [.95, .05], [.7, .32], [.2, .42], [-.4, .55], [-1, .98]];
    for (let i = 0; i < n; i++) ribbon(k, 'wood', i ? shade(c, .95) : c, line.map(([a, b]) => [a * x, b * y]), r, -S / 2 + t * i + 1, -S / 2 + t * (i + 1) - 1);
    for (const u of [-.72, -.36, 0, .36]) k.box('wood', shade(c, .97), u * x, u * x + Math.min(54, L * .08), -y + r, y * .3, -S * .3, S * .3, { r: 5, grain: 1 }); // 틀 안에 끼운 가로대
  },
};
// 휜 나무 띠. pts를 부드럽게 잇는 길을 따라 두께 r * 2, 폭 z0~z1
function ribbon(k, f, c, pts, r, z0, z1) {
  const T = k.T, m = 72, P = new T.CatmullRomCurve3(pts.map(([a, b]) => new T.Vector3(a, b, 0)), false, 'catmullrom', .5).getSpacedPoints(m), pos = [], nor = [], idx = [], N = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(m, i + 1)], l = Math.hypot(b.x - a.x, b.y - a.y); return [(b.y - a.y) / l, (a.x - b.x) / l]; });
  const face = (at, nn) => { const k0 = pos.length / 3; for (let i = 0; i <= m; i++) for (const e of [0, 1]) { pos.push(...at(P[i], N[i], e)); nor.push(...nn(N[i])); } for (let i = 0; i < m; i++) { const a = k0 + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } };
  for (const u of [1, -1]) { face((p, n, e) => [p.x + n[0] * r * u, p.y + n[1] * r * u, u > 0 === !e ? z1 : z0], n => [n[0] * u, n[1] * u, 0]); face((p, n, e) => { const w = u > 0 === !e ? -r : r; return [p.x + n[0] * w, p.y + n[1] * w, u > 0 ? z1 : z0]; }, () => [0, 0, u]); }
  const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); q.setIndex(idx); k.add(f, c, q, { grain: 0, ao: () => 1 });
  for (const i of [0, m]) { const p = P[i], n = N[i], a = Math.atan2(n[1], n[0]), b = new T.BoxGeometry(r * 2, 2, z1 - z0); b.rotateZ(a); b.translate(p.x, p.y, (z0 + z1) / 2); k.add(f, shade(c, .9), b); }
}
// 천 끈 두 줄과 버클
function straps(k, L, M, S) { for (const u of [-.27, .27]) { const a = u * L - 11, b = a + 22; for (const v of [-1, 1]) { k.box('fabric', '#39424f', a, b, -M / 2, M / 2, v < 0 ? -S / 2 : S / 2 - 3, v < 0 ? -S / 2 + 3 : S / 2, { r: .8 }); k.box('fabric', '#39424f', a, b, v < 0 ? -M / 2 : M / 2 - 3, v < 0 ? -M / 2 + 3 : M / 2, -S / 2, S / 2, { r: .8 }); } k.box('plastic', '#22262c', a - 4, b + 4, -14, 14, S / 2 - 4, S / 2, { r: 1 }); } }
// y가 위인 조각을 z가 위(앞)인 판으로 눕혀 넣는 통. x는 그대로, y → z, z → -y
function turned(k) { const put = (f, c, q, o = {}) => { q.rotateX(PI / 2); k.add(f, c, q, { ...o, grain: o.grain === 2 ? 1 : o.grain === 1 ? 2 : o.grain }); }; return { ...k, add: put, box: (f, c, x0, x1, y0, y1, z0, z1, o = {}) => { if (x1 - x0 < .5 || y1 - y0 < .5 || z1 - z0 < .5) return; const s = [x1 - x0, y1 - y0, z1 - z0]; put(f, c, k.round(x0, x1, y0, y1, z0, z1, o.r === undefined ? 3 : o.r, o.seg || 1, o.puff), { grain: s.indexOf(Math.max(...s)), ...o }); } }; }

// ---- 가로 W, 높이 H, 세로 D 그대로 세워 그리는 것
const stand = {
  // 서랍: 앞판, 옆판, 바닥, 레일
  drawer(k, s, w, h, d) {
    const hp = HOLD[s.handle] && d > 120 ? HOLD[s.handle] : 0, x = w / 2, y = h / 2, z = d / 2, c = woody(s.finish) ? '#e6d8c0' : '#f0ede6', zf = z - hp - 19, top = y - Math.min(30, h * .2), f = woody(s.finish) ? 'wood' : 'paint'; front(k, { ...s, front: ['D'] }, ['D'], -x, x, -y, y, -z, z - hp, { bare: true });
    for (const e of [-1, 1]) { k.box(f, c, e < 0 ? -x + 12 : x - 26, e < 0 ? -x + 26 : x - 12, -y + 8, top, -z, zf, { r: 1, grain: 2 }); k.box('metal', STEEL, e < 0 ? -x + 3 : x - 12, e < 0 ? -x + 12 : x - 3, -y + 12, -y + Math.min(40, h * .4), -z, zf - 6, { r: 1.5 }); k.disc('plastic', '#eceef0', e * (x - 6), -y + Math.min(26, h * .28), -z + 12, Math.min(8, h * .1), 8, 'x', 14); }
    k.box(f, c, -x + 12, x - 12, -y + 8, top, -z, -z + 14, { r: 1 }); k.box(f, shade(c, .97), -x + 14, x - 14, -y + 8, -y + 14, -z + 4, zf, { r: .5, ao: (a, b, q) => .82 + .18 * clamp(Math.min(x - Math.abs(a), z - Math.abs(q)) / 90, 0, 1) });
  },
  // 의자 좌판과 아래 판
  seat(k, s, w, h, d) {
    const x = w / 2, y = h / 2, z = d / 2, off = s.type === 'office', kind = s.chairSeat || (off || s.seatColor !== s.color || soft(s.finish) ? 'cushion' : 'flat'), pf = F.lib.puffy, [f, c] = cloth(s);
    if (kind === 'cushion' && h > 45 && pf) {
      const base = Math.min(22, h * .28); k.box(off ? 'plastic' : hard(s)[0], off ? '#2a2c30' : hard(s)[1], -x * .9, x * .9, -y, -y + base + 4, -z * .9, z * .9, { r: 8, seg: 2 }); if (off && h > 60) k.box('metal', '#6d7176', -Math.min(90, x * .5), Math.min(90, x * .5), -y, -y + 6, -Math.min(100, z * .5), Math.min(100, z * .5), { r: 2 });
      const { crown, all } = F.lib.warps, fall = (p, i, n, q, S) => { const e = Math.max(0, p[2] / (S[2] / 2) - .5) * 2; p[1] -= e * e * (y + y - base) * .22; }; return s.round ? roundPad(k, f, c, w, d, -y + base, y) : pf(k, f, c, -x, x, -y + base, y, -z, z, { r: Math.min(46, (h - base) * .48), seg: 3, m: [4, 1, 5], warp: all(crown(1, .12, 1), fall) }); // 앞이 살짝 내려간 쿠션
    }
    if (s.round) { const q = new k.T.CylinderGeometry(1, 1, h, 44); q.scale(x, 1, z); return k.add(hard(s)[0], hard(s)[1], q); }
    if (F.lib.chairSeat) F.lib.chairSeat(k, s, -x, x, y, -z, z, { kind: h < 60 && kind === 'cushion' ? 'flat' : kind, t: h }); else k.box(...hard(s), -x, x, -y, y, -z, z, { r: 9, seg: 2 });
  },
  // 의자 등받이. 조립한 의자와 같은 모양(살, 통판, 메쉬, 쿠션)
  chairBack(k, s, w, h, d) {
    const B = F.lib.backAt, sl = F.lib.backSlab, off = s.type === 'office', bs = s.chairBack || (off ? 'cushion' : 'slat'), x = w / 2, y = h / 2, z = d / 2, o = { bw: x - 2, y0: -y + 2, y1: y - 2, z0: clamp(d * .18, 0, 40) , z1: -clamp(d * .12, 0, 30), curve: Math.min(d * .22, 26) }; if (!sl || h < 120 || w < 120) return k.pad(...cloth(s), -x, x, -y, y, -z, z, Math.min(40, d * .4), .06);
    if (bs === 'mesh') { k.tube('plastic', s.legColor, [[0, -.7], [0, .7], [.1, 1], [.5, 1], [.92, 1], [1, .7], [1, -.7], [.92, -1], [.5, -1], [.1, -1]].map(([u, e]) => B({ ...o, bw: x - 12, y0: -y + 12, y1: y - 12 }, u, e)), Math.min(11, d * .2), { closed: true, tension: .5, n: 64 }); sl(k, 'fabric', shade(s.color, .85), { ...o, bw: x - 12 }, .03, .97, -.97, .97, 4, 1.5); sl(k, 'plastic', s.legColor, { ...o, bw: x - 12, z0: o.z0 - d * .12, z1: o.z1 - d * .12 }, .16, .3, -.85, .85, Math.min(12, d * .2), 5); return; }
    if (off || soft(s.finish) || bs === 'cushion' || bs === 'racing') { const t = d * .52, [f, c] = cloth(s); sl(k, 'plastic', off ? '#2a2c30' : hard(s)[1], { ...o, z0: o.z0 - t * .5, z1: o.z1 - t * .5 }, .06, .94, -.9, .9, Math.min(14, d * .16), 6); sl(k, f, c, o, 0, 1, -1, 1, t, Math.min(30, t * .46), .22); sl(k, f, shade(c, .8), { ...o, z0: o.z0 + t * .5, z1: o.z1 + t * .5 }, .36, .368, -.86, .86, 3, 1); if (off) k.box('metal', '#4a4d52', -Math.min(34, x * .3), Math.min(34, x * .3), -y, -y + h * .36, -z, -z + Math.min(14, d * .2), { r: 3 }); return; }
    const t = Math.min(d, 30), flat0 = { ...o, curve: Math.max(0, Math.min(o.curve, (d - 22) / 2)), z0: Math.max(0, (d - t) / 2 - 2), z1: -Math.max(0, (d - t) / 2 - 2) }, [f, c] = hard(s), r = Math.min(13, d * .42); for (const e of [-1, 1]) k.rod(f, c, B({ ...flat0, bw: x - r }, 0, e), B({ ...flat0, bw: x - r }, .97, e), r, r * .85, 12);
    F.lib.chairBack(k, { ...s, finish: f, color: c }, { ...flat0, bw: x - r, z0: flat0.z0 * .8, z1: flat0.z1 * .8 }, bs === 'none' ? 'slat' : bs, .1);
  },
  // 다섯 발 받침
  star(k, s, w, h, d) { const R = Math.min(w, d) / 2, c = s.legColor, y = h / 2, wr = clamp(h * .2, 8, 27), fy = -y + wr * 2 + 8, f = s.legFinish === 'metal' || s.legFinish === 'chrome' ? s.legFinish : 'plastic'; for (let i = 0; i < 5; i++) { const a = PI / 2 + i * PI * .4, px = Math.cos(a) * (R - 28), pz = Math.sin(a) * (R - 28); k.rod(f, c, [0, Math.max(fy + 6, y - 34), 0], [px, fy + 4, pz], Math.min(25, h * .2), Math.min(14, h * .12), 12); caster(k, px, -y, pz, wr, a); } k.disc(f, c, 0, y - Math.min(30, h * .25), 0, Math.min(36, R * .2), Math.min(60, h * .5), 'y', 24); k.disc('dark', '#17181a', 0, y - .3, 0, Math.min(15, R * .1), .6, 'y', 18); },
  // 가스 기둥: 굵은 겉통, 가는 심, 덮개
  gas(k, s, w, h, d) { const r = Math.min(w, d) / 2, y = h / 2; k.rod('plastic', '#25272b', [0, -y + h * .1, 0], [0, h * .18, 0], r, r * .94, 24); k.rod('chrome', '#d7dadd', [0, h * .1, 0], [0, y - h * .05, 0], r * .55, r * .55, 20); k.rod('metal', '#8b8f95', [0, y - h * .05, 0], [0, y, 0], r * .48, r * .4, 20); k.rod('metal', '#8b8f95', [0, -y, 0], [0, -y + h * .1, 0], r * .7, r * .9, 20); k.disc('plastic', '#3a3d42', 0, h * .17, 0, r, h * .03, 'y', 24); },
  caster(k, s, w, h, d) { const r = Math.min(h * .38, d * .46, 60); caster(k, 0, -h / 2, 0, r, 0, h, Math.min(w, r * 1.3)); },
  // 머리받침
  headrest(k, s, w, h, d) { const [f, c] = cloth(s), sl = F.lib.backSlab, y = h / 2, p = h > 110 ? h * .26 : 0, t = d * .7; if (!sl) return k.pad(f, c, -w / 2, w / 2, -y, y, -d / 2, d / 2, 20); sl(k, f, c, { bw: w / 2, y0: -y + p, y1: y, z0: d * .12, z1: d * .12, curve: d * .2 }, 0, 1, -1, 1, t, Math.min(28, t * .46), .1); if (p) for (const e of [-1, 1]) k.rod('chrome', '#d7dadd', [e * w * .18, -y, -d * .1], [e * w * .18, -y + p + 10, -d * .1], 6, 6, 12); },
  // 팔걸이. 소파는 천을 씌운 덩어리, 의자는 기둥과 받침
  arm(k, s, w, h, d) {
    const x = w / 2, y = h / 2, z = d / 2, kind = sortOf(s.type);
    if (kind === 'sofa' && !s.bent) {
      const st = s.sofaArm || 'square', pf = F.lib.puffy, { crown, all } = F.lib.warps || {}, [hf, hc] = [s.legFinish, s.legColor]; if (st === 'wood') { for (const v of [-1, 1]) k.box(hf, hc, -x, x, -y, y - 30, v < 0 ? -z + 20 : z - 70, v < 0 ? -z + 70 : z - 20, { grain: 1, r: 5 }); k.box(hf, hc, -x, x, y - 34, y, -z, z, { grain: 2, r: 8, seg: 2 }); return k.box(hf, hc, -x * .5, x * .5, -y + 60, -y + 110, -z + 60, z - 60, { grain: 2 }); }
      const slope = st === 'slope' ? (p, i, n, q, S) => { if (p[1] > 0) p[1] -= (p[2] / S[2] + .5) * S[1] * .24; } : null, R = Math.min(st === 'slim' ? 14 : 34, w * .4), lines = st === 'round' ? Math.min(x, h * .24) : 0;
      if (lines) { const r = x; k.add(s.finish, s.color, k.round(-x * .82, x * .82, -y, y - r, -z + 4, z - 4, 16, 2)); k.disc(s.finish, s.color, 0, y - r, 0, r, d, 'z', 32); return k.disc(s.finish, shade(s.color, .86), 0, y - r, z - .5, r * .72, 1, 'z', 28); }
      pf(k, s.finish, s.color, -x, x, -y, y, -z, z, { r: R, seg: 3, m: [2, 3, 4], warp: all(crown(1, st === 'pillow' ? .2 : .04, 1), slope) }); for (const u of [-1, 1]) k.tube(s.finish, shade(s.color, .7), [[u * (x - R), -y + R, z - 1], [u * (x - R), y - R - (slope ? h * .24 : 0), z - 1]], 2, { n: 8 }); // 앞면의 이음선
      for (const v of [-.3, .3]) hole(k, -x + .4, -y + h * .22, v * d, 5, 'x'); return;
    }
    const f = kind === 'chair' && !steel(s) && !soft(s.finish) ? s.finish : 'plastic', c = f === 'plastic' ? '#24262a' : s.color, pad = Math.min(30, h * .2); if (h < 90) return k.box(f, c, -x, x, -y, y, -z, z, { r: Math.min(12, h * .4), seg: 3, grain: 2 });
    k.box(f, c, -x, x, y - pad, y, -z, z, { r: Math.min(13, pad * .45), seg: 3, grain: 2 }); if (f !== 'plastic') { for (const v of [-.62, .62]) k.rod(f, c, [0, -y, v * z], [0, y - pad, v * z], Math.min(14, x * .7), Math.min(12, x * .6), 12); return; }
    k.box('plastic', '#33363b', -Math.min(16, x * .6), Math.min(16, x * .6), -y + 12, y - pad + 2, -Math.min(34, z * .4), Math.min(34, z * .4), { r: 8, seg: 2 }); k.box('metal', '#6d7176', -x, x * .5, -y, -y + 14, -Math.min(44, z * .5), Math.min(44, z * .5), { r: 3 });
  },
  // 소파 등받이 틀: 천을 씌운 판에 좌석마다 세로 이음선
  sofaBack(k, s, w, h, d) { const x = w / 2, y = h / 2, z = d / 2, pf = F.lib.puffy, W = F.lib.warps, n = clamp(Math.round(w / 680), 1, 5), tf = s.tufting && s.tufting !== 'none'; if (Math.min(w, h, d) < 20 || !pf) return k.box(s.finish, s.color, -x, x, -y, y, -z, z, { r: 8, seg: 2 }); pf(k, s.finish, s.color, -x, x, -y, y, -z, z, { r: Math.min(44, d * .4), seg: 3, m: tf ? F.lib.lattice(s.tufting, w, h).concat(1) : [n * 2, 4, 1], warp: W.all(W.crown(2, .06, 1), tf && W.tuft(2, s.tufting, Math.min(14, d * .08))) }); for (let i = 1; i < n; i++) k.tube(s.finish, shade(s.color, .68), [[lerp(-x, x, i / n), -y + 20, z - 2], [lerp(-x, x, i / n), y - Math.min(44, d * .4), z - 2]], 2.2, { n: 8 }); },
  // 둥근 식탁의 기둥: 위아래에 나사판
  column(k, s, w, h, d) { const r = Math.min(w, d) / 2, y = h / 2, f = s.legFinish, c = s.legColor, t = Math.min(8, h * .03); k.rod(f, c, [0, -y + t, 0], [0, y - t, 0], r * .72, r * .66, 30); for (const e of [-1, 1]) { k.disc('metal', shade(c, .96), 0, e * (y - t / 2), 0, r, t, 'y', 30); for (let i = 0; i < 4; i++) hole(k, Math.cos(i * PI / 2 + .78) * r * .84, e * (y - .3), Math.sin(i * PI / 2 + .78) * r * .84, Math.min(4, r * .08), 'y', '#2b2d30'); } },
  // 기둥 밑의 받침판
  foot(k, s, w, h, d) { const f = s.legFinish, c = s.legColor, y = h / 2, q = Math.abs(w - d) < Math.max(w, d) * .12 && s.legs !== 'block', a = Math.min(8, h * .3); if (q) { const R = Math.min(w, d) / 2; k.disc(f, c, 0, -a / 2, 0, R, h - a, 'y', 52); k.rod(f, c, [0, y - a, 0], [0, y, 0], R * .99, R * .9, 52); } else k.box(f, c, -w / 2, w / 2, -y, y, -d / 2, d / 2, { r: Math.min(8, h * .3), seg: 2 }); for (let i = 0; i < 4; i++) hole(k, Math.cos(i * PI / 2 + .78) * 40, y - .3, Math.sin(i * PI / 2 + .78) * 40, 5, 'y', '#8a8e93'); },
  // 화면 받침: 바닥판과 기둥
  prop(k, s, w, h, d) { const c = s.legColor || s.color, y = h / 2, t = Math.min(24, h * .1), R = Math.min(w, d) / 2; if (Math.abs(w - d) < R * .3) k.disc('paint', c, 0, -y + t / 2, 0, R, t, 'y', 48); else k.box('paint', c, -w / 2, w / 2, -y, -y + t, -d / 2, d / 2, { r: Math.min(8, t * .45), seg: 2 }); if (h > 120) { k.rod('paint', c, [0, -y + t, 0], [0, y - 20, 0], Math.min(20, R * .2), Math.min(17, R * .18), 20); k.box('metal', '#8b8f95', -Math.min(50, w * .3), Math.min(50, w * .3), y - 60, y, -12, 12, { r: 4 }); } },
  // 상판을 뗀 책상 틀: 네 다리와 위 테두리
  under(k, s, w, h, d) { const x = w / 2, y = h / 2, z = d / 2, st = steel(s), f = st ? s.legFinish : hard(s)[0], c = st ? s.legColor : hard(s)[1], a = st ? 30 : 24, b = st ? 30 : Math.min(80, h * .2); legs(k, { ...s, legs: s.legs === 'none' ? 'block' : s.legs }, -x, x, -y, y - (s.legs === 'sled' ? 0 : 4), -z, z); for (const v of [-1, 1]) { k.box(f, c, -x + 14, x - 14, y - b, y, v < 0 ? -z + 4 : z - 4 - a, v < 0 ? -z + 4 + a : z - 4, { grain: 0, r: 2.5 }); k.box(f, c, v < 0 ? -x + 4 : x - 4 - a, v < 0 ? -x + 4 + a : x - 4, y - b, y, -z + 14, z - 14, { grain: 2, r: 2.5 }); } if (w > 900) k.box(f, c, -a / 2, a / 2, y - b, y - 2, -z + 20, z - 20, { grain: 2, r: 2.5 }); },
  // 부속 상자
  carton(k, s, w, h, d) { const x = w / 2, y = h / 2, z = d / 2, c = '#c39a69', t = Math.min(50, d * .22, w * .22); k.box('paint', c, -x + .8, x - .8, -y + .8, y - .8, -z + .8, z - .8, { r: 2.5 }); k.box('plastic', '#d9c39a', -x + 2, x - 2, y - .9, y, -t / 2, t / 2, { r: .3, ao: () => 1 }); for (const e of [-1, 1]) k.box('plastic', '#d9c39a', e < 0 ? -x : x - .9, e < 0 ? -x + .9 : x, y - Math.min(60, h * .4), y, -t / 2, t / 2, { r: .3, ao: () => 1 }); if (w > 120 && h > 70) k.box('paint', '#f4f2ec', -x + w * .08, -x + w * .08 + Math.min(110, w * .34), -y + h * .2, -y + h * .2 + Math.min(70, h * .4), z - .9, z, { r: .3, ao: () => 1 }); },
};
function caster(k, x, y0, z, r, a, h = r * 2 + 12, w = r * 1.3) { const q = PI / 2 - a, ca = Math.cos(q), sa = Math.sin(q), at = (u, v) => [x + u * ca + v * sa, z - u * sa + v * ca]; const disc = (f, c, u, rr, t) => { const m = new k.T.CylinderGeometry(rr, rr, t, 20); m.rotateZ(PI / 2); m.rotateY(q + PI / 2); const [X, Z] = [x + Math.cos(q + PI / 2) * u, z - Math.sin(q + PI / 2) * u]; m.translate(X, y0 + r, Z); k.add(f, c, m); }; for (const e of [-1, 1]) { disc('plastic', '#1d1e21', e * w * .3, r, w * .34); disc('metal', '#85898e', e * w * .48, r * .42, w * .05); } k.ball('plastic', '#33363b', ...[x, y0 + r * 1.35, z], r * .7, .8); k.rod('metal', '#9da1a6', [x, y0 + r * 1.6, z], [x, y0 + h, z], Math.min(6, r * .3), Math.min(6, r * .3), 10); }
function roundPad(k, f, c, w, d, y0, y1) { const T = k.T, h = y1 - y0, pts = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * PI / 2; pts.push(new T.Vector2(Math.max(.001, 1 - .12 * (1 - Math.cos(a)) - (i === 10 ? .88 : 0)), y0 + h * .5 + h * .5 * Math.sin(a))); } const q = new T.LatheGeometry([new T.Vector2(.001, y0), new T.Vector2(.96, y0), new T.Vector2(1, y0 + h * .2), ...pts], 44); q.scale(w / 2, 1, d / 2); q.computeVertexNormals(); k.add(f, c, q); }

// ---- 이름으로 고르기. 위에 적은 것이 이긴다. [이름, 맞는 가구 종류(없으면 모두), 그리는 법, 더 볼 조건]
// 그리는 법: 'flat:이름', 'stand:이름', 'up:이름'(긴 변을 세워 그린다), 'door:글자', 'whole'(가구 그대로 줄여 그리기), 'like:종류'
const RULES = [
  [/부속|나사|철물|하드웨어|공구/, '', 'stand:carton'],
  [/갈빗살|살판|침대\s?살/, '', 'flat:slatpack', (p, L, M, S) => M < 320 && S > 30], [/갈빗살|살판|침대\s?살|깔판/, '', 'flat:slats'],
  [/프레임|틀/, 'sofa chair', 'flat:bent', (p, L, M, S, s) => s.bent && S < 220],
  [/쿠션|방석|커버/, '', 'flat:cushion'], [/매트리스|토퍼/, '', 'like:mattress'],
  [/묶음|포장/, '', 'flat:bundle'], [/박스|상자/, '', 'stand:carton', (p, L) => L < 700], [/박스|상자/, '', 'flat:bundle'],
  [/헤드\s?레스트|머리\s?받침|목\s?받침/, '', 'stand:headrest'], [/팔걸이|암\s?레스트/, '', 'stand:arm'],
  [/가스|실린더|중심\s?(?:봉|기둥)|럼바\s?기둥/, 'chair', 'up:gas', (p, L, M) => M < L * .6], [/오발|다섯\s?발|별\s?모양|베이스|받침|하부|다리|발통/, 'chair', 'stand:star', (p, L, M, S, s) => ['office', 'barstool'].includes(s.type) && M > 300 && M > L * .7 && p.h === S],
  [/바퀴|캐스터/, '', 'stand:caster', (p, L) => L < 260],
  [/좌판|시트|앉는/, 'chair', 'stand:seat'], [/좌석|시트|좌판/, 'sofa', 'flat:cushion', (p, L, M, S) => S < 300],
  [/등받이|등판|등쿠션/, 'chair', 'stand:chairBack', (p, L, M, S) => p.h > Math.min(p.w, p.d)], [/등받이|등판/, 'sofa', 'stand:sofaBack', (p, L, M, S) => p.h >= S],
  [/등받이|등판/, 'sofa chair', 'flat:cushion'],
  [/헤드|머리\s?판|풋\s?보드/, 'bed', 'like:bedhead'], [/등받이/, 'bed', 'like:bedhead'],
  [/서랍장|서랍\s?(?:본체|몸통|유닛)|협탁/, 'table bed', 'like:drawers'], [/서랍.*(?:앞판|전면|앞)/, '', 'door:D'], [/서랍/, '', 'stand:drawer'],
  [/거울\s?문|거울\s?도어/, '', 'door:M'], [/유리\s?(?:문|도어)/, '', 'door:G'], [/문짝|도어|^문|문$/, '', 'door:P'],
  [/거울/, '', 'flat:mirror'], [/유리/, '', 'flat:glass', (p, L, M, S) => S < 40],
  [/옷걸이|행거|봉$|파이프/, '', 'flat:rod', (p, L, M, S) => M < 90],
  [/상판|윗판|천판|탁자판/, 'table', 'flat:top'], [/상판|윗판|천판/, '', 'flat:shelf', (p, L, M, S) => S < 120],
  [/받침\s?판|바닥\s?판|원판|베이스/, 'table', 'stand:foot', (p, L, M, S) => p.h === S && S < 90], [/기둥|포스트/, 'table', 'stand:column', (p, L, M) => p.h === L && M < L * .4],
  [/스탠드|받침|다리|기둥/, 'screen', 'stand:prop'], [/기둥|포스트|앵글/, 'case', 'flat:post', (p, L, M, S, s) => ['wirerack', 'trolley', 'openwardrobe', 'laddershelf'].includes(s.type) && M < 140],
  [/가로\s?대|연결|보강|세로\s?대|지지\s?대|크로스\s?바|중앙\s?대/, '', 'flat:beam', (p, L, M, S) => M < 160],
  [/프레임|틀|사이드|옆\s?판|측판|측면|레일/, 'bed', 'flat:rail', (p, L, M, S) => L > 700 && M < 520 && S < 120],
  [/프레임|틀|골조|다리/, 'table', 'stand:under', (p, L, M, S) => S > 200 && p.h > 300],
  [/다리/, '', 'flat:frame', (p, L, M, S) => M > S * 3.5 && M > 200],
  [/다리|기둥|받침대|^발$/, '', 'flat:leg', (p, L, M, S) => S < 260], [/프레임|틀|골조/, 'table', 'flat:beam', (p, L, M) => M < 160], [/프레임|틀|골조/, 'table', 'flat:frame', (p, L, M, S) => S < 200],
  [/프레임|틀|골조/, '', 'flat:lattice', (p, L, M, S) => S <= 200], [/프레임|틀|골조/, '', 'bare'],
  [/옆\s?판|측판|측면|칸막이/, 'case table', 'flat:side'], [/뒷?\s?판|뒤\s?판|후판|백\s?판|배면/, 'case table', 'flat:rear', (p, L, M, S) => S < 30],
  [/선반/, '', 'flat:wire', (p, L, M, S, s) => S < 90 && (/철망|와이어|메쉬/.test(p.name) || s.type === 'wirerack' && (s.deck || 'wire') === 'wire')], [/선반/, '', 'flat:tray', (p, L, M, S, s) => S < 90 && (s.type === 'locker' || s.finish === 'metal')],
  [/선반|칸막이/, '', 'flat:shelf', (p, L, M, S) => S < 120], [/판|가림|스크린/, '', 'flat:board', (p, L, M, S) => S < 150],
];
flat.board = (k, s, L, M, S) => plate(k, ...hard(s), L, M, S, S > 12 && L > 300 ? [-1, 1].flatMap(a => [-1, 1].map(b => [a * (L / 2 - 30), b * M * .3, 4])) : []);
function pick(s, p) {
  const n = String(p.name || ''), [S, M, L] = [p.w, p.d, p.h].sort((a, b) => a - b), t = sortOf(s.type), hit = RULES.find(([r, of, , ok]) => r.test(n) && (!of || of.split(' ').includes(t)) && (!ok || ok(p, L, M, S, s))); if (hit) return hit[2];
  if (!/본체|몸통|몸체|모듈|좌측|우측|상부|하부|윗부분|아랫부분/.test(n)) { if (S < 80 && M > S * 3) return 'flat:board'; if (L > M * 4) return 'flat:leg'; if (n && L < 360) return 'stand:carton'; } // 이름을 모르는 작은 부품을 가구 그대로 줄여 그리면 장난감처럼 보인다
  return S < 40 && M > S * 3 ? 'flat:board' : 'bare';
}
// 부품 p를 가로 w, 세로 d, 높이 h로 그린다
function part(T, s, p, w, d, h, o = {}) {
  const m = make1(T, s, p, w, d, h, o); if (m.userData.tris) return m; const k = kit(T, w, h, d, true); k.box(...hard(s), -w / 2, w / 2, -h / 2, h / 2, -d / 2, d / 2, { r: 1 }); return k.group(); // 너무 작아 아무것도 그려지지 않으면 토막 하나
}
function make1(T, s, p, w, d, h, o) {
  if (s.model) s = { ...s, model: undefined }; // 분해한 부품은 공용 모양으로 그린다
  const how = pick(s, { name: p.name, w, d, h }), [way, what] = how.split(':');
  if (way === 'flat') return lay(T, w, d, h, [0, 1, 2], (k, L, M, S, up) => flat[what](k, s, L, M, S, { ...o, up }));
  if (way === 'door') return lay(T, w, d, h, what === 'D' ? [0, 1, 2] : [1, 0, 2], (k, W, H, S) => flat.door(k, s, W, H, S, { kind: what === 'P' && !(s.doorStyle === 'sliding') ? 'P' : what }));
  if (way === 'up') return lay(T, w, d, h, [1, 0, 2], (k, M, L, S) => stand[what](k, s, M, L, S)); // 눕혀 두어도 긴 변을 따라 그린다
  const k = kit(T, w, h, d); if (way === 'stand') { stand[what](k, s, w, h, d); return k.group(); }
  if (way === 'like') { if (what === 'mattress') make.mattress(k, { ...s, color: '#f3f1ec' }, w, h, d); else if (what === 'drawers') shapeInto(k, { ...s, type: 'drawers', front: Array(clamp(Math.round(h / 190), 1, 6)).fill('D'), legs: 'none', legHeight: undefined }, w, h, d); else shapeInto(k, { ...s, type: what }, w, h, d); return k.group(); }
  // 다리나 상판을 떼고 남은 몸통
  const t = sortOf(s.type), none = { ...s, legs: 'none', legHeight: undefined, mattress: false }; if (t === 'table' && h < 120) return lay(T, w, d, h, [0, 1, 2], (q, L, M, S) => flat.top(q, s, L, M, S)); shapeInto(k, (t === 'table' || t === 'chair') && h > 300 ? s : none, w, h, d); return k.group();
}
// order: 통의 x, y, z에 놓을 변(0 가장 긴 것, 1 가운데, 2 가장 얇은 것)
function lay(T, w, d, h, order, draw) {
  const size = [w, h, d], ord = [0, 1, 2].sort((a, b) => size[b] - size[a] || a - b), ax = order.map(i => ord[i]), dim = ax.map(i => size[i]), k = kit(T, ...dim, true); draw(k, ...dim, ax.indexOf(1));
  const e = [new T.Vector3(1, 0, 0), new T.Vector3(0, 1, 0), new T.Vector3(0, 0, 1)], [X, Y, Z] = ax.map(i => e[i].clone()); if (X.clone().cross(Y).dot(Z) < 0) X.negate();
  const inner = k.group(), G = new T.Group(); inner.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(X, Y, Z)); G.add(inner); G.userData.tris = inner.userData.tris; return G;
}
F.family({ part }); F.partPick = pick;
})(typeof window === 'undefined' ? globalThis : window);
