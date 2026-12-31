# ChatGPT, Codex, Claude 연결하기

없는 차나 가구를 각자 쓰는 AI로 찾아 추가하는 방법이다. 치수를 찾는 비용은 사용자의 AI 구독에서 나가고, 우리 서비스는 로그인 정보를 받지 않는다.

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

연결한 뒤 "내차에실릴까에 ○○ 추가해 줘"라고 말하면 된다. 등록 전에 치수 표를 보여 주고 동의를 받는다.

| 도구 | 하는 일 |
| --- | --- |
| `get_guide` | 차용이나 가구용 스킬 내용을 돌려준다. 스킬을 설치하지 않아도 같은 순서로 일하게 한다 |
| `find_item` | 이미 있는 차나 가구인지 찾는다 |
| `check_fit` | 2열을 세웠을 때와 접었을 때 실리는지 판정한다 |
| `submit_item` | 검사를 통과한 한 건을 PR로 올린다 |

## 저장소에서 바로 추가하기

저장소를 받은 폴더에서 Codex나 Claude Code를 열고 "○○ 추가해 줘"라고 하면 스킬이 불린다. 직접 부르려면 Codex는 `$add-vehicle`이나 `$add-furniture`, Claude Code는 `/add-vehicle`이나 `/add-furniture`다. 스킬 원본은 `.agents/skills`에 있고 `.claude/skills` 안의 항목은 그 폴더를 가리키는 링크라서 원본만 고치면 된다.

## 서버 켜기 (운영자가 한 번)

1. **GitHub App 만들기**: GitHub Settings → Developer settings → GitHub Apps → New. Webhook은 끄고, Repository permissions에서 Contents와 Pull requests만 Read and write로 준다. 만든 뒤 이 저장소에만 설치한다.
2. **값 세 개 챙기기**: App ID, 설치 번호(설치 화면 주소 끝의 숫자), 비밀 키(.pem 내려받기).
3. **비밀 키 형식 바꾸기**: `openssl pkcs8 -topk8 -nocrypt -in 받은파일.pem -out key.pem`
4. **올리기**: Cloudflare 계정으로 로그인한 뒤 `worker` 폴더에서 실행한다.

   ```bash
   npm ci
   npx wrangler@4 deploy
   npx wrangler@4 secret put GITHUB_APP_ID
   npx wrangler@4 secret put GITHUB_INSTALLATION_ID
   npx wrangler@4 secret put GITHUB_PRIVATE_KEY < key.pem
   ```
5. **키 지우기**: 내 컴퓨터의 `.pem` 파일 두 개를 지운다.

비밀값을 넣기 전에는 찾기와 판정만 되고, 등록은 "아직 켜지지 않았다"고 답한다. 데이터 PR을 합친 뒤에는 `npx wrangler@4 deploy`를 다시 해야 새 항목이 서버에 나타난다.

`check_fit`은 계산이 무거워 Cloudflare Workers 무료 요금제의 [요청당 CPU 10ms](https://developers.cloudflare.com/workers/platform/limits/)를 넘을 수 있다. 그때는 유료 요금제가 필요하다.

## 막아 둔 것

- 봇은 `item/` 브랜치에 `data/` 아래 JSON 파일 하나만 쓴다. 합치기는 저장소 주인이 한다.
- 정해진 항목의 숫자, 짧은 글자, https 주소만 받는다. 중고 거래 글 주소는 거절한다.
- 제출은 서비스 전체에서 1분에 10번 안팎, 열린 제출 PR은 30개까지다. 숫자는 `worker/wrangler.jsonc`에서 바꾼다.
- 로그인이 없으므로 서버 주소를 아는 사람은 누구나 제출할 수 있다. 장난이 늘면 로그인을 붙여야 한다.
- PR 하나에는 차나 가구 한 건만 담는다. 바꾼 치수마다 출처 주소와 자료에 적힌 문구가 증적으로 있어야 자동 검사를 통과한다. 여러 건을 한꺼번에 고쳐야 하면 저장소 주인이 `데이터 일괄 수정` 라벨을 붙인다.
- 다른 사이트의 이미지나 표는 올리지 않고 주소만 남긴다. RiDC는 동의 없는 복제를 [약관](https://www.ridc.org.uk/terms-and-conditions)으로 금지한다. 사진은 본인이 직접 잰 것만 PR 화면에 올린다. 연결 서버로는 사진을 보낼 수 없다.
- 출처 페이지에 그 숫자가 정말 있는지는 자동으로 확인하지 않는다. 합치기 전에 사람이 봐야 한다.
