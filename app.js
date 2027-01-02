{
const SERVICE = '내차에실릴까';
document.getElementById('fonts').media = 'all'; // 글꼴 목록을 기다리느라 첫 글이 늦지 않게, 처음에는 인쇄용으로 적어 두고 여기서 켠다
const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const cm = v => (Math.round(v) / 10).toLocaleString('ko', { maximumFractionDigits: 1 });
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('fit.' + k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('fit.' + k, JSON.stringify(v)); } catch (e) {} } };
const log = (e, p, same) => { if (window.Log) Log.send(e, p, same); }; // 이용 기록. 꺼져 있으면 아무 일도 하지 않는다(log.js)
const STATUS = { ok: '들어가요', tight: '빠듯해요', no: '안 들어가요', unknown: '방법을 못 찾았어요', nofold: '2열이 안 접혀요', each: '하나씩은 들어가요' };
// 차 치수가 통째로 추정치일 때의 말. 들어간다고 잘라 말하지 않는다
const MAYBE = { ok: '들어갈 듯해요', tight: '빠듯할 듯해요', no: '안 들어갈 듯해요', each: '하나씩은 들어갈 듯해요' };
const WORD = { ok: '가능', tight: '빠듯', no: '안돼요', unknown: '확인 필요', each: '개별 가능', nofold: '2열 접기 불가' }, WORD2 = { ok: '가능할 듯', tight: '빠듯할 듯', no: '어려울 듯', each: '개별 가능할 듯' };
const RANK = { ok: 0, tight: 1, each: 2, unknown: 3, no: 4, nofold: 5 }; // each: 분해한 부품이 하나씩은 들어가지만 한꺼번에 실리는지는 모름
let cars = [], furniture = [], db = null, view = null, scene3 = null, staging = 0, forms = null, playing = 0;
const SAMPLE = { car: 'kia-sorento-mq4', item: 'ikea-malm-chest-6' }; // 예시 버튼을 누르면 넣는 차와 가구
let st = { v: 2, car: '', parts: [], part: 0, upright: false, soft: 0, mode: '', opt: '', furn: null, form: 'whole', apart: null };
// form: whole 조립한 그대로, apart 분해한 부품. apart.parts가 분해한 부품이고 part가 -1이면 포갠 덩어리를 본다
const list = () => st.form === 'apart' && st.apart ? st.apart.parts : st.parts;
let own = store.get('own', {});       // 직접 잰 값 {차id: {치수: {...}}}
let added = store.get('cars', []);    // 이 기기에서 추가한 차

const rec = () => cars.find(c => c.id === st.car) || cars[0];
const vehicle = () => CarModel.complete(rec(), own[rec().id]);
const label = c => [c.maker, c.model].join(' ');
// 차 치수마다 붙이는 이름표. 자료에서 본 값은 출처 있음, 차급 평균으로 채운 값은 추정치, 이용자가 잰 값은 직접 잰 값이다
const BASIS = { known: '출처 있음', some: '일부 추정치', guess: '추정치', mine: '직접 잰 값' };
const basis = xs => { const g = xs.filter(x => !x || x.source === 'estimated').length; return g === xs.length ? 'guess' : g ? 'some' : xs.every(x => x.source === 'user') ? 'mine' : 'known'; };
const tagOf = (k, n) => `<span class="src ${k}">${BASIS[k]}${n ? ' ' + n : ''}</span>`;
const MAIN = ['openingWidth', 'openingHeight', 'floorWidth', 'ceilingHeight', 'lengthUp', 'lengthFolded'];
const dimsOf = () => CarModel.dimsOf(rec().bodyType); // 픽업은 적재함의 치수 이름을 쓴다
const trust = c => { const d = Object.assign({}, c.dims, own[c.id]), has = CarModel.dimsOf(c.bodyType); return basis(MAIN.filter(k => has[k]).map(k => d[k])); };
const chosen = () => !!st.car && st.parts.length > 0;
const save = () => { if (chosen() && st.parts.every(filled)) store.set('state2', st); }; // 비어 있는 첫 화면이 지난번에 본 것을 지우지 않게 한다
let last = null; // 지난번에 본 차와 가구. 처음에는 비워 두고, 누르면 이어서 본다

