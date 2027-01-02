// 제품 전용 모형의 목록: 일룸과 이케아 책상. 그리는 법은 furn/p-desks.js에 있다.
// 브라우저, 검사, 서버가 함께 쓰므로 화면 코드(DOM)와 three.js를 넣지 않는다.
(function (g) {
const DESK = '(?:책상|데스크|desk)', NOT = w => `(?![^,]*(?:${w}))`; // 같은 이름의 의자, 수납장, 책장을 잡지 않는다
const r = (...p) => new RegExp(p.join(''));
g.Shape.family({
  // id: [부르는 이름, 브랜드와 이름과 모델명(소문자)에서 이 제품을 알아보는 정규식, 종류]. 위에 있는 것부터 본다
  models: {
    'iloom-linki': ['일룸 링키플러스 책상', r('(?:링키|linki)\\s?(?:플러스|plus)?[^,]{0,16}', DESK), 'desk'],
    'iloom-roy': ['일룸 로이 책상', r('(?:일룸|iloom)[^,]{0,12}(?:로이|roy)(?![a-z가-힣])[^,]{0,16}', DESK), 'desk'],
    'iloom-peanut': ['일룸 땅콩책상', /땅콩\s?책상|팅클팝[^,]{0,12}책상/, 'desk'],
    'iloom-ithaca': ['일룸 이타카네오 책상', r('(?:이타카\\s?네오|ithaca\\s?neo)[^,]{0,16}', DESK), 'desk'],
    'ikea-trotten-electric': ['이케아 트로텐 전동 높이조절 책상', r('(?:트로텐|trotten)', NOT('수납|서랍|캐비닛|cabinet|drawer|storage'), '[^,]*(?:전동|electric)'), 'desk'],
    'ikea-trotten-sit': ['이케아 트로텐 높이조절 책상', r('(?:트로텐|trotten)', NOT('수납|서랍|캐비닛|cabinet|drawer|storage'), '[^,]*(?:높이\\s?조절|높낮이|스탠딩|모션|수동|sit|stand)'), 'desk'],
    'ikea-trotten': ['이케아 트로텐 책상', r('(?:트로텐|trotten)', NOT('수납|서랍|캐비닛|cabinet|drawer|storage')), 'desk'],
    'ikea-malm-desk': ['이케아 말름 책상', r('(?:말름|malm)\\s?', DESK), 'desk'],
    'ikea-bekant-sit': ['이케아 베칸트 높이조절 책상', r('(?:베칸트|bekant)', NOT('수납|유닛|가림|스크린|screen|storage'), '[^,]*(?:높이\\s?조절|높낮이|스탠딩|전동|모션|sit|stand)'), 'desk'],
    'ikea-bekant': ['이케아 베칸트 책상', r('(?:베칸트|bekant)', NOT('수납|유닛|가림|스크린|screen|storage')), 'desk'],
    'ikea-utespelare': ['이케아 우테스펠라레 게이밍 책상', r('(?:우테스펠라레|utespelare)', NOT('의자|체어|chair')), 'desk'],
  },
});
})(typeof window === 'undefined' ? globalThis : window);
