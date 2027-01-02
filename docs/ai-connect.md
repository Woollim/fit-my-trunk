# ChatGPT, Codex, Claude 연결하기

없는 차나 가구를 각자 쓰는 AI로 찾아 추가하는 방법이다. 치수를 찾는 비용은 사용자의 AI 구독에서 나가고, 우리 서비스는 로그인 정보를 받지 않는다.

설치 없이 사이트에서 바로 쓰는 무료 AI는 [free-ai.md](free-ai.md)에 따로 있다.

세 가지 길이 있고 모두 같은 스킬(차는 [add-vehicle](../.agents/skills/add-vehicle/SKILL.md), 가구는 [add-furniture](../.agents/skills/add-furniture/SKILL.md))의 순서를 따른다.

| 방법 | 필요한 것 | PR을 올리는 계정 |
| --- | --- | --- |
| 연결 서버(MCP) | 아래 "서버 켜기"가 끝난 주소 | 서비스 봇. 사용자는 GitHub 계정이 없어도 된다 |
| 저장소에서 바로 | Codex나 Claude Code, 저장소 권한 | 사용자 본인 |
| 복사와 붙여넣기 | 웹 검색이 되는 아무 AI | 없음. 자기 기기에만 저장된다 |

## 연결 서버 추가하기

`https://<서버 주소>/mcp`를 넣는다. 로그인은 없다.

