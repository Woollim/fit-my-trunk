// 차량 선택 화면: 등록된 세대와 연식만 이용하고 모르는 연식은 추정하지 않는다.
(function (g) {
const norm = s => String(s || '').toLowerCase().replace(/[\s·\-()]/g, '');
// 흔히 다르게 적는 이름을 목록의 이름으로 바꾼다. MAKER는 차만 찾는 칸에서만 쓴다("삼성 냉장고"를 르노로 읽지 않게)
const MODEL = [[/그[랜렌]\s*[져저]/g, '그랜저'], [/산타페/g, '싼타페'], [/투산/g, '투싼'], [/소나타/g, '쏘나타'], [/[소쏘][렌랜]토/g, '쏘렌토'], [/[펠팰]리세이[드트]/g, '팰리세이드'], [/아반[테떼]/g, '아반떼'], [/케이\s*(?=[3-9](?!\d))/g, 'K'], [/모델\s*와이/g, '모델Y'], [/모델\s*(?:쓰리|삼)(?![가-힣])/g, '모델3'], [/모델\s*에스/g, '모델S'], [/모델\s*엑스/g, '모델X'], [/이브이\s*(?=\d)/g, 'EV']];
const MAKER = [[/현대(?:자동)?차/g, '현대'], [/기아(?:자동)?차/g, '기아'], [/르노\s*삼성|삼성/g, '르노코리아'], [/메르세데스(?:\s*-?\s*벤츠)?/g, '벤츠'], [/비엠(?:더블유|떠블유)?/g, 'BMW'], [/도요타/g, '토요타'], [/폴크스바겐/g, '폭스바겐']];
const swap = (s, list) => list.reduce((t, [a, b]) => t.replace(a, b), String(s || ''));
const spell = s => swap(s, MODEL);
const maker = c => c.maker || '제조사 미등록';
function range(generation) {
  const m = String(generation || '').match(/\b(19\d{2}|20\d{2})\s*[~～–-]\s*(19\d{2}|20\d{2})?/);
  return m ? [+m[1], m[2] ? +m[2] : Infinity] : null;
}
function matches(c, q) {
  const raw = spell([c.maker, c.model, c.generation, ...(c.aliases || [])].filter(Boolean).join('|')), names = norm(raw), r = range(c.generation);
  return swap(spell(q), MAKER).replace(/(\d)\s+(?=년)/g, '$1').trim().split(/\s+/).every(w => {
    const m = w.match(/^(?:(19\d{2}|20\d{2})(?:년식|년형|년)?|(\d{2})(?:년식|년형|년|식))$/), y = m && (m[1] ? +m[1] : 2000 + +m[2]); // 2022, 2022년식, 22년형
    if (y) return r ? y >= r[0] && y <= Math.min(r[1], new Date().getFullYear() + 1) : names.includes(String(y));
    if (/^[a-z]$/i.test(w)) return raw.toLowerCase().split(/[\s|·()]+/).some(t => t.startsWith(w.toLowerCase())); // "쏘렌토 R"의 R이 sorento 안의 글자와 맞지 않게 한다
    return names.includes(norm(w));
  });
}
const unique = a => [...new Set(a)];
const models = (cars, m) => unique(cars.filter(c => maker(c) === m).map(c => c.model));
const generations = (cars, m, n) => cars.filter(c => maker(c) === m && c.model === n).sort((a, b) => (range(b.generation)?.[0] || 0) - (range(a.generation)?.[0] || 0) || String(a.generation).localeCompare(String(b.generation), 'ko', { numeric: true }));
// 같은 차가 목록에 있으면 그 기록. 세대 이름은 적는 사람마다 달라 시작 연도로 견주고, 연식을 모르면 같은 차로 본다.
// 수입차는 국내 연식으로 보여 주므로 생산을 시작한 해(CarYears)와도 견준다
function twin(cars, c) {
  const name = s => norm(spell(s)), r = range(c.generation);
  return cars.find(x => norm(x.maker) === norm(c.maker) && [x.model, ...String(x.model).split('·')].some(n => name(n) === name(c.model)) && (() => { const t = range(x.generation), made = g.CarYears?.years.get(x.id)?.made; return r && t ? [t[0], made].some(y => Math.abs(r[0] - y) <= 1) : true; })());
}
g.CarPicker = { twin, spell, maker, range, matches, makers: cars => unique(cars.map(maker)), models, generations };
})(globalThis);
