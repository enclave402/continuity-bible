#!/usr/bin/env bash
# What this is: the installer that points git at the hooks kept in scripts/git-hooks.
# Why it exists: git only runs hooks from one folder, so each clone must be told to use this one.
# How to use it: bash scripts/install-git-hooks.sh, once per clone. It sets core.hooksPath to scripts/git-hooks.
# Next step: make a commit. The four hooks there now run: pre-commit, pre-push, pre-merge-commit and commit-msg.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
chmod +x "$ROOT"/scripts/git-hooks/* "$ROOT"/scripts/cleanup_scratch.sh
git -C "$ROOT" config core.hooksPath scripts/git-hooks
echo "git hooks installed: core.hooksPath = scripts/git-hooks"
