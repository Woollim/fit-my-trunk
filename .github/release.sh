#!/usr/bin/env bash
# main에서 검사를 통과한 가장 최근 커밋을 찾아 release를 그 커밋으로 옮긴다. 배포할 것이 없으면 그대로 둔다(docs/deploy.md).
# 옮겼으면 GITHUB_OUTPUT에 moved=true를 적는다. DRY=1이면 옮기지 않고 무엇을 할지만 알린다.
set -euo pipefail
repo=${GITHUB_REPOSITORY:?}
git fetch -q origin main
old=$(git ls-remote origin refs/heads/release | cut -f1)
if [ -n "$old" ]; then
  git fetch -q origin release
  git merge-base --is-ancestor "$old" origin/main || { echo "release에 main에 없는 커밋이 있어 멈춰요."; exit 1; }
  range="$old..origin/main"
else
  range=origin/main
fi
for sha in $(git rev-list --first-parent --max-count=50 "$range"); do
  ok=$(gh api "repos/$repo/commits/$sha/check-runs?per_page=100" --jq '[.check_runs[] | select(.app.slug == "github-actions" and .name == "데이터와 연결 서버")] | length > 0 and all(.[]; .conclusion == "success")')
  [ "$ok" = true ] || { echo "검사를 통과하지 않아 건너뜀: ${sha:0:7}"; continue; }
  # 사이트와 연결 서버에 들어가지 않는 파일만 바뀌었으면 배포 횟수를 쓰지 않는다
  if [ -n "$old" ] && git diff --quiet "$old" "$sha" -- . ':(exclude).github' ':(exclude)docs' ':(exclude)test' ':(exclude)worker/test' ':(exclude)tools' ':(exclude)verify' ':(exclude,glob)*.md'; then
    echo "문서와 시험만 바뀌어 배포하지 않아요."; exit 0
  fi
  echo "배포할 커밋: $(git log -1 --format='%h %s' "$sha")"
  if [ -z "${DRY:-}" ]; then
    git push origin "$sha:refs/heads/release" # 되감기(강제 푸시)는 하지 않는다
    echo moved=true >> "${GITHUB_OUTPUT:-/dev/null}"
  fi
  exit 0
done
echo "새로 배포할 것이 없어요."
