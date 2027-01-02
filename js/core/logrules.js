// 이용 기록(로그)의 규칙. 브라우저(log.js)와 서버(api/log.mjs)가 함께 쓴다. 화면 코드(DOM)를 넣지 않는다.
// 여기 적힌 이벤트와 속성만 남긴다. 적은 글은 clean이 전화번호, 이메일, 주소를 지우고 60자로 자른다. 설명은 docs/logging.md
(function (g) {
const EVENTS = { // 속성마다 값의 종류. id 기록의 id, word 정해진 낱말, text 이용자가 적은 글, size 가로x세로x높이(mm), host 도메인, bool, num
  visit: { device: 'word', ref: 'host', shared: 'bool', back: 'bool' },           // 사이트를 엶. shared 공유 주소로 옴, back 전에 쓴 적 있음
  car_pick: { car: 'id', name: 'text', origin: 'word', trust: 'word' },           // 차를 고름. origin 이 기기에서 더한 차(auto, user, average), trust 치수의 근거(known, some, guess, mine)
  car_miss: { q: 'text' },                                                        // 차를 검색했는데 목록에 없음
  car_find: { q: 'text', result: 'word' },                                        // 없는 차를 웹에서 찾음. result found, nodims, none, limit, wait, down
  furn_pick: { item: 'id', name: 'text', source: 'word', market: 'text', size: 'size' }, // 가구를 정함. 판매 글의 크기로 정했거나 공유 주소로 받은 가구면 name을 비운다. source official·measured 저장된 가구, auto AI가 찾음, user 직접 넣음
  furn_miss: { q: 'text', code: 'word', link: 'host', market: 'text' },           // 가구를 못 찾음. code none, limit, wait, down. 판매 글에서 온 이름은 q를 비운다
  result: { car: 'id', item: 'id', size: 'size', status: 'word', seat: 'word', form: 'word', basis: 'word' }, // 판정이 나옴
  measure: { car: 'id', dim: 'word', value: 'num' },                              // 차 치수를 직접 재서 넣음(mm)
  click: { name: 'word' },                                                        // 단추를 누름. 단추의 id만 남기고 글은 남기지 않는다
  error: { msg: 'long', at: 'word' },                                             // 화면 오류. at 파일:줄
};
const KIND = {
  id: v => typeof v === 'string' && /^[a-z0-9][a-z0-9._-]{0,63}$/i.test(v) ? v : undefined,
  word: v => typeof v === 'string' && /^[A-Za-z0-9:._-]{1,40}$/.test(v) ? v : undefined,
  host: v => typeof v === 'string' && /^[a-z0-9][a-z0-9.-]{0,59}$/.test(v) ? v : undefined,
  size: v => typeof v === 'string' && /^\d{2,4}x\d{2,4}x\d{2,4}(?:,\d{2,4}x\d{2,4}x\d{2,4}){0,7}$/.test(v) ? v : undefined,
  bool: v => typeof v === 'boolean' ? v : undefined,
  num: v => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= 100000 ? Math.round(v) : undefined,
  text: v => clean(v, 60) || undefined,
  long: v => clean(v, 200) || undefined,
};
// 적은 글에서 개인정보로 보이는 것을 지운다. 주소가 적혀 있으면 글을 통째로 버린다
const ROAD = /[가-힣]{2,10}(?:로|길)\s?\d{1,4}(?:-\d{1,4})?(?:번길)?(?![\d가-힣])|\d{1,4}동\s?\d{1,4}호|[가-힣]{1,8}(?:아파트|빌라|오피스텔)\s?\d{1,4}동/;
function clean(text, max = 60) {
  if (typeof text !== 'string') return '';
  let s = text.slice(0, 1000).normalize('NFC')
    .replace(/(?:https?:\/\/|www\.)\S+/gi, ' ')                         // 주소(URL)
    .replace(/\S+@\S+\.\S+/g, ' ')                                      // 이메일
    .replace(/\d{6}\s?-\s?[1-4]\d{6}/g, ' ')                            // 주민등록번호
    .replace(/(?<![\d.])(?:\+82[\s.-]?|\(?0)\d{1,2}\)?[\s.-]?\d{3,4}[\s.-]?\d{4}(?!\d)/g, ' ') // 전화번호
    .replace(/\d{12,}|(?:\d{2,6}-){2,}\d{2,8}/g, ' ')                   // 계좌나 카드 번호처럼 긴 숫자
    .replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim();
  if (ROAD.test(s)) return '';
  return s.slice(0, max).trim();
}
// 아는 이벤트면 아는 속성만 남긴 것을, 모르는 이벤트면 null을 준다
function event(name, props) {
  const rule = Object.prototype.hasOwnProperty.call(EVENTS, name) && EVENTS[name]; if (!rule) return null;
  const out = {}, p = props && typeof props === 'object' ? props : {};
  for (const k of Object.keys(rule)) { const v = KIND[rule[k]](p[k]); if (v !== undefined) out[k] = v; }
  return out;
}
// 서버가 받은 묶음 { sid, events: [{ e, p, t }] }. 틀리면 null
const MAX = 20;
function batch(o, now) {
  if (!o || typeof o !== 'object' || typeof o.sid !== 'string' || !/^[a-z0-9]{10,24}$/.test(o.sid) || !Array.isArray(o.events) || !o.events.length || o.events.length > MAX) return null;
  const events = [];
  for (const x of o.events) {
    const p = x && typeof x === 'object' && typeof x.e === 'string' ? event(x.e, x.p) : null; if (!p) continue;
    const t = typeof x.t === 'number' && x.t <= now + 60000 && x.t > now - 3600000 ? Math.round(x.t) : now; // 한 시간 안의 시각만 믿는다
    events.push({ e: x.e, p, t });
  }
  return events.length ? { sid: o.sid, events } : null;
}
g.LogRules = { EVENTS, MAX, clean, event, batch };
if (typeof module !== 'undefined' && module.exports) module.exports = g.LogRules;
})(typeof window !== 'undefined' ? window : globalThis);
