// 데이터 한 건(차 또는 가구)이 저장소에 들어가도 되는지 본다. build-data.js와 worker가 함께 쓴다.
// 치수의 범위와 형식은 carmodel.js가 맡고, 여기서는 중복, 출처, 개인정보, 모르는 항목을 본다.
(function (g) {
const FIELDS = {
  vehicles: ['id', 'maker', 'model', 'generation', 'bodyType', 'foldType', 'aliases', 'note', 'dims', 'body', 'look'],
  furniture: ['id', 'name', 'brand', 'model', 'aliases', 'url', 'source', 'keepUpright', 'detachable', 'parts', 'apart', 'shape'],
};
// 3D 모양에만 쓰는 값. 판정에는 쓰지 않는다. 숫자는 [최소, 최대]다
const LOOK = { front: ['slim', 'bar', 'round', 'vertical'], grille: ['none', 'slot', 'wide', 'crest', 'kidney'], rear: ['wide', 'bar', 'c', 'tall'], roof: ['glass'], box: [true], clad: [true], fastback: [true], cowl: [0.8, 1.6], wheel: [0.25, 0.45] };
const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9가-힣]/g, '');
// 괄호 안의 연식은 적는 사람마다 달라서 빼고 비교한다
const nameKey = (kind, o) => kind === 'vehicles' ? [o.maker, o.model, String(o.generation || '').replace(/\(.*?\)/g, '')].map(norm).join('|') : [o.brand, o.model || o.name].map(norm).join('|');
const PRIVATE = /(^|\.)(daangn\.com|karrotmarket\.com|bunjang\.co\.kr|joongna\.com)$/;

