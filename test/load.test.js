// 첫 화면이 3D 코드를 기다리지 않는지 index.html의 파일 목록으로 본다
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const tags = [...html.matchAll(/<script\b([^>]*?)src="([^"]+)"/g)].map(m => ({ later: /\bdata-3d\b/.test(m[1]), plain: /type="text\/plain"/.test(m[1]), src: m[2] }));

test('3D 코드는 첫 화면 뒤에 불러오고 나머지는 바로 읽는다', () => {
  for (const t of tags) { const uses = /\bTHREE\b|\bbuild\(T,/.test(fs.readFileSync(path.join(root, t.src), 'utf8')); assert.equal(t.later, t.plain, t.src); if (uses) assert.ok(t.later, t.src + '에 data-3d가 없다'); }
  const later = tags.filter(t => t.later).map(t => t.src); assert.equal(later[0], 'vendor/three-r128.min.js'); assert.equal(later[later.length - 1], 'js/3d/view.js');
});
test('app.js가 바로 쓰는 파일은 app.js보다 앞에서 바로 읽는다', () => {
  const now = tags.filter(t => !t.later).map(t => t.src); assert.equal(now[now.length - 1], 'js/app/app.js');
  for (const f of ['js/core/carmodel.js', 'js/core/fit.js', 'js/app/clearance.js', 'js/app/basis.js', 'js/core/shape.js', 'js/3d/carshapes.js', 'js/core/loadplan.js', 'js/cars/carpaints.js', 'js/cars/carcolors.js', 'js/cars/caryears.js', 'js/cars/carsales.js', 'js/cars/carpicker.js', 'js/app/finder.js', 'js/core/sharelink.js']) assert.ok(now.includes(f), f);
});
