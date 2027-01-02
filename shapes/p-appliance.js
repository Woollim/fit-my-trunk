// 제품 전용 모형의 목록: 스탠바이미, 미니건조기, 의류 관리기, 창문형 에어컨. 그리는 법은 furn/p-appliance.js에 있다.
// 브라우저, 검사, 서버가 함께 쓰므로 화면 코드(DOM)와 three.js를 넣지 않는다.
(function (g) {
g.Shape.family({
  // id: [부르는 이름, 브랜드와 이름과 모델명(소문자)에서 이 제품을 알아보는 정규식, 종류]
  // 앞에 적은 것부터 대 보므로 좁은 이름(Go, 2세대)을 먼저 둔다. "스탠바이미 27인치"가 2세대로 잡히지 않게 2 뒤의 숫자를 막는다
  models: {
    'lg-stanbyme-go': ['LG 스탠바이미 Go', /(?:스[탠텐]바이미|stand?by\s?me)\s?(?:go|고)(?![a-z가-힣])|27lx5/, 'tv'],
    'lg-stanbyme-2': ['LG 스탠바이미 2', /(?:스[탠텐]바이미|stand?by\s?me)\s?(?:2(?!\d)|ii(?![a-z]))|27lx6/, 'tv'],
    'lg-stanbyme': ['LG 스탠바이미', /스[탠텐]바이미|stand?by\s?me|27art10/, 'tv'],
    // 미니건조기. 위닉스와 위니아는 큰 건조기도 팔아서 작은 것임을 알리는 말이 있을 때만 잡는다
    'minix-dryer': ['미닉스 미니건조기', /미닉스.*건조기|minix.*dryer/, 'washer'],
    'winix-dryer': ['위닉스 미니건조기', /위닉스.*(?:미니|컴팩트|소형)\s?(?:의류\s?)?건조기|winix.*(?:mini|compact).*dryer/, 'washer'],
    'winia-dryer': ['위니아 미니건조기', /위니아.*(?:미니|소형)\s?(?:의류\s?)?건조기|winia.*mini.*dryer/, 'washer'],
    // 머리 손질 기구(에어랩 스타일러 등)와 헷갈리지 않게 회사 이름이나 벌 수가 있을 때만 잡는다
    'lg-styler': ['LG 스타일러', /(?:lg|엘지|트롬|오브제).*스타일러|스타일러.*(?:lg|엘지|트롬)|스타일러\s?\d\s?벌|lg.*styler/, 'appliance'],
    'samsung-window-ac': ['삼성 창문형 에어컨', /(?:삼성|samsung).*(?:창문형|윈도우\s?핏)|윈도우\s?핏|window\s?fit/, 'appliance'],
    'paseco-window-ac': ['파세코 창문형 에어컨', /파세코.*(?:창문형|에어컨)|paseco.*(?:window|air)/, 'appliance'],
  },
});
})(typeof window === 'undefined' ? globalThis : window);