function badUrl(u) {
  if (typeof u !== 'string') return '주소 형식이 아님';
  let x; try { x = new URL(u); } catch (e) { return '주소 형식이 아님'; }
  if (x.protocol !== 'https:' || /[\s<>"'`|\\]/.test(u) || x.username || u.length > 500) return 'https 주소가 아님';
  if (PRIVATE.test(x.hostname.replace(/\.$/, ''))) return '중고 거래 글 주소는 넣지 않음'; // 끝에 점을 붙여도 같은 사이트다
  return '';
}
const badText = (s, max) => typeof s !== 'string' || s.length > max || /[<>`|\\\[\]@#*\n\r]|:\/\/|www\./i.test(s); // 이름 칸에 주소를 적으면 PR에서 링크가 된다
// 이메일, 개인 전화번호, 로그인 표가 든 주소
const PERSONAL = /[\w.+-]+(?:@|%40)[\w-]+\.[a-z]|(?<![\d.])(?:\(?0\d{1,3}\)?|\+?82[\s-]?\d{1,2})[\s.)-]{1,3}\d{3,4}[\s.-]{1,3}\d{4}(?!\d)|(?<!\d)01\d{8,9}(?!\d)|[?&](?:token|session|sid|user|userid|member|email|key|auth)[\w-]*=/i;
const personal = o => PERSONAL.test(typeof o === 'string' ? o : JSON.stringify(o));

// others: 같은 종류의 다른 기록들. 같은 id는 수정으로 보고 중복에서 뺀다.
function check(kind, o, others) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return ['객체가 아님'];
  const e = [], text = (k, max) => { if (o[k] !== undefined && badText(o[k], max)) e.push(k + ': 너무 길거나 쓸 수 없는 글자가 있음'); };
  for (const k in o) if (!FIELDS[kind].includes(k)) e.push('모르는 항목 ' + k);
  text('id', 60); text('model', 60);
  if (o.aliases !== undefined && (!Array.isArray(o.aliases) || o.aliases.length > 10 || o.aliases.some(a => badText(a, 40)))) e.push('aliases');
  if (kind === 'vehicles') {
    text('maker', 40); text('generation', 40); text('note', 200);
    const dims = o.dims;
    if (!dims || typeof dims !== 'object' || !Object.keys(dims).length) return e.concat('치수가 하나도 없음');
    if (Object.values(dims).some(d => !d || typeof d !== 'object')) return e.concat('빈 치수는 null로 두지 말고 항목을 뺄 것');
    e.push(...CarModel.check(o));
    for (const k in dims) {
      const d = dims[k], why = d.url === undefined ? '' : badUrl(d.url);
      if (why) e.push(k + ' ' + why);
      if (d.source === 'official' && !d.url) e.push(k + ' 출처 주소');
    }
    for (const k in o.body || {}) { const why = o.body[k] && o.body[k].url !== undefined ? badUrl(o.body[k].url) : ''; if (why) e.push(`body.${k} ${why}`); }
    if (o.look !== undefined) { if (!o.look || typeof o.look !== 'object' || Array.isArray(o.look)) e.push('look'); else for (const k in o.look) { const l = Object.prototype.hasOwnProperty.call(LOOK, k) && LOOK[k], v = o.look[k]; if (!l || !(typeof l[0] === 'number' ? typeof v === 'number' && v >= l[0] && v <= l[1] : l.includes(v))) e.push('look.' + k); } }
    const v = k => dims[k] && dims[k].value;
    if (v('lengthFolded') < v('lengthUp') + 200) e.push('lengthFolded가 lengthUp보다 200mm 이상 길지 않음');
    if (v('openingHeight') > v('ceilingHeight') + 60) e.push('openingHeight가 ceilingHeight보다 큼 (RiDC 값이면 턱 높이를 뺐는지 확인)');
  } else {
    text('name', 60); text('brand', 40);
    const all = [o.parts, ...(o.apart ? [o.apart.parts] : [])]; if (all.some(l => !Array.isArray(l) || l.some(p => !p || typeof p !== 'object'))) return e.concat('부품 목록 형식');
    if (all.flat().some(p => [p.w, p.d, p.h].some(n => !Number.isFinite(n)))) e.push('부품 치수는 숫자로만');
    const names = o.parts.map(p => p.name || '전체'); if (new Set(names).size < names.length || names.some(n => /^\s*분해/.test(n))) e.push('parts의 이름이 겹치거나 "분해"로 시작함'); // 증적 표에서 줄을 가리는 이름이라 하나뿐이어야 한다
    e.push(...CarModel.checkFurniture(o));
    if (Array.isArray(o.parts) && (o.parts.length > 8 || o.parts.some(p => !p || badText(p.name || '', 20)))) e.push('부품 이름이나 개수');
    const why = badUrl(o.url || ''); if (why) e.push('url ' + why);
    if (o.shape !== undefined) e.push(...Shape.check(o.shape));
    const a = o.apart;
    if (a && typeof a === 'object' && Array.isArray(a.parts)) { // 저장소에는 자료에서 본 분해 정보만 받는다. 추정과 직접 잰 값은 화면에서만 쓴다
      const only = (x, keys, at) => { for (const k in x) if (!keys.includes(k)) e.push(`모르는 항목 ${at}.${k}`); }, seen = s => ['official', 'measured'].includes(s), list = a.parts.filter(p => p && typeof p === 'object');
      only(a, ['source', 'url', 'tools', 'parts'], 'apart'); if (!seen(a.source)) e.push('apart: 분해할 수 있다는 근거를 자료에서 본 것만');
      if (a.tools !== undefined && (badText(a.tools, 40) || !/^(?:[가-힣a-zA-Z0-9 ,()/+-]|\d\.\d)+$/.test(a.tools) || /\d{3}/.test(a.tools))) e.push('apart.tools에는 공구 이름만(한글, 영문, 짧은 숫자, 쉼표, 괄호, 빗금)');
      const bad = badUrl(a.url || ''); if (bad) e.push('apart.url ' + bad);
      for (const p of list) { only(p, ['name', 'w', 'd', 'h', 'count', 'source', 'url'], 'apart.parts'); if (badText(p.name, 20)) e.push('분해 부품 이름'); if (!seen(p.source)) e.push(`분해 부품 ${p.name}: 자료에서 본 치수만`); if (p.url !== undefined && badUrl(p.url)) e.push(`분해 부품 ${p.name} ${badUrl(p.url)}`); }
      if (new Set(list.map(p => p.name)).size < list.length) e.push('분해 부품 이름이 겹침');
    }
  }
  const twin = (others || []).find(x => x.id !== o.id && nameKey(kind, x) === nameKey(kind, o));
  if (twin) e.push(`이미 있음: ${twin.id} (이 id로 수정할 것)`);
  return e;
}
// RiDC는 동의 없는 복제를 약관으로 금지한다. 저장소에 값이 남아 있어도 사이트와 연결 서버로는 내보내지 않는다. 빠진 자리는 추정이 된다
function publishable(vehicles) {
  const keep = o => o && Object.fromEntries(Object.entries(o).filter(([, d]) => !/ridc\.org\.uk/i.test(JSON.stringify(d))));
  const out = vehicles.map(v => ({ ...v, dims: keep(v.dims), ...(v.body && { body: keep(v.body) }) }));
  if (/ridc\.org\.uk/i.test(JSON.stringify(out))) throw new Error('RiDC 출처가 치수 밖의 항목에 남아 있음');
  return out;
}
function find(list, q) {
  const words = String(q).split(/\s+/).map(norm).filter(Boolean); if (!words.length) return [];
  return list.filter(o => { const hay = [o.id, o.maker, o.model, o.generation, o.name, o.brand, ...(o.aliases || [])].map(norm).join(' ') + ' ' + norm((o.maker || o.brand || '') + (o.model || o.name || '')); return words.every(w => hay.includes(w)); });
}
// 증적 표에 적는 부품 크기. 같은 부품이 여럿이면 개수를 붙인다
const sizeOf = p => `${p.w}×${p.d}×${p.h}` + (p.count > 1 ? ` ×${p.count}` : '');
g.Items = { personal, sizeOf, check, badUrl, find, nameKey, publishable };
})(typeof window === 'undefined' ? globalThis : window);
