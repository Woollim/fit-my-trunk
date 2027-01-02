// 사진 비교 도구가 답을 아는 그림에서 맞는 점수를 내는지 확인한다
const test = require('node:test'), assert = require('node:assert'), s = require('../tools/similarity.js');
const w = 320, h = 200, S = s.shape('kia-sorento-mq4'), sc = s.scene(S), cam = s.look(.9, 9, S.length, 1.4), img = s.render(sc, cam, w, h);

test('같은 그림은 100%이고, 부분이 모두 보인다', () => {
  const r = s.score(img, img); assert.equal(s.mean(r), 1); for (const k of ['glass', 'lamp', 'wheel']) assert.equal(r[k], 1, k);
  const front = s.render(sc, s.look(0, 9, S.length, 1.4), w, h); assert.equal(s.score(front, front).tail, null); // 앞에서 보면 뒤 램프가 없다
});
test('겹친 넓이를 합친 넓이로 나눈다', () => {
  const a = new Uint8Array(100), b = new Uint8Array(100); a.fill(1, 0, 60); b.fill(1, 20, 80); assert.equal(s.score(a, b).outline, .5);
});
test('다른 차와 견주면 점수가 낮다', () => {
  const o = s.scene(s.shape('tesla-model-3-2024')); assert.ok(s.mean(s.score(s.render(o, cam, w, h), img)) < .8);
});
test('자리를 아는 점으로 카메라를 되찾는다', () => {
  const P = s.projector(cam, w, h), pts = [[S.axle[0], S.tyre, .94], [S.axle[1], S.tyre, .94], [S.axle[1], S.tyre, -.94], [S.axle[0], 0, .94], [S.axle[1], 0, .94], [2, 1.68, 0], [4.8, .6, 0], [1.4, 1.6, .69]].map(p => [p, P(...p).slice(0, 2)]);
  const r = s.solve(pts, w, h, S.length); assert.ok(r.rms < .01, 'rms ' + r.rms); assert.ok(s.score(s.render(sc, r.cam, w, h), img).outline > .99);
});
test('다각형은 사진 크기와 무관하게 같은 자리에 칠한다', () => {
  const m = { size: [1000, 500], parts: { body: [[[100, 100], [500, 100], [500, 300], [100, 300]]], glass: [[[200, 150], [300, 150], [300, 200], [200, 200]]] } }, t = s.target(m, 100, 50);
  assert.equal(t.filter(q => q).length, 40 * 20); assert.equal(t.filter(q => q === s.PARTS.glass).length, 50);
});
test('조금 어긋난 카메라를 윤곽만 보고 바로잡는다', () => {
  const d = cam.slice(); d[1] += .15; d[3] += .01; d[6] *= 1.04;
  const r = s.refine(sc, d, { size: [w, h], labels: (a, b) => s.render(sc, cam, a, b) }), q = s.score(s.render(sc, r, 960, 600), s.render(sc, cam, 960, 600));
  for (const k in q) if (q[k] != null) assert.ok(q[k] > .95, k + ' ' + q[k]);
});
