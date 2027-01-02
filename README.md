# 내차에실릴까 (Fit My Trunk)

가구가 내 차 트렁크에 들어가는지 미리 시뮬레이션해 보는 웹 서비스

## 실행

```bash
node build-data.js          # 데이터를 검사하고 묶는다. 처음 한 번, 그리고 데이터를 바꿀 때마다
python3 -m http.server 8000 # http://localhost:8000
```

## 파일

- `index.html`, `style.css`, `app.js`: 화면. 색과 글꼴은 `style.css` 맨 위의 변수로 바꾼다. 화면 전체가 "쏘렌토에 말름 6칸 서랍장, 뒷좌석을 접으면 들어가요." 같은 한 문장이고, 문장 속 흰 칸이 입력, 색면이 답이다. `body`의 `data-s`가 판정이며 색을 정한다. 서비스 이름은 `app.js`의 `SERVICE`와 `index.html`의 `<title>`, `#brand`
- `fit.js`: 판정(화면과 무관), `view.js`: 3D 화면과 실내, `carbody.js`: 치수로 만드는 공용 차체 모형(외부 모델이나 이미지를 쓰지 않는다), `carmodel.js`: 차급 기본값과 검사, `finder.js`: 입력한 글에서 차와 가구 알아보기, AI 요청문과 답 검사
- `loadplan.js`: 판정이 찾은 길을 싣는 단계(부품 떼기, 문 열고 좌석 접기, 눕히기, 입구에 걸치기, 밀기, 문 닫기)로 나누고 시각마다의 자리를 준다(화면과 무관). 새 길을 만들지 않으며, `test/loadplan.test.js`가 모든 순간이 판정한 차 안쪽을 파고들지 않는지 본다. 그리기는 `view.js`, 재생은 `app.js`의 `go`
- `carshapes.js`: 실제 사진에 맞춘 차종별 차체 값(모델 3 하이랜드, 쏘렌토 MQ4, 카니발 KA4, 아반떼 CN7, 싼타페 MX5, 스포티지 NQ5, 그랜저 GN7, 투싼 NX4, 쏘나타 DN8, K5 DL3, 셀토스 1세대, 팰리세이드 LX2, 그랜저 IG, G80 RG3, 레이, 모델 Y, 싼타페 TM, 쏘렌토 UM, GV80, GV70, 모닝, 아반떼 AD, 싼타페 DM, 투싼 TL, 스포티지 QL, 캐스퍼, 스파크, K8, 티볼리, 코나 1세대, QM6, 아이오닉 5, EV6, 토레스, 니로 SG2, K5 JF, 코나 SX2, 트랙스 크로스오버, 스타리아, 그랑 콜레오스, 베뉴, 트레일블레이저, EV3, 렉스턴 Y400, EV9, 모하비, 아이오닉 6, SM6, XM3, 말리부, 코란도, 액티언, EV5, 아이오닉 9, 트래버스, G70, GV60, BMW 3시리즈 G20, 5시리즈 G60, 벤츠 E클래스 W213, GLC X254, C클래스 W206, BMW X3 G01, X5 G05, 폭스바겐 골프 8세대, 티구안 2세대와 3세대, 벤츠 GLB, BMW X1 U11, 5시리즈 G30, 캐스퍼 일렉트릭, 볼보 XC40, XC60, XC90 2세대, 아우디 A6 C8, Q5 FY, 렉서스 ES300h, NX AZ20, 현대 i30 GD, 토요타 캠리 XV70, RAV4, 미니 컨트리맨 F60, 폭스바겐 ID.4, BYD 아토 3, 돌핀, 씰, 씨라이언 7, 테슬라 모델 X, 현대 그랜드 스타렉스 밴, 토요타 프리우스 XW60, 폴스타 2. 사진 출처와 이용 조건은 파일 안에 적는다), `carform.js`: 그 값으로 표면을 계산하고 창과 램프를 잘라 내는 계산(화면과 무관), `carshell.js`: 표면에 도장, 유리, 바퀴를 입히기. `carshapes.js`에 없는 차는 `carbody.js`의 공용 모형으로 그린다. 모두 화면용이고 판정에는 쓰지 않는다
- `carpaints.js`: 차마다 국내에 나온 외장 색 이름과 출처. 확인하지 못한 차는 넣지 않고, 다른 연식의 색이 빠졌을 수 있다. 화면 색은 어림값이다
- `carcolors.js`: 차에 맞는 색 목록과 고른 색. 고른 색은 브라우저에 남는다
- `api/find.mjs`, `api/save.mjs`: 무료 AI로 가구 조사하기와 새로 조사한 가구를 PR로 올리기(Vercel 함수). 설명은 `docs/free-ai.md`
- `connect.js`: 사이트에서 AI를 부르는 공통 자리. AI는 `Connect.add`로 붙는다
- `vendor/three-r128.min.js`: three.js r128(npm `three@0.128.0`, MIT). 연결 키가 있는 화면에 외부 스크립트를 들이지 않으려고 함께 둔다
- 가구의 `parts`는 조립한 크기, `apart`는 분해 정보(근거 주소, 공구, 부품별 치수와 출처)다. 부품 치수를 모르면 `apart.parts`를 비운다. 저장소에는 자료에서 본 값만 넣고, 추정과 직접 잰 부품은 화면에서만 쓴다. 판정은 `fit.js`의 `judgeParts`
- `shape.js`: 가구 생김새(`shape`)의 형식과 검사, 이름과 크기로 짐작하기. `furnmodel.js`: 생김새와 바깥 치수로 만드는 3D 가구와 분해 부품. 외부 모델이나 이미지를 쓰지 않고, 판정한 크기를 넘지 않는다. 판정에는 쓰지 않는다
- `items.js`: 데이터 한 건의 중복, 출처, 개인정보 검사
- `free.js`, `api/find.mjs`: 무료 AI로 가구의 치수, 분해 부품, 생김새 조사하기(휴대폰에서도 된다). 키 등록과 한도는 [docs/free-ai.md](docs/free-ai.md)
- `worker/`: ChatGPT, Codex, Claude가 붙는 연결 서버(MCP). 새 차와 가구를 PR로 올린다
- `check-pr.js`: 데이터 PR의 규칙 검사, `verify/`: 데이터 PR의 AI 검증과 자동 합치기
- `data/vehicles/*.json`, `data/furniture/*.json`: 한 건에 파일 하나. 단위는 mm

