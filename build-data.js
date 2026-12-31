// data/vehicles/*.json, data/furniture/*.json (한 건에 파일 하나)을 검사하고 묶는다: node build-data.js
// 화면이 읽는 data/*.json과 worker가 읽는 worker/src/generated.js를 만든다. 둘 다 저장소에는 넣지 않는다.
const fs = require('fs'), path = require('path');
require('./carmodel.js'); require('./items.js');
const all = {};
for (const kind of ['vehicles', 'furniture']) {
  const dir = path.join(__dirname, 'data', kind), rows = [];
  const fail = (f, m) => { console.error(`data/${kind}/${f}: ${m}`); process.exitCode = 1; };
  for (const f of fs.readdirSync(dir).filter(f => !f.startsWith('.')).sort()) {
    if (!f.endsWith('.json')) { fail(f, 'JSON 파일만 둘 수 있음'); continue; }
    try { rows.push([f, JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))]); } catch (e) { fail(f, 'JSON 형식이 아님: ' + e.message); }
  }
  const list = all[kind] = rows.map(r => r[1]);
  for (const [f, o] of rows) {
    const errors = Items.check(kind, o, list);
    if (!o || o.id + '.json' !== f) errors.push('파일 이름과 id가 다름');
    if (errors.length) fail(f, errors.join(', '));
  }
  fs.writeFileSync(path.join(__dirname, 'data', kind + '.json'), '[\n' + list.map(o => JSON.stringify(o)).join(',\n') + '\n]\n');
  console.log(kind, list.length);
}
const guide = fs.readFileSync(path.join(__dirname, '.agents/skills/add-item/SKILL.md'), 'utf8').replace(/^---\n[\s\S]*?\n---\n/, '').trim();
fs.writeFileSync(path.join(__dirname, 'worker/src/generated.js'), `// build-data.js가 만든 파일\nexport const vehicles = ${JSON.stringify(all.vehicles)};\nexport const furniture = ${JSON.stringify(all.furniture)};\nexport const guide = ${JSON.stringify(guide)};\n`);
