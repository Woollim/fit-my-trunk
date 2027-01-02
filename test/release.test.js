// .github/release.sh가 배포할 커밋을 제대로 고르는지 임시 저장소와 가짜 gh로 본다.
const test = require('node:test'), assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync, spawnSync } = require('child_process');
const SCRIPT = path.join(__dirname, '../.github/release.sh');

function setup(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'release-')), work = path.join(dir, 'work'), bin = path.join(dir, 'bin');
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const env = { ...process.env, PATH: `${bin}:${process.env.PATH}`, GITHUB_REPOSITORY: 'a/b', GH_DIR: bin, GITHUB_STEP_SUMMARY: '/dev/null',
    GIT_CONFIG_GLOBAL: '/dev/null', GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t' };
  const git = (...a) => execFileSync('git', a, { cwd: work, env, encoding: 'utf8' }).trim();
  fs.mkdirSync(work); fs.mkdirSync(bin);
  // 가짜 gh: 검사 결과는 <sha> 파일, 제한에 걸린 프로젝트는 limited 파일에서 읽는다
  fs.writeFileSync(path.join(bin, 'gh'), '#!/bin/sh\ncase $2 in\n*/check-runs*) s=${2%/check-runs*}; cat "$GH_DIR/${s##*/}" 2>/dev/null || echo none;;\n*/status) cat "$GH_DIR/limited" 2>/dev/null || true;;\nesac\n', { mode: 0o755 });
  execFileSync('git', ['init', '-q', '--bare', path.join(dir, 'origin')], { env });
  git('init', '-q', '-b', 'main'); git('remote', 'add', 'origin', path.join(dir, 'origin'));
  const on = '{"git":{"deploymentEnabled":{"**":false,"release": true}}}';
  const api = {
    git,
    limited: (...names) => fs.writeFileSync(path.join(bin, 'limited'), names.map(n => `Vercel – ${n}\n`).join('')),
    commit(file, state, age = 3600, body = 'x') {
      fs.mkdirSync(path.dirname(path.join(work, file)), { recursive: true });
      fs.appendFileSync(path.join(work, file), body);
      git('add', '.');
      execFileSync('git', ['commit', '-qm', file], { cwd: work, env: { ...env, GIT_COMMITTER_DATE: `${Math.floor(Date.now() / 1000) - age} +0000` } });
      git('push', '-q', 'origin', 'main');
      const sha = git('rev-parse', 'HEAD');
      if (state) fs.writeFileSync(path.join(bin, sha), state);
      return sha;
    },
    run() { const r = spawnSync('bash', [SCRIPT], { cwd: work, env, encoding: 'utf8' }); return { code: r.status, out: r.stdout + r.stderr }; },
    head: () => git('ls-remote', 'origin', 'refs/heads/release').slice(0, 40),
    from: () => { git('fetch', '-q', 'origin', 'release'); return git('log', '-1', '--format=%B', 'FETCH_HEAD').match(/^main: (\w+)$/m)[1]; },
    // release에서 켜진 프로젝트
    on: () => { git('fetch', '-q', 'origin', 'release'); return [['사이트', 'vercel.json'], ['연결 서버', 'worker/vercel.json']].filter(([, f]) => git('show', `FETCH_HEAD:${f}`) === on).map(([n]) => n).join(', '); }
  };
  api.commit('vercel.json', 'ok', 3600, on); api.commit('worker/vercel.json', 'ok', 3600, on);
  return api;
}

test('처음에는 release를 만들고 배포에 안 쓰는 파일은 뺀다', t => {
  const r = setup(t);
  r.commit('docs/a.md', 'ok'); r.commit('.github/workflows/a.yml', 'ok');
  const sha = r.commit('index.html', 'ok');
  assert.equal(r.run().code, 0);
  assert.equal(r.from(), sha);
  assert.equal(r.git('ls-tree', '-r', '--name-only', 'FETCH_HEAD'), 'index.html\nvercel.json\nworker/vercel.json');
});

