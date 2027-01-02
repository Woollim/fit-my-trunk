// 차량 기록(아는 치수만 있음)을 판정에 필요한 전체 치수로 채운다. 단위 mm.
// 치수 = {value, tol(±), source, url}, source: official 제조사 | measured 제3자 실측 | user 직접 잰 값 | estimated 추정
(function (g) {
// 차급 기본값: 실측이 없는 항목에만 쓰고 화면에 "추정치"로 표시한다.
// fold(2열을 접으면 늘어나는 길이)는 두 길이를 모두 아는 SUV 17대의 가운데 값(약 790mm)을 어림한 것이다. 다른 차급은 아는 차가 적어 추정에 가깝다
const BODY = {
  sedan: { label: '세단', w: 1000, d: 1050, h: 500, openW: () => 1000, openH: () => 430, sill: 150, ground: 700, rake: 250, fold: 800, foldTol: 80, step: 60, passH: () => 370, passW: 950, cabin: 750 },
  hatch: { label: '해치백', w: 1000, d: 700, h: 750, openW: w => w * .96, openH: h => h * .82, sill: 100, ground: 700, rake: 160, fold: 700, foldTol: 80, step: 70, passH: h => h - 70, passW: 1000, cabin: 800 },
  suv: { label: 'SUV', w: 1030, d: 950, h: 750, openW: w => w * .97, openH: h => h * .85, sill: 20, ground: 740, rake: 200, fold: 800, foldTol: 80, step: 40, passH: h => h - 40, passW: 1050, cabin: 760 },
  wagon: { label: '왜건', w: 1010, d: 1070, h: 680, openW: w => w * .97, openH: h => h * .88, sill: 20, ground: 640, rake: 230, fold: 790, foldTol: 80, step: 40, passH: h => h - 40, passW: 1050, cabin: 760 },
  van: { label: '승합·미니밴', w: 1220, d: 1150, h: 1080, openW: w => w * .97, openH: h => h * .92, sill: 20, ground: 640, rake: 90, fold: 550, foldTol: 200, step: 20, passH: h => h - 20, passW: 1150, cabin: 1100 },
  // 픽업은 적재함이다. w 바퀴집 사이, d 뒷문을 닫은 길이, h 옆벽 높이, fold 뒷문을 열면 늘어나는 길이(뒷문의 높이)
  pickup: { label: '픽업', bed: true, w: 1130, d: 1480, h: 520, openW: w => w + 180, ground: 830, fold: 500, foldTol: 80 },
};
// 화면에 보이는 이름, 상식 범위, 재는 법
const DIMS = {
  openingWidth: ['입구 폭', 500, 1500, '트렁크 문을 열고 입구에서 가장 좁은 좌우 폭'],
  openingHeight: ['입구 높이', 250, 1400, '턱 윗면에서 입구 윗변까지 수직 높이'],
  sillAboveFloor: ['턱 높이 (바닥에서)', 0, 350, '트렁크 바닥에서 턱 윗면까지'],
  rake: ['입구 기울기', 0, 600, '입구 윗변이 턱보다 앞으로 들어간 거리'],
  floorWidth: ['바닥 폭 (바퀴집 사이)', 500, 1600, '양쪽 바퀴집 사이 가장 좁은 폭'],
  ceilingHeight: ['안쪽 천장 높이', 280, 1500, '트렁크 바닥에서 천장까지'],
  lengthUp: ['바닥 길이 (2열 세움)', 200, 2200, '턱 안쪽에서 2열 등받이까지'],
  lengthFolded: ['바닥 길이 (2열 접음)', 800, 3200, '턱 안쪽에서 앞좌석 등받이까지'],
  stepHeight: ['접은 등받이 단차', 0, 300, '트렁크 바닥보다 접은 등받이가 높은 정도'],
  passHeight: ['2열 위 통과 높이', 200, 1400, '접은 등받이에서 가장 낮은 천장이나 선반 아래까지'],
  passWidth: ['2열 통로 폭', 300, 1500, '2열을 접었을 때 트렁크와 실내 사이의 폭'],
  sillAboveGround: ['턱 높이 (땅에서)', 300, 1100, '땅에서 턱 윗면까지'],
};
// 픽업은 지붕이 없고 뒷좌석과 이어지지 않아 여섯 치수만 쓴다. 항목 이름은 그대로 두고 뜻만 적재함에 맞춘다
const BED = {
  openingWidth: ['뒷문 입구 폭', 900, 1700, '뒷문을 열고 입구에서 가장 좁은 좌우 폭'],
  floorWidth: ['바퀴집 사이 폭', 700, 1600, '적재함 바닥에서 양쪽 바퀴집 사이 가장 좁은 폭'],
  ceilingHeight: ['적재함 깊이', 280, 900, '적재함 바닥에서 옆벽 윗면까지'],
  lengthUp: ['적재함 길이 (뒷문 닫음)', 900, 2700, '적재함 바닥에서 앞벽부터 닫은 뒷문 안쪽까지'],
  lengthFolded: ['적재함 길이 (뒷문 엶)', 1200, 3500, '앞벽부터 눕힌 뒷문의 끝까지'],
  sillAboveGround: ['적재함 바닥 높이 (땅에서)', 400, 1300, '땅에서 적재함 바닥 뒤쪽 끝까지'],
};
const dimsOf = type => BODY[type] && BODY[type].bed ? BED : DIMS;
// 접은 2열이 바닥보다 많이 높다고 자료에 있지만 높이는 적혀 있지 않은 차. 차급 기본 단차는 너무 낮아 실제보다 잘 실린다고 나오므로, 상식 범위에서 가장 높은 단차로 계산한다
const HIGH_STEP = {
  'kia-pv5-passenger': 'https://assets.adac.de/image/upload/Autodatenbank/Autotest/AT6611-kia-pv5-passenger-712-kwh-elite/kia-pv5-passenger-712-kwh-elite.pdf',
};
const SOURCES = ['official', 'measured', 'user', 'estimated'];
const est = (value, tol) => ({ value: Math.round(value), tol, source: 'estimated' });

function complete(rec, overrides) {
  const b = BODY[rec.bodyType] || BODY.suv, k = Object.assign({}, rec.dims, overrides), get = (n, v, t) => k[n] || est(v, t);
  if (b.bed) {
    const w = get('floorWidth', b.w, 60), h = get('ceilingHeight', b.h, 50), up = get('lengthUp', b.d, 80), D = { openingWidth: get('openingWidth', b.openW(w.value), 80), floorWidth: w, ceilingHeight: h, lengthUp: up, lengthFolded: get('lengthFolded', up.value + b.fold, b.foldTol), sillAboveGround: get('sillAboveGround', b.ground, 60) };
    // seatModes의 up은 뒷문을 닫은 때, folded는 연 때다
    return { id: rec.id, maker: rec.maker, model: rec.model, generation: rec.generation || '', bodyType: rec.bodyType, bed: true, foldType: 'full', origin: rec.origin || 'built-in', aliases: rec.aliases || [], note: rec.note || '', body: bodySize(rec), look: rec.look || {}, dims: D, seatModes: [{ id: 'up', floorLength: up }, { id: 'folded', floorLength: D.lengthFolded }] };
  }
  const high = !!HIGH_STEP[rec.id], step = get('stepHeight', high ? DIMS.stepHeight[2] : b.step, 20), lift = high ? Math.max(0, step.value - b.step) : 0; // lift: 단차가 높은 만큼 그 위의 높이가 준다
  const w = get('floorWidth', b.w, 60), h = get('ceilingHeight', b.h, 50), up = get('lengthUp', b.d, 80);
  const D = {
    floorWidth: w, ceilingHeight: h, lengthUp: up,
    openingWidth: get('openingWidth', b.openW(w.value), 50), openingHeight: get('openingHeight', b.openH(h.value), 50),
    sillAboveFloor: get('sillAboveFloor', b.sill, 30), sillAboveGround: get('sillAboveGround', b.ground, 50), rake: get('rake', b.rake, 60),
    lengthFolded: get('lengthFolded', up.value + b.fold, b.foldTol), stepHeight: step,
    passHeight: get('passHeight', b.passH(h.value) - lift, 40), passWidth: get('passWidth', Math.min(b.passW, w.value), 40),
  };
  return {
    id: rec.id, maker: rec.maker, model: rec.model, generation: rec.generation || '', bodyType: BODY[rec.bodyType] ? rec.bodyType : 'suv',
    foldType: rec.foldType || 'full', origin: rec.origin || 'built-in', aliases: rec.aliases || [], note: rec.note || '', body: bodySize(rec), look: rec.look || {}, dims: D,
    opening: { width: D.openingWidth, height: D.openingHeight, sillAboveFloor: D.sillAboveFloor, sillAboveGround: D.sillAboveGround, rake: D.rake },
    cabin: { floorWidth: w, wheelhouseWidth: w, ceilingHeight: h },
    seatModes: [{ id: 'up', floorLength: up }, { id: 'folded', floorLength: D.lengthFolded, stepHeight: D.stepHeight, passHeight: D.passHeight, passWidth: D.passWidth, cabinHeight: est(b.cabin - lift, 60) }],
  };
}
// 화면 모형에만 쓰는 차체 크기. 없거나 이상하면 차급 기본값
const SHELL = { sedan: [4750, 1840, 1450, 2800], hatch: [4000, 1720, 1500, 2550], suv: [4600, 1870, 1660, 2700], wagon: [4750, 1830, 1470, 2800], van: [5150, 1990, 1770, 3090], pickup: [5300, 1930, 1850, 3180] };
const SHELL_KEYS = ['length', 'width', 'height', 'wheelbase'], SHELL_RANGE = { length: [3000, 6000], width: [1400, 2200], height: [1200, 2200], wheelbase: [2000, 3700] };
function bodySize(rec) {
  const d = SHELL[rec.bodyType] || SHELL.suv, out = {};
  SHELL_KEYS.forEach((k, i) => { const b = rec.body && rec.body[k], x = b && Number(b.value); out[k] = x >= SHELL_RANGE[k][0] && x <= SHELL_RANGE[k][1] ? x : d[i]; });
  if (out.length - out.wheelbase < 900) out.wheelbase = out.length - 1500;
  return out;
}
const hasBody = k => typeof k === 'string' && Object.prototype.hasOwnProperty.call(BODY, k); // "constructor" 같은 이름이 차급으로 통하지 않게 한다
function check(o) {
  const e = [];
  if (!/^[a-z0-9-]+$/.test(o.id || '')) e.push('id는 영문 소문자, 숫자, 하이픈');
  if (!o.maker || !o.model) e.push('제조사와 모델 필요');
  if (!hasBody(o.bodyType)) e.push('bodyType');
  if (!['full', 'trim', 'ski', 'none'].includes(o.foldType)) e.push('foldType');
  for (const k in o.dims || {}) {
    const d = o.dims[k], r = dimsOf(o.bodyType)[k];
    if (!r) { e.push('모르는 치수 ' + k); continue; }
    if (!(d.value >= r[1] && d.value <= r[2])) e.push(k + ' 범위 밖');
    if (!(d.tol >= 0) || !SOURCES.includes(d.source)) e.push(k + ' 오차나 출처');
    if (d.source === 'measured' && !/^https:\/\//.test(d.url || '')) e.push(k + ' 출처 주소');
  }
  for (const k in o.body || {}) { const d = o.body[k], q = SHELL_RANGE[k]; if (!q || !d || !(d.value >= q[0] && d.value <= q[1]) || !(d.tol >= 0) || !SOURCES.includes(d.source)) e.push('body.' + k); }
  return e;
}
function checkFurniture(o) {
  const e = []; if (!/^[a-z0-9-]+$/.test(o.id || '')) e.push('id'); if (!o.name) e.push('이름');
  if (!o.brand || !o.model) e.push('브랜드와 정확한 모델명'); if (!/^https:\/\/\S+$/.test(o.url || '')) e.push('출처 주소');
  if (!Array.isArray(o.parts) || !o.parts.length || o.parts.some(p => ![p.w, p.d, p.h].every(n => n > 0 && n < 5000))) e.push('부품 치수');
  // 분해 정보: 분해할 수 있다는 근거와, 떼어 낸 부품마다의 치수
  const a = o.apart, good = x => ['official', 'measured'].includes(x), https = u => /^https:\/\/\S+$/.test(u || '');
  if (!!o.detachable !== !!a) e.push('detachable은 apart가 있을 때만 true');
  if (a) {
    if (typeof a !== 'object' || !SOURCES.includes(a.source) || !Array.isArray(a.parts) || a.parts.length > 12) return e.concat('apart 형식');
    if (good(a.source) && !https(a.url)) e.push('분해 근거의 출처 주소');
    for (const p of a.parts) {
      if (!p || !p.name || ![p.w, p.d, p.h].every(n => n > 0 && n < 5000) || !SOURCES.includes(p.source) || !(p.count === undefined || (Number.isInteger(p.count) && p.count >= 1 && p.count <= 20))) e.push('분해 부품 ' + ((p && p.name) || '이름 없음'));
      else if (good(p.source) && !https(p.url || a.url)) e.push('분해 부품 ' + p.name + ' 출처 주소');
    }
  }
  return e;
}
// 웹에서 찾은 결과를 차량 기록으로 바꾼다. 출처가 없거나 범위를 벗어난 값은 버린다.
function fromSearch(r) {
  const dims = {}, dropped = [], DIMS = dimsOf(r.bodyType);
  for (const k in DIMS) {
    const d = r.dims && r.dims[k]; if (!d || d.value == null) continue;
    if (d.source === 'estimated') { dropped.push(k); continue; }
    const v = Number(d.value), url = String(d.url || '');
    if (!(v >= DIMS[k][1] && v <= DIMS[k][2]) || !/^https:\/\/[^\s]+$/.test(url)) { dropped.push(k); continue; }
    dims[k] = { value: Math.round(v), tol: d.tol > 0 && d.tol <= 100 ? Math.round(d.tol) : 20, source: d.official === true || d.source === 'official' ? 'official' : 'measured', url };
  }
  if (dims.lengthFolded && dims.lengthUp && dims.lengthFolded.value < dims.lengthUp.value + 200) { delete dims.lengthFolded; dropped.push('lengthFolded'); }
  if (dims.openingHeight && dims.ceilingHeight && dims.openingHeight.value > dims.ceilingHeight.value + 60) { delete dims.openingHeight; dropped.push('openingHeight'); }
  const s = x => String(x || '').slice(0, 40), id = s(r.id).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return { rec: { id: id || 'car-' + Date.now().toString(36), maker: s(r.maker), model: s(r.model), generation: s(r.generation), bodyType: hasBody(r.bodyType) ? r.bodyType : 'suv',
    foldType: ['full', 'trim', 'ski', 'none'].includes(r.foldType) ? r.foldType : 'full', aliases: (Array.isArray(r.aliases) ? r.aliases : []).slice(0, 6).map(s), origin: 'auto', dims }, dropped };
}
g.CarModel = { BODY, DIMS, dimsOf, complete, check, checkFurniture, fromSearch };
})(typeof window === 'undefined' ? globalThis : window);
