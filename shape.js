// 가구의 생김새(shape). 3D로 그리는 데만 쓰고 판정에는 쓰지 않는다. 브라우저, 검사, worker가 함께 쓴다.
// 기록에 shape가 없으면 이름과 크기로 짐작하고 guessed로 알린다.
(function (g) {
const TYPES = {
  shelf: '책장, 선반', drawers: '서랍장, 협탁', cabinet: '수납장, 장식장', wardrobe: '옷장', tvbench: '거실장', desk: '책상', vanity: '화장대', table: '식탁, 테이블', chair: '의자', office: '바퀴 달린 의자', stool: '등받이 없는 의자',
  armchair: '1인 안락의자', sofa: '소파', bed: '침대', mattress: '매트리스', fridge: '냉장고', washer: '드럼 세탁기, 건조기', appliance: '그 밖의 가전', tv: 'TV, 모니터', mirror: '거울', rack: '행거', box: '그 밖의 상자 모양',
};
const LEGS = { none: '바닥에 바로 닿음', plinth: '걸레받이', block: '각진 다리', taper: '아래로 가늘어지는 다리', metal: '가는 철제 다리', sled: 'ㅁ자 철제 다리', panel: '판으로 된 다리', pedestal: '가운데 기둥', caster: '바퀴' };
const HANDLES = { none: '없음', gap: '손이 들어가는 틈', knob: '동그란 손잡이', bar: '막대 손잡이' };
const FINISH = { paint: '단색 판재나 페인트', wood: '나무결', fabric: '천', leather: '가죽', metal: '금속' };
// 앞면 한 줄: 칸마다 한 글자, 뒤의 숫자는 높이 비율. D 서랍, P 문, G 유리문, M 거울문, O 뚫린 칸
const ROW = /^[DPGMO]{1,8}[1-9]?$/, HEX = /^#[0-9a-f]{6}$/i;
const COLORS = ['color', 'topColor', 'legColor', 'frontColor', 'seatColor', 'edgeColor'], ROWS = ['front', 'left', 'right'], FLAGS = ['openBack', 'round', 'shelf', 'midLeg', 'arms', 'bent', 'mattress', 'headboard'], NUMS = { seats: [1, 5], legHeight: [0, 900], thick: [8, 120], topThick: [8, 120] };
const KEYS = ['type', 'legs', 'handle', 'finish', 'topFinish', 'legFinish', 'mid', 'screen', 'chaise', 'source', ...COLORS, ...ROWS, ...FLAGS, ...Object.keys(NUMS)];
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

function check(s) {
  if (!s || typeof s !== 'object' || Array.isArray(s)) return ['shape 형식'];
  const e = [], bad = k => e.push('shape.' + k);
  for (const k in s) if (!KEYS.includes(k)) e.push('모르는 항목 shape.' + k);
  if (typeof s.type !== 'string' || !has(TYPES, s.type)) bad('type');
  for (const [k, list] of [['legs', LEGS], ['handle', HANDLES], ['finish', FINISH], ['topFinish', FINISH], ['legFinish', FINISH]]) if (s[k] !== undefined && (typeof s[k] !== 'string' || !has(list, s[k]))) bad(k);
  for (const k of COLORS) if (s[k] !== undefined && !(typeof s[k] === 'string' && HEX.test(s[k]))) bad(k);
  for (const k of ROWS) if (s[k] !== undefined && !(Array.isArray(s[k]) && s[k].length >= 1 && s[k].length <= 10 && s[k].every(r => typeof r === 'string' && ROW.test(r)))) bad(k);
  for (const k of FLAGS) if (s[k] !== undefined && typeof s[k] !== 'boolean') bad(k);
  for (const k in NUMS) if (s[k] !== undefined && !(typeof s[k] === 'number' && s[k] >= NUMS[k][0] && s[k] <= NUMS[k][1] && (k !== 'seats' || Number.isInteger(s[k])))) bad(k);
  if (s.mid !== undefined && !(typeof s.mid === 'string' && ROW.test(s.mid))) bad('mid');
  if (s.screen !== undefined && !(typeof s.screen === 'string' && HEX.test(s.screen))) bad('screen');
  if (s.chaise !== undefined && !['left', 'right'].includes(s.chaise)) bad('chaise');
  if (!['photo', 'estimated'].includes(s.source)) bad('source');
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
const NAMES = [
  ['mattress', /매트리스|mattress|토퍼/], ['bed', /(?:^|[^받])침대|bed\b|벙커/], ['vanity', /화장대|vanity/], ['tvbench', /거실장|tv\s?장|티비장|tv\s?bench|tv\s?다이|티비다이|(?:tv|티비)\s?(?:선반|받침대|스탠드)/], ['wardrobe', /옷장|장롱|붙박이|드레스룸|이불장|자개장|wardrobe|캐비닛장/],
  ['rack', /행거|옷걸이|헹거|스탠드\s?옷/], ['fridge', /냉장고|냉동고|fridge|refrigerator|와인셀러/], ['washer', /세탁기|건조기|washer|dryer/], ['appliance', /식기세척기|전자레인지|오븐|에어컨|공기청정기|제습기|가습기|스타일러|에어드레서|정수기|밥솥|청소기|스피커|복합기|프린터|컴퓨터\s?본체/], ['mirror', /거울|mirror/],
  ['office', /(?:시디즈|허먼밀러|에어론|듀오백|게이밍|사무(?:용)?|컴퓨터).*(?:의자|체어)|사무(용)?\s?의자|게이밍\s?의자|컴퓨터\s?의자|오피스\s?체어|office\s?chair|회전\s?의자|시디즈|허먼밀러|에어론|바퀴\s?의자|학생\s?의자/], ['armchair', /(?:^|[^\d])1인\s?(?:용)?\s?(?:[^\d+]*\s)?소파|리클라이너\s?소파|암체어|안락의자|리클라이너|라운지\s?체어|흔들\s?의자|arm\s?chair/], ['sofa', /소파|쇼파|sofa|couch|카우치/], ['stool', /스툴|stool|벤치\s?의자|화장대\s?의자|발받침|오토만/], ['chair', /의자|체어|chair/],
  ['drawers', /서랍장|협탁|chest|drawer|사이드보드/], ['desk', /책상|데스크|desk/], ['drawers', /서랍/, 1], ['shelf', /책장|책꽂이|선반|선반유닛|수납\s?선반|bookcase|shel(f|ving)|진열대|렉\b/], ['cabinet', /수납장|장식장|찬장|신발장|렌지대|레인지대|주방장|그릇장|캐비닛|캐비넷|냉장고\s?장|cabinet|사물함|진열장/], ['table', /식탁|테이블|table|탁자|밥상|좌탁|콘솔|받침대/], ['tv', /tv\b|티비|텔레비전|모니터|monitor/], ['box', /상자|박스|리빙박스|캐리어|유모차|box/, 1],
];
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
  const n = (x, unit) => Math.max(1, Math.round(x / unit)), t = s.type, D = (o) => { for (const k in o) if (s[k] === undefined) s[k] = o[k]; };
  if (t === 'shelf') D({ front: rep('O'.repeat(Math.min(6, n(w, 800))), n(h, 340)), legs: h > 900 ? 'plinth' : 'none', color: '#f1efe9' });
  if (t === 'drawers') D({ front: rep(w > 1100 ? 'DD' : 'D', Math.max(2, n(h, 210))), handle: 'bar', legs: 'plinth', color: '#efede7' });
  if (t === 'cabinet') D({ front: h > 1400 ? ['G'.repeat(Math.min(4, n(w, 450))) + '3', 'P'.repeat(Math.min(4, n(w, 450))) + '2'] : ['P'.repeat(Math.min(5, n(w, 450)))], handle: 'knob', legs: 'plinth', color: '#efede7' });
  if (t === 'wardrobe') D({ front: ['P'.repeat(Math.min(8, n(w, 480)))], handle: 'bar', legs: 'plinth', color: '#efede7' });
  if (t === 'tvbench') D({ front: [w > 1500 ? 'DOOD' : 'DOD'], handle: 'gap', legs: h > 420 ? 'taper' : 'plinth', color: '#c79a66', finish: 'wood' });
  if (t === 'desk') D({ legs: 'metal', color: '#efede7', legColor: '#d7d9dc' });
  if (t === 'vanity') D({ mid: 'DD', handle: 'knob', legs: 'taper', color: '#efede7' });
  if (t === 'table') D({ legs: s.round && w < 1000 ? 'pedestal' : 'block', color: '#c79a66', finish: s.color ? 'paint' : 'wood' });
  if (t === 'chair') D({ legs: 'taper', color: '#c79a66', finish: s.color ? 'paint' : 'wood', seatColor: s.color || '#c79a66' });
  if (t === 'office') D({ legs: 'caster', color: '#33363c', legColor: '#2b2d31', arms: w > 560, finish: 'fabric' });
  if (t === 'stool') D({ legs: 'taper', color: '#c79a66', finish: s.color ? 'paint' : 'wood' });
  if (t === 'armchair') D({ seats: 1, legs: 'taper', color: '#b9b1a4', finish: 'fabric', legColor: '#b98a5a' });
  if (t === 'sofa') D({ seats: Math.min(5, Math.max(1, n(w - 300, 680))), legs: 'block', color: '#a9a59c', finish: 'fabric', legColor: '#4a3a30' });
  if (t === 'bed') D({ headboard: true, mattress: h > 380, color: '#c79a66', finish: s.color ? 'paint' : 'wood', legs: 'block' });
  if (t === 'mattress') D({ color: '#f3f1ec', finish: 'fabric' });
  if (t === 'fridge') D({ front: w > 750 ? ['PP3', 'PP2'] : h > 1200 ? ['P2', 'P3'] : ['P'], handle: 'gap', legs: 'plinth', color: '#dfe1e3', finish: 'metal' });
  if (t === 'washer') D({ color: '#f2f3f4', finish: 'paint' });
  if (t === 'appliance') D({ color: '#eceded', finish: 'paint' });
  if (t === 'tv') D({ color: '#17181b', finish: 'paint' });
  if (t === 'mirror') D({ color: '#c79a66', finish: s.color ? 'paint' : 'wood' });
  if (t === 'rack') D({ color: '#2d2e31', finish: 'metal' });
  D({ color: '#d9d3c7', finish: 'paint', legs: 'none', handle: 'none' });
  D({ topColor: s.color, topFinish: s.finish, frontColor: s.color, legColor: s.color, seatColor: s.color, legFinish: ['metal', 'sled', 'caster'].includes(s.legs) ? 'metal' : ['fabric', 'leather'].includes(s.finish) ? 'wood' : s.finish });
  return s;
}
function guess(name, w, d, h, more = '') {
  const q = `${name || ''} ${more}`.toLowerCase(), s = { type: named(name) || named(more) || typeBySize(w, d, h) }, num = r => { const m = q.match(r); return m ? +m[1] : 0; };
  const tint = TINT.find(([r]) => r.test(q)); if (tint) { s.color = tint[1]; if (WOODY.test(q) && !/화이트(?!오크)|블랙/.test(q)) s.finish = 'wood'; }
  if (/가죽|leather/.test(q)) s.finish = 'leather'; if (/패브릭|천\s?소파|fabric/.test(q)) s.finish = 'fabric';
  if (/원형|둥근|라운드|round/.test(q)) s.round = true;
  const tier = num(/(\d)\s*단/), cell = num(/(\d{1,2})\s*칸/), pair = q.match(/(?:^|[^\d])([1-6])\s*[x×*]\s*([1-6])(?!\d)/), doors = num(/(\d)\s*(?:도어|문|door)/), seats = num(/(\d)\s*인/);
  if (s.type === 'drawers' && (tier || cell)) { const k = tier || cell; s.front = w > 1100 && !tier && k % 2 === 0 ? rep('DD', k / 2) : rep(w > 1100 ? 'DD' : 'D', k); }
  if (s.type === 'shelf' && pair) { const a = +pair[1], b = +pair[2], c = w >= h ? Math.max(a, b) : Math.min(a, b); s.front = rep('O'.repeat(c), a * b / c); }
  else if (s.type === 'shelf' && tier) s.front = rep('O'.repeat(Math.min(6, Math.max(1, Math.round(w / 800)))), tier);
  if (s.type === 'fridge' && doors) s.front = doors >= 4 ? ['PP3', 'PP2'] : doors === 3 ? ['PP3', 'D2'] : w > 750 ? ['PP'] : doors === 2 ? ['P2', 'P3'] : ['P'];
  if (['wardrobe', 'cabinet'].includes(s.type) && doors) s.front = ['P'.repeat(Math.min(8, doors))];
  if (s.type === 'sofa' && seats) s.seats = Math.max(1, Math.min(5, seats)); if (/카우치|코너|ㄱ자/.test(q) && s.type === 'sofa') s.chaise = 'right';
  if (s.type === 'desk' && /서랍/.test(q)) s.right = ['D', 'D', 'D2'];
  if (/팔걸이/.test(q)) s.arms = true;
  return s;
}
// item: 가구 기록. size: [가로, 세로, 높이] mm. 빈 곳까지 채운 생김새와, 짐작인지를 돌려준다
function of(item, size) {
  const p = (item && item.parts && item.parts[0]) || {}, [w, d, h] = size || [p.w, p.d, p.h], known = item && item.shape && !check(item.shape).length ? item.shape : null;
  const s = fill(known ? { ...known } : guess(item && item.name, w, d, h, [...((item && item.aliases) || []), item && item.model].filter(Boolean).join(' ')), w, d, h);
  s.guessed = !known || known.source !== 'photo'; return s;
}
// 분해한 부품이 무엇인지 이름으로 본다
const PART = [['bundle', /묶음|포장|박스/], ['mattress', /매트리스/], ['cushion', /쿠션|방석|커버/], ['drawer', /서랍/], ['door', /문짝|도어|^문|유리문/], ['leg', /다리|기둥|받침대|봉$/], ['top', /상판|윗판|천판/], ['back', /등받이|헤드|머리판/], ['board', /판|선반|유리|갈빗살|가림/], ['frame', /프레임|틀|골조/], ['body', /본체|몸통|몸체|좌판|시트/]];
function partKind(p) { const n = String(p.name || ''), hit = PART.find(([, r]) => r.test(n)); if (hit) return hit[0] === 'bundle' && /쿠션/.test(n) ? 'cushion' : hit[0]; const [a, b, c] = [p.w, p.d, p.h].sort((x, y) => x - y); return a < 80 && b > a * 3 ? 'board' : c > b * 4 ? 'leg' : 'body'; }

const list = o => Object.entries(o).map(([k, v]) => `${k}(${v})`).join(', ');
// AI에 보내는 설명. finder.js의 요청문이 쓴다
const RULES = `- shape는 화면에 그릴 생김새다. 치수가 아니므로 제품 사진을 보고 적고, 사진을 실제로 봤으면 source는 photo, 이름이나 설명만 보고 짐작했으면 estimated. 모르는 항목은 빼고, 종류도 모르면 shape는 null.
  - type: ${list(TYPES)}
  - front: 앞면을 위에서 아래로 한 줄씩. 칸마다 한 글자로 D 서랍, P 문, G 유리문, M 거울문, O 뚫린 칸. 줄 뒤의 숫자는 높이 비율. 예: 서랍 2개 아래에 넓은 서랍 3줄이면 ["DD","D","D","D"], 2칸씩 4줄 책장은 ["OO","OO","OO","OO"]. 책상 아래 서랍장은 left나 right에 같은 방식으로, 상판 바로 밑 서랍은 mid에 "D"
  - legs: ${list(LEGS)} / handle: ${list(HANDLES)} / finish, topFinish, legFinish: ${list(FINISH)}
  - color, topColor(상판), frontColor(서랍과 문), legColor, seatColor(앉는 면), edgeColor(상판 옆면): "#rrggbb". 다른 색일 때만 나눠 적을 것. screen: 책상 가림판 색
  - seats: 소파 좌석 수. chaise: 길게 뻗은 쪽(앞에서 볼 때 left나 right). openBack: 뒤가 뚫린 책장. round: 둥근 상판. shelf: 테이블 아래 선반. midLeg: 가운데 다리. arms: 의자 팔걸이. bent: 휘어진 나무 다리. mattress, headboard: 침대. 해당할 때만 true`;
const FORM = '{"type":"drawers","front":["DD","D","D"],"legs":"plinth","handle":"knob","color":"#f4f3ef","finish":"paint","source":"photo|estimated"}';
g.Shape = { TYPES, LEGS, HANDLES, FINISH, KEYS, RULES, FORM, check, clean, guess, of, partKind };
})(typeof window === 'undefined' ? globalThis : window);
