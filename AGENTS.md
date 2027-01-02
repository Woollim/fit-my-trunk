# 내차에실릴까 작업 안내

가구가 차 트렁크에 들어가는지 알려 주는 한국어 웹 서비스다. 어떤 AI나 사람이 와도 이 파일만 읽고 코드를 고칠 수 있게 구조와 규칙을 적는다. 남은 일은 [TODO.md](TODO.md)에 있다.

- 사이트: https://fit-my-trunk.vercel.app
- 프레임워크, 번들러, 타입스크립트가 없다. 브라우저가 `index.html`의 `<script>`를 순서대로 읽는다. 3D에만 쓰는 파일은 `data-3d`를 붙여 두고 첫 화면이 뜬 뒤에 `app.js`가 읽는다. 브라우저 코드는 모두 `js/`에 있고, 최상위에는 `package.json`도 없고, 의존성 설치는 `worker/`에만 필요하다.

## 규칙

- 화면 문구, 문서, 커밋, PR은 한국어로 쓴다.
- 저장소는 공개다. 비밀 키, 개인정보, 중고 거래 글의 내용을 코드, 커밋, PR에 넣지 않는다.
- 길이는 mm로 저장하고 화면에서만 cm로 바꾼다. 3D 코드(`js/3d/`)는 m를 쓴다. `carmodel.js`는 판정용이라 mm다.
- 모르는 치수를 지어내지 않는다. 비워 두면 `carmodel.js`가 차급 기본값으로 채우고 "추정치"로 표시한다.
- 차를 추가하거나 고칠 때는 `.agents/skills/add-vehicle/SKILL.md`, 가구는 `.agents/skills/add-furniture/SKILL.md`를 따른다. 두 파일의 "공통" 부분은 똑같이 유지한다. 6번은 사이트의 요청문이 읽는 답 형식이라 `finder.js`와 맞춘다.
- 데이터는 한 건에 파일 하나다. `data/vehicles.json`, `data/furniture.json`, `worker/src/generated.js`, `dist/`는 만들어지는 파일이라 직접 고치지 않고 커밋하지 않는다.
- `js/core/`는 브라우저, 검사, 서버가 함께 쓴다. 화면 코드(DOM)를 넣지 않는다.
- 3D는 판정 결과를 그릴 뿐이다. `carshapes/<차id>.js`, `look`, `body`, `shape` 같은 모양 값을 판정에 쓰지 않는다.
- 외부 3D 모델, 남의 사진, 로고와 상표를 저장소나 사이트에 넣지 않는다. 차와 가구는 모두 코드로 만든다.
- `verify/`는 외부인이 낸 데이터 PR을 검증한다. PR 브랜치의 코드를 내려받거나 실행하지 않고, AI에는 도구나 저장소 권한을 주지 않는다.
- 유료 API나 유료 모델을 부르는 코드는 저장소 주인의 허락 없이 넣지 않는다.

## 실행과 검사

Node 22와 Python 3이 있으면 된다.

```bash
node scripts/build-data.js    # 데이터 검사와 묶기. 처음 한 번, 데이터나 스킬을 바꿀 때마다
python3 -m http.server 8000   # http://localhost:8000
node --test test/*.test.js    # 화면과 공용 코드, 무료 AI, AI 검증 테스트
cd worker && npm ci && npm test   # 연결 서버 테스트
```

`python3`으로 띄운 화면에는 `/api`가 없어 무료 AI 조사가 보이지 않는다. 저장된 가구와 직접 넣은 크기로는 판정된다. `api/`는 `test/free.test.js`, `test/source.test.js`, `test/save.test.js`로 본다.

| 바꾼 것 | 돌릴 것 |
| --- | --- |
| `data/`, `.agents/skills/` | `node scripts/build-data.js` |
| 화면과 3D | `node --check 파일.js`, `node --test test/*.test.js`, 휴대폰 폭(360px)과 컴퓨터 폭에서 직접 보기 |
| `js/core/` | `node --test test/*.test.js`와 worker 테스트 |
| `api/` | `node --test test/free.test.js test/source.test.js test/save.test.js test/log.test.js` |
| `worker/` | worker 테스트. `api/save.mjs`가 `worker/src`를 쓰므로 `node --test test/save.test.js test/free.test.js`도 |
| `verify/`, `scripts/check-pr.js` | `node --test test/verify.test.js test/apart.test.js`와 worker 테스트. `verify/PROMPT.md`나 AI를 바꾸면 Actions의 "AI 검증 시험"도 |

