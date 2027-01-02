// 바퀴 한 개: 타이어, 테두리, 살. carshell.js가 부른다. 차마다 다른 값은 carshapes/<차id>.js의 wheel에 있다
(function (g) {
function make(T, S, o) {
  const R = S.tyre, W = S.wheel, rr = W.rim, tw = W.width, h = tw / 2, { small, rubber, alloy, dark, lathe } = o;
  const tyre = lathe([[rr - .01, -h + .012], [rr + .02, -h], [R - .035, -h + .004], [R - .008, -h + .026], [R, -h + .05], [R, h - .05], [R - .008, h - .026], [R - .035, h - .004], [rr + .02, h], [rr - .002, h - .008], [rr - .01, h - .02]], small ? 40 : 64), rim = lathe([[rr - .012, h - .022], [rr, h - .008], [rr - .008, h - .004], [rr - .016, h - .010]], small ? 40 : 64), barrel = lathe([[rr - .012, h - .02], [rr - .03, 0], [rr - .02, -h]], 40), disc = new T.CylinderGeometry(rr * .66, rr * .66, .02, 36).rotateX(Math.PI / 2), hub = new T.CylinderGeometry(.034, .046, .03, 24).rotateX(Math.PI / 2);
  const sh = new T.Shape(); [[-.012, .03], [-.016, rr * .42], [-.052, rr - .012], [.034, rr - .012], [.018, rr * .42], [.012, .03]].forEach((q, i) => i ? sh.lineTo(q[0], q[1]) : sh.moveTo(q[0], q[1])); sh.closePath(); const spoke = new T.ExtrudeGeometry(sh, { depth: .016, bevelEnabled: true, bevelSize: .003, bevelThickness: .005, bevelSegments: 1 });
  return () => { // 가운데가 원점이고 바깥쪽이 +z다
    const w = new T.Group(); for (const [ge, m] of [[tyre, rubber], [rim, alloy], [barrel, dark], [disc, dark], [hub, dark]]) { const q = new T.Mesh(ge, m); q.castShadow = m === rubber; if (ge === hub) q.position.z = h - .026; if (ge === disc) q.position.z = -.02; w.add(q); }
    for (let k = 0; k < W.spokes; k++) { const q = new T.Mesh(spoke, alloy); q.rotation.z = W.twin ? ((k >> 1) + (k & 1 ? W.twin : -W.twin)) * Math.PI * 4 / W.spokes : (k + .5) * Math.PI * 2 / W.spokes; /* twin: 둘씩 모은 살 */ q.position.z = h - .042; w.add(q); }
    return w; };
}
g.CarWheel = { make };
})(window);
