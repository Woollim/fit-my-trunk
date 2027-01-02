// 분해한 부품(furn/parts.js): 이름과 가구 종류로 알맞은 모양을 고르는지, 부품 치수를 넘거나 지나치게 작게 그리지 않는지
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const T = require('../vendor/three-r128.min.js'); globalThis.THREE = T; globalThis.window = globalThis; require('../js/core/shape.js'); require('../js/3d/furnmodel.js');
const { Shape, FurnModel } = globalThis, of = (type, more) => Shape.of({ shape: { type, source: 'photo', ...more } }, [1200, 700, 740]);
function size(m, lim, msg) { // 모든 꼭짓점이 상자 안에 있는지 보고 실제로 차지한 크기를 준다
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], v = new T.Vector3(); m.updateMatrixWorld(true);
  m.traverse(o => { if (!o.isMesh) return; const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); [v.x, v.y, v.z].forEach((c, a) => { assert.ok(Number.isFinite(c), msg + ' 좌표가 숫자가 아님'); lo[a] = Math.min(lo[a], c * 1000); hi[a] = Math.max(hi[a], c * 1000); }); } });
  lim.forEach((l, a) => assert.ok(hi[a] <= l / 2 + .05 && lo[a] >= -l / 2 - .05, `${msg}: ${lo[a]}~${hi[a]} / ${l}`)); return hi.map((x, a) => x - lo[a]);
}
const NAMES = ['상판', '유리 상판', '다리', '다리 틀', '가로대', '철제 프레임', '프레임(포장 크기)', '받침판', '기둥', '서랍', '서랍 앞판', '문짝', '유리문', '거울문', '거울', '옆판', '뒤판', '선반', '철망 선반', '옷걸이 봉', '헤드보드', '옆 프레임', '갈빗살', '갈빗살 묶음', '매트리스', '좌판', '등받이', '등받이 쿠션', '팔걸이', '헤드레스트', '오발 받침', '중심봉', '바퀴', '판재 묶음(포장 크기)', '부속 상자', '본체', '가림판', '이름 모를 것'];
test('어떤 가구의 어떤 부품도 부품 치수를 넘지 않고 그 치수를 채운다', () => {
  for (const [type, more] of [['desk', { legs: 'metal' }], ['table', { round: true, legs: 'pedestal' }], ['table', { legs: 'hairpin' }], ['drawers', { handle: 'knob' }], ['wardrobe', { handle: 'bar', frontStyle: 'slat' }], ['wirerack', { finish: 'metal' }], ['bed', { finish: 'wood' }], ['bed', { finish: 'fabric' }], ['sofa', { tufting: 'button', piping: true }], ['armchair', { bent: true }], ['sofa', { sofaArm: 'wood' }], ['office', { chairBack: 'mesh' }], ['chair', { legs: 'sled' }], ['tv', {}]])
    for (const name of NAMES) for (const [w, d, h] of [[1400, 700, 30], [18, 450, 1900], [50, 50, 400], [600, 200, 500], [300, 300, 300], [12, 9, 15]]) {
      const m = FurnModel.build(T, { shape: of(type, more), part: { name, w, d, h } }, w, d, h), msg = `${type} ${name} ${[w, d, h]}`, got = size(m, [w, h, d], msg);
      assert.ok(m.userData.tris > 0 && m.userData.tris < 20000, `${msg} 삼각형 ${m.userData.tris}`); const long = [w, h, d].indexOf(Math.max(w, h, d)); if (w > 15) assert.ok(got[long] > [w, h, d][long] * .75, `${msg} 긴 변이 ${got[long]}`);
    }
});
test('이름이 같아도 가구에 맞는 부품을 고른다', () => {
  const pick = (type, name, w, d, h, more) => FurnModel.partPick(of(type, more), { name, w, d, h });
  for (const [a, want] of [[['office', '오발 받침', 680, 680, 130], 'stand:star'], [['office', '등받이', 480, 120, 620], 'stand:chairBack'], [['sofa', '등받이', 1700, 200, 600], 'stand:sofaBack'], [['sofa', '등받이 쿠션', 620, 180, 500], 'flat:cushion'], [['sofa', '팔걸이', 180, 880, 600], 'stand:arm'],
    [['bed', '옆 프레임', 30, 2000, 200], 'flat:rail'], [['bed', '헤드보드', 1600, 60, 1000], 'like:bedhead'], [['desk', '철제 프레임', 1360, 660, 690], 'stand:under'], [['desk', '다리 틀', 40, 680, 690], 'flat:frame'], [['desk', '다리', 50, 50, 710], 'flat:leg'],
    [['wirerack', '선반', 900, 450, 35], 'flat:wire'], [['shelf', '선반', 760, 260, 20], 'flat:shelf'], [['shelf', '유리문', 400, 20, 1800], 'door:G'], [['wardrobe', '거울문', 400, 25, 1900], 'door:M'], [['drawers', '서랍', 760, 440, 200], 'stand:drawer'], [['drawers', '서랍 앞판', 760, 18, 200], 'door:D'],
    [['shelf', '판재 묶음(포장 크기)', 290, 2060, 130], 'flat:bundle'], [['armchair', '쿠션(포장 크기)', 560, 780, 90], 'flat:cushion'], [['drawers', '몸통', 800, 480, 1230], 'bare'], [['shelf', '이름 모를 것', 200, 120, 90], 'stand:carton']]) assert.equal(pick(...a), want, a.join(' '));
  assert.equal(pick('armchair', '프레임(포장 크기)', 660, 720, 70, { bent: true }), 'flat:bent');
});
test('부품은 놓는 방향을 바꿔도 얇은 변이 얇은 쪽으로 간다', () => {
  for (const [name, w, d, h] of [['문짝', 400, 20, 1800], ['옆판', 20, 280, 2020], ['판재 묶음', 290, 2060, 130], ['쿠션', 560, 780, 90]]) { const s = [w, d, h]; for (const axes of [[0, 1, 2], [1, 0, 2], [0, 2, 1], [2, 0, 1], [1, 2, 0], [2, 1, 0]]) { const o = { axes, w: s[axes[0]], l: s[axes[1]], h: s[axes[2]] }; size(FurnModel.oriented(T, { shape: of('shelf'), part: { name, w, d, h } }, o), [o.l, o.h, o.w], `${name} ${axes}`); } }
});
