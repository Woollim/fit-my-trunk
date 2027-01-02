#!/usr/bin/env bash
# main에서 검사를 통과한 가장 최근 내용을 release 브랜치에 새 커밋 하나로 올린다. Vercel은 release를 배포한다(docs/deploy.md).
# 바뀐 것이 없으면 아무것도 올리지 않는다. DRY=1이면 올리지 않고 무엇을 할지만 알린다.
set -euo pipefail
repo=${GITHUB_REPOSITORY:?}
say() { echo "$1"; echo "$1" >> "${GITHUB_STEP_SUMMARY:-/dev/null}"; }

# 배포에 쓰지 않는 파일. 이것만 바뀌면 배포하지 않는다. .github을 빼야 기본 토큰으로 올릴 때 워크플로 권한에 걸리지 않는다
UNUSED=(.github docs test tools verify worker/test worker/dev.js AGENTS.md CLAUDE.md README.md TODO.md)
index=$(mktemp -u)
trap 'rm -f "$index"' EXIT
tree() { # 커밋에서 배포에 쓰는 파일만 남긴 트리. -f가 없으면 체크아웃한 main과 내용이 다를 때 거부한다
  GIT_INDEX_FILE=$index git read-tree "$1" &&
  GIT_INDEX_FILE=$index git rm -rqf --cached --ignore-unmatch -- "${UNUSED[@]}" &&
  GIT_INDEX_FILE=$index git write-tree
}

git fetch -q origin main
main=$(git rev-parse FETCH_HEAD)
old=$(git ls-remote origin refs/heads/release | cut -f1)
from= range=$main
if [ -n "$old" ]; then
  git fetch -q origin release
  from=$(git log -1 --format=%B "$old" | sed -n 's/^main: \([0-9a-f]\{40\}\)$/\1/p')
  if [ -z "$from" ] || ! git merge-base --is-ancestor "$from" "$main"; then
    say "release의 마지막 커밋이 main의 어느 커밋인지 알 수 없어 멈춰요. release에는 직접 푸시하지 않아요."; exit 1
  fi
  range="$from..$main"
fi

# 봇이 합친 커밋에는 검사가 돌지 않는다. 바로 앞의 검사한 커밋이 통과했으면 함께 내보낸다
pick= unchecked=
for sha in $(git rev-list --first-parent --max-count=100 "$range"); do
  state=$(gh api "repos/$repo/commits/$sha/check-runs?per_page=100" --jq '[.check_runs[] | select(.app.slug == "github-actions" and .name == "데이터와 연결 서버")] | if length == 0 then "none" elif all(.[]; .conclusion == "success") then "ok" else "no" end')
  # 방금 합친 커밋은 검사가 아직 등록되지 않았을 수 있다
  if [ "$state" = none ] && [ $(( $(date +%s) - $(git log -1 --format=%ct "$sha") )) -lt 600 ]; then state=no; fi
  case $state in
    ok) pick=${unchecked:-$sha}; break ;;
    none) unchecked=${unchecked:-$sha} ;;
    *) unchecked=; say "검사가 끝나지 않았거나 실패해 건너뜀: ${sha:0:7}" ;;
  esac
done
[ -n "$pick" ] || [ -z "$from" ] || pick=${unchecked:-$from}
[ -n "$pick" ] || { say "검사를 통과한 커밋이 없어 배포하지 않아요."; exit 0; }

last=
[ -z "$from" ] || last=$(tree "$from")
new=$(tree "$pick")
if [ -n "$last" ]; then
  # 프로젝트마다 쓰는 파일이 바뀌었거나 직전 배포가 하루 횟수 제한에 걸렸을 때만 켠다. 나머지는 꺼서 남은 횟수를 꼭 필요한 쪽이 쓰게 한다
  limited=$(gh api "repos/$repo/commits/$old/status" --jq '.statuses[] | select(.state == "failure" and ((.description // "") | contains("rate limited"))) | .context')
  due=
  check() { # 프로젝트 이름, vercel.json 자리, 그 프로젝트가 쓰는 파일
    local name=$1 file=$2 blob; shift 2
    if grep -qx "Vercel – $name" <<< "$limited" || ! git diff --quiet "$last" "$new" -- "$@"; then due="$due $name"; return; fi
    blob=$(git show "$pick:$file" | sed 's/"release": true/"release": false/' | git hash-object -w --stdin)
    GIT_INDEX_FILE=$index git update-index --cacheinfo "100644,$blob,$file"
  }
  # 웹사이트의 api/가 worker/src를 함께 쓴다
  check fit-my-trunk vercel.json . ':(exclude)worker/api' ':(exclude)worker/public' ':(exclude)worker/*.json'
  check fit-my-trunk-mcp worker/vercel.json worker js/core data .agents/skills scripts/build-data.js
  [ -n "$due" ] || { say "새로 배포할 것이 없어요."; exit 0; }
  new=$(GIT_INDEX_FILE=$index git write-tree)
  say "배포할 프로젝트:$due"
fi
say "배포할 커밋: $(git log -1 --format='%h %s' "$pick")"
[ -z "${DRY:-}" ] || exit 0
export GIT_AUTHOR_NAME='github-actions[bot]' GIT_AUTHOR_EMAIL='41898282+github-actions[bot]@users.noreply.github.com'
export GIT_COMMITTER_NAME=$GIT_AUTHOR_NAME GIT_COMMITTER_EMAIL=$GIT_AUTHOR_EMAIL
commit=$(printf '배포: %s\n\nmain: %s\n' "$(git log -1 --format=%s "$pick")" "$pick" | git commit-tree "$new" ${old:+-p "$old"})
git push -q origin "$commit:refs/heads/release" # 강제 푸시는 하지 않는다
