// 실제 스크립트로 로더의 요청, 등록, 대체 모형 동작을 확인한다.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
function browser() {
  const requests = [], timers = new Map(); let n = 0;
  const ctx = vm.createContext({
    setTimeout: f => { timers.set(++n, f); return n; },
    clearTimeout: id => timers.delete(id),
    document: { createElement: () => ({ remove() { this.removed = true; } }), head: { appendChild: s => requests.push(s) } },
  });
  vm.runInContext(read('js/3d/carshapes.js'), ctx);
  const finish = s => { vm.runInContext(read(s.src), ctx); s.onload(); };
  return { ctx, loader: ctx.CarShapeLoader, shapes: ctx.CarShapes, requests, timers, finish };
}
test('초기에는 어떤 차체도 받지 않는다. 목록과 실제 차체 파일이 일치한다.', () => {
  const { loader, shapes, requests } = browser();
  assert.equal(Object.keys(shapes).length, 0); assert.equal(requests.length, 0);
  assert.equal(new Set(loader.ids).size, loader.ids.length);
  assert.deepEqual(Array.from(loader.ids, id => id + '.js').sort(), fs.readdirSync(path.join(root, 'js/3d/carshapes')).sort());
});
test('선택한 차체만 한 번 받고, 이미 받은 차는 재사용한다.', async () => {
  const { loader, shapes, requests, finish, timers } = browser(), id = loader.ids[0];
  const a = loader.load(id), b = loader.load(id); assert.equal(a, b);
  assert.equal(requests.length, 1); assert.equal(requests[0].src, 'js/3d/carshapes/' + id + '.js');
  finish(requests[0]); assert.equal(await a, true); assert.equal(await b, true);
  assert.deepEqual(Object.keys(shapes), [id]); assert.ok(requests[0].removed);
  assert.equal(await loader.load(id), true); assert.equal(requests.length, 1); assert.equal(timers.size, 0);
});
test('빠르게 여러 차를 고르면 도착한 순서와 무관하게 각 차의 값만 등록한다.', async () => {
  const { loader, shapes, requests, finish } = browser(), [a, b] = loader.ids;
  const pa = loader.load(a), pb = loader.load(b); finish(requests[1]); assert.equal(await pb, true);
  assert.deepEqual(Object.keys(shapes), [b]); finish(requests[0]); assert.equal(await pa, true);
  assert.deepEqual(Object.keys(shapes).sort(), [a, b].sort());
});
test('없는 차, 다운로드 실패, 시간 초과는 공용 모형으로 대체하고 요청을 반복하지 않는다.', async () => {
  const { loader, requests, timers } = browser(), [a, b, c] = loader.ids;
  assert.equal(await loader.load('../app'), false); assert.equal(requests.length, 0);
  const pa = loader.load(a); requests[0].onerror(); assert.equal(await pa, false);
  assert.equal(loader.needs(a), false); assert.equal(await loader.load(a), false);
  const pb = loader.load(b); [...timers.values()][0](); assert.equal(await pb, false);
  const pc = loader.load(c); requests[2].onload(); assert.equal(await pc, false);
  assert.equal(requests.length, 3); assert.ok(requests.every(s => s.removed)); assert.equal(timers.size, 0);
});
