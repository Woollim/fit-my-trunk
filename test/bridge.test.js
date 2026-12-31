const test = require('node:test'), assert = require('node:assert'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { createBridge, run, tidy, keyFile, cleanEnv, AI, forbidden, explain, exec } = require('../local/bridge.js');
const SITE = 'https://site.test';
async function open(t, more) {
  let saved = []; const b = createBridge({ origins: [SITE], port: 0, keys: { list: () => saved, save: v => { saved = v; } }, findAi: async () => ({ claude: true, codex: false }), runAi: async (n, p) => n + ':' + p, ...more });
  await b.listen(); t.after(() => { b.server.closeAllConnections(); b.server.close(); }); const port = b.server.address().port;
  const post = (url, body, h = {}, method = 'POST') => new Promise((ok, no) => { const r = http.request({ port, host: '127.0.0.1', path: url, method, headers: { Origin: SITE, Host: '127.0.0.1:' + port, 'Content-Type': 'application/json', ...h } }, s => { let d = ''; s.on('data', x => d += x); s.on('end', () => ok({ status: s.statusCode, headers: s.headers, body: d ? JSON.parse(d) : null })); }); r.on('error', no); r.end(typeof body === 'string' ? body : JSON.stringify(body || {})); post.last = r; });
  const key = async () => ({ Authorization: 'Bearer ' + (await post('/pair', { code: b.state.code })).body.key });
  return { b, post, key, saved: () => saved, port };
}
test('다른 사이트와 다른 Host는 막는다', async t => {
  const { post } = await open(t);
  for (const h of [{ Origin: 'https://evil.test' }, { Origin: 'null' }, { Host: 'evil.test' }, { Host: 'localhost:1' }]) { const r = await post('/status', {}, h); assert.equal(r.status, 403); assert.equal(r.headers['access-control-allow-origin'], undefined); }
  const r = await post('/ask', '', {}, 'OPTIONS'); assert.equal(r.status, 204); assert.equal(r.headers['access-control-allow-origin'], SITE);
});
test('연결 주소는 한 번만 쓰고, 다섯 번 틀리면 잠근다', async t => {
  const a = await open(t), code = a.b.state.code, k = await a.key();
  assert.equal((await a.post('/pair', { code })).status, 403); assert.deepEqual((await a.post('/status', {}, k)).body.ai, { claude: true, codex: false });
  assert.ok(!JSON.stringify(a.saved()).includes(k.Authorization.slice(7)), '열쇠 원문을 저장하지 않는다');
  const c = await open(t); for (let i = 0; i < 5; i++) assert.equal((await c.post('/pair', { code: 'x' })).status, 403);
  assert.equal((await c.post('/pair', { code: c.b.state.code })).status, 403);
});
test('열쇠가 있어야 AI를 부르고, 끊으면 다시 막힌다', async t => {
  const { post, key } = await open(t); assert.equal((await post('/ask', { ai: 'claude', prompt: 'a' })).status, 401);
  const k = await key(); assert.equal((await post('/ask', { ai: 'claude', prompt: 'a' }, k)).body.text, 'claude:a');
  for (const o of [{ ai: 'sh', prompt: 'a' }, { ai: 'constructor', prompt: 'a' }, { ai: 'claude', prompt: '' }, { ai: 'claude' }, '{']) assert.equal((await post('/ask', o, k)).status, 400);
  assert.equal((await post('/ask', { ai: 'claude', prompt: 'a'.repeat(200000) }, k)).status, 413);
  assert.equal((await post('/ask', { ai: 'claude', prompt: 'a' }, { ...k, 'Content-Type': 'text/plain' })).status, 405);
  await post('/forget', {}, k); assert.equal((await post('/status', {}, k)).status, 401);
});
test('화면을 닫으면 AI를 멈추고, 동시에 둘까지만 돈다', async t => {
  let stopped = 0; const { post, key } = await open(t, { runAi: (n, p, s) => new Promise((_, no) => s.addEventListener('abort', () => { stopped++; no(Object.assign(new Error('x'), { status: 502 })); })) }), k = await key();
  const a = post('/ask', { ai: 'claude', prompt: 'a' }, k).catch(() => {}), ra = post.last, b = post('/ask', { ai: 'codex', prompt: 'a' }, k).catch(() => {}), rb = post.last; await new Promise(r => setTimeout(r, 50));
  assert.equal((await post('/ask', { ai: 'claude', prompt: 'a' }, k)).status, 429); ra.destroy(); rb.destroy(); await Promise.all([a, b]); await new Promise(r => setTimeout(r, 50)); assert.equal(stopped, 2);
});
test('AI에는 웹 도구만 주고, 키와 서버 주소 환경 변수는 넘기지 않는다', () => {
  const c = AI.claude.args(), x = AI.codex.args(); assert.equal(c[c.indexOf('--tools') + 1], 'WebSearch,WebFetch'); for (const f of ['--restricted', '--safe-mode', '--strict-mcp-config']) assert.ok(c.includes(f));
  for (const f of ['shell_tool', 'unified_exec', 'apps', 'plugins', 'hooks']) assert.equal(x[x.indexOf(f) - 1], '--disable'); assert.equal(x[x.indexOf('-s') + 1], 'read-only');
  assert.deepEqual(cleanEnv({ PATH: 'p', HOME: 'h', ANTHROPIC_API_KEY: '1', ANTHROPIC_BASE_URL: '1', OPENAI_API_KEY: '1', CODEX_API_KEY: '1', CLAUDE_CODE_USE_BEDROCK: '1', CODEX_HOME: 'c' }), { PATH: 'p', HOME: 'h', CODEX_HOME: 'c' });
});
test('CLI의 답과 오류를 읽는다', async () => {
  assert.equal(AI.claude.read('{"is_error":false,"result":"{}"}'), '{}'); assert.throws(() => AI.claude.read('{"is_error":true,"result":"Not logged in"}'), /Not logged/);
  const l = (...o) => o.map(x => JSON.stringify(x)).join('\n'), say = text => ({ type: 'item.completed', item: { type: 'agent_message', text } });
  assert.equal(AI.codex.read(l({ type: 'turn.started' }, say('찾는 중'), say('{"a":1}'))), '{"a":1}'); assert.throws(() => AI.codex.read(l({ type: 'turn.failed', error: { message: '401' } })), /401/);
  assert.throws(() => AI.codex.read(l({ type: 'item.started', item: { type: 'command_execution' } }, say('{}')))); assert.ok(!forbidden(say('x')));
  assert.match(explain('codex', '401 Unauthorized'), /로그인/); assert.match(explain('claude', 'x'), /끝내지/);
  const r = await exec(process.execPath, ['-e', 'process.stdin.pipe(process.stdout)'], { input: '안녕' }); assert.equal(r.out, '안녕'); assert.equal((await exec(process.execPath, ['-e', 'setInterval(()=>{},9)'], { timeout: 200 })).why, 'timeout');
});
test('열쇠 파일은 주인만 읽는다', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'k-')), f = path.join(d, 'a', 'keys.json'), k = keyFile(f); assert.deepEqual(k.list(), []); k.save(['a']); assert.deepEqual(k.list(), ['a']); assert.equal(fs.statSync(f).mode & 0o777, 0o600); fs.rmSync(d, { recursive: true });
});
test('빠진 괄호를 채우고, 답이 JSON이 아니면 한 번만 더 묻는다', async () => {
  assert.equal(tidy('답: ```json\n{"a":1}\n```'), '{"a":1}'); assert.equal(tidy('{"a":{"b":[{"c":"}"}],"e":""}'), '{"a":{"b":[{"c":"}"}],"e":""}}'); for (const x of ['', '없음', '{"a":1]}', '{a}', '{"p":[{"n":"a"},{"n":"b","w":2']) assert.equal(tidy(x), null);
  let n = 0; assert.equal(await run('claude', 'p', null, async () => ++n > 1 ? '{"ok":1}' : '모름'), '{"ok":1}'); n = 0; await assert.rejects(run('claude', 'p', null, async () => { n++; return '모름'; }), /읽지 못했어요/); assert.equal(n, 2);
});
test('구독 로그인만 쓰고, 자세한 출력 설정도 읽는다', () => {
  const c = AI.claude.plan, x = AI.codex.plan; assert.ok(c('{"loggedIn":true,"authMethod":"claude.ai"}')); for (const s of ['{"loggedIn":true,"authMethod":"api_key"}', '{"loggedIn":true,"authMethod":"claude.ai","apiKeySource":"/login managed key"}', '{"loggedIn":false,"authMethod":"none"}', '']) assert.ok(!c(s));
  assert.ok(x('Logged in using ChatGPT')); assert.ok(!x('Logged in using an API key - sk-***')); assert.equal(AI.claude.read('[{"type":"system"},{"type":"result","is_error":false,"result":"{}"}]'), '{}');
});
test('말을 듣지 않는 프로그램도 멈춘다', async () => {
  const t = Date.now(), r = await exec(process.execPath, ['-e', 'process.on("SIGTERM",()=>{});setInterval(()=>{},9)'], { timeout: 300 }); assert.equal(r.why, 'timeout'); assert.ok(Date.now() - t < 5000);
});
