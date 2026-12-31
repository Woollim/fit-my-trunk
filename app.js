{
const SERVICE = '내차에실릴까';
const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const cm = v => (Math.round(v) / 10).toLocaleString('ko', { maximumFractionDigits: 1 });
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('fit.' + k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('fit.' + k, JSON.stringify(v)); } catch (e) {} } };
const STATUS = { ok: '들어가요', tight: '빠듯해요', no: '안 들어가요', unknown: '방법을 못 찾았어요', nofold: '2열이 안 접혀요' };
const RANK = { ok: 0, tight: 1, unknown: 2, no: 3, nofold: 4 };
const MODE = { up: '2열 세운 상태', folded: '2열 접은 상태' };
let cars = [], furniture = [], db = null, view = null, results = null, playing = 0;
let st = { car: 'tesla-model-3-2024', parts: [{ name: '', w: 1800, d: 850, h: 80 }], part: 0, upright: false, soft: 0, mode: '', opt: '', name: '식탁 상판만 (4~6인)', preset: 'dining-top' };
let own = store.get('own', {});       // 직접 잰 값 {차id: {치수: {...}}}
let added = store.get('cars', []);    // 이 기기에서 추가한 차

const rec = () => cars.find(c => c.id === st.car) || cars[0];
const vehicle = () => CarModel.complete(rec(), own[rec().id]);
const label = c => [c.maker, c.model].join(' ');
const trust = c => { const d = Object.assign({}, c.dims, own[c.id]), n = ['openingWidth', 'openingHeight', 'floorWidth', 'ceilingHeight', 'lengthUp', 'lengthFolded'].filter(k => d[k] && d[k].source !== 'estimated').length; return n >= 5 ? '실측' : n >= 2 ? '일부 추정' : '추정'; };
const save = () => store.set('state', st);

