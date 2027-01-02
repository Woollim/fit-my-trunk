// Claude용과 OpenAI용 플러그인 설정이 서로 맞는지 본다
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), read = f => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
test('두 플러그인 설정의 이름, 버전, 설명, 서버 주소가 같다', () => {
  const a = read('plugin/.claude-plugin/plugin.json'), b = read('plugin/plugin.json'); for (const k of ['name', 'version', 'description']) assert.equal(a[k], b[k]);
  const url = f => read(f).mcpServers['fit-my-trunk'].url; assert.equal(url('plugin/.mcp.json'), url('plugin/mcp.json')); assert.match(url('plugin/mcp.json'), /^https:\/\/.+\/mcp$/);
  const ui = b.extensions['com.openai'].interface; for (const k of ['displayName', 'shortDescription']) assert.ok(ui[k].length <= 30, k); // 심사에서 30자까지만 받는다
  for (const f of [a.icon, ui.logo, ui.composerIcon]) assert.ok(fs.existsSync(path.join(root, 'plugin', f)));
});
test('목록 파일이 플러그인 폴더를 가리킨다', () => {
  const c = read('.claude-plugin/marketplace.json').plugins[0], o = read('.agents/plugins/marketplace.json').plugins[0], name = read('plugin/plugin.json').name;
  assert.deepEqual([c.name, c.source], [name, './plugin']); assert.deepEqual([o.name, o.source.path], [name, './plugin']);
});
test('스킬이 말하는 도구가 서버에 있다', () => {
  const s = fs.readFileSync(path.join(root, 'plugin/skills/check-fit/SKILL.md'), 'utf8'), server = fs.readFileSync(path.join(root, 'worker/src/server.js'), 'utf8');
  for (const t of ['find_item', 'check_fit', 'get_guide', 'submit_item']) { assert.ok(s.includes('`' + t + '`')); assert.ok(server.includes(`registerTool('${t}'`)); }
});
