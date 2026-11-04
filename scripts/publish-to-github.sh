#!/usr/bin/env bash
# publish-to-github.sh: send finished main from the record (GitLab origin) to the publish target (GitHub).
# What this is: the one script that sends finished main to GitHub. Nothing else pushes there.
# Why it exists: GitLab origin is the record and GitHub only gets finished main. A script makes the rule hold every time.
# How to use it: on main, with a clean tree, run bash scripts/publish-to-github.sh. Add --dry-run to see what it would push.
# Next step: if it refuses, read the one line it prints, fix that, and run it again.
#
# Terms, each with its concept page in the continuity bible:
#   gate: docs/4-explanation/concepts/GATE.md
#   one home for each fact (the remotes file): docs/4-explanation/concepts/ONE-HOME-FOR-EACH-FACT.md
#
# Order: on main -> clean tree -> both remotes exist -> HEAD is exactly origin/main -> publication gate -> verify ->
#        github/main is an ancestor (fast-forward only) -> push main with BIBLE_PUBLISH=1 -> print what was pushed.
set -euo pipefail
ROOT="$(git rev-parse --show-toplevel)"
cd "$ROOT"
SELF="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CFG="$SELF/remotes.config.json"
read -r RECORD PUBLISH BRANCH ENV_NAME < <(node -e '
  const c = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"));
  console.log(c.record.remote, c.publish.remote, c.publish.branch, c.publish_env);' "$CFG")
DRY=0
[ "${1:-}" = "--dry-run" ] && DRY=1

refuse() { echo "publish refused: $1" >&2; echo "Fix: $2" >&2; exit 1; }

branch="$(git symbolic-ref --quiet --short HEAD || true)"
[ "$branch" = "$BRANCH" ] || refuse "you are on '${branch:-no branch}', not $BRANCH." "git switch $BRANCH, then run this again."
[ -z "$(git status --porcelain)" ] || refuse "the tree is not clean." "commit or stash your changes, then run this again."
git remote get-url "$RECORD" >/dev/null 2>&1 || refuse "there is no remote named $RECORD (the record)." "see scripts/remotes.config.json for the url, then git remote add $RECORD <url>."
git remote get-url "$PUBLISH" >/dev/null 2>&1 || refuse "there is no remote named $PUBLISH (the publish target)." "see scripts/remotes.config.json for the url, then git remote add $PUBLISH <url>."

git fetch --quiet "$RECORD" "$BRANCH" 2>/dev/null || refuse "could not fetch $BRANCH from $RECORD." "check that $RECORD has a $BRANCH branch and that you can reach it, then run this again."
head="$(git rev-parse HEAD)"
tip="$(git rev-parse "$RECORD/$BRANCH")"
[ "$head" = "$tip" ] || refuse "$BRANCH is at ${head:0:7} but $RECORD/$BRANCH is at ${tip:0:7}. Only the tip of $RECORD/$BRANCH is published." "git pull --ff-only $RECORD $BRANCH (a local commit that is not on $RECORD goes through a merge request first)."

node scripts/check-private.mjs
npm run --silent verify

git fetch --quiet "$PUBLISH" "$BRANCH" 2>/dev/null || true
from="(none)"
if git rev-parse --verify --quiet "$PUBLISH/$BRANCH" >/dev/null; then
  git merge-base --is-ancestor "$PUBLISH/$BRANCH" HEAD || refuse "$PUBLISH/$BRANCH has commits that are not on $RECORD/$BRANCH: the two remotes diverged." "merge $PUBLISH/$BRANCH into a branch from $RECORD/$BRANCH, verify, open a merge request on $RECORD, merge it, then publish again."
  from="$(git rev-parse --short "$PUBLISH/$BRANCH")"
fi
count="$(if [ "$from" = "(none)" ]; then git rev-list --count HEAD; else git rev-list --count "$from..HEAD"; fi)"

if [ "$DRY" = "1" ]; then
  echo "dry run: would push $BRANCH ${head:0:7} to $PUBLISH ($from -> ${head:0:7}, $count commit(s)). Nothing was pushed."
  exit 0
fi
if [ "$count" = "0" ]; then
  echo "published: nothing to do. $PUBLISH/$BRANCH is already at ${head:0:7}."
  exit 0
fi
# The one push. BIBLE_PUBLISH=1 is what scripts/guard-publish-target.mjs looks for; ALLOW_MAIN_PUSH=1 is the pre-push
# hook's word for an authorised promotion. git refuses anything but a fast-forward here (no --force, ever).
env "$ENV_NAME=1" ALLOW_MAIN_PUSH=1 git push "$PUBLISH" "$BRANCH:$BRANCH"
echo "published: $PUBLISH $BRANCH $from -> ${head:0:7} ($count commit(s))"