test('모인 변경은 커밋 하나로 나가고, 바뀐 것이 없거나 문서만 바뀌면 그대로 둔다', t => {
  const r = setup(t);
  r.commit('index.html', 'ok'); r.run();
  const first = r.head();
  r.run(); assert.equal(r.head(), first);
  r.commit('docs/a.md', 'ok'); r.run(); assert.equal(r.head(), first);
  r.commit('a.js', 'ok'); const last = r.commit('b.js', 'ok'); r.run();
  assert.equal(r.from(), last);
  assert.equal(r.git('rev-parse', 'FETCH_HEAD^'), first);
});

test('검사가 실패했거나 끝나지 않은 커밋은 내보내지 않는다', t => {
  const r = setup(t);
  const good = r.commit('index.html', 'ok');
  r.commit('bad.js', 'no'); r.commit('bot.js'); // 실패한 커밋 위의 검사 없는 커밋
  r.run(); assert.equal(r.from(), good);
  const first = r.head();
  r.run(); assert.equal(r.head(), first);
});

test('봇이 합쳐 검사가 없는 커밋은 앞 커밋이 통과했고 10분이 지났으면 나간다', t => {
  const r = setup(t);
  const good = r.commit('index.html', 'ok'); r.run();
  const bot = r.commit('data.json', null); r.run();
  assert.equal(r.from(), bot);
  r.commit('new.json', null, 0); r.run();
  assert.equal(r.from(), bot);
  assert.notEqual(good, bot);
});

test('최신 커밋이 아직 검사 중이고 문서를 고쳤어도 배포에 안 쓰는 파일은 뺀다', t => {
  const r = setup(t);
  r.commit('docs/a.md', 'ok');
  const sha = r.commit('index.html', 'ok');
  r.commit('docs/a.md', 'no');
  assert.equal(r.run().code, 0);
  assert.equal(r.from(), sha);
  assert.equal(r.git('ls-tree', '-r', '--name-only', 'FETCH_HEAD'), 'index.html\nvercel.json\nworker/vercel.json');
});

test('쓰는 파일이 바뀐 프로젝트만 배포한다', t => {
  const r = setup(t), after = file => { r.commit(file, 'ok'); r.run(); return r.on(); };
  r.run(); assert.equal(r.on(), '사이트, 연결 서버');
  assert.equal(after('js/app/app.js'), '사이트');
  assert.equal(after('worker/api/mcp.js'), '연결 서버');
  for (const f of ['worker/src/record.js', 'js/core/fit.js', 'data/vehicles/a.json']) assert.equal(after(f), '사이트, 연결 서버');
});

test('횟수 제한에 걸린 프로젝트는 나갈 때까지 다시 올린다', t => {
  const r = setup(t), SITE = 'fit-my-trunk', MCP = 'fit-my-trunk-mcp';
  r.run();
  let head = r.head(); const from = r.from();
  const again = (names, want) => { r.limited(...names); r.run(); assert.notEqual(r.head(), head); head = r.head(); assert.equal(r.on(), want); };
  again([SITE, MCP], '사이트, 연결 서버');
  again([SITE], '사이트');
  again([SITE], '사이트');
  assert.equal(r.from(), from);
  r.commit('js/app/app.js', 'ok'); again([SITE], '사이트'); // 새 내용이 와도 이미 나간 연결 서버는 쉰다
  r.commit('js/app/app.js', 'ok'); again([MCP], '사이트, 연결 서버');
  again([MCP], '연결 서버');
  r.limited(); r.run(); assert.equal(r.head(), head);
});

test('release에 다른 커밋이 있으면 멈춘다', t => {
  const r = setup(t);
  r.commit('index.html', 'ok');
  r.git('push', '-q', 'origin', 'main:release');
  assert.equal(r.run().code, 1);
});
