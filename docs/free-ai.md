# 무료 AI로 가구 조사하기

목록에 없는 가구를 사이트가 직접 조사한다. 설치나 로그인이 없어 휴대폰과 PC에서 똑같이 된다. 차의 치수는 찾지 않는다.

1. `free.js`가 가구 이름이나 제품 주소를 `/api/find`로 보낸다.
2. `api/find.mjs`가 [Tavily](https://docs.tavily.com/documentation/api-credits)로 웹을 찾고, [Gemini](https://aistudio.google.com/docs/pricing) 무료 모델(`gemini-3.5-flash-lite`)에 찾은 글을 줘 모델, 치수, 분해 부품을 고르게 한다. Gemini가 막히거나 늦으면 [Z.ai의 무료 GLM](https://docs.z.ai/guides/overview/pricing)(`glm-4.7-flash`)으로 넘어간다.
3. 찾은 페이지의 제품 사진 주소를 사진을 볼 수 있는 `glm-4.6v-flash`나 Gemini에 줘 3D로 그릴 생김새를 적게 한다. 사진을 못 읽으면 화면이 이름으로 짐작한다.
4. 치수와 모델명은 그 페이지에 실제로 적힌 것만 쓴다. 단위를 맞춰 보고, 세 변이 가까이 적혀 있어야 하며, 포장 크기는 뺀다. 분해 정보는 페이지에 적혀 있지 않으면 추정으로 표시한다. 못 찾으면 쓰던 AI에 물어보는 칸을 보여 준다.

"분해 부품 찾기"를 누르면 조립 설명서를 한 번 더 찾는다.

## 켜기

모두 카드 없이 만든다. AI 키는 Z.ai와 Google 중 하나만 있어도 되고, 둘 다 넣으면 서로 대신한다. 카드를 연결하거나 충전하지 않으면 한도를 넘어도 멈출 뿐 요금이 나오지 않는다.

1. [Z.ai](https://z.ai/manage-apikey/apikey-list)에 가입해 API 키를 만든다. 충전(Top up)하지 않는다. Coding Plan용 키가 아니라 일반 키여야 한다.
2. [Google AI Studio](https://aistudio.google.com/apikey)에서 새 프로젝트로 API 키를 만든다. 결제(Billing)는 연결하지 않는다.
3. [Tavily](https://app.tavily.com)에 가입해 API 키를 만든다. Pay as you go는 켜지 않는다.
4. Vercel의 웹사이트 프로젝트(`fit-my-trunk`) > Settings > Environment Variables에 `ZAI_API_KEY`, `GEMINI_API_KEY`, `TAVILY_API_KEY`를 **Production만** 골라 넣는다. Gemini가 먼저다. GLM을 먼저 쓰려면 `FREE_AI`에 `glm`을 넣는다.
5. 같은 프로젝트의 Firewall에 규칙을 하나 더한다. Request Path가 `/api/find`이면 IP마다 10분(600초)에 10번으로 제한(Rate Limit)한다.
6. 다시 배포한다. 키가 없는 배포에서는 이 기능이 보이지 않는다.

키를 대화나 저장소에 적지 않는다. 끄려면 `TAVILY_API_KEY`를 지우고 다시 배포한다.

## 새 가구를 PR로 올리기

조사한 가구를 이용자가 고르면 `/api/save`가 가구 한 건짜리 PR을 올린다. 합쳐지면 다음 사람은 조사 없이 바로 쓴다.

- 웹사이트 프로젝트(`fit-my-trunk`)의 환경 변수에 `GITHUB_APP_ID`, `GITHUB_INSTALLATION_ID`, `GITHUB_PRIVATE_KEY`(.pem 전체)를 Production만 골라 넣고 다시 배포하면 켜진다. 없으면 조사만 하고 PR은 올리지 않는다. 연결 서버 프로젝트와 같은 GitHub App을 쓴다.
- 올리는 내용은 서버가 조사해 서명한 것뿐이라 이용자가 값을 바꿀 수 없다. 이용자가 적은 말은 출처 페이지에도 있을 때만 들어간다.
- 저장소에 이미 있는 가구면 저장된 기록을 보여 주고 올리지 않는다. 같은 가구는 PR이 닫혔더라도 다시 올리지 않는다.
- 블로그, 영상, 커뮤니티에서 찾은 값과 추정한 부품은 화면에만 쓰고 올리지 않는다.
- 하루 20건까지 올린다(`MAX_DAILY`). 봇의 PR은 AI 검증을 통과해도 저장소 주인이 합친다.

## 한도와 남용

2027-01-02에 확인한 값이다.

- Tavily 무료는 한 달 1,000번이고 한 번 조사할 때 1번을 쓴다. 치수를 확인하지 못해 페이지를 깊게 읽고 말을 바꿔 다시 찾으면 3번이나 4번을 더 쓴다. 하루 33번 정도이고, 먼저 바닥나는 쪽이다.
- 무료 GLM의 한도는 공개돼 있지 않고 로그인한 뒤 Z.ai 콘솔에서만 보인다. 한꺼번에 받는 요청이 적고 붐비면 거절할 때가 있다([오류 1302와 1305](https://docs.z.ai/api-reference/api-code)). 그래서 막히면 다른 무료 모델로 넘어간다. AI 키가 하나뿐이면 잠깐 쉬고 한 번 더 부른다.
- Gemini 무료는 하루 500번 안팎이다. Google이 수치를 공개하지 않아 [다른 사람이 자기 계정에서 읽은 값](https://www.aifreeapi.com/en/posts/google-gemini-api-free-tier)이다.
- 코드는 무료 GLM 모델 두 개만 부른다. 이름이 비슷한 `GLM-4.7-FlashX`, `GLM-4.6V-FlashX`, `GLM-5.3-Flash`는 유료다.
- 한 달치를 날짜에 맞춰 나눠 쓰므로, 누가 하루에 몰아 써도 다음 날 다시 쓸 수 있다.
- 찾은 답은 하루 동안 저장해 같은 이름에 다시 쓴다. 못 찾은 것은 저장하지 않는다.
- 한국에서 우리 사이트로 부른 요청만 받고, 한 사람이 10분에 10번까지 찾는다. 작정하고 흉내 내면 뚫릴 수 있지만, 그래도 한도까지만 쓰이고 멈춘다.
- 사용자가 보내는 것은 가구 이름, 제품 주소, 크기뿐이고 AI에 보내는 요청문은 서버가 정한다. 다른 용도의 AI로 쓸 수 없다.
- 가구 이름이 요청 주소에 들어가므로 Vercel의 요청 기록에 잠시 남는다.

## 고른 이유

2027-01-02에 가구 10개로 비교해 Gemini를 먼저 부르고, 막히면 GLM을 부르기로 했다. 맞게 찾은 것은 Gemini 7개, GLM 3개였고 평균 시간은 4초와 31초였다. 나머지는 모두 "확인하지 못했어요"였고 틀린 치수는 없었다. 저장소에 있던 5개는 Gemini가 모두, 없던 5개는 둘 다 2개씩 찾았다. `/api/find`에 `ai=glm`이나 `ai=gemini`를 붙이면 그 회사 것만 쓰고, 답의 `ai`에 쓴 모델이 적힌다. 웹 검색은 GLM의 것이 한 번에 0.01달러라 Tavily를 그대로 쓴다.

| 후보 | 웹 검색 | 사진 보기 | 카드 | 판단 |
|---|---|---|---|---|
| GLM 무료 모델 + Tavily | Tavily로 됨 | 됨 | 없음 | 사용 |
| [Gemini](https://aistudio.google.com/docs/pricing) 무료 + Tavily | Tavily로 됨 | 됨 | 없음 | 함께 사용. 보낸 글을 Google이 제품 개선에 쓸 수 있음 |
| [Vercel AI Gateway](https://vercel.com/docs/ai-gateway/pricing) | 됨 | 모델에 따라 됨 | 카드 확인을 요구할 수 있음 | 제외 |
| [Groq](https://console.groq.com/docs/rate-limits) | 검색하는 모델이 2026년 9월에 끝남 | 한 모델만 됨 | 없음 | 1분에 읽는 양이 적어 제외 |
| Mistral 무료 | 무료 범위를 확인 못 함 | 됨 | 없음 | 평가와 시제품용이라 제외 |

Tavily 대신 [Exa](https://exa.ai/pricing)도 매달 10달러어치를 주지만 카드 확인을 요구할 수 있다.

## 이용 조건

- [Z.ai 약관](https://docs.z.ai/legal-agreement/terms-of-use)(2026-12-05)은 API를 자기 서비스에 넣어 쓰는 것을 허용하고, API로 보낸 이용자의 글을 모델 학습에 쓰지 않는다고 한다. 남용 방지와 문제 해결은 예외다.
- [개인정보 처리 문서](https://docs.z.ai/legal-agreement/privacy-policy)는 API로 보낸 글을 보관하지 않고 주로 싱가포르에서 처리한다고 하지만, 약관은 서비스 제공, 남용 탐지, 법 준수에 필요한 만큼 보관할 수 있다고 한다. 개인 개발자에게 똑같이 적용되는지는 적혀 있지 않다.
- [Gemini 무료](https://ai.google.dev/gemini-api/terms)는 보낸 글을 Google이 제품 개선에 쓰고 사람이 볼 수 있다. 유럽 경제 지역, 영국, 스위스 사용자에게는 제공할 수 없어 한국에서만 연다. 18세 미만을 대상으로 할 수 없다.
- Z.ai는 18세 미만이면 보호자 허락이 필요하다. 화면의 안내는 등록한 키에 맞춰 바뀐다.
- 이용자에게 알릴 책임은 우리에게 있다. 그래서 어느 회사로 무엇이 가는지 화면에 적고, 연락처를 적지 말라고 알린다.
