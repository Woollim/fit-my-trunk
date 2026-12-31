{
const SERVICE = '내차에실릴까';
const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const cm = v => (Math.round(v) / 10).toLocaleString('ko', { maximumFractionDigits: 1 });
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('fit.' + k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('fit.' + k, JSON.stringify(v)); } catch (e) {} } };
const STATUS = { ok: '들어가요', tight: '빠듯해요', no: '안 들어가요', unknown: '방법을 못 찾았어요', nofold: '2열이 안 접혀요', each: '하나씩은 들어가요' };
const RANK = { ok: 0, tight: 1, each: 2, unknown: 3, no: 4, nofold: 5 }; // each: 분해한 부품이 하나씩은 들어가지만 한꺼번에 실리는지는 모름
const MODE = { up: '2열 세움', folded: '2열 접음' };
let cars = [], furniture = [], db = null, view = null, forms = null, playing = 0;
const FIRST = 'ikea-malm-chest-6'; // 처음 열었을 때 보여 줄 가구
let st = { v: 2, car: 'kia-sorento-mq4', parts: [], part: 0, upright: false, soft: 0, mode: '', opt: '', furn: null, form: 'whole', apart: null };
// form: whole 조립한 그대로, apart 분해한 부품. apart.parts가 분해한 부품이고 part가 -1이면 포갠 덩어리를 본다
const list = () => st.form === 'apart' && st.apart ? st.apart.parts : st.parts;
let own = store.get('own', {});       // 직접 잰 값 {차id: {치수: {...}}}
let added = store.get('cars', []);    // 이 기기에서 추가한 차

const rec = () => cars.find(c => c.id === st.car) || cars[0];
const vehicle = () => CarModel.complete(rec(), own[rec().id]);
const label = c => [c.maker, c.model].join(' ');
const trust = c => { const d = Object.assign({}, c.dims, own[c.id]), n = ['openingWidth', 'openingHeight', 'floorWidth', 'ceilingHeight', 'lengthUp', 'lengthFolded'].filter(k => d[k] && d[k].source !== 'estimated').length; return n >= 5 ? '실측' : n >= 2 ? '일부 추정' : '추정'; };
const save = () => store.set('state2', st);