// ---- 판정
let timer = 0;
function run(now) { clearTimeout(timer); save(); timer = setTimeout(compute, now ? 0 : 180); }
function compute() {
  const v = vehicle(), bad = st.parts.findIndex(p => !(p.w > 0 && p.d > 0 && p.h > 0));
  if (bad >= 0) { results = null; $('title').textContent = '치수를 넣어 주세요'; $('why').textContent = '가로, 세로, 높이가 모두 있어야 계산할 수 있습니다.'; $('modes').innerHTML = $('out').innerHTML = ''; stop(); return; }
  results = st.parts.map(p => Object.fromEntries(['up', 'folded'].map(m => [m, Fit.judge(v, [p.w, p.d, p.h], m, { upright: st.upright, soft: st.soft })])));
  draw(true);
}
const overall = m => results.map(r => r[m].status).reduce((a, b) => RANK[b] > RANK[a] ? b : a);
function current() {
  const r = results[st.part][st.mode], o = r.options.find(x => x.axes.join('') === st.opt) || r.options[0];
  return { r, o };
}
function posture(o, withRoll) {
  const n = Fit.NAMES, s = `${n[o.axes[1]]}(${cm(o.l)})를 앞뒤로, ${n[o.axes[0]]}(${cm(o.w)})를 좌우로 두고 ${n[o.axes[2]]}(${cm(o.h)}) 방향이 위로 가게`;
  const p = o.pose; return s + (withRoll && p ? (p.roll ? ', 한쪽을 들어 비스듬히' : p.yaw ? ', 대각선으로 틀어' : '') : '');
}
function draw(reset) {
  const v = vehicle(), a = overall('up'), b = overall('folded');
  if (reset && !st.pick) st.mode = '';
  if (!st.mode) st.mode = RANK[a] <= RANK[b] ? 'up' : 'folded';
  const best = RANK[a] <= RANK[b] ? a : b;
  $('title').textContent = best === 'ok' ? (a === 'ok' ? '접지 않아도 들어가요' : '2열을 접으면 들어가요') : best === 'tight' ? (RANK[a] <= RANK[b] ? '접지 않아도 되지만 빠듯해요' : '2열을 접어도 빠듯해요') : STATUS[best];
  $('modes').innerHTML = ['up', 'folded'].map(m => `<button type="button" data-m="${m}" aria-pressed="${st.mode === m}"><b>${MODE[m]}</b><span>${STATUS[overall(m)]}</span></button>`).join('');
  const { r, o } = current(), many = st.parts.length > 1;
  stop();
  if (!o) { // 접히지 않는 차
    $('why').textContent = `${label(v)}는 ${v.foldType === 'ski' ? '2열이 접히지 않고 가운데 작은 구멍(스키스루)만 열리는' : '2열이 접히지 않는'} 차로 알려져 있어요. 세운 상태로 확인하세요.`;
    $('out').innerHTML = ''; $('cap').textContent = ''; if (view) { view.show(v, Fit.space(v, 'up', 0), null, null); view.tag(0, ''); view.tag(1, ''); } $('gap').innerHTML = ''; $('play').disabled = $('time').disabled = true; return;
  }
  const sp = Fit.space(v, st.mode, 0), d = Fit.details(v, st.mode, o, st.upright), tight = d.tightest, ok = !!o.pose;
  // 안 될 때는 가장 적게 줄여도 되는 변 하나를 알려 준다
  const wide = d.list.filter(m => /W$/.test(m.id) && m.gap < 0), fix = d.list.filter(m => (m.id === 'height' || m.id === 'length') && m.gap < 0).sort((x, y) => y.gap - x.gap)[0];
  const blocked = d.list.find(m => m.id === 'openH' && m.gap < 0);
  let why;
  const who = many ? `${st.parts[st.part].name || '부품 ' + (st.part + 1)}: ` : '';
  if (ok) why = o.k ? `적힌 치수로는 ${josa(tight.label)} ${cm(-tight.gap)}cm 모자라지만, 오차가 유리하면 들어갈 수 있습니다. 재 보고 결정하세요.` : `${posture(o, true)} 넣으세요. 가장 빠듯한 곳은 ${josa(tight.label, 1)} ${tight.gap < 10 ? '1cm도 남지 않습니다.' : `${cm(tight.gap)}cm 남습니다.`}`;
  else if (r.reason === 'opening') why = `트렁크 입구보다 커서 지나가지 못합니다. ${blocked ? `입구 높이가 ${cm(-blocked.gap)}cm 모자랍니다.` : wide[0] ? `${wide[0].label}이 ${cm(-wide[0].gap)}cm 모자랍니다.` : ''}`;
  else if (r.reason === 'length') why = `입구는 지나도 차 안보다 길어서 들어가지 않습니다.`;
  else why = `입구는 지나갈 수 있어도 안쪽 자리가 모자랍니다. ${fix ? `가구의 ${Fit.NAMES[o.axes[fix.id === 'length' ? 1 : 2]]}가 ${cm(-fix.gap)}cm 작으면 들어갑니다.` : ''}`;
  if (!ok && blocked == null && wide.length) why = `${wide[0].label}이 ${cm(-wide[0].gap)}cm 모자랍니다.`;
  $('why').textContent = who + why + (v.foldType === 'trim' && st.mode === 'folded' ? ' 이 차는 트림이나 옵션에 따라 2열이 안 접힐 수 있어요.' : '');
  $('play').disabled = $('time').disabled = !ok;
  $('cap').textContent = ok ? `흰 틀이 트렁크 입구, 노란 상자가 ${st.name || '가구'}입니다. 막대 위 그림은 위아래로 남는 틈이고, 낮을수록 빠듯합니다.` : '들어가지 않아 입구 앞에 세워 두었습니다.';
  if (view) {
    view.show(v, sp, o, o.pose);
    const where = { openW: [0, sp.sill, sp.openW / 2], floorW: [sp.L0 / 2, 0, sp.floorW / 2], passW: [sp.L0, sp.step, sp.floorW / 2], openH: [sp.rake, sp.sill + sp.oh, 0], height: [sp.folded ? sp.L0 : sp.L0 * .6, sp.folded ? sp.step + sp.passH : sp.H, 0], length: [sp.L, sp.step + 250, 0] };
    const show = ok ? tight : blocked || wide[0] || fix || tight;
    view.tag(0, `${show.label} ${show.gap < 0 ? cm(-show.gap) + 'cm 모자람' : show.gap < 10 ? '1cm 미만 남음' : cm(show.gap) + 'cm 남음'}`, where[show.id], show.gap < 30); view.tag(1, '');
  }
  spark(sp, o); setTime(1);
  // 결과 자세히
  const hideFail = m => !ok && (m.id === 'height' || m.id === 'length') && m !== fix;
  const row = m => { const g = m.gap, yaw = o.pose && o.pose.yaw && /W$/.test(m.id); return `<div class="m ${g < 0 ? 'bad' : ''}"><span>${m.label}</span><i style="width:${Math.max(3, Math.min(100, Math.abs(g) / 4))}%"></i><strong>${yaw && g >= 0 ? '틀어서 맞춤' : g < 0 ? cm(-g) + ' 모자람' : g < 10 ? '1 미만' : g >= 390 ? '40 이상' : cm(g)}</strong></div>`; };
  const grp = (id, name, pass) => `<div class="grp"><p><span>${name}</span><span class="${pass ? '' : 'bad'}">${pass ? '지나가요' : '걸려요'}</span></p>${d.list.filter(m => m.group === id && !hideFail(m)).map(row).join('')}</div>`;
  const maxTilt = ok ? o.pose.path.reduce((m, p) => Math.abs(p.a) > Math.abs(m) ? p.a : m, 0) * 57.3 : 0, end = ok ? o.pose.path[o.pose.path.length - 1].a * 57.3 : 0;
  const steps = ok ? [
    st.mode === 'folded' ? '2열 등받이를 모두 접고 트렁크 안 짐을 비웁니다.' : '트렁크 안 짐과 선반을 비웁니다.',
    `${posture(o)} 듭니다.`,
    o.pose.roll ? `한쪽을 약 ${Math.round(o.pose.roll * 57.3)}도 들어 비스듬히 만들면 폭이 맞습니다.` : o.pose.yaw ? `위에서 볼 때 약 ${Math.round(o.pose.yaw * 57.3)}도 틀어 대각선으로 맞춥니다.` : '좌우 가운데를 맞춥니다.',
    Math.abs(maxTilt) > 2 ? `입구에서 ${maxTilt > 0 ? '먼저 들어가는 쪽을 들어' : '먼저 들어가는 쪽을 낮춰'} 최대 ${Math.round(Math.abs(maxTilt))}도까지 기울이며 밀어 넣습니다.` : '수평을 유지하며 턱을 넘겨 밀어 넣습니다.',
    Math.abs(end) > 2 ? '끝까지 넣으면 기울어진 채로 놓입니다. 움직이지 않게 고정하세요.' : '끝까지 넣고 트렁크 문이 닿지 않는지 천천히 닫아 봅니다.'] : [];
  const w = { ok: '들어가요', tight: '빠듯해요', fail: '안 돼요' };
  const key = { openW: 'openingWidth', floorW: 'floorWidth', passW: 'passWidth', openH: 'openingHeight', height: st.mode === 'folded' ? 'passHeight' : 'ceilingHeight', length: st.mode === 'folded' ? 'lengthFolded' : 'lengthUp' };
  const ask = d.list.filter(m => !hideFail(m) && (ok || m.gap < 0) && Math.abs(m.gap) <= v.dims[key[m.id]].tol + 15 && v.dims[key[m.id]].source !== 'user').sort((x, y) => Math.abs(x.gap) - Math.abs(y.gap))[0];
  $('out').innerHTML = (ask && r.status !== 'ok' ? `<p class="tip"><b>${CarModel.DIMS[key[ask.id]][0]}를 재 보세요.</b> ${CarModel.DIMS[key[ask.id]][3]}입니다. 지금은 ${cm(v.dims[key[ask.id]].value)}cm(±${cm(v.dims[key[ask.id]].tol)}, ${v.dims[key[ask.id]].source === 'estimated' ? '추정' : '실측 자료'})로 계산했고, 이 값에 따라 결과가 바뀔 수 있어요. 아래 치수 표에 넣으면 됩니다.</p>` : '') +
    `<div><h3>남는 틈 (cm)</h3>${grp('opening', '트렁크 입구', d.openingOk)}${grp('inside', '차 안쪽 공간', d.insideOk)}</div>` +
    `<div>${ok ? `<h3>싣는 순서</h3><ol>${steps.map(s => `<li>${s}</li>`).join('')}</ol>` : '<h3>이렇게 해 보세요</h3><ol><li>다리, 상판, 문짝을 분리할 수 있으면 부품으로 나눠 넣어 보세요.</li><li>아래에서 다른 방향의 막힌 이유를 확인하세요.</li><li>적힌 치수가 추정이면 직접 재서 바꿔 보세요.</li></ol>'}</div>` +
    `<div style="grid-column:1/-1"><h3>방향별 결과</h3><div class="ways">${r.options.map(x => `<button type="button" data-o="${x.axes.join('')}" aria-pressed="${x === o}"><b>${w[x.status]}</b><small>${posture(x, true)}</small></button>`).join('')}</div></div>`;
}
function josa(s, topic) { const c = (s.replace(/\(.*\)/, '').charCodeAt(s.replace(/\(.*\)/, '').length - 1) - 0xac00) % 28; return s + (topic ? (c ? '으로' : '로') : (c ? '이' : '가')); }

