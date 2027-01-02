// 제품 전용 모형의 목록: 이케아 소파. 그리는 법은 furn/p-sofas.js에 있다.
// 브라우저, 검사, 서버가 함께 쓰므로 화면 코드(DOM)와 three.js를 넣지 않는다.
(function (g) {
// 같은 이름의 발받침(풋스툴)은 소파가 아니므로 잡지 않는다
const sofa = names => new RegExp('^(?!.*(?:풋스툴|발받침|발\\s?받침대|오토만|footstool|ottoman)).*(?:' + names + ')');
g.Shape.family({
  // id: [부르는 이름, 브랜드와 이름과 모델명(소문자)에서 이 제품을 알아보는 정규식, 종류]
  // 2인용과 3인용, 카우치를 붙인 조합은 같은 id를 쓰고 크기로 나눠 그린다
  models: {
    'ikea-landskrona': ['이케아 란스크로나 소파', sofa('란스크로나|랜스크로나|landskrona'), 'sofa'],
    'ikea-soderhamn': ['이케아 쇠데르함 소파', sofa('쇠데르함|쇠데르햄|쇠데르한|소데르함|s[oö]e?derhamn'), 'sofa'],
    'ikea-ektorp': ['이케아 엑토르프 소파', sofa('엑토르프|엑토프|ektorp'), 'sofa'],
    'ikea-kivik': ['이케아 쉬비크 소파', sofa('쉬비크|쉬빅|시비크|키비크|키빅|kivik'), 'sofa'],
  },
});
})(typeof window === 'undefined' ? globalThis : window);
