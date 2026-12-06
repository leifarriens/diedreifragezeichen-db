#!/usr/bin/env bash
set -Eeuo pipefail

mode="$1"
compose_file="$2"
service="$3"
health_port="$4"
health_timeout="$5"
repository="$6"
image="$7"
source_rev="$8"

compose() {
  docker compose -f "$compose_file" "$@"
}

healthy() {
  curl --fail --silent --max-time 3 "http://127.0.0.1:$health_port/healthz" > /dev/null
}

wait_healthy() {
  local start=$SECONDS
  while ! healthy; do
    if (( SECONDS - start >= health_timeout )); then
      return 1
    fi
    sleep 5
  done
}

test -f "$compose_file"
container="$(compose ps -aq "$service")"

if [[ "$mode" == check ]]; then
  if [[ -n "$container" ]] \
    && [[ "$(docker inspect --format '{{.State.Running}} {{index .Config.Labels "org.ddfdb.archiv.source"}}' "$container")" == "true $source_rev" ]] \
    && healthy; then
    printf 'match\n'
  else
    printf 'different\n'
  fi
  exit 0
fi

if [[ "$mode" != deploy ]]; then
  printf 'Unknown deployment mode: %s\n' "$mode" >&2
  exit 1
fi

previous_image=""
if [[ -n "$container" ]]; then
  previous_image="$(docker inspect --format '{{.Image}}' "$container")"
fi

rollback() {
  local status=$?
  trap - ERR
  printf 'Deployment failed; recent service logs follow.\n' >&2
  if ! compose logs --tail=100 "$service" >&2; then
    printf 'Could not retrieve service logs.\n' >&2
  fi
  if [[ -n "$previous_image" ]]; then
    printf 'Restoring previous image %s...\n' "$previous_image" >&2
    if docker image tag "$previous_image" "$repository:latest" \
      && compose up -d --no-deps --force-recreate --pull never "$service" \
      && wait_healthy; then
      printf 'Previous image restored and healthy.\n' >&2
    else
      printf 'Rollback failed; manual intervention is required.\n' >&2
    fi
  else
    printf 'No previous container found; manual intervention is required.\n' >&2
  fi
  exit "$status"
}
trap rollback ERR

docker image tag "$image" "$repository:latest"
compose up -d --no-deps --force-recreate --pull never "$service"
compose ps "$service"
printf 'Waiting up to %s seconds for the health endpoint...\n' "$health_timeout"
if ! wait_healthy; then
  printf 'Health check timed out.\n' >&2
  false
fi
trap - ERR

# Retain the current and previous image and five additional managed commit tags.
# Do not remove arbitrary tags or images from other deployment methods.
kept=0
while IFS= read -r ref; do
  tag="${ref#"$repository":}"
  [[ "$tag" =~ ^[0-9a-f]{7,64}$ ]] || continue
  id="$(docker image inspect --format '{{.Id}}' "$ref")"
  [[ "$id" != "$previous_image" && "$ref" != "$image" ]] || continue
  [[ "$(docker image inspect --format '{{index .Config.Labels "org.ddfdb.archiv.managed"}}' "$ref")" == true ]] || continue
  if (( kept < 5 )); then
    kept=$((kept + 1))
  else
    docker image rm "$ref" || printf 'Could not remove old image tag %s.\n' "$ref" >&2
  fi
done < <(docker image ls "$repository" --format '{{.Repository}}:{{.Tag}}')
