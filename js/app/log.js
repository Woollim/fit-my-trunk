// 이용 기록(로그) 보내기. 방문, 고른 차와 가구, 못 찾은 검색어, 판정, 단추 클릭, 오류를 모아 우리 서버(/api/log)로 보낸다.
// index.html에 log 메타 태그가 있을 때만 켜진다(키가 등록된 배포에서 build-site.js가 넣는다). 쿠키를 쓰지 않고, 번호는 방문마다 새로 만들어 저장하지 않는다.
// 브라우저가 "추적 안 함"을 알리면 보내지 않는다. 남기는 이벤트와 속성은 logrules.js에 있다.
(function (g) {
const R = g.LogRules, on = !!(R && document.querySelector('meta[name="log"]')) && navigator.doNotTrack !== '1' && !navigator.globalPrivacyControl;
const sid = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join('');
const queue = [], once = new Set(); let timer = 0, total = 0, posts = 0;
// same: true면 같은 내용을 이 방문에서 한 번만 남긴다
function send(name, props, same) {
  if (!on || total >= 200) return; // 한 방문에 200건까지만
  const p = R.event(name, props); if (!p) return;
  if (same) { const k = name + JSON.stringify(p); if (once.has(k)) return; once.add(k); }
  total++; queue.push({ e: name, p, t: Date.now() });
  if (queue.length >= R.MAX) flush(); else if (!timer) timer = setTimeout(flush, 4000);
}
function flush(leaving) {
  clearTimeout(timer); timer = 0; if (!queue.length || posts >= 40) { queue.length = 0; return; }
  const body = JSON.stringify({ sid, events: queue.splice(0, R.MAX) }); posts++;
  try { if (leaving && navigator.sendBeacon && navigator.sendBeacon('/api/log', body)) return; fetch('/api/log', { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'text/plain' } }).catch(() => {}); } catch (e) {}
  if (queue.length) timer = setTimeout(flush, 4000);
}
g.Log = { send, flush };
if (!on) return;
addEventListener('pagehide', () => flush(true)); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(true); });
let ref = ''; try { const h = new URL(document.referrer).hostname; if (h !== location.hostname) ref = h; } catch (e) {}
let back = false; try { back = !!localStorage.getItem('fit.state2'); } catch (e) {}
send('visit', { device: matchMedia('(pointer:coarse)').matches && Math.min(innerWidth, innerHeight) < 700 ? 'phone' : 'desktop', ref, shared: /(?:^#|&)car=/.test(location.hash), back });
// 단추는 id만 남긴다. id가 없으면 하는 일(data-a)이나 단추가 든 묶음의 id를 쓴다. 단추에 적힌 글은 남기지 않는다
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('button,a,summary'); if (!b) return;
  const d = b.dataset, box = b.closest('[id]'), tail = d.c && box && box.id === 'cams' ? d.c : d.z || d.step || '';
  const name = b.id || (d.a && 'do:' + d.a.split(':')[0]) || (d.avg !== undefined && 'car-average') || (b.classList.contains('ask-issue') && 'car-issue') || (b.classList.contains('privacy') && 'privacy') || (box && box.id + (tail ? ':' + tail : '')) || '';
  if (name) send('click', { name });
}, true);
let errors = 0; const fail = (msg, at) => { if (errors++ < 5) send('error', { msg: String(msg || '').slice(0, 300), at }, true); };
addEventListener('error', e => { if (e.message) fail(e.message, `${String(e.filename || '').split('/').pop().split('?')[0] || 'page'}:${e.lineno || 0}`); });
addEventListener('unhandledrejection', e => fail((e.reason && e.reason.message) || e.reason, 'promise'));
})(window);
