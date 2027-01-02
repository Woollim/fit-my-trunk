// 이용 기록 받기(/api/log). 브라우저의 log.js가 모아 보낸 이벤트를 검사하고 개인정보를 지운 뒤 PostHog로 넘긴다.
// 브라우저가 PostHog에 직접 닿지 않아 방문자의 IP가 넘어가지 않는다. POSTHOG_KEY가 없으면 아무것도 보내지 않는다. 설명은 docs/logging.md
import '../js/core/logrules.js';
const { LogRules } = globalThis;
const HOST = 'https://eu.i.posthog.com', SIZE = 8192, WINDOW = 600000, PER_IP = 60, PER_DAY = 30000; // 하루 3만 건이면 PostHog의 무료 한도(월 100만 건) 안이다
const BOT = /bot|crawl|spider|slurp|preview|scrap|headless|lighthouse|facebookexternalhit|curl|wget|python|node-fetch/i;
const reply = status => new Response(null, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
// 서버 하나가 기억하는 만큼만 세는 거친 제한이다. 확실한 제한은 Vercel 방화벽 규칙이 맡는다
const hits = new Map(), day = { at: '', n: 0 };
export const reset = () => { hits.clear(); Object.assign(day, { at: '', n: 0 }); };
function limited(ip, now) {
  if (hits.size > 5000) hits.clear();
  const list = (hits.get(ip) || []).filter(t => now - t < WINDOW); if (list.length >= PER_IP) return true;
  hits.set(ip, [...list, now]); return false;
}
const ours = (h, url) => h('sec-fetch-site') ? h('sec-fetch-site') === 'same-origin' : h('referer').startsWith(url.origin + '/'); // api/find.mjs와 같다
export const key = env => { const k = String(env.POSTHOG_KEY || '').trim(); return /^(?!PASTE_)\S+$/i.test(k) ? k : ''; };
const host = env => { try { const u = new URL(String(env.POSTHOG_HOST || HOST).trim()); return u.protocol === 'https:' && /(^|\.)posthog\.com$/.test(u.hostname) ? u.origin : HOST; } catch (e) { return HOST; } };

export async function handle(request, env = process.env, get = fetch, now = Date.now()) {
  if (request.method !== 'POST') return reply(405);
  const h = k => request.headers.get(k) || '', url = new URL(request.url), k = key(env);
  if (!ours(h, url)) return reply(403); // 다른 사이트가 우리 기록을 채우지 못하게 한다
  if (Number(h('content-length')) > SIZE) return reply(413);
  if (!k || BOT.test(h('user-agent')) || !h('user-agent')) return reply(204); // 꺼져 있거나 로봇이면 받은 척만 한다
  if (limited(h('x-real-ip') || 'x', now)) return reply(429);
  let text = ''; try { text = await request.text(); } catch (e) {} if (text.length > SIZE) return reply(413);
  let o = null; try { o = LogRules.batch(JSON.parse(text), now); } catch (e) {} if (!o) return reply(400);
  const today = new Date(now).toISOString().slice(0, 10); if (day.at !== today) Object.assign(day, { at: today, n: 0 });
  if (day.n + o.events.length > PER_DAY) return reply(204); // 하루치를 다 쓰면 내일까지 버린다
  day.n += o.events.length;
  // 방문자의 IP와 브라우저 정보는 넘기지 않는다. sid는 방문마다 브라우저가 새로 만든 임의 번호다
  const id = 'v_' + o.sid, site = url.origin + '/', body = { api_key: k, batch: o.events.map(({ e, p, t }) => ({
    event: e === 'visit' ? '$pageview' : e, distinct_id: id, timestamp: new Date(t).toISOString(),
    properties: { ...p, distinct_id: id, $process_person_profile: false, $geoip_disable: true, $lib: 'fit-log', ...(e === 'visit' && { $current_url: site, $pathname: '/', ...(p.ref && { $referring_domain: p.ref }), ...(p.device && { $device_type: p.device === 'phone' ? 'Mobile' : 'Desktop' }) }) },
  })) };
  try { const r = await get(host(env) + '/batch/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(4000) }); if (!r.ok) console.error('log', r.status); } // 적은 글과 키는 서버 로그에 남기지 않는다
  catch (e) { console.error('log', String(e && e.name).slice(0, 40)); }
  return reply(204);
}
export default { fetch: request => handle(request) };
