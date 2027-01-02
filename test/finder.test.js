// 적은 글에서 목록의 차와 가구를 찾는 규칙. 다른 제품으로 잘못 잡는 것을 특히 본다
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
const ctx = { CarModel: require('../js/core/carmodel.js') }; ctx.window = ctx; vm.runInNewContext(read('js/app/finder.js'), ctx);
const cars = JSON.parse(read('data/vehicles.json')), furniture = JSON.parse(read('data/furniture.json'));
const find = (q, list = furniture) => { const r = ctx.Finder.split(q, cars, list); return r.furn && r.furn.id; };

test('종류 이름과 띄어쓰기가 달라도 찾는다', () => {
  for (const [q, id] of [
    ['모델 Y에 헴네스 tv장', 'ikea-hemnes-tv-148'], ['헴네스tv장 148 쏘렌토', 'ikea-hemnes-tv-148'], ['헴네스 티비장이랑 카니발', 'ikea-hemnes-tv-148'], ['이케아 헴네스 거실장', 'ikea-hemnes-tv-148'], ['헴네스 화이트 tv 장식장', 'ikea-hemnes-tv-148'],
    ['쏘렌토에 이케아 말름 6칸 서랍장', 'ikea-malm-chest-6'], ['말름서랍장6칸 k5', 'ikea-malm-chest-6'], ['6칸 말름 서랍장', 'ikea-malm-chest-6'], ['말름 화이트 4칸 서랍장', 'ikea-malm-chest-4'],
    ['빌리책장 80×202', 'ikea-billy-80x28x202'], ['칼락스 책장 2x4', 'ikea-kallax-2x4'], ['칼락스선반 8칸', 'ikea-kallax-2x4'], ['라크 사이드테이블', 'ikea-lack-side-55'], ['라크 티비장 160', 'ikea-lack-tv-160'], ['미케책상 105', 'ikea-micke-desk-105'], ['포엥의자', 'ikea-poang-armchair'],
    ['EV6에 헴네스 tv장 1개 3만원', 'ikea-hemnes-tv-148'], ['쏘렌토 2022년식에 헴네스 tv장', 'ikea-hemnes-tv-148'], ['씨라이언7에 말름 6칸 서랍장', 'ikea-malm-chest-6'], ['데스커 DSAD112M 책상', 'desker-dsad112m']]) assert.equal(find(q), id, q);
});
test('차 이름의 수, 가격, 딸린 물건은 크기나 종류로 보지 않는다', () => {
  for (const x of ['카니발 9인승에', '쏘렌토 5인승', '카니발 4세대에', '그랜저 2.5', 'k5 1.6 터보', '쏘렌토 22', '캐스퍼 1세대', 'bmw 520d에', 'bmw 320i', '벤츠 e 220', '렉서스 rx 350에', '푸조 3008에', '아이오닉 7에', '폴스타 4에', '르노 5에', '포터 1톤', '50,000원', '50000', '24.5.1 구입']) for (const q of [x + ' 말름 6칸 서랍장', '말름 6칸 서랍장 ' + x]) assert.equal(find(q), 'ikea-malm-chest-6', q);
  for (const [q, id] of [['헴네스 tv 65인치', 'ikea-hemnes-tv-148'], ['라크 tv 160 55인치', 'ikea-lack-tv-160'], ['데스커 책상 dsad112m 6인용', 'desker-dsad112m'], ['미케 책상 105 서랍 포함', 'ikea-micke-desk-105'], ['칼락스 2x4 서랍 2개', 'ikea-kallax-2x4'], ['포엥 의자 발받침 포함', 'ikea-poang-armchair'], ['빌리 책장 80x202 5단', 'ikea-billy-80x28x202'], ['헴네스 tv 선반', 'ikea-hemnes-tv-148'], ['hemnes tv bench', 'ikea-hemnes-tv-148']]) assert.equal(find(q), id, q);
  const mine = [{ id: 'a', name: 'T50', brand: '시디즈', model: 'T50', aliases: ['시디즈 t50'], parts: [{ w: 650, d: 600, h: 1100 }] }, { id: 'b', name: '21kg 드럼', brand: 'LG', model: 'F21', aliases: ['lg 세탁기'], parts: [{ w: 600, d: 700, h: 850 }] }];
  assert.equal(find('시디즈 t50 의자', mine), 'a'); assert.equal(find('lg 세탁기 21kg', mine), 'b');
});
test('어느 차 이름과 함께 적어도 가구를 찾는다', () => { for (const f of furniture) for (const c of cars) for (const n of [c.model, c.model + ' ' + c.generation]) for (const q of [n + '에 ' + f.aliases[0], f.aliases[0] + ' ' + n]) assert.equal(find(q), f.id, q); });
test('크기나 종류가 다르면 목록의 가구로 대신하지 않는다', () => {
  for (const q of ['헴네스 tv장 183', '헴네스183 tv장', '헴네스 tv장183', '헴네스 tv 183cm', '헴네스 서랍장', '헴네스 책장', '헴네스', '빌리 책장', '빌리 책장 40', '칼락스 책장', '칼락스 2x2', '말름 6칸 서랍장 160', '말름 서랍장', '말름 침대', '말름 3칸 서랍장', '라크 테이블', '라크 tv장', '라크 티비장 90', '포엥 흔들의자', '포엥 발받침', '미케 책상 73', '한샘 tv장', 'tv장', '6칸 서랍장', '한샘 6칸 서랍장', '헴네스 유리장식장', '포엥 흔들 의자', '포엥 어린이 의자', '포엥 유아용 의자', '미케 코너 책상 105', '말름 와이드 6칸 서랍장', '말름 긴 서랍장 6칸', '헴네스 벽 tv장', '말름 4칸 침대', '말름 6칸 160x48x78', 'hemnes tv unit 183', '헴네스 tv장 폭 183', '헴네스 tv장 가로 183', '헴네스 tv장 가로183', '헴네스 tv장 길이 183', '183 헴네스 tv장', '쏘렌토에 183 헴네스 tv장', '183짜리 헴네스 tv장', '헴네스 tv장 큰거 183', '헴네스 티비장 이케아 183', '헴네스 tv 유닛 183', 'hemnes tv unit white 183', '말름 6칸 서랍장 폭 160', '160 말름 6칸 서랍장', '헴네스 tv장이랑 서랍장', '헴네스 tv 침대', '포엥 2인용 의자', '이케아 183 헴네스 tv장', '183 이케아 헴네스 tv장', '183 화이트 헴네스 tv장', '중고 183 헴네스 tv장', '헴네스 tv장 중고 183', '쏘렌토 183 헴네스 tv장', '헴네스 tv장 쏘렌토 183', '183센치 헴네스 tv장', '헴네스 tv장 긴 183', '헴네스 tv장 대형 183', '헴네스 tv장 약 183', '헴네스 tv장 가로길이 183']) assert.equal(find(q), null, q);
});
test('인원, 용량, 개수, 연도는 크기로 보지 않는다', () => {
  for (const [q, id] of [['포엥 의자 1인', 'ikea-poang-armchair'], ['헴네스 tv 65형', 'ikea-hemnes-tv-148'], ['헴네스 tv장 폭 148', 'ikea-hemnes-tv-148'], ['148 헴네스 tv장', 'ikea-hemnes-tv-148'], ['헴네스 tv장 높이 57', 'ikea-hemnes-tv-148'], ...['2짝', '100% 새것', '2019 구입', '2'].map(x => ['말름 6칸 서랍장 ' + x, 'ikea-malm-chest-6'])]) assert.equal(find(q), id, q);
  const mk = (name, brand, alias, w, d, h) => [{ id: 'x', name, brand, model: 'M', aliases: [alias], parts: [{ w, d, h }] }, ...furniture];
  const sofa = mk('밀란 소파', '한샘', '한샘 밀란 소파', 2100, 900, 800), sofa3 = mk('밀란 3인 소파', '한샘', '한샘 밀란 소파', 2100, 900, 800), table = mk('세이드 식탁', '일룸', '일룸 세이드', 1400, 800, 740), fridge = mk('비스포크 냉장고', '삼성', '삼성 비스포크 냉장고', 600, 650, 1850);
  for (const [q, l] of [['한샘 밀란 소파 3인', sofa], ['한샘 밀란 소파 3인', sofa3], ['일룸 세이드 4인 식탁', table], ['일룸 세이드 식탁 4인', table], ['삼성 비스포크 냉장고 333l', fridge], ['삼성 비스포크 냉장고 1등급', fridge]]) assert.equal(find(q, l), 'x', q);
  assert.equal(find('한샘 밀란 소파 4인', sofa3), null);
});
test('치수의 x는 띄어 써도 읽고, X1 같은 차 이름과는 섞지 않는다', () => {
  for (const q of ['쏘렌토 90x40x120', '쏘렌토 90 x 40 x 120', '쏘렌토 90 x40 x120', '90×40×120 쏘렌토', '90x40x120 X3']) assert.deepEqual([...ctx.Finder.split(q, cars, furniture).dims || []], [900, 400, 1200], q);
});
test('AI가 찾아 둔 넓은 별칭도 다른 크기에는 쓰지 않는다', () => {
  const mine = [{ ...furniture.find(f => f.id === 'ikea-billy-80x28x202'), aliases: ['이케아 빌리 책장', '빌리 책장'] }];
  assert.equal(find('빌리 책장', mine), 'ikea-billy-80x28x202'); assert.equal(find('빌리책장 80', mine), 'ikea-billy-80x28x202'); assert.equal(find('빌리 책장 40', mine), null); assert.equal(find('빌리 책장 106', mine), null);
});
test('목록의 모든 별칭은 자기 가구를 찾는다', () => { for (const f of furniture) for (const a of f.aliases) for (const q of [a, a.replace(/ /g, ''), '쏘렌토에 ' + a]) assert.equal(find(q), f.id, q); });
test('찾은 가구의 말은 차 이름으로 남지 않는다', () => {
  for (const [q, car, rest] of [['헴네스 tv장', 0, ''], ['헴네스tv장에', 0, ''], ['모델 Y에 헴네스 tv장', 1, ''], ['포엥의자', 0, ''], ['말름서랍장6칸 화이트', 0, ''], ['헴네스 tv장 폭 148', 0, ''], ['헴네스 tv장 높이57', 0, ''], ['포엥 의자 1인', 0, '']]) { const r = ctx.Finder.split(q, cars, furniture); assert.equal(r.cars.length > 0, !!car, q); assert.equal(r.rest, rest, q); }
});

