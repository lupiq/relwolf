#!/usr/bin/env bash
# Starts a throwaway Gitea or Forgejo instance in Docker and prints the KEY=value variables for the E2E tests.
#
#   e2e/gitea-local.sh [gitea|forgejo] [image tag] [port]
#   export $(e2e/gitea-local.sh forgejo 17) && pnpm test:e2e e2e/gitea.e2e.test.ts
#   docker rm -f relwolf-forgejo   # clean up
set -euo pipefail

flavor="${1:-gitea}"
tag="${2:-latest}"
port="${3:-3000}"
name="relwolf-${flavor}"

if [ "$flavor" = forgejo ]; then
  image="codeberg.org/forgejo/forgejo:${tag}"
  prefix=FORGEJO
  cli=forgejo
else
  image="gitea/gitea:${tag}"
  prefix=GITEA
  cli=gitea
fi

docker rm -f "$name" >/dev/null 2>&1 || true
docker run -d --name "$name" -p "${port}:3000" \
  -e "${prefix}__security__INSTALL_LOCK=true" \
  -e "${prefix}__database__DB_TYPE=sqlite3" \
  -e "${prefix}__server__ROOT_URL=http://localhost:${port}/" \
  "$image" >/dev/null

until curl -fs "http://localhost:${port}/api/v1/version" >/dev/null; do sleep 1; done

docker exec -u git "$name" "$cli" admin user create --admin --username relwolf \
  --password 'relwolf-pw-123' --email relwolf@example.com --must-change-password=false >/dev/null
token="$(docker exec -u git "$name" "$cli" admin user generate-access-token \
  --username relwolf --scopes all --token-name e2e --raw | tail -n 1)"
curl -fs -X POST "http://localhost:${port}/api/v1/user/repos" \
  -H "Authorization: token ${token}" -H 'Content-Type: application/json' \
  -d '{"name":"sandbox","auto_init":true,"default_branch":"main"}' >/dev/null

echo "GITEA_E2E_FLAVOR=${flavor}"
echo "GITEA_E2E_TOKEN=${token}"
echo "GITEA_E2E_API_URL=http://localhost:${port}/api/v1"
echo "GITEA_E2E_REPOSITORY=relwolf/sandbox"
