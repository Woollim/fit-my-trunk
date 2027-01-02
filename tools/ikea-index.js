// 이케아 공식 사이트맵에서 가구의 주소만 골라 api/_ikea.mjs를 만든다. 무료 AI가 웹 검색 없이 이케아 페이지를 바로 열 때 쓴다(api/_maker.mjs).
// 주소와 시리즈의 한글 이름만 담고 치수는 담지 않는다. 쓰는 법: node tools/ikea-index.js (200MB쯤 받고 1~5분 걸린다. 몇 달에 한 번이면 된다)
const fs = require('fs'), path = require('path');
const AGENT = { 'User-Agent': 'fit-my-trunk/1.0 (+https://fit-my-trunk.vercel.app)' }, ROOT = 'https://www.ikea.com/kr/ko/p/', OUT = path.join(__dirname, '../api/_ikea.mjs');
const KIND = /-(desk|table|chair|armchair|stool|sofa|bed|chest|drawers?|bookcase|shelving|cabinet|wardrobe|sideboard|bench|trolley|footstool|chaise|nightstand|storage-combination|tv|rack|cot|pouffe|unit|console|highchair|day-bed|divider|combination)(?=-|$)/;
const PART = /cover|cushion|pillow|lamp|light-\d|lighting|spotlight|bulb|knob|handle|hinge|-legs?-|mattress|sheet|curtain|blind|cloth|^metod|^utrusta|^havsta|^enhet|faucet|tap-|sink|rug|insert|runner|-mat-|front|plinth|photo|picture|worktop|hob-|oven|hood|basket|box-|bag-|napkin|top-panel|table-top|toy|doll|screen-for|accessor|extra-|add-on|wall-bracket|suspension|clothes-rail|spice|plate|tray/;
(async () => {
  const all = new Set();
  for (let i = 1; i < 20; i++) { const r = await fetch(`https://www.ikea.com/sitemaps/prod-ko-KR_${i}.xml`, { headers: AGENT }); if (!r.ok) break; for (const m of (await r.text()).matchAll(/<loc>https:\/\/www\.ikea\.com\/kr\/ko\/p\/([a-z0-9-]+)\/<\/loc>/g)) all.add(m[1]); }
  if (all.size < 5000) throw new Error('사이트맵을 다 읽지 못했어요: ' + all.size);
  // 색이나 천만 다른 조합(-s로 시작하는 번호)은 크기가 같으므로 시리즈와 종류마다 하나만 둔다
  const sets = new Set(), series = new Map();
  for (const s of [...all].sort()) {
    const k = s.match(KIND); if (!k || PART.test(s)) continue;
    if (/-s\d+$/.test(s)) { const key = s.split('-')[0] + (s.match(new RegExp(KIND.source + '|-and-|\\d+-drawers?|\\d+-seat|corner|high|low|children', 'g')) || []).join(); if (sets.has(key)) continue; sets.add(key); }
    const name = s.split('-')[0]; series.set(name, [...(series.get(name) || []), s.slice(name.length + 1)]);
  }
  // 한글 이름은 제품 페이지의 제목에만 있다. 시리즈마다 한 쪽의 머리만 읽는다
  const rows = [], list = [...series];
  await Promise.all(Array.from({ length: 4 }, async () => { for (let x; (x = list.pop());) { const [name, slugs] = x; try {
    const r = await fetch(ROOT + name + '-' + slugs[0] + '/', { headers: AGENT, signal: AbortSignal.timeout(20000) }); let t = ''; for await (const c of r.body) { t += Buffer.from(c).toString('utf8'); if (t.includes('</title>') || t.length > 50000) break; }
    const ko = (t.match(/<title>\s*[^가-힣<]+?\s([가-힣]+)\s/) || [])[1]; if (ko) rows.push([ko, name, ...slugs].join(' '));
  } catch (e) { console.error(name, e.message); } } }));
  fs.writeFileSync(OUT, `// tools/ikea-index.js가 만든다. 직접 고치지 않는다. 한 줄에 시리즈 하나: 한글 이름, 주소 속 이름, 제품 주소의 나머지들. 출처는 이케아 사이트맵(${new Date().toISOString().slice(0, 10)})\nexport default \`\n${rows.sort().join('\n')}\n\`;\n`);
  console.log('시리즈', rows.length, '주소', rows.reduce((n, r) => n + r.split(' ').length - 2, 0), 'KB', Math.round(fs.statSync(OUT).size / 1024));
})();
