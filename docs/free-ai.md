# 무료 AI로 가구 찾기

목록에 없는 가구의 모델과 치수를 사이트가 직접 찾는다. 설치나 로그인이 없어 휴대폰에서도 된다. 차와 분해 부품은 찾지 않는다.

1. `free.js`가 가구 이름이나 제품 주소를 `/api/find`로 보낸다.
2. `api/find.mjs`가 [Tavily](https://docs.tavily.com/documentation/api-credits)로 웹을 찾고, [Gemini](https://aistudio.google.com/docs/pricing) 무료 모델(`gemini-3.5-flash-lite`)에 찾은 글을 준다.
3. 답 가운데 그 페이지에 실제로 적힌 모델명과 치수만 돌려준다. 확인되지 않으면 못 찾았다고 답한다.

## 켜기

둘 다 카드 없이 만든다. 카드나 결제 계정을 연결하지 않으면 한도를 넘어도 멈출 뿐 요금이 나오지 않는다.

1. [Google AI Studio](https://aistudio.google.com/apikey)에서 새 프로젝트로 API 키를 만든다. 결제(Billing)는 연결하지 않는다.
2. [Tavily](https://app.tavily.com)에 가입해 API 키를 만든다. Pay as you go는 켜지 않는다.
3. Vercel의 웹사이트 프로젝트(`fit-my-trunk`) > Settings > Environment Variables에 `GEMINI_API_KEY`와 `TAVILY_API_KEY`를 **Production만** 골라 넣는다.
4. 같은 프로젝트의 Firewall에 규칙을 하나 더한다. Request Path가 `/api/find`이면 IP마다 10분(600초)에 10번으로 제한(Rate Limit)한다.
5. 다시 배포한다. 키가 없는 배포에서는 이 기능이 보이지 않는다.

키를 대화나 저장소에 적지 않는다. 끄려면 두 환경 변수를 지우고 다시 배포한다.

## 한도와 남용

2027-01-02에 확인한 값이다.

- Gemini 무료는 하루 500번 안팎이다. Google이 수치를 공개하지 않아 [다른 사람이 자기 계정에서 읽은 값](https://www.aifreeapi.com/en/posts/google-gemini-api-free-tier)이다.
- Tavily 무료는 한 달 1,000번이고 한 번 찾을 때 1번을 쓴다. 하루 33번 정도다.
- 한 달치를 날짜에 맞춰 나눠 쓰므로, 누가 하루에 몰아 써도 다음 날 다시 쓸 수 있다.
- 같은 이름은 하루 동안 저장된 답을 쓴다.
- 한국에서 우리 사이트로 부른 요청만 받고, 한 사람이 10분에 5번까지 찾는다. 작정하고 흉내 내면 뚫릴 수 있지만, 그래도 한도까지만 쓰이고 멈춘다.
- 보내는 글은 가구 이름뿐이고 요청문은 서버가 정한다. 다른 용도의 AI로 쓸 수 없다.

## 이용 조건

- [Gemini 무료](https://ai.google.dev/gemini-api/terms)는 보낸 글을 Google이 제품 개선에 쓰고 사람이 볼 수 있다. 그래서 화면에 연락처를 적지 말라고 알린다.
- 유럽 경제 지역, 영국, 스위스 사용자에게는 무료로 제공할 수 없어 한국에서만 연다. 18세 미만을 대상으로 할 수 없다.
- Google 검색 연결은 새 계정의 무료 모델에서 쓸 수 없고 결과 저장도 금지해 쓰지 않는다.
