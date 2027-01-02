// 소파 묶음: 소파, 1인 소파, 리클라이너, 윙체어, 소파베드, 빈백, 모듈 소파, 오토만, 데이베드 소파, 좌식 소파, 안마의자, 벤치 소파, 코너 소파, 셰이즈 롱.
// 종류, 변수, 이름으로 알아보는 말, 기본 모양을 담는다. 그리는 법은 furn/sofa.js에 있다.
// 브라우저, 검사, 서버가 함께 쓰므로 화면 코드(DOM)와 three.js를 넣지 않는다.
(function (g) {
// 좌석 수를 적는 종류
const SEATED = ['sofa', 'cornersofa', 'recliner', 'sofabed', 'sofamodule', 'sofabench', 'floorsofa'];
g.Shape.family({
  types: {
    armchair: '1인 소파, 안락의자', sofa: '소파(2인 이상, 카우치형 포함)', cornersofa: 'ㄱ자 코너 소파(양쪽 모두 등받이)', recliner: '리클라이너(두툼하고 등받이가 젖혀짐)', wingchair: '윙체어(높은 등받이 양옆에 날개)',
    sofabed: '소파베드(등받이를 눕혀 침대로)', sofamodule: '모듈 소파 한 칸', sofabench: '벤치 소파(팔걸이 없이 얇고 긴 것)', floorsofa: '좌식 소파(다리 없이 바닥에)', daysofa: '데이베드 소파(등과 양옆 틀 안에 매트리스)',
    chaiselongue: '셰이즈 롱(한쪽 끝에만 등받이가 있는 긴 의자)', ottoman: '오토만, 푹신한 발받침', beanbag: '빈백', massagechair: '안마의자',
  },
  // 이름에서 종류 알아보기. 가장 뒤에서 끝나는 말이 이기고, 같은 자리에서 끝나면 위에 적은 것이 이긴다. 셋째 칸이 1이면 다른 말이 없을 때만 본다
  names: [
    ['massagechair', /안마\s?의자|마사지\s?(?:의자|체어)|massage\s?chair/],
    ['wingchair', /윙\s?(?:체어|백(?:\s?(?:체어|소파))?)|wing\s?(?:back\s?)?chair/],
    ['beanbag', /빈\s?백(?:\s?(?:소파|체어|의자))?|bean\s?bag/],
    ['floorsofa', /(?:좌식|바닥)\s?(?:[^\d+]*\s)?소파|floor\s?sofa/],
    ['sofabed', /(?:소파|쇼파)\s?베드|접이식\s?소파|sofa\s?bed|futon/],
    ['sofamodule', /모듈(?:형|러)?\s?(?:[^\d+]*\s)?소파|modular\s?sofa/],
    ['daysofa', /데이\s?베드\s?소파|소파\s?데이\s?베드/], ['daysofa', /데이\s?베드|daybed/, 1],
    ['sofabench', /벤치\s?소파|소파\s?벤치|카페\s?소파/],
    ['chaiselongue', /[셰쉐]이즈\s?(?:롱|라운지)|chaise\s?lo\w+|카우치\s?단품/],
    ['ottoman', /오토만|풋\s?스툴|푸프|ottoman|pouf/],
    ['armchair', /(?:^|[^\d])1인\s?(?:용)?\s?(?:[^\d+]*\s)?소파|암체어|안락의자|라운지\s?체어|흔들\s?의자|arm\s?chair/],
    ['recliner', /리클라이너(?:\s?(?:소파|체어|의자))?|recliner/],
    ['cornersofa', /(?:코너|ㄱ자|l자|l형)(?:형)?\s?(?:[^\d+]*\s)?소파|corner\s?sofa|sectional/],
    ['sofa', /소파|쇼파|sofa|couch|카우치/],
  ],
  keys: {
    seats: [1, 5, 'int'], chaise: { left: '왼쪽', right: '오른쪽' },
    sofaArm: { square: '각지고 두툼함', round: '둥글게 말림', slim: '얇은 판', slope: '앞으로 낮아짐', pillow: '쿠션처럼 볼록함', wood: '나무 틀', none: '없음' },
    backCushion: { seat: '좌석마다 하나', loose: '느슨하게 기대 놓은 쿠션', tight: '등받이와 한 몸' },
    seatCushion: { split: '좌석마다 하나', bench: '통으로 하나', tight: '틀과 한 몸' },
    backHeight: { low: '팔걸이와 비슷하게 낮음', mid: '보통', high: '머리까지 높음' },
    tufting: { none: '없음', button: '단추로 누빔', channel: '세로 골', grid: '격자 누빔' },
    bagShape: { round: '둥근 공', pear: '위가 뾰족한 물방울', chair: '등받이가 솟은 의자 모양', flat: '납작한 방석' },
    pillows: [0, 4, 'int'], piping: 'flag', skirt: 'flag', headrests: 'flag', footrest: 'flag', unfolded: 'flag',
  },
  rules: `소파류: seats(좌석 수), chaise(카우치나 코너가 뻗은 쪽, 셰이즈 롱의 등받이 쪽. 앞에서 볼 때 left나 right), sofaArm(팔걸이. square 각지고 두툼, round 둥글게 말림, slim 얇은 판, slope 앞으로 낮아짐, pillow 쿠션처럼 볼록, wood 나무 틀, none 없음), backCushion(등 쿠션. seat 좌석마다, loose 느슨한 쿠션, tight 등받이와 한 몸), seatCushion(split 좌석마다, bench 통으로, tight 틀과 한 몸), backHeight(low, mid, high), tufting(none, button 단추, channel 세로 골, grid 격자)
  - 소파류 참거짓과 숫자: pillows(올려 둔 쿠션 수 0~4), piping(쿠션 테두리에 다른 색 줄), skirt(천이 바닥까지 내려와 다리를 가림), headrests(좌석마다 머리받침), footrest(발받침이 펴져 있음), unfolded(소파베드를 침대로 편 상태, 리클라이너를 눕힌 상태). 빈백은 bagShape(round 공, pear 물방울, chair 의자 모양, flat 납작)`,
  fill(s, w, d, h, D, n) { // 빈 항목을 이 종류의 흔한 모양으로 채운다. D는 비어 있는 항목만 채운다
    const t = s.type, wide = Math.min(5, n(w - 300, 680)), open = Math.min(4, n(w, 700));
    if (!(t in this.types)) return;
    if (s.arms === false) D({ sofaArm: 'none' });
    if (t === 'armchair') D({ seats: 1, legs: 'taper', color: '#b9b1a4', finish: 'fabric', legColor: '#b98a5a' });
    if (t === 'sofa') D({ seats: wide, legs: 'block', color: '#a9a59c', finish: 'fabric', legColor: '#4a3a30' });
    if (t === 'cornersofa') D({ seats: wide, chaise: 'right', legs: 'block', color: '#a9a59c', finish: 'fabric', legColor: '#4a3a30' });
    if (t === 'recliner') D({ seats: w < 1150 ? 1 : Math.min(4, n(w - 300, 700)), legs: 'none', color: '#6a5446', finish: 'leather', sofaArm: 'pillow', headrests: true });
    if (t === 'wingchair') D({ seats: 1, legs: 'taper', color: '#7f8a78', finish: 'fabric', legColor: '#6d4a34', sofaArm: 'round', backHeight: 'high', backCushion: 'tight' });
    if (t === 'sofabed') D({ seats: open, legs: 'metal', color: '#7d8288', finish: 'fabric', legColor: '#2b2d31', sofaArm: 'none', backCushion: 'tight', seatCushion: 'tight', tufting: 'grid', unfolded: h < 480 && d > 900 });
    if (t === 'sofamodule') D({ seats: open, legs: 'plinth', color: '#c9c3b8', finish: 'fabric', legColor: '#3b3835', sofaArm: 'none', backCushion: 'loose' });
    if (t === 'sofabench') D({ seats: open, legs: 'metal', color: '#8d7b68', finish: 'leather', legColor: '#2b2d31', sofaArm: 'none', backCushion: 'tight', seatCushion: 'bench', tufting: 'channel' });
    if (t === 'floorsofa') D({ seats: open, legs: 'none', color: '#b5ad9f', finish: 'fabric', sofaArm: 'none', backCushion: 'tight', seatCushion: 'tight', tufting: 'grid' });
    if (t === 'daysofa') D({ legs: 'block', color: '#c79a66', finish: 'wood', seatColor: '#efece6', pillows: 3 });
    if (t === 'chaiselongue') D({ legs: 'taper', color: '#9aa3a0', finish: 'fabric', legColor: '#6d4a34', seatCushion: 'tight' });
    if (t === 'ottoman') D({ legs: h > 330 ? 'block' : 'none', color: '#a9a59c', finish: 'fabric', legColor: '#4a3a30', seatCushion: 'tight' });
    if (t === 'beanbag') D({ legs: 'none', color: '#8c8f96', finish: 'fabric', bagShape: h > Math.max(w, d) * .95 ? 'pear' : h < Math.min(w, d) * .45 ? 'flat' : 'round' });
    if (t === 'massagechair') D({ legs: 'none', color: '#3a3c42', finish: 'leather', seatColor: '#8a6a4f' });
    D({ sofaArm: 'square', backCushion: 'seat', seatCushion: 'split', backHeight: 'mid', tufting: 'none', pillows: 0 });
  },
  hint(s, q, num, w, d, h) { // 이름(q, 소문자)에서 읽을 수 있는 특징
    const t = s.type, seats = num(/(\d)\s*인/); if (!(t in this.types)) return;
    if (SEATED.includes(t) && seats) s.seats = Math.max(1, Math.min(5, seats));
    if (/카우치|코너|ㄱ자/.test(q) && (t === 'sofa' || t === 'cornersofa')) s.chaise = /좌측|왼쪽|좌형/.test(q) ? 'left' : 'right';
    if (/체스터/.test(q)) Object.assign(s, { tufting: 'button', sofaArm: 'round', backHeight: 'low', backCushion: 'tight' });
    if (/리클라이너/.test(q) && t !== 'recliner') Object.assign(s, { sofaArm: 'pillow', headrests: true, legs: 'none' });
    if (/하이\s?백/.test(q)) s.backHeight = 'high'; if (/로우\s?백/.test(q)) s.backHeight = 'low';
    if (/원목\s?(?:소파|쇼파)|우드\s?프레임|나무\s?프레임/.test(q) && t !== 'daysofa') Object.assign(s, { sofaArm: 'wood', finish: 'fabric', legColor: s.color || '#b98a5a', color: '#d9d2c4' });
    if (/암리스|팔걸이\s?없/.test(q)) s.sofaArm = 'none';
    if (/스커트/.test(q)) s.skirt = true;
  },
});
})(typeof window === 'undefined' ? globalThis : window);
