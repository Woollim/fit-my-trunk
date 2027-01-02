// 판정에 쓴 차 치수가 자료에서 본 값인지 추정치인지 화면용으로 가른다. 판정은 바꾸지 않는다.
// v: CarModel.complete의 차, mode: 'up' | 'folded', list: Fit.details의 치수 비교(없으면 방향마다 모르는 치수가 있는지 본다)
(function (g) {
const AXES = {
  '폭': { openW: 'openingWidth', floorW: 'floorWidth', passW: 'passWidth' },
  '높이': { openH: 'openingHeight', height: 'ceilingHeight' },
  '길이': { length: 'lengthUp' },
};
const keyOf = (id, mode) => (mode === 'folded' && { height: 'passHeight', length: 'lengthFolded' }[id]) || Object.values(AXES).find(a => a[id])[id];
const guessed = x => !x || x.source === 'estimated';
// guess: 폭, 높이, 길이에서 결과를 가르는 치수가 모두 추정치다. some: 결과를 가르는 치수 일부가 추정치다. mine: 이용자가 잰 값이 들어 있다. known: 모두 자료에서 본 값이다
// axes: 추정치로 따진 방향의 이름. 방향마다 여유가 가장 적은 치수를 본다
function of(v, mode, list) {
  const keys = name => Object.keys(AXES[name]).map(id => keyOf(id, mode)).concat(name === '높이' ? 'ceilingHeight' : []);
  const names = Object.keys(AXES).filter(n => !v.bed || n !== '높이') /* 픽업은 높이를 막지 않는다 */, used = names.flatMap(keys).filter(k => !v.bed || v.dims[k]).filter(k => mode === 'folded' || k !== 'passWidth').map(k => v.dims[k]);
  const axes = names.filter(name => {
    const on = (list || []).filter(m => AXES[name][m.id]).sort((a, b) => a.gap - b.gap);
    return on.length ? guessed(v.dims[keyOf(on[0].id, mode)]) : keys(name).some(k => guessed(v.dims[k]));
  });
  // none: 쓰는 치수에 자료에서 보거나 잰 값이 하나도 없다
  const none = used.every(guessed); return { none, level: none || axes.length === names.length ? 'guess' : axes.length ? 'some' : used.some(x => x.source === 'user') ? 'mine' : 'known', axes };
}
g.Basis = { of, keyOf };
})(typeof window === 'undefined' ? globalThis : window);
