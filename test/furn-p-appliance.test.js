// 가전 제품 전용 모형: 이름으로 알아보는지, 비슷한 다른 이름은 잡지 않는지, 어떤 크기와 방향으로 만들어도 바깥 치수 안에 있는지 본다
const test = require('node:test'), assert = require('node:assert/strict');
const T = global.THREE = require('../vendor/three-r128.min.js');
require('../js/core/shape.js'); require('../js/3d/furnmodel.js');

const HIT = {
  'lg-stanbyme': [{ brand: 'LG', name: '스탠바이미 27인치' }, { name: 'LG StanbyME 27ART10' }, { name: '엘지 스텐바이미' }],
  'lg-stanbyme-2': [{ brand: 'LG', name: '스탠바이미 2' }, { name: 'LG 스탠바이미2 27LX6' }],
  'lg-stanbyme-go': [{ brand: 'LG', name: '스탠바이미 Go' }, { name: '스탠바이미 고 27LX5' }],
  'minix-dryer': [{ brand: '미닉스', name: '미니건조기 3kg' }],
  'winix-dryer': [{ brand: '위닉스', name: '컴팩트 건조기 4kg' }, { name: '위닉스 미니건조기' }],
  'winia-dryer': [{ brand: '위니아', name: '미니 건조기' }],
  'lg-styler': [{ brand: 'LG', name: '스타일러 3벌' }, { name: '트롬 스타일러' }, { name: '스타일러 5벌 오브제' }],
  'samsung-window-ac': [{ brand: '삼성', name: '창문형 에어컨' }, { name: '삼성 윈도우핏' }],
  'paseco-window-ac': [{ brand: '파세코', name: '창문형 에어컨 3세대' }],
};
const MISS = ['다이슨 에어랩 스타일러', '위닉스 건조기 17kg', '위니아 건조기 10kg', 'LG 트롬 건조기', '삼성 무풍 에어컨 스탠드', '창문형 에어컨', 'LG 27인치 모니터', '스탠드 조명', '미닉스 음식물처리기', '파세코 캠핑 난로'];

test('가전 제품을 이름으로 알아본다', () => {
  for (const id in HIT) for (const item of HIT[id]) assert.equal(Shape.of(item, [500, 500, 900]).model, id, JSON.stringify(item));
  for (const name of MISS) assert.equal(Shape.of({ name }, [500, 500, 900]).model, undefined, name);
  assert.equal(Shape.of({ name: 'LG 스탠바이미' }, [630, 460, 1265]).guessed, false);
});

test('가전 제품 모형이 바깥 치수를 넘지 않는다', () => {
  const SIZES = { 'lg-stanbyme': [[630, 460, 1265], [600, 400, 1065], [700, 500, 1400]], 'lg-stanbyme-2': [[620, 400, 1250], [600, 380, 1050], [700, 450, 1300]], 'lg-stanbyme-go': [[670, 120, 430], [670, 430, 120], [700, 100, 460]],
    'minix-dryer': [[495, 420, 620], [450, 380, 560], [600, 600, 700]], 'lg-styler': [[445, 585, 1850], [600, 595, 1960], [400, 500, 1700]], 'samsung-window-ac': [[360, 270, 835], [330, 240, 780], [420, 320, 900]] };
  SIZES['winix-dryer'] = SIZES['winia-dryer'] = SIZES['minix-dryer']; SIZES['paseco-window-ac'] = SIZES['samsung-window-ac'];
  const box = new T.Box3();
  for (const id in HIT) for (const [w, d, h] of SIZES[id]) for (const color of [undefined, '#335577']) {
    const shape = Shape.of({ ...HIT[id][0], ...(color && { shape: { type: 'appliance', source: 'photo', color } }) }, [w, d, h]); assert.equal(shape.model, id);
    const m = FurnModel.build(T, { shape }, w, d, h); m.updateMatrixWorld(true); box.setFromObject(m);
    [w, h, d].forEach((e, a) => { const lo = box.min.getComponent(a) * 1000, hi = box.max.getComponent(a) * 1000; assert.ok(lo >= -e / 2 - .01 && hi <= e / 2 + .01, `${id} ${[w, d, h]} 넘침`); assert.ok(hi - lo > e * .93, `${id} ${[w, d, h]} 축 ${a} 너무 작음 ${hi - lo}`); });
    assert.ok(m.userData.tris > 500 && m.userData.tris < 15000, `${id} 삼각형 ${m.userData.tris}`);
    for (const axes of [[0, 1, 2], [2, 1, 0], [1, 2, 0]]) { const e = [w, d, h], o = { axes, w: e[axes[0]], l: e[axes[1]], h: e[axes[2]] }, r = FurnModel.oriented(T, { shape }, o); r.updateMatrixWorld(true); box.setFromObject(r); [o.l, o.h, o.w].forEach((v, a) => assert.ok(box.max.getComponent(a) * 1000 <= v / 2 + .01 && box.min.getComponent(a) * 1000 >= -v / 2 - .01, `${id} ${axes} 넘침`)); }
    FurnModel.dispose(m);
  }
});
