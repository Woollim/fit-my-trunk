// 웹사이트로 내보낼 파일만 dist/에 모은다: node build-data.js && node build-site.js
// index.html이 부르는 파일과 데이터 묶음만 넣는다. worker, verify, docs 같은 나머지는 사이트에 올라가지 않는다.
const fs = require('fs'), path = require('path');
require('./items.js');
const root = __dirname, out = path.join(root, 'dist');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const files = [...html.matchAll(/<(?:script|link|img)\b[^>]*?\b(?:src|href)="([^"]+)"/g)].map(m => m[1]).filter(u => !/^(?:[a-z]+:|\/\/|#)/i.test(u));

const vehicles = Items.publishable(JSON.parse(fs.readFileSync(path.join(root, 'data/vehicles.json'), 'utf8')));
const text = '[\n' + vehicles.map(v => JSON.stringify(v)).join(',\n') + '\n]\n';

fs.rmSync(out, { recursive: true, force: true });
for (const f of ['index.html', ...files, 'data/furniture.json']) {
  const to = path.join(out, f); if (!to.startsWith(out + path.sep)) throw new Error('저장소 밖의 파일: ' + f);
  fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(path.join(root, f), to);
}
fs.writeFileSync(path.join(out, 'data/vehicles.json'), text);
console.log(`dist: 파일 ${files.length + 3}개, 차 ${vehicles.length}대`);
