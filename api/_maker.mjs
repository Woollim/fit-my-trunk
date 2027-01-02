// 제조사 공식 사이트에서 제품 페이지를 바로 찾는다. 웹 검색(Tavily, TinyFish)의 횟수를 쓰지 않는다.
// 아래 세 곳은 2027-01-02에 robots.txt가 여기서 여는 쪽을 막지 않는 것을 확인했다. 이케아는 검색 화면을 막아 두어 사이트맵의 주소(_ikea.mjs)만 쓴다.
// 정해진 주소만 열고, 막히거나 늦으면 돌아가지 않고 빈 목록을 준다. 그러면 find.mjs가 웹 검색으로 넘어간다
import IKEA from './_ikea.mjs';
const AGENT = { 'User-Agent': 'fit-my-trunk/1.0 (+https://fit-my-trunk.vercel.app)', Accept: 'text/html,application/xml', 'Accept-Language': 'ko' };
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', times: '×' };
const plain = s => String(s || '').replace(/<(script|style|noscript)\b[\s\S]*?<\/\1\s*>/gi, ' ').replace(/<(?:br|\/p|\/div|\/li|\/h\d|\/tr|\/td|\/dd|\/dt)\b[^>]*>/gi, '\n').replace(/<[^>]*>/g, ' ')
  .replace(/&(?:#(\d{1,7})|#x([\da-f]{1,6})|([a-z]+));/gi, (m, d, x, n) => { if (n) return ENT[n.toLowerCase()] || ' '; const c = d ? +d : parseInt(x, 16); return c > 0 && c < 0x110000 ? String.fromCodePoint(c) : ' '; }).replace(/[ \t\r\u00a0]+/g, ' ').replace(/ ?\n[\s]*/g, '\n').trim();
// until을 만나면 그만 읽는다. 이케아는 제목만 볼 때 앞부분만 받는다
async function open(url, get, { until, ms = 9000, max = 4e6 } = {}) {
  try {
    const r = await get(url, { headers: AGENT, signal: AbortSignal.timeout(ms) }); if (r.status !== 200 || (r.url && new URL(r.url).hostname !== new URL(url).hostname)) { console.error('maker', new URL(url).hostname, r.status); return ''; }
    let t = '', n = 0; const d = new TextDecoder(); for await (const x of r.body) { n += x.length; t += d.decode(x, { stream: true }); if (n > max || (until && t.includes(until))) break; } return t;
  } catch (e) { console.error('maker', new URL(url).hostname, e.name); return ''; }
}
const titleOf = html => plain((html.match(/<title[^>]*>([^<]*)/i) || [])[1]), photoOf = html => { const m = html.match(/<meta[^>]+property="og:image"[^>]+content="(https:[^"]{1,500}\.(?:jpe?g|png))"/i); return m ? [m[1]] : []; };
const n = s => Number(String(s || '').replace(/,/g, '')), whole = s => s && s.w > 0 && s.d > 0 && s.h > 0 ? s : null;
// size는 표에 적힌 완제품의 크기(mm)다. AI가 막혔을 때 이 값으로 답한다
const made = (url, title, text, html, brand, model, size) => ({ url, title, text, photos: photoOf(html), shots: [], brand, model, size: whole(size) });

// ---- 이케아. 치수 탭에 완제품과 포장의 크기가 따로 적혀 있다
const KINDS = [[/책상|데스크|desk/i, /desk/], [/책장|bookcase/i, /bookcase/], [/서랍/, /chest|drawer/], [/옷장|wardrobe/i, /wardrobe/], [/암체어|안락|흔들|의자|체어|chair/i, /chair/], [/소파|sofa/i, /sofa|seat|chaise/], [/침대협탁|협탁|사이드테이블/, /bedside|side-table|nightstand|chest/], [/침대|bed/i, /bed/], [/화장대/, /dressing/], [/식탁|테이블|table/i, /table/], [/거실장|tv/i, /tv/], [/트롤리|카트/, /trolley/], [/스툴|발받침/, /stool/], [/벤치/, /bench/], [/선반/, /shel|bookcase/], [/수납|캐비닛|캐비넷|장식장|찬장/, /cabinet|storage|shel|sideboard/]];
const SERIES = IKEA.trim().split('\n').map(l => l.split(' ')).map(([ko, en, ...slugs]) => ({ ko, en, slugs })), ROOT = 'https://www.ikea.com/kr/ko/p/';
export function ikeaLinks(q) {
  const brand = /이케아|ikea/i.test(q), low = q.toLowerCase().normalize('NFC'), words = low.replace(/이케아|ikea/g, ' ').split(/[^0-9a-z가-힣]+/).filter(Boolean);
  // 브랜드를 적지 않았으면 첫 낱말이 시리즈 이름일 때만 본다. 다른 회사 제품의 이름과 겹칠 수 있다
  const fit = s => brand ? words.some(w => w === s.ko || w === s.en || (s.ko.length > 1 && w.startsWith(s.ko))) : words[0] === s.ko || (words[0] === s.en && s.en.length > 3);
  const s = SERIES.filter(fit).sort((a, b) => b.ko.length - a.ko.length)[0]; if (!s) return [];
  const kind = KINDS.find(([k]) => k.test(low.replace(s.ko, ' '))), only = kind ? s.slugs.filter(x => kind[1].test(x)) : s.slugs;
  return only.map(x => `${ROOT}${s.en}-${x}/`); // 그 종류가 지금 국내에 없으면 비워 웹 검색에 맡긴다
}
export function ikeaPage(url, html) {
  html = html.replace(/\u00a0|&nbsp;/g, ' ');
  const rows = [...html.matchAll(/measurement-name">([^<]{1,40})<\/span><span[^>]*measurement-value">([^<]{1,40})</g)].map(m => [plain(m[1]), plain(m[2])]), title = titleOf(html).replace(/\s*-\s*IKEA.*$/, ''), model = title.split(',')[0].trim(); if (!rows.length || !title) return null;
  const mm = (...k) => { for (const x of k) { const r = rows.find(y => y[0] === x), m = r && r[1].match(/^([\d.,]+) ?(mm|cm)$/); if (m) return Math.round(n(m[1]) * (m[2] === 'cm' ? 10 : 1)); } return 0; }, main = r => /^(?:프레임,? ?)?(?:폭|깊이|높이|길이|지름)$/.test(r[0]);
  const packs = html.split(/package-measurement-card"/).slice(1, 14).map(c => { const v = k => (c.match(new RegExp(`package-measurement-label">${k}: ?</span>\\s*([\\d.]+) ?cm`)) || [])[1]; return [v('폭'), v('길이'), v('높이')]; }).filter(p => p.every(Boolean));
  const text = [title, ...rows.filter(main), ...rows.filter(r => !main(r)).slice(0, 20)].map(r => Array.isArray(r) ? r.join(' ') : r).concat(packs.map(p => `포장 크기 ${p.join(' x ')} cm`), /조립 방법/.test(html) ? ['조립 방법'] : []).join('\n'), dia = mm('지름');
  return { ...made(url, title, text, html, 'IKEA', model, { w: mm('폭', '프레임 폭') || dia, d: mm('깊이', '길이', '프레임, 깊이') || dia, h: mm('최대 높이', '높이', '프레임 높이') }), packs: packs.length };
}
async function ikea(q, get) {
  const links = ikeaLinks(q).sort((a, b) => /-s\d+\/$/.test(a) - /-s\d+\/$/.test(b)).slice(0, 24); if (!links.length) return [];
  const heads = (await Promise.all(links.map(async url => ({ url, title: titleOf(await open(url, get, { until: '</title>', ms: 6000, max: 60000 })) })))).filter(x => x.title);
  const want = [...q.matchAll(/\d+(?:\.\d+)?/g)].map(m => Number(m[0])).filter(v => v >= 20), of = t => [...t.matchAll(/\d+(?:\.\d+)?/g)].map(m => Number(m[0])), hit = t => want.filter(v => of(t).some(x => Math.abs(x - v) < 1 || Math.abs(x * 10 - v) < 10)).length, max = Math.max(0, ...heads.map(x => hit(x.title)));
  const seen = new Set(), picked = heads.filter(x => hit(x.title) === max).filter(x => { const p = x.title.split(','), k = p[0] + of(p.slice(1).join(',')).join('x'); return !seen.has(k) && seen.add(k); }).slice(0, 5); // 색만 다른 것은 하나만 연다
  return (await Promise.all(picked.map(async x => ikeaPage(x.url, await open(x.url, get))))).filter(Boolean);
}

// ---- 일룸. 검색 화면의 결과에서 제품 번호를 얻고, 상품필수정보의 크기를 읽는다
const ILOOM = 'https://www.iloom.com/product/detail.do?productCd=', tight = s => s.toLowerCase().replace(/[^0-9a-z가-힣]/g, '');
export function iloomPage(url, html) {
  const title = titleOf(html).split(' | ')[0].trim(), m = plain(html).match(/크기\(mm\)[^\n]*\n\s*(\d[\d,]*)\s?[*xX×]\s?(\d[\d,]*)\s?[*xX×]\s?(\d[\d,]*)\s*(?:\n|$)/); if (!m || !title) return null; // "상세페이지 참조"라고만 적은 제품이 많다
  return made(url, title, `${title}\n크기(mm) ${m.slice(1).join(' x ')}mm`, html, '일룸', title.replace(/^일룸\s*/, ''), { w: n(m[1]), d: n(m[2]), h: n(m[3]) });
}
async function iloom(q, get) {
  const words = q.replace(/일룸|iloom/gi, ' ').split(/\s+/).filter(Boolean); if (!words.length) return [];
  const html = await open(`https://www.iloom.com/mainSearch/searchList.do?keyword=${encodeURIComponent(words.join(' '))}&sort=0&page=1`, get), list = [...html.matchAll(/alt="([^"]{1,200})"\s+onClick='goDetail\(this\.id\)'\s+id='([A-Z0-9]{4,20})'/g)];
  const hit = list.filter(m => words.every(w => tight(m[1]).includes(tight(w)))).slice(0, 5); return (await Promise.all(hit.map(async m => iloomPage(ILOOM + m[2], await open(ILOOM + m[2], get))))).filter(Boolean);
}

// ---- LG전자. 모델명이 있으면 사이트맵에서 그 모델의 쪽을 찾는다
let models = { at: 0, map: new Map() }; export const forget = () => { models = { at: 0, map: new Map() }; };
export function lgPage(url, html) {
  const title = titleOf(html).split(' | ').slice(0, 2).join(' '), m = plain(html).match(/제품 크기 ?\(W ?x ?H ?x ?D, ?mm\)\n?\s*(\d[\d,]*)\s?[xX×*]\s?(\d[\d,]*)\s?[xX×*]\s?(\d[\d,]*)\s*(?:\n|$)/i); if (!m || !title) return null;
  const [w, h, d] = m.slice(1).map(n); return made(url, title, `${title}\n제품 크기 가로 ${w}mm 높이 ${h}mm 깊이 ${d}mm`, html, 'LG전자', url.split('/').pop(), { w, d, h });
}
async function lg(q, get) {
  const code = (q.match(/(?<![a-z\d])(?=[a-z\d-]*\d)(?=[a-z\d-]*[a-z])[a-z\d][a-z\d-]{4,}/gi) || []).map(tight); if (!code.length) return [];
  if (Date.now() - models.at > 864e5) { const t = await open('https://www.lge.co.kr/sitemap_product-detail-list.xml', get), map = new Map([...t.matchAll(/<loc>(https:\/\/www\.lge\.co\.kr\/product\/(?!care-solutions\/)[a-z0-9/-]+)<\/loc>/gi)].map(m => [tight(m[1].split('/').pop()), m[1]])); if (!map.size) return []; models = { at: Date.now(), map }; }
  const url = code.map(c => models.map.get(c)).find(Boolean), p = url && lgPage(url, await open(url, get)); return p ? [p] : [];
}

const PAGE = [[/^https:\/\/www\.ikea\.com\/kr\/ko\/p\/[a-z0-9-]+\/?$/, ikeaPage], [/^https:\/\/www\.iloom\.com\/product\/detail\.do\?productCd=[A-Z0-9]{4,20}$/, iloomPage], [/^https:\/\/www\.lge\.co\.kr\/product\/[a-z0-9/-]+$/i, lgPage]];
// 가구 이름이나 제조사의 제품 주소로 찾은 페이지들. 없으면 빈 목록
export async function direct(q, link, get = fetch) {
  try {
    if (link) { const clean = link.split('#')[0].replace(/[?&](?:utm_[a-z]+|gclid|fbclid)=[^&]*/g, ''), p = PAGE.find(([re]) => re.test(clean)), x = p && p[1](clean, await open(clean, get)); return x ? [x] : []; }
    if (/일룸|iloom/i.test(q)) return await iloom(q, get);
    if (/엘지|디오스|트롬|휘센|(?<![a-z])lg/i.test(q)) return await lg(q, get);
    return await ikea(q, get);
  } catch (e) { console.error('maker', String((e && e.message) || '').slice(0, 80)); return []; }
}
