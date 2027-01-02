const test = require('node:test'), assert = require('node:assert/strict');
global.window = globalThis;
const T = global.THREE = require('../vendor/three-r128.min.js');
require('../js/core/shape.js'); require('../js/3d/furnmodel.js');

// 제품 전용 모형: 데스커 책상과 이케아 미케
const model = (name, brand, more) => Shape.of({ name, brand, ...more }, [1200, 700, 720]).model;
test('이름으로 데스커 책상, 모션데스크, 미케를 알아본다', () => {
  for (const [name, brand, id] of [
    ['1200×700 하부가림판 책상', '데스커', 'desker-desk-1200'], ['데스커 책상', '', 'desker-desk-1200'], ['베이직 데스크 1400', 'DESKER', 'desker-desk-1400'], ['데스커 책상 1600x800', '', 'desker-desk-1600'], ['데스커 1800 책상 화이트', '', 'desker-desk-1800'],
    ['데스커 컴퓨터데스크 1600', '', 'desker-computer'], ['컴퓨터 데스크 2.0 1200', '데스커', 'desker-computer'], ['데스커 모션데스크 1400', '', 'desker-motion'], ['모션 데스크 1600', '데스커', 'desker-motion'], ['데스커 전동 높이조절 책상', '', 'desker-motion'],
    ['미케 책상 105×50', 'IKEA', 'ikea-micke'], ['이케아 미케', '', 'ikea-micke'], ['MICKE desk 73x50', '', 'ikea-micke'],
  ]) assert.equal(model(name, brand), id, name);
  assert.equal(model('책상', '데스커', { model: 'DSAD118D' }), 'desker-computer'); assert.equal(model('책상 1600', '데스커', { model: 'DSAD116M' }), 'desker-desk-1600');
  assert.equal(Shape.of({ name: '데스커 모션데스크' }, [1400, 700, 730]).type, 'desk'); assert.equal(Shape.of({ name: '이케아 미케' }, [1050, 500, 750]).guessed, false);
});
test('비슷한 다른 이름은 잡지 않는다', () => {
  for (const [name, brand] of [['책상 1200', '일룸'], ['데스커 책상 서랍장', ''], ['데스커 모니터 받침대', ''], ['데스커 책장 1200', ''], ['데스커 의자', ''], ['모션데스크 1400', '일룸'], ['미케 서랍유닛', 'IKEA'], ['미케 책상 상부 추가유닛', 'IKEA'], ['미케 코너 책상', 'IKEA'], ['말름 책상', 'IKEA'], ['원목 책상 1200', '']])
    assert.ok(!/^desker-|^ikea-micke$/.test(model(name, brand) || ''), `${name}: ${model(name, brand)}`);
});
test('어떤 크기와 색으로 그려도 바깥 치수를 넘지 않고 가볍다', () => {
  const names = { 'desker-desk-1200': '데스커 책상', 'desker-desk-1400': '데스커 책상 1400', 'desker-desk-1600': '데스커 책상 1600', 'desker-desk-1800': '데스커 책상 1800', 'desker-computer': '데스커 컴퓨터데스크', 'desker-motion': '데스커 모션데스크', 'ikea-micke': '이케아 미케 책상' };
  for (const [id, name] of Object.entries(names)) for (const [w, d, h] of [[1200, 700, 720], [1800, 800, 1200], [730, 500, 750], [1420, 500, 750], [400, 400, 400], [700, 1900, 60], [60, 700, 1900], [120, 90, 60]]) for (const more of [null, { type: 'desk', source: 'photo', color: '#26262a', legColor: '#111111', right: ['D'], screen: '#aabbcc', edgeColor: '#c79a66', topThick: 40 }]) {
    const shape = Shape.of({ name, ...(more && { shape: more }) }, [w, d, h]); assert.equal(shape.model, id);
    for (const axes of [[0, 1, 2], [2, 0, 1], [1, 2, 0]]) {
      const e = [w, d, h], o = { axes, w: e[axes[0]], l: e[axes[1]], h: e[axes[2]] }, m = FurnModel.oriented(T, { shape }, o), lim = [o.l, o.h, o.w], v = new T.Vector3(); let n = 0; m.updateMatrixWorld(true);
      m.traverse(q => { if (!q.geometry) return; const P = q.geometry.attributes.position; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(q.matrixWorld); [v.x, v.y, v.z].forEach((c, a) => { assert.ok(Number.isFinite(c), `${id} 숫자가 아님`); assert.ok(Math.abs(c) * 2000 <= lim[a] + .05, `${id} ${[w, d, h]} ${axes}: ${c * 2000} > ${lim[a]}`); }); n++; } });
      assert.ok(n > 0, id + ' 빈 모양'); assert.ok(m.userData.tris < 15000, `${id} 삼각형 ${m.userData.tris}`);
    }
  }
});
