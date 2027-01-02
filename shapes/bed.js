// 침대와 매트리스. 종류, 변수, 이름으로 알아보는 말, 기본 모양을 담는다. 그리는 법은 furn/bed.js에 있다.
// 브라우저, 검사, 서버가 함께 쓰므로 화면 코드(DOM)와 three.js를 넣지 않는다.
(function (g) {
// 머리판과 옆틀이 있는 침대. 머리판, 하부, 침구 항목을 함께 쓴다
const FRAMED = ['bed', 'lowbed', 'platformbed', 'stonebed', 'daybed', 'bedhead'];
const ALL = [...FRAMED, 'mattress', 'topper', 'bunk', 'loftbed', 'crib', 'bumperbed', 'foldbed', 'campcot', 'motionbed'];
g.Shape.family({
  types: {
    mattress: '매트리스', topper: '토퍼나 접이식 매트리스(얇거나, 말았거나, 3단으로 접은 것)',
    bed: '침대(다리나 서랍 위에 매트리스를 얹는 보통 침대. 프레임만 있어도)', lowbed: '저상형 침대(바닥에 붙은 낮고 넓은 틀)', platformbed: '평상형 침대(넓은 평판 위에 매트리스를 올림)',
    stonebed: '돌침대·흙침대(매트리스 대신 단단한 판)', motionbed: '모션 베드(등이나 다리 쪽이 꺾여 올라감)', daybed: '데이베드(긴 쪽에 등판, 양 끝에 팔걸이)',
    bunk: '2층 침대', loftbed: '벙커 침대(위만 침대, 아래는 비었거나 책상)', crib: '아기 침대(사방이 살)', bumperbed: '범퍼 침대(푹신한 벽으로 둘러싼 아기 매트)',
    foldbed: '접이식 간이침대(철제 틀, 바퀴)', campcot: '야전침대(천을 당겨 건 캠핑용)', bedhead: '침대 머리판만',
  },
  // 이름에서 종류 알아보기. 가장 뒤에서 끝나는 말이 이긴다. 같은 자리에서 끝나면 위에 적은 것이 이긴다. 셋째 칸이 1이면 다른 말이 없을 때만 본다
  names: [
    ['topper', /토퍼|topper|(?:접이식?|3단|삼단)\s?매트(?:리스)?/],
    ['mattress', /매트리스|mattress/],
    ['bunk', /(?:2|이)층\s?침대|bunk\s?bed/],
    ['loftbed', /(?:벙커|로프트)\s?침대(?:\s?(?:책상|데스크)형?)?|벙커|loft\s?bed/],
    ['lowbed', /저상형?\s?(?:패밀리\s?)?(?:침대|프레임)|패밀리\s?침대|low\s?bed/],
    ['platformbed', /평상형?\s?침대|평상|매트리스\s?(?:깔판|받침|파운데이션)|깔판/],
    ['stonebed', /(?:돌|흙|옥|온돌|황토)\s?침대|stone\s?bed/],
    ['motionbed', /모션\s?베드(?:.*침대)?|모션\s?침대|전동\s?침대|adjustable\s?bed/],
    ['daybed', /데이\s?베드|day\s?bed/],
    ['bumperbed', /범퍼\s?(?:침대|베드)/],
    ['crib', /(?:아기|신생아|베이비)\s?침대|crib\b/],
    ['foldbed', /(?:접이식?|간이|폴딩)\s?(?:침대|베드)|라꾸라꾸/],
    ['campcot', /야전\s?침대|캠핑\s?(?:침대|코트)|camp(?:ing)?\s?cot/],
    ['bedhead', /침대\s?헤드(?:보드)?|헤드\s?보드|headboard/],
    ['bed', /(?:^|[^받])침대|bed\b/],
  ],
  keys: {
    mattress: 'flag', headboard: 'flag',
    headStyle: { panel: '통판', cushion: '푹신한 천이나 가죽', slat: '세로살', rail: '가로 널', rattan: '라탄', shelf: '선반이 있는 두꺼운 머리판', arch: '위가 둥근 아치', wing: '양옆이 앞으로 감싸는 날개', metal: '철제 봉', none: '없음' },
    headTuft: { plain: '민무늬', button: '단추 누빔', channel: '세로 골', grid: '바둑판 누빔' },
    headHeight: { low: '매트리스 위로 조금', mid: '보통', high: '높이 솟음' },
    footboard: { none: '없음', low: '낮은 발판', high: '머리판을 닮은 높은 발판' },
    bedBase: { legs: '다리로 띄움', box: '바닥까지 막힘', drawers: '옆에 서랍', float: '안쪽으로 들어간 받침' },
    bedDrawers: [1, 4, 'int'],
    bedGuard: { none: '없음', one: '한쪽', both: '양쪽' },
    mattressThick: { thin: '얇음', mid: '보통', thick: '두꺼움' },
    bedding: { bare: '매트리스만', duvet: '이불', throw: '이불과 발치 덮개' },
    pillows: [0, 4, 'int'],
    bedLadder: { left: '왼쪽', right: '오른쪽', end: '발치 쪽' },
    loftUnder: { open: '비어 있음', desk: '책상', storage: '옷장이나 수납장' },
    bedTilt: { flat: '평평함', head: '등만 올림', both: '등과 다리를 올림' },
    bedFold: { flat: '펼침', folded: '접음', rolled: '말음' },
  },
  rules: `침대: headStyle(머리판: panel 통판, cushion 쿠션, slat 세로살, rail 가로 널, rattan 라탄, shelf 선반형, arch 아치, wing 양옆 날개, metal 철제 봉, none 없음), headTuft(쿠션 누빔: plain|button 단추|channel 세로 골|grid 바둑판), headHeight(low|mid|high), footboard(발판 none|low|high), bedBase(하부: legs 다리, box 막힘, drawers 서랍, float 들어간 받침), bedDrawers(한쪽 서랍 수), bedGuard(옆 가드 none|one|both), mattress(매트리스가 올라가 있음), mattressThick(thin|mid|thick), bedding(bare 매트리스만|duvet 이불|throw 발치 덮개까지), pillows(베개나 등 쿠션 수), seatColor(이불 색)
  - 2층·벙커 침대: bedLadder(사다리 left|right|end), loftUnder(벙커 아래 open|desk|storage). 모션 베드: bedTilt(flat|head|both). 토퍼·접이식 침대: bedFold(flat 펼침|folded 접음|rolled 말음)`,
  fill(s, w, d, h, D, n) { // 빈 항목을 이 종류의 흔한 모양으로 채운다. D는 비어 있는 항목만 채운다
    const t = s.type; if (!ALL.includes(t)) return;
    const narrow = Math.min(w, d), soft = s.finish === 'fabric' || s.finish === 'leather', [a, b, c] = [w, d, h].sort((p, q) => p - q);
    if (t === 'mattress') D({ color: '#f3f1ec', finish: 'fabric' });
    if (t === 'topper') D({ color: '#f1efe9', finish: 'fabric', bedFold: a >= 150 && b < a * 1.4 && c > b * 1.8 ? 'rolled' : a >= 170 && c < 1500 ? 'folded' : 'flat' });
    if (t === 'bed') { D({ headboard: true, mattress: h > 380, color: '#c79a66', finish: s.color ? 'paint' : 'wood', legs: 'block' }); D({ bedBase: s.front ? 'drawers' : ['none', 'plinth'].includes(s.legs) ? 'box' : 'legs' }); }
    if (t === 'lowbed') D({ headboard: h > 450, mattress: h > 260, bedBase: 'box', headHeight: 'low', color: '#d8c3a0', finish: s.color ? 'paint' : 'wood' });
    if (t === 'platformbed') D({ headboard: h > 500, mattress: h > 330, bedBase: 'legs', legs: 'block', color: '#c49a68', finish: s.color ? 'paint' : 'wood' });
    if (t === 'stonebed') D({ headboard: h > 450, mattress: false, bedBase: 'box', footboard: 'low', pillows: 0, color: '#6d4a34', finish: 'wood', topColor: '#d8d0bf' });
    if (t === 'motionbed') D({ mattress: true, bedTilt: 'both', color: '#5c6068', finish: 'fabric', legs: 'metal', legColor: '#2b2b2e', pillows: 1 });
    if (t === 'daybed') D({ mattress: true, color: '#f4f3ef', finish: 'paint', headStyle: soft ? 'cushion' : s.finish === 'metal' ? 'metal' : 'slat', bedBase: 'legs', legs: 'block', pillows: 3 });
    if (t === 'bunk' || t === 'loftbed') D({ mattress: true, color: '#e3c79b', finish: s.color ? 'paint' : 'wood', headStyle: 'rail', bedLadder: 'right', loftUnder: 'open', pillows: 1 });
    if (t === 'crib') D({ mattress: true, color: '#f4f3ef', finish: 'paint', legs: 'caster', headStyle: 'slat', bedBase: 'legs' });
    if (t === 'bumperbed') D({ color: '#eadfce', finish: 'leather' });
    if (t === 'foldbed') D({ mattress: true, color: '#4b5563', finish: 'fabric', legs: 'caster', legColor: '#b9bcc0', bedFold: h > 700 && narrow < 650 ? 'folded' : 'flat' });
    if (t === 'campcot') D({ color: '#5f6b4e', finish: 'fabric', legs: 'metal', legColor: '#3a3d40' });
    if (t === 'bedhead') D({ color: '#c79a66', finish: s.color ? 'paint' : 'wood' });
    if (FRAMED.includes(t)) D({ headStyle: soft ? 'cushion' : s.finish === 'metal' ? 'metal' : 'panel', headTuft: 'plain', headHeight: 'mid', footboard: 'none', bedBase: 'legs', bedDrawers: 2, bedGuard: 'none', pillows: narrow > 1250 ? 2 : 1 });
    D({ mattressThick: 'mid', bedding: 'duvet' });
  },
  hint(s, q, num, w, d, h) { // 이름(q, 소문자)에서 읽을 수 있는 특징
    const t = s.type; if (!ALL.includes(t)) return;
    if (/매트리스\s*(?:제외|별도|없|미포함)/.test(q) || (/프레임/.test(q) && !/매트리스/.test(q))) s.mattress = false; else if (/매트리스\s*포함/.test(q)) s.mattress = true;
    if (FRAMED.includes(t)) {
      if (t === 'bed' && /수납|서랍/.test(q)) s.bedBase = 'drawers';
      if (/헤드\s?없|헤드리스|무헤드/.test(q)) s.headboard = false;
      if (/라탄/.test(q)) s.headStyle = 'rattan'; else if (/철제|스틸|아이언|iron|steel/.test(q)) { s.headStyle = 'metal'; s.finish = 'metal'; } else if (/led|조명|선반\s?헤드|수납\s?헤드/.test(q)) s.headStyle = 'shelf'; else if (/아치/.test(q)) s.headStyle = 'arch';
      if (/가드/.test(q)) s.bedGuard = 'one';
      if (/호텔/.test(q)) s.mattressThick = 'thick';
    }
    if (t === 'loftbed') { if (/책상|데스크/.test(q)) s.loftUnder = 'desk'; else if (/옷장|수납/.test(q)) s.loftUnder = 'storage'; }
    if (t === 'topper') { if (/롤|말아|압축/.test(q)) s.bedFold = 'rolled'; else if (/3단|삼단|접이/.test(q)) s.bedFold = 'folded'; }
    if (t === 'foldbed' && /접은|접힌/.test(q)) s.bedFold = 'folded';
  },
});
})(typeof window === 'undefined' ? globalThis : window);
