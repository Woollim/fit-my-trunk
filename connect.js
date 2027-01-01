// 사이트에서 AI를 부르는 공통 자리. Connect.add({ name, ask(prompt, job), note, about })으로 붙는다(free.js).
// 사이트의 AI는 가구만 조사한다. job은 조사할 가구이고, 차를 찾을 때는 job이 없어 복사하는 방식으로 넘어간다.
// ask는 AI의 답을 글로 돌려주고, 못 하면 { manual: true }를 단 오류를 던져 복사하는 방식으로 넘긴다.
(function (g) {
const JOSA = /([\w/=&-])(으로|에다가|에다|에서|에|로|이랑|랑|을|를|은|는|이|가|와|과|의|도)$/;
// 적은 글에서 상품 주소를 골라낸다. 주소에 붙은 조사는 뗀다
const links = q => [...new Set((String(q).match(/https:\/\/[^\s<>"']+/g) || []).map(u => u.replace(/[),.\]]+$/, '').replace(JOSA, (m, c) => c === '/' ? m : c)))].filter(u => { try { return new URL(u).hostname.includes('.'); } catch (e) { return false; } }).slice(0, 2);
if (typeof module !== 'undefined' && module.exports) { module.exports = { links }; return; }

let ai = null;
try { for (const k of ['fit.ai', 'fit.ai.pick', 'fit.local']) localStorage.removeItem(k); sessionStorage.removeItem('fit.ai.login'); } catch (e) {} // 예전에 쓰던 OpenRouter와 내 컴퓨터 연결의 키를 지운다
function add(p) {
  ai = p; const box = document.getElementById('ai'); if (!box) return;
  box.querySelector('summary').textContent = p.name; const t = document.createElement('p'); t.textContent = p.about; box.querySelector('div').replaceChildren(t); box.hidden = false;
}
// 떠 있는 안내 창이 찾기 버튼을 덮지 않게, 창 밖을 누르거나 다른 칸으로 옮기면 닫는다
const away = e => { const box = document.getElementById('ai'); if (box && box.open && (e.type === 'keydown' ? e.key === 'Escape' : !box.contains(e.target))) box.open = false; };
for (const t of ['pointerdown', 'focusin', 'keydown']) document.addEventListener(t, away);
g.Connect = { links, add, on: job => !!(ai && job), ask: (prompt, job) => ai.ask(prompt, job), note: job => ai && job ? ai.note : '내 Claude 사용량을 쓰고' };
})(typeof window !== 'undefined' ? window : globalThis);
