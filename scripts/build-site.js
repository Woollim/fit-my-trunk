// 웹사이트로 내보낼 파일만 dist/에 모은다: node scripts/build-data.js && node scripts/build-site.js
// index.html이 부르는 파일, 개인정보 안내(privacy.html), 차체 목록의 파일과 데이터 묶음만 넣는다. worker, verify, docs 같은 나머지는 사이트에 올라가지 않는다.
const fs = require('fs'), path = require('path');
require('../js/core/items.js'); require('../js/3d/carshapes.js');
const root = path.join(__dirname, '..'), out = path.join(root, 'dist');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const files = [...html.matchAll(/<(?:script|link|img)\b[^>]*?\b(?:src|href)="([^"]+)"/g)].map(m => m[1]).filter(u => !/^(?:[a-z]+:|\/\/|#)/i.test(u));

const models = CarShapeLoader.ids.map(id => 'js/3d/carshapes/' + id + '.js');
const vehicles = Items.publishable(JSON.parse(fs.readFileSync(path.join(root, 'data/vehicles.json'), 'utf8')));
const text = '[\n' + vehicles.map(v => JSON.stringify(v)).join(',\n') + '\n]\n';

fs.rmSync(out, { recursive: true, force: true });
const share = ['og.png']; // 공유 미리보기 그림. index.html이 전체 주소(og:image)로 불러 위의 목록에 잡히지 않는다
const fonts = fs.readdirSync(path.join(root, 'vendor/wanted-sans')).filter(f => /\.woff2$|^OFL\.txt$/.test(f)).map(f => 'vendor/wanted-sans/' + f); // 본문 글꼴 조각. wanted-sans.css가 불러 위의 목록에 잡히지 않는다
for (const f of ['index.html', 'privacy.html', ...files, ...share, ...fonts, ...models, 'data/furniture.json']) {
  const to = path.join(out, f); if (!to.startsWith(out + path.sep)) throw new Error('저장소 밖의 파일: ' + f);
  fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(path.join(root, f), to);
}
fs.writeFileSync(path.join(out, 'data/vehicles.json'), text);
// 무료 AI는 Tavily 키와 AI 키 하나 이상이 등록된 배포에서만 켠다. 키 값은 사이트에 넣지 않는다
const has = k => /^(?!PASTE_)\S+$/i.test((process.env[k] || '').trim()); // 자리만 만들어 둔 임시 글자(PASTE_KEY_HERE)는 키가 아니다. api/find.mjs의 keys와 같은 규칙
const ais = [has('ZAI_API_KEY') && 'glm', has('GEMINI_API_KEY') && 'gemini'].filter(Boolean), webs = [has('TAVILY_API_KEY') && 'tavily', has('TINYFISH_API_KEY') && 'tinyfish'].filter(Boolean);
const free = ais.length && webs.length ? [...ais, ...webs].join(' ') : ''; // 글이 가는 회사를 화면에 알린다
const log = has('POSTHOG_KEY'); // 이용 기록도 키가 등록된 배포에서만 켠다(api/log.mjs)
const meta = [free && '<meta name="free-ai" content="' + free + '">', log && '<meta name="log" content="on">'].filter(Boolean);
if (meta.length) fs.writeFileSync(path.join(out, 'index.html'), html.replace('<meta name="description"', meta.join('\n') + '\n<meta name="description"'));
console.log(`dist: 파일 ${files.length + share.length + fonts.length + models.length + 4}개, 차 ${vehicles.length}대, 무료 AI ${free ? '켬(' + free + ')' : '끔'}, 이용 기록 ${log ? '켬' : '끔'}`);
