// 적은 글에서 목록의 차와 가구를 찾는 규칙. 다른 제품으로 잘못 잡는 것을 특히 본다
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
const ctx = { CarModel: require('../carmodel.js') }; ctx.window = ctx; vm.runInNewContext(read('finder.js'), ctx);
const cars = JSON.parse(read('data/vehicles.json')), furniture = JSON.parse(read('data/furniture.json'));
const find = (q, list = furniture) => { const r = ctx.Finder.split(q, cars, list); return r.furn && r.furn.id; };

test('종류 이름과 띄어쓰기가 달라도 찾는다', () => {
  for (const [q, id] of [
    ['모델 Y에 헴네스 tv장', 'ikea-hemnes-tv-148'], ['헴네스tv장 148 쏘렌토', 'ikea-hemnes-tv-148'], ['헴네스 티비장이랑 카니발', 'ikea-hemnes-tv-148'], ['이케아 헴네스 거실장', 'ikea-hemnes-tv-148'], ['헴네스 화이트 tv 장식장', 'ikea-hemnes-tv-148'],
    ['쏘렌토에 이케아 말름 6칸 서랍장', 'ikea-malm-chest-6'], ['말름서랍장6칸 k5', 'ikea-malm-chest-6'], ['6칸 말름 서랍장', 'ikea-malm-chest-6'], ['말름 화이트 4칸 서랍장', 'ikea-malm-chest-4'],
    ['빌리책장 80×202', 'ikea-billy-80x28x202'], ['칼락스 책장 2x4', 'ikea-kallax-2x4'], ['칼락스선반 8칸', 'ikea-kallax-2x4'], ['라크 사이드테이블', 'ikea-lack-side-55'], ['라크 티비장 160', 'ikea-lack-tv-160'], ['미케책상 105', 'ikea-micke-desk-105'], ['포엥의자', 'ikea-poang-armchair'],
    ['EV6에 헴네스 tv장 1개 3만원', 'ikea-hemnes-tv-148'], ['쏘렌토 2022년식에 헴네스 tv장', 'ikea-hemnes-tv-148'], ['씨라이언7에 말름 6칸 서랍장', 'ikea-malm-chest-6'], ['데스커 DSAD112M 책상', 'desker-dsad112m']]) assert.equal(find(q), id, q);
});
test('크기나 종류가 다르면 목록의 가구로 대신하지 않는다', () => {
  for (const q of ['헴네스 tv장 183', '헴네스183 tv장', '헴네스 tv장183', '헴네스 tv 183cm', '헴네스 서랍장', '헴네스 책장', '헴네스', '빌리 책장', '빌리 책장 40', '칼락스 책장', '칼락스 2x2', '말름 6칸 서랍장 160', '말름 서랍장', '말름 침대', '말름 3칸 서랍장', '라크 테이블', '라크 tv장', '라크 티비장 90', '포엥 흔들의자', '포엥 발받침', '미케 책상 73', '한샘 tv장', 'tv장', '6칸 서랍장', '한샘 6칸 서랍장', '헴네스 유리장식장']) assert.equal(find(q), null, q);
});
test('AI가 찾아 둔 넓은 별칭도 다른 크기에는 쓰지 않는다', () => {
  const mine = [{ ...furniture.find(f => f.id === 'ikea-billy-80x28x202'), aliases: ['이케아 빌리 책장', '빌리 책장'] }];
  assert.equal(find('빌리 책장', mine), 'ikea-billy-80x28x202'); assert.equal(find('빌리책장 80', mine), 'ikea-billy-80x28x202'); assert.equal(find('빌리 책장 40', mine), null); assert.equal(find('빌리 책장 106', mine), null);
});
test('목록의 모든 별칭은 자기 가구를 찾는다', () => { for (const f of furniture) for (const a of f.aliases) for (const q of [a, a.replace(/ /g, ''), '쏘렌토에 ' + a]) assert.equal(find(q), f.id, q); });
test('찾은 가구의 말은 차 이름으로 남지 않는다', () => {
  for (const [q, car, rest] of [['헴네스 tv장', 0, ''], ['헴네스tv장에', 0, ''], ['모델 Y에 헴네스 tv장', 1, ''], ['포엥의자', 0, ''], ['말름서랍장6칸 화이트', 0, '']]) { const r = ctx.Finder.split(q, cars, furniture); assert.equal(r.cars.length > 0, !!car, q); assert.equal(r.rest, rest, q); }
});
