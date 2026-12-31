// 웹사이트로 내보낼 파일만 dist/에 모은다: node build-data.js && node build-site.js
// index.html이 부르는 파일과 데이터 묶음만 넣는다. worker, verify, docs 같은 나머지는 사이트에 올라가지 않는다.
const fs = require('fs'), path = require('path');
const root = __dirname, out = path.join(root, 'dist');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const files = [...html.matchAll(/<(?:script|link|img)\b[^>]*?\b(?:src|href)="([^"]+)"/g)].map(m => m[1]).filter(u => !/^(?:[a-z]+:|\/\/|#)/i.test(u));

// RiDC는 동의 없는 복제를 약관으로 금지한다. 저장소에 값이 남아 있어도 사이트에는 싣지 않고, 화면은 그 자리를 추정으로 채운다
let dropped = 0;
const vehicles = JSON.parse(fs.readFileSync(path.join(root, 'data/vehicles.json'), 'utf8'));
for (const v of vehicles) for (const group of [v.dims, v.body]) for (const k in group || {}) if (/ridc\.org\.uk/i.test(JSON.stringify(group[k]))) { delete group[k]; dropped++; }
const text = '[\n' + vehicles.map(v => JSON.stringify(v)).join(',\n') + '\n]\n';
if (/ridc\.org\.uk/i.test(text)) throw new Error('RiDC 출처가 치수 밖의 항목에 남아 있음');

fs.rmSync(out, { recursive: true, force: true });
for (const f of ['index.html', ...files, 'data/furniture.json']) {
  const to = path.join(out, f); if (!to.startsWith(out + path.sep)) throw new Error('저장소 밖의 파일: ' + f);
  fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(path.join(root, f), to);
}
fs.writeFileSync(path.join(out, 'data/vehicles.json'), text);
console.log(`dist: 파일 ${files.length + 3}개, 차 ${vehicles.length}대, 뺀 RiDC 값 ${dropped}개`);
