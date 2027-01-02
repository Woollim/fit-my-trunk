// 모아 보기에 그릴 것: [이름, 가로, 세로, 높이(mm), 생김새]. 생김새를 빼면 이름과 크기로 짐작하고, 넣으면 무료 AI가 사진을 보고 채운 것처럼 그린다
LIST.push(
  ['짐 유모차', 550, 900, 1050], ['짐 접이식 웨건', 1000, 550, 650], ['짐 자전거', 1750, 600, 1050], ['짐 접이식 자전거', 1450, 560, 1000], ['짐 어린이 자전거', 1000, 480, 650], ['짐 전동 킥보드', 1100, 450, 1150],
  ['짐 보행기', 650, 700, 550], ['짐 카시트', 450, 520, 680], ['짐 붕붕카', 620, 300, 400], ['짐 유아 미끄럼틀', 1500, 550, 900], ['짐 캣타워', 600, 500, 1500], ['짐 강아지 이동장', 600, 420, 430],
  ['짐 디지털 피아노', 1360, 420, 850], ['짐 기타 케이스', 1100, 430, 150], ['짐 러닝머신', 1600, 750, 1300], ['짐 실내 자전거', 1100, 520, 1150], ['짐 벤치프레스', 1500, 1200, 1100], ['짐 덤벨 거치대', 1000, 500, 800],
  ['짐 골프백', 350, 300, 1250], ['짐 아이스박스', 700, 400, 420], ['짐 텐트 가방', 1300, 350, 300], ['짐 스노보드', 1550, 300, 120], ['짐 서핑보드', 2400, 560, 90], ['짐 타이어 4개', 660, 660, 900],
  // 사진을 보고 채운 것처럼 변수를 준 것
  ['변수 디럭스 유모차', 600, 1000, 1100, { type: 'stroller', strollerKind: 'full', wheelSize: 'big', canopy: true, color: '#6b7a66', accent: '#b9bcc0' }], ['변수 쌍둥이 유모차', 800, 1000, 1050, { type: 'stroller', strollerKind: 'twin', canopy: true, color: '#2b3a5a' }], ['변수 접은 유모차', 480, 560, 250, { type: 'stroller', stowed: true }],
  ['변수 지붕 웨건', 1050, 560, 1100, { type: 'wagon', canopy: true, wheelSize: 'big', color: '#a63a32' }], ['변수 로드 자전거', 1700, 450, 1000, { type: 'bike', bikeKind: 'road', color: '#a63a32' }], ['변수 산악 자전거', 600, 1800, 1100, { type: 'bike', bikeKind: 'mtb', color: '#26262a', accent: '#e2b84a' }],
  ['변수 접은 자전거', 800, 350, 650, { type: 'bike', bikeKind: 'folding', stowed: true, color: '#5f7358' }], ['변수 밸런스 바이크', 850, 400, 550, { type: 'bike', bikeKind: 'balance', color: '#e2b84a' }], ['변수 유아 킥보드', 560, 250, 700, { type: 'kickboard', wheelSize: 'small', color: '#e3b1b4', accent: '#f4f3ef' }],
  ['변수 접은 킥보드', 1000, 450, 400, { type: 'kickboard', stowed: true, wheelSize: 'big' }], ['변수 바구니 카시트', 440, 660, 560, { type: 'carseat', carseatKind: 'basket', canopy: true, seatColor: '#9b9da1' }], ['변수 부스터', 440, 400, 230, { type: 'carseat', carseatKind: 'booster', seatColor: '#a63a32' }],
  ['변수 등받이 부스터', 450, 450, 700, { type: 'carseat', carseatKind: 'booster' }], ['변수 철제 케이지', 920, 580, 640, { type: 'petcarrier', petKind: 'cage' }], ['변수 강아지 집', 700, 900, 800, { type: 'petcarrier', petKind: 'house' }],
  ['변수 캣타워 5단', 700, 600, 1800, { type: 'cattower', stack: 5, color: '#9b9da1' }], ['변수 X 스탠드 피아노', 1300, 300, 900, { type: 'piano', pianoStand: 'x' }], ['변수 흰 피아노', 1380, 430, 820, { type: 'piano', pianoStand: 'console', color: '#f4f3ef' }],
  ['변수 기타 가방', 1080, 420, 140, { type: 'guitar', caseKind: 'soft' }], ['변수 통기타', 1030, 400, 120, { type: 'guitar', caseKind: 'bare' }], ['변수 세운 기타', 400, 120, 1030, { type: 'guitar', caseKind: 'bare', color: '#7a5238' }],
  ['변수 접은 러닝머신', 800, 750, 1500, { type: 'treadmill', stowed: true }], ['변수 워킹 패드', 1400, 550, 140, { type: 'treadmill' }], ['변수 운동 벤치', 1200, 400, 450, { type: 'weightbench' }],
  ['변수 덤벨 한 쌍', 400, 360, 170, { type: 'dumbbell' }], ['변수 덤벨 3단', 1200, 550, 950, { type: 'dumbbell', stack: 3 }], ['변수 눕힌 골프백', 1250, 350, 300, { type: 'golfbag', color: '#f4f3ef', accent: '#a63a32' }],
  ['변수 바퀴 아이스박스', 800, 450, 450, { type: 'cooler', wheelSize: 'mid', color: '#5f7358' }], ['변수 알루미늄 캠핑 박스', 600, 400, 350, { type: 'cooler', finish: 'metal', color: '#b9bcc0', accent: '#b9bcc0' }], ['변수 세운 텐트 가방', 300, 300, 1100, { type: 'longbag', color: '#c79a66' }],
  ['변수 스키', 1650, 220, 110, { type: 'sportboard', boardKind: 'ski', color: '#a63a32' }], ['변수 스케이트보드', 800, 200, 110, { type: 'sportboard', boardKind: 'skate' }], ['변수 세운 서핑보드', 520, 80, 1900, { type: 'sportboard', boardKind: 'surf', accent: '#e2b84a' }],
  ['변수 휠 타이어 한 개', 650, 225, 650, { type: 'tire', stack: 1, accent: '#c9ccd0' }], ['변수 타이어 2개', 640, 640, 430, { type: 'tire' }], ['변수 분홍 붕붕카', 650, 320, 420, { type: 'toycar', color: '#e3b1b4' }],
);
