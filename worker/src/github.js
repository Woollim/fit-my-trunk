// GitHub App으로 데이터 한 건을 PR로 올린다. 사용자의 GitHub 계정은 쓰지 않는다.
const API = 'https://api.github.com';
const b64 = bytes => { let s = ''; for (const b of bytes) s += String.fromCharCode(b); return btoa(s); };
const b64url = bytes => b64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const utf8 = s => new TextEncoder().encode(s);
const fromB64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0)));

export class UserError extends Error {} // 사용자에게 그대로 보여 줘도 되는 오류

async function appJwt(env, now) {
  const pem = env.GITHUB_PRIVATE_KEY.replace(/\\n/g, '\n');
  if (!pem.includes('BEGIN PRIVATE KEY')) throw new Error('GITHUB_PRIVATE_KEY는 PKCS#8 형식이어야 함 (docs/ai-connect.md 참고)');
  const der = Uint8Array.from(atob(pem.replace(/-----[^-]+-----|\s/g, '')), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const body = [{ alg: 'RS256', typ: 'JWT' }, { iat: now - 60, exp: now + 540, iss: env.GITHUB_APP_ID }].map(o => b64url(utf8(JSON.stringify(o)))).join('.');
  return body + '.' + b64url(new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, utf8(body))));
}

async function call(token, method, path, body, ok = []) {
  const r = await fetch(API + path, { method, headers: { authorization: 'Bearer ' + token, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28', 'user-agent': 'fit-my-trunk', ...(body ? { 'content-type': 'application/json' } : {}) }, body: body && JSON.stringify(body) });
  if (!r.ok && !ok.includes(r.status)) throw new Error(`GitHub ${method} ${path} ${r.status} ${(await r.text()).slice(0, 200)}`);
  const text = await r.text();
  return { status: r.status, data: text ? JSON.parse(text) : null };
}

export const configured = env => !!(env.GITHUB_APP_ID && env.GITHUB_INSTALLATION_ID && env.GITHUB_PRIVATE_KEY);

// prepare(현재 기록 또는 null) -> { record, title, body, comment }. 값이 같으면 null
export async function openItemPr(env, kind, id, prepare) {
  const jwt = await appJwt(env, Math.floor(Date.now() / 1000)), repo = '/repos/' + env.GITHUB_REPO, owner = env.GITHUB_REPO.split('/')[0];
  const token = (await call(jwt, 'POST', `/app/installations/${env.GITHUB_INSTALLATION_ID}/access_tokens`, { repositories: [env.GITHUB_REPO.split('/')[1]], permissions: { contents: 'write', pull_requests: 'write' } })).data.token;
  const branch = `item/${kind}/${id}`, file = `data/${kind}/${id}.json`;

  const cur = await call(token, 'GET', `${repo}/contents/${file}?ref=main`, null, [404]);
  const made = prepare(cur.status === 404 ? null : JSON.parse(fromB64(cur.data.content)));
  if (!made) return { same: true };

  // 같은 항목의 PR이 열려 있으면 새로 만들지 않고 의견으로 남긴다
  const mine = (await call(token, 'GET', `${repo}/pulls?state=open&head=${encodeURIComponent(owner + ':' + branch)}`)).data[0];
  if (mine) {
    await call(token, 'POST', `${repo}/issues/${mine.number}/comments`, { body: made.comment });
    return { url: mine.html_url, commented: true };
  }
  const open = (await call(token, 'GET', `${repo}/pulls?state=open&per_page=100`)).data.filter(p => p.head.ref.startsWith('item/'));
  if (open.length >= Number(env.MAX_OPEN_PRS || 30)) throw new UserError('검토를 기다리는 제출이 많아 지금은 받을 수 없어요. 며칠 뒤에 다시 해 주세요.');

  const base = (await call(token, 'GET', `${repo}/git/ref/heads/main`)).data.object.sha;
  await call(token, 'DELETE', `${repo}/git/refs/heads/${branch}`, null, [404, 422]); // 닫힌 PR이 남긴 브랜치
  await call(token, 'POST', `${repo}/git/refs`, { ref: 'refs/heads/' + branch, sha: base });
  await call(token, 'PUT', `${repo}/contents/${file}`, { message: made.title, branch, content: b64(utf8(JSON.stringify(made.record, null, 2) + '\n')), ...(cur.status === 404 ? {} : { sha: cur.data.sha }) });
  const pr = (await call(token, 'POST', `${repo}/pulls`, { title: made.title, head: branch, base: 'main', body: made.body })).data;
  return { url: pr.html_url };
}
