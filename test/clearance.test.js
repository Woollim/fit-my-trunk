const test = require('node:test'), assert = require('node:assert/strict');
require('../js/core/fit.js'); require('../js/app/clearance.js');
const fixture = {
  floor: [[0, 2000, 0, 0]],
  ceil: [[0, 2000, 800, 800]],
  floorW: 1000, passW: 700, L0: 1000, folded: false
};
const option = (W, L, H, x, z, a = 0) => ({pose:{W,L,H,path:[{x,z,a}]}});
test('좌우 가운데에 놓으면 각각 전체 폭 여유의 절반이다', () => {
  assert.deepEqual(Clearance.final(fixture, option(600, 300, 300, 500, 150)), {left:200,right:200,top:500});
});
test('접은 뒷좌석 통로에 들어가면 그 너비를 사용한다', () => {
  assert.deepEqual(Clearance.final({...fixture, folded:true}, option(600, 300, 300, 1100, 150)), {left:50,right:50,top:500});
});
test('기울어진 최종 자세는 높이 투영을 고려한다', () => {
  const a = Math.PI / 6;
  const points = Fit.boxAt(400, 200, a), top = Math.max(...points.map(p=>p[1]));
  const result = Clearance.final(fixture, option(600,400,200,500,top,a));
  assert.ok(Math.abs(result.top - (800 - top * 2)) < 0.001);
});
test('계산에 실패한 자세나 폭이 부족하면 여유를 표시하지 않는다', () => {
  assert.equal(Clearance.final(fixture, {pose:null}), null);
  assert.equal(Clearance.final(fixture, option(1001,300,300,500,150)), null);
});
test('작은 짐이 천장이 시작되기 전에 놓이면 입구 윗변까지 잰다', () => {
  const sp = {...fixture, ceil: [[280, 2000, 800, 800]], sill: 20, oh: 700};
  assert.equal(Clearance.final(sp, option(300,200,200,110,100)).top, 520);
});
