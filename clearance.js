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
  return { left: side, right: side, top: Math.max(0, available[1] - end.z) };
}
g.Clearance = { final };
})(typeof window === 'undefined' ? globalThis : window);
