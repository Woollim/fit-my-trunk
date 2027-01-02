// 공유 주소를 연 사람이 보낸 사람과 같은 판정을 보는지 본다
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
require('../js/core/carmodel.js'); require('../js/core/fit.js'); require('../js/core/sharelink.js');
const { CarModel, Fit, ShareLink } = globalThis, read = f => JSON.parse(fs.readFileSync(path.join(__dirname, '../data', f), 'utf8'));
const desk = () => ({ car: 'kia-sorento-mq4', parts: [{ name: '', w: 1800, d: 800, h: 720 }], form: 'whole', furn: { id: 'x-desk', name: '1800 모션데스크', brand: '어느 브랜드', model: 'AB-1800', source: 'auto' },
  apart: { source: 'official', url: 'https://example.com', parts: [{ name: '상판', w: 1800, d: 800, h: 25, source: 'official' }, { name: '다리', w: 700, d: 600, h: 100, count: 2, source: 'estimated' }] } });
const judge = (v, a) => ['up', 'folded'].map(m => Fit.judgeParts(v, a.parts, m, { estimated: a.source === 'estimated' }).status);

test('목록에 없는 가구도 분해 부품과 모델명이 담겨 판정이 같다', () => {
  const st = desk(), x = ShareLink.read(ShareLink.make(st), []), v = CarModel.complete(read('vehicles/kia-sorento-mq4.json'));
  assert.deepEqual([x.car, x.f.name, x.f.brand, x.f.model], [st.car, st.furn.name, st.furn.brand, st.furn.model]);
  const bare = p => [p.name, p.w, p.d, p.h, p.count || 1, p.source === 'estimated']; assert.deepEqual(x.apart.parts.map(bare), st.apart.parts.map(bare));
  assert.deepEqual(judge(v, x.apart), judge(v, st.apart)); assert.equal(Fit.judge(v, [1800, 800, 720], 'folded', {}).status, 'no'); assert.equal(judge(v, x.apart)[1], 'tight');
  st.apart.source = 'estimated'; assert.equal(ShareLink.read(ShareLink.make(st), []).apart.source, 'estimated');
});
test('고른 상태와 부품 이름이 담긴다', () => {
  const st = Object.assign(desk(), { pickForm: true, form: 'whole', upright: true, soft: 30, pick: true, mode: 'up', parts: [{ name: '책상', w: 1200, d: 600, h: 720 }, { name: '', w: 400, d: 500, h: 600 }] }), x = ShareLink.read(ShareLink.make(st), []);
  assert.deepEqual([x.form, x.upright, x.soft, x.seat], ['whole', true, 30, 'up']); assert.deepEqual(x.f.parts.map(p => p.name), ['책상', '부품 2']);
});
test('목록의 가구는 짧게 적고, 분해 정보가 다를 때만 더한다', () => {
  const f = read('furniture/ikea-malm-chest-6.json'), st = { car: 'kia-ray', parts: f.parts, furn: { id: f.id }, form: 'whole', apart: f.apart };
  assert.equal(ShareLink.make(st, f), 'car=kia-ray&item=' + f.id); assert.deepEqual(ShareLink.read(ShareLink.make(st, f), [f]).apart, f.apart);
  st.apart = null; assert.equal(ShareLink.read(ShareLink.make(st, f), [f]).apart, null);
});
test('예전 주소와 망가진 주소', () => {
  const x = ShareLink.read('car=kia-ray&size=1800x800x720&name=책상', []); assert.equal(x.f.name, '책상'); assert.equal(x.apart, null);
  assert.equal(ShareLink.read('car=kia-ray&size=1x2', []), null); assert.equal(ShareLink.read('', []), null);
  const bad = ShareLink.read('car=a&size=1800x800x720&apart=k&part=1800x800x25*상판&part=0x1x1*다리', []); assert.deepEqual(bad.apart.parts, []); // 빠진 부품이 있는 채로 판정하지 않는다
});
