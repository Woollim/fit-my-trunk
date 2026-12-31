// 없는 차와 가구의 치수 찾기. 보는 사람의 Claude로 웹을 검색하거나, 다른 AI에 붙여 넣을 요청문을 만든다.
(function (g) {
const { DIMS } = CarModel;
const carPrompt = q => `자동차 트렁크 치수를 웹에서 찾아 JSON 하나로만 답해 주세요. 대상: "${q.replace(/["\n]/g, ' ').slice(0, 80)}" (한국에서 부르는 이름일 수 있음)

찾는 순서: ridc.org.uk 실측, 제조사 설명서, ADAC나 km77 같은 시험 기관 실측, 개인 줄자 실측.
규칙: 단위는 mm. 실제로 자료에서 본 값만 넣고, 없으면 null. 추측 금지. 값마다 그 값이 있는 페이지의 https 주소가 있어야 함. 차 바깥 치수와 용량(L)을 트렁크 치수로 바꾸지 말 것. RiDC의 입구 높이는 바닥부터 잰 값이므로 턱 높이(Boot sill height to floor of car)를 빼서 openingHeight에 넣을 것.
실제로 있는 차를 특정할 수 없으면 {"error":"이유"}로 답할 것.

항목 뜻:
${Object.entries(DIMS).map(([k, d]) => `- ${k}: ${d[0]}. ${d[3]}`).join('\n')}

형식:
{"id":"영문-소문자-세대","maker":"제조사(한글)","model":"모델(한글)","generation":"세대와 연식","bodyType":"sedan|hatch|suv|wagon|van","foldType":"full(2열이 접힘)|trim(트림에 따라 다름)|ski(가운데 구멍만)|none","aliases":["영문명"],"dims":{"floorWidth":{"value":1000,"url":"https://...","official":false},"lengthUp":null}}`;
const furnPrompt = q => `가구의 바깥 치수를 웹에서 찾아 JSON 하나로만 답해 주세요. 대상: "${q.replace(/["\n]/g, ' ').slice(0, 100)}"

규칙: 단위는 mm. 판매 페이지나 제조사 페이지에서 본 값만 쓸 것. 추측 금지. 못 찾거나 제품을 특정할 수 없으면 {"error":"이유"}로 답할 것. 다리나 상판을 공구로 분리할 수 있다고 자료에 나오고 부품 치수도 있으면 부품별로 나눌 것. w는 가로, d는 세로(깊이), h는 높이.

형식:
{"id":"영문-소문자","name":"제품명","brand":"브랜드","url":"https://...","detachable":false,"parts":[{"name":"본체","w":800,"d":400,"h":1200}]}`;

function parse(text) {
  const s = String(text || ''), a = s.indexOf('{'), b = s.lastIndexOf('}'); if (a < 0 || b <= a) throw new Error('답에서 JSON을 찾지 못했어요.');
  let o; try { o = JSON.parse(s.slice(a, b + 1)); } catch (e) { throw new Error('답의 JSON 형식이 올바르지 않아요.'); }
  if (o.error) throw new Error('찾지 못했어요. ' + String(o.error).slice(0, 160));
  return o;
}
function toCar(text) {
  const o = parse(text); if (!o.maker || !o.model) throw new Error('어떤 차인지 확인하지 못했어요.');
  const r = CarModel.fromSearch(o);
  if (!Object.keys(r.rec.dims).length) r.empty = true;
  return r;
}
function toFurniture(text) {
  const o = parse(text), n = x => Math.round(Number(x)), s = (x, k) => String(x || '').slice(0, k);
  const parts = (Array.isArray(o.parts) ? o.parts : []).slice(0, 8).map(p => ({ name: s(p.name, 20), w: n(p.w), d: n(p.d), h: n(p.h) }));
  const rec = { id: s(o.id, 60).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item-' + Date.now().toString(36), name: s(o.name, 60), brand: s(o.brand, 40), url: /^https:\/\/\S+$/.test(o.url || '') ? o.url : '', source: 'auto', detachable: o.detachable === true, parts };
  if (!rec.url) throw new Error('출처 주소가 없어 쓰지 않았어요.');
  if (CarModel.checkFurniture(rec).length) throw new Error('치수가 빠졌거나 이상해서 쓰지 않았어요.');
  return rec;
}
async function ask(prompt, signal) {
  const sample = g.claude && g.claude.use ? await Promise.race([g.claude.use('sample'), new Promise(r => setTimeout(r, 8000, null))]) : null;
  if (!sample) throw Object.assign(new Error('이 화면에서는 AI를 바로 부를 수 없어요.'), { manual: true });
  const lim = await sample.limits();
  if (!lim.webSearch) throw Object.assign(new Error('여기서는 웹 검색을 쓸 수 없어요.'), { manual: true });
  try { return (await sample(prompt, { webSearch: true, signal })).text; } catch (e) {
    if (e && e.code === 'rate_limited') throw Object.assign(new Error('AI 사용 한도에 닿았어요. 잠시 뒤 다시 해 보세요.'), { manual: true });
    if (e && e.code === 'not_granted') throw Object.assign(new Error('AI 사용을 허락하지 않아 찾지 못했어요.'), { manual: true });
    throw Object.assign(new Error('AI가 답을 끝내지 못했어요.'), { manual: true });
  }
}
g.Finder = { carPrompt, furnPrompt, toCar, toFurniture, ask };
})(window);