PR에서는 `.github/workflows/check.yml`이 직접 보기와 "AI 검증 시험"을 뺀 검사를 모두 돌린다.

## 전체 흐름

```
data/**/*.json ─ build-data.js ─┬─ data/vehicles.json, furniture.json ─ build-site.js ─ dist/ ─ 웹사이트
                                └─ worker/src/generated.js ─ worker/(연결 서버), api/(무료 AI)

적은 글 ─ finder.js ─ 차와 가구 기록 ─ carmodel.js(빈 치수 채움) ─ fit.js(판정) ─ app.js(문장, 결과)
                │                                                        └─ loadplan.js(싣는 단계) ─ view.js(3D)
                └─ 저장소에 없는 차나 가구 ─ connect.js ─ free.js ─ /api/find(웹 검색, 무료 AI)
                                                                └─ 새 것이면 /api/save ─ 봇이 PR을 올림
```

Vercel 프로젝트가 둘이다. 웹사이트(최상위, `api/` 포함)와 연결 서버(`worker/`). 둘 다 `release`만 배포하고, `.github/workflows/release.yml`이 30분마다 검사를 통과한 `main`을 `release`에 모아 올린다.

## 파일별 역할

| 폴더 | 담는 것 |
| --- | --- |
| `js/app/` | 화면, 입력, 이용 기록 보내기 |
| `js/core/` | 판정, 기록 검사, 공유 주소, 가구 생김새(`shapes/`). 브라우저와 서버가 함께 쓰고 DOM이 없다 |
| `js/cars/` | 차 목록, 연식, 판매량, 외장 색 |
| `js/3d/` | 3D. 차종별 차체(`carshapes/`)와 가구 묶음(`furn/`) |
| `scripts/` | 데이터와 사이트 묶기, PR 검사 |
| `api/`, `worker/` | 서버. 파일 경로가 곧 주소라 옮기지 않는다 |

파일 이름은 폴더가 달라도 겹치지 않게 짓고, 아래와 코드 주석에서는 폴더를 빼고 이름만 적는다.

브라우저 파일은 대부분 즉시 실행 함수 안에 있고 이름 하나(`Fit`, `CarModel`, `Finder` 등)만 전역에 내놓는다. 공용 파일은 Node에서 `require`하거나 `import`해도 같은 전역 이름으로 쓴다.

