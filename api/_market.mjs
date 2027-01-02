// 중고 거래 글에서 제목과 크기만 읽는다(/api/find?url=글 주소). AI와 Tavily를 쓰지 않고, 판매자 이름과 연락처, 설명은 돌려주지도 남기지도 않는다.
// 주소는 market.js가 글 번호로 다시 만든 것만 받는다. 모르는 사이트에는 접속하지 않고, 사이트가 막으면 돌아가지 않고 제목을 적어 달라고 한다
import '../js/core/market.js';
const { Market } = globalThis;
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', times: '×' };
const plain = s => String(s || '').replace(/&(?:#(\d{1,7})|#x([\da-f]{1,6})|([a-z]+));/gi, (m, d, x, n) => { if (n) return ENT[n.toLowerCase()] || ' '; const c = d ? +d : parseInt(x, 16); return c > 0 && c < 0x110000 ? String.fromCodePoint(c) : ' '; });
const attr = (tag, k) => { const m = tag.match(new RegExp(`\\s${k}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i')); return m ? m[1] ?? m[2] : ''; };
const END = { 번개장터: /이 상품과 비슷해요|비슷한 상품|추천 상품/, 중고나라: /고객센터|비슷한 상품|추천 상품/ }; // 이 뒤는 다른 사람의 글이다
// 글에 적힌 크기 [가로, 세로, 높이] mm. 크기가 둘 넘게 적혀 있으면 어느 것인지 알 수 없어 쓰지 않는다
export function sizeIn(text, triples, unboxed) {
  const found = new Map(), t = unboxed(String(text).normalize('NFC')), mm = /단위\s?[:：(]?\s?(?:mm|㎜|밀리)/i.test(t);
  for (const { xs } of triples(t)) {
    const last = xs.map(x => x.unit).filter(Boolean).pop(), big = Math.max(...xs.map(x => x.v)), k = last || (mm || big > 400 ? 1 : 10);
    const v = xs.map((x, i) => Math.round(x.v * (x.unit || (xs.slice(i).find(y => y.unit) || {}).unit || k))), by = {}; xs.forEach((x, i) => { if (x.kind) by[x.kind] = v[i]; });
    if (v.length !== 3 || v.some(x => !(x >= 10 && x <= 4000)) || Math.max(...v) < 150) continue;
    const [w, d] = by.r ? [by.r, by.r] : by.l && by.w && !by.d ? [Math.max(by.l, by.w), Math.min(by.l, by.w)] : by.l && by.d ? [by.l, by.d] : [by.w, by.d];
    found.set([...v].sort((a, b) => a - b).join(), w && d && by.h ? [w, d, by.h] : v);
  }
  return found.size === 1 ? [...found.values()][0] : null;
}
export function parse(html, site, triples, unboxed) {
  const metas = (html.match(/<meta\b[^>]*>/gi) || []).slice(0, 200), meta = k => plain(attr(metas.find(t => (attr(t, 'property') || attr(t, 'name')).toLowerCase() === k) || '', 'content'));
  const raw = (meta('og:title') || plain((html.match(/<title[^>]*>([^<]*)/i) || [])[1])).split(/\s\|\s/)[0].trim(), title = Market.clean(raw);
  if (!title || Market.clean(site) === title || /^(?:번개장터|중고나라)/.test(raw)) return null; // 지워진 글이면 사이트 이름만 나온다
  // 설명은 메타 태그에서 잘리기도 해 본문도 본다. 다른 매물이 시작되는 곳을 모르면 본문은 쓰지 않는다
  const body = plain(html.replace(/<(script|style|head)\b[\s\S]*?<\/\1\s*>/gi, ' ').replace(/<(?:br|\/p|\/div|\/li|\/h\d)\b[^>]*>/gi, '\n').replace(/<[^>]*>/g, ' ')), a = body.indexOf(raw), rest = a < 0 ? '' : body.slice(a), b = rest.search(END[site]);
  return { title, size: sizeIn([raw, b > 0 ? rest.slice(0, Math.min(b, 20000)) : meta('og:description') || meta('description')].join('\n'), triples, unboxed) };
}
// 못 읽으면 null
export async function listing(site, url, get, triples, unboxed) {
  try {
    const r = await get(url, { redirect: 'manual', headers: { 'User-Agent': 'fit-my-trunk/1.0 (+https://fit-my-trunk.vercel.app)', Accept: 'text/html', 'Accept-Language': 'ko' }, signal: AbortSignal.timeout(10000) });
    if (r.status !== 200 || !/text\/html/i.test(r.headers.get('content-type') || '')) { console.error('market', new URL(url).hostname, r.status); return null; }
    let html = '', size = 0; const text = new TextDecoder(); for await (const x of r.body) { size += x.length; html += text.decode(x, { stream: true }); if (size > 3e6) break; }
    return parse(html, site, triples, unboxed);
  } catch (e) { console.error('market', new URL(url).hostname, e.name); return null; }
}
