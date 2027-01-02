// GitHub App으로 데이터 한 건을 PR로 올린다. 사용자의 GitHub 계정은 쓰지 않는다.
import { createPrivateKey, sign } from 'node:crypto';

const API = 'https://api.github.com';
const b64 = s => Buffer.from(s).toString('base64'), fromB64 = s => Buffer.from(s, 'base64').toString('utf8');

export class UserError extends Error {} // 사용자에게 그대로 보여 줘도 되는 오류

function appJwt(env, now) {
  const body = [{ alg: 'RS256', typ: 'JWT' }, { iat: now - 60, exp: now + 540, iss: env.GITHUB_APP_ID }].map(o => Buffer.from(JSON.stringify(o)).toString('base64url')).join('.');
  return body + '.' + sign('RSA-SHA256', body, createPrivateKey(env.GITHUB_PRIVATE_KEY.trim().replace(/^["']|["']$/g, '').replace(/\\n/g, '\n'))).toString('base64url'); // GitHub에서 받은 .pem 내용을 그대로 쓴다
}

async function call(token, method, path, body, ok = []) {
  const r = await fetch(API + path, { method, signal: AbortSignal.timeout(10000), headers: { authorization: 'Bearer ' + token, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28', 'user-agent': 'fit-my-trunk', ...(body ? { 'content-type': 'application/json' } : {}) }, body: body && JSON.stringify(body) });
  if (!r.ok && !ok.includes(r.status)) throw new Error(`GitHub ${method} ${path} ${r.status} ${(await r.text()).slice(0, 200)}`);
  const text = await r.text();
  return { status: r.status, data: text ? JSON.parse(text) : null };
}

const limit = (v, d) => Number.isFinite(parseFloat(v)) ? parseFloat(v) : d; // 숫자가 아닌 설정이 제한을 끄지 않게 한다
// 한 서버 안에서는 한 건씩 처리해, 동시에 들어온 제출이 같은 숫자를 보고 함께 지나가지 못하게 한다
let line = Promise.resolve(), waiting = 0;
export function openItemPr(...a) {
  if (waiting >= 10) return Promise.reject(new UserError('제출이 몰려 있어요. 잠시 뒤에 다시 해 주세요.'));
  waiting++; const mine = line.then(() => submit(...a)).finally(() => waiting--); line = mine.catch(() => {}); return mine;
}

export const configured = env => !!(env.GITHUB_APP_ID && env.GITHUB_INSTALLATION_ID && env.GITHUB_PRIVATE_KEY);

// prepare(현재 기록 또는 null) -> { record, title, body, comment }. 값이 같으면 null
// once(PR): 같은 항목이나, once가 같다고 본 PR을 올린 적이 있으면(닫힌 것도) 아무것도 하지 않는다
async function submit(env, kind, id, prepare, { once } = {}) {
  const [owner, name] = (env.GITHUB_REPO || 'Woollim/fit-my-trunk').split('/'), repo = `/repos/${owner}/${name}`, jwt = appJwt(env, Math.floor(Date.now() / 1000));
  const token = (await call(jwt, 'POST', `/app/installations/${env.GITHUB_INSTALLATION_ID}/access_tokens`, { repositories: [name], permissions: { contents: 'write', pull_requests: 'write' } })).data.token;
  const ours = p => p.head.ref.startsWith('item/') && String(p.head.repo && p.head.repo.full_name).toLowerCase() === `${owner}/${name}`.toLowerCase(); // 포크의 PR은 세지 않는다
  const today = async () => (await call(token, 'GET', `${repo}/pulls?state=all&sort=created&direction=desc&per_page=100`)).data.filter(p => ours(p) && Date.now() - Date.parse(p.created_at) < 864e5).length;
  const daily = limit(env.MAX_DAILY, 20), full = '오늘 받을 수 있는 제출을 다 받았어요. 내일 다시 해 주세요.';
  const branch = `item/${kind}/${id}`, file = `data/${kind}/${id}.json`;

  const cur = await call(token, 'GET', `${repo}/contents/${file}?ref=main`, null, [404]);
  const made = prepare(cur.status === 404 ? null : JSON.parse(fromB64(cur.data.content)));
  if (!made) return { same: true };

  if (once) { const was = (await call(token, 'GET', `${repo}/pulls?state=all&head=${encodeURIComponent(owner + ':' + branch)}`)).data[0] || (await call(token, 'GET', `${repo}/pulls?state=all&sort=created&direction=desc&per_page=100`)).data.find(p => ours(p) && once(p)); if (was) return { same: true, url: was.html_url }; }
  // 같은 항목의 PR이 열려 있으면 새로 만들지 않고 의견으로 남긴다
  const mine = (await call(token, 'GET', `${repo}/pulls?state=open&head=${encodeURIComponent(owner + ':' + branch)}`)).data[0];
  if (mine) {
    if ((await call(token, 'GET', `${repo}/pulls/${mine.number}`)).data.comments >= limit(env.MAX_COMMENTS, 6)) throw new UserError(`같은 항목의 PR에 이미 의견이 많아 더 남기지 않았어요: ${mine.html_url}`);
    await call(token, 'POST', `${repo}/issues/${mine.number}/comments`, { body: made.comment });
    return { url: mine.html_url, commented: true };
  }
  const open = (await call(token, 'GET', `${repo}/pulls?state=open&per_page=100`)).data.filter(ours);
  if (open.length >= limit(env.MAX_OPEN_PRS, 30)) throw new UserError('검토를 기다리는 제출이 많아 지금은 받을 수 없어요. 며칠 뒤에 다시 해 주세요.');

  // 자동으로 합쳐진 것까지 세어 하루 제출 수를 막는다. 서버에 저장소가 없어 GitHub 기록으로 센다
  if (await today() >= daily) throw new UserError(full);

  const base = (await call(token, 'GET', `${repo}/git/ref/heads/main`)).data.object.sha;
  await call(token, 'DELETE', `${repo}/git/refs/heads/${branch}`, null, [404, 422]); // 닫힌 PR이 남긴 브랜치
  await call(token, 'POST', `${repo}/git/refs`, { ref: 'refs/heads/' + branch, sha: base });
  await call(token, 'PUT', `${repo}/contents/${file}`, { message: made.title, branch, content: b64(JSON.stringify(made.record, null, 2) + '\n'), ...(cur.status === 404 ? {} : { sha: cur.data.sha }) });
  const pr = (await call(token, 'POST', `${repo}/pulls`, { title: made.title, head: branch, base: 'main', body: made.body })).data;
  // 서버가 여럿 떠 있으면 위의 확인을 함께 지나갈 수 있다. 만든 뒤 다시 세어 넘쳤으면 닫는다
  if (await today() > daily) {
    await call(token, 'PATCH', `${repo}/pulls/${pr.number}`, { state: 'closed' }); await call(token, 'DELETE', `${repo}/git/refs/heads/${branch}`, null, [404, 422]);
    throw new UserError(full);
  }
  return { url: pr.html_url };
}
