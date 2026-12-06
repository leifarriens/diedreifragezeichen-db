# Archiv service

A standalone Go HTTP service that downloads the dreimetadaten SQL dump, imports it into a local SQLite database, and serves Folgen as JSON. It does not require the mobile app or any other monorepo service. Go 1.26 or newer is required for the Air and Tygo Go tool directives.

See [AVAILABLE_FIELDS.md](./AVAILABLE_FIELDS.md) for the full upstream schema field inventory and fields that could be added to the API.

## Run

```sh
cd services/archiv
go run ./cmd
```

For a local rebuild-on-change loop, run `air` from `services/archiv`; it uses the checked-in `.air.toml`. Generate the TypeScript contract from `internal/archive/folge.go` with `pnpm --filter @ddfdb/archiv build`; Tygo writes `generated/folge.ts`, importable as `@ddfdb/archiv/contracts`. The generated contract is checked in so JavaScript builds do not need Go. Build a standalone binary with `go build -o ./tmp/archiv ./cmd`.

The entry point is `cmd/main.go`; application code lives under `internal/archive`. On the first start, the service downloads `metadata/db.sql` from dreimetadaten, builds `./data/metadata.sqlite`, and starts listening on port `8080`. On later starts it serves the cached database immediately, even when it is stale. In the background, it checks upstream every 23 hours by default, builds and validates a replacement, and swaps the API data without interrupting requests. Failed refreshes are logged and retried with backoff while the last valid data remains available. The successful check time is stored in the database, so the schedule survives restarts; databases from older versions are checked immediately. Freshness is best effort: the data may be older than 24 hours during an upstream outage. A first start without a valid cached database still requires a successful download.

Try it with curl:

```sh
curl http://localhost:8080/healthz
curl http://localhost:8080/folgen
curl http://localhost:8080/folgen/1
curl http://localhost:8080/search-options
```

`GET /search-options` returns sorted, distinct speaker, role, author, script-author, and collection values for currently available Folgen, using the same release-date visibility rule as `/folgen`. Empty or whitespace-only names are omitted. Speakers and roles can be filtered by the number of distinct episodes they appear in with the optional positive integer `min_occurrences` query parameter, which defaults to `1`; each speaker or role counts at most once per episode, and this filter does not affect authors or script authors. For example, `/search-options?min_occurrences=2` omits speakers and roles appearing in only one episode. By default, speakers and roles are sorted by occurrence count descending, with alphabetical ordering for ties; set `sort=name` to sort them alphabetically instead. The `sort` parameter accepts `occurrences` or `name`. Authors, script authors, and collections remain sorted by name. Its response shape is `{"speakers":[],"roles":[],"authors":[],"scriptAuthors":[],"collections":[]}`. `GET /folgen` returns entries from the serie and specials collections as a JSON array. Other upstream collections, including Kids, DiE DR3i, Kurzgeschichten, and Sonstige, are excluded. Folgen with a release date are returned only after that date is at least one day old; entries without a release date remain included. The same release threshold applies to `/folgen/{id}`. Each object has `number`, `title`, `id`, `collection`, `description`, `releaseDate`, `totalDuration`, `streaming`, `cover`, `weblink`, `artwork`, `authors`, `scriptAuthors`, and `voiceRoles`. `collection` is `serie` or `specials`. Optional metadata is JSON `null`; `streaming` is an object keyed by available streaming service names such as `youtubeMusic`, with each value containing the service `id` and `link` URL. Amazon Music is included as a streaming service; Amazon's purchase-only identifier is excluded. Credit fields are always arrays. `/folgen/{id}` returns one item by its upstream `ids.dreimetadaten` ID. This is a new standalone contract, not the legacy API response format. Requests are logged as JSON with method, path, status, response bytes, and duration. Query parameters are not included in the access log. Browser CORS requests are allowed from `http://localhost:8081`.

## Performance tests