**화면(`js/app/`과 최상위)**
- `index.html`, `style.css`: 뼈대와 모양. 색과 글꼴은 `style.css` 맨 위의 변수다. 큰 글씨(`--display`)는 Hahmlet, 숫자와 나머지(`--text`)는 Wanted Sans다. 화면 전체가 "쏘렌토에 말름 6칸 서랍장, 뒷좌석을 접으면 들어가요." 같은 한 문장이고, 흰 칸이 입력, 색면이 답이다. `body`의 `data-s`가 판정이며 색을 정한다. `data-guess`가 붙으면 치수가 통째로 추정치라 색 대신 회색 빗금을 쓴다. 서비스 이름은 `app.js`의 `SERVICE`와 `index.html`의 `<title>`, `#brand`에 있다.
- `privacy.html`: 개인정보 안내. 무료 AI가 쓰는 회사, 서버와 브라우저에 남기는 것, 바깥에서 받는 파일을 바꾸면 함께 고친다. 찾는 칸 아래와 입력판, 화면 맨 아래에서 연다.
- `app.js`: 상태와 화면 전체. `st`가 고른 차, 가구, 뒷좌석이고 `run` → `compute`(판정) → `draw`(그리기) 순서로 돈다. `hunt`는 가구를 조사하는 중의 상태, `basis`는 치수마다 "출처 있음"과 "추정치" 이름표를 정하고, `load3d`는 3D 코드 불러오기, `onStage`는 답을 먼저 보인 뒤 3D를 그리는 자리, `keep`과 `pass`는 판정이 바뀔 때의 전환, `go`는 싣는 순서 재생이다. 공유 주소는 `#car=…&item=…`이나 `#car=…&size=…` 꼴이고 `sharelink.js`가 만들고 읽는다. 브라우저에 남기는 값은 `localStorage`의 `fit.`으로 시작하는 이름이다.
- `basis.js`: 판정에 쓴 차 치수가 추정치인지 화면용으로 가른다. 결과를 가르는 폭, 높이, 길이가 모두 추정치면 `guess`(회색 빗금 화면과 "가능할 듯"), 일부면 `some`("일부 추정")이다. 판정을 바꾸지 않는다.
- `clearance.js`: 최종 적재 자세에서 좌·우·위로 남는 길이(mm)를 화면용으로 계산한다. 판정을 바꾸지 않는다.
- `finder.js`: 적은 글에서 차와 가구 알아보기(`split`), 다른 AI에 붙여 넣을 요청문(깃허브의 스킬 주소를 준다), 깃허브에 차를 요청하는 주소, AI가 준 답 검사
- `icon.svg`, `favicon.ico`, `apple-touch-icon.png`, `og.png`: 사이트 아이콘과 카카오톡 같은 곳에 공유할 때 나오는 미리보기 그림. 모두 직접 그렸고 아이콘의 원본은 `icon.svg`, 미리보기 그림의 원본은 `tools/share-image/og.html`이다. 브라우저 탭에 쓰는 `favicon.ico`(16, 32, 48px)만은 차 그림이 뭉개져 글자 "실"이고 원본은 `tools/share-image/favicon.html`이다. 그래서 `index.html`은 탭 아이콘으로 `icon.svg`를 부르지 않는다. 미리보기의 제목과 설명은 `index.html`의 `og:` 메타 태그이고, 그림 주소는 전체 주소로 적어야 해서 `build-site.js`가 `og.png`를 따로 챙긴다. 그림을 바꾸면 `og:image` 주소 끝의 `?v=` 숫자를 올린다. 같은 주소면 메신저가 저장해 둔 예전 그림을 보여 준다.
- `log.js`: 이용 기록(방문, 고른 차와 가구, 못 찾은 검색어, 판정, 단추 클릭, 오류)을 모아 `/api/log`로 보낸다. `index.html`에 `log` 메타 태그가 있을 때만 켜지고, 그 태그는 `POSTHOG_KEY`가 등록된 배포에서 `build-site.js`가 넣는다. `app.js`는 `log(이벤트, 속성)`로 남긴다. 남길 수 있는 이벤트와 속성, 개인정보 지우기는 `logrules.js`에 있다. 이벤트를 더하거나 바꾸면 `privacy.html`과 [docs/logging.md](docs/logging.md)도 고친다.
- `connect.js`: 사이트에서 AI를 부르는 공통 자리(`Connect.add`). `free.js`: 무료 AI를 여기에 붙인다. `index.html`에 `free-ai` 메타 태그가 있을 때만 켜지고, 그 태그는 키가 등록된 배포에서 `build-site.js`가 넣는다.

**차 목록(`js/cars/`)**
- `caryears.js`: 등록된 차의 연식과, 치수 자료가 아직 없는 세대의 목록. 연식마다 확인한 문서를 적는다. 수입차는 `KOREA`에 국내 판매 기간을 적으며, 차 기록의 `generation`에 적힌 연식보다 먼저 쓴다. 더한 세대는 `dims`가 비어 있어 모두 차급 평균으로 계산하고 화면에 "추정치"로 표시한다. 같은 id의 기록을 `data/vehicles`에 넣으면 그 기록을 쓴다. 브라우저에서만 더하므로 `worker/`와 `api/`는 모른다.
- `carpicker.js`: 등록 차의 제조사, 모델, 연식 탐색과 텍스트·연식 검색. 없는 연식은 추정하지 않는다. `twin`은 같은 세대가 목록에 있는지 본다(`api/`도 쓴다). "그랜져", "모델와이"처럼 다르게 적는 이름은 `MODEL`과 `MAKER`에 넣고, `finder.js`도 `spell`로 함께 쓴다.
- `carsales.js`: 많이 타는 차 순서(`CarSales.compare`)와 근거가 되는 판매량. 제조사와 모델 목록이 이 순서로 나오고 연식은 최신부터다. 판매량이 없는 차는 그 제조사의 맨 뒤에 가나다순으로 나온다. 지원 차종 표도 이 판매량을 읽는다.
- `carpaints.js`: 차마다 국내에 나온 외장 색과 출처. 확인하지 못한 차는 넣지 않는다. `carcolors.js`: 보여 줄 색 목록과 고른 색

