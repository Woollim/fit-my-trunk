// 제품 전용 모형의 목록: 스탠바이미, 미니건조기, 의류 관리기, 창문형 에어컨. 그리는 법은 furn/p-appliance.js에 있다.
// 브라우저, 검사, 서버가 함께 쓰므로 화면 코드(DOM)와 three.js를 넣지 않는다.
(function (g) {
g.Shape.family({
  // id: [부르는 이름, 브랜드와 이름과 모델명(소문자)에서 이 제품을 알아보는 정규식, 종류]
  models: {
  },
});
})(typeof window === 'undefined' ? globalThis : window);
