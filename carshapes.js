// 차종별 차체를 선택한 때에만 불러온다. 판정 치수와는 독립적이다.
(function (g) {
  const ids = Object.freeze([
    'tesla-model-3-2024', 'kia-sorento-mq4', 'kia-carnival-ka4', 'hyundai-avante-cn7',
    'hyundai-santafe-mx5', 'kia-sportage-nq5', 'hyundai-grandeur-gn7', 'hyundai-tucson-nx4',
    'hyundai-sonata-dn8', 'kia-k5-dl3', 'kia-seltos-g1', 'hyundai-palisade-lx2',
    'hyundai-grandeur-ig', 'genesis-g80-rg3', 'kia-ray', 'tesla-model-y',
    'hyundai-santafe-tm', 'kia-sorento-um', 'genesis-gv80', 'genesis-gv70',
    'kia-morning-ja', 'hyundai-avante-ad', 'hyundai-santafe-dm', 'hyundai-tucson-tl',
    'kia-sportage-ql', 'hyundai-casper-g1', 'chevrolet-spark', 'kia-k8',
    'hyundai-santafe-cm', 'kgm-tivoli', 'hyundai-kona-os', 'renault-qm6', 'hyundai-ioniq5',
    'kia-ev6', 'kgm-torres', 'kia-niro-sg2', 'kia-k5-jf',
    'hyundai-kona-sx2', 'chevrolet-trax', 'hyundai-staria', 'renault-koleos',
    'hyundai-venue', 'chevrolet-trailblazer', 'kia-ev3', 'kgm-rexton-y400',
    'kia-ev9', 'kia-mohave', 'hyundai-ioniq6', 'renault-sm6',
    'renault-xm3', 'chevrolet-malibu', 'kgm-korando-c300', 'kia-ev5',
    'hyundai-ioniq9', 'chevrolet-traverse', 'genesis-g70', 'kgm-actyon',
    'genesis-gv60', 'bmw-3series-g20', 'bmw-5series-g60', 'mercedes-e-class-w213',
    'mercedes-glc-x254', 'mercedes-c-class-w206', 'bmw-x3-g01', 'bmw-x5-g05',
    'vw-golf-g8', 'vw-tiguan-g2', 'mercedes-glb', 'bmw-x1-u11',
    'bmw-5series-g30', 'hyundai-casper-ev', 'vw-tiguan-g3', 'volvo-xc60',
    'volvo-xc90-g2', 'volvo-xc40', 'audi-a6-c8', 'audi-q5-fy', 'bmw-x5-f15', 'audi-a6-c7', 'audi-a6-c9', 'mercedes-gle-v167', 'mercedes-gle-w166',
    'lexus-es300h-xz10', 'lexus-nx-az20', 'hyundai-i30-gd', 'toyota-camry-xv70',
    'toyota-rav4', 'mini-countryman-f60', 'vw-id-4', 'byd-atto-3',
    'byd-dolphin', 'byd-seal', 'byd-sealion-7', 'tesla-model-x-2015',
    'hyundai-grand-starex-van', 'toyota-prius-xw60', 'polestar-2', 'kia-stinger',
    'kia-tasman-tk', 'kgm-musso-q300', 'kgm-musso-q300-long', 'kgm-musso-ev', 'kgm-rexton-sports', 'kgm-rexton-sports-khan', 'chevrolet-colorado-g2', 'chevrolet-colorado-g3',
    'kia-morning-ta', 'kia-sorento-xm', 'chevrolet-spark-g1', 'kia-k5-g1', 'kia-sportage-sl',
    'bmw-3series-f30', 'vw-golf-g6', 'vw-golf-g7', 'hyundai-nexo-nh2', 'lexus-nx-g1',
    'kia-soul-ps', 'kia-soul-booster', 'mercedes-e-class-w212', 'mercedes-e-class-w214', 'chevrolet-cruze-g1',
    'kia-ev4', 'vw-tiguan-g1', 'mercedes-glc-x253', 'bmw-x3-f25', 'bmw-x3-g45',
    'hyundai-tucson-ix', 'chevrolet-malibu-v300', 'kia-pride-ub',
    'volvo-xc60-g1',
    'bmw-7series-f01',
    'bmw-7series-g11',
    'bmw-7series-g70',
    'kgm-korando-turismo',
    'kia-niro-de', 'kgm-korando-c200', 'kia-k3-yd', 'kia-pv5-passenger', 'tesla-model-3-2017', 'kia-stonic', 'chevrolet-trax-g1',
    'bmw-x6-f16',
    'bmw-x6-g06',
    'mercedes-cle-c236',
    'toyota-rav4-xa60',
    'toyota-rav4-xa40',
    'bmw-i5-g60',
    'audi-q5-g3',
    'audi-q5-8r',
    'mercedes-s-class-w223',
    'kia-carens-g3',
    'porsche-cayenne-g2',
    'porsche-cayenne-g3',
    'porsche-taycan',
    'mercedes-g-class-w465',
    'bmw-x1-f48',
    'mercedes-s-class-w222',
    'mini-cooper-f56',
    'mini-cooper-g4',
    'polestar-4',
    'bmw-x7-g07',
    'audi-q4-e-tron',
    'lexus-rx-al20',
    'lexus-rx-g5',
    'volvo-ex30',
    'mercedes-g-class-w463-g2',
    'bmw-x4-g02',
    'bmw-x4-f26',
    'bmw-4series-g22',
    'volvo-s90',
    'mercedes-eqb',
    'toyota-prius-xw50',
    'landrover-range-rover-g5',
    'lexus-ux',
    'porsche-panamera-971',
    'mini-countryman-g3',
    'mercedes-c-class-w205',
    'mini-countryman-g1',
    'bmw-ix-i20',
    'landrover-range-rover-sport-g3',
    'tesla-model-s-2012',
    'audi-q7-g2',
    'mercedes-eqe-suv-x294',
    'honda-cr-v-g4',
    'honda-cr-v-g5',
    'honda-cr-v-g6',
    'bmw-i7-g70',
    'bmw-2series-active-tourer-u06',
    'bmw-2series-active-tourer-f45',
    'bmw-ix3-na5',
    'audi-a5-sportback-g2',
    'mercedes-a-class-w177',
    'mercedes-a-class-w176',
    'mercedes-cla-c118',
    'mercedes-cla-c117',
    'bmw-1series-f70',
    'vw-touareg-g2',
    'vw-touareg-g3',
    'audi-q6-e-tron',
    'mercedes-eqa-h243',
    'volvo-v60-g2',
    'audi-q3-g2',
    'audi-q3-g1',
    'audi-q3-g3',
    'bmw-ix2-u10',
    'vw-id-5',
    'bmw-x2-u10',
    'audi-q8',
    'bmw-x2-f39',
    'bmw-i4-g26',
    'jeep-wrangler-jl',
    'landrover-range-rover-velar',
    'bmw-2series-g42',
    'bmw-8series-g16',
    'mercedes-gla-h247',
    'mercedes-gla-x156',
    'bmw-1series-f40',
    'bmw-ix1-u11',
    'bmw-1series-f20',
    'mercedes-gls-x166',
    'mercedes-gls-x167',
    'landrover-defender-110',
    'landrover-defender-90',
    'landrover-defender-130',
    'landrover-discovery-sport',
    'lexus-ct',
    'lexus-gs-g4',
    'lexus-is-xe30',
  ]);
  const known = new Set(ids), pending = new Map(), failed = new Set();
  const shapes = g.CarShapes = Object.create(null);
  function load(id) {
    if (!known.has(id)) return Promise.resolve(false);
    if (shapes[id]) return Promise.resolve(true);
    if (pending.has(id)) return pending.get(id);
    if (failed.has(id) || !g.document) return Promise.resolve(false);
    const job = new Promise(resolve => {
      const script = g.document.createElement('script');
      let timer;
      const done = ok => {
        clearTimeout(timer); script.onload = script.onerror = null; script.remove();
        if (!ok) failed.add(id);
        resolve(ok);
      };
      script.onload = () => done(!!shapes[id]);
      script.onerror = () => done(false);
      script.src = 'carshapes/' + id + '.js';
      timer = setTimeout(() => done(false), 2000); // 느린 연결이나 실패는 공용 모형으로 그린다
      try { g.document.head.appendChild(script); } catch (e) { done(false); }
    }).finally(() => pending.delete(id));
    pending.set(id, job);
    return job;
  }
  g.CarShapeLoader = { ids, needs: id => known.has(id) && !shapes[id] && !failed.has(id), load };
})(typeof window === 'undefined' ? globalThis : window);
