// AI가 넘긴 기록을 저장 형식으로 바꾸고, PR 본문을 만든다. 본문의 제목은 .github/PULL_REQUEST_TEMPLATE/의 두 템플릿과 같다.
import '../../js/core/carmodel.js';
import '../../js/core/shape.js';
import '../../js/core/items.js';
const { CarModel, Items, Shape } = globalThis;

const clean = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== ''));
export function toRecord(kind, input) {
  if (kind === 'furniture') {
    const size = p => ({ name: p.name || '', w: Math.round(p.w), d: Math.round(p.d), h: Math.round(p.h) }), a = input.apart;
    const apart = a && clean({ source: a.source, url: a.url, tools: a.tools, parts: a.parts.map(p => clean({ ...size(p), count: p.count > 1 ? p.count : undefined, source: p.source, url: p.url === a.url ? undefined : p.url })) });
    return clean({ keepUpright: false, ...input, quote: undefined, imageUrl: undefined, source: 'auto', detachable: !!apart, parts: input.parts.map(size), apart, shape: Shape.clean(input.shape) });
  }
  const dims = {};
  for (const k in input.dims) { const d = input.dims[k]; if (d && CarModel.DIMS[k]) dims[k] = clean({ value: Math.round(d.value), tol: Math.round(d.tol ?? 20), source: d.source, url: d.url }); }
  return clean({ ...input, generation: input.generation || undefined, aliases: input.aliases || [], dims });
}
// 이미 있는 기록이면 새로 찾은 값만 덮어쓴다
export function merge(kind, old, next) {
  if (!old) return next;
  const m = { ...old, ...next };
  if (kind === 'vehicles') m.dims = { ...old.dims, ...next.dims };
  if (kind === 'furniture' && old.apart && !next.apart) m.detachable = true; // 남겨 둔 분해 정보와 맞춘다
  if (kind === 'furniture' && old.shape?.source === 'photo' && next.shape?.source !== 'photo') m.shape = old.shape; // 사진을 보고 적은 생김새를 짐작으로 덮지 않는다
  if (old.aliases || next.aliases) m.aliases = [...new Set([...(old.aliases || []), ...(next.aliases || [])])];
  return m;
}
export const sameItem = (kind, a, b) => Items.nameKey(kind, a) === Items.nameKey(kind, b);

// 저장하지 않고 PR 본문에만 남기는 증적
export function evidence(kind, input) {
  if (kind === 'furniture') {
    const why = input.imageUrl ? Items.badUrl(input.imageUrl) : '';
    const a = input.apart, quotes = a ? Object.fromEntries([['분해 가능', a.quote], ...a.parts.map(p => ['분해: ' + p.name, p.quote])]) : {};
    return { quotes, quote: input.quote, imageUrl: input.imageUrl, errors: why ? ['imageUrl ' + why] : [] };
  }
  const quotes = {}, errors = [];
  for (const k in CarModel.DIMS) { const d = input.dims[k]; if (!d) continue; if (d.quote) quotes[k] = d.quote; else errors.push(`${k} 증적(quote)`); }
  return { quotes, errors };
}

