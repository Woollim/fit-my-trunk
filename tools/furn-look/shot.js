// 가구 모형 모아 보기를 그림 파일로 찍는다. 사이트에는 올라가지 않는다.
//   node scripts/build-data.js && node tools/furn-look/shot.js out.png [이름에 든 말] [칸 수] [보는 방향 az] [한 칸 크기 px]
// 예: node tools/furn-look/shot.js /tmp/sofa.png 소파 3
// Playwright와 Chromium이 깔려 있어야 한다. 끝나면 가구마다 삼각형 수와 만드는 데 걸린 시간을 적는다.
const http = require('http'), fs = require('fs'), path = require('path'), root = path.join(__dirname, '../..');
const [out = 'furn.png', only = '', n = '4', az = '', px = ''] = process.argv.slice(2), TYPE = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json' };
const server = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
server.listen(0, '127.0.0.1', async () => {
  const { chromium } = require('playwright'), b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: Math.round(430 * (+px || 520) / 520) * +n, height: 900 } }); let bad = 0;
  p.on('pageerror', e => { bad = 1; console.error('오류:', e.message); });
  await p.goto(`http://127.0.0.1:${server.address().port}/tools/furn-look/index.html?only=${encodeURIComponent(only)}&n=${n}${az && '&az=' + az}${px && '&px=' + px}`); await p.waitForFunction(() => document.title === 'done', null, { timeout: 300000 });
  for (const s of await p.evaluate(() => STAT)) console.log(`${s.name}\t${s.type}\t삼각형 ${s.tris}\t${s.ms}ms`);
  await p.screenshot({ path: out, fullPage: true }); await b.close(); server.close(); process.exit(bad);
});