// ---- 판정
let timer = 0;
function run(now) { clearTimeout(timer); save(); timer = setTimeout(compute, now ? 0 : 180); }
const filled = p => p.w > 0 && p.d > 0 && p.h > 0;
function compute() {
  const v = vehicle(), modes = ['up', 'folded']; $('stage').classList.remove('busy');
  if (!st.parts.every(filled) || (st.form === 'apart' && !list().every(filled))) { forms = null; $('title').textContent = '치수를 넣어 주세요'; $('why').textContent = '가로, 세로, 높이가 모두 있어야 계산할 수 있습니다.'; blank(); $('forms').innerHTML = $('modes').innerHTML = ''; if (st.form === 'apart' && !list().every(filled)) legend(); stop(); retell(); return; }
  $('demo').hidden = !st.demo; $('pair').textContent = `${label(v)}${v.generation ? ' ' + v.generation : ''}에 ${furnName()}`;
  const opt = { upright: st.upright, soft: st.soft }, each = f => Object.fromEntries(modes.map(m => [m, f(m)]));
  forms = { whole: each(m => { const items = st.parts.map(p => Fit.judge(v, [p.w, p.d, p.h], m, opt)); return { items, status: items.map(r => r.status).reduce((a, b) => RANK[b] > RANK[a] ? b : a) }; }) };
  const a = st.apart && st.apart.parts; if (a && a.length && a.every(filled)) forms.apart = each(m => Fit.judgeParts(v, a, m, { upright: st.upright, estimated: st.apart.source === 'estimated' }));
  if (!st.pickForm) { const w = best('whole'), k = forms.apart ? best('apart') : 'nofold', to = w !== 'ok' && RANK[k] < RANK[w] ? 'apart' : 'whole'; if (to !== st.form) { st.form = to; st.part = 0; st.pickPart = false; } }
  if (!forms[st.form]) st.form = 'whole';
  draw(true); fillForm();
}
const best = f => ['up', 'folded'].map(m => forms[f][m].status).sort((a, b) => RANK[a] - RANK[b])[0];
const overall = m => forms[st.form][m].status;
function current() {
  const f = forms[st.form][st.mode];
  if (!st.pickPart) { const worst = f.items.map((r, i) => [RANK[r.status], i]).sort((a, b) => b[0] - a[0])[0][1]; st.part = f.stack && RANK[f.stack.status] <= 1 ? -1 : st.form === 'apart' ? worst : st.part; }
  if (st.part < 0 && !f.stack) st.part = 0; if (st.part >= f.items.length) st.part = 0;
  const r = st.part < 0 ? f.stack : f.items[st.part], o = r.options.find(x => x.axes.join('') === st.opt) || r.options[0];
  return { r, o, f };
}
// 넣는 자세를 말로 옮긴다. 가구는 앞에서 본 방향, 분해한 부품은 얇은 쪽을 기준으로 부른다
function lay(o) {
  const up = o.axes[2], s = [o.l, o.w, o.h].sort((a, b) => a - b);
  if (st.form !== 'apart') return ['옆으로 눕혀', '뒤로 눕혀', '세운 채'][up];
  return o.h === s[0] ? '납작하게 눕혀' : o.h === s[2] ? '길게 세워' : '옆으로 세워';
}
const turn = o => o.pose ? (o.pose.roll ? ' 한쪽을 들고' : o.pose.yaw ? ' 비스듬히 틀어' : '') : '';
const posture = o => `${lay(o)}${turn(o)} ${cm(o.l)}cm 방향으로`;
const short = s => s.replace(/\(.*\)/, '').trim();
let asking = null; // 재 볼 치수를 찾는 중인 화면. 화면이 바뀌면 늦게 온 답을 버린다
function blank() { asking = null; for (const id of ['facts', 'warns', 'out', 'gaps', 'ways', 'gapSum', 'waySum', 'partPick', 'cap', 'legend']) $(id).innerHTML = ''; $('stage').dataset.s = ''; $('gapsBox').hidden = $('waysBox').hidden = true; }
function draw(reset) {
  const v = vehicle(), a = overall('up'), b = overall('folded');
  if (reset && !st.pick) st.mode = '';
  if (!st.mode) st.mode = RANK[a] <= RANK[b] ? 'up' : 'folded';
  const top = RANK[a] <= RANK[b] ? a : b, off = st.form === 'apart';
  $('title').textContent = off
    ? { ok: a === 'ok' ? '분해하면 접지 않아도 들어가요' : '분해하고 2열을 접으면 들어가요', tight: '분해하면 들어가지만 빠듯해요', each: '분해한 부품이 하나씩은 들어가요', no: '분해해도 안 들어가요', unknown: '분해해도 방법을 못 찾았어요' }[top] || STATUS[top]
    : top === 'ok' ? (a === 'ok' ? '접지 않아도 들어가요' : '2열을 접으면 들어가요') : top === 'tight' ? (RANK[a] <= RANK[b] ? '접지 않아도 되지만 빠듯해요' : '2열을 접어도 빠듯해요') : STATUS[top];
  blank(); $('stage').dataset.s = top;
  $('forms').innerHTML = forms.apart ? [['whole', '조립한 채'], ['apart', '분해해서']].map(([k, n]) => `<button type="button" data-f="${k}" aria-pressed="${st.form === k}"><b>${n}</b><span>${STATUS[best(k)]}</span></button>`).join('') : '';
  $('modes').innerHTML = ['up', 'folded'].map(m => `<button type="button" data-m="${m}" aria-pressed="${st.mode === m}"><b>${MODE[m]}</b><span>${STATUS[overall(m)]}</span></button>`).join('');
  retell();
  const { r, o, f } = current(), many = list().length > 1, pile = st.part < 0, up = st.upright && !pile;
  stop();
  if (!o) { // 접히지 않는 차
    $('why').textContent = v.foldType === 'ski' ? '이 차는 2열이 접히지 않고 가운데 작은 구멍(스키스루)만 열려요. 세운 상태로 확인하세요.' : '이 차는 2열이 접히지 않아요. 세운 상태로 확인하세요.';
    if (view) { view.show(v, Fit.space(v, 'up', 0), null, null); view.tag(0, ''); view.tag(1, ''); } $('play').disabled = $('time').disabled = true; return;
  }
  const sp = Fit.space(v, st.mode, 0), d = Fit.details(v, st.mode, o, up), tight = d.tightest, ok = !!o.pose;
  // 안 될 때는 가장 적게 줄여도 되는 변 하나를 알려 준다
  const wide = d.list.filter(m => /W$/.test(m.id) && m.gap < 0), fix = d.list.filter(m => (m.id === 'height' || m.id === 'length') && m.gap < 0).sort((x, y) => y.gap - x.gap)[0];
  const blocked = d.list.find(m => m.id === 'openH' && m.gap < 0);
  const show = !ok ? blocked || wide[0] || fix || tight : o.k ? wide[0] || fix || blocked || tight : tight, vague = ok && o.k && (show.gap < -120 || show.gap >= 0 || (wide.length && fix)); // 어느 한 곳이 모자란다고 말할 수 없는 경우
  const spot = m => m.id === 'height' ? '넣는 동안 높이' : short(m.label), amount = g => g < 0 ? `${cm(-g)}cm 모자라요` : g < 10 ? '1cm도 안 남아요' : `${cm(g)}cm 남아요`;

  if (off && (many || f.stack)) $('partPick').innerHTML = (f.stack ? [-1] : []).concat(f.items.map((x, i) => i)).map(i => `<button type="button" data-p="${i}" aria-pressed="${i === st.part}">${esc(partName(i))}${i >= 0 && list()[i].count > 1 ? ' ×' + list()[i].count : ''}<small>${STATUS[(i < 0 ? f.stack : f.items[i]).status]}</small></button>`).join('');

  // 결과 한 문장, 넣는 법, 빠듯한 곳
  const who = pile ? `부품을 모두 포갠 묶음(${f.box.map(cm).join('×')}cm)으로 계산했어요. ` : many || off ? `${partName(st.part)} 기준이에요. ` : '';
  $('why').textContent = (who + (ok ? (o.k ? '치수 오차가 유리할 때만 들어가요. 재 보고 결정하세요.' : r.status === 'tight' ? '적힌 치수로는 들어가지만 오차를 생각하면 여유가 없어요.' : '')
    : r.reason === 'opening' ? '트렁크 입구를 지나가지 못해요.' : show.group === 'opening' ? '이 방향으로는 입구를 지나가지 못해요.' : show.id === 'length' ? '입구는 지나지만 차 안보다 길어요.' : '입구는 지나지만 안쪽 자리가 모자라요.')
    + (off && f.status === 'each' ? ' 한꺼번에 다 실리는지는 확인하지 못했어요.' : '')).trim();
  const fact = (k, t) => `<div><dt>${k}</dt><dd>${t}</dd></div>`;
  $('facts').innerHTML = (ok ? fact('넣는 법', `${posture(o)} 밀어 넣으세요`) : '')
    + (vague ? '' : fact(ok ? '빠듯한 곳' : '막히는 곳', `${spot(show)} <strong>${amount(show.gap)}</strong>`))
    + (!ok && !off ? fact('해 볼 것', '<button type="button" data-apart="1">분해해서 계산하기</button>') : '');

  // 결과를 바꿀 수 있는 것만 짧게 알린다
  const hideFail = m => !ok && (m.id === 'height' || m.id === 'length') && m !== fix;
  const key = { openW: 'openingWidth', floorW: 'floorWidth', passW: 'passWidth', openH: 'openingHeight', height: st.mode === 'folded' ? 'passHeight' : 'ceilingHeight', length: st.mode === 'folded' ? 'lengthFolded' : 'lengthUp' };
  const warn = [], measure = (k, t) => `<button type="button" data-dim="${k}">${t}</button>`;
  if (trust(rec()) !== '실측') { const k = d.list.map(m => key[m.id]).find(k => v.dims[k].source === 'estimated'); if (k) warn.push(`<b>이 차는 치수 ${trust(rec()) === '추정' ? '대부분' : '일부'}가 추정이에요.</b> 싣기 전에 재 보세요. ${measure(k, '잰 값 넣기')}`.replace('대부분가', '대부분이')); }
  const general = warn.length;
  if (v.foldType === 'trim' && st.mode === 'folded') warn.push('트림이나 옵션에 따라 2열이 안 접힐 수 있어요.');
  if (off && st.apart.source === 'estimated') warn.push('분해할 수 있는지는 짐작이에요. 먼저 확인하세요.');
  if (off && list().some(p => p.source === 'estimated')) warn.push('부품 치수에 추정이 있어요. 재 보세요.');
  if (off && packed()) warn.push('새 제품 상자 크기로 계산했어요. 완전히 분해되는지 먼저 확인하세요.');
  const tell = () => { $('warns').innerHTML = warn.map(t => `<p>${t}</p>`).join(''); }; tell();
  if (r.status !== 'ok') { // 재 볼 치수는 다시 계산해 찾느라 조금 걸려서 결과를 먼저 보여 준 뒤에 넣는다
    const c = rec(), p = list()[st.part], size = pile ? f.box : [p.w, p.d, p.h], mine = asking = {};
    setTimeout(() => {
      if (mine !== asking) return; const k = Fit.deciding(v, (n, value) => CarModel.complete(c, { ...own[c.id], [n]: { value, tol: 5, source: 'user' } }), size, st.mode, { upright: up, soft: off ? 0 : st.soft })[0]; if (!k) return;
      const x = v.dims[k]; if (general) warn.shift(); warn.unshift(`<b>${short(CarModel.DIMS[k][0])} ${cm(x.value)}cm는 ${x.source === 'estimated' ? '추정이에요' : `오차가 ±${cm(x.tol)}cm예요`}.</b> 이 값에 따라 결과가 바뀔 수 있어요. ${measure(k, '잰 값 넣기')}`); tell();
    }, 60);
  }

  $('play').disabled = $('time').disabled = !ok;
  const parts = off ? drawn(pile) : { part: list()[st.part] }, shape = looks();
  $('cap').textContent = (ok ? `노란 테두리가 트렁크 입구예요. ${pile ? '재생하면 먼저 넣을 것부터 하나씩 실어요.' : '끌어서 돌려 볼 수 있어요.'}` : '들어가지 않아 입구 앞에 세워 두었어요.') + (parts && parts.rest && parts.rest.length ? ' 나머지 부품은 옆 바닥에 두었어요.' : '') + (shape.guessed ? ' 가구 모양은 추정이에요.' : '');
  legend();
  if (view) {
    view.show(v, sp, o, o.pose, { ...parts, shape, apart: off });
    const where = { openW: [0, sp.sill, sp.openW / 2], floorW: [sp.L0 / 2, 0, sp.floorW / 2], passW: [sp.L0, sp.step, sp.floorW / 2], openH: [sp.rake, sp.sill + sp.oh, 0], height: [sp.folded ? sp.L0 : sp.L0 * .6, sp.folded ? sp.step + sp.passH : sp.H, 0], length: [sp.L, sp.step + 250, 0] };
    view.tag(0, vague ? '' : `${spot(show)} ${amount(show.gap)}`, where[show.id], show.gap < 30); view.tag(1, '');
  }
  setTime(1);

  // 싣는 순서, 또는 안 될 때 해 볼 것
  const maxTilt = ok ? o.pose.path.reduce((m, p) => Math.abs(p.a) > Math.abs(m) ? p.a : m, 0) * 57.3 : 0, end = ok ? o.pose.path[o.pose.path.length - 1].a * 57.3 : 0;
  const steps = ok ? [
    st.mode === 'folded' ? '2열을 모두 접고 트렁크를 비우세요.' : '트렁크를 비우고 선반을 빼세요.',
    ...(off ? [`${st.apart.tools ? `공구(${esc(st.apart.tools)})로 ` : ''}부품을 떼고 나사는 봉투에 따로 담으세요.`] : []),
    `${off ? '부품을' : '가구를'} ${lay(o)} ${cm(o.l)}cm 방향이 차 안쪽을 향하게 드세요.`,
    ...(o.pose.roll ? [`한쪽을 약 ${Math.round(o.pose.roll * 57.3)}도 들어 폭을 맞추세요.`] : o.pose.yaw ? [`위에서 볼 때 약 ${Math.round(o.pose.yaw * 57.3)}도 틀어 대각선으로 맞추세요.`] : []),
    Math.abs(maxTilt) > 2 ? `먼저 들어가는 쪽을 ${maxTilt > 0 ? '들어' : '낮춰'} 최대 ${Math.round(Math.abs(maxTilt))}도까지 기울이며 밀어 넣으세요.` : '수평으로 턱을 넘겨 밀어 넣으세요.',
    Math.abs(end) > 2 ? '기울어진 채로 놓이니 움직이지 않게 고정하세요.' : '트렁크 문이 닿지 않는지 천천히 닫아 보세요.']
    : [fix && !blocked && !wide.length && fix.gap > -200 ? `가구의 ${Fit.NAMES[o.axes[fix.id === 'length' ? 1 : 2]]}가 ${cm(-fix.gap)}cm 작으면 들어가요.` : '', off ? '더 작게 나눌 수 있는 부품이 있는지 확인하세요.' : '다리, 상판, 문짝을 뗄 수 있는지 판매자에게 물어보세요.'].filter(Boolean);
  $('out').innerHTML = `<h2>${ok ? '싣는 순서' : '이렇게 해 보세요'}</h2><ol>${steps.map(s => `<li>${s}</li>`).join('')}</ol>`;

  // 접어 둔 자세한 내용
  const row = m => { const g = m.gap, yaw = o.pose && o.pose.yaw && /W$/.test(m.id); return `<div class="m ${g < 0 ? 'bad' : ''}"><span>${m.label}</span><i style="width:${Math.max(3, Math.min(100, Math.abs(g) / 4))}%"></i><strong>${yaw && g >= 0 ? '틀어서 맞춤' : g < 0 ? cm(-g) + 'cm 모자람' : g < 10 ? '1cm 미만' : g >= 390 ? '40cm 이상' : cm(g) + 'cm'}</strong></div>`; };
  const grp = (id, name, pass) => `<div class="grp"><p><span>${name}</span><span class="${pass ? '' : 'bad'}">${pass ? '지나가요' : '걸려요'}</span></p>${d.list.filter(m => m.group === id && !hideFail(m)).map(row).join('')}</div>`;
  $('gaps').innerHTML = grp('opening', '트렁크 입구', d.openingOk) + grp('inside', '차 안쪽', d.insideOk);
  $('gapSum').textContent = vague ? '' : `${spot(show)} ${show.gap < 0 ? '−' : ''}${cm(Math.abs(show.gap))}cm`;
  const w = { ok: '들어가요', tight: '빠듯해요', fail: '안 돼요' }, good = r.options.filter(x => x.status !== 'fail').length;
  $('ways').innerHTML = r.options.map(x => `<button type="button" data-o="${x.axes.join('')}" aria-pressed="${x === o}"><b>${w[x.status]}</b><span>${posture(x)}</span></button>`).join('');
  $('waySum').textContent = `${r.options.length}가지 중 ${good}가지 가능`; $('gapsBox').hidden = false; $('waysBox').hidden = r.options.length < 2;
}
function josa(s, topic) { const c = (s.replace(/\(.*\)/, '').charCodeAt(s.replace(/\(.*\)/, '').length - 1) - 0xac00) % 28; return s + (topic ? (c ? '으로' : '로') : (c ? '이' : '가')); }

