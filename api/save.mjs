// 무료 AI가 새로 조사한 가구나 차를 PR로 올린다(/api/save). 올리는 내용은 find가 만들어 서명한 것뿐이라, 이용자가 바꾸거나 지어낸 값은 받지 않는다.
// GitHub App 키가 이 프로젝트에 없으면 서명을 만들지 않고, 그러면 화면도 부르지 않는다. 설정은 docs/free-ai.md
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { toRecord, sameItem, describe } from '../worker/src/record.js';
import { openItemPr, configured as ready, UserError } from '../worker/src/github.js';
import { furniture, vehicles } from '../worker/src/generated.js';
import '../carpicker.js';
import { makerOf, latin } from './_car.mjs';
const { Items, CarModel, CarPicker } = globalThis;

const configured = env => ready(env) && !['GITHUB_APP_ID', 'GITHUB_INSTALLATION_ID', 'GITHUB_PRIVATE_KEY'].some(k => /^\s*PASTE_/i.test(env[k])); // 자리만 만들어 둔 임시 글자는 키가 아니다
const KEEP = 3 * 864e5; // 저장해 둔 답으로도 올릴 수 있게 서명은 사흘 동안 쓴다
const sign = (body, env) => createHmac('sha256', createHash('sha256').update('save|' + env.GITHUB_PRIVATE_KEY).digest()).update(body).digest('base64url');
const norm = s => String(s || '').normalize('NFC').toLowerCase().replace(/[^0-9a-z가-힣]/g, '');
// 블로그나 영상은 제품 정보를 옮겨 적은 글이라 저장소의 출처로 쓰지 않는다
const SELF = /(^|\.)(blog\.[a-z.]+|tistory\.com|brunch\.co\.kr|youtube\.com|youtu\.be|cafe\.naver\.com|instagram\.com|facebook\.com|threads\.net|reddit\.com|pinterest\.[a-z.]+|medium\.com|velog\.io|namu\.wiki|dcinside\.com)$/i;

const CONTACT = /[\w.+-]+(?:@|%40)[\w-]+\.[a-z]|(?<![\d.])(?:\(?0\d{1,3}\)?|\+?82[\s-]?\d{1,2})[\s.)-]{1,3}\d{3,4}[\s.-]{1,3}\d{4}(?!\d)|(?<!\d)1[568]\d{2}[\s-]{1,3}\d{4}(?!\d)|(?<!\d)01\d{8,9}(?!\d)|[?&](?:token|session|sid|user|userid|member|email|key|auth)[\w-]*=/i; // 이메일, 전화번호, 로그인 표
const guard = (text, q) => { const t = norm(text), typed = new Set(String(q).split(/\s+/).map(norm)), fine = w => { const n = norm(w); return !n || t.includes(n) || ![...typed].some(x => x && (x.includes(n) || n.includes(x))); };
  return { only: s => String(s || '').split(/\s+/).filter(fine).join(' ').trim(), whole: s => String(s || '').split(/\s+/).every(fine) }; };