// ---- 판정
let timer = 0;
function run(now) { clearTimeout(timer); save(); timer = setTimeout(compute, now ? 0 : 180); }
const filled = p => p.w > 0 && p.d > 0 && p.h > 0, sizes = ps => ps.slice(0, 8).map(p => [p.w, p.d, p.h].map(Math.round).join('x')).join(',');
function compute() {
  pend(); barUI(); if (hunt) { huntUI(); return; } $('choose').hidden = true;
  if (!chosen()) { forms = null; ask(); return; }
  const v = vehicle(), modes = ['up', 'folded'];
  if (!st.parts.every(filled) || (st.form === 'apart' && !list().every(filled))) { forms = null; blank(); $('formWrap').hidden = $('seatWrap').hidden = true; say('', '', '치수를 넣어 주세요.', '가로, 세로, 높이가 모두 필요해요.'); act([['치수 넣기', 'dims'], undo && ['보던 결과로 돌아가기', 'undo']]); bare(); return; }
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
  if (!st.pickPart) { const worst = f.items.map((r, i) => [RANK[r.status], i]).sort((a, b) => b[0] - a[0])[0][1]; st.part = f.stack && RANK[f.stack.status] <= 1 ? -1 : worst; }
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
const ICON = { // 색을 못 봐도 모양으로 갈린다
  ok: '<circle cx="20" cy="20" r="19" fill="var(--on-stage)"/><path d="M11 20.5l6.4 6.5L29.5 14" stroke="var(--stage)" stroke-width="5"/>',
  tight: '<path d="M20 4L37.5 35h-35z" fill="var(--on-stage)" stroke="var(--on-stage)" stroke-width="4"/><path d="M20 14.5v9.5M20 30.4v.1" stroke="var(--stage)" stroke-width="4.8"/>',
  no: '<rect x="2" y="2" width="36" height="36" rx="5" fill="var(--on-stage)"/><path d="M12.5 12.5l15 15M27.5 12.5l-15 15" stroke="var(--stage)" stroke-width="5"/>',
  wait: '<path d="M20 3a17 17 0 1 1-17 17" stroke="var(--on-stage)" stroke-width="6"/>',
  unknown: '<circle cx="20" cy="20" r="19" fill="var(--on-stage)"/><path d="M13.8 15.4a6.3 6.3 0 1 1 9.4 5.5c-2.2 1.2-3.2 2.3-3.2 4.3M20 31v.1" stroke="var(--stage)" stroke-width="4.6"/>',
}; ICON.each = ICON.tight; ICON.nofold = ICON.no; ICON.lost = ICON.unknown;
let spot0 = null; // 마지막으로 누른 자리. 새 색이 여기서 번진다
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let past = null; // 바꾸기 직전의 화면
const face = () => document.body.dataset.s + (document.body.hasAttribute('data-guess') ? '?' : ''); // 색면의 모습
function keep() { // 글과 색을 지우기 전에 지금 모습을 붙잡아 둔다
  if (calm || past) return; const w = document.querySelector('.words'), top = $('top'), css = getComputedStyle(document.body), old = w.cloneNode(true), a = top.getBoundingClientRect();
  for (const k of ['--stage', '--on-stage', '--btn', '--on-btn', '--t-verdict']) old.style.setProperty(k, css.getPropertyValue(k)); old.classList.remove('go'); old.classList.add('gone'); old.inert = true; old.setAttribute('aria-hidden', 'true'); old.style.top = w.offsetTop + 'px';
  past = { old, s: face(), color: css.getPropertyValue('--stage'), h: a.height, scene: $('scene').hidden ? null : $('scene').getBoundingClientRect().top - a.top, text: ['verdict', 'gap', 'how'].map(i => $(i).textContent) };
  if (!$('cuts').hidden && $('cutsWrap').open) { const q = past.cuts = $('cuts').cloneNode(true), c = $('cuts').querySelectorAll('canvas'), x = $('cuts').scrollLeft; q.classList.add('gone'); q.inert = true; q.setAttribute('aria-hidden', 'true'); q.style.setProperty('--stage', past.color); q.style.setProperty('--on-stage', css.getPropertyValue('--on-stage')); past.x = x; q.querySelectorAll('canvas').forEach((e, i) => { e.width = c[i].width; e.height = c[i].height; e.getContext('2d').drawImage(c[i], 0, 0); }); }
  queueMicrotask(pass);
}
function pass() { // 새 화면이 다 채워진 다음, 누른 자리에서 번지는 동그라미 안쪽부터 새 글과 색을 보이고 아래 그림은 미끄러져 내려오게 한다
  const p = past, b = document.body, top = $('top'), w = document.querySelector('.words'), box = top.getBoundingClientRect(); past = null; for (const e of document.querySelectorAll('.gone')) e.remove();
  const on = [$('wash'), w, $('cuts')]; for (const e of on) e.classList.remove('go'); top.style.background = '';
  if (p.s !== face() && box.bottom > 0) {
    const at = spot0 || [box.left + box.width / 2, box.top + box.height / 3]; top.style.background = p.color; w.after(p.old); if (p.cuts && !$('cuts').hidden) { $('cuts').after(p.cuts); p.cuts.style.top = $('cuts').offsetTop + 'px'; p.cuts.style.height = $('cuts').offsetHeight + 'px'; p.cuts.scrollLeft = p.x; }
    for (const e of on) { const r = e.getBoundingClientRect(); e.style.setProperty('--cx', at[0] - r.left + 'px'); e.style.setProperty('--cy', at[1] - r.top + 'px'); } void w.offsetWidth; for (const e of on) e.classList.add('go');
  } else ['verdict', 'gap', 'how'].forEach((i, k) => { if ($(i).textContent !== p.text[k]) $(i).animate({ opacity: [0, 1] }, 220); });
  move(p.h, p.scene);
}
function move(h, scene) { // 글 길이가 달라져 아래 것들의 자리가 바뀌면 그만큼 미끄러지게 한다
  const top = $('top'), a = top.getBoundingClientRect(), how = { duration: 450, easing: 'cubic-bezier(.3,0,.2,1)' }; if (innerWidth >= 1080 || scene === null || $('scene').hidden) return;
  const d = scene - ($('scene').getBoundingClientRect().top - a.top); if (Math.abs(d) > 1) $('scene').animate({ transform: [`translateY(${d}px)`, 'none'] }, how); if (Math.abs(h - a.height) > 1) top.animate({ height: [h + 'px', a.height + 'px'], minHeight: [0, 0] }, how);
}
$('wash').onanimationend = () => { $('top').style.background = ''; for (const e of document.querySelectorAll('.gone')) e.remove(); for (const e of [$('wash'), $('cuts'), document.querySelector('.words')]) e.classList.remove('go'); };
// 색면과 답 한 문장. status가 비면 아직 답하지 않은 화면이다
function say(status, word, gap, how, guess) { // guess: 차 치수가 추정치일 때의 이름표. all이면 색면도 회색 빗금으로 바꾼다
  keep(); document.body.dataset.s = status; document.body.toggleAttribute('data-guess', guess === 'guess');
  $('verdict').innerHTML = (ICON[status] ? `<svg viewBox="0 0 40 40" aria-hidden="true">${ICON[status]}</svg>` : '') + `<span>${word || '실릴까요?'}</span>` + (guess === 'guess' || guess === 'some' ? `<em>${guess === 'some' ? '일부 ' : ''}추정</em>` : '');
  $('clearance').hidden = true; $('clearance').replaceChildren();
  $('gap').textContent = gap || ''; $('gap').hidden = !gap; $('how').textContent = how || ''; $('how').hidden = !how;
  const t = `${status ? word : ''} ${gap || how || ''}`.trim(); if ($('live').textContent !== t) $('live').textContent = t; // 화면 낭독기가 판정부터 읽는다
}
let acts = '';
function act(list) { // 그대로인 단추는 다시 만들지 않고, 다시 만들면 초점을 돌려준다
  const box = $('do'), html = list.filter(Boolean).slice(0, 4).map(([t, a]) => `<button type="button" data-a="${a}">${t}</button>`).join(''); if (html === acts && box.firstChild) return;
  const on = box.contains(document.activeElement) && document.activeElement.dataset.a; box.innerHTML = acts = html; if (on) ([...box.children].find(b => b.dataset.a === on) || box.firstChild || $('seatBtn')).focus();
}
function blank() { keep(); staging = 0; asking = reshoot = null; steps = []; stop(); $('playLive').textContent = ''; for (const id of ['warns', 'fix', 'do', 'partPick', 'gaps', 'ways', 'waySum', 'about', 'cuts', 'basis']) $(id).innerHTML = ''; $('basis').hidden = $('play').hidden = $('measure').hidden = $('cuts').hidden = $('cutsWrap').hidden = $('clearance').hidden = $('more').hidden = true; if (view) { view.mark([], []); view.low(0); } }
function slot(id, name, sub) { $(id + 'Name').textContent = name; const s = $(id === 'car' ? 'carGen' : 'furnSize'); s.textContent = sub || ''; s.hidden = !sub; }
function ask() { // 차나 가구를 아직 고르지 않은 화면. 예시를 내 결과처럼 보이지 않는다
  blank(); $('formWrap').hidden = $('seatWrap').hidden = true;
  say('', '', '', st.car ? '가구 이름을 적어 주세요.' : st.parts.length ? '내 차를 골라 주세요.' : '차를 고르고 가구 이름을 적어 주세요.');
  act(st.car || st.parts.length ? [] : [last ? ['지난번 결과 다시 보기', 'last'] : ['쏘렌토와 말름 서랍장으로 해 보기', 'sample']]);
  bare();
}
function bare() { // 가구 없이 고른 차만 보여 준다. 차도 고르지 않았으면 그림을 두지 않는다
  $('scene').hidden = !st.car; if (!st.car) return;
  onStage(() => { paintUI(); press2('iso'); const v = vehicle(); view.camera('iso'); view.show(v, Fit.space(v, 'folded', 0), null, null); view.time(0); });
}
// ---- 3D 준비. 판정과 글은 3D를 기다리지 않는다. 3D 코드, 차체 파일, 차 모형은 답을 먼저 보여 준 뒤에 마련하고 그동안 그림 자리에 알린다
const pause = () => new Promise(f => setTimeout(f, 0)), painted = () => new Promise(f => { const t = setTimeout(f, 200); requestAnimationFrame(() => setTimeout(() => { clearTimeout(t); f(); })); }); // painted: 지금까지 바꾼 글이 화면에 나온 뒤. 가려진 탭에서는 그리지 않으므로 0.2초만 기다린다
function load3d() { // index.html에 data-3d로 적은 파일을 순서대로 불러와 3D 화면을 만든다. 한 번만 한다
  return scene3 = scene3 || Promise.all([...document.querySelectorAll('script[data-3d]')].map(q => new Promise((ok, no) => { const e = document.createElement('script'); e.async = false; e.onload = ok; e.onerror = no; e.src = q.getAttribute('src'); document.head.appendChild(e); }))).then(pause).then(() => { view = window.View($('view')); }).catch(() => { view = null; }).then(() => {
    if (view) { view.onturn = () => press2(); return; }
    document.body.classList.add('flat'); $('scene').classList.remove('wait'); for (const a of ['role', 'aria-label', 'tabindex']) $('view').removeAttribute(a); $('view').innerHTML = '<p>이 브라우저에서는 3D 그림을 볼 수 없어요. 결과는 그대로 맞습니다.</p>';
  });
}
const VIEW = $('view').getAttribute('aria-label'), loading3 = on => { $('scene').classList.toggle('wait', on); $('view').setAttribute('aria-label', on ? '3D 그림을 준비하고 있어요.' : VIEW); }; // 준비하는 동안에는 쓸 수 없는 조작법을 읽어 주지 않는다
let shown = ''; // 3D에 올라 있는 차
const staged = () => !!view && shown === st.car && !CarShapeLoader.needs(st.car) && !$('scene').classList.contains('wait');
function onStage(f) { // 3D를 그리는 일 f를 맡는다. 준비돼 있으면 바로 하고, 아니면 글을 먼저 보인 뒤에 한다. 그사이 화면이 바뀌면(blank) 버린다
  if (staged()) return f(); if (document.body.classList.contains('flat')) return;
  const id = staging = {}, car = st.car; loading3(true);
  painted().then(() => Promise.all([load3d(), CarShapeLoader.load(car)])).then(pause).then(() => { if (staging !== id || !view) return; shown = car; f(); view.ready(() => { if (staging !== id) return; staging = 0; loading3(false); }); });
}
// 보는 각도와 차 색. 색은 지금 차에 나온 것만 보여 준다
const press2 = c => { for (const x of $('cams').children) x.setAttribute('aria-pressed', x.dataset.c === c); };
let paleNow = false, paintsOf = '', reshoot = null; // reshoot: 색이 바뀌면 순서 그림도 새로 뽑는다. 보던 각도는 그대로 둔다
function paintUI(light) {
  paleNow = !!light; const now = CarColors.now(st.car, paleNow), box = $('carColors');
  if (paintsOf !== st.car) { paintsOf = st.car; box.innerHTML = CarColors.list(st.car).map(c => `<button type="button" data-c="${esc(c.id)}" title="${esc(c.name)}" aria-label="${esc(c.name)}" style="--c:${esc(c.hex)}"></button>`).join(''); $('paintNote').textContent = CarColors.known(st.car) ? '' : '실제 출시 색은 아직 확인하지 못했어요.'; }
  for (const b of box.children) b.setAttribute('aria-pressed', b.dataset.c === now.id);
  $('paintName').textContent = $('paintFull').textContent = now.name; $('paintBtn').setAttribute('aria-label', `차 색, ${now.name}`); $('paintBtn').style.setProperty('--c', now.hex); if (view) view.paint(now);
}
// ---- 가구 찾기. 저장된 가구가 아니면 결과 자리에서 찾는 중, 고르기, 못 찾음을 보여 준다. 그만두면 보던 결과로 돌아간다
let hunt = null; // { s: wait 찾는 중 | pick 고르기 | lost 못 찾음, q 적은 글, full 주소까지 적은 글, list 고를 가구, job, prompt, code, msg }
const LOST = { // 못 찾은 까닭마다 [판정 자리의 말, 이어서 할 일]
  limit: ['한도를 다 썼어요.', ['size', 'other']], wait: ['잠깐 쉬어 가요.', ['again', 'size']], down: ['찾다가 멈췄어요.', ['again', 'size', 'other']], none: ['못 찾았어요.', ['rename', 'size', 'other']],
};
const DO = { size: '크기 직접 넣기', other: '쓰던 AI에 물어보기', again: '다시 찾기', rename: '이름이나 주소 다시 적기' };
const SLOW = '조금 더 걸리고 있어요. 화면을 켜 두세요.';
function huntUI() {
  const h = hunt, name = h.q || '붙여 넣은 상품 주소', back = st.parts.length ? '보던 결과로 돌아가기' : '그만두기'; blank(); $('formWrap').hidden = $('seatWrap').hidden = true; slot('furn', name.length > 40 ? name.slice(0, 40) + '…' : name, ''); $('furnBtn').setAttribute('aria-label', `${name}, 가구 이름 고치기`); $('choose').hidden = h.s !== 'pick';
  if (h.s === 'wait') { say('wait', '찾고 있어요.', '', h.slow ? SLOW : h.deal ? '판매 글을 읽고 있어요.' : `1분쯤 걸려요. 화면을 켜 두세요.${st.car ? '' : ' 그동안 내 차를 골라 주세요.'}`); act([[back, 'quit']]); }
  if (h.s === 'pick') {
    say('pick', h.list.length > 1 ? '어느 거예요?' : '이거예요?', '', '맞는 제품을 눌러 주세요.'); act([[back, 'quit']]);
    $('choose').innerHTML = h.list.map((f, i) => `<button type="button" data-i="${i}"><b>${esc([f.brand, plain(f.name)].filter(Boolean).join(' '))}</b><small>${f.parts.map(p => [p.w, p.d, p.h].map(cm).join('×')).slice(0, 2).join(', ')}cm${f.model ? ', ' + esc(f.model) : ''}</small></button>`).join('') + `<button type="button" data-i="-1"><b>여기 없어요</b><small>${h.found ? '이름을 더 자세히 적을게요' : '새로 조사할게요'}</small></button>`;
  }
  if (h.s === 'lost') { const [word, next] = LOST[h.code] || LOST.none; say('lost', word, '', h.msg + (h.code === 'none' && !h.job.url ? ' 상품 주소를 넣으면 찾을 수도 있어요.' : '')); act([...next.map(k => [DO[k], k]), [back, 'quit']]); }
  bare();
}
function leave() { hunt = null; furnUI(); fillForm(); run(true); } // 찾기를 그만둔다. 늦게 온 답은 버린다
// 판매 글에서 온 이름은 판매자가 쓴 제목이라 기록에 남기지 않는다
function lose(h, code, msg) { let link; try { link = new URL(h.job.url).hostname; } catch (e) {} log('furn_miss', { q: h.deal || h.sold ? undefined : h.q, market: h.sold, code, link }); Object.assign(h, { s: 'lost', code, msg }); run(true); }
function answer(h, text) { // AI나 이용자가 붙여 넣은 답. 읽을 수 없으면 오류를 던진다
  const a = Finder.toAnswer(text, { furn: true }, cars);
  if (a.items.length > 1) { Object.assign(h, { s: 'pick', list: a.items, found: true }); run(true); }
  else if (a.items.length) takeFurn(a.items[0]); else lose(h, 'none', `${a.furnError || '가구를 알아보지 못했어요.'} 비슷한 제품으로 대신하지 않았어요.`);
}
const SAVED = '다른 사람도 쓸 수 있게 이 가구의 등록을 신청했어요.';
function takeFurn(item) { // 조사해 보니 이미 저장된 가구면 그 기록을 쓰고(at이 있는 것은 이 기기가 전에 찾은 값이라 쓰지 않는다), 새로 찾은 가구면 등록을 신청한다
  const own = item.existing && furniture.find(x => x.id === item.id && !x.at), { save, existing, ...found } = item, f = own || found, typing = !$('furnHelp').hidden; // typing: 기다리는 동안 다른 이름을 적고 있으면 그 글을 지우지 않는다
  if (f.source === 'auto') keepFurniture(f); setFurniture(f); if (typing) editFurn(true); else if (!st.car && !$('sheet').open) panel('car', true);
  if (!own && save && Finder.save) Finder.save(item).then(ok => { if (ok && (st.furn || {}).id === f.id) { st.furn.saved = true; furnUI(); if (!$('more').hidden) $('about').textContent = SAVED; } }, () => {}); // 등록은 결과와 상관없어 실패해도 알리지 않는다
}
async function seek(h) {
  Object.assign(h, { s: 'wait', slow: false }); run(true); const run1 = h.run = {}; setTimeout(() => { if (hunt === h && h.run === run1 && h.s === 'wait') { h.slow = true; $('how').textContent = SLOW; } }, 50000);
  const on = () => hunt === h && h.run === run1;
  let t; try { t = await Finder.ask(h.prompt, undefined, h.job); } catch (e) { if (on()) lose(h, e.code || 'down', e.message); return; }
  if (on()) try { answer(h, t); } catch (e) { lose(h, 'down', '답을 읽지 못했어요. 다시 찾아 주세요.'); }
}
// 문장 속 가구 칸을 글 적는 칸으로 바꾼다
function editFurn(on, text, msg) {
  const has = st.parts.length > 0 || !!hunt; $('furnEdit').hidden = !on && has; $('furnBtn').hidden = on || !has; $('furnHelp').hidden = !on; $('furnSlot').classList.toggle('on', on || !has);
  $('furnMsg').textContent = on && msg || '당근, 중고나라, 번개장터 링크나 크기(80x48x123)도 돼요.'; $('furnDims').hidden = on && st.parts.length > 0 && !hunt; $('furnFix').hidden = !st.parts.length || !!hunt; $('furnKeep').hidden = !has; if (!on) return;
  if (text !== undefined) $('furnQ').value = text; $('furnQ').focus(); if (text && !msg) $('furnQ').select();
}
let undo = null; // 크기를 직접 넣기 전에 보던 차와 가구. 다 채우기 전에는 돌아갈 수 있다
function sizeFurn(name) { const was = chosen() && st.parts.every(filled) ? structuredClone(st) : undo; setFurniture({ name: name.replace(/https:\S+/g, '').trim().slice(0, 40) || '직접 넣은 가구', source: 'user', parts: [{ name: '', w: 0, d: 0, h: 0 }] }); undo = was; panel('furn', true); $('inW').focus(); }

let step = 0, steps = [];
const keyOf = id => Basis.keyOf(id, st.mode);
const spot = m => m.id === 'height' ? '넣는 동안 높이' : short(m.label), amount = g => g < 0 ? `${cm(-g)}cm 모자라요` : g < 10 ? '1cm도 안 남아요' : `${cm(g)}cm 남아요`;
function reading(v, o, up) { // 이 방향에서 말할 만한 곳 하나를 고른다. 안 될 때는 줄이면 들어갈 만한 변 하나
  const d = Fit.details(v, st.mode, o, up), ok = !!o.pose, by = (x, y) => x.gap - y.gap;
  const wide = d.list.filter(m => /W$/.test(m.id) && m.gap < 0).sort(by), fix = Fit.shortfall(d.list, o), blocked = d.list.find(m => m.id === 'openH' && m.gap < 0);
  const show = !ok ? blocked || wide[0] || fix || d.tightest : o.k ? wide[0] || fix || blocked || d.tightest : d.tightest;
  return { d, ok, wide, fix, blocked, show, vague: ok && o.k && (show.gap < -120 || show.gap >= 0 || (wide.length && fix)) }; // vague: 어느 한 곳이 모자란다고 말할 수 없는 경우
}
function draw(reset) {
  const v = vehicle(), a = overall('up'), b = overall('folded'), fixed = b === 'nofold';
  if (reset && !st.pick) st.mode = '';
  if (!st.mode) st.mode = (v.bed && RANK[a] <= 1) || RANK[a] < RANK[b] || (a === b && RANK[a] <= 1) || fixed ? 'up' : 'folded';
  if (fixed && st.mode !== 'up') { st.mode = 'up'; st.opt = ''; }
  const now = overall(st.mode), other = st.mode === 'up' ? 'folded' : 'up', there = overall(other), off = st.form === 'apart', bad = RANK[now] > 2;
  blank(); if (staged() && !calm && !$('scene').hidden) view.blend(900); const after = (f, ms) => view && view.busy ? view.after(f) : setTimeout(f, ms); // 무거운 일은 움직임이 끝난 뒤에 한다
  $('seatWrap').hidden = false; $('seatBtn').disabled = fixed; $('seatWrap').firstElementChild.innerHTML = v.bed ? '뒷문을&nbsp;' : '뒷좌석을&nbsp;'; $('seatName').textContent = v.bed ? (st.mode === 'up' ? '닫고' : '열고') : st.mode === 'up' ? (now === 'ok' ? '안 접어도' : '세우면') : bad && RANK[there] > 2 ? '접어도' : '접으면';
  $('seatBtn').setAttribute('aria-label', `${v.bed ? '뒷문' : '뒷좌석'}을 ${$('seatName').textContent}.${fixed ? '' : ` 누르면 ${v.bed ? st.mode === 'up' ? '연' : '닫은' : st.mode === 'up' ? '접은' : '세운'} 상태로 바뀌어요`}`);
  $('formWrap').hidden = !forms.apart || (!off && now === 'ok' && !st.pickForm); $('formName').textContent = off ? '분해해서' : '조립한 채'; $('formBtn').setAttribute('aria-label', `가구를 ${$('formName').textContent}. 누르면 ${off ? '조립한' : '분해한'} 상태로 바뀌어요`);
  const { r, o, f } = current(), many = list().length > 1, pile = st.part < 0, up = st.upright && !pile, R = reading(v, o, up), { d, ok, wide, fix, blocked, show, vague } = R, sp = Fit.space(v, st.mode, 0);

  // 선택한 적재 자세가 실제로 들어가는 경우에만 세 방향의 최종 여유를 보여 준다.
  const outcome = o.status === 'fail' && RANK[now] <= 2 ? 'unknown' : now === 'each' || (many && !off && RANK[now] <= 1) ? 'each' : RANK[now] > 1 ? now : o.status === 'tight' ? 'tight' : now;
  const base = Basis.of(v, st.mode, d.list), guess = base.level === 'guess', word = guess && WORD2[outcome] || WORD[outcome], told = k => guess && MAYBE[k] || STATUS[k];
  const clearance = RANK[outcome] <= 2 && ok ? Clearance.final(Fit.space(v, st.mode, o.k || 0), o) : null;
  say(outcome, word, '', '', outcome === 'nofold' ? '' : base.level); log('result', { car: v.id, item: (st.furn || {}).id, size: sizes(st.parts), status: outcome, seat: st.mode, form: st.form, basis: base.level }, true);
  if (v.bed && ok && RANK[outcome] <= 2) { // 픽업은 위가 뚫려 있어 "가능"만 보고 놓치기 쉬운 것을 답 아래에 한 문장으로 적는다
    const s = o.pose.raised ? '바퀴집 위에 걸쳐 놓아야 해요.' : clearance && clearance.over >= 300 ? `옆벽보다 ${cm(clearance.over)}cm쯤 높이 올라와요.` : ''; $('how').textContent = s; $('how').hidden = !s;
  }
  if (clearance) {
    const fmt = mm => mm < 1 ? '0' : cm(Math.floor(mm));
    const scope = (many || off) ? partName(st.part) + ' · ' : '';
    const qualifier = o.k ? '오차가 유리할 때' : '좌우 가운데 배치';
    const est = name => base.axes.includes(name), cells = [['왼쪽', clearance.left, est('폭')], ['오른쪽', clearance.right, est('폭')], v.bed ? ['앞뒤', clearance.along, est('길이')] : ['위', clearance.top, est('높이')]], about = (v, e) => e && v >= 10 ? '약 ' + Math.floor(v / 10) : fmt(v); // 추정치로 잰 길이는 1cm까지만 적는다
    $('clearance').innerHTML = `<div class="clearance-head"><b>남는 공간</b><span>${esc(scope + qualifier)}</span></div><dl>${cells.map(([name, value, e]) => `<div${e ? ' class="maybe"' : ''}><dt>${name}${e ? ' <small>추정</small>' : ''}</dt><dd>${about(value, e)}<small>cm</small></dd></div>`).join('')}</dl>`;
    $('clearance').hidden = false;
    $('live').textContent += ', ' + scope + qualifier + ', ' + cells.map(([name, value, e]) => name + ' ' + about(value, e) + 'cm').join(', ');
  }

  // 이 결과에 쓴 차 치수가 자료에서 본 값인지 추정치인지 답 바로 아래에 적는다
  const names = base.axes.join('·');
  $('basis').innerHTML = { guess: `${base.none ? `이 차는 ${v.bed ? '적재함' : '트렁크'} 치수 자료가 없어요.` : `이 결과를 가르는 ${v.bed ? '폭과 길이가' : '폭, 높이, 길이가'} 모두 추정치예요.`} <b>비슷한 차의 평균으로 어림한 결과</b>라 실제와 다를 수 있어요.`, some: `차 치수 가운데 <b>${names}${josa(names, '은는').slice(names.length)} 추정치</b>예요. 나머지는 ${v.origin === 'user' || own[v.id] ? '자료에서 보거나 잰 값이에요' : '출처가 있어요'}.`, mine: '직접 잰 값을 넣어 계산했어요.', known: '출처가 있는 차 치수로 계산했어요.' }[base.level];
  $('basis').hidden = outcome === 'nofold'; if (!$('basis').hidden) $('live').textContent += '. ' + $('basis').textContent;

  // 추정과 주의할 점은 아래쪽에 한 줄씩 적는다
  const warn = [], note = k => { // k: 재 보면 좋은 치수
    const x = k && v.dims[k], mean = x && x.source === 'estimated';
    $('warns').innerHTML = [x && !(guess && mean) && `${short(dimsOf()[k][0])} ${cm(x.value)}cm는 ${mean ? '추정치예요' : `오차가 ±${cm(x.tol)}cm예요`}.`, ...warn].filter(Boolean).map(s => `<p>${s}</p>`).join('');
    $('fix').innerHTML = k ? `<button type="button" aria-expanded="false" data-k="${k}">${short(dimsOf()[k][0])} 재서 넣기</button>` : '';
    if (guess && k && RANK[now] <= 2) act([['치수 재서 넣기', 'measure'], ...offer]);
  };
  if (outcome === 'each') warn.push('함께 실리는지는 확인하지 못했어요.');
  if (v.bed) {
    if (ok && o.pose.raised) warn.push('바퀴집 사이보다 넓어서 바퀴집 위에 걸쳐 놓아야 해요.');
    if (clearance && clearance.over >= 10) warn.push(`짐이 적재함 옆벽보다 ${cm(clearance.over)}cm쯤 높이 올라와요.`);
    if (ok && st.mode === 'folded') warn.push('뒷문을 열어 눕힌 채 싣는 계산이에요. 그대로 달려도 되는지는 판정하지 않아요.');
    warn.push('짐이 놓일 자리만 계산했어요. 짐의 무게와 묶는 방법은 따로 확인하세요. <a href="https://easylaw.go.kr/CSP/CnpClsMain.laf?popMenu=ov&csmSeq=684&ccfNo=1&cciNo=2&cnpClsNo=2" target="_blank" rel="noopener">짐 싣기 규정 보기</a>');
  }
  if (up && !ok) warn.push('눕히면 안 되는 물건이라 세워서만 계산했어요.');
  if (v.foldType === 'trim' && st.mode === 'folded') warn.push('트림이나 옵션에 따라 뒷좌석이 안 접힐 수 있어요.');
  if (off && st.apart.source === 'estimated') warn.push('분해할 수 있는지는 짐작이에요.');
  if (off && packed()) warn.push('부품 치수를 몰라 새 제품 상자 크기로 계산했어요.'); else if (off && list().some(p => p.source === 'estimated')) warn.push('부품 치수에 추정이 있어요.');
  const low = v.bed && ok && st.mode === 'up' && o.h > v.dims.ceilingHeight.value * 2 && RANK[there] <= 1 && (x => x && x.options[0].h < o.h - 200)(pile ? forms.apart.folded.stack : forms[st.form].folded.items[st.part]); // 세워야만 뒷문이 닫히는 긴 짐은 눕히는 방법도 권한다
  const offer = low ? [['뒷문을 열고 눕혀 보기', 'seat']] : now === 'ok' ? [] : [RANK[there] < RANK[now] && RANK[there] <= 2 && [v.bed ? st.mode === 'up' ? '뒷문을 열고 보기' : '뒷문을 닫고 보기' : st.mode === 'up' ? '뒷좌석을 접어서 보기' : '뒷좌석을 세워서 보기', 'seat'], !off && RANK[now] > 1 && [forms.apart ? '분해해서 보기' : '분해할 수 있는지 보기', 'apart'], bad && ['다른 차로 보기', 'car']]; act(offer);
  note(ok && d.list.map(m => keyOf(m.id)).find(k => v.dims[k].source === 'estimated'));
  if (r.status !== 'ok') { // 재 볼 치수는 다시 계산해 찾느라 조금 걸려서 결과를 먼저 보여 준 뒤에 넣는다
    const c = rec(), p = list()[st.part], size = pile ? f.box : [p.w, p.d, p.h], mine = asking = {};
    after(() => {
      if (mine !== asking) return; const k = Fit.deciding(v, (n, value) => CarModel.complete(c, { ...own[c.id], [n]: { value, tol: 5, source: 'user' } }), size, st.mode, { upright: up, soft: off ? 0 : st.soft })[0]; if (k && $('measure').hidden) note(k);
    }, 60);
  }
  if (many || f.stack) $('partPick').innerHTML = (f.stack ? [-1] : []).concat(f.items.map((x, i) => i)).map(i => { const p = i < 0 ? { w: f.box[0], d: f.box[1], h: f.box[2] } : list()[i]; return `<button type="button" data-p="${i}" aria-pressed="${i === st.part}">${i < 0 || !off ? '' : `<i style="background:${COLORS[i % 12]}"></i>`}<span>${esc(partName(i))}${i >= 0 && p.count > 1 ? ' ×' + p.count : ''}<small>${[p.w, p.d, p.h].map(cm).join('×') + 'cm, '}${told((i < 0 ? f.stack : f.items[i]).status)}</small></span></button>`; }).join('');

  // 3D와 이어지는 컷
  const parts = off ? drawn(pile) : { part: list()[st.part] }, shape = looks(), light = pale(shape.color), plot = (o2, mode) => { // 이 방향으로 싣는 단계와 그릴 것
    const x = { ...parts, shape, apart: off }; if (x.pieces) x.pieces = LoadPlan.order(o2, x.pieces); if (!o2.pose) return x;
    const one = off && st.parts.length === 1, n = one ? list().reduce((n, p) => n + (p.count || 1), 0) : 0, p = st.parts[0]; if (one) x.whole = { part: p, size: [p.w, p.d, p.h] };
    x.plan = LoadPlan.make(o2, { seat: !v.bed && mode === 'folded', keep: v.bed && mode === 'folded', detach: n, flat: off, upright: st.upright, bits: x.pieces && x.pieces.map(q => q.part), left: !!(x.rest && x.rest.length) }); return x;
  }, place = (o2, mode) => { view.show(v, mode === st.mode ? sp : Fit.space(v, mode, 0), o2, o2.pose, plot(o2, mode)); };
  $('scene').hidden = false; const cam = !ok && show.id === 'openW' ? 'rear' : 'iso';
  const plan = plot(o, st.mode).plan; steps = ok ? loading(o, off, plan) : blocks(v, r, o, up);
  if (RANK[now] > 1 && RANK[there] <= 2 && RANK[there] < RANK[now]) { const c2 = { text: `${v.bed ? other === 'up' ? '뒷문을 닫고' : '뒷문을 열고' : other === 'up' ? '뒷좌석을 세우면' : '뒷좌석을 접으면'} ${Basis.of(v, other, Fit.details(v, other, (pile && forms[st.form][other].stack || forms[st.form][other].items[Math.max(0, st.part)]).options[0], up).list).level === 'guess' && MAYBE[there] || STATUS[there]}.`, seat: other, tone: there }; steps = ok ? steps : [...steps, c2]; }
  $('cuts').className = steps.length === 2 ? 'two' : steps.length > 3 ? 'many' : ''; $('cuts').scrollLeft = 0; $('cuts').setAttribute('aria-label', ok ? '싣는 순서' : '안 들어가는 이유와 다른 방법');
  $('cuts').innerHTML = steps.map((c, i) => `<li><button type="button" data-i="${i}"${c.tone ? ` class="to-${c.tone}"` : ''}><span class="pic"><canvas width="1" height="1" aria-hidden="true"></canvas></span><span class="t">${ok ? `<span class="n">${i + 1}</span>` : ''}${c.text}</span></button></li>`).join(''); $('cuts').hidden = $('cutsWrap').hidden = false; $('cutsTitle').firstChild.textContent = ok ? '적재 과정' : '다른 적재 방법';
  step = ok ? plan.done - 1 : Math.max(0, steps.findIndex(c => c.o === o)); press();
  const mine = steps; onStage(() => { // 접어 둔 적재 과정의 미리보기는 펼칠 때만 그린다
    $('play').hidden = !ok; view.low(ok ? 56 : 0); if (ok) tellStep(); paintUI(light); view.camera(cam); press2(cam); place(o, st.mode); view.mark([], []); view.marks(true); view.time(ok ? plan.done : 0);
    const shoot = () => { const c = [...$('cuts').querySelectorAll('canvas')]; if (mine !== steps || !$('cutsWrap').open || $('cutsWrap').hidden) return; const was = view.look; view.camera(cam); view.marks(false); // 그사이 사용자가 돌려 본 각도는 되돌려 놓는다
      steps.forEach((x, i) => { if (ok) return view.snap(c[i], i + x.pic); if (x.seat) { const k = forms[st.form][x.seat], q = (pile ? k.stack || k.items[0] : k.items[Math.max(0, st.part)]).options[0]; view.camera('iso'); place(q, x.seat); view.snap(c[i], view.plan ? view.plan.done : 0); } else { view.camera(x.cam); place(x.o, st.mode); view.snap(c[i], 0); } });
      if (!ok) { view.camera(cam); place(o, st.mode); } view.look = was; view.marks(ok ? view.at >= plan.done : true); if (!calm) for (const x of c) x.animate({ opacity: [0, 1] }, 250); };
    reshoot = () => { if (!$('cutsWrap').open || $('cutsWrap').hidden) return; if (playing) later = reshoot; else if (view.busy) view.after(shoot); else shoot(); };
    if ($('cutsWrap').open) after(reshoot, 30);
  });

  // 낭독기에는 뒷좌석과 분해 상태를 앞에, 안 들어가는 까닭을 판정 뒤에 붙여 결과만 들어도 알게 한다
  $('live').textContent = `${$('formWrap').hidden ? '' : $('formName').textContent + ' '}${v.bed ? '뒷문' : '뒷좌석'}을 ${$('seatName').textContent} ${$('live').textContent.replace(word, ok ? word : `${word}. ${steps.find(c => c.o === o).text.replace(/\.$/, '')}`)}`;

  // 물어볼 만한 것들
  const hideFail = m => !ok && (m.id === 'height' || m.id === 'length') && m !== fix;
  const left = m => o.pose && o.pose.yaw && /W$/.test(m.id) && m.gap >= 0 ? '틀어서 맞춤' : m.gap < 0 ? cm(-m.gap) + 'cm 모자람' : m.gap < 10 ? '1cm 미만' : m.gap >= 390 ? '40cm 이상' : cm(m.gap) + 'cm';
  const rows = d.list.filter(m => !hideFail(m)).sort((x, y) => (y === show) - (x === show) || x.gap - y.gap);
  $('gaps').innerHTML = `<dl>${rows.map((m, i) => `<dt${i ? '' : ' class="first"'}>${m.label} ${tagOf(basis([v.dims[keyOf(m.id)]]))}</dt><dd class="${i ? '' : 'first'}${m.gap < 0 ? ' bad' : ''}">${left(m)}</dd>`).join('')}</dl>${vague ? '<p>여러 곳이 함께 빠듯해서 어느 한 곳 때문이라고 말하기 어려워요.</p>' : ''}`;
  const w = guess ? { ok: '들어갈 듯', tight: '빠듯할 듯', fail: '어려울 듯' } : { ok: '들어가요', tight: '빠듯해요', fail: '안 돼요' }, good = r.options.filter(x => x.status !== 'fail').length;
  $('waySum').textContent = `${r.options.length}가지 방향 가운데 ${good ? `${good}가지로 넣을 수 있어요. 누르면 위 그림이 바뀌어요.` : '들어가는 방향이 없어요.'}`;
  $('ways').innerHTML = r.options.length > 1 ? r.options.map(x => `<button type="button" data-o="${x.axes.join('')}" aria-pressed="${x === o}"><b>${w[x.status]}</b><span>${posture(x)}</span></button>`).join('') : ''; if (forms.apart) $('ways').innerHTML += `<button type="button" data-form="1"><b>${off ? '조립' : '분해'}</b><span>${off ? '조립한 채 싣는 모습 보기' : '분해해서 싣는 모습 보기'}</span></button>`;
  if (ok) { const t = tilt(o)[0]; if (Math.abs(t) > 2) $('waySum').textContent += ` 지금 방향은 먼저 들어가는 쪽을 ${Math.round(Math.abs(t))}도까지 ${t > 0 ? '들어요' : '낮춰요'}.`; }
  $('dimAsk').textContent = `${rec().model} 치수는 어디서 왔어요?`;
  $('about').textContent = (st.furn || {}).saved ? SAVED : '';
  $('more').hidden = false;
}
const tilt = o => { const p = o.pose.path; return [p.reduce((m, q) => Math.abs(q.a) > Math.abs(m) ? q.a : m, 0) * 57.3, p[p.length - 1].a * 57.3]; }; // 가장 많이 기울인 각도와 마지막 각도
const pale = c => { const n = parseInt(String(c || '').slice(1), 16); return n >= 0 && [n >> 16, n >> 8 & 255, n & 255].every(x => x > 205); }; // 흰 차에 묻히는 밝은 가구인지
function loading(o, off, plan) { // 싣는 단계마다 한 문장. 단계와 움직임은 loadplan.js가 판정이 찾은 길에서 나눈다
  const deg = x => Math.round(Math.abs(x) * 57.3), tools = st.apart && st.apart.tools ? `공구(${esc(st.apart.tools)})로 ` : '', whole = plan.steps[0].id === 'detach', most = plan.top || 0, tip = Math.abs(most) > .035, lean = `앞쪽을 ${deg(most) < 12 ? '살짝' : deg(most) + '도까지'} ${most > 0 ? '들며' : '낮추며'}`, fixed = Math.abs(plan.last || 0) > .035, bed = vehicle().bed;
  const say = {
    detach: () => `${tools}부품을 떼요.`,
    open: () => bed ? `${off && !whole ? tools + '부품을 떼고, ' : ''}뒷문을 열어 눕히고 적재함을 비워요.` : `${off && !whole ? tools + '부품을 떼고, ' : ''}트렁크를 열고 ${st.mode === 'folded' ? '뒷좌석을 접어요' : '짐과 선반을 빼요'}.`,
    turn: () => plan.turn === 'yaw' ? `${cm(o.l)}cm 쪽이 앞뒤로 가게 돌려요.` : { '옆으로 눕혀': '옆으로 눕혀요.', '뒤로 눕혀': '뒤로 눕혀요.', '길게 세워': '길게 세워요.', '옆으로 세워': '옆으로 세워요.' }[lay(o)] || '방향을 돌려요.',
    rest: () => o.pose.roll ? `한쪽을 약 ${deg(o.pose.roll)}도 들어 입구에 걸쳐요.` : o.pose.yaw ? `약 ${deg(o.pose.yaw)}도 틀어 입구에 걸쳐요.` : bed ? `들어서 앞쪽 끝을 ${o.pose.raised ? '바퀴집' : '적재함 바닥'}에 걸쳐요.` : '들어서 앞쪽 끝을 입구에 걸쳐요.',
    tilt: () => `${lean} 밀어요.`,
    level: () => fixed ? '기울기를 줄이며 끝까지 밀고 고정해요.' : '다시 수평으로 맞추며 끝까지 밀어요.',
    push: () => `${tip ? lean : '수평으로'} 끝까지 밀${fixed ? '고 고정해' : '어'}요.`,
    load: s => { const name = plain(partName(s.part)), n = s.to - s.from; return s.part < 0 ? `부품 ${s.to}개를 하나씩 실어요.` : `${esc(name)}${n > 1 ? ` ${n}개를` : eul(name)} 실어요.`; },
    shut: () => bed ? '뒷문을 올려 닫아요.' : '트렁크 문을 천천히 닫아요.',
  };
  return plan.steps.map(s => ({ ...s, text: say[s.id](s) }));
}
function blocks(v, r, o, up) { // 안 될 때는 눕힌 경우와 세운 경우를 견준다
  const pick = [r.options[0]], alt = r.options.find(x => x.axes[2] !== pick[0].axes[2]); if (alt) pick.push(alt); if (!pick.includes(o)) pick[0] = o;
  return pick.map(x => { const { show } = reading(v, x, up); return { o: x, cam: show.id === 'openW' ? 'rear' : 'iso', text: `${{ '세운 채': '세우면', '길게 세워': '길게 세우면', '옆으로 세워': '옆으로 세우면', '옆으로 눕혀': '옆으로 눕히면', '뒤로 눕혀': '뒤로 눕히면', '납작하게 눕혀': '납작하게 눕히면' }[lay(x)]} ${josa(spot(show))} ${amount(show.gap)}.` }; });
}
const eul = s => josa(s) === s + '이' ? '을' : '를';
function josa(s, topic) { if (topic === '은는') return s + (josa(s) === s + '이' ? '은' : '는'); const w = s.replace(/\(.*\)/, '').trim(), d = '013678'.includes(w.slice(-1)) ? 1 : 0, c = /\d$/.test(w) ? d : (w.charCodeAt(w.length - 1) - 0xac00) % 28; /* 숫자는 읽는 소리로 받침을 가린다 */ return s + (topic ? (c ? '으로' : '로') : (c ? '이' : '가')); }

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

// ---- 싣는 과정. 컷을 누르면 그 단계만, 재생을 누르면 처음부터 끝까지 움직인다
let later = null, film = null; // film: 보고 있는 단계 { i, u 그 단계의 정도, chain 다음 단계로 이어 가는지, hold 단계 사이에 쉬는 시간(초) }
const press = () => [...$('cuts').querySelectorAll('button')].forEach((b, i) => b.setAttribute('aria-pressed', i === step && !steps[i].seat));
const PLAY = '<path d="M6 3.5v13l11-6.5z"/>', PAUSE = '<path d="M5 3.5h3.6v13H5zM11.4 3.5H15v13h-3.6z"/>';
function tellStep() { // 그림 아래 재생 줄. 움직이는 동안 무엇을 하는지 적는다
  const on = !!film, c = steps[step], n = on && c.id === 'load' && c.to - c.from > 1 ? ` ${Math.min(c.to - c.from, Math.floor(film.u * (c.to - c.from)) + 1)}/${c.to - c.from}` : '', text = on ? `<b>${step + 1}</b> ${c.text}${n}` : '싣는 순서 보기', key = `${playing ? 1 : 0}${text}`;
  if ($('play').dataset.k !== key) { $('play').dataset.k = key; $('playBtn').innerHTML = `<svg viewBox="0 0 20 20" aria-hidden="true">${playing ? PAUSE : PLAY}</svg><span>${text}</span>`; $('playBtn').setAttribute('aria-label', `${playing ? '멈추기' : on ? step === steps.length - 1 && film.u === 1 ? '처음부터 보기' : '이어서 보기' : '싣는 순서 보기'}${on ? `. ${step + 1}단계, ${$('playBtn').textContent.replace(/^\d+ /, '')}` : ''}`); for (const [id, end] of [['prev', on && !step], ['next', on && step === steps.length - 1]]) { if (end && document.activeElement === $(id)) $('playBtn').focus({ preventScroll: true }); $(id).disabled = end; } }
  if ($('bar').children.length !== steps.length) $('bar').innerHTML = steps.map(() => '<i></i>').join(''); [...$('bar').children].forEach((e, i) => e.style.setProperty('--u', !on ? 0 : i < film.i ? 1 : i > film.i ? 0 : film.u));
}
function stop() { cancelAnimationFrame(playing); clearTimeout(nap); playing = 0; film = null; }
let nap = 0;
function halt() { cancelAnimationFrame(playing); clearTimeout(nap); playing = 0; if (view) view.marks(view.at >= view.plan.done); tellStep(); if (later) { const f = later; later = null; f(); } } // 멈춘 자리에 그대로 둔다
function go(i, chain, u = 0) {
  if (!view || staging || !view.plan) { step = i; press(); return; } stop(); film = { i, u, chain, hold: 0 }; let t0 = 0;
  const enter = k => { step = k; press(); view.marks(false); const c = $('cuts'), li = c.children[k]; if (!c.contains(document.activeElement)) $('playLive').innerHTML = `${k + 1}단계, ${steps[k].text}`; if (li && c.scrollWidth > c.clientWidth) c.scrollTo({ left: li.offsetLeft - (c.clientWidth - li.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' }); };
  enter(i);
  if (calm) { // 움직임 줄이기: 단계의 끝 모습만 차례로 보여 준다
    const show = () => { film.u = 1; view.time(film.i + 1); if (chain && film.i < steps.length - 1) { playing = 1; nap = setTimeout(() => { film.i++; enter(film.i); show(); }, 1800); tellStep(); } else halt(); }; show(); return;
  }
  const tick = t => {
    const dt = t0 ? Math.min(.1, (t - t0) / 1000) : 0; t0 = t; playing = requestAnimationFrame(tick);
    if (film.hold > 0) { film.hold -= dt; if (film.hold <= 0) { film.i++; film.u = 0; enter(film.i); } tellStep(); return; }
    film.u = Math.min(1, film.u + dt / steps[film.i].sec); view.time(film.i + film.u);
    if (film.u === 1) { if (film.chain && film.i < steps.length - 1) film.hold = .4; else return halt(); } tellStep();
  };
  playing = requestAnimationFrame(tick); view.time(i + u); tellStep();
}
$('cutsWrap').ontoggle = () => { if ($('cutsWrap').open && reshoot) reshoot(); };
$('playBtn').onclick = () => { if (playing) return halt(); const more = film && !(film.i === steps.length - 1 && film.u === 1); if (!more) return go(0, true); if (film.u < 1) go(film.i, true, film.u); else go(film.i + 1, true); };
$('prev').onclick = () => go(film ? Math.max(0, film.i - (film.u > .3 && playing && !calm ? 0 : 1)) : steps.length - 1);
$('next').onclick = () => go(film ? Math.min(steps.length - 1, film.i + 1) : 0);

// ---- 입력
const up = () => scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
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
  hunt = undo = null; editFurn(false); if (f.parts.every(filled)) log('furn_pick', { item: f.id, name: f.market ? undefined : [f.brand, f.name].filter(Boolean).join(' '), source: f.source || 'repo', market: f.market, size: sizes(f.parts) });
  const own = savedApart[f.id], a = f.apart && f.apart.source !== 'estimated' && f.apart.parts.length ? f.apart : own || f.apart; $('apartMsg').innerHTML = '';
  Object.assign(st, { parts: f.parts.map(p => ({ ...p })), part: 0, upright: !!f.keepUpright, soft: 0, pick: false, opt: '', form: 'whole', pickForm: false, pickPart: false, apart: a ? JSON.parse(JSON.stringify(a)) : null, furn: { ...f, parts: undefined, apart: undefined } }); forms = null; fillForm(); run(true);
}
function apartUI() {
  const a = st.apart, src = { official: '제조사 자료', measured: '실측 자료', user: '직접 넣음', estimated: '추정치' }, tag = x => `<span class="${x === 'estimated' ? 'est' : ''}">${src[x]}</span>`;
  const link = u => /^https:\/\//.test(u || '') ? ` · <a href="${esc(u)}" target="_blank" rel="noopener">출처</a>` : '';
  const find = `<button type="button" data-apart="1">${a ? '분해 부품 다시 찾기' : '분해 부품 찾기'}</button>`;
  $('apartBox').innerHTML = !a ? `<p>분해할 수 있는지 아직 몰라요.</p>${find}`
    : `<p><b>${a.source === 'estimated' ? '분해할 수 있을 것으로 짐작해요' : packed() ? '조립식이라 분해할 수 있어요' : '분해할 수 있어요'}</b> ${tag(a.source)}${link(a.url)}</p>${a.source === 'estimated' ? '<button type="button" data-sure="1">분해되는 것을 확인했어요</button>' : ''}${a.parts.length ? `<ul>${a.parts.map(p => `<li>${esc(p.name || '부품')} ${filled(p) ? [p.w, p.d, p.h].map(cm).join('×') + 'cm' : '치수 입력 전'}${p.count > 1 ? ` ${p.count}개` : ''} ${tag(p.source)}${p.url && p.url !== a.url ? link(p.url) : ''}</li>`).join('')}</ul>` : '<p>떼어 낸 부품의 치수는 찾지 못했어요. 재서 넣으면 바로 계산합니다.</p>'}${packed() ? '<p>포장 크기는 새 제품을 담은 상자의 크기예요. 전부 분해해 처음처럼 포갰을 때로 봅니다. 뒤판이 못이나 접착제로 붙어 있으면 분해하기 어려울 수 있어요.</p>' : ''}${a.source === 'estimated' || !a.parts.length ? find : ''}`;
}
function lookupApart(btn) {
  panel('furn', true); const f = st.furn || {}, box = document.createElement('div'), key = st.furn, was = JSON.stringify(st.apart); $('apartMsg').replaceChildren(box); // 가구를 바꾸면 이 칸이 떨어져 나가 늦게 온 답이 보이지 않는다
  if (!f.brand || !f.model) { box.innerHTML = '<p>모델명을 몰라 자료를 찾을 수 없어요. 아래에서 부품을 직접 넣어 주세요.</p>'; $('dimBox').open = true; box.scrollIntoView({ block: 'center' }); return; }
  box.scrollIntoView({ block: 'center' }); box.className = 'wait';
  find(btn, box, Finder.apartPrompt({ ...f, parts: st.parts }), t => {
    const a = Finder.toApart(t); if (st.furn !== key) return; // 그사이 다른 가구를 골랐다
    if (JSON.stringify(st.apart) !== was) { box.innerHTML = '<p>찾는 동안 부품을 고쳐서 찾은 값은 넣지 않았어요. 바꾸려면 다시 찾아 주세요.</p>'; return; }
    if (!a) { box.innerHTML = '<p>분해할 수 있다는 자료를 찾지 못했어요. 직접 확인했다면 아래에서 부품을 넣어 주세요.</p>'; return; }
    st.apart = JSON.parse(JSON.stringify(a)); st.pickForm = st.pickPart = false; st.part = 0; st.opt = ''; box.innerHTML = '';
    if (f.id) { savedApart[f.id] = a; store.set('apart', savedApart); } run(true); if (a.parts.length) { panel(); scrollTo(0, 0); }
  }, st.parts.length === 1 ? { q: [f.brand, f.name, f.model].filter(Boolean).join(' '), size: [st.parts[0].w, st.parts[0].d, st.parts[0].h] } : undefined, Finder.apartPaste({ ...f, parts: st.parts })).then(() => { box.className = box.textContent ? 'old' : ''; }); // 끝났으면 기다리는 표시를 걷고, 남은 안내가 있으면 판을 닫았을 때 알린다
}
// 고친 값은 직접 넣은 것으로 표시한다. 추정한 부품은 세 변을 모두 고치거나 확인했을 때만 추정을 푼다
function sure(p) { p.source = 'user'; delete p.url; delete p.fixed; }
function edited(k) {
  if (st.form !== 'apart') { if (st.furn && k) st.furn.edited = true; }
  else if (k) { const p = list()[st.part]; if (p.source !== 'estimated') sure(p); else { p.fixed = [...new Set([...(p.fixed || []), k])]; if (p.fixed.length === 3) sure(p); } $('partOk').hidden = p.source !== 'estimated'; }
  fresh(); st.pick = false; st.opt = ''; st.pickPart = st.pickForm = true; furnUI(); run();
}
const plain = s => s.replace(/\s+[\d.]+(×[\d.]+)+$/, ''); // 이름 끝의 크기는 둘째 줄에 따로 보인다
const furnName = () => { const f = st.furn; return f ? [f.brand, f.name].filter(Boolean).join(' ') : '직접 넣은 가구'; };
function furnUI() {
  const f = st.furn || {}, size = st.parts.map(p => (p.name && st.parts.length > 1 ? p.name + ' ' : '') + [p.w, p.d, p.h].map(cm).join('×')).join(', ') + 'cm';
  const src = f.edited ? '치수를 직접 고침' : f.market ? `${esc(f.market)} 글에 적힌 크기` : { official: '제조사나 판매 페이지에서 확인', auto: f.photo ? 'AI가 제품 사진에서 읽은 값' : 'AI가 찾은 값' }[f.source] || '직접 넣은 치수';
  const on = st.parts.length > 0, big = st.parts[0]; $('mine').hidden = !on; if (hunt) return; if ($('furnHelp').hidden) editFurn(false); if (!on) return;
  slot('furn', plain(f.name || '직접 넣은 가구'), st.parts.length > 1 ? `${[big.w, big.d, big.h].map(cm).join('×')}cm 외 ${st.parts.length - 1}개` : filled(big) ? [f.brand, size].filter(Boolean).join(', ') : '치수 입력 전');
  $('furnBtn').setAttribute('aria-label', `${plain(f.name || '직접 넣은 가구')}, ${[f.brand, size].filter(Boolean).join(', ')}, 가구 이름 고치기`); $('mineName').textContent = furnName();
  $('furnInfo').innerHTML = `${f.model ? `<b>${esc(f.model)}</b> ` : ''}${src}${f.url ? ` <a href="${esc(f.url)}" target="_blank" rel="noopener">출처</a>` : ''}${f.saved ? '<br>' + SAVED : ''}`;
  apartUI();
}
// 'MQ4 (2020~)' → 'MQ4, 2020년부터'
const years = g => String(g || '').replace(/\s*\(?(\d{4})~(\d{4})?\)?$/, (m, a, b, i) => `${i ? ', ' : ''}${b ? `${a}~${b}년` : a + '년부터'}`);
function carUI() {
  const on = !!st.car, c = rec(), v = vehicle(); $('carBtn').classList.toggle('empty', !on); slot('car', on ? c.model : '내 차', on ? years(c.generation) : '');
  $('carBtn').setAttribute('aria-label', on ? [[c.model, years(c.generation)].filter(Boolean).join(' '), c.maker, '차 바꾸기'].filter(Boolean).join(', ') : '내 차 고르기'); if (!on) return;
  const all = Object.values(v.dims), count = k => all.filter(x => basis([x]) === k).length, mine = count('mine');
  $('dimSum').textContent = `치수 ${all.length}개 중 출처가 있는 값이 ${count('known')}개${mine ? `, 직접 잰 값이 ${mine}개` : ''}, 추정치가 ${count('guess')}개예요.${count('guess') ? ' 추정치는 같은 차급의 평균에 가까운 값이라 실제와 다를 수 있어요.' : ''}${c.origin === 'auto' ? ' AI가 찾아 추가한 차예요.' : ''}${c.saved ? ' 다른 사람도 쓸 수 있게 이 차의 등록을 신청했어요.' : ''}`;
  const src = { official: '제조사 자료', measured: '실측 자료' }, at = $('dimRows').contains(document.activeElement) && document.activeElement.id; // 값을 고쳐 줄을 다시 만들어도 초점을 지킨다
  $('dimRows').innerHTML = Object.entries(dimsOf()).map(([k, d]) => { const x = v.dims[k], url = /^https:\/\//.test(x.url || '') ? x.url : ''; return `<div class="d"><label for="dim-${k}">${d[0]}<span class="sr"> cm</span><small>${d[3]}</small></label><span class="cm"><input id="dim-${k}" data-k="${k}" type="number" inputmode="decimal" step="0.1" value="${x.value / 10}"></span><small>${tagOf(basis([x]))} ${src[x.source] ? src[x.source] + ', ' : ''}오차 ±${cm(x.tol)}cm${url ? ` · <a id="src-${k}" href="${esc(url)}" target="_blank" rel="noopener">출처 보기</a>` : ''}</small></div>`; }).join('') + (c.note ? `<p class="hint">${esc(c.note)}</p>` : '');
  if (at) ($(at) || $(at.replace('src-', 'dim-'))).focus({ preventScroll: true }); $('dimReset').hidden = !own[c.id];
}
// 입력 판. 칸을 누르면 열리고, 차와 가구가 같은 입력 칸을 쓴다
let kind = 'car', carMaker = null, carModel = null;
function panel(k, open) { // car: 차 고르기, furn: 가구의 크기와 부품 고치기. 가구 이름은 문장 속 칸에 적는다
  const s = $('sheet'), car = k === 'car'; if (!k || !open) { if (s.open) s.close(); return; }
  if (!s.open && !$('qMsg').querySelector('.ask,.wait,.old,.fail')) $('qMsg').innerHTML = '';
  if (car && (!s.open || kind !== 'car')) carMaker = carModel = null;
  kind = k; $('sheetTitle').textContent = car ? '차량 선택' : hunt ? '쓰던 AI에 물어보기' : '가구 크기와 부품'; $('askRow').hidden = $('qHint').hidden = $('carBox').hidden = !car; $('furnBox').hidden = car || !!hunt; if (car) listCars(); else $('dimBox').open = true;
  const b = $(k + 'Btn').getBoundingClientRect(), y = Math.max(12, Math.min(b.bottom + 10, innerHeight - 420)); s.style.setProperty('--x', Math.max(12, Math.min(b.left, innerWidth - 544)) + 'px'); s.style.setProperty('--y', y + 'px');
  if (!s.open) { s.showModal(); hold(); if (car && matchMedia('(pointer:fine)').matches) $('q').focus(); else s.focus(); } pend(); // 휴대폰에서는 자판이 목록을 가리지 않게 둔다
}
// 판을 열면 방문 기록을 하나 더해, 뒤로 가기가 사이트를 떠나지 않고 판만 닫게 한다
let leaving = false;
const held = () => !!(history.state && history.state.sheet), hold = () => { if (!held() && !leaving) history.pushState({ sheet: true }, ''); };
const release = () => setTimeout(() => { if (!$('sheet').open && held() && !leaving) { leaving = true; history.back(); } }); // 다른 방법으로 닫으면 더한 기록을 되돌린다. 곧바로 다시 열리면 그대로 쓴다
addEventListener('popstate', () => { const own = leaving; leaving = false; if (!$('sheet').open) return; if (own) hold(); else if (!held()) $('sheet').close(); });
const left = s => [...document.querySelectorAll('#qMsg>*,#apartMsg>*')].find(e => s.includes(e.className) && e.textContent);
// 찾는 중이거나 고를 것이 남은 채로 판을 닫으면 문장 아래에 알린다
function pend() { const x = $('sheet').open ? null : left(['ask', 'wait', 'old', 'fail']), w = hunt && $('apartMsg').contains(x) ? null : x, e = $('pending'); e.hidden = !w; if (!w) return; const t = { ask: '찾은 것 가운데 하나를 골라 주세요', wait: '찾고 있어요. 지금 보이는 것은 이전 결과예요' }[w.className] || '찾지 못했어요. 이유와 다른 방법 보기'; if (e.textContent !== t) e.textContent = t; e.className = w.className; e.dataset.k = $('apartMsg').contains(w) ? 'furn' : kind; }
// 직접 고르거나 고치면 끝난 안내와 같은 종류의 질문을 거둔다. 찾는 중이던 것은 직접 고른 쪽만 그만두고 나머지는 이어 간다
let seeking = {};
const fresh = k => {
  for (const e of $('qMsg').querySelectorAll(`.old,.fail${k ? `,.ask[data-k=${k}]` : ''}`)) e.remove();
  if (!k) return; seeking[k] = false; const w = $('qMsg').querySelectorAll('.wait'); if (w.length && !seeking.car) { asked++; if (cars.length) ready(); w.forEach(e => e.remove()); }
};
function pickCar(id, searching) { const first = !st.parts.length; st.car = id; { const c = rec(); log('car_pick', { car: c.id, name: label(c), origin: c.origin, trust: trust(c) }); } st.pick = false; st.opt = ''; if (!searching) { fresh('car'); $('q').value = ''; panel(); } carUI(); run(true); if (!searching && first && !hunt && !$('qMsg').querySelector('.ask')) editFurn(true); }
const norm = s => s.toLowerCase().replace(/[\s·\-()]/g, '');
const among = (q, names) => { const all = norm(names.filter(Boolean).join('|')); return q.trim().split(/\s+/).every(w => all.includes(norm(w))); };
const both = q => /\S에\s+\S/.test(q); // "쏘렌토에 말름 6칸"처럼 둘을 함께 적었는지
const itemNames = f => [f.brand, /^ikea$/i.test(f.brand) && '이케아', f.name, f.model, ...(f.aliases || [])];
const carArrow = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 4l6 6-6 6"/></svg>';
const carWhen = c => { const s = years(c.generation), m = s.match(/^(?:(.*?), )?(\d{4}(?:~\d{4}년|년부터))$/); return m ? [m[2], m[1] || ''] : [s || c.model, '연식 정보 없음']; }; // [연식, 세대]
const carYears = c => c.generation ? years(c.generation) + (/\b(?:19|20)\d{2}\b/.test(c.generation) ? '' : ' · 연식 정보 없음') : '세대·연식 정보 없음';
function carOption(c, search) {
  const [when, gen] = carWhen(c), name = search ? [c.maker, c.model].filter(Boolean).join(' ') : when;
  return `<button type="button" data-id="${esc(c.id)}"${c.id === st.car ? ' aria-current="true"' : ''}><span><b>${esc(name)}</b>${search || gen ? `<small>${esc(search ? carYears(c) : gen)}</small>` : ''}</span><small class="car-trust">${tagOf(trust(c))}</small></button>`;
}
let missT = 0; // 목록에 없는 차를 적고 잠깐 멈추면 그 말을 기록한다
function listCars() {
  const q = $('q').value, rawSearch = q.trim(), search = !!rawSearch, hit = cars.filter(c => CarPicker.matches(c, q));
  clearTimeout(missT); if (rawSearch.length >= 2 && !hit.length && !both(q) && !/[ㄱ-ㅎㅏ-ㅣ]/.test(q)) missT = setTimeout(() => log('car_miss', { q: rawSearch }, true), 1500);
  const trail = $('carTrail'), title = $('carListTitle'), box = $('carList');
  $('carClear').hidden = !q; trail.hidden = search;
  box.classList.toggle('car-branches', !search && carModel === null);
  title.setAttribute('aria-live', search ? 'polite' : 'off'); // 단계를 옮길 때는 제목에 초점을 두므로 적는 동안에만 따로 읽어 준다
  if (search) { title.textContent = `검색 결과 ${hit.length}대`; box.innerHTML = hit.map(c => carOption(c, true)).join('') || (both(q) ? '<p>찾기를 누르면 차와 가구를 함께 찾아요.</p>' : '<p>목록에 없는 차예요.</p>'); }
  else {
    const current = carMaker === null ? 0 : carModel === null ? 1 : 2;
    const stages = [carMaker ?? '제조사', carModel ?? '모델', '연식'];
    trail.innerHTML = stages.map((t, i) => i < current ? `<button type="button" data-step="${i}" aria-label="${esc(t)}, ${i === 0 ? '제조사' : '모델'} 다시 선택">${esc(t)}</button>` : `<span${i === current ? ' aria-current="step"' : ''}>${esc(t)}</span>`).join(carArrow);
    title.textContent = ['제조사 선택', '모델 선택', '연식 선택'][current];
    const branch = (t, key) => `<button type="button" data-${key}="${esc(t)}"><span>${esc(t)}</span>${carArrow}</button>`;
    if (current === 0) box.innerHTML = CarPicker.makers(cars).map(m => branch(m, 'maker')).join('');
    else if (current === 1) box.innerHTML = CarPicker.models(cars, carMaker).map(n => branch(n, 'model')).join('');
    else box.innerHTML = CarPicker.generations(cars, carMaker, carModel).map(c => carOption(c, false)).join('');
  }
  const raw = q.trim(); $('carAdd').hidden = raw.length < 2 || both(q);
  if (raw.length >= 2) $('carAdd').innerHTML = `<p>${hit.length ? '찾는 차가 위에 없나요?' : '웹에서 치수를 찾아 바로 추가할 수 있어요.'} ${canFind(raw) ? `${Connect.note({ car: raw })} 1~2분 걸릴 수 있어요.</p><button type="button" class="primary" id="carFind">‘${esc(raw)}’ 찾아서 추가</button><button type="button" id="carOther">쓰던 AI로 찾기</button>` : '쓰던 AI에 물어보고 답을 붙여 넣으면 추가됩니다.</p><button type="button" class="primary" id="carOther">쓰던 AI로 찾기</button>'}${issueLink(raw)}<label class="full">차급 평균으로 추가<select id="carType"><option value="">차급 고르기</option>${Object.entries(CarModel.BODY).map(([k, b]) => `<option value="${k}">${b.label}</option>`).join('')}</select></label><button type="button" id="carAvg">이 차급으로 추가</button><div id="carMsg" role="status"></div>`;
}
const canFind = name => Connect.on({ car: name }) || !!(window.claude && claude.use);
const issueLink = name => `<a class="ask-issue" href="${esc(Finder.carIssue(name))}" target="_blank" rel="noopener">깃허브에 추가 요청하기<small>깃허브 계정이 필요해요</small></a>`;
async function addCar(r, searching) {
  const c = r.rec, twin = cars.find(x => x.id === c.id); if (twin && twin.origin !== 'auto') c.id += '-' + Date.now().toString(36).slice(-4);
  cars = cars.filter(x => x.id !== c.id); cars.unshift(c); added = [c, ...added.filter(x => x.id !== c.id)]; store.set('cars', added);
  pickCar(c.id, searching);
  if (r.save) Finder.save(r).then(ok => { if (ok) { c.saved = true; store.set('cars', added); if (st.car === c.id) carUI(); } }, () => {}); // 등록은 결과와 상관없어 실패해도 알리지 않는다
  if (db) try { await db.doc('vehicles/' + c.id).set({ json: JSON.stringify(c) }); } catch (e) {}
}
function manual(box, prompt, done, msg) { // 다른 AI에 물어보고 답 붙여 넣기
  box.innerHTML = `<div class="paste">${msg ? `<p>${esc(msg)}</p>` : ''}<p>1. 쓰던 AI(ChatGPT, Claude 등)에 요청문을 보내세요.</p><button type="button">요청문 복사</button><p>2. 받은 답을 여기에 붙여 넣으세요.</p><textarea aria-label="AI가 준 답" placeholder="AI가 준 답"></textarea><button type="button" class="primary">이 답 쓰기</button><p role="status"></p></div>`;
  const [a, b] = box.querySelectorAll('button'), t = box.querySelector('textarea'), m = box.firstElementChild.lastElementChild;
  a.onclick = async () => { try { await navigator.clipboard.writeText(prompt); a.textContent = '복사했어요'; } catch (e) { t.value = prompt; t.select(); m.textContent = '복사가 막혀 있어 아래 칸에 요청문을 넣었어요. 직접 복사하세요.'; } };
  b.onclick = () => { try { done(t.value); } catch (e) { m.textContent = e.message; } };
}
async function find(btn, box, prompt, done, job, paste) {
  btn.disabled = true; box.innerHTML = '<p>웹에서 치수를 찾고 있어요. 이 화면을 열어 두세요.</p>';
  try { done(await Finder.ask(prompt, undefined, job)); } catch (e) { e.manual ? manual(box, paste, done, e.message) : box.innerHTML = `<p>${esc(e.message)}</p>`; }
  btn.disabled = false;
}
// 찾은 차가 목록에 있으면 그 기록을 쓴다. 치수 자료가 없던 세대면 찾은 값을 새로 넣는다
function carDone(t, searching) {
  const r = Finder.toCar(t), twin = CarPicker.twin(cars.filter(c => !['auto', 'user'].includes(c.origin)), r.rec);
  log('car_find', { q: label(r.rec), result: r.empty && !(twin && twin.origin !== 'average') ? 'nodims' : 'found' });
  if (twin && (twin.origin !== 'average' || r.empty)) return pickCar(twin.id, searching === true);
  if (r.empty) throw Object.assign(new Error('어떤 차인지는 알았지만 출처가 있는 트렁크 치수를 찾지 못했어요.'), { rec: r.rec });
  addCar(r, searching === true);
}
// 차를 못 찾았을 때: 까닭, 차급 평균으로 넣기, 깃허브에 요청하기(차 목록에는 바로 위에 이미 있다), 쓰던 AI에 물어보기
function carLost(box, name, done, e) {
  const c = e.rec, full = c && [label(c), years(c.generation)].filter(Boolean).join(' '); if (!c) log('car_find', { q: name, result: e.code || 'none' });
  box.innerHTML = `<p>${esc(e.message)}</p>${c ? `<button type="button" class="primary" data-avg>${esc(full)}, ${CarModel.BODY[c.bodyType].label} 평균으로 추가</button>` : ''}${box.id === 'carMsg' ? '' : issueLink(full || name)}<div></div>`;
  if (c) box.querySelector('[data-avg]').onclick = () => done(null, c);
  manual(box.lastElementChild, Finder.carPaste(full || name), done, '쓰던 AI에 물어볼 수도 있어요.'); box.scrollIntoView({ block: 'nearest' });
}
async function findCar(name, box, done, on) { // on: 기다리는 사이 다른 차를 고르거나 다시 찾기 시작했으면 늦게 온 답은 버린다
  try { const t = await Finder.ask(Finder.carPrompt(name), undefined, { car: name }); if (on()) done(t); } catch (e) { if (on()) carLost(box, name, done, e); }
}

// ---- 이름으로 찾기: 목록에 있으면 바로, 없으면 AI가 정확한 모델을 찾는다
let asked = 0;
const recent = f => Date.now() - f.at < 7 * 864e5; // AI가 잘못 찾은 값이 계속 남지 않도록 일주일이 지나면 다시 찾는다. at이 없으면 날짜를 남기기 전에 저장한 것이다
function keepFurniture(item) { // AI가 찾은 가구를 이 기기와 계정에 보관한다
  const f = { ...item, at: item.at || Date.now() }; // 저장된 가구를 다시 고를 때는 처음 찾은 날짜를 지킨다
  furniture = [...furniture.filter(x => x.id !== f.id || x.source !== 'auto'), f]; store.set('furniture', [f, ...store.get('furniture', []).filter(x => x.id !== f.id)].slice(0, 60));
  if (db) db.doc('furniture/' + f.id).set({ json: JSON.stringify(f) }).catch(() => {});
}
const ready = () => { $('go').disabled = false; $('go').textContent = '찾기'; }, busy = () => { $('go').disabled = true; $('go').textContent = '찾는 중'; };
const noRead = new Set(); // 읽어 봐도 가구를 알 수 없던 판매 글. 이름을 더 적어 다시 찾으면 적은 이름으로 찾는다
// 중고 거래 글의 주소를 넣었을 때. 글의 제목과 크기를 알아내 lookup에 넘긴다
async function readDeal(deal, url, q, full) {
  const h = hunt = { s: 'wait', q: deal.site + ' 글', full, deal: true, list: [], job: { q, url }, paste: Finder.furnPaste(q || '아래 주소의 제품', [url]), prompt: '' }, me = asked; editFurn(false); run(true);
  let o = { title: deal.title, size: null }, why = `${deal.site} 글은 사이트에서 읽을 수 없어요.`;
  if (deal.read && Connect.on(h.job)) try { o = JSON.parse(await Finder.ask('', undefined, { url: deal.read })).listing || o; } catch (e) { why = e.code === 'wait' ? e.message : `${deal.site} 글을 읽지 못했어요.`; }
  if (hunt !== h || me !== asked) return;
  if (!o.size && Market.vague(o.title)) { noRead.add(url); return lose(h, 'none', o.title ? `글 제목이 "${o.title}"뿐이고 크기를 찾지 못했어요. 판매자에게 모델명이나 크기를 물어봐 주세요.` : why + ' 글의 제목이나 크기를 적어 주세요.'); }
  hunt = null; lookup(full, 'furn', false, { ...o, site: deal.site });
}
// text: 적은 글, k: 글을 적은 칸(car, furn), skip: 저장된 가구 가운데 없다고 해서 새로 조사할 때, seen: 중고 거래 글에서 읽은 { title, size, site }
async function lookup(text, k, skip, seen) {
  const full = text.trim(), links = Connect.links(full), urls = links.filter(u => !Market.of(u)), q = links.reduce((s, u) => s.replace(u, ' '), full).trim(), box = $('qMsg'), me = ++asked, tell = (b, t) => { if (k === 'furn') editFurn(true, full, `${b} ${t}`.trim()); else { box.innerHTML = `<p><b>${esc(b)}</b> ${esc(t)}</p>`; $('q').focus(); } }; if (cars.length) ready();
  if (!full) return tell(k === 'car' ? '차 이름을 적어 주세요.' : '가구 이름을 적어 주세요.', k === 'car' ? '예: 쏘렌토' : '');
  if (!cars.length) return tell('차 자료를 아직 불러오지 못했어요.', '잠시 뒤에도 그대로면 새로고침해 주세요.');
  let r = Finder.split(q, cars, furniture); const url = links.find(u => Market.of(u)), deal = url && !seen && !skip && !r.furn && !r.dims && Market.of(url);
  if (deal && !noRead.has(url) && (deal.read || deal.title || !Market.clean(r.name))) { if (r.cars.length === 1) pickCar(r.cars[0].id, true); panel(); return readDeal(deal, url, q, full); }
  if (url) k = 'furn'; // 차를 적는 칸에 넣어도 판매 글은 가구다
  if (seen) { const f = Finder.split(seen.title + (seen.size ? ` ${seen.size.join('x')}mm` : ''), [], furniture), car = !r.cars.length && /\S에$/.test(q) ? q : ''; r = { ...f, cars: r.cars, rest: car, name: [car, f.name].filter(Boolean).join(' ') }; }
  const need = { car: !r.cars.length && !!(r.rest || both(r.name) || (k === 'car' && !r.furn && r.name)) && !(r.dims && !r.rest.replace(/[\dx.\s]|mm|cm/g, '')), furn: !r.furn && !r.dims && (urls.length > 0 || (!!(r.rest || r.name) && (k === 'furn' || !r.cars.length || both(q)))) };
  if (need.car && need.furn && !both(r.name)) need[k === 'car' ? 'furn' : 'car'] = false; // 둘 다 모르는 이름이고 "무엇에 무엇" 꼴이 아니면 글을 적은 칸의 것으로 본다
  if (skip) need.car = false;
  if (r.dims && r.dims.some(x => x < 10 || x > 4000)) return tell('가구 크기를 다시 봐 주세요.', '한 변은 1cm에서 400cm 사이여야 해요. 예: 80x48x123');
  // 이름이 모자라 하나로 정하지 못했어도, 적은 말이 모두 맞는 가구가 저장돼 있으면 그 가운데서 고르게 한다
  const tail = need.car ? r.name.replace(/^.*?\S에\s+/, '') : r.name, words = tail.split(/\s+/).filter(norm).map(w => w.length > 2 ? w.replace(/[을를이가]$/, '') : w); // "포터에 말름"처럼 차를 모르면 뒤쪽만 가구로 본다
  const near = need.furn && !skip && !urls.length && words.some(w => norm(w).length > 1) ? furniture.filter(f => among(words.join(' '), itemNames(f))) : [];
  if (!r.cars.length && !r.furn && !r.dims && !need.car && !need.furn) return tell('이름을 알아보지 못했어요.', '조금 더 적어 주세요.');
  if (near.length > 5) { if (r.cars.length === 1) pickCar(r.cars[0].id, true); panel(); return editFurn(true, r.cars.length > 1 ? full : tail, '비슷한 제품이 많아요. 제품 이름이나 크기를 더 적어 주세요.'); }
  if (near.length && tail === r.name) need.car = false;
  box.innerHTML = ''; seeking = { car: need.car };
  const line = (html, cls) => { const e = document.createElement('div'); e.className = cls || ''; e.innerHTML = html; box.append(e); return e; };
  let hold = true; // 차와 가구를 모두 처리할 때까지 판을 닫지 않는다
  const arrive = () => { if (hold || me !== asked || box.querySelector('.ask,.wait,.fail,.old')) return; $('q').value = ''; panel(); scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); if (!st.car && !(hunt && hunt.s === 'pick')) panel('car', true); else if (!st.parts.length && !hunt) editFurn(true, ''); };
  const useCars = list => { if (list.length === 1) { pickCar(list[0].id, true); arrive(); return; } const e = line('<p><b>어느 세대인가요?</b></p>' + list.map((c, i) => `<button type="button" data-i="${i}">${esc(label(c))} ${esc(years(c.generation))}</button>`).join(''), 'ask'); e.dataset.k = 'car'; e.onclick = ev => { const b = ev.target.closest('[data-i]'); if (!b) return; pickCar(list[+b.dataset.i].id, true); e.remove(); arrive(); }; panel('car', true); };
  if (r.furn) setFurniture(r.furn);
  if (r.dims) setFurniture({ ...(seen && { market: seen.site }), name: seen ? seen.title.replace(/[\d.]+\s*[x×*]\s*[\d.]+(\s*[x×*]\s*[\d.]+)?\s*(mm|cm)?/gi, '').trim().slice(0, 40) || '직접 넣은 가구' : need.car ? '직접 넣은 가구' : r.rest.replace(/[\d.]+x[\d.]+x[\d.]+\s*(mm|cm)?/, '').trim().slice(0, 40) || '직접 넣은 가구', source: 'user', parts: [{ name: '', w: r.dims[0], d: r.dims[1], h: r.dims[2] }] });
  if (need.furn) {
    hunt = { s: 'pick', q: tail, ...(seen && { sold: seen.site }), full: [tail, ...urls].filter(Boolean).join(' '), list: near, job: { q: tail, url: urls[0] }, paste: Finder.furnPaste(tail || '아래 주소의 제품', urls), prompt: Finder.askPrompt(tail || '아래 주소의 제품', { furn: true }, cars) + (urls.length ? '\n\n가구의 제품 페이지: ' + urls.join(' ') : '') };
    editFurn(false); if (near.length) run(true); else seek(hunt);
  }
  if (r.cars.length) useCars(r.cars);
  hold = false; if (!need.car) return arrive();
  // 저장된 차가 아니면 어느 차인지 먼저 알아보고, 없는 차면 치수까지 찾아 추가한다
  const name = need.furn || r.furn || r.dims ? (r.name.match(/^(.*?\S)에\s/) || [0, r.furn || r.dims ? r.rest : q])[1] : q, on = () => me === asked;
  const w = line(`<p>${esc(name)}의 트렁크 치수를 찾고 있어요. ${Connect.note({ car: name })} 1~2분 걸릴 수 있어요. 화면을 열어 두세요.</p>`, 'wait'); $('q').value = name; panel('car', true);
  const done = (t, c) => { if (c) addCar({ rec: c }, true); else carDone(t, true); w.remove(); arrive(); }, lost = e => { w.className = 'old'; carLost(w, name, done, e); };
  if (!canFind(name)) return lost(new Error('저장된 차에서 찾지 못했어요. 이름을 더 적거나 다른 방법을 골라 주세요.'));
  busy(); try { const t = await Finder.ask(Finder.carPrompt(name), undefined, { car: name }); if (on()) done(t); } catch (e) { if (on()) lost(e); }
  if (on()) ready();
}
async function exportJson(o, kind) {
  const text = JSON.stringify(o, null, 2) + '\n', box = $('expMsg'); box.innerHTML = '';
  const dl = window.claude && claude.use ? await Promise.race([claude.use('downloads'), new Promise(r => setTimeout(r, 4000, null))]) : null;
  if (dl) try { await dl.save({ filename: o.id + '.json', data: text }); box.innerHTML = `<p>${kind} 파일로 저장했어요.</p>`; return; } catch (e) {}
  box.innerHTML = `<p>아래 내용을 ${esc(o.id)}.json 파일로 저장하세요.</p><textarea readonly aria-label="내보낸 데이터"></textarea>`; box.querySelector('textarea').value = text;
}

// ---- 공유와 처음부터. 차와 가구를 주소의 # 뒤에 적어, 그 내용이 서버로 가지 않게 한다
const filledAll = () => chosen() && st.parts.every(filled);
function barUI() { $('again').hidden = !st.car && !st.parts.length && !hunt; $('share').hidden = !!hunt || !filledAll() || ['user', 'auto'].includes(rec().origin); $('shared').textContent = ''; }
function link() {
  const f = st.furn || {}, q = new URLSearchParams({ car: st.car }), known = furniture.find(x => x.id === f.id && !x.at);
  if (known && !f.edited) q.set('item', f.id); else { q.set('size', st.parts.map(p => [p.w, p.d, p.h].join('x')).join(',')); q.set('name', furnName().slice(0, 40)); }
  if (st.upright) q.set('upright', 1); if (st.soft) q.set('soft', st.soft); if (st.pick && st.mode) q.set('seat', st.mode);
  return { url: location.href.split('#')[0] + '#' + q, loss: !!own[st.car] || (!!st.apart && !(known && known.apart && JSON.stringify(known.apart) === JSON.stringify(st.apart))) };
}
function fromLink() { // 주소에 적힌 차와 가구. 알아볼 수 없으면 null
  const q = new URLSearchParams(location.hash.slice(1)), id = q.get('car'); if (!id || !cars.some(c => c.id === id)) return null;
  const known = furniture.find(f => f.id === q.get('item')), size = (q.get('size') || '').split(',').slice(0, 8).map(s => s.split('x').map(Number)), good = size.every(s => s.length === 3 && s.every(n => n >= 10 && n <= 4000));
  const f = known || (good && { name: (q.get('name') || '').trim().slice(0, 40) || '직접 넣은 가구', source: 'user', parts: size.map(([w, d, h], i) => ({ name: size.length > 1 ? '부품 ' + (i + 1) : '', w, d, h })) }); if (!f) return null;
  const soft = Number(q.get('soft')), seat = q.get('seat'); return { id, f, upright: q.has('upright'), soft: soft > 0 && soft <= 200 ? soft : 0, seat: ['up', 'folded'].includes(seat) ? seat : '' };
}
function openLink() {
  const x = cars.length && fromLink(); if (!x) return false;
  panel(); asked++; $('qMsg').innerHTML = ''; ready(); st.car = x.id; setFurniture(x.f); Object.assign(st, { upright: x.upright, soft: x.soft, mode: x.seat, pick: !!x.seat }); fillForm(); carUI(); run(true);
  history.replaceState(null, '', location.pathname + location.search); return true; // 다른 차를 고른 뒤에 옛 주소가 남지 않게 지운다
}
addEventListener('hashchange', openLink);
$('share').onclick = async () => {
  const { url, loss } = link(), note = loss ? ' 직접 잰 차 치수와 고친 분해 부품은 주소에 담기지 않아요.' : '', tell = t => { $('shared').textContent = t + note; };
  if (navigator.share && matchMedia('(pointer:coarse)').matches) try { await navigator.share({ title: SERVICE, url }); if (note) tell(''); return; } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); tell('주소를 복사했어요.'); } catch (e) { $('shared').innerHTML = `<label>이 주소를 복사하세요.${note}<input readonly></label>`; const i = $('shared').querySelector('input'); i.value = url; i.select(); }
};
$('again').onclick = () => {
  if (filledAll()) { save(); last = structuredClone(st); } hunt = undo = null; asked++; $('qMsg').innerHTML = $('apartMsg').innerHTML = ''; seeking = {}; ready();
  Object.assign(st, { car: '', parts: [], part: 0, upright: false, soft: 0, mode: '', opt: '', furn: null, form: 'whole', apart: null, pick: false, pickForm: false, pickPart: false });
  $('q').value = $('furnQ').value = ''; $('furnGo').disabled = false; editFurn(false); fillForm(); carUI(); run(true); up(); $('carBtn').focus({ preventScroll: true });
};

// ---- 이벤트
$('brand').textContent = SERVICE;
function submitCarSearch() {
  const q = $('q').value.trim(); if (q && !both(q)) { const hit = cars.filter(c => CarPicker.matches(c, q)); if (hit.length === 1) return pickCar(hit[0].id); if (hit.length > 1) { listCars(); $('carListTitle').focus(); return; } }
  lookup(q, 'car');
}
$('form').addEventListener('submit', e => { e.preventDefault(); if (kind === 'car') submitCarSearch(); });
$('q').oninput = () => { if (!$('q').value.trim()) carMaker = carModel = null; listCars(); if (cars.length && $('go').disabled) ready(); }; // 찾는 동안 글을 고치면 새로 찾을 수 있다
$('q').onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); submitCarSearch(); } };
$('carBtn').onclick = () => panel('car', true); $('furnBtn').onclick = () => editFurn(true, hunt ? hunt.full : plain(furnName()).replace(/^직접 넣은 가구$/, ''));
$('furnForm').addEventListener('submit', e => { e.preventDefault(); $('furnQ').blur(); lookup($('furnQ').value, 'furn'); }); // 먼저 blur해 휴대폰 자판을 내린다
$('furnQ').onfocus = () => { $('furnHelp').hidden = false; };
$('furnQ').onkeydown = e => { if (e.key === 'Escape' && !$('furnKeep').hidden) { editFurn(false); $('furnBtn').focus(); } };
$('furnKeep').onclick = () => { editFurn(false); $('furnBtn').focus({ preventScroll: true }); };
$('furnDims').onclick = () => sizeFurn($('furnQ').value); $('furnFix').onclick = () => { editFurn(false); panel('furn', true); };
$('choose').onclick = e => { const b = e.target.closest('[data-i]'), h = hunt; if (!b || !h) return; const f = h.list[+b.dataset.i]; editFurn(false); if (f) { takeFurn(f); up(); $('tell').focus({ preventScroll: true }); } else if (h.found) editFurn(true, h.full); else seek(h); };
$('close').onclick = () => panel(); let outside = false; const out = e => { const r = $('sheet').getBoundingClientRect(); return e.target === $('sheet') && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom); };
$('sheet').onpointerdown = e => { outside = out(e); }; $('sheet').onclick = e => { if (outside && out(e)) panel(); };
$('sheet').onclose = () => { for (const e of document.querySelectorAll('#qMsg>.old,#qMsg>.fail,#apartMsg>.old')) e.remove(); pend(); release();
  if (lost()) { const b = $(kind + 'Btn'); (seen(b) ? b : $('carBtn')).focus({ preventScroll: true }); }
  const t = $('live').textContent; $('live').textContent = ''; setTimeout(() => { if (!$('live').textContent) $('live').textContent = t; }, 150); // 판이 열린 동안 바뀐 결과는 낭독되지 않아 닫은 뒤에 다시 읽어 준다
}; // 읽고 닫은 안내는 남기지 않는다
$('pending').onclick = e => { const k = e.currentTarget.dataset.k; panel(k, true); };
for (const id of ['qMsg', 'apartMsg']) new MutationObserver(pend).observe($(id), { childList: true, subtree: true, attributes: true });
document.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const x = ($('sheet').contains(b) ? $(kind + 'Btn') : b).getBoundingClientRect(); spot0 = [x.left + x.width / 2, x.top + x.height / 2]; }, true);
const seen = x => !!x && x.getClientRects().length > 0 && !x.disabled, lost = () => { const a = document.activeElement; return !a || a === document.body || !seen(a); };
// 누른 단추가 다시 만들어지거나 사라져 초점을 잃으면 같은 단추로, 없으면 가까운 자리로 돌려준다
document.addEventListener('click', e => {
  const b = e.target.closest('button'), typed = b && b.id === 'furnGo'; if (!b || !(typed || document.activeElement === b)) return;
  const box = b.closest('[id]:not(button)'), fold = b.closest('details'), sheet = $('sheet').contains(b), key = Object.entries(b.dataset).map(([k, v]) => `[data-${k}="${CSS.escape(v)}"]`).join('');
  setTimeout(() => {
    if (!lost()) return;
    const to = [typed && $('furnBtn'), b, key && box && box.querySelector('button' + key), fold && fold.querySelector('summary'), sheet && $('sheet'), $('tell')].find(seen); if (to) to.focus({ preventScroll: true });
  }, 50);
}, true);
const flip = () => { if (!forms) return run(true); st.mode = st.mode === 'up' ? 'folded' : 'up'; st.pick = true; st.opt = ''; save(); draw(); if (scrollY > 200) scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); };
$('seatBtn').onclick = flip;
$('formBtn').onclick = () => { if (!forms || !forms.apart) return run(true); const had = $('formWrap').contains(document.activeElement); st.form = st.form === 'apart' ? 'whole' : 'apart'; st.pickForm = true; st.pickPart = false; st.part = 0; st.opt = ''; draw(true); fillForm(); save(); if (had && $('formWrap').hidden) $('seatBtn').focus(); };
$('do').onclick = e => {
  const b = e.target.closest('[data-a]'); if (!b) return; const [a, k] = b.dataset.a.split(':');
  if (a === 'retry') location.reload(); if (a === 'seat') { flip(); $('seatBtn').focus({ preventScroll: true }); } if (a === 'car') panel('car', true); if (a === 'apart') { if (forms && forms.apart) $('formBtn').click(); else return lookupApart(b); if (!$('formWrap').hidden) $('formBtn').focus({ preventScroll: true }); }
  if (a === 'measure') { const b = $('fix').querySelector('button'); if ($('measure').hidden) b.click(); $('mIn').focus({ preventScroll: true }); $('measure').scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); }
  if (a === 'dims') { panel('furn', true); $('inW').focus(); }
  if (a === 'undo') { editFurn(false); const car = st.car; resume({ ...undo, car }); undo = null; fillForm(); carUI(); run(true); up(); $('tell').focus({ preventScroll: true }); }
  if (a === 'quit') { editFurn(false); leave(); up(); if (st.parts.length) $('tell').focus({ preventScroll: true }); else editFurn(true, ''); } if (a === 'rename') editFurn(true, hunt.full); if (a === 'size') sizeFurn(hunt.q); if (a === 'again') seek(hunt);
  if (a === 'other') { const h = hunt; $('qMsg').innerHTML = '<div class="old"></div>'; manual($('qMsg').firstChild, h.paste, t => { Finder.toAnswer(t, { furn: true }, cars); if (hunt === h) answer(h, t); panel(); }); panel('furn', true); }
  if (a === 'last') { resume(last); fillForm(); carUI(); run(true); $('carBtn').focus({ preventScroll: true }); }
  if (a === 'sample') { const f = furniture.find(x => x.id === SAMPLE.item) || furniture[0]; st.car = SAMPLE.car; carUI(); setFurniture(f); $('furnBtn').focus({ preventScroll: true }); }
};
$('fix').onclick = e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k, m = $('measure'), d = dimsOf()[k], on = m.hidden || m.dataset.k !== k; m.hidden = !on; b.setAttribute('aria-expanded', on); if (!on) return; m.dataset.k = k; $('mName').textContent = d[0]; $('mHelp').textContent = d[3] + '을 줄자로 재요.'; $('mErr').textContent = ''; $('mIn').value = vehicle().dims[k].value / 10; $('mIn').focus({ preventScroll: true }); $('mIn').select(); m.scrollIntoView({ block: 'nearest' }); };
const measureTo = (k, text) => { const x = Math.round(parseFloat(text) * 10), d = dimsOf()[k], id = rec().id; if (!(x >= d[1] && x <= d[2])) return false; own[id] = { ...own[id], [k]: { value: x, tol: 5, source: 'user' } }; store.set('own', own); log('measure', { car: id, dim: k, value: x }); carUI(); run(true); return true; };
$('measure').addEventListener('submit', e => { e.preventDefault(); const k = $('measure').dataset.k, d = dimsOf()[k]; if (measureTo(k, $('mIn').value)) $('tell').focus(); else $('mErr').textContent = `${cm(d[1])}cm에서 ${cm(d[2])}cm 사이로 적어 주세요.`; });
$('cuts').onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; const i = +b.dataset.i, c = steps[i]; if (c.seat) return flip(); if (c.o) { if (i !== step) { st.opt = c.o.axes.join(''); save(); draw(); $('cuts').querySelectorAll('button')[step].focus({ preventScroll: true }); } } else go(i); const y = $('view').getBoundingClientRect(); if (y.top < 0) $('view').scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' }); };
$('carList').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.id) return pickCar(b.dataset.id);
  if (b.dataset.maker !== undefined) { carMaker = b.dataset.maker; carModel = null; }
  if (b.dataset.model !== undefined) carModel = b.dataset.model;
  listCars(); $('carListTitle').focus();
};
$('carTrail').onclick = e => { const b = e.target.closest('[data-step]'); if (!b) return; if (b.dataset.step === '0') carMaker = null; carModel = null; listCars(); $('carListTitle').focus(); };
$('carClear').onclick = () => { $('q').value = ''; carMaker = carModel = null; listCars(); $('q').focus(); };
$('carAdd').addEventListener('click', e => { const q = $('q').value.trim(); const box = $('carMsg'), done = (t, c) => c ? addCar({ rec: c }) : carDone(t);
  if (e.target.id === 'carOther') manual(box, Finder.carPaste(q), done);
  if (e.target.id === 'carFind') { const b = e.target, was = st.car; b.disabled = true; box.innerHTML = '<p>웹에서 트렁크 치수를 찾고 있어요. 이 화면을 열어 두세요.</p>'; box.scrollIntoView({ block: 'nearest' }); findCar(q, box, done, () => box.isConnected && st.car === was).then(() => { b.disabled = false; }); } });