// ---- 재생
function spark(sp, o) {
  const s = $('gap'); s.innerHTML = ''; if (!o.pose) return;
  const P = o.pose.path, vals = P.map(p => { const i = Fit.interval(sp, Fit.boxAt(o.pose.L, o.pose.H, p.a), p.x); return i ? Math.min(300, i[1] - i[0]) : 0; });
  s.setAttribute('viewBox', '0 0 100 34'); s.setAttribute('preserveAspectRatio', 'none');
  s.innerHTML = `<path fill="#ffffff55" d="M0 34${vals.map((y, i) => `L${(i / Math.max(1, vals.length - 1) * 100).toFixed(2)} ${(32 - y / 300 * 30).toFixed(1)}`).join('')}L100 34Z"/>`;
}
function setTime(x) { $('time').value = Math.round(x * 1000); if (view) view.time(x); }
function stop() { cancelAnimationFrame(playing); playing = 0; $('play').textContent = '재생'; }
function play() {
  if (playing) return stop();
  let t = +$('time').value / 1000, last = 0; if (t > .99) t = 0; $('play').textContent = '멈춤';
  const step = n => { if (last) t += (n - last) / 4500; last = n; setTime(Math.min(1, t)); if (t >= 1) return stop(); playing = requestAnimationFrame(step); }; playing = requestAnimationFrame(step);
}