## 배포

Vercel이 저장소를 보고 배포한다. `main`에 합치면 사이트가 바뀌고, 데이터 검사가 실패하면 이전 사이트가 그대로 남는다. 설정은 `vercel.json`, 사이트에 올릴 파일을 고르는 일은 `build-site.js`가 한다. 처음 연결하는 순서와 주의할 점은 [docs/deploy.md](docs/deploy.md)에 있다.

## 차나 가구 추가

쓰던 AI로 추가하는 방법은 [docs/ai-connect.md](docs/ai-connect.md), 기록 형식은 [add-vehicle](.agents/skills/add-vehicle/SKILL.md), [add-furniture](.agents/skills/add-furniture/SKILL.md) 스킬에 있다.

기록에는 출처가 있는 값만 넣는다(사진에서 잰 입구 기울기처럼 `estimated`로 표시한 값은 예외). 빠진 값은 `carmodel.js`가 추정으로 채운다. 차 파일의 `body`(차체 크기)와 `look`(램프, 그릴, 지붕 모양)은 3D 모양에만 쓰고 판정에는 쓰지 않으며, `body` 값은 대부분 추정이다.

차 치수는 제조사 자료, 시험 기관, 개인 실측 기록에서 옮겼고 추정값을 뺀 값마다 출처 주소를 적었다. 원 출처를 찾지 못한 일부는 공개 모음의 주소를 적었다. 첫 데이터는 공개 모음([Listen-drim/trunk-fit](https://github.com/Listen-drim/trunk-fit))을 참고했다. RiDC는 동의 없는 복제를 [약관](https://www.ridc.org.uk/terms-and-conditions)으로 금지하므로 지금 데이터에서 값을 모두 뺐고, 새로 받지도 않는다.

## 이용 조건과 신고

이용 조건은 [LICENSE.md](LICENSE.md)에 있다. 틀린 치수, 권리 침해, 개인정보 문제는 [이슈](https://github.com/Woollim/fit-my-trunk/issues/new?template=report.md)로 알려 주세요.
