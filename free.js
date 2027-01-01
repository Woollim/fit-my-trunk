// 무료 AI로 찾기. 휴대폰처럼 내 컴퓨터의 AI를 쓸 수 없는 곳에서 가구만 찾는다. 키는 서버(api/find.mjs)에 있고, 키를 등록해 배포한 사이트에서만 켜진다.
(function (g) {
if (!g.Connect || !document.querySelector('meta[name="free-ai"]')) return;
async function ask(prompt, job) {
  const p = new URLSearchParams(); if (job.q) p.set('q', job.q.slice(0, 120)); if (job.url) p.set('url', job.url);
  let r, o; try { r = await fetch('/api/find?' + p, { signal: AbortSignal.timeout(70000) }); o = await r.json(); } catch (e) { throw Object.assign(new Error('무료 AI에 닿지 못했어요.'), { manual: true }); }
  if (!r.ok) throw Object.assign(new Error(o.error || '무료 AI에 문제가 생겼어요.'), { manual: true });
  return JSON.stringify(o);
}
Connect.add({ id: 'free', name: '무료 AI', only: 'furn', on: () => true, ask, note: '무료 AI로 찾고', paint: e => { e.innerHTML = '<p>목록에 없는 가구는 무료 AI(Google Gemini)와 웹 검색(Tavily)으로 찾아요. 적은 글이 두 회사로 가고 사람이 볼 수 있으니 이름이나 연락처는 적지 마세요. 만 18세 이상만 쓸 수 있어요.</p>'; } });
})(window);
