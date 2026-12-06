#!/usr/bin/env bash
set -Eeuo pipefail

ROOT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.." && pwd)"
TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT
export TEST_DIR="$TMP_DIR"
export PATH="$TMP_DIR/bin:$PATH"
mkdir -p "$TMP_DIR/bin"
touch "$TMP_DIR/compose.yaml"

cat > "$TMP_DIR/bin/docker" <<'EOF'
#!/usr/bin/env bash
set -Eeuo pipefail
printf '%s\n' "$*" >> "$TEST_DIR/docker.log"
if [[ "$1" == compose ]]; then
  shift 3
  case "$1" in
    ps)
      if [[ "${2:-}" == -aq ]]; then printf 'container\n'; fi
      ;;
    up)
      if [[ "${FAIL_FIRST_UP:-}" == yes && ! -f "$TEST_DIR/failed" ]]; then
        touch "$TEST_DIR/failed"
        exit 1
      fi
      ;;
  esac
elif [[ "$1" == inspect ]]; then
  if [[ "$3" == *State.Running* ]]; then
    printf 'true %s\n' "$RUNNING_SOURCE"
  else
    printf 'sha256:previous\n'
  fi
elif [[ "$1 $2" == 'image ls' ]]; then
  printf '%s\n' ddfdb-archiv:1111111 ddfdb-archiv:2222222 \
    ddfdb-archiv:3333333 ddfdb-archiv:4444444 ddfdb-archiv:5555555 \
    ddfdb-archiv:6666666 ddfdb-archiv:7777777 ddfdb-archiv:custom
elif [[ "$1 $2" == 'image inspect' ]]; then
  if [[ "$4" == *Config.Labels* ]]; then
    printf 'true\n'
  else
    printf 'sha256:%s\n' "${5##*:}"
  fi
fi
EOF
cat > "$TMP_DIR/bin/curl" <<'EOF'
#!/usr/bin/env bash
if [[ "${HEALTHY:-yes}" == after_rollback ]]; then
  [[ "$(grep -c '^compose .* up ' "$TEST_DIR/docker.log")" -ge 2 ]]
else
  [[ "${HEALTHY:-yes}" == yes ]]
fi
EOF
cat > "$TMP_DIR/bin/sleep" <<'EOF'
#!/usr/bin/env bash
/bin/sleep 1
EOF
chmod +x "$TMP_DIR/bin/docker" "$TMP_DIR/bin/curl" "$TMP_DIR/bin/sleep"

export RUNNING_SOURCE=abc123 HEALTHY=yes
remote() {
  bash "$ROOT_DIR/scripts/deploy-archiv-remote.sh" "$1" \
    "$TMP_DIR/compose.yaml" archiv 3002 1 ddfdb-archiv ddfdb-archiv:1111111 abc123
}

[[ "$(remote check)" == match ]]
export RUNNING_SOURCE=different
[[ "$(remote check)" == different ]]
export RUNNING_SOURCE=abc123 HEALTHY=no
[[ "$(remote check)" == different ]]
export HEALTHY=yes

: > "$TMP_DIR/docker.log"
remote deploy
if grep -q '^image rm ddfdb-archiv:1111111$' "$TMP_DIR/docker.log"; then exit 1; fi
grep -q '^image rm ddfdb-archiv:7777777$' "$TMP_DIR/docker.log"
if grep -q '^image rm ddfdb-archiv:custom$' "$TMP_DIR/docker.log"; then exit 1; fi

: > "$TMP_DIR/docker.log"
export FAIL_FIRST_UP=yes
if remote deploy; then
  printf 'Expected the deployment to fail.\n' >&2
  exit 1
fi
grep -q '^image tag sha256:previous ddfdb-archiv:latest$' "$TMP_DIR/docker.log"
[[ "$(grep -c '^compose .* up ' "$TMP_DIR/docker.log")" == 2 ]]
if grep -q '^image rm ' "$TMP_DIR/docker.log"; then exit 1; fi

: > "$TMP_DIR/docker.log"
unset FAIL_FIRST_UP
export HEALTHY=after_rollback
if remote deploy; then
  printf 'Expected the health check to fail.\n' >&2
  exit 1
fi
grep -q '^image tag sha256:previous ddfdb-archiv:latest$' "$TMP_DIR/docker.log"
[[ "$(grep -c '^compose .* up ' "$TMP_DIR/docker.log")" == 2 ]]
printf 'Remote deployment tests passed.\n'
