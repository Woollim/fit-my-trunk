// 차나 가구를 바꾸는 PR이 한 건만 담았는지, 바뀐 치수마다 증적이 있는지 본다.
// 쓰는 법: BASE=origin/main PR_BODY="$(cat 본문.md)" node scripts/check-pr.js
const { execFileSync } = require('child_process');
require('../js/core/carmodel.js'); require('../js/core/shape.js'); require('../js/core/items.js');
const { sizeOf } = Items;

const section = (body, name) => ((String(body).replace(/<!--[\s\S]*?-->/g, '').split(/^## /m).find(s => s.split('\n')[0].trim() === name) || '').split('\n').slice(1).join('\n')).trim();
const squash = s => String(s).toLowerCase().replace(/[x*]/g, '×').replace(/[\s,]|mm/g, '');
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const PERMIT = '사진 이용 허락: 제가 직접 찍은 사진이에요. 내차에실릴까가 치수 확인과 안내를 위해 이 사진을 무료로 저장, 공개, 편집하는 것을 허락해요. 사진이 누구에게나 공개된다는 것을 알고 있어요.';
const HOSTED = 'https:\\/\\/(?:github\\.com\\/user-attachments\\/assets\\/[\\w-]+|user-images\\.githubusercontent\\.com\\/[\\w./-]+)';
const UPLOAD = new RegExp(`!\\[[^\\[\\]\\n]*\\]\\(${HOSTED}\\)|<img(?: (?:width|height|alt)="[^"<>\\n]*")* src="${HOSTED}" ?/?>`, 'g');
const count = s => (s.match(new RegExp(HOSTED, 'g')) || []).length; // 영상은 주소만 적어도 화면에 뜨므로 주소로 센다
const CRITERIA = ['출처', '대상', '측정 기준', '추정 표시', '개인정보와 권리'], RESULTS = ['확인함', '확인 못 함', '해당 없음'];
// 제출한 AI가 다섯 기준마다 적은 결과: { 기준: 결과 }
function claims(body) {
  return Object.fromEntries(cells(section(body, '제출한 AI의 확인')).filter(r => CRITERIA.includes(r[0])).map(r => [r[0], { result: r[2] || '', why: r[3] || '' }]));
}
const cells = s => s.split('\n').filter(l => l.trim().startsWith('|')).map(l => l.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim()));

// "치수와 증적" 표의 줄들. AI 검증(verify/collect.js)도 이 함수로 읽는다. 검사만 지나고 검증에는 안 보이는 줄이 생기지 않게 표 모양을 엄격히 본다
function proofRows(body) {
  const lines = cells(section(body, '치수와 증적')), rows = lines.slice(2), e = [];
  if (!lines[1] || !['항목', '부품'].includes(lines[0][0]) || !lines[1].every(c => /^:?-+:?$/.test(c))) e.push('"치수와 증적" 표의 첫 두 줄은 템플릿 그대로 둘 것');
  const twice = rows.map(r => r[0]).filter((l, i, a) => l && a.indexOf(l) !== i); if (twice.length) e.push(`"치수와 증적" 표에 같은 이름의 줄이 여럿임: ${[...new Set(twice)].join(', ')}`);
  return { rows, errors: e };
}
function checkBody(kind, old, rec, body) {
  const { rows, errors } = proofRows(body), e = [...errors], car = kind === 'vehicles';
  const need = (label, value, url, valueCol, quoteCol) => { // 출처 칸은 원문 칸의 바로 앞이다
    const r = rows.find(r => r[0] === label); if (!r) return e.push(`"치수와 증적" 표에 "${label}" 줄이 없음`);
    if (squash(r[valueCol]) !== squash(value)) e.push(`${label}: 표의 새 값(${r[valueCol] || '빈칸'})이 파일의 값(${value})과 다름`);
    if (url && !String(r[quoteCol - 1]).replace(/%28/g, '(').replace(/%29/g, ')').includes(url.replace(/%28/g, '(').replace(/%29/g, ')'))) e.push(`${label}: 표의 출처 칸에 파일의 출처 주소가 없음`);
    if (!r[quoteCol]) e.push(`${label}: "자료에 적힌 그대로" 칸이 비어 있음`);
  };
  if (car) {
    let user = false;
    for (const k in rec.dims) {
      const d = rec.dims[k]; if (old && same(old.dims[k], d)) continue;
      const D = CarModel.dimsOf(rec.bodyType)[k], label = D ? D[0] : k;
      if (d.source === 'estimated') { e.push(`${label}: 추정값은 넣지 말고 "못 찾은 항목"에 적을 것`); continue; }
      if (d.source === 'user') user = true;
      need(label, d.value, d.url, 2, 5);
    }
    for (const k in rec.body || {}) if (!(old && old.body && same(old.body[k], rec.body[k])) && rec.body[k].source !== 'estimated') e.push(`body.${k}: 3D 모양에만 쓰는 값이라 한 건짜리 PR에서는 받지 않음`);
    if (user && !/^(?!없음\s*$)[\s\S]+/.test(section(body, '사진'))) e.push('직접 잰 값이 있으면 "사진"에 사진이나 잰 방법을 적을 것');
  } else {
    if (!old || !same(old.parts, rec.parts) || old.url !== rec.url) for (const p of rec.parts) need(p.name || '전체', sizeOf(p), rec.url, 2, 4);
    const a = rec.apart, was = old && old.apart; // 분해 정보는 분해할 수 있다는 근거 한 줄과 부품마다 한 줄
    if (a && !same(a, was)) { need('분해 가능', '네', a.url, 2, 4); for (const p of a.parts) need(`분해: ${p.name}`, sizeOf(p), p.url || a.url, 2, 4); }
  }
  if (!car && !section(body, '가구').includes(rec.model)) e.push('"가구"의 정확한 모델명이 파일의 model과 다름');
  // 허락하는 꼴은 GitHub에 직접 올린 사진뿐이다. 그것을 빼고 남은 이미지는 어떤 꼴이든 막는다. 템플릿 안내문의 ![](주소)는 예외다
  const text = String(body).replaceAll('![](주소)', ''), rest = car ? text.replace(UPLOAD, '') : text, photos = car ? count(text) : 0;
  if (/!\[|<(img|image|picture|source|svg|video|input)\b/i.test(rest)) e.push('남의 이미지를 띄우지 말고 주소만 글자로 적을 것. 직접 찍은 사진은 GitHub이 넣어 준 모양 그대로 둘 것');
  if (photos !== count(section(body, '사진'))) e.push('사진은 "사진" 칸에만 올릴 것');
  if (photos && !section(body, '사진').includes(PERMIT)) e.push('사진을 올렸으면 "사진"에 템플릿의 "사진 이용 허락" 문장을 그대로 적을 것 (찍은 사람이 동의했을 때만)');
  const said = claims(body);
  for (const c of CRITERIA) {
    if (!said[c] || !RESULTS.includes(said[c].result)) e.push(`"제출한 AI의 확인"에서 ${c}의 결과를 ${RESULTS.join(', ')} 중 하나로 적을 것`);
    else if (!said[c].why) e.push(`"제출한 AI의 확인"에서 ${c}의 근거가 비어 있음`);
  }
  return e;
}
// files: 바뀐 파일 경로
function checkFiles(files) {
  const data = files.filter(f => f.startsWith('data/')); if (!data.length) return [];
  const e = [];
  if (data.length > 1) e.push(`차나 가구는 PR 하나에 한 건만 담을 것 (지금 ${data.length}건)`);
  if (data.length < files.length) e.push('차나 가구 PR에는 데이터 파일만 담을 것. 코드와 문서는 다른 PR로 올릴 것');
  return e;
}
module.exports = { proofRows, checkBody, checkFiles, claims, section, CRITERIA, PERMIT };

if (require.main === module) {
  const git = (...a) => execFileSync('git', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  const base = git('merge-base', process.env.BASE || 'origin/main', 'HEAD').trim();
  const files = git('diff', '--no-renames', '--name-only', '-z', base, 'HEAD').split('\0').filter(Boolean);
  const show = (rev, f) => { try { return JSON.parse(git('show', `${rev}:${f}`)); } catch (e) { return null; } };
  let errors = [];
  if (!files.some(f => f.startsWith('data/'))) console.log('데이터를 바꾸지 않는 PR');
  else if (!git('ls-tree', base, 'data').trim()) console.log('데이터를 처음 옮기는 PR이라 건너뜀');
  else if (process.env.BULK === 'true') console.log('"데이터 일괄 수정" 라벨이 있어 건너뜀');
  else {
    errors = checkFiles(files);
    if (!errors.length) {
      const f = files[0], kind = f.split('/')[1], rec = show('HEAD', f);
      if (rec) errors = checkBody(kind, show(base, f), rec, process.env.PR_BODY || '');
      else console.log('지우는 PR이라 증적은 보지 않음');
    }
    if (!errors.length) console.log('한 건만 담겼고 증적이 있음');
  }
  for (const m of errors) console.error(m);
  if (errors.length) process.exitCode = 1;
}