test('새로 조사할 이름은 묻는 말만 빼고 그대로 남긴다', () => {
  for (const [q, name] of [['한샘 수납장', '한샘 수납장'], ['제니스 책상', '제니스 책상'], ['내추럴 원목 식탁', '내추럴 원목 식탁'], ['에어컨', '에어컨'], ['차탁', '차탁'], ['쏘렌토에 한샘 수납장 실을 수 있을까?', '한샘 수납장'], ['쏘렌토', ''], ['내 차에 접이식 의자', '접이식 의자']]) assert.equal(ctx.Finder.split(q, cars, furniture).name, name, q);
});
test('가로 세로 높이를 말로 적거나 띄어 적은 크기도 읽는다', () => {
  for (const [q, d] of [['120 60 72', [1200, 600, 720]], ['쏘렌토에 120 60 72', [1200, 600, 720]], ['120cm 60cm 72cm 책상', [1200, 600, 720]], ['1200 600 720', [1200, 600, 720]], ['120, 60, 72', [1200, 600, 720]], ['가로 120 세로 60 높이 72', [1200, 600, 720]], ['높이72 가로120 깊이60', [1200, 600, 720]], ['폭 1200mm 깊이 600mm 높이 720mm', [1200, 600, 720]], ['길이 120 폭 60 높이 72 쏘렌토', [1200, 600, 720]], ['가로 120.5cm 세로 60cm 높이 7cm', [1205, 600, 70]], ['120 x 60 x 72', [1200, 600, 720]]]) assert.deepEqual([...ctx.Finder.split(q, cars, furniture).dims || []], d, q);
  for (const q of ['쏘렌토 2022 120 60', '120 60', '120 60 72 50000', '가로 120 높이 72', '쏘렌토 22 5 7']) assert.equal(ctx.Finder.split(q, cars, furniture).dims, null, q);
  assert.equal(find('말름 6칸 서랍장 80 48 123'), 'ikea-malm-chest-6'); assert.equal(find('헴네스 tv장 가로 148 세로 47 높이 57'), 'ikea-hemnes-tv-148'); assert.equal(find('말름 6칸 160 48 78'), null);
  assert.equal(ctx.Finder.split('가로 120 세로 60 높이 72 책상', cars, furniture).rest.replace(/120x60x72/, '').trim(), '책상');
});
