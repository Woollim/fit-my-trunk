// 모델 3 하이랜드 RWD/롱레인지 렌더링 표면의 치수를 제조사 제원과 비교한다.
// https://www.tesla.com/ownersmanual/model3/ko_kr/GUID-56562137-FC31-4110-A13C-9A9FC6657BF0.html
// 외곽 치수 검사는 사진 전체의 시각 유사도 검사가 아니다.
const test = require('node:test'), assert = require('node:assert/strict');
require('../carform.js');
require('../carshapes.js');
const { CarForm, CarShapes } = globalThis, S = CarShapes['tesla-model-3-2024'];
const close = (actual, expected, name, tol = .005) =>
  assert.ok(Math.abs(actual - expected) <= tol, `${name}: 실제 ${actual.toFixed(4)}m, 공식 ${expected.toFixed(4)}m`);

test('모델 3 하이랜드: 축거, 앞뒤 오버행, 윤거가 공식 치수와 맞는다', () => {
  close(S.axle[1] - S.axle[0], 2.875, '축거', .001);
  close(S.axle[0], .977, '후면 오버행', .001);
  close(S.length - S.axle[1], .868, '전면 오버행', .001);
  close(2 * S.wheel.face - S.wheel.width, 1.584, '앞뒤 윤거', .001);
});

for (const [size, fine] of [[.034, [[.014], [.007]]], [.040, [[.018], [.010]]]]) {
  test(`모델 3 하이랜드: 렌더링 표면의 전장, 전폭, 전고가 공식 치수와 맞는다 (${size}m)`, () => {
    const { M } = CarForm.build(S, size, fine), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < M.pos.length; i++) {
      const axis = i % 3;
      min[axis] = Math.min(min[axis], M.pos[i]);
      max[axis] = Math.max(max[axis], M.pos[i]);
    }
    close(max[0] - min[0], 4.720, '전장');
    close(Math.max(2 * max[2], 2 * S.wheel.face), 1.850, '전폭(미러 제외)');
    close(max[1], 1.440, '전고');
  });
}
