#!/usr/bin/env bash
set -euo pipefail

version="$(awk '
  /^catalog:$/ { in_catalog = 1; next }
  in_catalog && /^[^[:space:]]/ { exit }
  in_catalog && $1 == "\"@playwright/test\":" {
    gsub(/"/, "", $2)
    print $2
    exit
  }
' pnpm-workspace.yaml)"

if [[ -z "$version" ]]; then
  echo 'Could not find @playwright/test in the pnpm workspace catalog' >&2
  exit 1
fi

printf 'version=%s\n' "$version" >> "$GITHUB_OUTPUT"
