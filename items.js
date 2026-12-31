// 데이터 한 건(차 또는 가구)이 저장소에 들어가도 되는지 본다. build-data.js와 worker가 함께 쓴다.
// 치수의 범위와 형식은 carmodel.js가 맡고, 여기서는 중복, 출처, 개인정보, 모르는 항목을 본다.
(function (g) {
const FIELDS = {
  vehicles: ['id', 'maker', 'model', 'generation', 'bodyType', 'foldType', 'aliases', 'note', 'dims'],
  furniture: ['id', 'name', 'brand', 'model', 'aliases', 'url', 'source', 'keepUpright', 'detachable', 'parts'],
};
const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9가-힣]/g, '');
// 괄호 안의 연식은 적는 사람마다 달라서 빼고 비교한다
const nameKey = (kind, o) => kind === 'vehicles' ? [o.maker, o.model, String(o.generation || '').replace(/\(.*?\)/g, '')].map(norm).join('|') : [o.brand, o.model || o.name].map(norm).join('|');
const PRIVATE = /(^|\.)(daangn\.com|karrotmarket\.com|bunjang\.co\.kr|joongna\.com)$/;

function badUrl(u) {
  let x; try { x = new URL(u); } catch (e) { return '주소 형식이 아님'; }
  if (x.protocol !== 'https:' || /[\s<>"'`|\\]/.test(u) || x.username || u.length > 500) return 'https 주소가 아님';
  if (PRIVATE.test(x.hostname)) return '중고 거래 글 주소는 넣지 않음';
  return '';
}
const badText = (s, max) => typeof s !== 'string' || s.length > max || /[<>`|\\\[\]@#*\n\r]/.test(s);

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
    const v = k => dims[k] && dims[k].value;
    if (v('lengthFolded') < v('lengthUp') + 200) e.push('lengthFolded가 lengthUp보다 200mm 이상 길지 않음');
    if (v('openingHeight') > v('ceilingHeight') + 60) e.push('openingHeight가 ceilingHeight보다 큼 (RiDC 값이면 턱 높이를 뺐는지 확인)');
  } else {
    text('name', 60); text('brand', 40);
    e.push(...CarModel.checkFurniture(o));
    if (Array.isArray(o.parts) && (o.parts.length > 8 || o.parts.some(p => !p || badText(p.name || '', 20)))) e.push('부품 이름이나 개수');
    if (o.source !== 'example') { // 예시 가구 말고는 시판 제품만 받는다
      if (!o.brand) e.push('브랜드');
      if (!o.model) e.push('정확한 모델명(model)');
      const why = badUrl(o.url || ''); if (why) e.push('url ' + why);
    }
  }
  const twin = (others || []).find(x => x.id !== o.id && nameKey(kind, x) === nameKey(kind, o));
  if (twin) e.push(`이미 있음: ${twin.id} (이 id로 수정할 것)`);
  return e;
}
function find(list, q) {
  const words = String(q).split(/\s+/).map(norm).filter(Boolean); if (!words.length) return [];
  return list.filter(o => { const hay = [o.id, o.maker, o.model, o.generation, o.name, o.brand, ...(o.aliases || [])].map(norm).join(' ') + ' ' + norm((o.maker || o.brand || '') + (o.model || o.name || '')); return words.every(w => hay.includes(w)); });
}
g.Items = { check, badUrl, find, nameKey };
})(typeof window === 'undefined' ? globalThis : window);
