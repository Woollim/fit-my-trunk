// data/vehicles/*.json, data/furniture/*.json (한 건에 파일 하나)을 검사하고 묶는다: node build-data.js
const fs = require('fs'), path = require('path');
require('./carmodel.js');
for (const kind of ['vehicles', 'furniture']) {
  const dir = path.join(__dirname, 'data', kind), rows = [];
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json'))) {
    const o = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    const errors = kind === 'vehicles' ? CarModel.check(o) : CarModel.checkFurniture(o);
    if (o.id + '.json' !== f) errors.push('파일 이름과 id가 다름');
    if (errors.length) { console.error(f, errors.join(', ')); process.exitCode = 1; }
    rows.push(JSON.stringify(o));
  }
  fs.writeFileSync(path.join(__dirname, 'data', kind + '.json'), '[\n' + rows.join(',\n') + '\n]\n');
  console.log(kind, rows.length);
}
