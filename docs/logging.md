# 이용 기록과 대시보드

어떤 차와 가구를 많이 찾는지, 무엇을 못 찾는지 보려고 이용 기록을 남긴다. 기록은 [PostHog](https://posthog.com) 무료 요금제에 쌓이고, 대시보드는 PostHog에 로그인한 운영자만 본다. 저장소와 사이트에는 대시보드가 없다.

1. `js/app/log.js`가 이벤트를 모아 4초에 한 번, 그리고 화면을 떠날 때 `/api/log`로 보낸다.
2. `api/log.mjs`가 같은 사이트에서 온 요청인지 보고, `js/core/logrules.js`에 적힌 이벤트와 속성만 남기고, 적은 글에서 개인정보를 지운 뒤 PostHog의 `/batch/`로 넘긴다.
3. `POSTHOG_KEY`가 없는 배포에서는 `scripts/build-site.js`가 `log` 메타 태그를 넣지 않아 브라우저가 아무것도 보내지 않는다. 서버도 받은 척만 한다.

브라우저가 PostHog에 직접 닿지 않으므로 방문자의 IP와 브라우저 정보가 넘어가지 않고, `vercel.json`의 Content-Security-Policy도 그대로다.

## 남기는 것

| 이벤트 | 언제 | 속성 |
|---|---|---|
| `$pageview`(`visit`) | 사이트를 열 때 | `device` 휴대폰·컴퓨터, `ref` 들어온 곳의 도메인, `shared` 공유 주소로 옴, `back` 전에 쓴 적 있음 |
| `car_pick` | 차를 고를 때 | `car` id, `name`, `origin` 이 기기에서 더한 차, `trust` 치수의 근거 |
| `car_miss` | 차를 검색했는데 목록에 없을 때(1.5초 멈추면) | `q` 적은 말 |
| `car_find` | 없는 차를 웹에서 찾은 뒤 | `q`, `result` found·nodims·none·limit·wait·down |
| `furn_pick` | 가구가 정해질 때 | `item` id, `name`, `source` 저장된 가구(official, measured)·auto·user, `market` 중고 거래 사이트, `size` 가로x세로x높이(mm). 판매 글의 크기로 정했거나 공유 주소로 받은 가구면(판매 글의 제목일 수 있다) `name`을 비운다 |
| `furn_miss` | 가구를 못 찾았을 때 | `q` 적은 말, `code` none·limit·wait·down, `link` 넣은 주소의 도메인, `market` 중고 거래 사이트. 판매 글의 제목으로 찾았으면 `q`를 비운다 |
| `result` | 판정이 나올 때 | `car`, `item`, `size`, `status`, `seat` 뒷좌석, `form` 조립·분해, `basis` 추정 정도 |
| `measure` | 차 치수를 직접 재서 넣을 때 | `car`, `dim` 치수 이름, `value`(mm) |
| `click` | 단추를 누를 때 | `name` 단추의 id |
| `error` | 화면 오류가 날 때 | `msg` 앞 200자, `at` 파일:줄 |

남기지 않는 것은 다음과 같다.

- IP 주소와 위치. 서버가 넘기지 않고 PostHog의 위치 추정도 끈다(`$geoip_disable`).
- 쿠키와 오래 남는 방문자 번호. 번호는 방문마다 새로 만들고 저장하지 않는다. 그래서 방문 횟수는 세지만 같은 사람인지는 모른다. PostHog에 사람별 기록도 만들지 않는다(`$process_person_profile: false`).
- 주소(URL), 이메일, 전화번호, 주민등록번호, 긴 숫자. 적은 글에서 지우고 60자로 자른다. 도로명이나 동·호수가 보이면 글을 통째로 버린다(`LogRules.clean`).
- 단추에 적힌 글, 중고 거래 글의 주소와 제목을 비롯한 내용, 화면 녹화. 어느 사이트의 글이었는지만 남긴다.
- 브라우저가 "추적 안 함"(Do Not Track, Global Privacy Control)을 알리면 아무것도 보내지 않는다.

이벤트나 속성을 더하려면 `js/core/logrules.js`의 `EVENTS`에 넣고 `privacy.html`의 "이용 기록"과 이 표를 함께 고친다.

## 한도와 남용 대책

| 한도 | 무료 범위 | 쓰는 양 |
|---|---|---|
| PostHog 이벤트 | 월 100만 건 | 방문 한 번에 10건쯤 |
| Vercel 요청 | 월 100만 번 | 방문 한 번에 2~3번을 더 쓴다 |

PostHog의 무료 범위(월 100만 건, 보관 1년, 프로젝트 1개, 카드 없이 가입)는 2027-01-02에 [요금 안내](https://posthog.com/pricing)에서 확인했다. 보내는 형식은 [Capture API](https://posthog.com/docs/api/capture)를 따른다.

- 다른 사이트에서 부른 요청은 거절한다(`sec-fetch-site`).
- 한 요청은 8KB, 이벤트 20건까지다. 한 방문은 200건, 요청 40번까지만 보낸다.
- IP마다 10분에 60번, 서버 하나가 하루에 3만 건까지만 넘긴다. 서버 메모리로 세는 거친 제한이다. Vercel 무료 요금제는 횟수 제한(Rate Limit) 규칙이 프로젝트에 하나뿐이라([문서](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting#limits), 2027-01-02 확인) 그 하나는 돈이 드는 `/api/find`에 쓰고 여기에는 두지 않는다. 한 규칙에 두 경로를 묶으면 횟수를 함께 세어 `/api/find`의 제한이 흐트러진다.
- 검색 로봇과 미리보기 로봇의 요청은 버린다.
- PostHog가 고장 나도 화면에는 영향이 없다.

## 켜기

1. [PostHog](https://posthog.com)에 가입한다. 카드를 넣지 않는다. 서버 위치는 EU를 고른다(`privacy.html`에 유럽 서버라고 적었다). US를 골랐으면 환경 변수 `POSTHOG_HOST`에 `https://us.i.posthog.com`을 넣고 `privacy.html`을 고친다.
2. PostHog의 Settings > Project에서 Project API key(`phc_`로 시작)를 복사한다. 기록을 넣기만 하는 키다.
3. Vercel의 웹사이트 프로젝트(`fit-my-trunk`) > Settings > Environment Variables에 `POSTHOG_KEY`를 **Production만** 골라 넣고 다시 배포한다.
4. 사이트를 열어 차와 가구를 골라 본 뒤 PostHog의 Activity에 이벤트가 보이는지 확인한다.

## 대시보드

PostHog의 "내차에실릴까 이용 현황" 대시보드에 아래 표와 그림이 들어 있다(2027-01-02에 만듦). 다시 만들 때는 New insight > SQL에 질의를 붙여 넣는다. 한글 열 이름은 백틱으로 감싸야 한다. 기간은 `30 day`를 바꾼다.

검색했는데 없던 차

```sql
select properties.q as `적은 말`, count() as `횟수`, max(timestamp) as `마지막` from events
where event = 'car_miss' and timestamp > now() - interval 30 day group by `적은 말` order by `횟수` desc limit 100
```

웹에서도 못 찾은 차

```sql
select properties.q as `차`, properties.result as `결과`, count() as `횟수` from events
where event = 'car_find' and properties.result != 'found' and timestamp > now() - interval 30 day group by `차`, `결과` order by `횟수` desc limit 100
```

많이 고른 차

```sql
select properties.name as `차`, properties.trust as `치수 근거`, count() as `횟수` from events
where event = 'car_pick' and timestamp > now() - interval 30 day group by `차`, `치수 근거` order by `횟수` desc limit 50
```

많이 찾은 가구

```sql
select properties.name as `가구`, properties.source as `출처`, count() as `횟수` from events
where event = 'furn_pick' and properties.source != 'user' and timestamp > now() - interval 30 day group by `가구`, `출처` order by `횟수` desc limit 50
```

못 찾은 가구

```sql
select properties.q as `적은 말`, properties.code as `까닭`, properties.link as `주소의 도메인`, count() as `횟수` from events
where event = 'furn_miss' and timestamp > now() - interval 30 day group by `적은 말`, `까닭`, `주소의 도메인` order by `횟수` desc limit 100
```

안 들어간 차와 가구

```sql
select properties.car as `차`, coalesce(properties.item, properties.size) as `가구`, properties.status as `판정`, count() as `횟수` from events
where event = 'result' and properties.status in ('no', 'nofold', 'unknown') and timestamp > now() - interval 30 day group by `차`, `가구`, `판정` order by `횟수` desc limit 50
```

직접 잰 차 치수(빈 치수를 채울 후보)

```sql
select properties.car as `차`, properties.dim as `치수`, properties.value as mm, count() as `횟수` from events
where event = 'measure' and timestamp > now() - interval 90 day group by `차`, `치수`, mm order by `차`, `치수`
```

나머지는 질의 없이 만든다.

- 방문 수, 기기, 들어온 곳: Trends에서 `$pageview`를 `device`나 `ref`로 나눈다.
- 판정 분포: Trends에서 `result`를 `status`로 나눈다.
- 흐름: Funnel에 `$pageview`, `car_pick`, `furn_pick`, `result`, `click`(`name`이 `share`)을 차례로 넣는다.
- 단추별 클릭: Trends에서 `click`을 `name`으로 나눈다.
- 오류: Trends에서 `error`를 `msg`로 나눈다.
