// 차량 선택 화면: 등록된 세대와 연식만 이용하고 모르는 연식은 추정하지 않는다.
(function (g) {
const norm = s => String(s || '').toLowerCase().replace(/[\s·\-()]/g, '');
const maker = c => c.maker || '제조사 미등록';
function range(generation) {
  const m = String(generation || '').match(/\b(19\d{2}|20\d{2})\s*[~～–-]\s*(19\d{2}|20\d{2})?/);
  return m ? [+m[1], m[2] ? +m[2] : Infinity] : null;
}
function matches(c, q) {
  const names = norm([c.maker, c.model, c.generation, ...(c.aliases || [])].filter(Boolean).join('|')), r = range(c.generation);
  return q.trim().split(/\s+/).every(w => {
    const y = w.match(/^(19\d{2}|20\d{2})(?:년식|년)?$/);
    if (y) return r ? +y[1] >= r[0] && +y[1] <= Math.min(r[1], new Date().getFullYear() + 1) : names.includes(y[1]);
    return names.includes(norm(w));
  });
}
const unique = a => [...new Set(a)];
const models = (cars, m) => unique(cars.filter(c => maker(c) === m).map(c => c.model));
const generations = (cars, m, n) => cars.filter(c => maker(c) === m && c.model === n).sort((a, b) => (range(b.generation)?.[0] || 0) - (range(a.generation)?.[0] || 0) || String(a.generation).localeCompare(String(b.generation), 'ko', { numeric: true }));
g.CarPicker = { maker, range, matches, makers: cars => unique(cars.map(maker)), models, generations };
})(globalThis);
