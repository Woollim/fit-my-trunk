// 가전: 냉장고, 세탁기, 에어컨, 주방 가전, TV와 모니터, 그 밖의 가전. 종류, 변수, 이름으로 알아보는 말, 기본 모양을 담는다. 그리는 법은 furn/appliance.js에 있다.
// 브라우저, 검사, 서버가 함께 쓰므로 화면 코드(DOM)와 three.js를 넣지 않는다.
(function (g) {
const { list } = g.Shape.lib;
// 냉장고 문 배치를 앞면 줄(front)로 바꾼 것. 그릴 때는 front만 본다
const DOORS = { one: ['P'], top: ['P3', 'P6'], bottom: ['P6', 'P4'], side: ['PP'], four: ['PP5', 'PP4'], drawer: ['PP5', 'D3'], drawers: ['PP5', 'D2', 'D2'], stack3: ['P5', 'D2', 'D2'] };
const K = {
  fridgeDoors: { one: '문 1개', top: '위 냉동 2도어', bottom: '아래 냉동 2도어', side: '양문형', four: '4도어', drawer: '위 양문에 아래 서랍 1', drawers: '위 양문에 아래 서랍 2', stack3: '문 1개에 아래 서랍 2' },
  doorExtra: { dispenser: '문에 얼음과 물 나오는 곳', homebar: '문 안의 작은 홈바 문', window: '속이 보이는 유리창' },
  washDoor: { chrome: '은색 테', dark: '검은 테', white: '흰 테', square: '네모난 검은 문' },
  controls: { top: '위쪽', front: '앞면', side: '문 옆', bottom: '아래쪽', none: '안 보임' },
  casing: { box: '각진 상자', soft: '모서리가 크게 둥근 상자', cylinder: '원통' },
  vent: { grille: '가로 줄', holes: '촘촘한 구멍이나 천 그릴', round: '동그란 바람 구멍', none: '안 보임' },
  carry: { none: '없음', handle: '위 손잡이', caster: '바퀴', both: '손잡이와 바퀴' },
  tvStand: { feet: '양쪽 발', center: '가운데 기둥과 받침', pole: '바닥에 세우는 긴 기둥', wall: '받침 없음' },
  fanHead: { blade: '날개와 둥근 망', circulator: '짧고 통통한 서큘레이터', tower: '날개 없는 기둥' },
  burner: { gas: '가스 화구와 삼발이', glass: '검은 유리 상판' },
};
g.Shape.family({
  types: {
    fridge: '냉장고, 스탠드형 김치냉장고', chestfreezer: '뚜껑을 위로 여는 김치냉장고, 냉동고', washer: '드럼 세탁기, 건조기', washtower: '세탁기 위에 건조기를 올린 타워', toploader: '통돌이 세탁기',
    aircon: '스탠드 에어컨', wallac: '벽걸이 에어컨', acunit: '에어컨 실외기', styler: '의류 관리기', dishwasher: '식기세척기', oven: '전자레인지, 오븐', cooktop: '가스레인지, 인덕션', ricecooker: '밥솥', airfryer: '바스켓형 에어프라이어',
    purifier: '공기청정기, 가습기', dehumid: '제습기', fan: '선풍기, 서큘레이터', waterpurifier: '정수기', tv: 'TV', monitor: '모니터', speaker: '스피커, 사운드바', pc: '컴퓨터 본체', printer: '프린터, 복합기',
    robovac: '로봇청소기와 스테이션', vacuum: '거치대에 세운 무선 청소기', appliance: '그 밖의 가전',
  },
  // 이름에서 종류 알아보기. 가장 뒤에서 끝나는 말이 이긴다. 같은 자리에서 끝나면 앞에 적은 것이 이기므로 좁은 말을 먼저 적는다. 셋째 칸이 1이면 다른 말이 없을 때만 본다
  names: [
    ['chestfreezer', /뚜껑형\s?(?:김치\s?)?냉장고|뚜껑형\s?냉동고|다목적\s?냉동고|chest\s?freezer/],
    ['fridge', /냉장고|냉동고|fridge|refrigerator|와인\s?셀러/],
    ['toploader', /통돌이(?:\s?세탁기)?|일반\s?세탁기|top\s?loader/],
    ['washtower', /워시\s?타워|wash\s?tower/],
    ['washer', /세탁기|건조기|washer|dryer/],
    ['wallac', /벽걸이(?:형)?\s?에어컨/],
    ['acunit', /실외기/],
    ['aircon', /에어컨|에어콘|냉난방기/],
    ['styler', /스타일러|에어드레서|의류\s?관리기/],
    ['dishwasher', /식기\s?세척기|식세기|dishwasher/],
    ['oven', /전자\s?레인지|오븐|microwave|oven/],
    ['cooktop', /가스\s?레인지|인덕션|하이라이트|전기\s?레인지|쿡탑/],
    ['ricecooker', /밥솥/],
    ['airfryer', /에어\s?프라이어/],
    ['purifier', /공기\s?청정기|가습기/],
    ['dehumid', /제습기/],
    ['fan', /선풍기|서큘레이터|써큘레이터|타워\s?팬/],
    ['waterpurifier', /정수기/],
    ['tv', /tv\b|티비|텔레비전/],
    ['monitor', /모니터|monitor/],
    ['speaker', /스피커|사운드\s?바|우퍼|speaker/],
    ['pc', /컴퓨터(?:\s?본체)?|데스크\s?탑|pc\s?본체/],
    ['printer', /복합기|프린터|printer/],
    ['robovac', /로봇\s?청소기/],
    ['vacuum', /청소기/],
    ['appliance', /히터|난로|온풍기|안마기|마사지기|커피\s?머신|토스터|믹서기|프로젝터|재봉틀|미싱|가전/],
  ],
  keys: { ...K, glassFront: 'flag', controlColor: 'color', drivers: [1, 4, 'int'] },
  rules: `가전: fridgeDoors(냉장고 문 배치: ${list(K.fridgeDoors)}), doorExtra(${list(K.doorExtra)}), glassFront(앞면이 유리처럼 반짝이면 true), washDoor(세탁기 문: ${list(K.washDoor)}), controls(조작부와 표시창 자리: ${list(K.controls)}), controlColor(조작부 색)
  - 가전: casing(몸통: ${list(K.casing)}), vent(바람 구멍: ${list(K.vent)}), carry(${list(K.carry)}), tvStand(TV와 모니터 받침: ${list(K.tvStand)}), fanHead(${list(K.fanHead)}), burner(${list(K.burner)}), drivers(스피커 유닛 수)`,
  fill(s, w, d, h, D, n) { // 빈 항목을 이 종류의 흔한 모양으로 채운다. D는 비어 있는 항목만 채운다
    const t = s.type, white = '#f3f3f1';
    if (t === 'fridge') D({ front: DOORS[s.fridgeDoors] || (w > 750 ? ['PP3', 'PP2'] : h > 1200 ? ['P2', 'P3'] : ['P']), handle: 'gap', legs: 'plinth', color: '#dfe1e3', finish: s.glassFront ? 'paint' : 'metal', controls: 'none' });
    if (t === 'chestfreezer') D({ color: '#f1f2f3', finish: 'paint', controls: 'front' });
    if (t === 'washer' || t === 'washtower') D({ color: '#f2f3f4', finish: 'paint', washDoor: 'chrome', controls: 'top' });
    if (t === 'toploader') D({ color: '#eef0f1', finish: 'paint', controls: 'top' });
    if (t === 'aircon') D({ color: white, finish: 'paint', casing: 'soft', vent: s.casing === 'cylinder' ? 'round' : 'grille', controls: 'front' });
    if (t === 'wallac') D({ color: '#f6f6f4', finish: 'paint' });
    if (t === 'acunit') D({ color: '#e6e4dd', finish: 'paint' });
    if (t === 'styler') D({ color: '#2e2b2b', finish: 'paint', glassFront: true, controls: 'front' });
    if (t === 'dishwasher') D({ color: '#d9dbdd', finish: 'metal', controls: 'top', handle: 'bar' });
    if (t === 'oven') D({ color: '#eceded', finish: 'paint', controls: w > h * 1.45 ? 'side' : 'top', handle: 'bar' });
    if (t === 'cooktop') { D({ burner: h > 110 ? 'gas' : 'glass' }); D(s.burner === 'gas' ? { color: '#d8dadc', finish: 'metal' } : { color: '#1b1c1f', finish: 'paint' }); }
    if (t === 'ricecooker') D({ color: '#f0f0ee', finish: 'paint' });
    if (t === 'airfryer') D({ color: '#26272a', finish: 'paint' });
    if (t === 'purifier') D({ color: '#f4f4f2', finish: 'paint', casing: Math.abs(w - d) < w * .15 && h > w * 1.3 ? 'soft' : 'box', vent: 'holes', controls: 'top', carry: 'none' });
    if (t === 'dehumid') D({ color: '#f3f4f4', finish: 'paint', casing: 'box', vent: 'grille', controls: 'top', carry: 'both' });
    if (t === 'fan') D({ color: '#f1f1ef', finish: 'paint', fanHead: h < 700 ? 'circulator' : 'blade' });
    if (t === 'waterpurifier') D({ color: '#f5f5f3', finish: 'paint', controls: 'top' });
    if (t === 'tv') D({ color: '#17181b', finish: 'paint', tvStand: d > 90 ? (w > 800 ? 'feet' : 'center') : 'wall' });
    if (t === 'monitor') D({ color: '#1c1d20', finish: 'paint', tvStand: d > 90 ? 'center' : 'wall' });
    if (t === 'speaker') D({ color: '#2a2b2e', finish: 'paint', drivers: Math.max(1, Math.min(4, Math.round(h / Math.max(1, w) / .85))), vent: 'none' });
    if (t === 'pc') D({ color: '#1e1f22', finish: 'paint', vent: 'holes', glassFront: false });
    if (t === 'printer') D({ color: '#e9e9e7', finish: 'paint' });
    if (t === 'robovac') D({ color: '#f2f2f0', finish: 'paint' });
    if (t === 'vacuum') D({ color: '#8a8f98', finish: 'paint' });
    if (t === 'appliance') D({ color: '#eceded', finish: 'paint', casing: 'box', controls: 'front', vent: h > w * 1.3 ? 'grille' : 'none', carry: 'none' });
    if (g.Shape.TYPES[t] && this.types[t]) D({ controlColor: '#15181c' });
  },
  hint(s, q, num, w, d, h) { // 이름(q, 소문자)에서 읽을 수 있는 특징
    const doors = num(/(\d)\s*(?:도어|문|door)/), t = s.type;
    if (t === 'fridge') {
      if (/김치|냉동고/.test(q) && !/스탠드/.test(q) && h <= 1000 && w >= h * .7) { s.type = 'chestfreezer'; return; }
      if (doors) s.front = doors >= 4 ? ['PP3', 'PP2'] : doors === 3 ? ['PP3', 'D2'] : w > 750 ? ['PP'] : doors === 2 ? ['P2', 'P3'] : ['P'];
      else if (/양문/.test(q)) s.fridgeDoors = 'side'; else if (/김치/.test(q) && h > 1000) s.fridgeDoors = w > 700 ? 'drawers' : 'stack3';
      if (/디스펜서|얼음\s?정수기/.test(q)) s.doorExtra = 'dispenser'; else if (/홈바/.test(q)) s.doorExtra = 'homebar'; else if (/와인|쇼케이스/.test(q)) s.doorExtra = 'window';
      if (/비스포크|오브제|글라스|글램|유리/.test(q)) s.glassFront = true;
    }
    if (t === 'washer' && /타워|건조기.{0,6}세탁기|세탁기.{0,6}건조기/.test(q) && h > w * 1.6) s.type = 'washtower';
    if (t === 'aircon' && (h < w || /벽걸이/.test(q))) s.type = 'wallac';
    if (t === 'aircon' && /원통|타워|듀얼|무풍/.test(q)) s.casing = /무풍/.test(q) ? 'soft' : 'cylinder';
    if (t === 'purifier' && /360|원통|타워/.test(q)) s.casing = 'cylinder';
    if (t === 'fan') { if (/서큘|써큘/.test(q)) s.fanHead = 'circulator'; if (/타워/.test(q)) s.fanHead = 'tower'; }
    if (t === 'cooktop') s.burner = /가스/.test(q) ? 'gas' : 'glass';
    if ((t === 'tv' || t === 'monitor') && /벽걸이/.test(q)) s.tvStand = 'wall';
    if (t === 'tv' && /이동식|스탠바이미/.test(q)) s.tvStand = 'pole';
    if (t === 'pc' && /강화\s?유리|어항/.test(q)) s.glassFront = true;
  },
});
})(typeof window === 'undefined' ? globalThis : window);
