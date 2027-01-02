// 공유 주소의 # 뒤에 적는 글. 연 사람이 같은 판정을 보도록 차, 가구, 분해 부품을 담는다. 화면 코드는 넣지 않는다
(g => {
const ok = n => n > 0 && n < 5000, size = p => [p.w, p.d, p.h].join('x');
const sizes = ps => ps.map(size).join(','), est = x => x.source === 'estimated';
// 분해 부품 한 개: [e]가로x세로x높이[x개수]*이름. 앞의 e는 추정치다
const part = p => (est(p) ? 'e' : '') + size(p) + (p.count > 1 ? 'x' + p.count : '') + '*' + (p.name || '');
function unpart(s) {
  const m = /^(e?)([\d.]+)x([\d.]+)x([\d.]+)(?:x(\d+))?\*([^]*)$/.exec(s), [w, d, h] = m ? m.slice(2, 5).map(Number) : []; if (!m || ![w, d, h].every(ok)) return null;
  const n = Math.min(20, +m[5] || 1); return { name: m[6].trim().slice(0, 20), w, d, h, ...(n > 1 ? { count: n } : {}), source: m[1] ? 'estimated' : 'user', shared: true };
}
// 크기를 다 적지 않은 부품은 보내는 쪽에서도 판정에 쓰지 않으므로 뺀다. 0은 분해 정보가 없다는 뜻이다
const pack = a => !a ? ['0'] : [est(a) ? 'e' : 'k', ...(a.parts.every(p => [p.w, p.d, p.h].every(ok)) ? a.parts.map(part) : [])];
function make(st, known) { // known: 목록에 있는 가구. 없으면 크기와 이름을 적는다
  const f = st.furn || {}, q = new URLSearchParams({ car: st.car }), base = f.edited ? null : known;
  if (base) q.set('item', f.id); else { q.set('size', sizes(st.parts)); for (const k of ['name', 'brand', 'model']) if (f[k]) q.set(k, f[k]); if (st.parts.length > 1) for (const p of st.parts) q.append('piece', p.name || ''); }
  const a = pack(st.apart); if (a.join() !== pack(base && base.apart).join()) { q.set('apart', a[0]); for (const p of a.slice(1)) q.append('part', p); }
  if (st.pickForm && st.apart && st.apart.parts.length) q.set('form', st.form);
  if (st.upright) q.set('upright', 1); if (st.soft) q.set('soft', st.soft); if (st.pick && st.mode) q.set('seat', st.mode);
  return q.toString();
}
function read(hash, furniture) { // 가구를 알아볼 수 없으면 null. 주소는 누구나 고칠 수 있어 출처(제조사, 실측)는 믿지 않고 공유받은 값으로만 둔다
  const q = new URLSearchParams(hash), text = (k, n) => (q.get(k) || '').trim().slice(0, n), known = furniture.find(f => f.id === q.get('item')), pieces = q.getAll('piece');
  const list = (q.get('size') || '').split(',').slice(0, 8).map(s => s.split('x').map(Number)), good = list.every(s => s.length === 3 && s.every(ok));
  const f = known || (good && { name: text('name', 60) || '직접 넣은 가구', brand: text('brand', 40), model: text('model', 60), source: 'user', shared: true, parts: list.map(([w, d, h], i) => ({ name: list.length > 1 ? (pieces[i] || '').trim().slice(0, 20) || '부품 ' + (i + 1) : '', w, d, h })) }); if (!f) return null;
  let apart = f.apart || null;
  if (q.has('apart')) { const k = q.get('apart'), ps = q.getAll('part').map(unpart), parts = ps.length <= 12 && ps.every(Boolean) ? ps : []; apart = k === 'k' || (k === 'e' && parts.length) ? { source: k === 'e' ? 'estimated' : 'user', shared: true, parts } : null; }
  const soft = Number(q.get('soft')), pick = (k, xs) => xs.includes(q.get(k)) ? q.get(k) : '';
  return { car: q.get('car'), f, apart, form: apart && apart.parts.length ? pick('form', ['whole', 'apart']) : '', upright: q.has('upright'), soft: soft > 0 && soft <= 200 ? soft : 0, seat: pick('seat', ['up', 'folded']) };
}
g.ShareLink = { make, read };
})(typeof window === 'undefined' ? globalThis : window);
