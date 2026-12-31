// AI가 넘긴 기록을 저장 형식으로 바꾸고, PR 본문을 만든다. 본문의 제목은 .github/PULL_REQUEST_TEMPLATE.md와 같다.
import '../../carmodel.js';
import '../../items.js';
const { CarModel, Items } = globalThis;

const clean = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== ''));
export function toRecord(kind, input) {
  if (kind === 'furniture') return clean({ keepUpright: false, detachable: false, ...input, source: 'auto', parts: input.parts.map(p => ({ name: p.name || '', w: Math.round(p.w), d: Math.round(p.d), h: Math.round(p.h) })) });
  const dims = {};
  for (const k in CarModel.DIMS) { const d = input.dims[k]; if (d) dims[k] = clean({ value: Math.round(d.value), tol: Math.round(d.tol ?? 20), source: d.source, url: d.url }); }
  return clean({ ...input, generation: input.generation || undefined, aliases: input.aliases || [], dims });
}
// 이미 있는 기록이면 새로 찾은 값만 덮어쓴다
export function merge(kind, old, next) {
  if (!old) return next;
  const m = { ...old, ...next };
  if (kind === 'vehicles') { m.dims = { ...old.dims, ...next.dims }; m.aliases = [...new Set([...(old.aliases || []), ...next.aliases])]; }
  return m;
}
export const sameItem = (kind, a, b) => Items.nameKey(kind, a) === Items.nameKey(kind, b);

const link = u => u ? `[${new URL(u).hostname}](${u.replace(/\(/g, '%28').replace(/\)/g, '%29')})` : '사용자가 직접 잼';
const row = c => `| ${c.join(' | ')} |`;
export function describe(kind, old, rec) {
  const car = kind === 'vehicles', name = car ? [rec.maker, rec.model, rec.generation].filter(Boolean).join(' ') : `${rec.brand} ${rec.name}`;
  const rows = [], show = p => p ? `${p.w}×${p.d}×${p.h}` : '';
  if (car) {
    for (const k in rec.dims) { const a = old && old.dims[k], b = rec.dims[k]; if (JSON.stringify(a) !== JSON.stringify(b)) rows.push(row([CarModel.DIMS[k][0], a ? a.value : '', b.value, b.tol, b.source === 'estimated' ? '추정' : link(b.url)])); }
  } else rec.parts.forEach((p, i) => rows.push(row([`${p.name || '전체'} (가로×세로×높이)`, show(old && old.parts[i]), show(p), '', link(rec.url)])));
  const empty = car ? Object.keys(CarModel.DIMS).filter(k => !rec.dims[k]).map(k => CarModel.DIMS[k][0]) : [];
  const type = (car ? '차' : '가구') + (old ? ' 수정' : ' 추가'), title = `${type}: ${name}`;
  const table = ['| 항목 | 이전(mm) | 새 값(mm) | 오차(±mm) | 출처 |', '| --- | --- | --- | --- | --- |', ...rows].join('\n');
  const body = `## 무엇을 바꾸나요

- 종류: ${type}
- 대상: ${name}
- 이유: 서비스 사용자가 자기 AI로 치수를 찾아 제출했어요.

## 치수와 출처

${table}

## 비워 둔 항목

${empty.join(', ') || '없음'}

## 올리는 사람 확인

AI 앱에서 제출한 PR이라 사람이 출처를 대조하지 않았어요. 형식, 범위, 중복 검사는 통과했어요.

## 합치기 전 확인

- [ ] 출처 페이지에 같은 숫자가 있어요
- [ ] 비슷한 차나 제품과 비교해 이상한 값이 없어요
`;
  const comment = `같은 항목이 한 번 더 제출됐어요.\n\n${table}\n\n<details><summary>기록 전체</summary>\n\n\`\`\`json\n${JSON.stringify(rec, null, 2)}\n\`\`\`\n\n</details>`;
  return { record: rec, title, body, comment };
}
