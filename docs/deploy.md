# 웹사이트 배포

Vercel의 GitHub 연결을 쓴다. 비밀값은 무료 AI를 켤 때만 등록한다([free-ai.md](free-ai.md)).

- `main`에 합친 것을 30분마다 모아 `release` 브랜치에 올리고, Vercel은 `release`만 배포한다([30분마다 배포하기](#30분마다-배포하기)).
- 다른 브랜치는 배포하지 않는다. 환경은 Production 하나만 쓰고 미리보기 주소는 만들지 않는다. 환경 변수도 Production에만 넣는다.
- 빌드는 `node scripts/build-data.js && node scripts/build-site.js`이고, 결과는 `dist/`다. 데이터 검사가 실패하면 배포하지 않고 이전 사이트를 둔다.

## 처음 연결하기

순서를 지켜야 치수 데이터가 잠깐이라도 공개되지 않는다.

1. `vercel.json`이 `main`에 있는지 확인한다. 없는 상태로 연결하면 저장소 파일이 그대로 올라간다.
2. [Vercel](https://vercel.com/signup)에 GitHub 계정으로 가입한다.
3. 팀 설정의 Deployment Protection에서 새 프로젝트의 기본값을 **All Deployments**, **Vercel Authentication**으로 둔다.
4. [새 프로젝트](https://vercel.com/new)에서 이 저장소를 고르고 그대로 Deploy를 누른다. 빌드 설정은 `vercel.json`이 정한다.
5. 로그인하지 않은 브라우저 창으로 `프로젝트이름.vercel.app`을 열어 Vercel 로그인 화면이 나오는지 확인한다. 사이트가 바로 보이면 프로젝트의 Settings > Deployment Protection에서 다시 All Deployments로 바꾼다.
6. 웹사이트와 연결 서버 두 프로젝트에서 Settings > Environments > Production > Branch Tracking을 `release`로 바꾸고, GitHub의 Actions > 배포 > Run workflow로 첫 배포를 한다.

## 하루 배포 횟수

무료 요금제는 계정 전체에서 [하루 100번](https://vercel.com/docs/limits)까지 배포한다. `release`에 한 번 올릴 때 웹사이트와 연결 서버가 각각 한 번씩 쓴다. 넘으면 커밋 상태에 `Deployment rate limited`가 뜨고, 제한이 풀릴 때까지 배포할 수 없다.

그래서 합칠 때마다 배포하지 않고 모아서 배포하며, `vercel.json`과 `worker/vercel.json`의 `git.deploymentEnabled`에서 `release`만 켰다.

취소한 배포도 횟수에 들어간다. [Ignored Build Step으로 건너뛴 것도 센다](https://vercel.com/docs/project-configuration/project-settings#ignored-build-step).

## 30분마다 배포하기

`.github/workflows/release.yml`이 30분마다 `.github/release.sh`를 돌려, `main`에서 검사를 통과한 가장 최근 내용을 `release` 브랜치에 커밋 하나로 올린다. 온종일 배포해도 두 프로젝트를 합쳐 하루 96번이다.

두 프로젝트(`fit-my-trunk`, `fit-my-trunk-mcp`)의 Settings > Environments > Production > Branch Tracking이 `release`여야 한다. `main`으로 두면 실제 사이트가 바뀌지 않는다.

- 바로 배포하려면 GitHub의 Actions > 배포 > Run workflow를 누른다. 저장소에 쓰기 권한이 있는 사람만 누를 수 있다. 바뀐 것이 있으면 횟수를 한두 번 더 쓴다.
- 바뀐 것이 없거나 문서, 시험, 개발 도구만 바뀌었으면 올리지 않는다. 배포에 쓰지 않는 파일은 `release.sh`의 `UNUSED`에 있고 `release`에는 넣지 않는다.
- 봇이 합친 커밋(`AUTO_MERGE`)에는 검사가 돌지 않는다. 합친 지 10분이 지났고 바로 앞의 검사한 커밋이 통과했으면 함께 내보낸다.
- 프로젝트마다 쓰는 파일이 바뀌었을 때만 배포하고, 나머지는 `release`의 `vercel.json`에서 꺼 둔다. 연결 서버가 쓰는 파일은 `release.sh`의 `check fit-my-trunk-mcp` 줄에 있다. `worker/`에서 새 폴더의 파일을 부르면 여기에도 더한다.
- 횟수 제한에 걸린 프로젝트는 나갈 때까지 차례마다 다시 올린다. 빌드가 실패한 것은 다시 올리지 않는다.
- GitHub의 예약 실행은 붐빌 때 [늦어지거나 빠질 수 있다](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule). 밀린 것은 다음 차례에 함께 나간다. 공개 저장소에 60일 동안 활동이 없으면 예약이 꺼지며, Actions에서 다시 켠다.
- `release`에는 직접 푸시하거나 PR을 내지 않는다. 다른 커밋이 있으면 배포가 멈춘다.

## 공개하기

웹사이트 프로젝트(`fit-my-trunk`)의 Settings > Deployment Protection에서 **Standard Protection**으로 바꾸면 사이트 주소가 누구에게나 열린다.

- 저장소도 함께 공개한다. 사이트 아래쪽의 신고 링크가 저장소의 이슈로 이어져, 저장소가 비공개면 열리지 않는다.
- 연결 서버 프로젝트(`fit-my-trunk-mcp`)는 따로 잠겨 있다. 함께 바꾸지 않는다.
- RiDC 값은 저장소에서 뺐고, 다시 들어와도 `js/core/items.js`의 `publishable`이 사이트에서 뺀다.

## 비공개 저장소의 제한

무료 요금제(Hobby)는 저장소가 비공개인 동안 [커밋 작성자가 Vercel 계정 주인일 때만](https://vercel.com/docs/git#deploying-private-git-repositories) 배포한다.

- 주인이 GitHub에서 직접 합친 것은 배포된다.
- 봇이 자동으로 합친 데이터는 배포가 막힐 수 있다. 그때는 주인이 다음 PR을 합칠 때 함께 나간다.
- 저장소를 공개로 바꾸면 이 제한이 없어진다. 단, 포크에서 온 PR은 주인이 허락해야 배포할 수 있다. 허락하지 않는다.

무료 요금제는 개인의 비상업적 용도만 허용한다. 광고나 결제를 넣으려면 유료 요금제로 바꿔야 한다.
