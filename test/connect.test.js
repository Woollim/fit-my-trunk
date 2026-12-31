const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { links } = require('../connect.js');
test('글에서 https 주소만 골라내고 붙은 조사를 뗀다', () => {
  const U = 'https://www.example.com/p/desk-1';
  assert.deepEqual(links(`이 책상 ${U}, http://a.com javascript:alert(1) https://x`), [U]);
  assert.deepEqual(links('https://s.co.kr/p/1에 https://s.co.kr/소파'), ['https://s.co.kr/p/1', 'https://s.co.kr/소파']);
});
test('사이트는 우리 파일과 내 컴퓨터의 연결 프로그램에만 접속한다', () => {
  const csp = JSON.parse(fs.readFileSync(path.join(__dirname, '../vercel.json'))).headers[0].headers.find(h => h.key === 'Content-Security-Policy').value;
  assert.match(csp, /script-src 'self';/); assert.match(csp, /connect-src 'self' http:\/\/127\.0\.0\.1:47615;/);
});
