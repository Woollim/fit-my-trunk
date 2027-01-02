// 책상, 식탁, 화장대, 테이블. 종류, 변수, 이름으로 알아보는 말, 기본 모양을 담는다. 그리는 법은 furn/table.js에 있다.
// 브라우저, 검사, 서버가 함께 쓰므로 화면 코드(DOM)와 three.js를 넣지 않는다.
(function (g) {
const { list } = g.Shape.lib;
// 고르는 값. 설명은 무료 AI가 사진만 보고 고를 수 있게 짧게 적는다
const TOP = { rect: '직사각', soft: '모서리가 둥근 사각', capsule: '양 끝이 반원', oval: '원이나 타원', half: '반달' };
const LOOK = { glass: '투명 유리', darkglass: '검은 유리', marble: '밝은 대리석', stone: '어두운 돌이나 세라믹', slat: '살을 이어 붙인 롤 상판' };
const EDGE = { thin: '얇은', thick: '두꺼운', bevel: '아래를 비스듬히 깎은' };
const BASE = { corner: '네 귀퉁이 다리', slab: '양쪽 판', aframe: '양쪽 A자', xframe: '양쪽 X자', trestle: '양쪽 기둥과 발을 가로대로 이음', tframe: '양쪽 ㅗ자 기둥', zframe: '양쪽 Z자', uframe: '양쪽 ㅁ자 틀', column: '가운데 기둥과 둥근 받침', cross: '가운데 기둥과 십자 발', double: '기둥 둘', cbase: '한쪽 기둥인 C자' };
const BAR = { none: '없음', side: '양옆 다리 사이', h: '양옆과 가운데를 이은 H자', box: '네 면 둘레' };
const APRON = { none: '없음', slim: '얇은', deep: '넓은' };
const HUTCH = { none: '없음', monitor: '낮은 모니터 선반', shelf: '기둥에 얹은 선반', book: '책장', peg: '타공판', carrel: '세 면 칸막이' };
const SIDE = { left: '왼쪽', right: '오른쪽' };
const LEAF = { none: '없음', mid: '가운데 이음판', drop: '양옆 날개를 내려 접음' };
const MIRROR = { none: '없음', rect: '사각', round: '원', arch: '아치', triple: '삼면' };
const MINE = ['vanity', 'desk', 'table', 'lowtable', 'foldtable', 'standdesk', 'ldesk', 'hdesk', 'carrel', 'pcdesk', 'consoletable', 'sidetable', 'extable', 'bartable', 'camptable', 'islandtable', 'nesttable'];
g.Shape.family({
  types: {
    vanity: '화장대', desk: '책상', table: '식탁, 테이블',
    lowtable: '바닥에 앉아 쓰는 좌식 테이블, 밥상', foldtable: '다리를 접는 접이식 테이블', standdesk: '높이 조절 책상', ldesk: 'ㄱ자 책상', hdesk: '옆에 키 큰 책장이 붙은 h형 책상', carrel: '칸막이가 둘러싼 독서실 책상', pcdesk: '게이밍 책상',
    consoletable: '벽에 붙이는 좁고 긴 콘솔', sidetable: '소파나 침대 옆 작은 사이드 테이블', extable: '상판을 늘리는 확장 식탁', bartable: '서서 쓰는 높은 바 테이블', camptable: '캠핑 테이블', islandtable: '아래가 수납장인 아일랜드 식탁', nesttable: '크고 작은 것을 겹쳐 두는 네스팅 테이블',
  },
  // 이름에서 종류 알아보기. 가장 뒤에서 끝나는 말이 이긴다. 같은 자리에서 끝나면 위에 적은 것이 이긴다. 셋째 칸이 1이면 다른 말이 없을 때만 본다
  names: [
    ['lowtable', /좌식\s?(?:테이블|책상|탁자|식탁)|밥상|교자상|좌탁|찻상|다과상|소반/],
    ['foldtable', /(?:접이식|폴딩)\s?(?:테이블|책상|탁자)/],
    ['standdesk', /모션\s?데스크|(?:높이\s?조절|전동|스탠딩)\s?(?:책상|데스크)|standing\s?desk/],
    ['ldesk', /[ㄱㄴl]\s?자\s?(?:형\s?)?(?:책상|데스크)|코너\s?(?:책상|데스크)/],
    ['hdesk', /h\s?(?:형|자)\s?(?:책상|데스크)|책장형?\s?책상/],
    ['carrel', /(?:독서실|칸막이|스터디)\s?(?:책상|데스크)/],
    ['pcdesk', /게이밍\s?(?:책상|데스크|테이블)/],
    ['consoletable', /콘솔(?:\s?테이블)?|console/],
    ['sidetable', /보조\s?(?:테이블|탁자)|티\s?테이블|베드\s?테이블/],
    ['extable', /(?:확장형?|익스텐션|버터플라이)\s?(?:식탁|테이블)/],
    ['bartable', /(?:^|\s)(?:홈\s?)?바\s?테이블|(?:입식|하이|스탠딩)\s?테이블|홈바/],
    ['camptable', /(?:캠핑용?|롤|피크닉|igt)\s?(?:테이블|식탁|탁자)/],
    ['islandtable', /아일랜드(?:\s?(?:식탁|테이블))?/],
    ['nesttable', /(?:네스팅|네스트|겹침)\s?테이블/],
    ['vanity', /화장대|vanity/],
    ['desk', /책상|데스크|desk/],
    ['table', /식탁|테이블|table|탁자|받침대/],
  ],
  keys: { left: 'rows', right: 'rows', mid: 'row', screen: 'color', shelf: 'flag', midLeg: 'flag', topShape: TOP, topLook: LOOK, topEdge: EDGE, tableBase: BASE, stretcher: BAR, apron: APRON, hutch: HUTCH, deskSide: SIDE, leaf: LEAF, vanityMirror: MIRROR, keyTray: 'flag', legsFolded: 'flag' },
  rules: `책상과 테이블: 책상 아래 서랍장은 left나 right에 front와 같은 방식으로, 상판 바로 밑 서랍은 mid에 "D". screen(책상 가림판 색 "#rrggbb"). shelf(상판 아래 선반), midLeg(가운데 다리), keyTray(키보드 받침), legsFolded(다리를 접어 둔 상태)는 해당할 때만 true
  - topShape(상판을 위에서 본 모양): ${list(TOP)} / topLook(상판이 나무나 단색 판이 아닐 때만): ${list(LOOK)} / topEdge(상판 옆면): ${list(EDGE)} / leaf(확장 식탁): ${list(LEAF)}
  - tableBase(다리 배치. legs는 corner일 때의 다리 모양이다): ${list(BASE)} / stretcher(다리를 잇는 가로대): ${list(BAR)} / apron(상판 밑 테두리 판): ${list(APRON)}
  - hutch(책상 상판 위에 올린 것): ${list(HUTCH)} / vanityMirror(화장대 거울): ${list(MIRROR)} / deskSide(ㄱ자 책상의 꺾인 쪽, h형 책상의 책장 쪽, C자 다리의 기둥 쪽): left, right`,
  fill(s, w, d, h, D, n) { // 빈 항목을 이 종류의 흔한 모양으로 채운다. D는 비어 있는 항목만 채운다
    const t = s.type, wood = { color: '#c79a66', finish: s.color ? 'paint' : 'wood' }, black = '#2b2c2f', same = Math.abs(w - d) < 80, curved = s.round || (s.topShape && s.topShape !== 'rect');
    if (!MINE.includes(t)) return;
    // 틀로 된 다리는 대개 철제다. legs가 비면 다리를 그리지 않으므로 함께 채운다
    if (['tframe', 'zframe', 'uframe', 'cbase', 'cross'].includes(s.tableBase)) D({ legs: s.tableBase === 'uframe' ? 'sled' : 'metal' });
    if (t === 'vanity') D({ mid: 'DD', handle: 'knob', legs: 'taper', color: '#efede7' });
    if (t === 'desk') D({ legs: 'metal', color: '#efede7', legColor: '#d7d9dc' });
    if (t === 'table') D({ legs: s.round && w < 1000 && !s.tableBase ? 'pedestal' : 'block', color: '#c79a66', finish: s.color ? 'paint' : 'wood' });
    if (t === 'lowtable') D({ legs: 'block', topShape: curved ? undefined : 'soft', ...wood });
    if (t === 'foldtable') D({ tableBase: 'uframe', legs: 'sled', topEdge: 'thick', color: '#e9e7e2', legColor: '#7b7f85' });
    if (t === 'standdesk') D({ tableBase: 'tframe', legs: 'metal', legColor: black, color: '#d8c3a0', finish: s.color ? 'paint' : 'wood' });
    if (t === 'ldesk') D({ legs: 'metal', color: '#efede7', legColor: '#d7d9dc' });
    if (t === 'hdesk') D({ legs: 'panel', color: '#efede7' });
    if (t === 'carrel') D({ hutch: 'carrel', tableBase: 'slab', legs: 'panel', color: '#efede7' });
    if (t === 'pcdesk') D({ tableBase: 'zframe', legs: 'metal', color: '#2a2b2e', legColor: '#1f2023' });
    if (t === 'consoletable') D({ legs: 'metal', legColor: black, ...wood });
    if (t === 'sidetable') D(same && !s.tableBase ? { topShape: curved ? undefined : 'oval', legs: 'taper', ...wood } : { topShape: curved ? undefined : 'soft', legs: 'taper', shelf: !s.tableBase && h > 480 ? true : undefined, ...wood });
    if (t === 'extable') D({ leaf: 'mid', legs: 'block', ...wood });
    if (t === 'bartable') D(Math.max(w, d) < 900 ? { tableBase: 'column', topShape: curved ? undefined : same ? 'oval' : 'soft', legs: 'metal', legColor: black, ...wood } : { legs: 'metal', stretcher: 'box', legColor: black, ...wood });
    if (t === 'camptable') D({ tableBase: 'xframe', topLook: 'slat', legs: 'metal', legColor: '#a4a8ad', color: '#cfa873', finish: s.color ? 'paint' : 'wood' });
    if (t === 'islandtable') D({ front: ['D'.repeat(Math.min(4, n(w, 600))), 'P'.repeat(Math.min(6, n(w, 450))) + '2'], handle: 'gap', legs: 'plinth', color: '#efede7', topColor: '#c79a66', topFinish: 'wood' });
    if (t === 'nesttable') D({ legs: 'metal', legColor: black, topShape: curved ? undefined : same ? 'oval' : 'soft', ...wood });
    for (const k in s) if (s[k] === undefined) delete s[k];
  },
  hint(s, q, num, w, d, h) { // 이름(q, 소문자)에서 읽을 수 있는 특징
    if (!MINE.includes(s.type)) return;
    if (s.type === 'desk' && /서랍/.test(q)) s.right = ['D', 'D', 'D2'];
    if (/유리/.test(q)) s.topLook = /블랙|검정|검은|강화\s?블랙/.test(q) ? 'darkglass' : 'glass';
    else if (/대리석|마블|세라믹|스톤|포세린/.test(q)) s.topLook = /블랙|검정|검은|그레이|회색/.test(q) ? 'stone' : 'marble';
    if (/타원|오벌/.test(q)) s.topShape = 'oval'; else if (/반달|반원/.test(q)) s.topShape = 'half';
    if (/2\s?단/.test(q) && ['table', 'sidetable', 'lowtable'].includes(s.type)) s.shelf = true;
    if (/왼쪽|좌측|좌형/.test(q)) s.deskSide = 'left'; else if (/오른쪽|우측|우형/.test(q)) s.deskSide = 'right';
  },
});
})(typeof window === 'undefined' ? globalThis : window);
