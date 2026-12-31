const api = async (path, method = 'GET', body, ok = []) => {
  const r = await fetch('https://api.github.com' + path, { method, headers: { authorization: 'Bearer ' + process.env.GH_TOKEN, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28', 'user-agent': 'fit-my-trunk' }, body: body && JSON.stringify(body) });
  if (!r.ok && !ok.includes(r.status)) throw new Error(`GitHub ${method} ${path} ${r.status}`);
  const t = await r.text(); return { status: r.status, data: t ? JSON.parse(t) : null };
};
module.exports = { api };
