// 1단계: PR을 자료로만 읽어 규칙 검사를 하고 열어 볼 증적 주소를 정한다. 남의 자료 본문은 여기서 받지 않는다(judge.js가 받아 쓰고 버린다). PR의 코드는 내려받거나 실행하지 않는다.
const fs = require('fs'), path = require('path');
require('../js/core/carmodel.js'); require('../js/core/shape.js'); require('../js/core/items.js');
const { proofRows, checkFiles, checkBody, claims, section } = require('../scripts/check-pr.js');
const { gather } = require('./evidence.js');
const { api } = require('./github.js');
const BULK = '데이터 일괄 수정', SITE_MAX = 30;

// 표에서 [항목, 새 값, 출처, 원문]을 뽑는다
// 주소는 표가 아니라 파일에 적힌 것을 쓴다. 서로 다른 주소를 적어 검사를 피하지 못하게 한다
const apartUrl = (a, l) => { if (!a) return ''; if (l === '분해 가능') return a.url; const p = a.parts.find(p => '분해: ' + p.name === l); return p && (p.url || a.url); };
function rowsOf(kind, body, record) {
  const key = l => Object.keys(CarModel.dimsOf(record.bodyType)).find(k => CarModel.dimsOf(record.bodyType)[k][0] === l), urlOf = l => (kind === 'vehicles' ? (record.dims[key(l)] || {}).url : apartUrl(record.apart, l) || record.url) || '';
  const q = kind === 'vehicles' ? 5 : 4;
  return proofRows(body).rows.filter(r => r[0] && r[q]).map(r => ({ label: r[0], value: r[2], url: urlOf(r[0]), quote: r[q].replace(/^`|`$/g, '') }));
}
async function build({ pr, files, record, old, others }, fetcher) {
  const out = { number: pr.number, sha: pr.head.sha, skip: '', rules: [], isNew: false };
  if (!files.some(f => f.filename.startsWith('data/'))) return { ...out, skip: '데이터를 바꾸지 않는 PR' };
  if (pr.labels.some(l => l.name === BULK)) return { ...out, skip: '여러 건을 한꺼번에 고치는 PR이라 사람이 확인해야 해요.' };
  out.rules = checkFiles(files.map(f => f.filename)); if (out.rules.length) return out;
  const m = files[0].filename.match(/^data\/(vehicles|furniture)\/([a-z0-9-]+)\.json$/);
  if (!m || !['added', 'modified'].includes(files[0].status)) return { ...out, rules: ['data/vehicles나 data/furniture의 JSON 파일 하나를 더하거나 고치는 PR이 아님'] };
  if (!record) return { ...out, rules: ['JSON 형식이 아님'] };
  const kind = m[1], body = String(pr.body || '').replace(/\r/g, '').slice(0, 60000);
  out.rules = Items.check(kind, record, others); if (record.id !== m[2]) out.rules.push('파일 이름과 id가 다름');
  if (!out.rules.length) out.rules = checkBody(kind, old, record, body);
  if (out.rules.length) return out;

  const links = o => [...new Set([o.url, ...Object.values(o.dims || {}).map(d => d.url), ...(o.apart ? [o.apart.url, ...(o.apart.parts || []).map(p => p.url)] : [])].filter(Boolean))];
  const rows = rowsOf(kind, body, record), urls = [...new Set(rows.map(r => r.url).filter(Boolean))]; // 항목 수만큼만 있어 따로 자르지 않는다
  const extra = section(body, kind === 'vehicles' ? '사진' : '이미지'), pics = [...new Set(extra.match(/https:\/\/[^\s)>"\]]+/g) || [])].slice(0, 4);
  // 한 사이트의 자료를 통째로 옮기는 셈이 되지 않게, 많이 쓴 출처는 자동으로 합치지 않는다. 숫자는 우리 규칙이지 법이 정한 선이 아니다
  const host = u => { // 보관된 페이지는 원래 사이트로 센다
    let x; try { x = new URL(u); } catch (e) { return ''; }
    const m = x.hostname === 'web.archive.org' && x.pathname.match(/^\/web\/(?:[\d*][^/]*\/)?(?:https?:\/{1,2})?([^/:]+\.[^/:]+)/);
    return (m ? m[1].toLowerCase() : x.hostname).replace(/\.$/, '').replace(/^(www|m)\./, '');
  }, hidden = h => /^(web\.)?archive\.(org|is|today|ph)$/.test(h), hosts = o => new Set(links(o).map(host));
  const crowded = [...new Set(links(record).map(host))].filter(h => hidden(h) || others.filter(o => o.id !== record.id && hosts(o).has(h)).length >= SITE_MAX);
  const want = [...urls.map(url => ({ url, quotes: rows.filter(r => r.url === url).map(r => r.quote) })), ...pics.map(url => ({ url, quotes: [], attached: true }))];
  const evidence = fetcher ? await gather(want, fetcher) : null;
  return { ...out, kind, record, old, rows, claims: claims(body), extra: extra.slice(0, 1000), want, crowded, evidence, isNew: files[0].status === 'added' && !old, meaning: kind === 'vehicles' ? Object.fromEntries(Object.entries(CarModel.dimsOf(record.bodyType)).map(([k, d]) => [k, `${d[0]}: ${d[3]}`])) : { w: '가로', d: '세로(깊이)', h: '높이', parts: '조립한 상태의 바깥 치수', apart: '분해할 수 있다는 근거와 떼어 낸 부품의 치수. 부품의 가로, 세로, 높이는 자료의 순서와 달라도 된다. 증적 표에는 "분해 가능" 한 줄과 "분해: 부품 이름" 줄로 적힌다', shape: '3D로 그릴 생김새. 화면용이라 자료와 대조하지 않고, 증적이 없어도 된다' } };
}
module.exports = { build, rowsOf };

if (require.main === module) (async () => {
  const repo = '/repos/' + process.env.REPO, n = Number(process.env.PR), save = o => fs.writeFileSync('input.json', JSON.stringify(o));
  const since = new Date().toISOString().slice(0, 10), used = (await api(`${repo}/actions/workflows/verify.yml/runs?created=${since}&per_page=1`)).data.total_count;
  const pr = (await api(`${repo}/pulls/${n}`)).data, files = (await api(`${repo}/pulls/${n}/files?per_page=100`)).data;
  const read = async (r, f, ref) => { const x = await api(`/repos/${r}/contents/${f.split('/').map(encodeURIComponent).join('/')}?ref=${ref}`, 'GET', null, [404]); if (x.status === 404) return null; try { return JSON.parse(Buffer.from(x.data.content, 'base64').toString('utf8')); } catch (e) { return null; } };
  const f = files.length === 1 && /^data\/(vehicles|furniture)\/[a-z0-9-]+\.json$/.test(files[0].filename) ? files[0].filename : null, dir = f && path.join(__dirname, '..', path.dirname(f));
  const out = await build({ pr, files, record: f && pr.head.repo && await read(pr.head.repo.full_name, f, pr.head.sha), old: f && await read(process.env.REPO, f, 'main'), others: dir ? fs.readdirSync(dir).filter(x => x.endsWith('.json')).map(x => JSON.parse(fs.readFileSync(path.join(dir, x), 'utf8'))) : [] });
  if (!out.skip && !out.rules.length && used > Number(process.env.DAILY_MAX || 20)) out.limit = true;
  save(out);
  fs.appendFileSync(process.env.GITHUB_OUTPUT, `judge=${!out.skip && !out.rules.length && !out.limit}\nreport=${out.skip !== '데이터를 바꾸지 않는 PR'}\n`);
  console.log(out.skip || out.rules.join('\n') || `열어 볼 증적 ${out.want.length}건`);
})().catch(e => { console.error(e); process.exit(1); });