// ---- 가구의 생김새. 기록에 없으면 이름과 크기로 짐작한다
function looks() { const f = st.furn || {}, same = furniture.find(x => x.id === f.id), p = st.parts[st.form === 'whole' ? st.part : 0] || st.parts[0]; return Shape.of({ ...f, name: [f.name, st.parts.length > 1 && p.name].filter(Boolean).join(' '), shape: f.shape || (same && same.shape) }, [p.w, p.d, p.h]); }
// ---- 분해한 부품 그리기
const COLORS = ['#ffb800', '#3fbf7f', '#a987ff', '#ff86c0', '#58d0f5', '#ff8a3d', '#d9e36a', '#c98f5a', '#f4f1e6', '#8fa3b8', '#0f9d9d', '#c2508f'];
const paint = (r, L) => r.pieces.map(q => ({ ...q, source: L[q.part], color: COLORS[(L[q.part].id === undefined ? q.part : L[q.part].id) % 12] }));
function drawn(pile) {
  const L = list(); if (pile) return { pieces: paint(Fit.pile(L), L) };
  const rest = L.map((p, id) => ({ ...p, id, count: (p.count || 1) - (id === st.part) })).filter(p => p.count > 0 && filled(p));
  return { part: L[st.part], color: COLORS[st.part % 12], rest: heaps(rest).map(r => ({ box: r.box, pieces: paint(r, rest) })) };
}
function heaps(L) { // 바닥에 둘 부품을 무더기로 나눈다. 세워서만 실어야 하면 하나씩 세워 둔다
  if (!L.length) return [];
  if (st.upright) return L.flatMap((p, part) => Array.from({ length: p.count }, (_, index) => ({ box: [p.w, p.d, p.h], pieces: [{ part, index, axes: [0, 1, 2], size: [p.w, p.d, p.h], at: [0, 0, 0] }] })));
  const { box, pieces } = Fit.pile(L), max = Math.max(500, box[2] / 6), out = []; let base = 0, top = 0, cur = [];
  const end = () => out.push({ box: [box[0], box[1], top - base], pieces: cur.map(q => ({ ...q, at: [q.at[0], q.at[1], q.at[2] - (top + base) / 2] })) });
  for (let n = 0, i = 0; i < pieces.length; n++) {
    const y = []; while (i < pieces.length && pieces[i].layer === n) y.push(pieces[i++]);
    const lo = Math.min(...y.map(q => q.at[2] - q.size[2] / 2)), hi = Math.max(...y.map(q => q.at[2] + q.size[2] / 2));
    if (cur.length && hi - base > max) { end(); cur = []; } if (!cur.length) base = lo; cur.push(...y); top = hi;
  }
  end(); return out;
}
function legend() { // 부품 색 이름표. 그릴 수 없으면 이유를 적는다
  const a = st.apart, off = st.form === 'apart';
  $('legend').innerHTML = off && forms && forms.apart ? `<ul>${list().map((p, i) => `<li><i style="background:${COLORS[i % 12]}"></i>${esc(partName(i))} ${[p.w, p.d, p.h].map(cm).join('×')}cm${p.count > 1 ? ` ${p.count}개` : ''}</li>`).join('')}</ul>${packed() ? '<p>부품마다의 치수는 공개되지 않아 새 제품 포장 묶음으로 그렸어요. 부품을 재서 넣으면 하나하나 그려요.</p>' : ''}`
    : forms && forms.apart ? '' : `<p>분해한 모습은 아직 그릴 수 없어요. ${!a ? '분해할 수 있는지와 부품 치수를 몰라요.' : a.parts.length ? '치수를 다 넣지 않은 부품이 있어요.' : '분해할 수 있지만 부품 치수를 몰라요.'}</p>`;
}

