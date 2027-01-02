// 가구의 생김새(shape). 3D로 그리는 데만 쓰고 판정에는 쓰지 않는다. 브라우저, 검사, worker가 함께 쓴다.
// 기록에 shape가 없으면 이름과 크기로 짐작하고 guessed로 알린다.
// 이 파일은 모든 가구가 함께 쓰는 항목과 검사만 담는다. 종류, 종류마다의 변수, 이름으로 알아보는 말, 기본 모양은 shapes/<묶음>.js가 family로 넣는다.
(function (g) {
const TYPES = {};
const LEGS = { none: '바닥에 바로 닿음', plinth: '걸레받이', block: '각진 다리', taper: '아래로 가늘어지는 다리', metal: '가는 철제 다리', sled: 'ㅁ자 철제 다리', panel: '판으로 된 다리', pedestal: '가운데 기둥', caster: '바퀴', dowel: '곧은 둥근 나무 다리', hairpin: '철사를 V자로 접은 다리', pipe: '각진 철제 다리', bun: '공처럼 둥근 짧은 발', glide: '낮은 조절 발' };
const HANDLES = { none: '없음', gap: '손이 들어가는 틈', knob: '동그란 손잡이', bar: '막대 손잡이', long: '앞판을 가로지르는 긴 막대', cup: '반달 모양 컵 손잡이', ring: '고리', edge: '앞판 모서리에 얹은 얇은 금속', groove: '길게 판 홈', hole: '동그란 구멍' };
const FINISH = { paint: '단색 판재나 페인트', wood: '나무결 무늬목', solid: '이음이 보이는 원목', fabric: '천', velvet: '벨벳', boucle: '부클(곱슬한 천)', leather: '가죽', rattan: '라탄', marble: '대리석', glass: '유리', metal: '칠한 금속', chrome: '크롬', brass: '황동', iron: '무광 검정 철' };
// 서랍과 문의 앞판 모양
const FRONTS = { flat: '평평한 판', frame: '테두리 안이 들어간 판', slat: '세로 홈이 촘촘한 판(템바)', cane: '테두리 안에 라탄 망' };
const SOFT = ['fabric', 'velvet', 'boucle', 'leather'];
// 앞면 한 줄: 칸마다 한 글자, 뒤의 숫자는 높이 비율. D 서랍, P 문, G 유리문, M 거울문, O 뚫린 칸
const ROW = /^[DPGMO]{1,8}[1-9]?$/, HEX = /^#[0-9a-f]{6}$/i;
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
// 항목마다의 형식. 'color' 색, 'flag' 참거짓, 'rows' 앞면 줄 목록, 'row' 앞면 한 줄, [최소, 최대] 숫자([최소, 최대, 'int']는 정수), { 값: 설명 } 고르는 값
const SPEC = { legs: LEGS, handle: HANDLES, finish: FINISH, topFinish: FINISH, legFinish: FINISH, color: 'color', topColor: 'color', legColor: 'color', frontColor: 'color', seatColor: 'color', edgeColor: 'color', handleColor: 'color', front: 'rows', frontStyle: FRONTS, round: 'flag', arms: 'flag', legHeight: [0, 900], thick: [8, 120], topThick: [8, 120] };
// 제품 전용 모형(model). 종류별 공용 모형 대신 그 제품만의 모양으로 그린다. AI는 고르지 않고 제품 이름으로 정해진다: { id: [부르는 이름, 이름을 알아보는 정규식, 종류] }
const MODELS = {}; SPEC.model = MODELS;
const KEYS = ['type', 'source', ...Object.keys(SPEC)], NAMES = [], FAMILIES = [];
const valid = (f, v) => f === 'color' ? typeof v === 'string' && HEX.test(v) : f === 'flag' ? typeof v === 'boolean' : f === 'row' ? typeof v === 'string' && ROW.test(v) : f === 'rows' ? Array.isArray(v) && v.length >= 1 && v.length <= 10 && v.every(r => typeof r === 'string' && ROW.test(r))
  : Array.isArray(f) ? typeof v === 'number' && v >= f[0] && v <= f[1] && (f[2] !== 'int' || Number.isInteger(v)) : typeof v === 'string' && has(f, v);

// 묶음 하나를 더한다. def: { types: { 종류: 설명 }, names: [[종류, 정규식, 약한 말이면 1]], keys: { 항목: 형식 }, legs, handles: 더할 다리와 손잡이 { 값: 설명 },
//   models: 제품 전용 모형 { id: [이름, 정규식, 종류] }, rules: AI에 보내는 설명 한두 줄, fill(s, w, d, h, D, n): 빈 항목 채우기, hint(s, q, num, w, d, h): 이름에서 특징 읽기 }
function family(def) {
  for (const t in def.types) { if (has(TYPES, t)) throw new Error('겹치는 종류 ' + t); TYPES[t] = def.types[t]; }
  for (const k in def.keys || {}) { if (has(SPEC, k) && JSON.stringify(SPEC[k]) === JSON.stringify(def.keys[k])) continue; /* 형식이 똑같으면 묶음끼리 함께 쓴다 */ if (has(SPEC, k) || k === 'type' || k === 'source') throw new Error('겹치는 항목 ' + k); SPEC[k] = def.keys[k]; KEYS.push(k); }
  for (const m in def.models || {}) { if (has(MODELS, m)) throw new Error('겹치는 제품 ' + m); MODELS[m] = def.models[m]; }
  Object.assign(LEGS, def.legs); Object.assign(HANDLES, def.handles); NAMES.push(...(def.names || [])); FAMILIES.push(def);
}

function check(s) {
  if (!s || typeof s !== 'object' || Array.isArray(s)) return ['shape 형식'];
  const e = [];
  for (const k in s) if (!KEYS.includes(k)) e.push('모르는 항목 shape.' + k);
  if (typeof s.type !== 'string' || !has(TYPES, s.type)) e.push('shape.type');
  for (const k in SPEC) if (s[k] !== undefined && !valid(SPEC[k], s[k])) e.push('shape.' + k);
  if (!['photo', 'estimated'].includes(s.source)) e.push('shape.source');
  return e;
}
// AI가 준 것에서 쓸 수 있는 항목만 남긴다. 종류를 모르면 null
function clean(s) {
  if (!s || typeof s !== 'object' || typeof s.type !== 'string' || !has(TYPES, s.type)) return null;
  const out = { type: s.type, source: s.source === 'photo' ? 'photo' : 'estimated' };
  for (const k of KEYS) if (s[k] !== undefined && s[k] !== null && !(k in out) && !check({ ...out, [k]: s[k] }).length) out[k] = s[k];
  return out;
}

// ---- 이름으로 짐작하기
// 우리말은 무엇인지가 뒤에 오므로("소파 테이블"은 테이블) 가장 뒤에서 끝나는 말을 고른다. 1이 붙은 말은 다른 말이 없을 때만 본다
function named(text) {
  const q = String(text || '').toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/\S+\s*(?:포함|제외|별도|없음)/g, ' '), several = /세트|\+/.test(q); // 여러 가지를 적었으면 맨 앞이 주된 가구다
  for (const weak of [undefined, 1]) { let best = null, at = 0; for (const [type, r, w] of NAMES) if (w === weak) for (const m of q.matchAll(new RegExp(r.source, 'g'))) { const end = m.index + m[0].length; if (several ? !best || end < at : end > at) { at = end; best = type; } } if (best) return best; }
  return null;
}
const TINT = [[/블랙브라운|black-?brown/, '#2b2523'], [/화이트오크|white\s?oak/, '#d8c3a0'], [/월넛|호두|walnut/, '#7a5238'], [/오크|참나무|oak/, '#c49a68'], [/메이플|단풍|maple/, '#e3c79b'], [/자작|birch/, '#e2c89f'], [/소나무|파인|pine/, '#dfb77d'], [/원목|나무|우드|wood/, '#c79a66'], [/화이트|흰|하얀|백색|white/, '#f4f3ef'], [/블랙|검정|검은|black/, '#26262a'], [/그레이|회색|grey|gray/, '#9b9da1'], [/베이지|아이보리|크림|beige|ivory/, '#ddd0b8'], [/브라운|갈색|밤색|brown/, '#6d4a34'], [/네이비|남색|navy/, '#2b3a5a'], [/블루|파란|파랑|하늘|blue/, '#5b83b0'], [/그린|초록|카키|green|khaki/, '#5f7358'], [/핑크|분홍|pink/, '#e3b1b4'], [/레드|빨간|빨강|red\b/, '#a63a32'], [/옐로|노란|노랑|yellow/, '#e2b84a'], [/실버|스텐|메탈|철제|silver|steel/, '#b9bcc0']];
const WOODY = /월넛|호두|오크|참나무|메이플|단풍|자작|소나무|파인|원목|나무|우드|walnut|oak|maple|birch|pine|wood/;
const rep = (r, n) => Array.from({ length: Math.max(1, Math.min(8, n)) }, () => r);
function typeBySize(w, d, h) { // 이름으로 모를 때 크기만 보고
  if (Math.min(w, d, h) < 130) return h > 900 ? 'mirror' : 'box';
  if (h < 700 && Math.max(w, d) >= 1800 && Math.min(w, d) >= 850) return 'bed';
  if (h > 1300) return d <= 450 ? 'shelf' : 'wardrobe';
  if (w >= 1300 && d >= 700 && h >= 650) return 'sofa';
  if (h >= 640 && h <= 790 && w >= 700 && d >= 450) return 'table';
  if (w <= 700 && d <= 700 && h >= 700 && h <= 1150 && d >= 380) return w >= 550 ? 'drawers' : 'chair';
  if (h < 620 && w >= 1000 && d < 600) return 'tvbench';
  return h <= 560 && w >= 500 ? 'table' : 'drawers';
}
function fill(s, w, d, h) { // 종류마다 흔한 모양으로 빈 항목을 채운다
  const n = (x, unit) => Math.max(1, Math.round(x / unit)), D = (o) => { for (const k in o) if (s[k] === undefined) s[k] = o[k]; };
  for (const f of FAMILIES) if (f.fill) f.fill(s, w, d, h, D, n);
  D({ color: '#d9d3c7', finish: 'paint', legs: 'none', handle: 'none' });
  D({ topColor: s.color, topFinish: s.finish, frontColor: s.color, legColor: s.color, seatColor: s.color, legFinish: ['metal', 'sled', 'caster', 'hairpin', 'pipe'].includes(s.legs) ? 'metal' : SOFT.includes(s.finish) || ['rattan', 'marble', 'glass'].includes(s.finish) ? 'wood' : s.finish });
  return s;
}
function guess(name, w, d, h, more = '') {
  const q = `${name || ''} ${more}`.toLowerCase(), s = { type: named(name) || named(more) || typeBySize(w, d, h) }, num = r => { const m = q.match(r); return m ? +m[1] : 0; };
  const tint = TINT.find(([r]) => r.test(q)); if (tint) { s.color = tint[1]; if (WOODY.test(q) && !/화이트(?!오크)|블랙/.test(q)) s.finish = 'wood'; }
  if (/원목|집성목|solid/.test(q) && s.finish === 'wood') s.finish = 'solid';
  if (/가죽|leather/.test(q)) s.finish = 'leather'; if (/패브릭|천\s?소파|fabric/.test(q)) s.finish = 'fabric'; if (/벨벳|velvet/.test(q)) s.finish = 'velvet'; if (/부클|boucl/.test(q)) s.finish = 'boucle';
  if (/대리석|마블|세라믹|marble/.test(q)) { s.topFinish = 'marble'; s.topColor = /블랙|검정|black/.test(q) ? '#2c2d30' : '#eeeae4'; } else if (/유리\s?(상판|테이블|식탁|책상)|강화\s?유리/.test(q)) { s.topFinish = 'glass'; s.topColor = '#cfe0e6'; }
  if (/라탄|rattan|케인/.test(q)) s.frontStyle = 'cane'; else if (/템바|tambour/.test(q)) s.frontStyle = 'slat';
  if (/골드|황동|brass|gold/.test(q)) s.handleColor = '#c9a04c';
  if (/원형|둥근|라운드|round/.test(q)) s.round = true;
  for (const f of FAMILIES) if (f.hint) f.hint(s, q, num, w, d, h);
  if (/팔걸이/.test(q)) s.arms = true;
  return s;
}
// item: 가구 기록. size: [가로, 세로, 높이] mm. 빈 곳까지 채운 생김새와, 짐작인지를 돌려준다
function of(item, size) {
  const p = (item && item.parts && item.parts[0]) || {}, [w, d, h] = size || [p.w, p.d, p.h], known = item && item.shape && !check(item.shape).length ? item.shape : null;
  const text = [item && item.brand, item && item.name, item && item.model, ...((item && item.aliases) || [])].filter(Boolean).join(' ').toLowerCase(), made = known && known.model ? null : Object.keys(MODELS).find(m => MODELS[m][1].test(text));
  const raw = known ? { ...known } : guess(item && item.name, w, d, h, [...((item && item.aliases) || []), item && item.model].filter(Boolean).join(' ')); if (made) { raw.model = made; if (!known) raw.type = MODELS[made][2]; }
  const bare = raw.color === undefined, s = fill(raw, w, d, h); if (bare) Object.defineProperty(s, 'uncolored', { value: true }); // 기록과 이름에 색이 없어 종류의 기본색을 넣었다. 제품 전용 모형이 제 색을 쓸 때 본다
  s.guessed = !s.model && (!known || known.source !== 'photo'); return s; // 제품 전용 모형은 짐작이 아니다
}
// 분해한 부품이 무엇인지 이름으로 본다
const PART = [['bundle', /묶음|포장|박스/], ['mattress', /매트리스/], ['cushion', /쿠션|방석|커버/], ['drawer', /서랍/], ['door', /문짝|도어|^문|유리문/], ['leg', /다리|기둥|받침대|봉$/], ['top', /상판|윗판|천판/], ['back', /등받이|헤드|머리판/], ['board', /판|선반|유리|갈빗살|가림/], ['frame', /프레임|틀|골조/], ['body', /본체|몸통|몸체|좌판|시트/]];
function partKind(p) { const n = String(p.name || ''), hit = PART.find(([, r]) => r.test(n)); if (hit) return hit[0] === 'bundle' && /쿠션/.test(n) ? 'cushion' : hit[0]; const [a, b, c] = [p.w, p.d, p.h].sort((x, y) => x - y); return a < 80 && b > a * 3 ? 'board' : c > b * 4 ? 'leg' : 'body'; }

const list = o => Object.entries(o).map(([k, v]) => `${k}(${v})`).join(', ');
// AI에 보내는 설명. finder.js의 요청문, 무료 AI, 연결 서버가 쓴다. 묶음이 더해질 때마다 다시 만든다
const rules = () => `- shape는 화면에 그릴 생김새다. 치수가 아니므로 제품 사진을 보고 적고, 사진을 실제로 봤으면 source는 photo, 이름이나 설명만 보고 짐작했으면 estimated. 모르는 항목은 빼고, 종류도 모르면 shape는 null.
  - type: ${list(TYPES)}
  - front: 앞면을 위에서 아래로 한 줄씩. 칸마다 한 글자로 D 서랍, P 문, G 유리문, M 거울문, O 뚫린 칸. 줄 뒤의 숫자는 높이 비율. 예: 서랍 2개 아래에 넓은 서랍 3줄이면 ["DD","D","D","D"], 2칸씩 4줄 책장은 ["OO","OO","OO","OO"]
  - legs: ${list(LEGS)} / handle: ${list(HANDLES)} / finish, topFinish, legFinish: ${list(FINISH)} / frontStyle(서랍과 문의 앞판): ${list(FRONTS)}
  - color, topColor(상판), frontColor(서랍과 문), legColor, seatColor(앉는 면), edgeColor(상판 옆면), handleColor(손잡이): "#rrggbb". 다른 색일 때만 나눠 적을 것
  - round: 둥근 상판이나 좌판. arms: 의자 팔걸이. 해당할 때만 true
${FAMILIES.filter(f => f.rules).map(f => '  - ' + f.rules).join('\n')}`;
const FORM = '{"type":"drawers","front":["DD","D","D"],"legs":"plinth","handle":"knob","color":"#f4f3ef","finish":"paint","source":"photo|estimated"}';
g.Shape = { TYPES, LEGS, HANDLES, FINISH, FRONTS, SOFT, KEYS, FORM, check, clean, guess, of, partKind, family, lib: { rep, list }, get RULES() { return rules(); } };
if (typeof module === 'object' && typeof require === 'function') { require('./shapes/gear.js'); require('./shapes/bed.js'); require('./shapes/storage.js'); require('./shapes/appliance.js'); require('./shapes/misc.js'); require('./shapes/sofa.js'); require('./shapes/chair.js'); require('./shapes/table.js'); require('./shapes/p-sidiz.js'); require('./shapes/p-herman.js'); require('./shapes/p-seats.js'); require('./shapes/p-desker.js'); require('./shapes/p-desks.js'); require('./shapes/p-sofas.js'); require('./shapes/p-storage.js'); require('./shapes/p-appliance.js'); } // 브라우저에서는 index.html이 부른다
})(typeof window === 'undefined' ? globalThis : window);
