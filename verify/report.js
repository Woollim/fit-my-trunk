// 3단계: 규칙 검사와 AI 판정을 합쳐 의견과 라벨을 달고, 조건이 맞으면 합친다. AI의 답은 정해진 값만 읽는다.
const fs = require('fs');
const LABEL = { pass: 'AI 통과', check: 'AI 확인 필요', reject: 'AI 반려' }, COLOR = { pass: '2da44e', check: 'bf8700', reject: 'cf222e' }, ICON = { pass: '✅', check: '🟡', reject: '⛔' };
const NAMES = { source: '출처', target: '대상', method: '측정 기준', estimate: '추정 표시', privacy: '개인정보와 권리' }, MARK = '<!-- fit-my-trunk-verify -->';
const worst = list => list.includes('reject') ? 'reject' : list.includes('check') ? 'check' : 'pass';
const plain = (s, n = 300) => String(s ?? '').replace(/https?:\/\/\S+/g, '(주소)').replace(/[\r\n]+/g, ' ').replace(/[<>`|@#*_~\[\]\\!]/g, ' ').slice(0, n).trim(); // 멘션, 링크, 그림이 되지 않게 한다

function decide(input, ai) {
  if (input.skip) return { final: 'check', notes: [input.skip], rows: {} };
  if (input.rules.length) return { final: 'reject', notes: input.rules, rows: {} };
  if (input.limit) return { final: 'check', notes: ['오늘 AI 검증 횟수를 다 썼어요. 내일 PR을 고치거나 다시 열면 검증해요.'], rows: {} };
  const rows = {}, ok = v => v && ['pass', 'check', 'reject'].includes(v.verdict);
  if (!ai || ai.error || !Array.isArray(input.evidence) || !['source', 'target', 'method', 'privacy'].every(k => ok(ai[k]))) return { final: 'check', notes: ['AI 검증을 실행하지 못했어요. 통과한 것이 아니에요.'], rows };
  for (const k of Object.keys(NAMES)) if (ai[k]) rows[k] = { verdict: ai[k].verdict, reason: plain(ai[k].reason) };
  const lower = (k, why) => { if (rows[k].verdict === 'pass') rows[k] = { verdict: 'check', reason: why }; }; // 프로그램이 본 사실은 AI가 뒤집지 못한다
  const pages = input.evidence.filter(e => !e.attached), dead = pages.filter(e => !e.ok);
  if (dead.length) lower('source', '출처를 열지 못했어요: ' + dead.map(e => new URL(e.url).hostname + ' ' + plain(e.why, 60)).join(', '));
  const missing = pages.flatMap(e => e.missing || []); if (missing.length) lower('source', '적힌 원문을 출처에서 그대로 찾지 못했어요: ' + missing.map(q => plain(q, 80)).join(', '));
  if ((input.crowded || []).length) lower('source', '이미 많이 쓴 출처예요. 한 사이트의 자료를 많이 옮기는 것은 아닌지 사람이 확인해야 해요: ' + input.crowded.join(', '));
  if (input.kind === 'vehicles' && Object.entries(input.record.dims).some(([k, d]) => d.source === 'user' && JSON.stringify(input.old && input.old.dims[k]) !== JSON.stringify(d))) lower('source', '직접 잰 값이 있어요. 사진만으로는 진위를 알 수 없어 사람이 확인해야 해요.');
  if (input.kind === 'furniture' && input.record.apart && JSON.stringify(input.record.apart) !== JSON.stringify(input.old && input.old.apart)) lower('source', '분해 정보는 아직 자동으로 대조하지 않아 사람이 확인해야 해요.');
  if (!Array.isArray(ai.items) || input.rows.some(r => !ai.items.some(i => i && i.label === r.label && i.ok === true))) lower('source', '자료에서 확인하지 못한 항목이 있어요.');
  rows.estimate = { verdict: 'pass', reason: '추정으로 적은 값이 없어요.' };
  const guess = input.kind === 'vehicles' ? ['openingWidth', 'openingHeight'].filter(k => !input.record.dims[k]) : [];
  if (guess.length) lower('estimate', '입구 치수가 추정으로 남아요. 입구 폭이나 높이는 판정을 크게 좌우해요.');
  for (const k in NAMES) if (input.claims[NAMES[k]].result === '확인 못 함') lower(k, '제출한 AI가 확인하지 못했다고 적었어요: ' + plain(input.claims[NAMES[k]].why, 150));
  return { final: worst(Object.values(rows).map(r => r.verdict)), notes: [], rows };
}
const canMerge = (input, d, on) => on && d.final === 'pass' && input.isNew === true;
function comment(input, d, merge) {
  const head = { pass: merge ? '모든 기준을 통과해서 자동으로 합쳐요.' : '모든 기준을 통과했어요. 합치기는 저장소 주인이 해요.', check: '사람이 확인해야 해요.', reject: '고칠 점이 있어요. PR을 고치면 다시 검증해요.' }[d.final];
  const table = Object.keys(d.rows).length ? '\n\n| 기준 | 결과 | 이유 |\n| --- | --- | --- |\n' + Object.keys(NAMES).filter(k => d.rows[k]).map(k => `| ${NAMES[k]} | ${ICON[d.rows[k].verdict]} ${LABEL[d.rows[k].verdict].slice(3)} | ${d.rows[k].reason} |`).join('\n') : '';
  return `${MARK}\n### ${ICON[d.final]} ${LABEL[d.final]}\n\n${head}${d.notes.length ? '\n\n' + d.notes.map(n => '- ' + plain(n)).join('\n') : ''}${table}\n\n검증한 커밋: ${String(input.sha).slice(0, 7)}`;
}
module.exports = { decide, canMerge, comment, plain };

if (require.main === module) (async () => {
  const { api } = require('./github.js');
  const repo = '/repos/' + process.env.REPO, n = Number(process.env.PR), input = JSON.parse(fs.readFileSync('input.json', 'utf8'));
  let ai = null; try { const v = JSON.parse(fs.readFileSync('verdict.json', 'utf8')); ai = v.ai; input.evidence = v.evidence; } catch (e) {}
  const pr = (await api(`${repo}/pulls/${n}`)).data;
  if (pr.head.sha !== input.sha || pr.state !== 'open') return console.log('그사이 PR이 바뀌어 결과를 남기지 않음');
  const d = decide(input, ai), merge = canMerge(input, d, process.env.AUTO_MERGE === 'true') && pr.base.ref === 'main' && !pr.draft;
  for (const k in LABEL) await api(`${repo}/labels`, 'POST', { name: LABEL[k], color: COLOR[k] }, [422]);
  for (const k in LABEL) if (k !== d.final && pr.labels.some(l => l.name === LABEL[k])) await api(`${repo}/issues/${n}/labels/${encodeURIComponent(LABEL[k])}`, 'DELETE', null, [404]);
  await api(`${repo}/issues/${n}/labels`, 'POST', { labels: [LABEL[d.final]] });
  const mine = (await api(`${repo}/issues/${n}/comments?per_page=100`)).data.find(c => c.user.login === 'github-actions[bot]' && c.body.startsWith(MARK)), body = comment(input, d, merge);
  await (mine ? api(`${repo}/issues/comments/${mine.id}`, 'PATCH', { body }) : api(`${repo}/issues/${n}/comments`, 'POST', { body }));
  if (merge) { // sha를 넘겨 검증한 커밋이 아니면 GitHub가 거절하게 한다
    const r = await api(`${repo}/pulls/${n}/merge`, 'PUT', { sha: input.sha, merge_method: 'squash' }, [405, 409]);
    if (r.status !== 200) await api(`${repo}/issues/${n}/comments`, 'POST', { body: '자동으로 합치지 못했어요. 충돌이 있거나 검증 뒤에 커밋이 바뀌었을 수 있어요. 직접 확인해 주세요.' });
    else if (pr.head.repo && pr.head.repo.full_name === pr.base.repo.full_name && pr.head.ref !== pr.base.ref) { // 봇이 합치면 저장소의 브랜치 자동 삭제가 돌지 않을 수 있다. 그사이 새 커밋이 올라왔으면 두고, 못 지워도 합친 것은 그대로다
      try {
        const ref = pr.head.ref.split('/').map(encodeURIComponent).join('/'), now = await api(`${repo}/git/ref/heads/${ref}`, 'GET', null, [404]);
        if (now.status === 200 && now.data.object.sha === input.sha) await api(`${repo}/git/refs/heads/${ref}`, 'DELETE', null, [404, 422]);
      } catch (e) { console.error('브랜치를 지우지 못함', e.message); }
    }
  }
  console.log(d.final, merge ? '합침' : '합치지 않음');
})().catch(e => { console.error(e); process.exit(1); });