// ---- 입력
function fillForm() {
  const p = st.parts[st.part]; for (const [id, k] of [['inW', 'w'], ['inD', 'd'], ['inH', 'h']]) $(id).value = p[k] ? p[k] / 10 : '';
  $('upright').checked = st.upright; $('soft').value = st.soft / 10; $('preset').value = st.preset || '';
  $('partTabs').innerHTML = st.parts.length > 1 ? st.parts.map((q, i) => `<button type="button" data-p="${i}" aria-pressed="${i === st.part}">${esc(q.name || '부품 ' + (i + 1))}</button>`).join('') + '<button type="button" data-del="1">이 부품 빼기</button>' : '';
}
function setFurniture(f, preset) { Object.assign(st, { parts: f.parts.map(p => ({ ...p })), part: 0, upright: !!f.keepUpright, name: f.name, preset: preset || '', pick: false, opt: '', furn: { id: f.id, name: f.name, brand: f.brand, url: f.url, detachable: f.detachable, source: f.source } }); fillForm(); run(true); }
function carUI() {
  const c = rec(), v = vehicle(); $('carName').textContent = label(c) + (c.generation ? ' ' + c.generation : ''); $('carTrust').textContent = `치수: ${trust(c)}${c.origin === 'auto' ? ' · 자동으로 추가한 차' : ''}`;
  $('dataH').textContent = `${label(c)}의 치수`;
  const src = { official: '제조사 자료', measured: '실측 자료', user: '직접 잰 값', estimated: '추정' };
  $('dimRows').innerHTML = Object.entries(CarModel.DIMS).map(([k, d]) => { const x = v.dims[k], url = /^https:\/\//.test(x.url || '') ? x.url : ''; return `<div class="d"><label for="dim-${k}">${d[0]}<small>${d[3]}</small></label><span class="cm"><input id="dim-${k}" data-k="${k}" type="number" inputmode="decimal" step="0.1" value="${x.value / 10}"></span><small><span class="${x.source === 'estimated' ? 'est' : ''}">${src[x.source]}</span> ±${cm(x.tol)}cm${url ? ` · <a href="${esc(url)}" target="_blank" rel="noopener">출처</a>` : ''}</small></div>`; }).join('') + (c.note ? `<p class="hint">${esc(c.note)}</p>` : '');
  $('dimReset').hidden = !own[c.id];
}
function pickCar(id) { st.car = id; st.pick = false; st.opt = ''; $('carBox').hidden = true; $('carBtn').setAttribute('aria-expanded', 'false'); carUI(); run(true); }
const norm = s => s.toLowerCase().replace(/[\s·\-()]/g, '');
function listCars() {
  const q = norm($('carQ').value), hit = cars.filter(c => !q || norm([c.maker, c.model, c.generation, ...(c.aliases || [])].join('|')).includes(q) || norm(c.maker + c.model).includes(q));
  $('carList').innerHTML = hit.map(c => `<button type="button" data-id="${esc(c.id)}"><span>${esc(label(c))} ${esc(c.generation || '')}</span><small>${trust(c)}</small></button>`).join('') || '<p>목록에 없는 차예요.</p>';
  const raw = $('carQ').value.trim(); $('carAdd').hidden = raw.length < 2;
  if (raw.length >= 2) $('carAdd').innerHTML = `<p>${hit.length ? '찾는 차가 위에 없나요?' : '웹에서 치수를 찾아 바로 추가할 수 있어요.'} ${window.claude && claude.use ? `내 Claude 사용량을 쓰고 1~2분 걸릴 수 있습니다.</p><button type="button" class="primary" id="carFind">‘${esc(raw)}’ 찾아서 추가</button><button type="button" id="carOther">다른 AI로 찾기</button>` : '쓰던 AI에 물어보고 답을 붙여 넣으면 추가됩니다.</p><button type="button" class="primary" id="carOther">쓰던 AI로 찾기</button>'}<label class="full">차급 평균으로 추가<select id="carType"><option value="">차급 고르기</option>${Object.entries(CarModel.BODY).map(([k, b]) => `<option value="${k}">${b.label}</option>`).join('')}</select></label><div id="carMsg" role="status"></div>`;
}
async function addCar(r) {
  const c = r.rec, twin = cars.find(x => x.id === c.id); if (twin && twin.origin !== 'auto') c.id += '-' + Date.now().toString(36).slice(-4);
  cars = cars.filter(x => x.id !== c.id); cars.unshift(c); added = [c, ...added.filter(x => x.id !== c.id)]; store.set('cars', added);
  $('carQ').value = ''; listCars(); pickCar(c.id);
  if (db) try { await db.doc('vehicles/' + c.id).set({ json: JSON.stringify(c) }); } catch (e) {}
}
function manual(box, prompt, done, msg) { // 다른 AI에 물어보고 답 붙여 넣기
  box.innerHTML = `${msg ? `<p>${esc(msg)}</p>` : ''}<p>요청문을 복사해 웹 검색이 되는 AI에 보내고, 받은 답을 아래에 붙여 넣으세요.</p><button type="button">요청문 복사</button><textarea aria-label="AI가 준 답" placeholder="AI가 준 답"></textarea><button type="button" class="primary">이 답으로 추가</button><p></p>`;
  const [a, b] = box.querySelectorAll('button'), t = box.querySelector('textarea'), m = box.lastElementChild;
  a.onclick = async () => { try { await navigator.clipboard.writeText(prompt); a.textContent = '복사했어요'; } catch (e) { t.value = prompt; t.select(); m.textContent = '복사가 막혀 있어 아래 칸에 요청문을 넣었어요. 직접 복사하세요.'; } };
  b.onclick = () => { try { done(t.value); } catch (e) { m.textContent = e.message; } };
}
async function find(btn, box, prompt, done) {
  btn.disabled = true; box.innerHTML = '<p>웹에서 치수를 찾고 있어요. 이 화면을 열어 두세요.</p>';
  try { done(await Finder.ask(prompt)); } catch (e) { e.manual ? manual(box, prompt, done, e.message) : box.innerHTML = `<p>${esc(e.message)}</p>`; }
  btn.disabled = false;
}
const carDone = t => { const r = Finder.toCar(t); if (r.empty) throw new Error('출처가 있는 치수를 하나도 찾지 못했어요. 차급 평균으로 추가할 수 있습니다.'); addCar(r); };
const furnDone = t => { const f = Finder.toFurniture(t); setFurniture(f); $('furnMsg').innerHTML = `<p>${esc(f.name)} 치수를 넣었어요. <a href="${esc(f.url)}" target="_blank" rel="noopener">출처 확인</a></p>`; if (db) db.doc('furniture/' + f.id).set({ json: JSON.stringify(f) }).catch(() => {}); };
async function exportJson(o, kind) {
  const text = JSON.stringify(o, null, 2) + '\n', box = $('expMsg'); box.innerHTML = '';
  const dl = window.claude && claude.use ? await Promise.race([claude.use('downloads'), new Promise(r => setTimeout(r, 4000, null))]) : null;
  if (dl) try { await dl.save({ filename: o.id + '.json', data: text }); box.innerHTML = `<p>${kind} 파일로 저장했어요.</p>`; return; } catch (e) {}
  box.innerHTML = `<p>아래 내용을 ${esc(o.id)}.json 파일로 저장하세요.</p><textarea readonly aria-label="내보낸 데이터"></textarea>`; box.querySelector('textarea').value = text;
}

// ---- 이벤트
$('brand').textContent = SERVICE;
$('form').addEventListener('submit', e => e.preventDefault());
$('carBtn').onclick = () => { const o = $('carBox').hidden; $('carBox').hidden = !o; $('carBtn').setAttribute('aria-expanded', o); if (o) { listCars(); $('carQ').focus(); } };
$('carQ').oninput = listCars;
$('carList').onclick = e => { const b = e.target.closest('[data-id]'); if (b) pickCar(b.dataset.id); };
$('carAdd').addEventListener('click', e => { const q = $('carQ').value.trim(); if (e.target.id === 'carFind') find(e.target, $('carMsg'), Finder.carPrompt(q), carDone); if (e.target.id === 'carOther') manual($('carMsg'), Finder.carPrompt(q), carDone); });
$('carAdd').addEventListener('change', e => { if (e.target.id === 'carType' && e.target.value) addCar({ rec: { id: 'car-' + Date.now().toString(36), maker: '', model: $('carQ').value.trim().slice(0, 40), generation: '', bodyType: e.target.value, foldType: 'full', aliases: [], origin: 'user', dims: {} } }); });
$('preset').onchange = e => { const f = furniture.find(x => x.id === e.target.value); if (f) setFurniture(f, f.id); };
for (const [id, k] of [['inW', 'w'], ['inD', 'd'], ['inH', 'h']]) $(id).oninput = e => { st.parts[st.part][k] = Math.round(parseFloat(e.target.value) * 10) || 0; st.pick = false; st.opt = ''; st.preset = ''; $('preset').value = ''; run(); };
$('upright').onchange = e => { st.upright = e.target.checked; st.opt = ''; st.pick = false; run(true); };
$('soft').oninput = e => { st.soft = Math.max(0, Math.round(parseFloat(e.target.value) * 10) || 0); run(); };
$('partAdd').onclick = () => { st.parts.push({ name: '', w: 0, d: 0, h: 0 }); st.part = st.parts.length - 1; st.opt = ''; fillForm(); $('inW').focus(); run(true); };
$('partTabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.del) { st.parts.splice(st.part, 1); st.part = 0; st.opt = ''; fillForm(); run(true); } else { st.part = +b.dataset.p; st.opt = ''; fillForm(); results ? draw() : 0; } };
$('modes').onclick = e => { const b = e.target.closest('[data-m]'); if (b) { st.mode = b.dataset.m; st.pick = true; st.opt = ''; save(); draw(); } };
$('out').onclick = e => { const b = e.target.closest('[data-o]'); if (b) { st.opt = b.dataset.o; save(); draw(); if (matchMedia('(max-width:980px)').matches) document.querySelector('.stage').scrollIntoView({ block: 'start' }); } };
$('play').onclick = play; $('time').oninput = e => { stop(); view && view.time(e.target.value / 1000); };
$('furnFind').onclick = e => { const q = $('furnQ').value.trim(); q ? find(e.target, $('furnMsg'), Finder.furnPrompt(q), furnDone) : $('furnQ').focus(); };
$('furnOther').onclick = () => { const q = $('furnQ').value.trim(); q ? manual($('furnMsg'), Finder.furnPrompt(q), furnDone) : $('furnQ').focus(); };
$('dimRows').onchange = e => { const k = e.target.dataset.k; if (!k) return; const x = Math.round(parseFloat(e.target.value) * 10), r = CarModel.DIMS[k], id = rec().id; if (x >= r[1] && x <= r[2]) { own[id] = { ...own[id], [k]: { value: x, tol: 5, source: 'user' } }; store.set('own', own); } carUI(); run(true); };
$('dimReset').onclick = () => { delete own[rec().id]; store.set('own', own); carUI(); run(true); };
$('carExport').onclick = () => { const c = rec(), { origin, ...x } = c; exportJson({ ...x, dims: { ...c.dims, ...own[c.id] } }, '차'); };
$('furnExport').onclick = () => { const f = st.furn || {}; exportJson({ id: st.preset || f.id || 'item-' + Date.now().toString(36), name: st.name || '가구', ...(f.brand ? { brand: f.brand } : {}), ...(f.url ? { url: f.url } : {}), source: f.source || 'user', keepUpright: st.upright, detachable: st.parts.length > 1, parts: st.parts }, '가구'); };
$('cams').innerHTML = [['iso', '비스듬히'], ['side', '옆'], ['back', '뒤'], ['top', '위']].map(([k, n]) => `<button type="button" data-c="${k}" aria-pressed="${k === 'iso'}">${n}</button>`).join('') + '<button type="button" data-z="1.25" aria-label="확대">＋</button><button type="button" data-z="0.8" aria-label="축소">－</button>';
$('cams').onclick = e => { const b = e.target.closest('button'); if (!b || !view) return; if (b.dataset.z) return view.zoom(+b.dataset.z); for (const x of $('cams').querySelectorAll('[data-c]')) x.setAttribute('aria-pressed', x === b); view.camera(b.dataset.c); };

async function openDb() { // 추가한 차를 다른 기기에서도 쓰도록 보관
  if (!(window.claude && claude.use)) return; const d = await claude.use('db'); if (!d) return; db = d;
  const s = await d.collection('vehicles').get(); let n = 0;
  for (const x of s.docs) try { const c = JSON.parse(x.data().json); if (!CarModel.check(c).filter(m => m !== '제조사와 모델 필요').length && !cars.some(y => y.id === c.id)) { cars.unshift(c); n++; } } catch (e) {}
  if (n && !$('carBox').hidden) listCars();
}
async function start(old) {
  try { view = View($('view')); } catch (e) { view = null; }
  if (!view) $('view').innerHTML = '<p>이 브라우저에서는 3D 화면을 열 수 없어요. 판정은 그대로 쓸 수 있습니다.</p>'; else view.onturn = () => { for (const x of $('cams').querySelectorAll('[data-c]')) x.setAttribute('aria-pressed', false); };
  try { [cars, furniture] = await Promise.all(['vehicles', 'furniture'].map(n => fetch('data/' + n + '.json').then(r => { if (!r.ok) throw 0; return r.json(); }))); } catch (e) { $('title').textContent = '차 데이터를 불러오지 못했어요'; $('why').textContent = '새로고침해 주세요.'; return; }
  const order = ['테슬라', '현대', '기아', '제네시스', '쉐보레', '르노코리아', 'KGM'], rk = c => (order.indexOf(c.maker) + 1) || 99;
  cars.sort((a, b) => rk(a) - rk(b) || a.maker.localeCompare(b.maker) || a.model.localeCompare(b.model, 'ko')); cars = [...added.filter(c => !cars.some(x => x.id === c.id)), ...cars];
  $('preset').innerHTML = '<option value="">직접 입력</option>' + furniture.map(f => `<option value="${esc(f.id)}">${esc(f.name)} ${f.parts.map(p => [p.w, p.d, p.h].map(x => x / 10).join('×')).join(', ')}</option>`).join('');
  const prev = (old && old.parts) ? old : store.get('state', null); if (prev && Array.isArray(prev.parts) && prev.parts.length) Object.assign(st, prev);
  if (!cars.some(c => c.id === st.car)) st.car = 'tesla-model-3-2024'; if (!st.parts[st.part]) st.part = 0;
  fillForm(); carUI(); run(true); openDb().catch(() => {});
}
const hot = window.claude && claude.hot; if (hot && hot.snapshot) hot.snapshot(() => st);
hot && hot.ready ? hot.ready(start) : start(hot && hot.data);
}
