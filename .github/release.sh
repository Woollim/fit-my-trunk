#!/usr/bin/env bash
# main에서 검사를 통과한 가장 최근 커밋을 찾아 release를 그 커밋으로 옮긴다. 옮길 것이 없으면 그대로 둔다.
# DRY=1이면 옮기지 않고 무엇을 할지만 알린다.
set -euo pipefail
repo=${GITHUB_REPOSITORY:?}
old=$(git ls-remote origin refs/heads/release | cut -f1)
if [ -n "$old" ]; then
  git fetch -q origin release
  git merge-base --is-ancestor "$old" origin/main || { echo "release에 main에 없는 커밋이 있어 멈춰요."; exit 1; }
  range="$old..origin/main"
else
  range=origin/main
fi
list=$(git rev-list --first-parent --max-count=30 "$range")
[ -n "$list" ] || { echo "새로 배포할 것이 없어요."; exit 0; }
for sha in $list; do
  ok=$(gh api "repos/$repo/commits/$sha/check-runs?per_page=100" --jq '[.check_runs[] | select(.app.slug == "github-actions" and .name == "데이터와 연결 서버")] | length > 0 and all(.[]; .conclusion == "success")')
  if [ "$ok" = true ]; then
    echo "배포할 커밋: $(git log -1 --format='%h %s' "$sha")"
    [ -n "${DRY:-}" ] || git push origin "$sha:refs/heads/release" # 되감기(강제 푸시)는 하지 않는다
    exit 0
  fi
  echo "검사를 통과하지 않아 건너뜀: ${sha:0:7}"
done
echo "검사를 통과한 새 커밋이 없어요."