$('carAdd').addEventListener('click', e => { if (e.target.id !== 'carAvg') return; const type = $('carType').value; if (!type) { $('carMsg').innerHTML = '<p>차급을 먼저 골라 주세요.</p>'; $('carType').focus(); return; } addCar({ rec: { id: 'car-' + Date.now().toString(36), maker: '', model: $('q').value.trim().slice(0, 40), generation: '', bodyType: type, foldType: 'full', aliases: [], origin: 'user', dims: {} } }); }); // 고르자마자 넣으면 화살표 키로 차급을 넘겨 볼 수 없다
for (const [id, k] of [['inW', 'w'], ['inD', 'd'], ['inH', 'h']]) $(id).oninput = e => { if (st.part < 0) return; list()[st.part][k] = Math.round(parseFloat(e.target.value) * 10) || 0; edited(k); };
$('inName').oninput = e => { if (st.form !== 'apart' || st.part < 0) return; list()[st.part].name = e.target.value.slice(0, 20); furnUI(); save(); };
$('inName').onchange = () => fillForm();
$('inCount').oninput = e => { if (st.form !== 'apart' || st.part < 0) return; const n = Math.max(1, Math.min(20, Math.round(+e.target.value) || 1)), p = list()[st.part]; if (n > 1) p.count = n; else delete p.count; edited(); };
$('upright').onchange = e => { st.upright = e.target.checked; st.opt = ''; st.pick = false; run(true); };
$('soft').oninput = e => { st.soft = Math.max(0, Math.round(parseFloat(e.target.value) * 10) || 0); run(); };
$('partAdd').onclick = () => { if (!st.apart) st.apart = { source: 'user', parts: [] }; if (st.apart.parts.length >= 12) return; st.form = 'apart'; st.apart.parts.push({ name: '', w: 0, d: 0, h: 0, source: 'user' }); st.part = st.apart.parts.length - 1; st.opt = ''; st.pickForm = st.pickPart = true; fillForm(); $('inName').focus(); run(true); };
$('partDel').onclick = () => { const L = list(); if (st.part < 0) return; L.splice(st.part, 1); st.part = 0; st.opt = ''; if (st.form === 'apart' && !L.length) { if (st.apart.source === 'user') st.apart = null; st.form = 'whole'; } st.pickPart = false; fillForm(); run(true); };
$('partTabs').onclick = $('partPick').onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; st.part = +b.dataset.p; st.pickPart = true; st.opt = ''; if (forms) draw(); fillForm(); save(); };
$('partOk').onclick = () => { if (st.part < 0 || !list().every(filled)) return; sure(list()[st.part]); fillForm(); run(true); };
$('form').addEventListener('click', e => { if (e.target.closest('[data-sure]') && st.apart) { st.apart.source = 'user'; delete st.apart.url; furnUI(); run(true); return; } const b = e.target.closest('[data-apart]'); if (b) lookupApart(b); });
$('ways').onclick = e => { if (e.target.closest('[data-form]')) { scrollTo(0, 0); $('formBtn').click(); return; } const b = e.target.closest('[data-o]'); if (b) { st.opt = b.dataset.o; save(); draw(); scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); } };
$('dimRows').onchange = e => setTimeout(() => { // 탭으로 다음 칸에 옮겨 간 뒤에 줄을 다시 만들어야 초점이 남는다. 넣을 수 없는 값이면 쓰던 값으로 되돌리고 까닭을 알린다
  const k = e.target.dataset.k, typed = e.target.value; if (!k || measureTo(k, typed)) return;
  const d = dimsOf()[k], row = e.target.closest('.d'), m = row.querySelector('[role=alert]') || document.createElement('small'); e.target.value = vehicle().dims[k].value / 10;
  m.className = 'est'; m.setAttribute('role', 'alert'); if (!m.isConnected) row.append(m); m.textContent = `${typed ? `${typed}cm는 넣을 수 없어요. ` : ''}${cm(d[1])}cm에서 ${cm(d[2])}cm 사이로 적어 주세요.`;
});
$('dimReset').onclick = () => { delete own[rec().id]; store.set('own', own); carUI(); run(true); };
$('carExport').onclick = () => { const c = rec(), { origin, ...x } = c; exportJson({ ...x, dims: { ...c.dims, ...own[c.id] } }, '차'); };
const solid = a => a && [a, ...a.parts].every(x => ['official', 'measured'].includes(x.source)); // 추정이나 직접 넣은 분해 정보는 내보내지 않는다
$('furnExport').onclick = () => { const f = st.furn || {}; exportJson({ id: f.id || 'item-' + Date.now().toString(36), name: f.name || '가구', ...Object.fromEntries(['brand', 'model', 'aliases', 'url'].filter(k => f[k] && f[k].length).map(k => [k, f[k]])), source: f.edited ? 'user' : f.source || 'user', keepUpright: st.upright, ...(solid(st.apart) ? { detachable: true, apart: st.apart } : { detachable: false }), parts: st.parts, ...(f.shape && { shape: f.shape }) }, '가구'); };
$('cams').innerHTML = [['iso', '비스듬히'], ['rear', '뒤쪽'], ['car', '차 전체'], ['side', '옆'], ['top', '위']].map(([k, n]) => `<button type="button" data-c="${k}" aria-pressed="${k === 'iso'}">${n}</button>`).join('');
const paints = on => { $('paints').hidden = !on; $('paintBtn').setAttribute('aria-expanded', on); if (on) $('paints').scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); };
$('paintBtn').onclick = () => paints($('paints').hidden);
$('scene').onkeydown = e => { if (e.key === 'Escape' && !$('paints').hidden) { paints(false); $('paintBtn').focus(); } };
document.addEventListener('pointerdown', e => { if (!$('paints').hidden && matchMedia('(min-width:1080px)').matches && !e.target.closest('#paints,#paintBtn,#view,#cams,#zoom')) paints(false); }); // 컴퓨터에서는 순서 그림 위에 떠 있으므로 바깥을 누르면 닫는다
$('carColors').onclick = e => { const b = e.target.closest('[data-c]'); if (b && CarColors.pick(st.car, b.dataset.c)) { paintUI(paleNow); clearTimeout(shotTimer); shotTimer = setTimeout(() => { if (reshoot) reshoot(); }, 80); } }; // 차 색을 먼저 바꾸고 작은 그림은 뒤이어 바꾼다
let shotTimer = 0;
$('zoom').onclick = e => { const b = e.target.closest('[data-z]'); if (b && view) view.zoom(+b.dataset.z); };
$('cams').onclick = e => { const b = e.target.closest('button'); if (!b || !view) return; press2(b.dataset.c); if (!calm && !playing) view.blend(500); view.camera(b.dataset.c); };