Start Archiv locally, then run a k6 test from the repository root. The runner uses Docker, so a local k6 installation is not required:

```sh
ENDPOINT_URL=http://localhost:8080/folgen services/archiv/performance/run.sh smoke
```

The available configurations are `smoke` (the default), `average`, `stress`, `spike`, and `breakpoint`. You can also select one with `TEST_CONFIG=stress` instead of passing it as an argument. The higher-load configurations can generate substantial traffic, so use them only against an environment where you are authorized to run load tests.

## Configuration

| Environment variable   | Default                        | Description                                                                    |
| ---------------------- | ------------------------------ | ------------------------------------------------------------------------------ |
| `PORT`                 | `8080`                         | Port to listen on                                                              |
| `LISTEN_ADDR`          | unset                          | Full listen address, overrides `PORT` (for example `0.0.0.0:8080`)             |
| `DB_PATH`              | `./data/metadata.sqlite`       | Local SQLite database path                                                     |
| `DDF_METADATA_SQL_URL` | Upstream `metadata/db.sql` URL | Source SQL dump URL                                                            |
| `DB_MAX_AGE`           | `24h`                          | Freshness target; checks run after 23/24 of this duration (Go duration syntax) |

Remove the SQLite file while the service is stopped to force a fresh download on the next start. Older versions' cached SQL dump files are no longer used.

## VPS deployment

Build the Docker image locally or in GitHub Actions, stream it to the VPS over SSH, recreate only the Compose service, then check `/healthz` from the VPS. No image registry is required. The image needs outbound HTTPS access on first start to download the upstream SQL dump; the deploy script waits up to 10 minutes for the service to become healthy.

### Prepare the VPS

These instructions assume a Linux VPS, an existing administrator account with `sudo`, and a separate `archiv-deploy` account for GitHub Actions. Run the server commands in an administrator session, and the local commands on a trusted workstation with a checkout of this repository.