**판정과 공용 규칙(`js/core/`, 화면과 무관)**
- `carmodel.js`: 치수의 이름과 범위(`DIMS`), 차급 기본값(`BODY`), 접은 단차가 높다고만 알려진 차(`HIGH_STEP`, 가장 높은 단차로 계산), 자료의 값들로 셈한 단차(`CALC_STEP`, 추정치로 표시), 추정한 높이가 지붕을 뚫지 않게 막는 전고(`ROOF`, 지붕이 낮은 차만), 빈 치수 채우기(`complete`), 기록 검사
- `fit.js`: 옆에서 본 단면에서 상자를 밀고 기울이며 들어가는 길을 찾고, 좌우 폭은 따로 비교한다. `judge`는 한 덩어리, `judgeParts`는 부품 여럿, `deciding`은 재 보면 결과가 바뀌는 치수를 고른다. 판정은 `ok`, `tight`, `no`, `unknown`, `nofold`, `each`(하나씩은 들어감)다. 추정한 부품이 섞이면 `ok`가 `tight`로 내려간다. `test/fit.test.js`가 `space`를 쓰지 않는 별도 계산으로, 들어간다고 한 자세가 차 안쪽을 파고들지 않는지 본다.
  픽업(`bodyType`이 `pickup`)은 `carmodel.js`의 `BED` 여섯 치수만 쓰고, 좌석 상태 `up`은 뒷문을 닫은 때, `folded`는 연 때다. `bedPose`가 바닥에 다 놓이는지만 보고 높이는 막지 않는다. 바퀴집 사이보다 넓어 걸쳐야 하면(`raised`) `tight`다. 치수 이름은 `CarModel.dimsOf(bodyType)`로 읽는다.
- `loadplan.js`: 판정이 찾은 길을 싣는 단계로 나누고 시각마다의 자리를 준다. 새 길을 만들지 않으며, `test/loadplan.test.js`가 움직이는 동안 차 안쪽을 파고들지 않는지 본다.
- `items.js`: 기록 한 건의 중복, 출처, 개인정보 검사와 이름 비교. `publishable`은 내보내면 안 되는 출처의 값을 뺀다.
- `shape.js`: 가구 생김새의 공통 형식, 검사, 이름과 크기로 짐작하기. `shapes/<묶음>.js`: 종류 묶음(수납, 책상, 의자, 소파, 침대, 가전, 그 밖의 살림, 가구가 아닌 짐)마다의 종류, 변수, 이름으로 알아보는 말, 기본 모양. `Shape.family`로 넣고, AI에 보내는 설명(`Shape.RULES`)도 여기서 만들어진다.
- `sharelink.js`: 공유 주소 만들기(`make`)와 읽기(`read`). 연 사람이 같은 판정을 보도록 목록에 없는 가구의 모델명과 분해 부품, 고른 조립·분해 상태까지 담는다. 주소는 누구나 고칠 수 있으므로 출처는 "공유받은 값"으로만 표시한다. 판정에 쓰는 상태를 `st`에 더하면 여기에도 담는다. 연결 서버(`worker/`)도 판정 답에 붙일 3D 주소를 이것으로 만든다.
- `market.js`: 당근, 중고나라, 번개장터 글의 주소 알아보기(`of`)와 글 제목에서 가구 이름만 남기기(`clean`). 서버의 `api/_market.mjs`도 쓴다. 당근은 자동 접근을 막으므로 읽지 않고 주소에 든 제목만 쓴다. 글을 읽고 이어서 찾는 곳은 `app.js`의 `readDeal`이다.
- `logrules.js`: 남길 수 있는 이용 기록의 이벤트와 속성, 개인정보 지우기. `log.js`와 `api/log.mjs`가 함께 쓴다.