async function openDb() { // 추가한 차를 다른 기기에서도 쓰도록 보관
  if (!(window.claude && claude.use)) return; const d = await claude.use('db'); if (!d) return; db = d;
  const s = await d.collection('vehicles').get(); let n = 0;
  for (const x of s.docs) try { const c = JSON.parse(x.data().json); if (!CarModel.check(c).filter(m => m !== '제조사와 모델 필요').length && !cars.some(y => y.id === c.id)) { cars.unshift(c); n++; } } catch (e) {}
  if (n && $('sheet').open && kind === 'car') listCars();
  for (const x of (await d.collection('furniture').get()).docs) try { const g = JSON.parse(x.data().json), f = g.detachable && !g.apart ? { ...g, detachable: false } : g; if (recent(f) && !CarModel.checkFurniture(f).length && !furniture.some(y => y.id === f.id)) furniture.push(f); } catch (e) {}
}
function resume(prev) { // 저장한 차와 가구를 되살린다. 그사이 목록에서 빠진 차는 비운다
  Object.assign(st, prev); if (!cars.some(c => c.id === st.car)) st.car = '';
  if (!prev.apart && st.furn) { const f = furniture.find(x => x.id === st.furn.id); st.apart = f && f.apart ? JSON.parse(JSON.stringify(f.apart)) : null; }
  if (st.apart) st.apart.parts = st.apart.parts.filter(filled); if (st.form === 'apart' && !(st.apart && st.apart.parts.length)) st.form = 'whole'; if (!(st.part >= 0 && list()[st.part])) st.part = 0;
}
async function start(old) {
  try { [cars, furniture] = await Promise.all(['vehicles', 'furniture'].map(n => fetch('data/' + n + '.json').then(r => { if (!r.ok) throw 0; return r.json(); }))); } catch (e) { say('', '', '차 자료를 불러오지 못했어요.', '인터넷 연결을 확인하고 다시 불러와 주세요.'); act([['다시 불러오기', 'retry']]); return; }
  for (const id of ['go', 'carBtn', 'furnGo']) $(id).disabled = false;
  cars = CarYears.apply(cars);
  cars.sort(CarSales.compare); cars = [...added.filter(c => !cars.some(x => x.id === c.id)), ...cars];
  const legacy = f => f && f.detachable && !f.apart ? { ...f, detachable: false } : f; // 분해 정보가 생기기 전에 저장한 가구
  furniture.push(...store.get('furniture', []).map(legacy).filter(f => recent(f) && !CarModel.checkFurniture(f).length && !furniture.some(x => x.id === f.id)));
  const good = p => p && p.v === 2 && !p.demo && Array.isArray(p.parts) && (p.parts.length || p.car) ? p : null, prev = good(store.get('state2', null));
  if (good(old)) resume(old); else if (prev && prev.parts.length && prev.parts.every(filled) && cars.some(c => c.id === prev.car)) last = prev; // 열 때는 늘 아무것도 고르지 않은 화면이다
  if (held()) history.replaceState(null, ''); // 판을 연 채 새로고침한 경우
  if (!openLink()) { fillForm(); carUI(); run(true); } if (!(navigator.connection && navigator.connection.saveData)) (window.requestIdleCallback || (f => setTimeout(f, 800)))(() => load3d(), { timeout: 3000 }); /* 차를 고르는 동안 3D 코드를 미리 받는다 */ openDb().catch(() => {});
}
const hot = window.claude && claude.hot; if (hot && hot.snapshot) hot.snapshot(() => st);
hot && hot.ready ? hot.ready(start) : start(hot && hot.data);
}
