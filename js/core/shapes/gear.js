// 아이 용품, 취미, 운동 기구처럼 가구가 아닌 짐. 종류, 변수, 이름으로 알아보는 말, 기본 모양을 담는다. 그리는 법은 furn/gear.js에 있다.
// 브라우저, 검사, 서버가 함께 쓰므로 화면 코드(DOM)와 three.js를 넣지 않는다.
(function (g) {
const TYPES = {
  stroller: '유모차', wagon: '접이식 웨건(캠핑용, 아기용 수레)', bike: '자전거', kickboard: '킥보드, 전동 킥보드', babywalker: '보행기, 쏘서', carseat: '카시트', toycar: '붕붕카, 유아 전동차', slide: '유아 미끄럼틀',
  cattower: '캣타워', petcarrier: '반려동물 이동장, 케이지, 집', piano: '디지털 피아노, 전자 키보드', guitar: '기타와 기타 케이스', treadmill: '러닝머신, 워킹 패드', exbike: '실내 자전거', weightbench: '운동 벤치, 벤치프레스',
  dumbbell: '덤벨, 덤벨 거치대', golfbag: '골프백', cooler: '아이스박스, 캠핑 박스', longbag: '텐트 가방, 더플백처럼 긴 가방', sportboard: '스키, 스노보드, 서핑보드, 스케이트보드', tire: '타이어',
};
const has = (s) => Object.prototype.hasOwnProperty.call(TYPES, s.type);
g.Shape.family({
  types: TYPES,
  // 이름에서 종류 알아보기. 가장 뒤에서 끝나는 말이 이긴다. 같은 자리에서 끝나면 앞에 적은 것이 이기므로 좁은 말을 먼저 둔다
  names: [
    ['exbike', /실내\s?자전거|스핀\s?바이크|스피닝|헬스\s?자전거|실내\s?사이클/],
    ['bike', /자전거|미니벨로|로드\s?바이크|픽시|bicycle|\bmtb\b/],
    ['stroller', /유모차|stroller/],
    ['wagon', /웨건|왜건|wagon/],
    ['kickboard', /킥보드|씽씽이|씽씽카|kickboard/],
    ['babywalker', /보행기|쏘서|점퍼루/],
    ['carseat', /카시트|부스터\s?시트|car\s?seat/],
    ['toycar', /붕붕카|전동차|푸쉬카|유아\s?자동차|아기\s?자동차/],
    ['slide', /미끄럼틀/],
    ['cattower', /캣\s?타워|캣\s?폴|cat\s?tower/],
    ['petcarrier', /이동장|켄넬|케이지|철장|강아지\s?집|개집|고양이\s?집|(?:강아지|애견|고양이|펫)\s?하우스/],
    ['piano', /피아노|전자\s?키보드|신디사이저|piano/],
    ['guitar', /기타\s?(?:케이스|가방)|통기타|(?:일렉|클래식|베이스|어쿠스틱)\s?기타|guitar/],
    ['treadmill', /러닝\s?머신|런닝\s?머신|트레드밀|워킹\s?패드|treadmill/],
    ['weightbench', /벤치\s?프레스|(?:운동|헬스|인클라인|싯업)\s?벤치/],
    ['dumbbell', /덤벨|아령|케틀벨|dumbbell/],
    ['golfbag', /골프\s?백|캐디\s?백|골프\s?가방|골프채/],
    ['cooler', /아이스\s?박스|쿨러|캠핑\s?박스|cooler/],
    ['longbag', /텐트|타프|더플|침낭|캠핑\s?가방|낚시\s?가방|낚싯대/],
    ['sportboard', /스키|스노우?\s?보드|서핑\s?보드|서프\s?보드|패들\s?보드|스케이트\s?보드|롱보드|snowboard|surfboard/],
    ['tire', /타이어|\btire|\btyre/],
  ],
  keys: {
    stowed: 'flag', canopy: 'flag', accent: 'color', stack: [1, 8, 'int'],
    wheelSize: { small: '작은 바퀴', mid: '보통', big: '큰 바퀴' },
    bikeKind: { road: '드롭 핸들 로드', mtb: '굵은 바퀴 산악용', city: '바구니 달린 생활 자전거', folding: '작은 바퀴 접이식, 미니벨로', kids: '보조 바퀴 달린 어린이용', balance: '페달 없는 밸런스 바이크' },
    strollerKind: { compact: '가볍게 접는 휴대용', full: '좌석이 깊은 디럭스, 절충형', twin: '쌍둥이용' },
    carseatKind: { basket: '손잡이 달린 바구니형', convertible: '등받이가 높은 일체형', booster: '낮은 부스터' },
    petKind: { carrier: '플라스틱 이동장', cage: '철제 케이지', house: '지붕 있는 집' },
    pianoStand: { console: '옆판과 페달이 붙은 일체형', x: 'X자 철제 스탠드', none: '본체만' },
    caseKind: { hard: '딱딱한 케이스', soft: '천 가방', bare: '케이스 없이 악기만' },
    boardKind: { ski: '스키 한 쌍', snowboard: '스노보드', surf: '서핑보드, 패들보드', skate: '스케이트보드' },
  },
  rules: `가구가 아닌 짐(type이 stroller부터 tire까지): stowed는 접어 둔 모습일 때 true(유모차, 접이식 자전거, 킥보드, 러닝머신). canopy는 차양이나 지붕이 있으면 true. accent는 두 번째 색(프레임, 뚜껑, 휠, 지붕). wheelSize: small, mid, big. stack: 타이어 개수, 캣타워와 덤벨 거치대의 단 수.
  - bikeKind: road(드롭 핸들), mtb(굵은 바퀴), city(바구니), folding(작은 바퀴), kids(보조 바퀴), balance(페달 없음) / strollerKind: compact(휴대용), full(디럭스), twin(쌍둥이) / carseatKind: basket(바구니형), convertible(등받이 높음), booster / petKind: carrier(플라스틱), cage(철제), house(지붕 있는 집)
  - pianoStand: console(옆판과 페달), x(X자 스탠드), none(본체만) / caseKind(기타): hard, soft, bare(악기만) / boardKind: ski, snowboard, surf, skate`,
  fill(s, w, d, h, D, n) { // 빈 항목을 이 종류의 흔한 모양으로 채운다. D는 비어 있는 항목만 채운다
    const t = s.type, L = Math.max(w, d), S = Math.min(w, d); if (!has(s)) return;
    if (t === 'stroller') { D({ strollerKind: S > 700 ? 'twin' : 'compact', stowed: h < 650 || S < 330, color: '#3d4047', finish: 'fabric', accent: '#2a2b2e' }); D({ seatColor: s.color, canopy: !s.stowed, wheelSize: s.strollerKind === 'full' ? 'big' : 'mid' }); }
    if (t === 'wagon') D({ stowed: S < 300, color: '#4a5a4b', finish: 'fabric', accent: '#2a2b2e', wheelSize: 'mid', canopy: false });
    if (t === 'bike') { D({ bikeKind: L < 1050 ? (h < 560 ? 'balance' : 'kids') : L < 1480 ? 'folding' : 'city', color: '#2f5d8a', finish: 'metal', accent: '#c9ccd0' }); D({ stowed: s.bikeKind === 'folding' && L < 1000 }); }
    if (t === 'kickboard') D({ stowed: h < 450, color: '#2a2b2e', finish: 'metal', accent: '#3f9fb5', wheelSize: 'mid' });
    if (t === 'babywalker') D({ color: '#e9e4d8', finish: 'paint', accent: '#f4f3ef', seatColor: '#8fb3c9' });
    if (t === 'carseat') D({ carseatKind: h < 350 ? 'booster' : 'convertible', color: '#2f3136', finish: 'paint', seatColor: '#6d7077', accent: '#2a2b2e', canopy: false });
    if (t === 'toycar') D({ color: '#c8392f', finish: 'paint', accent: '#d9dbde' });
    if (t === 'slide') D({ color: '#5b83b0', finish: 'paint', accent: '#e2b84a' });
    if (t === 'cattower') D({ color: '#d6cbb7', finish: 'fabric', accent: '#b9975f', stack: Math.max(1, Math.min(5, Math.round(h / 420))) });
    if (t === 'petcarrier') { D({ petKind: 'carrier' }); D(s.petKind === 'cage' ? { color: '#2a2b2e', finish: 'metal' } : s.petKind === 'house' ? { color: '#d9c29c', finish: 'wood', accent: '#8a4b3a' } : { color: '#d8d2c4', finish: 'paint', accent: '#6f8fa8' }); }
    if (t === 'piano') D({ pianoStand: h < 260 ? 'none' : 'console', color: '#1d1d20', finish: 'paint' });
    if (t === 'guitar') { D({ caseKind: 'hard' }); D(s.caseKind === 'bare' ? { color: '#c98b4a', finish: 'wood' } : s.caseKind === 'soft' ? { color: '#2b2c30', finish: 'fabric', accent: '#55585e' } : { color: '#26262a', finish: 'leather', accent: '#c9a24a' }); }
    if (t === 'treadmill') D({ stowed: h > L * 1.1, color: '#2a2b2e', finish: 'paint', accent: '#9b9da1' });
    if (t === 'exbike') D({ color: '#2a2b2e', finish: 'metal', accent: '#b5382f', seatColor: '#1f1f22' });
    if (t === 'weightbench') D({ color: '#2a2b2e', finish: 'metal', seatColor: '#1f1f22', accent: '#b9bcc0' });
    if (t === 'dumbbell') D({ color: '#2a2b2e', finish: 'metal', accent: '#232427', stack: Math.max(1, Math.min(4, Math.round(h / 330))) });
    if (t === 'golfbag') D({ color: '#26324a', finish: 'fabric', accent: '#d9dbde' });
    if (t === 'cooler') D({ color: '#3f6f9b', finish: 'paint', accent: '#f1efe9' });
    if (t === 'longbag') D({ color: '#56634f', finish: 'fabric', accent: '#2a2b2e' });
    if (t === 'sportboard') { D({ boardKind: L > 2100 || S > 420 ? 'surf' : L < 1150 ? 'skate' : S >= 200 ? 'snowboard' : 'ski' }); D(s.boardKind === 'surf' ? { color: '#f1efe9', accent: '#3f9fb5' } : s.boardKind === 'skate' ? { color: '#c49a68', finish: 'wood', accent: '#e9e4d8' } : { color: '#2b3a5a', accent: '#e2b84a' }); D({ finish: 'paint' }); }
    if (t === 'tire') D({ color: '#232427', finish: 'paint' });
  },
  hint(s, q, num, w, d, h) { // 이름(q, 소문자)에서 읽을 수 있는 특징
    const t = s.type, pick = list => { const k = list.find(([r]) => r.test(q)); return k && k[1]; }; if (!has(s)) return;
    if (/접은|접힌|접어\s?(?:둔|놓은)/.test(q)) s.stowed = true;
    if (t === 'bike') { const k = pick([[/로드|사이클|road/, 'road'], [/mtb|산악|엠티비/, 'mtb'], [/밸런스|balance/, 'balance'], [/어린이|아동|유아|키즈|세발|kids/, 'kids'], [/접이식|폴딩|미니벨로|folding/, 'folding'], [/생활|시티|바구니|여성용|city/, 'city']]); if (k) s.bikeKind = k; }
    if (t === 'stroller') { const k = pick([[/쌍둥이|트윈|twin/, 'twin'], [/디럭스|절충/, 'full'], [/휴대|기내/, 'compact']]); if (k) s.strollerKind = k; }
    if (t === 'kickboard') { const k = pick([[/전동/, 'big'], [/유아|아기|씽씽/, 'small']]); if (k) s.wheelSize = k; }
    if (t === 'carseat') { const k = pick([[/바구니|인펀트|신생아/, 'basket'], [/부스터|주니어/, 'booster']]); if (k) s.carseatKind = k; }
    if (t === 'petcarrier') { const k = pick([[/케이지|철장|철제/, 'cage'], [/집|하우스/, 'house']]); if (k) s.petKind = k; }
    if (t === 'piano') { const k = pick([[/x\s?스탠드|엑스/, 'x'], [/본체만|스탠드\s?없/, 'none']]); if (k) s.pianoStand = k; }
    if (t === 'guitar') s.caseKind = pick([[/소프트|긱백|가방/, 'soft'], [/하드|케이스/, 'hard']]) || 'bare';
    if (t === 'sportboard') { const k = pick([[/스노우?\s?보드|snowboard/, 'snowboard'], [/서핑|서프|패들|surf/, 'surf'], [/스케이트|롱보드|skate/, 'skate'], [/스키|ski/, 'ski']]); if (k) s.boardKind = k; }
    if (t === 'tire') { const n = num(/(\d)\s?(?:개|짝|본|ea)/); if (n >= 1 && n <= 8) s.stack = n; if (/휠/.test(q)) s.accent = '#c9ccd0'; }
    if (t === 'cooler' && /바퀴|캐리|롤러/.test(q)) s.wheelSize = 'mid';
    if (t === 'wagon' && /지붕|캐노피|차양/.test(q)) s.canopy = true;
  },
});
})(typeof window === 'undefined' ? globalThis : window);