- **ChatGPT**: 웹의 [플러그인](https://chatgpt.com/plugins)에서 + 버튼 → Add custom MCP server → 서버 주소 입력, 인증은 No authentication → Create as a plugin → 설치. ([안내](https://developers.openai.com/api/docs/guides/developer-mode)) 업무용 계정은 관리자 설정에 따라 막혀 있을 수 있다.
- **Codex**: `codex mcp add fit-my-trunk --url https://<서버 주소>/mcp` ([안내](https://learn.chatgpt.com/docs/extend/mcp.md))
- **Claude**: 커넥터 화면에서 Add → Add custom connector → 서버 주소 입력, 로그인 방식은 No sign-in. 무료 요금제는 직접 추가하는 커넥터가 1개까지다. ([안내](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp))
- **Claude Code**: `claude mcp add --transport http fit-my-trunk https://<서버 주소>/mcp`

### 플러그인으로 한 번에 설치하기

`plugin/` 폴더 하나에 연결 주소와 답하는 순서(`skills/check-fit`)를 함께 담았다. Claude와 Codex가 읽는 설정 파일이 달라 둘 다 있다.

- **Claude Code**: `claude plugin marketplace add Woollim/fit-my-trunk` 다음 `claude plugin install fit-my-trunk@fit-my-trunk`
- **Codex와 ChatGPT 데스크톱 앱**: `codex plugin marketplace add Woollim/fit-my-trunk` 다음 플러그인 목록에서 설치 ([안내](https://developers.openai.com/plugins/build/plugins))
- **Claude와 ChatGPT의 웹, 휴대폰**: 공개 목록에 오르기 전에는 위의 방법으로 서버 주소를 직접 넣는다.

### 공개 목록에 올리기 (운영자)

서버가 누구에게나 열려 있어야 심사를 받는다. 신청은 운영자 계정으로만 할 수 있다.

- **Claude**: [디렉터리 관리 화면](https://claude.ai/directory/manage)에서 두 건을 낸다. MCP connector에는 서버 주소를, Plugin bundle에는 이 저장소와 경로 `plugin`을 넣는다. ([안내](https://claude.com/docs/plugins/submit))
- **ChatGPT**: `plugin/` 폴더를 ZIP으로 묶어 낸다. 본인이나 사업자 확인, 서버 주소의 소유 확인 파일, 이용약관 주소, 시험 질문(되는 것 5개, 안 되는 것 3개), 시연 영상이 필요하다. ([안내](https://developers.openai.com/plugins/deploy/submission))

연결한 뒤 "내차에실릴까에 ○○ 추가해 줘"라고 말하면 된다. 등록 전에 치수 표를 보여 주고 동의를 받는다.

| 도구 | 하는 일 |
| --- | --- |
| `get_guide` | 차용이나 가구용 스킬 내용을 돌려준다. 스킬을 설치하지 않아도 같은 순서로 일하게 한다 |
| `find_item` | 이미 있는 차나 가구인지 찾는다. 차 치수는 항목 이름만 알려 주고 숫자는 주지 않는다 |
| `check_fit` | 2열을 세웠을 때와 접었을 때 실리는지 판정한다. 목록에 있는 차면 같은 차와 가구로 사이트의 3D를 여는 주소(`view3d`)도 준다 |
| `submit_item` | 검사를 통과한 한 건을 PR로 올린다 |

## 저장소에서 바로 추가하기

저장소를 받은 폴더에서 Codex나 Claude Code를 열고 "○○ 추가해 줘"라고 하면 스킬이 불린다. 직접 부르려면 Codex는 `$add-vehicle`이나 `$add-furniture`, Claude Code는 `/add-vehicle`이나 `/add-furniture`다. 스킬 원본은 `.agents/skills`에 있고 `.claude/skills` 안의 항목은 그 폴더를 가리키는 링크라서 원본만 고치면 된다.

## 서버 켜기 (운영자가 한 번)

1. **GitHub App 만들기**: GitHub Settings → Developer settings → GitHub Apps → New. Webhook은 끄고, Repository permissions에서 Contents와 Pull requests만 Read and write로 준다. 만든 뒤 이 저장소에만 설치한다.
2. **값 세 개 챙기기**: App ID, 설치 번호(설치 화면 주소 끝의 숫자), 비밀 키(Private keys에서 만들어 .pem 내려받기).
3. **Vercel 프로젝트 만들기**: 웹사이트([deploy.md](deploy.md))와 별도로 [새 프로젝트](https://vercel.com/new)를 하나 더 만든다. 같은 저장소를 고르고 **Root Directory**를 `worker`로 둔다. 나머지 빌드 설정은 `worker/vercel.json`이 정한다. "Include files outside the root directory"는 기본값대로 켜 둔다.
4. **환경 변수 넣기**: 같은 화면의 Environment Variables에 `GITHUB_APP_ID`, `GITHUB_INSTALLATION_ID`, `GITHUB_PRIVATE_KEY`(.pem 파일 내용 전체)를 넣고 Deploy를 누른다. 적용 환경은 **Production**만 고른다. 미리보기에 열어 두면 PR 브랜치의 코드가 비밀 키를 쓸 수 있다.
5. **접속 열기**: 프로젝트의 Settings > Deployment Protection을 **Standard Protection**으로 둔다. All Deployments로 잠그면 AI 앱이 접속하지 못한다.
6. **확인하기**: 로그인하지 않은 브라우저 창에서 서버 주소를 열어 "내차에실릴까 연결 서버예요"가 보이는지 본다. 주소 끝에 `/mcp`를 붙이면 `Method not allowed`가 나와야 한다. AI 앱을 연결해 아무 차나 찾아본다.
7. **몰려드는 요청 막기**: 프로젝트의 [Firewall](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting)에서 규칙을 하나 만든다. 조건은 Request Path에 `/mcp`가 들어 있음(Contains), 동작은 Rate Limit, 기준은 IP 주소마다 1분에 60번. ChatGPT 같은 앱은 여러 사용자의 요청이 같은 IP로 들어올 수 있어 너무 낮추지 않는다.
8. **키 지우기**: 내 컴퓨터의 `.pem` 파일을 지운다.

환경 변수를 넣기 전에는 찾기와 판정만 되고, 등록은 "아직 켜지지 않았다"고 답한다. 나중에 넣었으면 다시 배포해야 적용된다.

데이터 PR이 합쳐지면 다음 차례에 Vercel이 새로 배포한다([30분마다 배포하기](deploy.md#30분마다-배포하기)). 단, 저장소가 비공개인 동안에는 봇이 자동으로 합친 데이터가 저장소 주인이 다음 PR을 합칠 때 함께 나간다.

내 컴퓨터에서 켜 보려면 `worker` 폴더에서 `npm ci`와 `npm run dev`를 실행한다. 주소는 `http://localhost:8787/mcp`다.

## 올라온 PR 검증하기

차나 가구 PR이 올라오면 GitHub Actions의 "AI 검증"이 돌고 의견과 라벨을 단다.

1. **규칙 검사**: 한 건만 담았는지, 형식과 범위, 중복, 증적을 본다. 실패하면 AI를 부르지 않고 반려한다.
2. **증적 가져오기**: 출처 주소를 열어 글, 이미지, PDF를 모은다. 적힌 원문이 실제로 있는지도 본다. robots.txt로 수집을 막은 주소는 열지 않고 확인 필요로 둔다. 받은 내용은 대조에만 쓰고 저장하지 않는다.
3. **AI 대조**: 값, 차나 제품, 재는 위치, 개인정보를 대조한다. 기준은 [verify/PROMPT.md](../verify/PROMPT.md)에 있다.
4. **결과**: `AI 통과`, `AI 확인 필요`, `AI 반려` 중 하나를 단다. 출처를 못 열었거나 AI가 실행되지 않으면 통과가 아니라 확인 필요다.

**자동 합치기**: 저장소 주인이나 협업자가 올렸고, 새 파일 하나만 더하고, 모든 기준을 통과한 PR만 합친다. 외부인과 연결 서버의 봇이 올린 PR은 통과해도 저장소 주인이 직접 합친다. 있는 값을 고치는 PR, 코드 PR, 확인 필요나 반려가 나온 PR은 저장소 주인이 직접 합친다. 입구 폭이나 높이를 못 찾은 차와 직접 잰 값이 있는 차는 확인 필요가 된다. AI나 `verify/PROMPT.md`를 바꾸면 답을 아는 27건으로 다시 시험한다: Actions의 "AI 검증 시험". 틀린 것이 하나라도 통과하면 실패한다.

저장소의 Settings → Secrets and variables → Actions → Variables에서 바꾼다. 비워 두면 기본값이다.

| 변수 | 기본값 | 뜻 |
| --- | --- | --- |
| `AUTO_MERGE` | `true` | `true`면 주인과 협업자의 새 데이터 PR을 자동으로 합치고, `false`면 바로 끈다 |
| `VERIFY_AI` | `copilot` | `claude`로 바꾸면 Claude를 쓴다 |
| `VERIFY_MODEL` | AI별 기본 모델 | 모델 이름 |
| `VERIFY_DAILY_MAX` | `20` | 하루에 AI로 검증할 횟수. 넘으면 확인 필요로 둔다 |

Copilot은 비밀값이 필요 없고 저장소 주인의 [Copilot 사용량](https://docs.github.com/en/copilot/concepts/agents/copilot-cli/copilot-cli-in-github-actions)으로 돈다. Claude를 쓰려면 같은 화면의 Secrets에 `CLAUDE_CODE_OAUTH_TOKEN`(`claude setup-token`으로 만든 구독 토큰)이나 `ANTHROPIC_API_KEY` 중 하나를 넣는다.

## 막아 둔 것

- 봇은 `item/` 브랜치에 `data/` 아래 JSON 파일 하나만 쓴다.
- 정해진 항목의 숫자, 짧은 글자, https 주소만 받는다. 중고 거래 글 주소는 거절한다.
- 제출 PR은 서비스 전체에서 하루 20개, 열린 것은 30개까지다. 같은 항목을 또 내면 열린 PR에 의견으로 남기고, 의견은 6개까지다. 환경 변수 `MAX_DAILY`, `MAX_OPEN_PRS`, `MAX_COMMENTS`로 바꾼다. PR을 만든 뒤에도 다시 세어, 하루 제한을 넘겼으면 바로 닫는다. 한꺼번에 많이 들어오면 잠깐 열렸다 닫히는 PR이 생길 수 있어 서버 켜기 7번의 규칙을 함께 둔다.
- 이메일, 개인 전화번호, 로그인 정보가 든 주소가 섞인 제출은 올리지 않는다. 이름 칸에는 주소를 적을 수 없다.
- 한 요청에 묶은 호출은 5개까지만 받는다.
- RiDC 값은 저장소에서 뺐다. 다시 들어와도 사이트와 연결 서버로는 내보내지 않는다(`js/core/items.js`의 `publishable`).
- 로그인이 없으므로 서버 주소를 아는 사람은 누구나 제출할 수 있다. 장난이 늘면 로그인을 붙여야 한다.
- PR 하나에는 차나 가구 한 건만 담는다. 바꾼 치수마다 출처 주소와 자료에 적힌 문구가 증적으로 있어야 자동 검사를 통과한다. 여러 건을 한꺼번에 고쳐야 하면 저장소 주인이 `데이터 일괄 수정` 라벨을 붙인다.
- 다른 사이트의 이미지나 표는 올리지 않고 주소만 남긴다. RiDC는 동의 없는 복제를 [약관](https://www.ridc.org.uk/terms-and-conditions)으로 금지한다. 사진은 본인이 직접 잰 것만 PR 화면에 올린다. 연결 서버로는 사진을 보낼 수 없다.
