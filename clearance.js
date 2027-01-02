// 최종 적재 자세의 남는 공간. 화면에 쓸 값이며 판정 로직은 바꾸지 않는다.
(function (g) {
function final(sp, option) {
  const p = option.pose;
  if (!p || !p.path.length) return null;
  const end = p.path[p.path.length - 1], points = g.Fit.boxAt(p.L, p.H, end.a);
  const reachesPass = sp.folded && end.x + Math.max(...points.map(q => q[0])) > sp.L0 - 20;
  const width = Math.min(sp.floorW, reachesPass ? sp.passW : Infinity);
  const available = g.Fit.interval(sp, points, end.x);
  if (!available || end.z > available[1] + .01 || p.W > width + .01) return null;
  const side = Math.max(0, (width - p.W) / 2);
  // 작은 짐이 천장이 시작되기 전, 문 바로 안쪽에 놓이면 위가 막혀 있지 않다. 이때는 입구 윗변까지 잰다
  const high = available[1] > 1e5 ? sp.sill + sp.oh - Math.max(...points.map(q => q[1])) : available[1];
  return { left: side, right: side, top: Math.max(0, high - end.z) };
}
g.Clearance = { final };
})(typeof window === 'undefined' ? globalThis : window);