// 찾은 차를 저장소 기록으로 바꾼다. 못 올릴 것이면 null. text는 찾은 페이지 전체의 글
export function packCar(car, text, q, by, env, now = Date.now()) {
  const m = makerOf(car.maker), { whole } = guard(text, q), names = latin(car), when = CarPicker.range(car.generation); if (!configured(env) || !m || !when || CarPicker.twin(vehicles, car)) return null; // 세대를 모르면 어느 차의 치수인지 알 수 없다
  const dims = Object.fromEntries(Object.entries(car.dims).filter(([, d]) => d.quote && !SELF.test(new URL(d.url).hostname) && !CONTACT.test(d.quote + ' ' + d.url)));
  if (![car.model, car.generation].every(whole) || (names && !whole(names.model))) return null;
  const { rec } = CarModel.fromSearch({ ...car, dims }), { origin, ...o } = rec, tail = names ? names.model : createHash('sha256').update(norm(car.model)).digest('hex').slice(0, 6);
  Object.assign(o, { id: [m.slug, tail, when[0]].join('-').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60), aliases: o.aliases.filter(a => whole(a) && !CONTACT.test(a)) });
  if (CONTACT.test(JSON.stringify([o.model, o.generation, o.aliases])) || Items.check('vehicles', o, vehicles).length || vehicles.some(v => v.id === o.id)) return null;
  const body = Buffer.from(JSON.stringify({ kind: 'vehicles', rec: o, quotes: Object.fromEntries(Object.keys(o.dims).map(k => [k, dims[k].quote])), by, until: now + KEEP })).toString('base64url');
  return body.length < 12000 ? body + '.' + sign(body, env) : null;
}
// 찾은 가구를 저장소 기록으로 바꾼다. 못 올릴 것이면 null. text는 출처 페이지의 글, q는 이용자가 적은 글
export function pack(item, text, q, by, env, now = Date.now()) {
  if (!configured(env) || item.existing || !item.quote || item.quote.length > 200 || SELF.test(new URL(item.url).hostname)) return null;
  // 이용자가 적은 말은 출처 페이지에도 있을 때만 넣는다. 이름이나 연락처가 PR에 들어가는 것을 막는다
  const { only, whole } = guard(text, q);
  const seen = item.apart && item.apart.source === 'official' && item.apart.quote && !CONTACT.test(item.apart.quote), list = seen && item.apart.parts.every(x => x.source === 'official' && x.quote && whole(x.name)) ? item.apart.parts : [];
  // 영문이 없는 이름은 짧은 표시로 가린다. AI가 준 id는 이용자가 적은 말이 섞일 수 있어 쓰지 않는다
  const label = item.brand + ' ' + item.model, slug = label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 36), id = [slug, /[가-힣]/.test(label) && createHash('sha256').update(norm(label)).digest('hex').slice(0, 6), item.parts.map(p => [p.w, p.d, p.h].map(Math.round).join('x'))[0]].filter(Boolean).join('-');
  if (![item.brand, item.model, ...item.parts.map(x => x.name)].every(whole)) return null;
  const rec = toRecord('furniture', { id, name: only(item.name).slice(0, 60) || item.model, brand: item.brand, model: item.model, aliases: (Array.isArray(item.aliases) ? item.aliases : []).filter(a => typeof a === 'string' && a.length <= 40 && whole(a) && !CONTACT.test(a)).slice(0, 6), url: item.url, keepUpright: item.keepUpright, parts: item.parts, shape: item.shape,
    apart: seen ? { source: 'official', url: item.apart.url, tools: whole(item.apart.tools) ? item.apart.tools : '', parts: list } : undefined });
  if (CONTACT.test(JSON.stringify([rec, item.quote, ...list.map(x => x.quote)])) || /:\/\//.test([rec.name, rec.brand, rec.model, ...rec.aliases || []].join(' '))) return null;
  if (Items.check('furniture', rec, furniture).length || furniture.some(f => f.id === id)) return null;
  const quotes = seen ? Object.fromEntries([['분해 가능', item.apart.quote], ...list.map(x => ['분해: ' + x.name, x.quote])]) : {};
  const body = Buffer.from(JSON.stringify({ rec, quote: item.quote, quotes, by, until: now + KEEP })).toString('base64url');
  return body.length < 12000 ? body + '.' + sign(body, env) : null;
}
export function unpack(token, env, now = Date.now()) {
  const [body, mac, more] = String(token).split('.'); if (!body || !mac || more) return null;
  const a = Buffer.from(mac), b = Buffer.from(sign(body, env)); if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const o = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')); return o.until > now ? o : null;
}
const yes = why => ({ result: '확인함', why }), CHECKS = {
  source: yes('사이트 서버가 받은 출처 페이지의 글에서 위 문구를 그대로 뽑았다'), target: yes('출처 페이지의 글에 이 모델명이 있다'),
  method: { result: '확인 못 함', why: 'AI가 완제품의 바깥 치수로 골랐고, 포장 크기라고 적힌 값은 뺐다. 사람이 보지는 않았다' },
  estimate: yes('페이지에 적힌 치수만 넣고 추정한 부품은 뺐다. 생김새는 그림용이다'), privacy: yes('이용자가 적은 글은 넣지 않고, 출처는 주소와 짧은 한 줄만 적었다'),
};
const CAR_CHECKS = { ...CHECKS, target: { result: '확인 못 함', why: '출처의 제목이나 문구 둘레에 이 차 이름이 있다. 세대가 맞는지는 사람이 보지 않았다' },
  method: { result: '확인 못 함', why: '문구에 적힌 이름(폭, 깊이, 높이)과 항목이 맞는 값만 넣었다. 어디부터 쟀는지 사람이 보지는 않았다' }, estimate: yes('페이지에 적힌 치수만 넣고 못 찾은 항목은 뺐다') };
const saveCar = (o, env) => openItemPr(env, 'vehicles', o.rec.id, old => old ? null : describe('vehicles', null, o.rec, { quotes: o.quotes, checks: CAR_CHECKS, by: o.by, via: '사이트의 무료 AI', why: '이용자가 찾은 차가 목록에 없어 사이트의 무료 AI가 조사했어요.' }), { once: p => String(p.body).includes(`- 차: ${[o.rec.maker, o.rec.model, o.rec.generation].join(' ')}\n`) });
// 이미 올린 적이 있으면(닫힌 것도) 다시 올리지 않는다
export const save = (o, env) => o.kind === 'vehicles' ? saveCar(o, env) : openItemPr(env, 'furniture', o.rec.id, old => old ? null : describe('furniture', null, o.rec, { quote: o.quote, quotes: o.quotes, checks: CHECKS, by: o.by, via: '사이트의 무료 AI', why: '이용자가 찾은 가구가 목록에 없어 사이트의 무료 AI가 조사했어요.' }), { once: p => String(p.body).includes(o.rec.url.replace(/\(/g, '%28').replace(/\)/g, '%29')) && String(p.body).includes(Items.sizeOf(o.rec.parts[0])) }); // id가 달라도 출처와 크기가 같으면 같은 가구다

const reply = (status, o) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
const hits = new Map();
export async function handle(request, env = process.env, now = Date.now(), put = save) {
  const h = k => request.headers.get(k) || '', url = new URL(request.url), ip = h('x-real-ip') || 'x';
  if (request.method !== 'POST') return reply(405, { saved: false });
  if (!configured(env)) return reply(503, { saved: false });
  if (h('sec-fetch-site') ? h('sec-fetch-site') !== 'same-origin' : h('origin') !== url.origin) return reply(403, { saved: false });
  const text = await request.text(), o = text.length < 13000 ? unpack(text, env, now) : null; if (!o) return reply(400, { saved: false });
  if (hits.size > 5000) hits.clear(); const mine = (hits.get(ip) || []).filter(t => now - t < 600000); if (mine.length >= 5) return reply(429, { saved: false }); hits.set(ip, [...mine, now]);
  try { const r = await put(o, env); return reply(200, { saved: !r.same, ...(r.url && { url: r.url }) }); }
  catch (e) { if (!(e instanceof UserError)) console.error('save', String(e && e.message).slice(0, 200)); return reply(503, { saved: false }); }
}
export default { fetch: request => handle(request) };
export { furniture, sameItem };
