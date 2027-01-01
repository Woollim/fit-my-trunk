// 차 색 고르기. 고른 색은 이 기기에 남겨 다음에도 쓴다. 제조사의 색 이름이 아니라 흔한 색을 일반 이름으로 적는다
(function (g) {
const COLORS = [
  { id: 'white', name: '흰색', hex: '#f1f2f3' }, { id: 'silver', name: '은색', hex: '#b4b8bd', metal: true }, { id: 'gray', name: '회색', hex: '#5d6167', metal: true }, { id: 'black', name: '검은색', hex: '#111215' },
  { id: 'blue', name: '파란색', hex: '#17408f', metal: true }, { id: 'red', name: '빨간색', hex: '#a3121c', metal: true }, { id: 'green', name: '짙은 초록색', hex: '#2c4639', metal: true }, { id: 'beige', name: '베이지색', hex: '#c9bda6' },
];
const KEY = 'fit.color', read = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } }, keep = id => { try { localStorage.setItem(KEY, id); } catch (e) {} };
function mount(el, pick) { // 지금 색을 돌려주고, 바꾸면 pick을 부른다
  let chosen = !!read(), now = COLORS.find(c => c.id === read()) || COLORS[0]; g.CarColors.auto = pale => { if (!chosen) now = COLORS.find(c => c.id === (pale ? 'gray' : 'white')); draw(); return now; }; if (!el) return now;
  el.setAttribute('role', 'group'); el.setAttribute('aria-label', '차 색'); el.classList.add('colors');
  const draw = () => { if (el) for (const b of el.children) b.setAttribute('aria-pressed', String(b.dataset.c === now.id)); };
  el.replaceChildren(...COLORS.map(c => { const b = document.createElement('button'); b.type = 'button'; b.dataset.c = c.id; b.title = c.name; b.setAttribute('aria-label', c.name); b.style.setProperty('--c', c.hex); b.addEventListener('click', () => { now = c; chosen = true; keep(c.id); draw(); pick(c); }); return b; })); draw(); return now;
}
g.CarColors = { COLORS, mount, auto: () => COLORS[0] }; // auto: 아직 고르지 않았으면 밝은 가구가 묻히지 않게 회색 차로 보여 준다
})(window);
