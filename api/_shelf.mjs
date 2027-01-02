// 찾은 답을 모두가 다시 쓰게 한 달 동안 둔다. Vercel Runtime Cache(무료 요금제는 한 달에 읽기 100만, 쓰기 20만)를 쓰고, 새로 배포해도 남는다.
// 자리가 차면 오래 안 쓴 것부터 지워질 수 있고, 저장소가 없거나 막히면 조용히 새로 찾는다. 누가 찾았는지는 남기지 않고, 찾은 말은 해시로만 쓴다
import { createHash } from 'node:crypto';
const EDITION = 1; // 찾는 법이나 답의 형식을 크게 고치면 올린다. 그러면 옛 답을 쓰지 않는다
const MONTH = 30 * 86400, SIGNED = 2.5 * 864e5; // PR 서명은 사흘 쓸 수 있다(save.mjs의 KEEP)
// @vercel/functions의 getCache와 같은 자리를 읽는다. 최상위에 의존성을 두지 않으려고 쓰는 만큼만 옮겼다(Apache-2.0)
export function shelf(env = process.env) {
  const ctx = globalThis[Symbol.for('@vercel/request-context')], c = ctx && ctx.get && (ctx.get() || {}).cache; if (c) return c;
  const { RUNTIME_CACHE_ENDPOINT: at, RUNTIME_CACHE_HEADERS: h } = env; if (!at || !h) { if (env.VERCEL) console.error('shelf', 'none'); return null; } // 배포된 곳의 기록에 이 줄이 보이면 저장이 안 되고 있는 것이다
  let headers; try { headers = JSON.parse(h); } catch (e) { return null; }
  return {
    get: async k => { const r = await fetch(at + k, { headers, signal: AbortSignal.timeout(1000) }); return r.status === 200 && r.headers.get('x-vercel-cache-state') === 'fresh' ? r.json() : null; },
    set: async (k, v, o) => { await fetch(at + k, { method: 'POST', headers: { ...headers, 'x-vercel-revalidate': String(o.ttl) }, body: JSON.stringify(v), signal: AbortSignal.timeout(1000) }); },
  };
}
// 띄어쓰기, 대소문자, 낱말의 순서가 달라도 같은 말로 본다
const words = s => String(s || '').normalize('NFC').toLowerCase().split(/[\s,]+/).filter(Boolean).sort().join(' ');
export const keyOf = ({ q, car, link, dims }) => 'find-' + createHash('sha256').update(JSON.stringify([EDITION, words(q), words(car), link || '', dims || ''])).digest('hex');
export async function recall(box, key, now, stored) {
  if (!box) return null;
  try {
    const v = await box.get(key); if (!v || !v.o || !(now - v.at < MONTH * 1000)) return null; const o = structuredClone(v.o), list = o.furniture ? o.furniture.items : o.car ? [o.car] : [];
    if (now - v.at > SIGNED) for (const x of list) delete x.save;
    if (o.furniture) o.furniture.items = list.map(x => { const f = x.existing && stored(x.id); return x.existing ? f && { ...f, existing: true } : x; }).filter(Boolean); // 저장소의 가구는 고쳐졌을 수 있어 지금 기록을 쓴다
    return o.furniture && !o.furniture.items.length ? null : o;
  } catch (e) { console.error('shelf', e.name); return null; }
}
export async function keep(box, key, o, now) { if (box) try { await box.set(key, { at: now, o }, { ttl: MONTH }); } catch (e) { console.error('shelf', e.name); } }
