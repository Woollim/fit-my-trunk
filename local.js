// 내 컴퓨터의 Claude Code와 Codex로 찾기. local/bridge.js가 켜져 있을 때만 되고, 주인의 컴퓨터에서만 쓴다.
// 연결 프로그램이 알려 준 주소(#local=...)로 들어온 브라우저에만 연결 칸이 보인다.
(function (g) {
if (!g.Connect) return;
const URL_ = 'http://127.0.0.1:47615', KEY = 'fit.local', NAME = { claude: 'Claude', codex: 'Codex' };
const key = () => { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } }, drop = () => { try { localStorage.removeItem(KEY); } catch (e) {} };
g.addEventListener('hashchange', () => { if (/^#local=[0-9a-f]{32}$/.test(location.hash)) location.reload(); }); // 이미 열린 탭에 연결 주소를 붙여 넣었을 때
let code = (location.hash.match(/^#local=([0-9a-f]{32})$/) || [])[1] || '', ai = {}, msg = '', busy = false;
if (code) history.replaceState(null, '', location.pathname + location.search);

async function call(path, body, ms = 120000) {
  let r; try { r = await fetch(URL_ + path, { method: 'POST', targetAddressSpace: 'loopback', headers: { 'Content-Type': 'application/json', ...(key() && { Authorization: 'Bearer ' + key() }) }, body: JSON.stringify(body || {}), signal: AbortSignal.timeout(ms) }); } catch (e) {
    if (e.name === 'TimeoutError') throw new Error(path === '/ask' ? '내 컴퓨터의 AI가 너무 오래 걸려 멈췄어요.' : '연결 프로그램이 답하지 않아요. 다시 눌러 주세요.');
    ai = {}; throw new Error(await access() === 'denied' ? '크롬이 내 컴퓨터 연결을 막고 있어요. 주소창 왼쪽 아이콘에서 이 기기의 앱 접근을 허용해 주세요.' : '연결 프로그램에 닿지 못했어요. 켜져 있는지 확인하고, 크롬이 물으면 허용을 눌러 주세요.');
  }
  const o = await r.json().catch(() => ({}));
  if (r.status === 401) { drop(); ai = {}; }
  if (!r.ok) throw new Error(o.error || '연결 프로그램에 문제가 생겼어요.');
  return o;
}
// 크롬이 로컬 접속을 허용했는지. 이름을 모르는 브라우저는 빈 값
const access = async () => { try { return (await navigator.permissions.query({ name: 'loopback-network' })).state; } catch (e) { return ''; } };
async function act(f) { if (busy) return; busy = true; msg = '확인하고 있어요.'; Connect.paint(); try { msg = await f() || ''; } catch (e) { msg = e.message; } busy = false; Connect.paint(); }
const found = o => { ai = o.ai || {}; return ai.claude || ai.codex ? '' : '연결됐지만 구독으로 로그인된 AI가 없어요. 터미널에서 claude나 codex를 열어 로그인해 주세요.'; };
const pair = () => act(async () => { try { localStorage.setItem(KEY + '.t', '1'); localStorage.removeItem(KEY + '.t'); } catch (e) { throw new Error('이 브라우저가 저장을 막고 있어 연결할 수 없어요.'); } const o = await call('/pair', { code }); localStorage.setItem(KEY, o.key); code = ''; const m = found(o); if (ai.claude || ai.codex) localStorage.setItem('fit.ai.pick', JSON.stringify(ai.claude ? 'local-claude' : 'local-codex')); if (!m) document.getElementById('ai').open = false; return m || '연결했어요.'; }); // 연결되면 창을 닫아 입력칸을 가리지 않게 한다
const check = () => act(async () => found(await call('/status')));
const forget = () => act(async () => { await call('/forget').catch(() => {}); drop(); ai = {}; return '연결을 끊었어요.'; });

function paint(e) {
  if (!code && !key() && !msg) return;
  const on = Object.keys(NAME).filter(k => ai[k]).map(k => NAME[k]);
  e.innerHTML = '<p></p><p role="status"></p>'; const [p, s] = e.children, add = (t, f, c) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.className = c || ''; b.disabled = busy; b.onclick = f; e.insertBefore(b, s); };
  p.textContent = code ? '내 컴퓨터의 Claude Code와 Codex를 이 화면에 연결할까요? 크롬이 이 기기의 앱에 접근해도 되는지 물으면 허용을 눌러 주세요.' : on.length ? `내 컴퓨터의 ${on.join(', ')}로 찾을 수 있어요. 내 구독 사용량을 씁니다.` : key() ? '내 컴퓨터의 연결 프로그램이 꺼져 있거나 아직 확인하지 않았어요.' : '';
  if (code) add('내 컴퓨터의 AI 연결', pair, 'primary'); else if (key() && !on.length) add('다시 확인', check, 'primary');
  if (!code && key()) add('내 컴퓨터 연결 끊기', forget);
  s.textContent = msg;
}
const ask = k => async prompt => { try { return (await call('/ask', { ai: k, prompt }, 290000)).text; } catch (e) { Connect.paint(); throw Object.assign(e, { manual: true }); } };
for (const k of Object.keys(NAME)) Connect.add({ id: 'local-' + k, name: `내 컴퓨터의 ${NAME[k]}`, on: () => !!ai[k], ask: ask(k), note: `내 컴퓨터의 ${NAME[k]} 구독 사용량을 쓰고`, paint: k === 'claude' ? paint : () => {} });
if (code) { const box = document.getElementById('ai'); if (box) box.open = true; }
// 이미 허용한 브라우저에서만 조용히 확인한다. 허용 창은 버튼을 눌렀을 때만 뜬다
else if (key()) access().then(s => { if (s === 'granted' || s === '') check(); });
})(window);
