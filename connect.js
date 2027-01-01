// 사이트에서 AI를 고르고 부르는 공통 자리. AI마다 Connect.add({ id, name, on(), ask(prompt, job), note, paint(칸) })으로 붙는다(local.js, free.js).
// ask는 AI의 답을 글로 돌려주고, 못 하면 { manual: true }를 단 오류를 던져 복사하는 방식으로 넘긴다. 상태가 바뀌면 Connect.paint()를 부른다.
(function (g) {
const JOSA = /([\w/=&-])(으로|에다가|에다|에서|에|로|이랑|랑|을|를|은|는|이|가|와|과|의|도)$/;
// 적은 글에서 상품 주소를 골라낸다. 주소에 붙은 조사는 뗀다
const links = q => [...new Set((String(q).match(/https:\/\/[^\s<>"']+/g) || []).map(u => u.replace(/[),.\]]+$/, '').replace(JOSA, (m, c) => c === '/' ? m : c)))].filter(u => { try { return new URL(u).hostname.includes('.'); } catch (e) { return false; } }).slice(0, 2);
if (typeof module !== 'undefined' && module.exports) { module.exports = { links }; return; }

const PICK = 'fit.ai.pick', list = [];
try { localStorage.removeItem('fit.ai'); sessionStorage.removeItem('fit.ai.login'); } catch (e) {} // 예전에 쓰던 OpenRouter 연결 키를 지운다
const picked = () => { try { return JSON.parse(localStorage.getItem(PICK)); } catch (e) { return null; } };
// 붙어 있는 AI 가운데 고른 것, 고르지 않았으면 먼저 붙은 것을 쓴다
// only가 있는 AI는 가구 찾기(job)만 한다. job은 { q: 가구 이름, url: 제품 주소 }이고, 차나 분해 부품을 찾을 때는 없다
const ready = () => list.filter(p => p.on()), now = job => { const r = ready().filter(p => job || !p.only), id = picked(); return r.find(p => p.id === id) || r[0]; };

function paint() {
  const box = document.getElementById('ai'); if (!box) return;
  const cur = now({}), r = ready(), body = box.querySelector('div'); box.querySelector('summary').textContent = cur ? cur.only ? cur.name : `내 AI: ${cur.name}` : '내 AI 연결하기';
  body.innerHTML = r.length > 1 ? `<label class="full">찾을 때 쓸 AI<select data-ai="pick">${r.map(p => `<option value="${p.id}"${p === cur ? ' selected' : ''}>${p.name}</option>`).join('')}</select></label>` : '';
  for (const p of list) { const e = document.createElement('div'); p.paint(e); if (e.childNodes.length) body.append(e); }
  box.hidden = !body.childNodes.length; // 연결할 AI가 없는 브라우저에는 빈 칸을 보이지 않는다
}
document.addEventListener('change', e => { if (e.target.dataset.ai !== 'pick') return; try { localStorage.setItem(PICK, JSON.stringify(e.target.value)); } catch (x) {} paint(); });
// 떠 있는 연결 창이 확인 버튼을 덮지 않게, 창 밖을 누르거나 다른 칸으로 옮기면 닫는다
const away = e => { const box = document.getElementById('ai'); if (box && box.open && (e.type === 'keydown' ? e.key === 'Escape' : !box.contains(e.target))) box.open = false; };
for (const t of ['pointerdown', 'focusin', 'keydown']) document.addEventListener(t, away);
g.Connect = { links, paint, on: job => !!now(job), ask: (prompt, job) => now(job).ask(prompt, job), add(p) { list.push(p); paint(); }, note: job => now(job) ? now(job).note : '내 Claude 사용량을 쓰고' };
})(typeof window !== 'undefined' ? window : globalThis);
