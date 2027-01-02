// 제품 전용 모형의 목록: 이케아 수납 가구. 그리는 법은 furn/p-storage.js에 있다.
// 브라우저, 검사, 서버가 함께 쓰므로 화면 코드(DOM)와 three.js를 넣지 않는다.
(function (g) {
// 영어 이름은 다른 낱말 속에 든 것(black의 lack 등)을 잡지 않게 낱말 경계를 본다. 같은 이름의 책상이나 침대는 다른 묶음이 맡으므로 뺀다
const NOT = '^(?!.*(?:책상|데스크|desk|침대|bed|화장대|dressing))';
g.Shape.family({
  // id: [부르는 이름, 브랜드와 이름과 모델명(소문자)에서 이 제품을 알아보는 정규식, 종류]
  models: {
    'ikea-kallax': ['이케아 칼락스 선반유닛', /칼락스|\bkallax\b/, 'shelf'],
    'ikea-billy': ['이케아 빌리 책장', /\bbilly\b|(?:이케아|ikea).*빌리|빌리\s*(?:책장|\d)/, 'shelf'],
    'ikea-malm-chest': ['이케아 말름 서랍장', new RegExp(NOT + '.*(?:말름|\\bmalm\\b).*(?:서랍|chest|drawer|칸)'), 'drawers'],
    'ikea-hemnes-tv': ['이케아 헴네스 TV 장식장', /(?:헴네스|\bhemnes\b).*(?:tv|티비|거실장)/, 'tvbench'],
    'ikea-lack-tv': ['이케아 라크 TV 장식장', /(?:(?:^|[^가-힣])라크|\black\b).*(?:tv|티비|거실장)/, 'tvbench'],
    'ikea-lack-side': ['이케아 라크 보조테이블', /(?:(?:^|[^가-힣])라크|\black\b)\s*(?:보조|사이드|커피|협탁|테이블|탁자|side|coffee|table)/, 'table'],
    'ikea-pax': ['이케아 팍스 옷장', /\bpax\b|(?:이케아|ikea).*팍스|(?:^|\s)팍스\s*(?:옷장|장롱|프레임|\d)/, 'wardrobe'],
    'ikea-platsa': ['이케아 플랏사 수납장', /플랏사|\bplatsa\b/, 'wardrobe'],
    'ikea-idasen': ['이케아 이도센 서랍장', new RegExp(NOT + '.*(?:이도센|\\bid[aå]sen\\b).*(?:서랍|수납장|캐비닛|drawer|cabinet)'), 'drawers'],
    'ikea-nordli': ['이케아 노르들리 서랍장', new RegExp(NOT + '.*(?:노르들리|\\bnordli\\b)'), 'drawers'],
    'ikea-besta': ['이케아 베스토 수납장', /(?:이케아|ikea).*베스토|베스토\s*(?:tv|티비|거실장|수납|장식장|프레임|\d)|\bbest[aå](?![a-z])/, 'tvbench'],
  },
});
})(typeof window === 'undefined' ? globalThis : window);