**3D(`js/3d/`, three.js r128은 `vendor/`에 함께 둠)**
- `view.js`: 장면, 조명, 실내, 카메라, 움직임
- `carshapes.js`: 선택한 차만 불러오는 목록과 로더. `carshapes/<차id>.js`: 실제 사진에 맞춘 차체 값과 사진 출처. `carform.js`: 그 값으로 표면과 창, 램프를 계산. `carshell.js`: 도장, 유리, 바퀴를 입히기
- `carwheel.js`: 바퀴 한 개(타이어, 테두리, 살, 가운데 캡과 너트, 브레이크). 차마다의 모양은 `wheelLook`. `carlamp.js`: 램프 속과 그릴 무늬. `cartrim.js`: 손잡이, 와이퍼 같은 장식. 셋 다 `carshell.js`가 부른다.
- `carbody.js`: 차체를 만드는 입구(`build`). 차종별 모양이 로드된 차는 `carshell.js`로 넘기고, 없는 차는 치수로 만드는 공용 모형으로 그린다.
- `carbed.js`: 픽업의 적재함. `carshapes/<차id>.js`에 `bed`(적재함 자리)가 있는 픽업은 바깥 철판을 `carshell.js`가 그리고, 여기의 `inner`가 판정 치수로 바닥, 옆벽 안쪽, 바퀴집, 뒷문 속을 그린다. 적재함 자리는 `carform.js`의 `bed`가 정하고 `test/carform.test.js`가 캐빈 뒤와 옆벽 안에 놓이는지 본다. 모양 파일이 없는 픽업은 `build`가 치수만으로 캐빈까지 만든다(공용 모형).
- `furnmodel.js`: 가구 모형의 공통 부분(재질, 조각 통, 앞면, 다리, 분해 부품). 판정한 크기를 넘지 않는다. `furn/<묶음>.js`: 묶음마다 종류를 그리는 함수. `FurnModel.family`로 넣는다. `furn/parts.js`: 분해한 부품(상판, 다리, 서랍, 쿠션, 포장 묶음 등)을 그린다. 부품 이름과 가구 종류로 모양을 고르는 표(`RULES`)가 있고, 가구의 색과 재질을 물려받는다. `shapes/p-<묶음>.js`와 `furn/p-<묶음>.js`: 중고로 많이 나오는 제품의 전용 모형. 제품 이름으로 알아보고(`shape.model`) 공용 모형 대신 그린다.
- `tools/furn-look/`: 가구 모형을 한 장에 모아 그려 보는 도구. `node tools/furn-look/shot.js out.png [이름]`. 사이트에는 올라가지 않는다.
- `tools/ikea-index.js`: 이케아 사이트맵에서 `api/_ikea.mjs`(시리즈 이름과 제품 주소)를 만든다. 몇 달에 한 번 돌리고 결과를 커밋한다.
- `tools/carshot.js`: 차 한 대를 화면과 같은 조명으로 크게 그려 PNG로 남기는 개발용 도구
- `tools/car-match/`: 3D 차를 사진의 정답 그림과 견줘 점수를 내는 도구. 사이트에는 올라가지 않는다. 쓰는 법과 차별 점수는 [docs/model-audit.md](docs/model-audit.md)

**서버**
- `api/find.mjs`: 무료 AI로 가구와 차 조사. 저장해 둔 답(`api/_shelf.mjs`, Vercel Runtime Cache에 한 달), 이케아·일룸·LG전자 공식 페이지(`api/_maker.mjs`), 웹 검색(TinyFish는 `api/_tiny.mjs`, 그다음 Tavily) 순으로 보고, 찾은 글에 실제로 적힌 치수만 쓴다. `api/_car.mjs`: 차의 이름과 치수를 거른다. `api/_market.mjs`: 중고나라와 번개장터 글에서 제목과 크기만 읽는다. `api/save.mjs`: 서버가 서명한 조사 결과만 받아 가구나 차 PR을 올린다. 설명과 한도는 [docs/free-ai.md](docs/free-ai.md)
- `api/log.mjs`: 이용 기록을 받아 `logrules.js`로 검사하고 IP 없이 PostHog로 넘긴다. 대시보드는 PostHog에 있고 로그인한 운영자만 본다. 설명은 [docs/logging.md](docs/logging.md)
- `plugin/`: Claude와 ChatGPT(Codex)용 플러그인. `skills/check-fit`이 답하는 순서고, `.mcp.json`(Claude)과 `mcp.json`(OpenAI)에 연결 서버 주소가 있다. 목록 파일은 최상위의 `.claude-plugin/`과 `.agents/plugins/`다. 내용을 바꾸면 두 `plugin.json`의 `version`을 함께 올린다. `test/plugin.test.js`가 서로 맞는지 본다.
- `worker/`: ChatGPT, Codex, Claude가 붙는 연결 서버(MCP). `src/server.js`가 도구, `src/record.js`가 기록과 PR 본문, `src/github.js`가 PR 올리기다. `api/`도 뒤의 두 파일을 쓴다. 설명은 [docs/ai-connect.md](docs/ai-connect.md)

**빌드와 검증(`scripts/`, `tools/`, `verify/`)**
- `build-data.js`: 데이터와 스킬 검사, 묶기. `build-site.js`: `index.html`이 부르는 파일, `privacy.html`, 차체 목록의 개별 파일을 `dist/`로 모은다.
- `tools/vehicle-list.js`: 국내 차종과 지원 여부 표([docs/vehicles.md](docs/vehicles.md))를 만든다. 지원하는 차는 기록에서 읽고, 판매량은 `carsales.js`, 아직 없는 차는 `tools/vehicle-list.txt`에서 읽는다. 둘을 고쳐도 다시 만든다. 차를 더하면 표가 낡으므로, 차 PR에는 넣지 말고(한 건 검사에 걸린다) 몇 대를 합친 뒤 따로 돌려 올린다.
- `check-pr.js`: 데이터 PR이 한 건만 담았는지, 바뀐 값마다 증적이 있는지 검사
- `verify/`: `collect.js`(규칙) → `evidence.js`(출처 열기) → `judge.js`(AI 대조) → `report.js`(의견, 라벨, 자동 합치기). `trial.js`는 답을 아는 27건 시험이다.

