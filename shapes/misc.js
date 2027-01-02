// 그 밖의 살림: 거울, 행거, 조명, 화분, 러그, 액자, 파티션, 건조대, 다리미판, 캐리어, 상자, 통, 사다리, 긴 것, 화이트보드, 어항, 트롤리.
// 종류, 변수, 이름으로 알아보는 말, 기본 모양을 담는다. 그리는 법은 furn/misc.js에 있다.
// 브라우저, 검사, 서버가 함께 쓰므로 화면 코드(DOM)와 three.js를 넣지 않는다.
(function (g) {
const { list } = g.Shape.lib;
// 고르는 값. 사진에서 실루엣으로 가릴 수 있는 것만 둔다
const OUTLINE = { rect: '직사각', arch: '위가 둥근 아치', round: '원', oval: '타원' };
const STAND = { lean: '벽에 기대 세움', easel: '뒤에 받침 다리', wheels: '바퀴 달린 스탠드', wall: '벽걸이(받침 없음)' };
const RACK = { single: '봉 하나', double: '위아래 2단 봉', twin: '앞뒤 두 줄 봉', pole: '기둥형 옷걸이', a: 'A자 다리', cover: '커버를 씌움' };
const RACKSHELF = { none: '없음', bottom: '아래 선반', both: '위아래 선반' };
const LAMP = { straight: '곧은 기둥', arc: '크게 휜 아치', tripod: '삼각대 다리', torch: '위로 열린 갓' };
const SHADE = { drum: '원통 갓', cone: '아래가 넓은 갓', globe: '둥근 볼', dome: '반구 갓', none: '갓 없음' };
const PLANT = { bush: '잎이 풍성', palm: '길게 늘어지는 잎', tree: '줄기가 긴 나무', cactus: '선인장', snake: '곧게 선 잎', none: '빈 화분' };
const DRY = { x: 'X자 다리', wing: '양쪽 날개', tower: '여러 단 타워' };
const SURFACE = { solid: '막힌 면', slat: '살', mesh: '철망', rattan: '라탄이나 바구니 짜임', glass: '유리' };
const LID = { none: '없음', flat: '평평한 뚜껑', hinged: '가운데가 갈라지는 뚜껑', dome: '볼록한 뚜껑', swing: '밀어 여는 뚜껑' };
const mid = (w, d, h) => [w, d, h].sort((a, b) => a - b)[1];

g.Shape.family({
  types: {
    rack: '행거, 옷걸이', mirror: '거울', box: '그 밖의 상자 모양',
    lamp: '스탠드 조명', plant: '화분, 식물', rug: '러그, 카펫(말거나 펼친)', picture: '액자, 캔버스', partition: '파티션, 병풍', dryrack: '빨래 건조대', ironboard: '다리미판',
    suitcase: '캐리어', storagebox: '리빙박스, 플라스틱 수납함', carton: '이사 박스, 종이 상자', bin: '쓰레기통, 우산꽂이, 빨래 바구니', ladder: '사다리', pole: '커튼 봉, 각목, 롤처럼 긴 것',
    whiteboard: '화이트보드, 칠판', aquarium: '어항, 수조', trolley: '바퀴 달린 트롤리',
  },
  // 이름에서 종류 알아보기. 가장 뒤에서 끝나는 말이 이긴다. 셋째 칸이 1이면 다른 말이 없을 때만 본다
  names: [
    ['rack', /행거|옷걸이|헹거|스탠드\s?옷|코트\s?랙/],
    ['mirror', /거울|mirror/],
    ['lamp', /조명|무드등|장\s?스탠드|플로어\s?(?:스탠드|램프)|스탠드\s?(?:등|램프)|램프|lamp/],
    ['lamp', /스탠드/, 1],
    ['plant', /화분(?:\s?(?:받침대|스탠드|대))?|식물|화초|몬스테라|야자|고무나무|선인장|산세베리아|스투키|올리브\s?나무|plant/],
    ['rug', /러그|카펫|카페트|rug|carpet/],
    ['picture', /액자|캔버스|그림|포스터/],
    ['partition', /파티션|가림막|병풍|칸막이|가벽/],
    ['dryrack', /건조대|빨래\s?걸이/],
    ['ironboard', /다리미판|다림판/],
    ['suitcase', /캐리어|여행\s?가방|슈트케이스|suitcase/],
    ['storagebox', /리빙\s?박스|수납\s?(?:박스|함)|정리함|플라스틱\s?(?:박스|상자)/],
    ['carton', /이사\s?박스|종이\s?(?:박스|상자)|택배\s?(?:박스|상자)|단프라|골판지/],
    ['bin', /쓰레기통|휴지통|분리수거함|우산\s?꽂이|빨래\s?바구니|바구니|바스켓/],
    ['ladder', /사다리/],
    ['pole', /커튼\s?봉|압축\s?봉|커튼\s?레일|파이프|각목|각재|몰딩|블라인드|롤\s?스크린|장판/],
    ['whiteboard', /화이트\s?보드|칠판/],
    ['aquarium', /어항|수조|aquarium/],
    ['trolley', /트롤리|trolley|(?:주방|수납)\s?웨건/],
    ['box', /상자|박스|리빙박스|캐리어|유모차|box/, 1],
  ],
  keys: { outline: OUTLINE, mirrorStand: STAND, rackStyle: RACK, rackShelf: RACKSHELF, lampStyle: LAMP, lampShade: SHADE, plantStyle: PLANT, dryStyle: DRY, surface: SURFACE, boxLid: LID, panels: [1, 6, 'int'], clear: 'flag' },
  rules: `그 밖의 살림: outline(거울, 액자, 러그의 윤곽): ${list(OUTLINE)} / mirrorStand(거울, 액자, 화이트보드): ${list(STAND)} / rackStyle(행거): ${list(RACK)}, rackShelf: ${list(RACKSHELF)} / lampStyle: ${list(LAMP)}, lampShade: ${list(SHADE)}, 갓 색은 topColor
  - plantStyle: ${list(PLANT)}, 화분대가 있으면 legs / dryStyle(건조대): ${list(DRY)} / surface(파티션, 쓰레기통과 바구니, 트롤리의 면): ${list(SURFACE)} / panels: 파티션 폭 수 / boxLid(리빙박스, 종이 상자, 쓰레기통, 어항): ${list(LID)} / clear: 속이 비치는 리빙박스. 쓰레기통이나 바구니가 둥글면 round는 true, 리빙박스에 바퀴가 있으면 legs는 caster, 천 캐리어는 finish가 fabric`,
  fill(s, w, d, h, D, n) { // 빈 항목을 이 종류의 흔한 모양으로 채운다. D는 비어 있는 항목만 채운다
    const t = s.type, lo = Math.min(w, d), hi = Math.max(w, d);
    if (t === 'rack') {
      D({ rackStyle: hi < 700 && h > hi * 1.8 ? 'pole' : 'single' });
      if (s.rackStyle === 'a') D({ color: '#c9a373', finish: 'wood', rackShelf: 'bottom' });
      if (s.rackStyle === 'cover') D({ frontColor: '#e6e3dc' });
      D({ color: '#2d2e31', finish: 'metal', rackShelf: s.rackStyle === 'single' ? 'bottom' : 'none', legs: ['single', 'double', 'twin', 'cover'].includes(s.rackStyle) ? 'caster' : 'none' });
    }
    if (t === 'mirror') D({ color: '#c79a66', finish: s.color ? 'paint' : 'wood', outline: s.round ? 'round' : 'rect', mirrorStand: lo > 90 && h > 500 ? 'easel' : 'lean' });
    if (t === 'picture') D({ color: s.finish === 'fabric' ? '#f3efe6' : '#2d2e31', finish: 'paint', frontColor: '#e9e2d0', topColor: '#f6f4ee', topFinish: 'paint', outline: 'rect', mirrorStand: lo > 120 && h > 300 ? 'lean' : 'wall' });
    if (t === 'whiteboard') D({ color: '#c9ccd0', finish: 'metal', frontColor: '#fbfbfa', outline: 'rect', mirrorStand: lo > 250 && h > 900 ? 'wheels' : 'wall' });
    if (t === 'lamp') {
      D({ lampStyle: hi > lo * 2.2 && h > 900 ? 'arc' : 'straight' }); D({ lampShade: s.lampStyle === 'arc' || s.lampStyle === 'torch' ? 'dome' : 'drum' });
      if (s.lampStyle === 'tripod') D({ legColor: '#b98a5a', legFinish: 'wood' });
      D({ color: '#2d2e31', finish: 'metal', topColor: s.lampShade === 'dome' ? s.color || '#2d2e31' : '#efe6d2', topFinish: s.lampShade === 'dome' ? 'metal' : 'fabric' });
    }
    if (t === 'plant') D({ plantStyle: h > lo * 2.1 && h > 1000 ? 'tree' : 'bush', color: '#e7e2d8', finish: 'paint', round: true, legColor: '#b98a5a', legFinish: s.legs === 'metal' || s.legs === 'sled' ? 'metal' : 'wood' });
    if (t === 'rug') D({ color: '#b9a58c', finish: 'fabric', outline: s.round ? 'round' : 'rect' });
    if (t === 'partition') { D({ panels: Math.max(1, Math.min(6, n(hi, 480))), surface: 'solid' }); D(s.surface === 'rattan' ? { frontColor: '#d9bf94' } : s.surface === 'glass' || s.surface === 'mesh' ? { color: '#2d2e31', finish: 'metal' } : {}); D({ color: '#c79a66', finish: 'wood', frontColor: s.surface === 'slat' ? s.color || '#c79a66' : '#e8e2d5' }); }
    if (t === 'dryrack') D({ dryStyle: h > hi * 1.25 ? 'tower' : hi > 1600 ? 'wing' : 'x', color: '#eceeee', finish: 'metal' });
    if (t === 'dryrack' && s.dryStyle === 'tower') D({ legs: 'caster' });
    if (t === 'ironboard') D({ color: '#8fa7bf', finish: 'fabric', legColor: '#e9eaea', legFinish: 'metal' });
    if (t === 'suitcase') D({ color: '#4a5a6a', finish: 'paint' });
    if (t === 'storagebox') D({ boxLid: 'flat', clear: false, color: s.clear ? '#dfe8ee' : '#eceae4', topColor: s.clear ? '#f1f1ee' : s.color || '#eceae4', finish: 'paint' });
    if (t === 'carton') D({ boxLid: 'flat', color: '#c9a06c', finish: 'paint' });
    if (t === 'bin') {
      D({ surface: 'solid', round: Math.abs(w - d) < hi * .15 }); D({ boxLid: 'none' });
      D(s.surface === 'rattan' ? { color: '#c9a574', finish: 'fabric' } : s.surface === 'mesh' ? { color: '#2d2e31', finish: 'metal' } : s.surface === 'slat' ? { color: '#c79a66', finish: 'wood' } : { color: '#dfe1e3', finish: 'paint' });
    }
    if (t === 'ladder') D({ color: '#c9ccd0', finish: 'metal', legColor: '#2d2e31' });
    if (t === 'pole') { D({ round: true }); const m = mid(w, d, h); D(!s.round ? { color: '#d9b98a', finish: 'wood' } : m < 60 ? { color: '#2d2e31', finish: 'metal' } : { color: '#d8d2c6', finish: 'fabric' }); }
    if (t === 'aquarium') D({ legs: h > 900 ? 'plinth' : 'none', boxLid: 'none', color: '#2b2b2e', finish: 'paint' });
    if (t === 'trolley') D({ surface: 'solid', legs: 'caster', color: '#f0efeb', finish: 'paint' });
  },
  hint(s, q, num, w, d, h) { // 이름(q, 소문자)에서 읽을 수 있는 특징
    const t = s.type, set = (k, rows) => { const hit = rows.find(([r]) => r.test(q)); if (hit) s[k] = hit[1]; };
    if (['mirror', 'picture', 'rug'].includes(t)) set('outline', [[/아치/, 'arch'], [/타원|오발|oval/, 'oval'], [/원형|둥근|라운드|round/, 'round']]);
    if (['mirror', 'picture', 'whiteboard'].includes(t)) set('mirrorStand', [[/벽걸이|벽\s?거울/, 'wall'], [/이동식|바퀴/, 'wheels']]);
    if (t === 'picture' && /캔버스/.test(q)) s.finish = 'fabric';
    if (t === 'rack') { set('rackStyle', [[/커버|비키니/, 'cover'], [/a\s?자|a\s?형/, 'a'], [/코트|기둥|폴\s?(?:행거|옷걸이)|스탠드\s?옷걸이/, 'pole'], [/2\s?단|이단/, 'double'], [/2\s?중|이중|더블|두\s?줄/, 'twin']]); if (/선반/.test(q)) s.rackShelf = 'both'; }
    if (t === 'lamp') { set('lampStyle', [[/아치|아크|arc/, 'arc'], [/삼각|트라이포드|tripod/, 'tripod'], [/업라이트|간접/, 'torch']]); set('lampShade', [[/볼|구형|글로브/, 'globe']]); }
    if (t === 'plant') { set('plantStyle', [[/빈\s?화분|화분만/, 'none'], [/야자|팜|palm/, 'palm'], [/선인장/, 'cactus'], [/산세베리아|스투키/, 'snake'], [/고무나무|올리브|나무|벤자민|해피트리/, 'tree'], [/몬스테라/, 'bush']]); if (/화분\s?(?:받침대|스탠드|대)/.test(q)) s.legs = 'taper'; }
    if (t === 'partition') { const p = num(/(\d)\s*(?:폭|단|칸|연)/); if (p >= 1 && p <= 6) s.panels = p; set('surface', [[/라탄/, 'rattan'], [/유리|아크릴/, 'glass'], [/루버|갤러리|살/, 'slat'], [/메쉬|메시|철망|타공/, 'mesh']]); }
    if (t === 'dryrack') set('dryStyle', [[/타워|다단|\d\s*단/, 'tower'], [/날개|윙/, 'wing'], [/x\s?자|x\s?형|엑스/, 'x']]);
    if (t === 'suitcase' && /소프트|천\s?캐리어/.test(q)) s.finish = 'fabric';
    if (t === 'storagebox') { if (/투명/.test(q)) s.clear = true; if (/바퀴|이동식/.test(q)) s.legs = 'caster'; }
    if (t === 'bin') { set('surface', [[/라탄|바구니|바스켓|해초/, 'rattan'], [/철망|메쉬|메시|우산/, 'mesh']]); set('boxLid', [[/페달|분리수거/, 'flat'], [/쓰레기통|휴지통/, h > 400 ? 'swing' : 'none']]); }
    if (t === 'pole' && /각목|각재|몰딩|레일/.test(q)) s.round = false;
    if (t === 'aquarium' && /받침|축양장|스탠드|장\s?포함/.test(q)) s.legs = 'plinth';
    if (t === 'trolley') set('surface', [[/메쉬|메시|철망/, 'mesh'], [/원목|우드|나무/, 'slat']]);
  },
});
})(typeof window === 'undefined' ? globalThis : window);
