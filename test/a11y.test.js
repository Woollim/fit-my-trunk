// 화면 읽기 프로그램: 단추와 입력칸에 이름이 있고, 이름과 설명이 가리키는 자리가 있는지 본다
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'), ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
const LATER = ['playBtn', 'furnBtn', 'pending', 'formBtn', 'seatBtn']; // app.js가 글이나 이름을 넣는 단추

test('id가 겹치지 않고 aria와 label이 가리키는 자리가 있다', () => {
  assert.strictEqual(new Set(ids).size, ids.length);
  for (const [, attr, v] of html.matchAll(/\s(aria-(?:labelledby|describedby|controls)|for|form)="([^"]+)"/g)) for (const id of v.split(' ')) assert.ok(ids.includes(id), `${attr}="${id}"`);
});

test('단추에 이름이 있다', () => {
  for (const [, attrs, body] of html.matchAll(/<button([^>]*)>([\s\S]*?)<\/button>/g)) {
    const id = (attrs.match(/\sid="([^"]+)"/) || [])[1]; if (LATER.includes(id)) continue;
    assert.ok(/aria-label="[^"]+"/.test(attrs) || body.replace(/<svg[\s\S]*?<\/svg>|<[^>]+>/g, '').trim(), attrs);
  }
});

test('입력칸에 이름이 있다', () => {
  const inLabel = [...html.matchAll(/<label[^>]*>[\s\S]*?<\/label>/g)].map(m => m[0]).join('');
  for (const [tag, id] of html.matchAll(/<(?:input|textarea|select)[^>]*\sid="([^"]+)"[^>]*>/g)) assert.ok(/aria-label(ledby)?="/.test(tag) || html.includes(`for="${id}"`) || inLabel.includes(tag), id);
});

test('결과와 싣는 단계를 읽어 주는 자리가 있다', () => { for (const id of ['live', 'playLive']) assert.match(html, new RegExp(`id="${id}" class="sr" role="status"`)); });