// ---- 재생
function setTime(x) { $('time').value = Math.round(x * 1000); if (view) view.time(x); }
function stop() { cancelAnimationFrame(playing); playing = 0; $('play').textContent = '재생'; }
function play() {
  if (playing) return stop();
  let t = +$('time').value / 1000, last = 0; if (t > .99) t = 0; $('play').textContent = '멈춤';
  const span = st.part < 0 ? Math.min(16000, 2500 + 1500 * list().reduce((n, p) => n + (p.count || 1), 0)) : 4500; // 부품이 많으면 천천히
  const step = n => { if (last) t += (n - last) / span; last = n; setTime(Math.min(1, t)); if (t >= 1) return stop(); playing = requestAnimationFrame(step); }; playing = requestAnimationFrame(step);
}

// ---- 입력
const packed = () => st.apart.parts.some(p => /포장 크기/.test(p.name));
const partName = i => i < 0 ? '모두 포갠 묶음' : list()[i].name || '부품 ' + (i + 1);
function fillForm() {
  const off = st.form === 'apart', L = list(), p = L[st.part] || L[0] || {}, pile = off && st.part < 0, stack = off && forms && forms.apart && forms.apart[st.mode || 'folded'].stack, keep = document.activeElement;
  for (const [id, k] of [['inW', 'w'], ['inD', 'd'], ['inH', 'h']]) { if (keep !== $(id)) $(id).value = pile ? '' : p[k] ? p[k] / 10 : ''; $(id).disabled = pile; }
  $('partRow').hidden = !off || pile; if (keep !== $('inName')) $('inName').value = p.name || ''; if (keep !== $('inCount')) $('inCount').value = p.count || 1;
  $('partOk').hidden = !off || pile || p.source !== 'estimated';
  $('partDel').hidden = pile || !(off || L.length > 1); if (keep !== $('soft')) $('soft').value = st.soft / 10; $('upright').checked = st.upright; furnUI();
  $('partTabs').innerHTML = L.length > 1 || off ? (stack ? [-1] : []).concat(L.map((q, i) => i)).map(i => `<button type="button" data-p="${i}" aria-pressed="${i === st.part}">${esc(partName(i))}${i >= 0 && L[i].count > 1 ? ' ×' + L[i].count : ''}</button>`).join('') : '';
}
const savedApart = store.get('apart', {}); // AI가 찾은 분해 정보 {가구 id: apart}
function setFurniture(f) {
  const own = savedApart[f.id], a = f.apart && f.apart.source !== 'estimated' && f.apart.parts.length ? f.apart : own || f.apart; $('apartMsg').innerHTML = '';
  Object.assign(st, { demo: false, parts: f.parts.map(p => ({ ...p })), part: 0, upright: !!f.keepUpright, soft: 0, pick: false, opt: '', form: 'whole', pickForm: false, pickPart: false, apart: a ? JSON.parse(JSON.stringify(a)) : null, furn: { ...f, parts: undefined, apart: undefined } }); forms = null; fillForm(); run(true);
}
function apartUI() {
  const a = st.apart, src = { official: '제조사 자료', measured: '실측 자료', user: '직접 넣음', estimated: '추정' }, tag = x => `<span class="${x === 'estimated' ? 'est' : ''}">${src[x]}</span>`;
  const link = u => /^https:\/\//.test(u || '') ? ` · <a href="${esc(u)}" target="_blank" rel="noopener">출처</a>` : '';
  const find = `<button type="button" data-apart="1">${a ? '분해 부품 다시 찾기' : '분해 부품 찾기'}</button>`;
  $('apartBox').innerHTML = !a ? `<p>분해할 수 있는지 아직 몰라요.</p>${find}`
    : `<p><b>${a.source === 'estimated' ? '분해할 수 있을 것으로 짐작해요' : packed() ? '조립식이라 분해할 수 있어요' : '분해할 수 있어요'}</b> ${tag(a.source)}${link(a.url)}</p>${a.source === 'estimated' ? '<button type="button" data-sure="1">분해되는 것을 확인했어요</button>' : ''}${a.parts.length ? `<ul>${a.parts.map(p => `<li>${esc(p.name || '부품')} ${filled(p) ? [p.w, p.d, p.h].map(cm).join('×') + 'cm' : '치수 입력 전'}${p.count > 1 ? ` ${p.count}개` : ''} ${tag(p.source)}${p.url && p.url !== a.url ? link(p.url) : ''}</li>`).join('')}</ul>` : '<p>떼어 낸 부품의 치수는 찾지 못했어요. 재서 넣으면 바로 계산합니다.</p>'}${packed() ? '<p>포장 크기는 새 제품을 담은 상자의 크기예요. 전부 분해해 처음처럼 포갰을 때로 봅니다. 뒤판이 못이나 접착제로 붙어 있으면 분해하기 어려울 수 있어요.</p>' : ''}${a.source === 'estimated' || !a.parts.length ? find : ''}`;
}
function lookupApart(btn) {
  panel('furn', true); const f = st.furn || {}, box = document.createElement('div'), key = st.furn, was = JSON.stringify(st.apart); $('apartMsg').replaceChildren(box); // 가구를 바꾸면 이 칸이 떨어져 나가 늦게 온 답이 보이지 않는다
  if (!f.brand || !f.model) { box.innerHTML = '<p>모델명을 몰라 자료를 찾을 수 없어요. 아래에서 부품을 직접 넣어 주세요.</p>'; $('dimBox').open = true; box.scrollIntoView({ block: 'center' }); return; }
  box.scrollIntoView({ block: 'center' });
  find(btn, box, Finder.apartPrompt({ ...f, parts: st.parts }), t => {
    const a = Finder.toApart(t); if (st.furn !== key) return; // 그사이 다른 가구를 골랐다
    if (JSON.stringify(st.apart) !== was) { box.innerHTML = '<p>찾는 동안 부품을 고쳐서 찾은 값은 넣지 않았어요. 바꾸려면 다시 찾아 주세요.</p>'; return; }
    if (!a) { box.innerHTML = '<p>분해할 수 있다는 자료를 찾지 못했어요. 직접 확인했다면 아래에서 부품을 넣어 주세요.</p>'; return; }
    st.apart = JSON.parse(JSON.stringify(a)); st.pickForm = st.pickPart = false; st.part = 0; st.opt = ''; box.innerHTML = '';
    if (f.id) { savedApart[f.id] = a; store.set('apart', savedApart); } run(true); if (a.parts.length) document.querySelector('.stage').scrollIntoView({ block: 'start' });
  });
}
// 고친 값은 직접 넣은 것으로 표시한다. 추정한 부품은 세 변을 모두 고치거나 확인했을 때만 추정을 푼다
function sure(p) { p.source = 'user'; delete p.url; delete p.fixed; }
function edited(k) {
  if (st.form !== 'apart') { if (st.furn && k) st.furn.edited = true; }
  else if (k) { const p = list()[st.part]; if (p.source !== 'estimated') sure(p); else { p.fixed = [...new Set([...(p.fixed || []), k])]; if (p.fixed.length === 3) sure(p); } $('partOk').hidden = p.source !== 'estimated'; }
  fresh(); st.pick = st.demo = false; st.opt = ''; st.pickPart = st.pickForm = true; furnUI(); run();
}
const furnName = () => { const f = st.furn; return f ? [f.brand, f.name].filter(Boolean).join(' ') : '직접 넣은 가구'; };
function furnUI() {
  const f = st.furn || {}, size = st.parts.map(p => (p.name && st.parts.length > 1 ? p.name + ' ' : '') + [p.w, p.d, p.h].map(cm).join('×')).join(', ') + 'cm';
  const src = f.edited ? '치수를 직접 고침' : { official: '제조사나 판매 페이지에서 확인', auto: 'AI가 찾은 값' }[f.source] || '직접 넣은 치수';
  $('furnName').textContent = furnName(); $('furnSize').textContent = size;
  $('furnInfo').innerHTML = `${f.model ? `<b>${esc(f.model)}</b> ` : ''}${src}${f.url ? ` <a href="${esc(f.url)}" target="_blank" rel="noopener">출처</a>` : ''}`;
  apartUI();
}
function carUI() {
  const c = rec(), v = vehicle(); $('carName').textContent = label(c) + (c.generation ? ' ' + c.generation : ''); $('carTrust').textContent = `치수 ${trust(c)}${c.origin === 'auto' ? ', 자동으로 추가' : ''}`;
  $('dimSum').textContent = { 실측: '실측 자료' }[trust(c)] || trust(c);
  const src = { official: '제조사 자료', measured: '실측 자료', user: '직접 잰 값', estimated: '추정' };
  $('dimRows').innerHTML = Object.entries(CarModel.DIMS).map(([k, d]) => { const x = v.dims[k], url = /^https:\/\//.test(x.url || '') ? x.url : ''; return `<div class="d"><label for="dim-${k}">${d[0]}<small>${d[3]}</small></label><span class="cm"><input id="dim-${k}" data-k="${k}" type="number" inputmode="decimal" step="0.1" value="${x.value / 10}"></span><small><span class="${x.source === 'estimated' ? 'est' : ''}">${src[x.source]}</span> ±${cm(x.tol)}cm${url ? ` · <a href="${esc(url)}" target="_blank" rel="noopener">출처</a>` : ''}</small></div>`; }).join('') + (c.note ? `<p class="hint">${esc(c.note)}</p>` : '');
  $('dimReset').hidden = !own[c.id];
}
function panel(k, open) { for (const n of ['car', 'furn']) { const on = n === k && open; $(n + 'Box').hidden = !on; $(n + 'Btn').setAttribute('aria-expanded', on); } }
const fresh = () => { for (const e of document.querySelectorAll('#qMsg .old')) { e.className = ''; e.querySelector('p').remove(); } }; // 직접 고르거나 고친 뒤에는 '이전 결과' 표시를 지운다
function pickCar(id) { fresh(); st.car = id; st.pick = st.demo = false; st.opt = ''; panel(); carUI(); run(true); }
const norm = s => s.toLowerCase().replace(/[\s·\-()]/g, '');
function listCars() {
  const q = norm($('carQ').value), hit = cars.filter(c => !q || norm([c.maker, c.model, c.generation, ...(c.aliases || [])].join('|')).includes(q) || norm(c.maker + c.model).includes(q));
  $('carList').innerHTML = hit.map(c => `<button type="button" data-id="${esc(c.id)}"><span>${esc(label(c))} ${esc(c.generation || '')}</span><small>${trust(c)}</small></button>`).join('') || '<p>목록에 없는 차예요.</p>';
  const raw = $('carQ').value.trim(); $('carAdd').hidden = raw.length < 2;
  if (raw.length >= 2) $('carAdd').innerHTML = `<p>${hit.length ? '찾는 차가 위에 없나요?' : '웹에서 치수를 찾아 바로 추가할 수 있어요.'} ${Connect.on() || (window.claude && claude.use) ? `${Connect.on() ? '연결한 AI로 찾습니다.' : '내 Claude 사용량을 쓰고 1~2분 걸릴 수 있습니다.'}</p><button type="button" class="primary" id="carFind">‘${esc(raw)}’ 찾아서 추가</button><button type="button" id="carOther">다른 AI로 찾기</button>` : '쓰던 AI에 물어보고 답을 붙여 넣으면 추가됩니다.</p><button type="button" class="primary" id="carOther">쓰던 AI로 찾기</button>'}<label class="full">차급 평균으로 추가<select id="carType"><option value="">차급 고르기</option>${Object.entries(CarModel.BODY).map(([k, b]) => `<option value="${k}">${b.label}</option>`).join('')}</select></label><div id="carMsg" role="status"></div>`;
}
async function addCar(r) {
  const c = r.rec, twin = cars.find(x => x.id === c.id); if (twin && twin.origin !== 'auto') c.id += '-' + Date.now().toString(36).slice(-4);
  cars = cars.filter(x => x.id !== c.id); cars.unshift(c); added = [c, ...added.filter(x => x.id !== c.id)]; store.set('cars', added);
  $('carQ').value = ''; listCars(); pickCar(c.id);
  if (db) try { await db.doc('vehicles/' + c.id).set({ json: JSON.stringify(c) }); } catch (e) {}
}
function manual(box, prompt, done, msg) { // 다른 AI에 물어보고 답 붙여 넣기
  box.innerHTML = `<div class="paste">${msg ? `<p>${esc(msg)}</p>` : ''}<p>1. 쓰던 AI(ChatGPT, Claude 등)에 요청문을 보내세요.</p><button type="button">요청문 복사</button><p>2. 받은 답을 여기에 붙여 넣으세요.</p><textarea aria-label="AI가 준 답" placeholder="AI가 준 답"></textarea><button type="button" class="primary">이 답으로 추가</button><p role="status"></p></div>`;
  const [a, b] = box.querySelectorAll('button'), t = box.querySelector('textarea'), m = box.firstElementChild.lastElementChild;
  a.onclick = async () => { try { await navigator.clipboard.writeText(prompt); a.textContent = '복사했어요'; } catch (e) { t.value = prompt; t.select(); m.textContent = '복사가 막혀 있어 아래 칸에 요청문을 넣었어요. 직접 복사하세요.'; } };
  b.onclick = () => { try { done(t.value); } catch (e) { m.textContent = e.message; } };
}
async function find(btn, box, prompt, done) {
  btn.disabled = true; box.innerHTML = '<p>웹에서 치수를 찾고 있어요. 이 화면을 열어 두세요.</p>';
  try { done(await Finder.ask(prompt)); } catch (e) { e.manual ? manual(box, prompt, done, e.message) : box.innerHTML = `<p>${esc(e.message)}</p>`; }
  btn.disabled = false;
}
const carDone = t => { const r = Finder.toCar(t); if (r.empty) throw new Error('출처가 있는 치수를 하나도 찾지 못했어요. 차급 평균으로 추가할 수 있습니다.'); addCar(r); };

// ---- 이름으로 찾기: 목록에 있으면 바로, 없으면 AI가 정확한 모델을 찾는다
let asked = 0;
function keepFurniture(f) { // AI가 찾은 가구를 이 기기와 계정에 보관한다
  furniture = [...furniture.filter(x => x.id !== f.id || x.source !== 'auto'), f]; store.set('furniture', [f, ...store.get('furniture', []).filter(x => x.id !== f.id)].slice(0, 60));
  if (db) db.doc('furniture/' + f.id).set({ json: JSON.stringify(f) }).catch(() => {});
}
const ready = () => { $('go').disabled = false; $('go').textContent = '확인'; }, busy = () => { $('go').disabled = true; $('go').textContent = '찾는 중'; };
// 무엇으로 계산했는지 버튼 바로 아래에 알린다. 결과가 전과 같아도 눌린 것을 알 수 있다. 나중에 결과가 바뀌면 이 줄도 따라 바뀐다
function answer() { const e = document.createElement('p'); e.className = 'answer'; $('qMsg').prepend(e); retell(); }
function retell() { const e = $('qMsg').querySelector('.answer'); if (e) e.innerHTML = `<b>${esc($('title').textContent)}</b> ${esc(forms ? $('pair').textContent + ' 기준입니다.' : $('why').textContent)}`; }
async function lookup() {
  const full = $('q').value.trim(), urls = Connect.links(full), q = urls.reduce((s, u) => s.replace(u, ' '), full).trim(), box = $('qMsg'), me = ++asked; if (cars.length) ready();
  if (!full) { box.innerHTML = '<p><b>차와 가구 이름을 적어 주세요.</b> 예: 쏘렌토에 이케아 말름 6칸 서랍장</p>'; $('q').focus(); return; }
  if (!cars.length) { box.innerHTML = '<p>차 데이터를 아직 불러오지 못했어요. 잠시 뒤에도 그대로면 새로고침해 주세요.</p>'; return; }
  const r = Finder.split(q, cars, furniture), need = { car: !r.cars.length && !!r.rest && !(r.dims && !r.rest.replace(/[\dx.\s]|mm|cm/g, '')), furn: !r.furn && !r.dims && !!r.rest };
  box.innerHTML = ''; panel();
  const line = (html, cls) => { const e = document.createElement('div'); e.className = cls || ''; e.innerHTML = html; box.append(e); return e; };
  const done = { car: false, furn: false }, arrive = k => { done[k] = true; setTimeout(() => { if (me === asked && !box.querySelector('.ask,.wait') && !['car', 'furn'].some(x => need[x] && !done[x]) && !box.querySelector('.answer')) answer(); }, 0); if (!box.querySelector('.ask,.wait') && matchMedia('(max-width:760px)').matches) document.querySelector('.stage').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); };
  const choose = (title, list, text, use, k) => { const e = line(`<p><b>${title}</b></p>` + list.map((x, i) => `<button type="button" data-i="${i}">${text(x)}</button>`).join(''), 'ask'); e.onclick = ev => { const b = ev.target.closest('[data-i]'); if (!b) return; use(list[+b.dataset.i]); e.remove(); arrive(k); }; };
  const useCars = list => { if (list.length === 1) { pickCar(list[0].id); arrive('car'); } else choose('어느 세대인가요?', list, c => `${esc(label(c))} ${esc(c.generation || '')}`, c => pickCar(c.id), 'car'); };
  const useItems = list => { const use = f => { keepFurniture(f); setFurniture(f); }; if (list.length === 1) { use(list[0]); arrive('furn'); } else choose('어느 모델인가요?', list, f => `${esc(f.brand)} ${esc(f.name)}<small>${esc(f.model)} · ${f.parts.map(p => [p.w, p.d, p.h].map(cm).join('×')).join(', ')}cm</small>`, use, 'furn'); };
  if (r.furn) { setFurniture(r.furn); done.furn = true; }
  if (r.dims) { setFurniture({ name: need.car ? '직접 넣은 가구' : r.rest.replace(/[\d.]+x[\d.]+x[\d.]+\s*(mm|cm)?/, '').trim().slice(0, 40) || '직접 넣은 가구', source: 'user', parts: [{ name: '', w: r.dims[0], d: r.dims[1], h: r.dims[2] }] }); done.furn = true; }
  if (r.cars.length) useCars(r.cars);
  if (urls.length && !r.furn && !r.dims) need.furn = true;
  if (!need.car && !need.furn) { if (!r.cars.length && !done.furn) line('<p>차와 가구 이름을 함께 적어 주세요.</p>'); else if (done.furn) arrive('furn'); return; }
  const finish = text => {
    const a = Finder.toAnswer(text, need, cars); if (me !== asked) return;
    box.querySelectorAll('.wait').forEach(e => e.remove());
    if (need.furn) { if (a.items.length) useItems(a.items); else if (a.furnError) { line(`<p><b>가구를 특정하지 못했어요.</b> ${esc(a.furnError)}</p><p>브랜드와 모델명, 품번을 더 적거나 가로x세로x높이를 적어 주세요. 비슷한 제품으로 대신하지 않았고, 지금 보이는 결과는 ${esc(furnName())} 기준입니다.</p>`); } else { done.furn = true; if (!need.car) arrive('furn'); } }
    if (need.car) { if (a.cars.length) useCars(a.cars); else if (a.carName) newCar(a.carName); else line(`<p>글에 차 이름이 없어 ${esc(label(rec()))} 그대로 계산했어요.</p>`); }
  };
  const newCar = async name => { // 목록에 없는 차는 치수까지 찾아 추가한다
    const w = line(`<p>${esc(name)}의 트렁크 치수를 찾고 있어요. 1~2분 걸릴 수 있습니다. 지금 보이는 결과는 ${esc(label(rec()))} 기준입니다.</p>`, 'wait');
    const add = t => { carDone(t); if (w.isConnected) w.remove(); arrive('car'); }, lost = m => { w.className = ''; manual(w, Finder.carPrompt(name), add, `${m} 차 목록에서 차급 평균으로 추가할 수도 있어요.`); $('carQ').value = name; panel('car', true); listCars(); };
    busy(); try { const t = await Finder.ask(Finder.carPrompt(name)); if (me === asked) add(t); } catch (e) { if (me === asked) lost(e.message); }
    if (me === asked) ready();
  };
  const prompt = Finder.askPrompt(q || '아래 주소의 제품', need, cars) + (urls.length ? '\n\n가구의 제품 페이지: ' + urls.join(' ') : ''), other = (w, m) => { w.className = 'old'; manual(w, prompt, finish2(w), `목록에서 ${what}를 찾지 못했어요. ${Connect.on() || window.claude ? m : '아래 결과는 이전에 고른 것이에요.'}`); }, finish2 = w => t => { Finder.toAnswer(t, need, cars); w.remove(); finish(t); };
  const what = need.car && need.furn ? '차와 가구' : need.car ? '차' : '가구', w = line(`<p>AI가 정확한 ${what} 모델을 찾고 있어요. ${Connect.note()} 1분 안팎 걸립니다. 화면의 결과는 아직 이전 것입니다.</p>`, 'wait');
  busy(); let text;
  try { text = await Finder.ask(prompt); } catch (e) { if (me === asked) { ready(); other(w, e.message); } return; }
  if (me !== asked) return; ready();
  try { finish(text); } catch (e) { other(w, e.message); }
}
async function exportJson(o, kind) {
  const text = JSON.stringify(o, null, 2) + '\n', box = $('expMsg'); box.innerHTML = '';
  const dl = window.claude && claude.use ? await Promise.race([claude.use('downloads'), new Promise(r => setTimeout(r, 4000, null))]) : null;
  if (dl) try { await dl.save({ filename: o.id + '.json', data: text }); box.innerHTML = `<p>${kind} 파일로 저장했어요.</p>`; return; } catch (e) {}
  box.innerHTML = `<p>아래 내용을 ${esc(o.id)}.json 파일로 저장하세요.</p><textarea readonly aria-label="내보낸 데이터"></textarea>`; box.querySelector('textarea').value = text;
}

// ---- 이벤트
$('brand').textContent = SERVICE;
$('form').addEventListener('submit', e => { e.preventDefault(); lookup(); });
$('q').oninput = () => { if (cars.length && $('go').disabled) ready(); }; // 찾는 동안 글을 고치면 새로 찾을 수 있다
$('q').onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); lookup(); } };
$('carBtn').onclick = () => { const o = $('carBox').hidden; panel('car', o); if (o) { listCars(); $('carQ').focus(); } };
$('furnBtn').onclick = () => panel('furn', $('furnBox').hidden);
$('stage').addEventListener('click', e => { const b = e.target.closest('[data-dim]'); if (b) { $('dimsBox').open = true; const i = $('dim-' + b.dataset.dim); if (i) { i.focus({ preventScroll: true }); i.select(); (i.closest('.d')).scrollIntoView({ block: 'center' }); } } if (e.target.closest('[data-retry]')) location.reload(); });
$('carQ').oninput = listCars;
$('carList').onclick = e => { const b = e.target.closest('[data-id]'); if (b) pickCar(b.dataset.id); };
$('carAdd').addEventListener('click', e => { const q = $('carQ').value.trim(); if (e.target.id === 'carFind') find(e.target, $('carMsg'), Finder.carPrompt(q), carDone); if (e.target.id === 'carOther') manual($('carMsg'), Finder.carPrompt(q), carDone); });
$('carAdd').addEventListener('change', e => { if (e.target.id === 'carType' && e.target.value) addCar({ rec: { id: 'car-' + Date.now().toString(36), maker: '', model: $('carQ').value.trim().slice(0, 40), generation: '', bodyType: e.target.value, foldType: 'full', aliases: [], origin: 'user', dims: {} } }); });
for (const [id, k] of [['inW', 'w'], ['inD', 'd'], ['inH', 'h']]) $(id).oninput = e => { if (st.part < 0) return; list()[st.part][k] = Math.round(parseFloat(e.target.value) * 10) || 0; edited(k); };
$('inName').oninput = e => { if (st.form !== 'apart' || st.part < 0) return; list()[st.part].name = e.target.value.slice(0, 20); furnUI(); save(); if (forms) legend(); };
$('inName').onchange = () => fillForm();
$('inCount').oninput = e => { if (st.form !== 'apart' || st.part < 0) return; const n = Math.max(1, Math.min(20, Math.round(+e.target.value) || 1)), p = list()[st.part]; if (n > 1) p.count = n; else delete p.count; edited(); };
$('upright').onchange = e => { st.upright = e.target.checked; st.opt = ''; st.pick = false; run(true); };
$('soft').oninput = e => { st.soft = Math.max(0, Math.round(parseFloat(e.target.value) * 10) || 0); run(); };
$('partAdd').onclick = () => { if (!st.apart) st.apart = { source: 'user', parts: [] }; if (st.apart.parts.length >= 12) return; st.form = 'apart'; st.apart.parts.push({ name: '', w: 0, d: 0, h: 0, source: 'user' }); st.part = st.apart.parts.length - 1; st.opt = ''; st.pickForm = st.pickPart = true; fillForm(); $('inName').focus(); run(true); };
$('partDel').onclick = () => { const L = list(); if (st.part < 0) return; L.splice(st.part, 1); st.part = 0; st.opt = ''; if (st.form === 'apart' && !L.length) { if (st.apart.source === 'user') st.apart = null; st.form = 'whole'; } st.pickPart = false; fillForm(); run(true); };
$('partTabs').onclick = $('partPick').onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; st.part = +b.dataset.p; st.pickPart = true; st.opt = ''; if (forms) draw(); fillForm(); save(); };
$('forms').onclick = e => { const b = e.target.closest('[data-f]'); if (b) { st.form = b.dataset.f; st.pickForm = true; st.pickPart = false; st.part = 0; st.opt = ''; draw(true); fillForm(); save(); } };
$('partOk').onclick = () => { if (st.part < 0 || !list().every(filled)) return; sure(list()[st.part]); fillForm(); run(true); };
$('form').addEventListener('click', e => { if (e.target.closest('[data-sure]') && st.apart) { st.apart.source = 'user'; delete st.apart.url; furnUI(); run(true); return; } const b = e.target.closest('[data-apart]'); if (b) lookupApart(b); });
$('modes').onclick = e => { const b = e.target.closest('[data-m]'); if (b) { st.mode = b.dataset.m; st.pick = true; st.opt = ''; save(); draw(); } };
$('stage').addEventListener('click', pickResult); $('ways').onclick = pickResult;
function pickResult(e) { const k = e.target.closest('[data-apart]'); if (k) { if (forms && forms.apart) return $('forms').querySelector('[data-f=apart]').click(); return lookupApart(k); } const b = e.target.closest('[data-o]'); if (b) { st.opt = b.dataset.o; save(); draw(); document.querySelector('.stage').scrollIntoView({ block: 'start' }); } }
$('play').onclick = play; $('time').oninput = e => { stop(); view && view.time(e.target.value / 1000); };
$('dimRows').onchange = e => { const k = e.target.dataset.k; if (!k) return; const x = Math.round(parseFloat(e.target.value) * 10), r = CarModel.DIMS[k], id = rec().id; if (x >= r[1] && x <= r[2]) { own[id] = { ...own[id], [k]: { value: x, tol: 5, source: 'user' } }; store.set('own', own); } carUI(); run(true); };
$('dimReset').onclick = () => { delete own[rec().id]; store.set('own', own); carUI(); run(true); };
$('carExport').onclick = () => { const c = rec(), { origin, ...x } = c; exportJson({ ...x, dims: { ...c.dims, ...own[c.id] } }, '차'); };
const solid = a => a && [a, ...a.parts].every(x => ['official', 'measured'].includes(x.source)); // 추정이나 직접 넣은 분해 정보는 내보내지 않는다
$('furnExport').onclick = () => { const f = st.furn || {}; exportJson({ id: f.id || 'item-' + Date.now().toString(36), name: f.name || '가구', ...Object.fromEntries(['brand', 'model', 'aliases', 'url'].filter(k => f[k] && f[k].length).map(k => [k, f[k]])), source: f.edited ? 'user' : f.source || 'user', keepUpright: st.upright, ...(solid(st.apart) ? { detachable: true, apart: st.apart } : { detachable: false }), parts: st.parts, ...(f.shape && { shape: f.shape }) }, '가구'); };
$('cams').innerHTML = [['iso', '비스듬히'], ['car', '차 전체'], ['side', '옆'], ['back', '뒤'], ['top', '위']].map(([k, n]) => `<button type="button" data-c="${k}" aria-pressed="${k === 'iso'}">${n}</button>`).join('');
$('zoom').onclick = e => { const b = e.target.closest('[data-z]'); if (b && view) view.zoom(+b.dataset.z); };
$('cams').onclick = e => { const b = e.target.closest('button'); if (!b || !view) return; for (const x of $('cams').querySelectorAll('[data-c]')) x.setAttribute('aria-pressed', x === b); view.camera(b.dataset.c); };

