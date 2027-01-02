// 공유 미리보기와 아이콘: 태그가 가리키는 파일이 있고 사이트로 나가는지 본다
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const meta = k => (html.match(new RegExp('<meta (?:property|name)="' + k + '" content="([^"]*)"')) || [])[1];

test('미리보기의 제목, 설명, 그림이 있다', () => {
  for (const k of ['og:title', 'og:description', 'og:image', 'og:url']) assert.ok(meta(k), k);
  assert.strictEqual(meta('og:description'), meta('description'));
  const m = meta('og:image').match(/^https:\/\/fit-my-trunk\.vercel\.app\/([\w.-]+\.png)(?:\?v=\d+)?$/); // 그림을 바꾸면 ?v= 숫자를 올린다. 같은 주소면 메신저가 예전 그림을 계속 보여 준다
  assert.ok(m, '그림 주소는 전체 주소여야 미리보기에 나온다');
  const png = fs.readFileSync(path.join(root, m[1]));
  assert.strictEqual(png.toString('latin1', 1, 4), 'PNG');
  assert.strictEqual(png.readUInt32BE(16), +meta('og:image:width'));
  assert.strictEqual(png.readUInt32BE(20), +meta('og:image:height'));
  assert.ok(fs.readFileSync(path.join(root, 'scripts/build-site.js'), 'utf8').includes("'" + m[1] + "'"), 'build-site.js가 그림을 dist로 옮겨야 한다');
});

test('아이콘 파일이 있고 남의 것을 부르지 않는다', () => {
  const icons = [...html.matchAll(/<link rel="(?:icon|apple-touch-icon)" href="([^"]+)"/g)].map(m => m[1]);
  assert.ok(icons.length >= 2);
  for (const f of icons) assert.ok(!/^[a-z]+:|^\/\//i.test(f) && fs.existsSync(path.join(root, f)), f);
  const svg = fs.readFileSync(path.join(root, 'icon.svg'), 'utf8');
  assert.ok(!/href=|url\(|<image|<script/i.test(svg), 'icon.svg는 도형만 담는다');
});
