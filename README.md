# 내차에실릴까 (Fit My Trunk)

가구가 내 차 트렁크에 들어가는지 미리 시뮬레이션해 보는 웹 서비스

## 실행

```bash
node scripts/build-data.js  # 데이터를 검사하고 묶는다. 처음 한 번, 그리고 데이터를 바꿀 때마다
python3 -m http.server 8000 # http://localhost:8000
```

## 문서

- [AGENTS.md](AGENTS.md): 코드 구조, 파일별 역할, 작업 규칙. 코드를 고치기 전에 읽는다. AI 도구도 이 파일을 읽는다
- [docs/vehicles.md](docs/vehicles.md): 국내 차종을 판매량순으로 적고 지원 여부를 표시한 표
- [TODO.md](TODO.md): 지금까지 한 일과 앞으로 할 일
- [docs/](docs): 배포([deploy.md](docs/deploy.md)), 무료 AI([free-ai.md](docs/free-ai.md)), 쓰던 AI 연결과 PR 검증([ai-connect.md](docs/ai-connect.md)), 3D 차 성적표와 이어서 고치는 법([model-audit.md](docs/model-audit.md))

## 배포

Vercel이 저장소를 보고 배포한다. `main`에 합친 것은 30분마다 모아 `release` 브랜치에 올려 배포하고, 데이터 검사가 실패하면 이전 사이트가 그대로 남는다. 설정은 `vercel.json`, 사이트에 올릴 파일을 고르는 일은 `scripts/build-site.js`가 한다. 처음 연결하는 순서와 주의할 점은 [docs/deploy.md](docs/deploy.md)에 있다.

## 차나 가구 추가

쓰던 AI로 추가하는 방법은 [docs/ai-connect.md](docs/ai-connect.md), 기록 형식은 [add-vehicle](.agents/skills/add-vehicle/SKILL.md), [add-furniture](.agents/skills/add-furniture/SKILL.md) 스킬에 있다.

기록에는 출처가 있는 값만 넣는다(사진에서 잰 입구 기울기처럼 `estimated`로 표시한 값은 예외). 빠진 값은 `js/core/carmodel.js`가 추정으로 채운다. 차 파일의 `body`(차체 크기)와 `look`(램프, 그릴, 지붕 모양)은 3D 모양에만 쓰고 판정에는 쓰지 않으며, `body` 값은 대부분 추정이다.

차 치수는 제조사 자료, 시험 기관, 개인 실측 기록에서 옮겼고 추정값을 뺀 값마다 출처 주소를 적었다. 원 출처를 찾지 못한 일부는 공개 모음의 주소를 적었다. 첫 데이터는 공개 모음([Listen-drim/trunk-fit](https://github.com/Listen-drim/trunk-fit))을 참고했다. RiDC는 동의 없는 복제를 [약관](https://www.ridc.org.uk/terms-and-conditions)으로 금지하므로 지금 데이터에서 값을 모두 뺐고, 새로 받지도 않는다.

## 이용 조건과 신고

이용 조건은 [LICENSE.md](LICENSE.md)에 있다. 틀린 치수, 권리 침해, 개인정보 문제는 [이슈](https://github.com/Woollim/fit-my-trunk/issues/new?template=report.md)로 알려 주세요.