const link = u => u ? `[${new URL(u).hostname}](${u.replace(/\(/g, '%28').replace(/\)/g, '%29')})` : '직접 잼';
const code = s => '`' + s.replace(/[`\s]+/g, ' ').replace(/!\[/g, '! [').replace(/<(?=[a-z!])/gi, '< ').replace(/\|/g, '/').trim() + '`'; // 코드로 감싸 링크, 멘션, 그림이 되지 않게 한다
const row = c => `| ${c.join(' | ')} |`;
const table = (head, rows) => [row(head), row(head.map(() => '---')), ...rows.map(row)].join('\n');
const FOLD = { full: '접힘', trim: '트림에 따라 다름', ski: '가운데 구멍만', none: '안 접힘' };

export function describe(kind, old, rec, proof) {
  const car = kind === 'vehicles', name = car ? [rec.maker, rec.model, rec.generation].filter(Boolean).join(' ') : `${rec.brand} ${rec.name} (${rec.model})`;
  const act = old ? '수정' : '추가', size = p => p ? Items.sizeOf(p) : '', a = rec.apart, was = (old && old.apart) || { parts: [] };
  let head, dims, extra;
  if (car) {
    const D = CarModel.dimsOf(rec.bodyType), changed = Object.keys(rec.dims).filter(k => !old || JSON.stringify(old.dims[k]) !== JSON.stringify(rec.dims[k]));
    const mine = changed.filter(k => rec.dims[k].source === 'user');
    head = `## 차\n\n- 구분: ${act}\n- 차: ${name}\n- 2열 접힘: ${D === CarModel.DIMS ? FOLD[rec.foldType] : '해당 없음(픽업)'}\n- 이유: ${proof.why || '서비스 사용자가 자기 AI로 치수를 찾아 제출했어요.'}`;
    dims = table(['항목', '이전(mm)', '새 값(mm)', '오차(±mm)', '출처', '자료에 적힌 그대로'], changed.map(k => { const a = old && old.dims[k], b = rec.dims[k]; return [D[k][0], a ? a.value : '', b.value, b.tol, link(b.url), code(proof.quotes[k])]; }));
    extra = `## 못 찾은 항목\n\n${Object.keys(D).filter(k => !rec.dims[k]).map(k => D[k][0]).join(', ') || '없음'}\n\n## 사진\n\n${mine.length ? '사진 없이 잰 방법만 제출됐어요: ' + mine.map(k => D[k][0]).join(', ') : '없음'}`;
  } else {
    head = `## 가구\n\n- 구분: ${act}\n- 제품: ${rec.brand} ${rec.name}\n- 정확한 모델명: ${rec.model}\n- 눕혀서 실어도 되나요: ${rec.keepUpright ? '아니요' : '네'}\n- 분리되나요: ${!a ? '아니요, 또는 모름' : !proof.quotes['분해 가능'] ? '네, 이미 있던 분해 정보를 그대로 둬요' : a.parts.length ? '네, 부품별 치수를 아래에 적었어요' : '네, 부품 치수는 못 찾았어요'}\n- 이유: ${proof.why || '서비스 사용자가 자기 AI로 치수를 찾아 제출했어요.'}`;
    dims = table(['부품', '이전 가로×세로×높이(mm)', '새 가로×세로×높이(mm)', '출처', '자료에 적힌 그대로'], [...rec.parts.map((p, i) => [p.name || '전체', size(old && old.parts[i]), size(p), link(rec.url), code(proof.quote)]),
      ...(proof.quotes['분해 가능'] ? [['분해 가능', was.url ? '네' : '', '네', link(a.url), code(proof.quotes['분해 가능'])], ...a.parts.map(p => ['분해: ' + p.name, size(was.parts.find(x => x.name === p.name)), size(p), link(p.url || a.url), code(proof.quotes['분해: ' + p.name])])] : [])]);
    extra = `## 이미지\n\n${proof.imageUrl ? link(proof.imageUrl) : '없음'}`;
  }
  const said = [['출처', '페이지를 열어 새 값이 적힌 것을 봤다', 'source'], ['대상', car ? '자료의 제조사, 모델, 세대가 이 차와 같다' : '자료의 브랜드와 모델명이 위와 같다', 'target'],
    ['측정 기준', car ? '트렁크를 잰 값이고, 바닥부터 잰 입구 높이는 턱 높이를 뺐다' : '전체는 포장이 아니라 조립한 바깥 치수이고 가로, 세로, 높이가 맞다. 부품에 포장 치수를 썼으면 이름에 밝혔다', 'method'],
    ['추정 표시', car ? '어림한 값을 넣지 않고 못 찾은 항목에 적었다' : '어림한 값이 없다', 'estimate'], ['개인정보와 권리', car ? '번호판, 얼굴, 주소가 없다. 남의 이미지와 표 전체를 옮기지 않았고, 로그인이 필요한 자료나 무단으로 올린 사본을 출처로 쓰지 않았다' : '판매자, 연락처, 중고 거래 글이 없다. 남의 이미지와 표 전체를 옮기지 않았고, 로그인이 필요한 자료나 무단으로 올린 사본을 출처로 쓰지 않았다', 'privacy']];
  const own = `## 제출한 AI의 확인\n\n- 제출한 AI: ${proof.by ? code(proof.by) : '알 수 없음'} (${proof.via || '연결 서버'})\n\n${table(['기준', '확인할 것', '결과', '근거'], said.map(([n, w, k]) => [n, w, proof.checks[k].result, code(proof.checks[k].why)]))}`;
  const body = `${head}\n\n## 치수와 증적\n\n${dims}\n\n${extra}\n\n${own}\n\n## AI 검증\n`;
  const comment = `같은 항목이 한 번 더 제출됐어요.\n\n${dims}\n\n${extra}\n\n${own}\n\n<details><summary>기록 전체</summary>\n\n\`\`\`json\n${JSON.stringify(rec, null, 2)}\n\`\`\`\n\n</details>`;
  return { record: rec, title: `${car ? '차' : '가구'} ${act}: ${name}`, body, comment };
}
