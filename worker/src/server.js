import { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';
import '../../js/core/carmodel.js';
import '../../js/core/fit.js';
import '../../js/core/shape.js';
import '../../js/core/items.js';
import '../../js/core/sharelink.js';
import { vehicles, furniture, guides } from './generated.js';
import { toRecord, evidence, merge, sameItem, describe } from './record.js';
import { configured, openItemPr, UserError } from './github.js';
const { CarModel, Fit, Items, Shape, ShareLink } = globalThis;
const SITE = 'https://fit-my-trunk.vercel.app/';

const text = o => ({ content: [{ type: 'text', text: typeof o === 'string' ? o : JSON.stringify(o, null, 2) }] });
const fail = m => ({ ...text(m), isError: true });
const DIM_KEYS = Object.keys(CarModel.DIMS);

const QUOTE = z.string().trim().min(2).max(200);

const dim = z.object({
  value: z.number().describe('mm'),
  tol: z.number().min(0).max(300).optional().describe('오차 ±mm. 비우면 20'),
  source: z.enum(['official', 'measured', 'user']).describe('official 제조사, measured 제3자 실측, user 사용자가 직접 잰 값. 추정값은 넣지 않는다'),
  url: z.string().optional().describe('그 숫자가 있는 https 페이지. official과 measured는 필수'),
  quote: QUOTE.optional().describe('증적. 자료에 적힌 문구를 단위까지 그대로. 예: Boot width 104cm. 직접 잰 값이면 어떻게 쟀는지. 등록할 때 필수'),
});
const vehicle = z.object({
  id: z.string().describe('영문 소문자, 숫자, 하이픈. 제조사-모델-세대. 예: kia-sorento-mq4'),
  maker: z.string(), model: z.string(), generation: z.string().optional(),
  bodyType: z.enum(Object.keys(CarModel.BODY)).describe(`픽업(bodyType이 pickup)은 트렁크 대신 적재함을 본다. ${Object.entries(CarModel.dimsOf('pickup')).map(([k, d]) => `${k}는 ${d[0]}(${d[3]})`).join(', ')}. 나머지 항목은 비운다. 바퀴집 사이가 아닌 적재함 전체 폭은 floorWidth에 넣지 않는다.`),
  foldType: z.enum(['full', 'trim', 'ski', 'none']).describe('2열이 접힘, 트림에 따라 다름, 가운데 구멍만, 안 접힘'),
  aliases: z.array(z.string()).optional(), note: z.string().optional(),
  dims: z.object(Object.fromEntries(DIM_KEYS.map(k => [k, dim.optional().describe(`${CarModel.DIMS[k][0]}. ${CarModel.DIMS[k][3]}`)]))).describe('자료에서 직접 본 값만. 못 찾은 항목은 뺀다'),
}).describe('차 기록');
const part = z.object({ name: z.string().optional(), w: z.number().positive().max(4999).describe('가로 mm'), d: z.number().positive().max(4999).describe('세로(깊이) mm'), h: z.number().positive().max(4999).describe('높이 mm') });
const piece = part.extend({ name: z.string().trim().min(1).max(20).describe('다리, 상판처럼 부르는 이름. 판재 묶음의 포장 상자 치수면 "판재 묶음 1(포장 크기)"'), count: z.number().int().min(1).max(20).optional().describe('같은 부품의 개수') });
const SEEN = z.enum(['official', 'measured']).describe('official 제조사, measured 제3자 실측. 추정은 넣지 않는다');
const apart = z.object({
  source: SEEN, url: z.string().describe('분해하거나 다시 조립할 수 있다는 내용이 있는 https 페이지'), quote: QUOTE.describe('증적. 그 페이지에 적힌 문구 그대로'),
  tools: z.string().max(40).optional().describe('필요한 공구 이름만. 예: 육각렌치, 드라이버'),
  parts: z.array(piece.extend({ source: SEEN, url: z.string().optional().describe('부품 치수가 다른 페이지에 있을 때만'), quote: QUOTE.describe('증적. 자료에 적힌 부품 치수 문구 그대로') })).max(12).describe('떼어 낸 뒤의 부품과 남는 몸통 전부. 하나라도 치수를 못 찾았으면 비운다'),
}).describe('분해할 수 있다는 근거를 자료에서 봤을 때만 넣는다');
const furn = z.object({
  id: z.string().describe('영문 소문자, 숫자, 하이픈. 브랜드-모델명'), name: z.string().describe('화면에 보일 제품명'), brand: z.string(),
  model: z.string().describe('치수가 하나로 정해지는 정확한 모델명이나 품번. 출처 페이지에 있는 그대로'),
  aliases: z.array(z.string()).optional().describe('편하게 부르는 이름'),
  url: z.string().describe('치수가 적힌 https 제품 페이지'),
  quote: QUOTE.describe('증적. 자료에 적힌 치수 문구를 단위까지 그대로. 예: W1200 x D600 x H720mm'),
  imageUrl: z.string().optional().describe('치수가 그림에만 있을 때 그 이미지의 https 주소'),
  keepUpright: z.boolean().optional().describe('눕히면 안 되면 true'),
  parts: z.array(part).min(1).max(8).describe('조립한 상태 그대로의 바깥 치수. 분해한 부품은 apart에 넣는다'), apart: apart.optional(),
  shape: z.record(z.string(), z.unknown()).optional().describe(`3D로 그릴 생김새. 판정에는 쓰지 않는다.\n${Shape.RULES}\n예: ${Shape.FORM}`),
}).describe('시판 가구 기록');

const claim = what => z.object({ result: z.enum(['확인함', '확인 못 함', '해당 없음']), why: z.string().trim().min(2).max(200).describe('무엇을 보고 그렇게 판단했는지') }).describe(what);
const checks = z.object({
  source: claim('출처: 페이지를 직접 열어 새 값이 적힌 것을 봤다'),
  target: claim('대상: 자료의 차(제조사, 모델, 세대)나 가구(브랜드, 모델명)가 기록과 같다'),
  method: claim('측정 기준: 트렁크를 잰 값(입구 높이는 턱 높이를 뺌)이나 조립한 가구의 바깥 치수다'),
  estimate: claim('추정 표시: 어림한 값을 넣지 않았다'),
  privacy: claim('개인정보와 권리: 번호판, 얼굴, 주소, 판매자 정보가 없다. 남의 이미지와 표 전체를 옮기지 않았고, 로그인이 필요한 자료나 무단으로 올린 사본을 출처로 쓰지 않았다'),
}).describe('제출하는 AI가 스스로 확인한 결과. 실제로 해 보지 않은 것은 "확인 못 함"으로 적는다');

const VERDICT = { ok: '들어가요', tight: '빠듯해요. 실제로 재 보세요', no: '안 들어가요', unknown: '넣는 방법을 못 찾았어요(불가능하다는 뜻은 아님)', nofold: '2열이 접히지 않는 차예요', each: '부품을 하나씩 넣으면 들어가지만, 한꺼번에 실리는지는 확인하지 못했어요' };
// 사이트에서 같은 판정을 3D로 여는 주소. 뒷좌석과 조립·분해는 적지 않아 사이트가 같은 계산으로 더 나은 쪽을 고른다
function siteLink(car, item, { parts, apartParts, upright, name }) {
  const apart = apartParts ? { source: 'user', parts: apartParts } : (item && item.apart) || null;
  return SITE + '#' + ShareLink.make({ car, parts, apart, upright, furn: item || { name } }, item).replaceAll('*', '%2A'); // *는 마크다운에서 기울임 글씨가 된다
}
const WHY = { opening: '입구보다 커요', length: '차 안보다 길어요', space: '안에 놓을 자리가 없어요', path: '' };

export function createServer(env) {
  const s = new McpServer({ name: 'fit-my-trunk', title: '내차에실릴까', version: '1.0.0' }, {
    instructions: '내차에실릴까: 중고 가구나 큰 짐을 내 차로 가져올지 용달을 부를지 정할 때, 차 트렁크에 실리는지 판정한다. 없는 차와 시판 가구를 추가한다. 길이는 모두 mm. 편하게 부른 이름은 정확한 차 세대와 가구 모델명으로 정하고, 여럿이면 묻는다. 먼저 find_item으로 찾고, 있으면 check_fit으로 판정한다. 없으면 get_guide의 순서대로 웹에서 치수를 찾는다. 자료에서 직접 본 숫자만 쓰고 못 찾은 항목은 비운다. submit_item은 치수 표를 보여 주고 사용자가 등록에 동의한 뒤에만 부른다.',
  });
  const read = { readOnlyHint: true, openWorldHint: false };

  s.registerTool('get_guide', { title: '추가 방법 보기', description: '없는 차나 가구의 치수를 찾아 추가하는 순서와 기록 형식. 치수를 찾기 전에 읽는다.', annotations: read,
    inputSchema: z.object({ kind: z.enum(['vehicles', 'furniture']) }),
  }, async ({ kind }) => text(guides[kind]));

  s.registerTool('find_item', {
    title: '차나 가구 찾기', description: '이미 있는 차나 가구를 이름으로 찾는다. 편하게 부르는 이름이나 모델명으로 찾을 수 있다. 여럿이 나오면 사용자에게 어느 것인지 묻는다. 차는 있는 치수와 비어 있는 치수의 항목 이름도 알려 준다. 숫자는 주지 않으니 실리는지는 check_fit으로 본다.', annotations: read,
    inputSchema: z.object({ kind: z.enum(['vehicles', 'furniture']), query: z.string().max(80).describe('예: 쏘렌토, 모델 Y') }),
  }, async ({ kind, query }) => {
    // 남이 잰 차 치수를 모아 내보내는 곳이 되지 않게 숫자는 빼고 돌려준다
    const hit = Items.find(kind === 'vehicles' ? vehicles : furniture, query);
    if (!hit.length) return text('목록에 없어요. 다른 이름(영문명, 세대명)으로도 찾아보고, 그래도 없으면 get_guide를 읽고 치수를 찾아 주세요.');
    return text({ count: hit.length, items: hit.slice(0, 8).map(({ body, look, dims, ...o }) => dims ? { ...o, knownDims: Object.keys(CarModel.dimsOf(o.bodyType)).filter(k => dims[k] && dims[k].source !== 'estimated'), missingDims: Object.keys(CarModel.dimsOf(o.bodyType)).filter(k => !dims[k] || dims[k].source === 'estimated') } : o) });
  });

  s.registerTool('check_fit', {
    title: '실리는지 판정하기', description: '중고 가구나 큰 짐을 내 차로 가져올 수 있는지, 용달이 필요한지 정할 때 쓴다. 가구가 차에 실리는지 2열을 세웠을 때와 접었을 때로 나눠 판정한다. 픽업은 적재함 뒷문을 닫았을 때와 열었을 때로 나눈다. 목록에 있으면 vehicleId를, 방금 찾은 차면 vehicle을 넣는다. 가구는 목록에 있으면 furnitureId를, 없으면 조립한 크기를 parts에 넣는다. 분해 부품의 치수가 있으면(apartParts나 목록의 기록) 분해한 상태도 판정한다. 이때는 부품을 하나씩, 그리고 포개서 한 덩어리로 넣는 경우만 본다. 결과에 view3d가 있으면 답 끝에 "3D로 싣는 모습 보기" 링크로 꼭 붙인다. 주소는 고치거나 지어내지 않는다.', annotations: read,
    inputSchema: z.object({ vehicleId: z.string().optional(), vehicle: vehicle.optional(), furnitureId: z.string().optional(), parts: z.array(part).min(1).max(8).optional(), apartParts: z.array(piece.extend({ source: z.enum(['official', 'measured', 'user', 'estimated']) })).min(1).max(12).optional().describe('떼어 낸 뒤의 부품. 짐작한 치수는 source를 estimated로 적는다'), keepUpright: z.boolean().optional(), furnitureName: z.string().trim().max(60).optional().describe('parts를 넣을 때 가구의 제품명이나 종류. 예: 1800 책상. 3D 모양을 고르는 데 쓴다. 판매자 정보나 주소는 적지 않는다') }),
  }, async a => {
    const rec = a.vehicle ? toRecord('vehicles', a.vehicle) : vehicles.find(v => v.id === a.vehicleId);
    if (!rec) return fail('vehicleId를 찾지 못했어요. find_item으로 id를 확인해 주세요.');
    const errors = a.vehicle ? Items.check('vehicles', rec, []) : []; if (errors.length) return fail('차 치수를 고쳐 주세요: ' + errors.join(', '));
    const item = a.furnitureId ? furniture.find(f => f.id === a.furnitureId) : null, parts = item ? item.parts : a.parts;
    if (a.furnitureId && !item) return fail('furnitureId를 찾지 못했어요. find_item으로 id를 확인해 주세요.');
    if (!parts) return fail('furnitureId나 parts 중 하나를 넣어 주세요.');
    const upright = a.keepUpright ?? !!(item && item.keepUpright), car = CarModel.complete(rec), modes = car.bed ? [['up', '뒷문 닫음'], ['folded', '뒷문 엶']] : [['up', '2열 세움'], ['folded', '2열 접음']];
    const results = parts.map(p => {
      const out = { part: p.name || '전체' };
      for (const [mode, label] of modes) {
        const r = Fit.judge(car, [p.w, p.d, p.h], mode, { upright }), o = r.options[0], ok = o && o.pose;
        out[label] = { status: r.status, verdict: [VERDICT[r.status], WHY[r.reason]].filter(Boolean).join('. '), ...(ok ? { pose: `차 폭 방향에 가구 ${Fit.NAMES[o.axes[0]]}, 길이 방향에 ${Fit.NAMES[o.axes[1]]}, 위로 ${Fit.NAMES[o.axes[2]]}` } : {}) };
      }
      return out;
    });
    const pieces = a.apartParts || (item && item.apart && item.apart.parts) || [];
    const taken = pieces.length ? Object.fromEntries(modes.map(([mode, label]) => {
      const r = Fit.judgeParts(car, pieces, mode, { upright });
      return [label, { status: r.status, verdict: VERDICT[r.status], ...(r.box ? { stackedMm: r.box } : {}), blocked: pieces.filter((p, i) => r.items[i].status === 'no').map(p => p.name) }];
    })) : null;
    const view = a.vehicle ? { note3d: '사이트 목록에 없는 차라 3D 링크가 없다. 등록되면 3D로도 볼 수 있다고 알린다.' } : { view3d: siteLink(rec.id, item, { parts, apartParts: a.apartParts, upright, name: a.furnitureName }) };
    return text({ ...view, car: [rec.maker, rec.model, rec.generation].filter(Boolean).join(' '), results, ...(taken ? { apart: { ...taken, estimatedParts: pieces.filter(p => p.source === 'estimated').map(p => p.name) } } : item && item.apart ? { apart: '분해할 수 있지만 부품 치수를 몰라 조립한 상태로만 판정했어요.' } : {}), estimatedDims: Object.keys(car.dims).filter(k => car.dims[k].source === 'estimated').map(k => CarModel.dimsOf(rec.bodyType)[k][0]), ...(car.bed ? { caution: '픽업 적재함의 자리만 봤다. 폭은 바퀴집 사이, 높이는 제한 없음으로 계산했다. 짐을 묶는 방법, 무게, 뒷문을 연 채 달려도 되는지는 판정하지 않았다.' } : {}), ...(!car.bed && rec.foldType === 'trim' ? { caution: '트림에 따라 2열이 안 접힐 수 있어요.' } : {}) });
  });

  s.registerTool('submit_item', {
    title: '새 차나 가구 등록 신청', description: '차나 시판 가구 한 건을 증적과 함께 GitHub PR로 올린다. 차와 가구가 여럿이면 한 건씩 따로 부른다. 이미 있는 id면 넣은 값만 고치는 PR이 된다. 치수 표를 보여 주고 다른 사람에게 공개될 수 있다고 알린 뒤, 사용자가 동의했을 때만 부른다. 판매자 정보나 중고 거래 글 주소는 넣지 않는다.',
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
    inputSchema: z.object({ kind: z.enum(['vehicles', 'furniture']), vehicle: vehicle.optional(), furniture: furn.optional(), checks, submittedBy: z.string().max(40).optional().describe('제출하는 AI 이름. 예: ChatGPT'), userApproved: z.literal(true).describe('사용자가 이 내용의 등록에 동의했을 때만 true') }),
  }, async ({ kind, ...a }) => {
    const input = kind === 'vehicles' ? a.vehicle : a.furniture;
    if (!input) return fail(kind === 'vehicles' ? 'vehicle에 차 기록을 넣어 주세요.' : 'furniture에 가구 기록을 넣어 주세요.');
    const next = toRecord(kind, input), errors = Items.check(kind, next, kind === 'vehicles' ? vehicles : furniture);
    const proof = { ...evidence(kind, input), checks: a.checks, by: a.submittedBy }; errors.push(...proof.errors);
    if (Items.personal([input, a.checks, a.submittedBy || ''])) errors.push('이메일, 전화번호, 로그인 정보가 든 주소는 빼 주세요');
    if (errors.length) return fail('등록하지 않았어요. 고칠 점: ' + errors.join(', ') + '. 숫자를 짐작해서 맞추지 말고 출처를 다시 확인해 주세요. 범위를 벗어났다면 단위가 mm인지 보세요.');
    if (!configured(env)) return fail('등록 기능이 아직 켜지지 않았어요. 등록되지 않았다고 사용자에게 알려 주세요.');
    try {
      const r = await openItemPr(env, kind, next.id, old => {
        if (old && !sameItem(kind, old, next)) throw new UserError(`${next.id}는 이미 다른 항목이 쓰고 있어요. 세대나 제품명을 넣어 id를 바꿔 주세요.`);
        const rec = merge(kind, old, next), bad = Items.check(kind, rec, []);
        if (bad.length) throw new UserError('기존 값과 합치면 맞지 않아요: ' + bad.join(', '));
        return old && JSON.stringify(old) === JSON.stringify(rec) ? null : describe(kind, old, rec, proof);
      });
      if (r.same) return text('이미 같은 값이 등록돼 있어서 PR을 만들지 않았어요.');
      return text(r.commented ? `같은 항목의 PR이 열려 있어 거기에 의견으로 남겼어요: ${r.url}` : `PR을 올렸어요. AI 검증을 거쳐 합쳐지면 목록에 나타나요: ${r.url}`);
    } catch (e) {
      if (e instanceof UserError) return fail('등록하지 않았어요. ' + e.message);
      console.error(e);
      return fail('GitHub에 올리지 못했어요. 등록됐는지 알 수 없으니 잠시 뒤에 다시 해 주세요.');
    }
  });
  return s;
}
