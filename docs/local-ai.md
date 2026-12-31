# 사이트에서 내 컴퓨터의 Claude와 Codex 부르기

사이트에 차나 가구 이름을 적으면, 내 컴퓨터에 설치된 Claude Code나 Codex가 웹에서 치수를 찾고 답이 사이트로 바로 돌아온다. 요금은 내 구독 사용량에서 나간다.

**지금은 저장소 주인이 자기 컴퓨터에서만 쓴다.** 다른 사용자에게 안내하거나 배포하지 않는다. 까닭은 아래 "규정"에 있다.

```
사이트(크롬) → http://127.0.0.1:47615 (local/bridge.js) → claude 또는 codex → 웹 검색
```

## 켜기

Node 22 이상, 그리고 구독 계정으로 로그인해 둔 `claude`나 `codex`가 있어야 한다. `codex`를 따로 설치하지 않았으면 맥의 ChatGPT 앱에 든 것을 쓴다.

1. 저장소 폴더에서 `node local/bridge.js`를 실행한다. 설치할 것은 없다.
2. 처음이면 터미널에 나온 주소를 크롬에서 열고 "내 컴퓨터의 AI 연결"을 누른다. 크롬이 이 기기의 앱에 접근해도 되는지 물으면 허용한다.
3. 둘 다 있으면 "찾을 때 쓸 AI"에서 고른다.

다음부터는 1번만 하면 된다. 프로그램을 끄면(Ctrl+C) 사이트는 다른 AI나 복사하는 방식으로 돌아간다. 모든 연결을 끊으려면 `~/.fit-my-trunk/keys.json`을 지운다.

- Claude는 Sonnet, Codex는 기본 모델을 쓴다. 바꾸려면 `FIT_CLAUDE_MODEL`, `FIT_CODEX_MODEL` 환경 변수에 모델 이름을 넣고 켠다.
- 개발 중인 화면에 붙이려면 `node local/bridge.js http://localhost:8000`.
- 사파리는 https 사이트에서 `http://127.0.0.1`로 보내는 요청을 막을 수 있어 크롬 기준으로 만들었다. 휴대폰에서는 되지 않는다.

## 막아 둔 것

- `127.0.0.1`에서만 접속을 받고, 요청의 Origin이 우리 사이트이고 Host가 정확히 맞을 때만 답한다.
- 처음 연결할 때 터미널에 나온 한 번짜리 주소가 필요하다. 다섯 번 틀리면 다시 켜야 한다. 그 뒤에는 브라우저가 받은 열쇠로 확인하고, 컴퓨터에는 열쇠의 해시만 저장한다.
- AI에는 웹 검색과 페이지 읽기만 준다. 명령 실행, MCP 서버, 플러그인, 훅은 끄고 빈 임시 폴더에서 돌린다. Codex는 파일 고치기 도구를 목록에서 뺄 수 없어, 읽기 전용 샌드박스로 쓰기를 막고 명령 실행이나 파일 변경이 보이면 바로 멈춘다.
- 로그인 정보 파일은 읽지 않는다. `claude auth status`와 `codex login status`의 답에서 로그인 방식만 보고, 구독이 아니라 API 키로 로그인돼 있으면 쓰지 않는다.
- `ANTHROPIC_`, `OPENAI_` 같은 환경 변수도 넘기지 않는다. 모르는 사이에 API 요금이 나가지 않게 하려는 것이다.
- 한 번에 둘까지만 돌고, 화면을 닫거나 5분 가까이 지나거나 프로그램을 끄면 멈춘다. 답이 JSON이 아니면 한 번만 더 묻는다.

크롬은 공개 사이트가 내 컴퓨터로 요청을 보낼 때 [허용을 받게 한다](https://developer.chrome.com/docs/modern-web-guidance/guides/security/local-network-access). `local.js`는 버튼을 눌렀을 때만 그 창이 뜨게 하고, `vercel.json`의 콘텐츠 보안 정책은 이 주소 하나만 더 연다.

## 규정 (2026-12-31 확인)

- **Claude**: [Claude Code 규정](https://code.claude.com/docs/en/legal-and-compliance)은 외부 개발자가 자기 앱에 Claude.ai 로그인을 넣거나, 사용자를 대신해 구독 자격으로 요청을 보내는 것을 허용하지 않는다. 사용자가 고치지 않은 Claude Code에 자기 구독으로 로그인하는 것은 막지 않고, 구독 한도는 개인의 평범한 사용을 전제로 한다. 우리 사이트가 다른 사람의 Claude Code를 부르는 구조가 여기에 걸리는지는 분명하지 않으므로, 열기 전에 Anthropic에 물어야 한다.
- **Codex**: [ChatGPT 요금제 안내](https://developers.openai.com/siwc/token-sharing-open-source)는 오픈소스이면서 로컬에서 도는 앱이 요금제를 쓰는 길을 두고, 유료이거나 원격에서 도는 앱은 신청서를 내게 한다. 설치된 Codex CLI를 웹사이트가 부르는 경우는 따로 적혀 있지 않다. [Codex 인증 문서](https://learn.chatgpt.com/codex/auth)는 자동화에는 API 키를 권하고, 믿을 수 없는 곳이나 공개된 환경에 Codex 실행을 열지 말라고 한다.
