// 제품 전용 모형의 목록: 데스커 책상과 이케아 미케. 그리는 법은 furn/p-desker.js에 있다.
// 브라우저, 검사, 서버가 함께 쓰므로 화면 코드(DOM)와 three.js를 넣지 않는다.
(function (g) {
// 데스커의 네 다리 책상(베이직, 하부가림판). 서랍장, 책장처럼 다른 제품과 높이가 바뀌는 모션데스크는 잡지 않는다. 컴퓨터데스크는 같은 틀에 배선 홈과 받이가 더 있어 따로 둔다
const DESK = '^(?=.*(?:데스커|desker))(?=.*(?:책상|데스크|desk|dsad))(?!.*(?:모션|motion|전동|높이\\s?조절|스탠딩|standing|서랍|책장|선반|의자|모니터|받침|게이밍|코너|ㄱ자|l자|좌식|사이드|테이블|키즈|패널))';
const wide = (mm, code) => new RegExp(DESK + `(?=.*(?:${mm}|dsad\\d${code}))`);
g.Shape.family({
  // id: [부르는 이름, 브랜드와 이름과 모델명(소문자)에서 이 제품을 알아보는 정규식, 종류]
  models: {
    'desker-motion': ['데스커 모션데스크', /^(?=.*(?:데스커|desker))(?=.*(?:모션\s?(?:데스크|책상)|motion\s?desk|(?:전동|높이\s?조절|스탠딩).*(?:책상|데스크)))(?!.*(?:의자|서랍|책장|모니터|받침))/, 'desk'],
    'desker-computer': ['데스커 컴퓨터데스크', new RegExp(DESK + '(?=.*(?:컴퓨터|computer|dsad\\d1\\dd(?![a-z0-9])))'), 'desk'],
    'desker-desk-1400': ['데스커 책상 1400', wide(1400, 14), 'desk'],
    'desker-desk-1600': ['데스커 책상 1600', wide(1600, 16), 'desk'],
    'desker-desk-1800': ['데스커 책상 1800', wide(1800, 18), 'desk'],
    'desker-desk-1200': ['데스커 책상 1200', new RegExp(DESK), 'desk'], // 폭을 적지 않은 데스커 책상도 여기로 온다. 모양은 같고 크기에 맞춰 그린다
    'ikea-micke': ['이케아 미케 책상', /^(?=.*(?:미케|micke))(?=.*(?:이케아|ikea|책상|데스크|desk))(?!.*(?:서랍\s?유닛|서랍장|추가\s?유닛|상부|코너|drawer unit|add-on|corner))/, 'desk'],
  },
});
})(typeof window === 'undefined' ? globalThis : window);
