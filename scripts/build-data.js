// data/vehicles/*.json, data/furniture/*.json (한 건에 파일 하나)을 검사하고 묶는다: node scripts/build-data.js
// 화면이 읽는 data/*.json과 worker가 읽는 worker/src/generated.js를 만든다. 둘 다 저장소에는 넣지 않는다.
const fs = require('fs'), path = require('path');
require('../js/core/carmodel.js'); require('../js/core/shape.js'); require('../js/core/items.js');
const all = {};
for (const kind of ['vehicles', 'furniture']) {
  const dir = path.join(__dirname, '../data', kind), rows = [];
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
  fs.writeFileSync(path.join(__dirname, '../data', kind + '.json'), '[\n' + list.map(o => JSON.stringify(o)).join(',\n') + '\n]\n');
  console.log(kind, list.length);
}
// 스킬은 따로 올려 쓸 수 있게 공통 규칙을 각자 담는다. 한쪽만 고치면 여기서 걸린다.
const skill = n => fs.readFileSync(path.join(__dirname, '../.agents/skills', n, 'SKILL.md'), 'utf8');
const skills = { vehicles: skill('add-vehicle'), furniture: skill('add-furniture') };
const shared = s => (s.match(/<!-- 공통: [\s\S]*?<!-- \/공통 -->/g) || []).join('\n');
if (!shared(skills.vehicles) || shared(skills.vehicles) !== shared(skills.furniture)) { console.error('.agents/skills: add-vehicle과 add-furniture의 "공통" 부분이 서로 다름. 두 파일을 똑같이 고칠 것'); process.exitCode = 1; }
const guides = Object.fromEntries(Object.entries(skills).map(([k, s]) => [k, s.replace(/^---\n[\s\S]*?\n---\n/, '').replace(/<!-- .*? -->\n?/g, '').trim()]));
fs.writeFileSync(path.join(__dirname, '../worker/src/generated.js'), `// build-data.js가 만든 파일\nexport const vehicles = ${JSON.stringify(Items.publishable(all.vehicles))};\nexport const furniture = ${JSON.stringify(all.furniture)};\nexport const guides = ${JSON.stringify(guides)};\n`);
