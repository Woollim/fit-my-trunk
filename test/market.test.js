// 중고 거래 글의 주소에서 가구를 알아내는지, 제목과 크기 말고는 내보내지 않는지 본다. 밖으로 나가는 요청은 모두 흉내 낸다
const test = require('node:test'), assert = require('node:assert/strict');
const { of, clean, vague } = require('../js/core/market.js');
const B = 'https://m.bunjang.co.kr/products/123', J = 'https://web.joongna.com/product/456';
const html = (title, desc, body = '') => new Response(`<html><head><title>${title}</title><meta content="${title}" property="og:title"/><meta property="og:description" content="${desc}"></head><body><script>var x="1x2x3"</script>${body}</body></html>`, { headers: { 'content-type': 'text/html; charset=utf-8' } });
async function ask(url, res) {
  const m = await import('../api/find.mjs'), seen = []; m.reset(0);
  const r = await m.handle(new Request('https://fit.test/api/find?url=' + encodeURIComponent(url), { headers: { 'sec-fetch-site': 'same-origin', 'x-vercel-ip-country': 'KR' } }), { TAVILY_API_KEY: 't', GEMINI_API_KEY: 'g' }, async (u, o) => { seen.push([u, o]); return res(); });
  return { seen, status: r.status, body: await r.json() };
}
test('글 주소를 알아보고 글 번호로 주소를 다시 만든다', () => {
  assert.equal(of('https://m.bunjang.co.kr/products/123?utm=1').read, B); assert.equal(of('https://web.joongna.com/product/456?a=b').read, J);
  const d = of('https://www.daangn.com/kr/buy-sell/' + encodeURIComponent('이케아-미케-책상-팝니다-jcr2b14qzake') + '/'); assert.equal(d.title, '이케아 미케 책상'); assert.equal(d.read, '');
  for (const u of ['https://www.daangn.com/articles/120839056', 'https://www.daangn.com/kr/buy-sell/s/abc12345/', 'https://www.daangn.com/kr/buy-sell/jcr2b14qzake/', 'https://www.daangn.com/kr/buy-sell/%E0%A4%A', 'https://m.bunjang.co.kr/search/products?q=1']) { const o = of(u); assert.equal(o.title, '', u); assert.equal(o.read, '', u); }
  for (const u of ['https://www.ikea.com/kr/ko/p/1', 'https://bunjang.co.kr.evil.com/products/1', 'https://evildaangn.com/1', '이케아']) assert.equal(of(u), null, u);
});
test('제목에서 파는 말과 연락처를 빼고, 종류뿐인 제목을 가려낸다', () => {
  for (const [a, b] of [['[급처] 이케아 말름 6칸 서랍장 팝니다!! 5만원', '이케아 말름 6칸 서랍장'], ['데스커 DSAD112M 책상 ★상태 A급★ 010-1234-5678', '데스커 DSAD112M 책상'], ['책상 1200x600x720 판매합니다', '책상 1200x600x720'], ['시디즈 T50 (화이트) 50,000원 네고가능', '시디즈 T50 화이트']]) assert.equal(clean(a), b);
  for (const t of ['', '책상', '원목 4인용 식탁', '화이트 책상 의자 세트']) assert.equal(vague(t), true, t); for (const t of ['이케아 책상', '말름 6칸 서랍장']) assert.equal(vague(t), false, t);
});
test('글의 제목과 크기만 돌려주고 AI와 Tavily를 부르지 않는다', async () => {
  const body = '<h1>이케아 미케 책상</h1><p>판매자 홍길동 010-1234-5678</p><p>가로 105 세로 50<br>높이 75 입니다</p><h3>이 상품과 비슷해요</h3><p>선반 100x45x164cm</p>';
  const r = await ask(B + '?x=1', () => html('이케아 미케 책상 | 사무용가구 | 번개장터 중고거래', '설명', body)); assert.equal(r.status, 200);
  assert.deepEqual(r.body, { listing: { title: '이케아 미케 책상', size: [1050, 500, 750] } }); assert.deepEqual(r.seen.map(x => x[0]), [B]); assert.equal(r.seen[0][1].redirect, 'manual');
  assert.deepEqual((await ask(J, () => html('책상 팝니다 &amp; 의자', '1200*600*720'))).body.listing, { title: '책상 의자', size: [1200, 600, 720] });
});
test('크기를 정할 수 없으면 비운다', async () => {
  for (const d of ['크기 몰라요', '책상 1200x600x720 서랍장 400x500x600', '포장 크기 1200x600x150mm', '1200x600']) assert.equal((await ask(J, () => html('미케 책상', d))).body.listing.size, null, d);
  assert.equal((await ask(B, () => html('미케 책상', '설명', '<p>미케 책상</p><p>다른 글 100x45x164cm</p>'))).body.listing.size, null); // 다른 매물이 시작되는 곳을 모른다
});
test('읽지 못한 글과 당근 글은 제목을 적어 달라고 한다', async () => {
  for (const res of [() => new Response('', { status: 403 }), () => new Response(null, { status: 302, headers: { location: 'https://evil.example' } }), () => html('번개장터', ''), () => { throw new Error('x'); }]) { const r = await ask(B, res); assert.equal(r.status, 502); assert.equal(r.body.code, 'none'); assert.equal(r.seen.length, 1); }
  const d = await ask('https://www.daangn.com/articles/1', () => html('책상', '')); assert.equal(d.status, 400); assert.equal(d.seen.length, 0);
});
