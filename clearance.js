// 최종 적재 자세의 남는 공간. 화면에 쓸 값이며 판정 로직은 바꾸지 않는다.
(function (g) {
function final(sp, option) {
  const p = option.pose;
  if (!p || !p.path.length) return null;
  if (sp.bed) { const w = p.raised ? sp.openW : sp.floorW, side = (w - p.W) / 2, along = sp.L - p.L; return side < -.01 || along < -.01 ? null : { left: Math.max(0, side), right: Math.max(0, side), along: Math.max(0, along), over: (p.raised ? p.path[p.path.length - 1].z - p.H / 2 : 0) + p.H - sp.H }; } // 픽업: 위는 뚫려 있어 앞뒤로 남는 길이와, 옆벽 위로 올라오는 높이(over)를 준다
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