1. Install and start [Docker Engine](https://docs.docker.com/engine/install/) and the Docker Compose plugin on the VPS. Install OpenSSH server, Bash, `curl`, and `gzip` if missing. The checked-in workflow builds `linux/amd64` images, so the VPS should be x86-64 (`uname -m` reports `x86_64`); other architectures require changing the build platform and ensuring the runner can build for it. Allow the GitHub-hosted runner to reach the VPS over SSH on port 22. The `VPS` setting below does not support a custom SSH port.

2. Create the deployment account on the VPS and give it access to Docker. For a standard rootful Docker installation:

   ```sh
   sudo useradd --create-home --user-group --shell /bin/bash archiv-deploy
   sudo usermod -aG docker archiv-deploy
   sudo install -d -m 700 -o archiv-deploy -g archiv-deploy /home/archiv-deploy/.ssh
   sudo touch /home/archiv-deploy/.ssh/authorized_keys
   sudo chown archiv-deploy:archiv-deploy /home/archiv-deploy/.ssh/authorized_keys
   sudo chmod 600 /home/archiv-deploy/.ssh/authorized_keys
   sudo install -d -m 700 -o archiv-deploy -g archiv-deploy /srv/ddfdb-archiv
   ```

   If the account already exists, omit `useradd` and check its home directory and group before using these paths. A new SSH login is required for the Docker group membership to take effect. Membership in the rootful Docker group is effectively root access, even without `sudo`; only use a dedicated trusted deployment account and key. See Docker's [Linux post-installation security warning](https://docs.docker.com/engine/install/linux-postinstall/).

3. On the workstation, generate a dedicated Ed25519 key for automation. The workflow requires a key without a passphrase; do not reuse a personal key. Keep the private key secure and never commit or paste it into logs.

   ```sh
   mkdir -p ~/.ssh
   chmod 700 ~/.ssh
   ssh-keygen -t ed25519 -N '' -f ~/.ssh/ddfdb_archiv_deploy -C github-actions-archiv
   cat ~/.ssh/ddfdb_archiv_deploy.pub
   ```

   Copy the **public** key printed by the second command. In the VPS administrator session, append it to the deployment account's authorized keys without removing any existing keys:

   ```sh
   sudo tee -a /home/archiv-deploy/.ssh/authorized_keys > /dev/null
   ```

   Paste the complete public key on one line, press Enter, then Ctrl-D. Ensure SSH permits public-key authentication and login for `archiv-deploy` under the server's `sshd` configuration.

4. Pin the VPS SSH host key. From a trusted VPS console or an already verified administrator session, get its Ed25519 host-key fingerprint:

   ```sh
   sudo ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub
   ```

   On the workstation, replace the example hostname with the actual DNS name or IP used by GitHub Actions, then collect the corresponding host-key entry and inspect its fingerprint:

   ```sh
   export VPS_HOST=archiv.example.com
   ssh-keyscan -T 10 -t ed25519 "$VPS_HOST" > ~/.ssh/ddfdb_archiv_known_hosts
   ssh-keygen -lf ~/.ssh/ddfdb_archiv_known_hosts
   ```

   Compare the SHA256 fingerprints through the trusted channel. Stop if they differ or the scan fails. `ssh-keyscan` alone does not authenticate the server. If the server does not offer an Ed25519 host key, use an enabled host-key type and verify that fingerprint instead. Keep the complete verified host-key entry for the GitHub secret below, not just its fingerprint.

5. From the workstation, verify the key login, Docker access, and Compose. Use the same hostname or IP in `VPS` as in the verified host-key entry:

   ```sh
   export VPS="archiv-deploy@$VPS_HOST"
   ssh -i ~/.ssh/ddfdb_archiv_deploy -o IdentitiesOnly=yes \
     -o UserKnownHostsFile=~/.ssh/ddfdb_archiv_known_hosts \
     -o StrictHostKeyChecking=yes "$VPS" \
     'docker version --format "{{.Server.Version}}" && docker compose version && command -v bash curl gunzip'
   ```

   This must work without a password or `sudo`, as it will in Actions. The deployment account needs a shell that can run the remote commands and read the Compose file.

6. From the repository root on the workstation, copy the Compose file to the directory prepared above:

   ```sh
   ssh -i ~/.ssh/ddfdb_archiv_deploy -o IdentitiesOnly=yes \
     -o UserKnownHostsFile=~/.ssh/ddfdb_archiv_known_hosts \
     -o StrictHostKeyChecking=yes "$VPS" \
     'install -m 644 /dev/stdin /srv/ddfdb-archiv/compose.yaml' < services/archiv/compose.yaml
   ```

   The Compose file publishes only on `127.0.0.1:3002` and stores SQLite data in the persistent `archiv-data` Docker volume. It is not automatically copied by the workflow: update the VPS copy separately when the checked-in file changes. Ensure the container can reach `raw.githubusercontent.com` over HTTPS to download its initial data. For public access, point the desired hostname at the VPS and configure a reverse proxy such as Caddy to forward HTTPS requests to `127.0.0.1:3002`. Configure the proxy, certificates, and firewall according to your VPS setup; do not expose port 3002 directly.

### Prepare GitHub Actions

1. In the repository on GitHub, go to **Settings > Environments** and create or select the `production` environment. Confirm that GitHub Actions and environment secrets are available for the repository and plan. Optionally add required reviewers and restrict deployment branches to `main`; the CD job must satisfy those rules before it can access the secrets.
2. Under that environment's **Environment secrets**, add:
   - `VPS`: the SSH target, for example `archiv-deploy@archiv.example.com`. Use the real hostname or IP from the verified host-key entry, without a port.
   - `VPS_SSH_PRIVATE_KEY`: the complete contents of `~/.ssh/ddfdb_archiv_deploy` on the workstation, including the BEGIN and END lines. This is the **private** key, not the `.pub` file.
   - `VPS_KNOWN_HOSTS`: the complete verified entry from `~/.ssh/ddfdb_archiv_known_hosts`, including the hostname and public host key. This is the **server host key**, not the deployment user's public key.
3. Make sure `.github/workflows/main.yaml`, `.github/workflows/cd.yaml`, the deployment scripts, and the Compose file are committed to `main`. Pushes to `main` run CI first and deploy after it succeeds. Approve the `production` deployment if reviewers are configured. Watch the **CICD** run in GitHub's Actions tab; the first deployment may take several minutes while Archiv downloads and imports its data.
4. Check the `Deploy Archiv` job and, after it succeeds, verify the service on the VPS:

   ```sh
   curl --fail --silent --show-error http://127.0.0.1:3002/healthz
   ```

   If a reverse proxy was configured, also check `https://<your-hostname>/healthz` from outside the VPS. If deployment fails, inspect the job log and the service logs below. The workflow skips stale commits and, when the running service is healthy, skips deployment if the Archiv source tree is unchanged.

### Deploy manually

The job runs the same deploy script as the manual flow below. For manual deployment, the workstation also needs Docker, Git, Bash, and gzip. Configure its SSH client to use the deployment key and verified host-key entry for the VPS, or add the key to your SSH agent and the verified host key to your `known_hosts`. Then, from the repository root, build, transfer, restart, and health-check Archiv with:

```sh
VPS=user@example.com bash scripts/deploy-archiv.sh
```

The script defaults to:

```text
DOCKER_PLATFORM=linux/amd64
IMAGE_REPOSITORY=ddfdb-archiv
IMAGE_TAG=<current-short-git-commit>
VPS_APP_DIR=/srv/ddfdb-archiv
VPS_COMPOSE_FILE=/srv/ddfdb-archiv/compose.yaml
VPS_SERVICE=archiv
VPS_HEALTH_PORT=3002
VPS_HEALTH_TIMEOUT=600
```

It builds from `services/archiv/`, transfers a commit-tagged image with `docker save | gzip | ssh ... docker load`, updates `latest`, recreates only the Archiv service, and polls `http://127.0.0.1:3002/healthz` on the VPS. On a failed deployment, it attempts to restore the previous container image and check its health. Rollback does not undo changes to the persistent data volume, which is not removed when the service is recreated. The script does not copy application data or configuration to the VPS.

After a successful deployment, the script retains the current and previous images and five additional managed commit tags. Older tags created by this deployment script are removed; unrelated tags are not pruned. Manual deployments always rebuild and restart the service.

All deployment settings can be overridden through environment variables, for example:

```sh
VPS=user@example.com \
VPS_APP_DIR=/srv/ddfdb-archiv \
VPS_COMPOSE_FILE=/srv/ddfdb-archiv/compose.yaml \
VPS_HEALTH_PORT=3002 \
VPS_HEALTH_TIMEOUT=900 \
bash scripts/deploy-archiv.sh
```

### Roll back and inspect

Recent deployments leave commit-tagged images on the VPS. List available versions and retag a known-good one before recreating Archiv:

```sh
ssh "$VPS" 'docker image ls ddfdb-archiv --format "table {{.Tag}}\t{{.CreatedSince}}\t{{.ID}}"'
ssh "$VPS" 'docker image tag ddfdb-archiv:<known-good-commit> ddfdb-archiv:latest && docker compose -f /srv/ddfdb-archiv/compose.yaml up -d --no-deps --force-recreate archiv && docker compose -f /srv/ddfdb-archiv/compose.yaml ps archiv && curl --fail --silent --show-error http://127.0.0.1:3002/healthz'
```

Check service state and logs with:

```sh
ssh "$VPS" 'docker compose -f /srv/ddfdb-archiv/compose.yaml ps archiv'
ssh "$VPS" 'docker compose -f /srv/ddfdb-archiv/compose.yaml logs --since=15m archiv'
```
