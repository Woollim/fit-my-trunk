// 차 색 고르기. 그 차로 국내에 나온 색(carpaints.js)만 보여 주고, 아직 확인하지 못한 차는 기본 색 몇 가지만 둔다.
// 고른 색은 이 기기에 남긴다: fit.colors는 차마다 고른 색, fit.color는 마지막에 고른 색의 계열(다른 차로 바꾸면 비슷한 색을 이어 준다)
(function (g) {
const BASIC = [{ id: 'white', name: '흰색', hex: '#f1f2f3', tone: 'white' }, { id: 'silver', name: '은색', hex: '#b4b8bd', metal: true, tone: 'silver' }, { id: 'gray', name: '회색', hex: '#5d6167', metal: true, tone: 'gray' }, { id: 'black', name: '검은색', hex: '#111215', tone: 'black' }];
const read = (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } }, keep = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
const saved = () => { try { const o = JSON.parse(read('fit.colors', '{}')); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } };
const known = car => { const l = g.CarPaints && g.CarPaints.of(car); return l && l.length ? l : null; };
const list = car => known(car) || BASIC;
// 이 차에서 고른 색, 없으면 마지막에 고른 계열, 그것도 없으면 가구가 묻히지 않는 색. 밝은 가구면 어두운 차로 보여 준다
function now(car, pale) {
  const l = list(car), tone = t => l.find(c => c.tone === t), mine = saved()[car];
  return l.find(c => c.id === mine) || tone(read('fit.color', '')) || (pale ? ['gray', 'black', 'blue', 'green', 'red', 'brown'] : ['white', 'silver', 'gray']).map(tone).find(Boolean) || l[0];
}
function pick(car, id) { const c = list(car).find(x => x.id === id); if (!c) return null; keep('fit.colors', JSON.stringify({ ...saved(), [car]: id })); keep('fit.color', c.tone); return c; }
g.CarColors = { list, now, pick, known: car => !!known(car) };
})(typeof window === 'undefined' ? globalThis : window);
