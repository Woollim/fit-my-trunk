// 무료 AI로 가구(치수, 분해 부품, 생김새)와 목록에 없는 차의 트렁크 치수 조사하기. 키는 서버(api/find.mjs)에 있고, 키를 등록해 배포한 사이트에서만 켜진다.
(function (g) {
const meta = document.querySelector('meta[name="free-ai"]'); if (!g.Connect || !meta) return;
const glm = /glm/.test(meta.content), gem = /gemini/.test(meta.content), web = [/tinyfish/.test(meta.content) && 'TinyFish', /tavily/.test(meta.content) && 'Tavily'].filter(Boolean).join(', '), who = [glm && '중국계 회사 Z.ai의 GLM', gem && 'Google Gemini'].filter(Boolean).join(', ');
const fail = (m, code = 'down') => Object.assign(new Error(m), { manual: true, code }); // code: limit(한도를 다 씀), wait(너무 자주 찾음), none(확인하지 못함), down(고장이나 지연)
// job: { q: 가구 이름, url: 제품 주소 } 또는 분해 부품만 찾을 때 { q, size: [가로, 세로, 높이] }, 차를 찾을 때 { car: 차 이름 }
async function ask(prompt, job) {
  const p = new URLSearchParams(); if (job.car) p.set('car', job.car.slice(0, 60)); if (job.q) p.set('q', job.q.slice(0, 120)); if (job.size) p.set('size', job.size.map(Math.round).join('x')); else if (job.url) p.set('url', job.url);
  let r, o; try { r = await fetch('/api/find?' + p, { signal: AbortSignal.timeout(115000) }); } catch (e) { throw fail('무료 AI에 닿지 못했어요.'); }
  try { o = await r.json(); } catch (e) { if (r.ok) throw fail('무료 AI에 닿지 못했어요.'); } o = o || {}; // Vercel 방화벽이 막으면 우리 형식이 아닌 429가 온다
  if (r.status === 429 && !o.code) throw fail('짧은 시간에 너무 많이 찾았어요. 10분 뒤에 다시 찾아 주세요.', 'wait');
  if (!r.ok) throw fail((typeof o.error === 'string' && o.error) || '무료 AI에 문제가 생겼어요.', o.code);
  if (job.car) { if (!o.car) throw fail(typeof o.error === 'string' && o.error || '어떤 차인지 확인하지 못했어요.', 'none'); return JSON.stringify(o.car); }
  if (o.furniture && !o.furniture.items.length) throw fail(o.furniture.error, 'none'); // 못 찾으면 쓰던 AI에 물어보는 칸으로 넘긴다
  if (job.size && !o.apart) throw fail('분해할 수 있다는 자료를 찾지 못했어요.', 'none');
  return JSON.stringify(o);
}
Connect.add({ name: '무료 AI', ask, note: '무료 AI로 찾고', about: `목록에 없는 차와 가구는 무료 AI(${who})와 웹 검색(${web})으로 찾아요. 적은 이름과 주소가 해외에 있는 이 회사들로 가니 이름이나 연락처는 적지 마세요. 새로 찾은 차와 가구는 누구나 보는 저장소에 치수와 출처만 등록 신청해요.${gem ? ' Google은 적은 글을 제품 개선에 쓰고 사람이 볼 수 있어요. 만 18세 이상만 쓸 수 있어요.' : ' 만 18세 미만은 보호자 허락을 받고 쓰세요.'}` });
})(window);
