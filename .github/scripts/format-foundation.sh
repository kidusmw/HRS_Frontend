#!/usr/bin/env bash
set -euo pipefail

# Run from the workspace root after the frozen Bun installation.
formatter="$(pwd -P)/apps/web/node_modules/.bin/oxfmt"
paths=(
  apps/web/src
  apps/web/vite.config.ts
  apps/web/qualification
  apps/web/tsconfig.json
  apps/web/package.json
  packages/contracts/src
  packages/contracts/tsconfig.json
  packages/contracts/tsconfig.test.json
  packages/contracts/package.json
  packages/views/src
  packages/views/tsconfig.json
  packages/views/package.json
)
case "${1:-check}" in
  check) "$formatter" --check "${paths[@]}" ;;
  write) "$formatter" "${paths[@]}"; "$formatter" --check "${paths[@]}" ;;
  patch)
    # Format a clean archive of the requested committed tree, never the tested tree.
    # Usage: patch <absolute checkout path> <absolute patch output path>
    checkout="${2:?missing checkout}"
    output="${3:?missing patch output}"
    scratch="$(mktemp -d)"
    trap 'rm -rf -- "$scratch"' EXIT
    git -C "$checkout" archive HEAD | tar -x -C "$scratch"
    (
      cd "$scratch"
      git init -q
      git add -f -- "${paths[@]}"
      "$formatter" "${paths[@]}"
      "$formatter" --check "${paths[@]}"
      git diff --binary -- "${paths[@]}" > "$output"
      git diff --check
      if [[ -s "$output" ]]; then
        # Prove the emitted patch applies cleanly to the exact committed input.
        git restore --worktree -- "${paths[@]}"
        git apply --check "$output"
        git apply "$output"
        "$formatter" --check "${paths[@]}"
      fi
    )
    ;;
  *) printf 'Usage: %s check|write|patch\n' "$0" >&2; exit 2 ;;
esac
