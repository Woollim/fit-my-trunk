// 국내 차종과 지원 여부를 판매량순 표로 만든다: node tools/vehicle-list.js → docs/vehicles.md
// 지원하는 차는 data/vehicles와 caryears.js에서 읽고, 판매량은 carsales.js, 아직 없는 차는 vehicle-list.txt에서 읽는다.
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
require('../js/core/carmodel.js'); require('../js/core/items.js'); require('../js/cars/caryears.js'); require('../js/cars/carpicker.js'); require('../js/cars/carsales.js');
const DOMESTIC = ['현대', '기아', '제네시스', 'KGM', '쉐보레', '르노코리아'], { SAME } = CarSales;
const TOTAL = Object.keys(CarModel.DIMS).length, start = g => (CarPicker.range(g) || [0])[0];

function parse(text) {
  const out = {}; let now;
  for (const l of text.split('\n').map(l => l.trim())) { const m = l.match(/^\[(.+?)\]/); if (m) now = out[m[1]] = []; else if (now && l && !l.startsWith('#')) now.push(l.split('|').map(s => s.trim())); }
  return out;
}
function build(records, text) {
  const list = parse(text), sales = new Map([...CarSales.now].map(([k, r]) => [k, r[1]])), past = CarSales.peak, pickup = new Set(list['픽업'].map(r => r[0]));
  const rows = CarYears.apply(Items.publishable(records)).map(c => {
    const n = Object.values(c.dims).filter(d => d.source !== 'estimated').length;
    return { maker: c.maker, model: SAME[c.model] || c.model, name: c.generation || '', ok: true, n, of: Object.keys(CarModel.dimsOf(c.bodyType)).length };
  });
  // 국내 판매 기간으로 바꾼 차도 알아보게 기록에 적힌 생산 연식까지 견준다
  const known = [...rows, ...records.map(c => ({ maker: c.maker, model: SAME[c.model] || c.model, name: c.generation || '' }))];
  for (const [maker, model, gens] of list['없는 차']) for (const name of (gens || '').split(';').map(s => s.trim())) {
    // 그사이 등록된 차는 "없는 차"에 남아 있어도 지원하는 쪽을 쓴다. 승합과 밴처럼 같은 해에 나온 다른 차는 이름으로 가린다
    if (known.some(k => k.maker === maker && k.model === model && Math.abs(start(k.name) - start(name)) <= 1 && !/승합/.test(name))) continue;
    rows.push({ maker, model, name, ok: false, n: 0 });
  }
  const groups = new Map(); for (const r of rows) { const k = r.maker + '|' + r.model; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); }
  const num = s => s ? +s.replace(/\D/g, '') : 0;
  const all = [...groups.values()].map(g => ({ maker: g[0].maker, model: g[0].model, sold: sales.get(g[0].model), past: past.get(g[0].model), gens: g.sort((a, b) => start(b.name) - start(a.name)) }));
  const by = f => (a, b) => f(b) - f(a) || a.maker.localeCompare(b.maker, 'ko') || a.model.localeCompare(b.model, 'ko', { numeric: true });
  const home = g => DOMESTIC.includes(g.maker);
  return { rows, pickup, sales, past, now: all.filter(g => g.sold).sort(by(g => num(g.sold))), old: all.filter(g => !g.sold && home(g)).sort(by(g => num(g.past && g.past[1]))), rest: all.filter(g => !g.sold && !home(g)).sort(by(() => 0)) };
}
function page(t) {
  const comma = s => s.replace(/\d+/, n => (+n).toLocaleString('en-US'));
  const line = (g, r, cells) => `| ${[...cells, g.maker, g.model, r.name.replace(/^\((.*)\)$/, '$1').replace(/~/g, '\\~') || '확인 못 함', r.ok ? '✅' : '❌', r.ok ? (r.n ? `출처 있음 ${r.n}/${r.of}` : '추정치') : t.pickup.has(g.model) ? '픽업' : ''].join(' | ')} |`;
  const body = (gs, first) => gs.flatMap((g, i) => g.gens.map((r, j) => line(g, r, first(g, i, j)))).join('\n');
  const count = f => t.rows.filter(f).length, yes = count(r => r.ok), real = count(r => r.n);
  return `<!-- node tools/vehicle-list.js가 만드는 파일이다. 직접 고치지 않는다. -->
# 차종별 지원 여부

국내에서 팔렸거나 팔리는 승용차를 판매량순으로 적고, 내차에실릴까에서 고를 수 있는지 표시한다.

| | 세대 수 |
| --- | --- |
| 적은 차 전체 | ${t.rows.length} |
| ✅ 지원 | ${yes} |
| ✅ 가운데 출처 있는 트렁크 치수가 있는 차 | ${real} |
| ✅ 가운데 모두 추정치인 차 | ${yes - real} |
| ❌ 아직 없음 | ${t.rows.length - yes} |

## 읽는 법

- **출처 있음 4/${TOTAL}**: 계산에 쓰는 트렁크 치수 ${TOTAL}가지 가운데 4가지는 출처가 있는 값이고, 나머지는 추정치다.
- **추정치**: 이 차의 치수 자료를 찾지 못해 모두 같은 차급의 평균으로 계산한다.
- **픽업**: 적재함으로 계산한다. 쓰는 치수는 ${Object.keys(CarModel.dimsOf('pickup')).length}가지다.
- 순서는 모델의 판매량을 따르고, 같은 모델 안에서는 최신 세대가 먼저다. 지난 세대까지 나눈 판매량 자료는 찾지 못했다.
- 2010년 이후에 나온 차를 중심으로 적었다. 화물차와 버스는 뺐다. 빠진 차가 있을 수 있다.
- 지원하는 수입차의 연식은 대부분 국내 판매 기간이다. 아직 없는 차의 연식은 대부분 생산 기간이라 국내와 다를 수 있다.

## 2026년에 팔린 차

판매는 2026년 1~8월 국내 대수다[1]. 코나, 레이, 스타리아처럼 전기차가 같은 이름이면 합쳤다. "+"는 일부 달의 값이 없다는 뜻으로, 실제와 같거나 더 많다.

| 순위 | 판매 | 제조사 | 모델 | 세대 (연식) | 지원 | 트렁크 치수 |
| --- | --- | --- | --- | --- | --- | --- |
${body(t.now, (g, i, j) => j ? ['', ''] : [i + 1, comma(g.sold)])}

## 2026년 판매표에 없는 국산차

대부분 지금은 팔지 않는 차다. 판매는 확인한 해 가운데 가장 많이 팔린 해의 대수다. 차마다 해와 자료가 달라 순서는 참고만 한다. 빈칸은 확인하지 못했다.

| 판매 (해) | 제조사 | 모델 | 세대 (연식) | 지원 | 트렁크 치수 |
| --- | --- | --- | --- | --- | --- |
${body(t.old, (g, i, j) => [j || !g.past ? '' : `${comma(g.past[1])} (${g.past[2]})[${{ 가: 2, 나: 3, 다: 4 }[g.past[3]]}]`])}

## 그 밖의 수입차

판매량을 확인하지 못해 제조사 이름순으로 적었다.

| 제조사 | 모델 | 세대 (연식) | 지원 | 트렁크 치수 |
| --- | --- | --- | --- | --- |
${body(t.rest, () => [])}

## 출처

1. 월별 판매표(다나와자동차 공개분을 모은 곳): https://auto.eeye.co.kr/sales . 1~7월은 130위까지, 8월은 전체를 더했다.
2. 2012년 국산차: https://www.top-rider.com/article/view/trd201301030008
3. 2016년 국산차: https://biz.newdaily.co.kr/site/data/html/2017/01/02/2017010210157.html
4. 그 밖의 해: 영어 위키백과의 모델별 문서에 있는 한국 판매표

지원하는 차의 연식 출처는 [caryears.js](../js/cars/caryears.js), 치수 출처는 [data/vehicles](../data/vehicles)의 차마다 있다. 아직 없는 차의 연식은 영어 위키백과의 모델별 문서를 참고했다.
`;
}
module.exports = { build, page, parse };
if (require.main === module) {
  const dir = path.join(root, 'data/vehicles'), records = fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort().map(f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
  const t = build(records, fs.readFileSync(path.join(__dirname, 'vehicle-list.txt'), 'utf8'));
  for (const m of [...t.sales.keys(), ...t.past.keys(), ...t.pickup]) if (!t.rows.some(r => r.model === m)) console.warn('표에 없는 모델: ' + m);
  fs.writeFileSync(path.join(root, 'docs/vehicles.md'), page(t));
  console.log(`docs/vehicles.md: ${t.rows.length}개, 지원 ${t.rows.filter(r => r.ok).length}개`);
}
