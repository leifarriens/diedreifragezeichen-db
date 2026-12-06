#!/usr/bin/env bash
set -Eeuo pipefail

ROOT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

if [[ -z "${VPS:-}" ]]; then
  printf 'VPS must be set, for example: VPS=user@example.com %s\n' "$0" >&2
  exit 1
fi

PLATFORM="${DOCKER_PLATFORM:-linux/amd64}"
IMAGE_REPOSITORY="${IMAGE_REPOSITORY:-ddfdb-archiv}"
IMAGE_TAG="${IMAGE_TAG:-$(git rev-parse --short HEAD)}"
IMAGE="${IMAGE_REPOSITORY}:${IMAGE_TAG}"
VPS_APP_DIR="${VPS_APP_DIR:-/srv/ddfdb-archiv}"
VPS_COMPOSE_FILE="${VPS_COMPOSE_FILE:-$VPS_APP_DIR/compose.yaml}"
VPS_SERVICE="${VPS_SERVICE:-archiv}"
VPS_HEALTH_PORT="${VPS_HEALTH_PORT:-3002}"
VPS_HEALTH_TIMEOUT="${VPS_HEALTH_TIMEOUT:-600}"
ARCHIV_SOURCE_REV="${ARCHIV_SOURCE_REV:-}"

if [[ "$IMAGE_TAG" == latest ]]; then
  printf 'IMAGE_TAG must identify a version, not latest.\n' >&2
  exit 1
fi

if [[ ! "$VPS_HEALTH_TIMEOUT" =~ ^[1-9][0-9]*$ ]]; then
  printf 'VPS_HEALTH_TIMEOUT must be a positive number of seconds.\n' >&2
  exit 1
fi

if [[ -n "$ARCHIV_SOURCE_REV" && ! "$ARCHIV_SOURCE_REV" =~ ^[0-9a-f]{40,64}$ ]]; then
  printf 'ARCHIV_SOURCE_REV must be a Git tree hash.\n' >&2
  exit 1
fi

remote() {
  local command
  printf -v command 'bash -s -- %q %q %q %q %q %q %q %q' \
    "$1" "$VPS_COMPOSE_FILE" "$VPS_SERVICE" "$VPS_HEALTH_PORT" \
    "$VPS_HEALTH_TIMEOUT" "$IMAGE_REPOSITORY" "$IMAGE" "$ARCHIV_SOURCE_REV"
  # The arguments are shell-escaped above because ssh passes a command string.
  # shellcheck disable=SC2029
  ssh "$VPS" "$command" < scripts/deploy-archiv-remote.sh
}

if [[ -n "$ARCHIV_SOURCE_REV" ]]; then
  deployed_source="$(remote check)"
  if [[ "$deployed_source" == match ]]; then
    printf 'Archiv source is unchanged and the service is healthy; skipping deployment.\n'
    exit 0
  fi
fi

printf 'Building %s for %s...\n' "$IMAGE" "$PLATFORM"
docker build \
  --platform "$PLATFORM" \
  --label "org.ddfdb.archiv.managed=true" \
  --label "org.ddfdb.archiv.source=$ARCHIV_SOURCE_REV" \
  -t "$IMAGE" \
  -f services/archiv/Dockerfile \
  services/archiv

printf 'Copying image to %s...\n' "$VPS"
TRANSFER_ARCHIVE="$(mktemp)"
trap 'rm -f "$TRANSFER_ARCHIVE"' EXIT

docker save "$IMAGE" \
  | gzip -c \
  > "$TRANSFER_ARCHIVE"
TRANSFER_SIZE="$(wc -c < "$TRANSFER_ARCHIVE")"

if command -v pv >/dev/null 2>&1; then
  pv --size "$TRANSFER_SIZE" --force --wait --name 'image transfer' \
    "$TRANSFER_ARCHIVE" \
    | ssh "$VPS" 'bash -o pipefail -c "gunzip | docker load"'
else
  printf 'pv is not installed; transfer progress is unavailable. Install pv locally for a transfer meter.\n' >&2
  ssh "$VPS" 'bash -o pipefail -c "gunzip | docker load"' < "$TRANSFER_ARCHIVE"
fi

printf 'Restarting %s on %s...\n' "$VPS_SERVICE" "$VPS"
remote deploy

printf 'Archiv deployment completed: %s\n' "$IMAGE"