## 데이터 형식

자세한 형식은 두 스킬에 있다.

- 차: `dims`의 값은 `{ value, tol, source, url }`이다. `source`는 `official`(제조사), `measured`(제3자 실측), `user`(직접 잼), `estimated`(추정). `body`와 `look`은 3D에만 쓴다.
- 가구: `parts`는 조립한 크기(`w` 가로, `d` 세로, `h` 높이), `apart`는 분해 정보(근거 주소, 공구, 부품별 치수), `shape`는 3D 생김새다. 부품 치수를 모르면 `apart.parts`를 비운다. 저장소에는 자료에서 본 값만 넣는다.

## 고칠 때 자주 놓치는 것

- 브라우저 파일을 새로 만들면 `index.html`에 `<script>`를 넣어야 화면과 배포에 들어간다. 먼저 쓰이는 파일을 앞에 둔다. `THREE`를 쓰거나 3D에서만 부르는 파일은 `<script type="text/plain" data-3d src="…">`로 적어 첫 화면을 늦추지 않는다. 차종별 차체 파일은 예외로 `carshapes.js`의 목록에 추가하면 된다. 가구 묶음을 새로 만들면 `shapes/`의 파일은 `shape.js` 뒤에, `furn/`의 파일은 `data-3d`로 `furnmodel.js` 뒤에 넣고, `shape.js`와 `furnmodel.js` 맨 끝의 `require` 목록에도 넣는다.
- 사이트는 큰 글씨 글꼴(Google Fonts의 Hahmlet)을 빼면 자기 서버에만 접속한다. 숫자와 본문 글꼴(Wanted Sans)은 `vendor/wanted-sans/`에 쪼개 둔 파일을 쓴다. 외부 주소를 부르려면 `vercel.json`의 Content-Security-Policy도 바꿔야 하는데, 되도록 `api/`를 거친다.
- 차 치수나 입구 기울기(`rake`)를 바꾸면 사진에 맞춘 차체와 어긋날 수 있다. `test/carform.test.js`가 가구가 차체 안에 놓이는지 본다.
- AI가 준 글과 이용자가 적은 글은 화면에 넣기 전에 `esc`를 거친다.
- 이용 기록에는 `logrules.js`에 적힌 속성만 남는다. 이용자가 적은 글은 `text` 종류로만 받고, IP, 주소(URL) 전체, 단추에 적힌 글은 남기지 않는다.
- 화면 읽기 프로그램에는 `#live`(결과)와 `#playLive`(싣는 단계)로 읽어 준다. 보이는 글이 있는 단추의 `aria-label`은 그 글로 시작한다. 누른 단추를 다시 만들면 `app.js`의 `click` 처리가 `data-` 값이 같은 단추로 초점을 돌려준다.
- 화면 구조는 자주 바뀐다. 이 문서와 코드가 다르면 코드를 따르고 이 문서를 고친다.

## PR과 배포

- `main`에서 브랜치를 만들고 PR로 낸다. `main`에 합친 것은 30분마다 모아서 실제 사이트에 배포된다. `release`에는 직접 푸시하거나 PR을 내지 않는다.
- PR은 차, 가구, 코드를 섞지 않는다. 차는 `.github/PULL_REQUEST_TEMPLATE/vehicle.md`, 가구는 `furniture.md`, 코드와 문서는 `.github/PULL_REQUEST_TEMPLATE.md`를 채운다.
- 만든 쪽과 다른 사람이나 에이전트가 검토하고 검사를 통과한 뒤 합친다.
- 무료 요금제의 배포는 하루 100번이고 한 번 배포할 때 많아야 두 번 쓴다. 급하면 Actions > 배포 > Run workflow로 바로 배포한다. 자세한 것은 [docs/deploy.md](docs/deploy.md)
- 구조나 파일 역할을 바꾸면 이 파일을, 할 일을 끝내거나 새로 찾으면 `TODO.md`를 같은 PR에서 고친다.