async function openDb() { // 추가한 차를 다른 기기에서도 쓰도록 보관
  if (!(window.claude && claude.use)) return; const d = await claude.use('db'); if (!d) return; db = d;
  const s = await d.collection('vehicles').get(); let n = 0;
  for (const x of s.docs) try { const c = JSON.parse(x.data().json); if (!CarModel.check(c).filter(m => m !== '제조사와 모델 필요').length && !cars.some(y => y.id === c.id)) { cars.unshift(c); n++; } } catch (e) {}
  if (n && !$('carBox').hidden) listCars();
  for (const x of (await d.collection('furniture').get()).docs) try { const g = JSON.parse(x.data().json), f = g.detachable && !g.apart ? { ...g, detachable: false } : g; if (!CarModel.checkFurniture(f).length && !furniture.some(y => y.id === f.id)) furniture.push(f); } catch (e) {}
}
async function start(old) {
  try { view = View($('view')); } catch (e) { view = null; }
  if (view) view.paint(CarColors.mount($('carColors'), c => view.paint(c)));
  if (!view) { $('stage').classList.add('flat'); $('view').innerHTML = '<p>이 브라우저에서는 3D 그림을 볼 수 없어요. 결과는 그대로 맞습니다.</p>'; } else view.onturn = () => { for (const x of $('cams').querySelectorAll('[data-c]')) x.setAttribute('aria-pressed', false); };
  try { [cars, furniture] = await Promise.all(['vehicles', 'furniture'].map(n => fetch('data/' + n + '.json').then(r => { if (!r.ok) throw 0; return r.json(); }))); } catch (e) { $('stage').classList.replace('busy', 'lost'); document.querySelector('.picks').hidden = true; $('title').textContent = '차 자료를 불러오지 못했어요'; $('why').textContent = '인터넷 연결을 확인하고 다시 시도해 주세요.'; $('facts').innerHTML = '<button type="button" data-retry="1">다시 시도</button>'; return; }
  for (const id of ['go', 'carBtn', 'furnBtn']) $(id).disabled = false;
  const order = ['테슬라', '현대', '기아', '제네시스', '쉐보레', '르노코리아', 'KGM'], rk = c => (order.indexOf(c.maker) + 1) || 99;
  cars.sort((a, b) => rk(a) - rk(b) || a.maker.localeCompare(b.maker) || a.model.localeCompare(b.model, 'ko')); cars = [...added.filter(c => !cars.some(x => x.id === c.id)), ...cars];
  const legacy = f => f && f.detachable && !f.apart ? { ...f, detachable: false } : f; // 분해 정보가 생기기 전에 저장한 가구
  const prev = (old && old.parts) ? old : store.get('state2', null); furniture.push(...store.get('furniture', []).map(legacy).filter(f => !CarModel.checkFurniture(f).length && !furniture.some(x => x.id === f.id)));
  if (prev && prev.v === 2 && Array.isArray(prev.parts) && prev.parts.length) Object.assign(st, prev);
  if (!cars.some(c => c.id === st.car)) st.car = 'tesla-model-3-2024'; if (!st.parts.length) { st.demo = true; const f = furniture.find(x => x.id === FIRST) || furniture[0]; st.parts = f.parts.map(p => ({ ...p })); st.furn = { ...f, parts: undefined, apart: undefined }; st.apart = f.apart ? JSON.parse(JSON.stringify(f.apart)) : null; } if (prev && !prev.apart && st.furn) { const f = furniture.find(x => x.id === st.furn.id); st.apart = f && f.apart ? JSON.parse(JSON.stringify(f.apart)) : null; }
  if (st.apart) st.apart.parts = st.apart.parts.filter(filled); if (st.form === 'apart' && !(st.apart && st.apart.parts.length)) st.form = 'whole'; if (!(st.part >= 0 && list()[st.part])) st.part = 0;
  fillForm(); carUI(); run(true); openDb().catch(() => {});
}
const hot = window.claude && claude.hot; if (hot && hot.snapshot) hot.snapshot(() => st);
hot && hot.ready ? hot.ready(start) : start(hot && hot.data);
}
