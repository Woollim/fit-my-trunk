// TinyFish로 웹을 찾는다(https://docs.tinyfish.ai). 카드 없는 Hobby는 검색 시간당 500번, 페이지 읽기 하루 1,000쪽이 무료이고 넘으면 요금 없이 멈춘다. 키는 TINYFISH_API_KEY
// 답은 Tavily와 같은 꼴({ results: [{ url, title, content, raw_content, images }] })로 바꿔 find.mjs가 가리지 않고 쓰게 한다
const SEARCH = 'https://api.search.tinyfish.ai', FETCH = 'https://api.fetch.tinyfish.ai', READ = 5; // 한 번 찾을 때 여는 쪽 수. 하루 1,000쪽이라 200번쯤 찾는다
let rest = 0; export const reset = () => { rest = 0; };
export const ready = (env, now) => !!env.TINYFISH_API_KEY && now >= rest;
async function call(url, body, env, now, get, ms) {
  const r = await get(url, { method: body ? 'POST' : 'GET', headers: { 'X-API-Key': env.TINYFISH_API_KEY, ...(body && { 'Content-Type': 'application/json' }) }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(ms) });
  if (r.ok) return r.json();
  let why = ''; try { const e = (await r.json()).error || {}; why = (e.details && e.details.reason) || e.code || ''; } catch (e) {}
  console.error('tiny', new URL(url).hostname, r.status, String(why).slice(0, 40)); // 찾은 말과 키는 남기지 않는다
  // 하루치를 다 썼으면 다음 0시(UTC)까지, 키가 틀렸으면 한 시간, 나머지는 1분 쉬고 그동안 Tavily를 쓴다
  rest = now + (why === 'free_allowance_exhausted' ? 864e5 - now % 864e5 : [401, 402, 403].includes(r.status) ? 36e5 : 6e4);
  throw Object.assign(new Error('tiny'), { status: 503, why: 'busy' });
}
export async function open(urls, env, now, get, ms = 25000) {
  const r = await call(FETCH, { urls: urls.slice(0, 10), format: 'markdown', image_links: true, per_url_timeout_ms: Math.max(1000, ms - 3000) }, env, now, get, ms);
  return { results: (Array.isArray(r.results) ? r.results : []).filter(x => x && typeof x.text === 'string').map(x => ({ url: x.url, title: x.title || '', raw_content: x.text, images: Array.isArray(x.image_links) ? x.image_links : [] })) };
}
// first는 찾는 제품으로 보이는 결과를 가리는 함수다. 그런 쪽부터 연다
export async function search(query, { abroad, first }, env, now, get) {
  const r = await call(`${SEARCH}?${new URLSearchParams({ query, ...(!abroad && { location: 'KR', language: 'ko' }) })}`, null, env, now, get, 15000);
  const list = (Array.isArray(r.results) ? r.results : []).filter(x => x && /^https:\/\//.test(x.url || '')).map(x => ({ url: x.url, title: String(x.title || ''), content: String(x.snippet || '') })); if (!list.length) return { results: [] };
  const top = [...list].sort((a, b) => first ? !!first(b) - !!first(a) : 0).slice(0, READ), full = await open(top.map(x => x.url), env, now, get).catch(e => { if (e.why) throw e; return { results: [] }; });
  return { results: list.map(x => { const f = full.results.find(y => y.url === x.url); return f ? { ...x, raw_content: f.raw_content, images: f.images } : x; }) };
}
