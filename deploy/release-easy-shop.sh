#!/usr/bin/env bash
set -euo pipefail

# Run from the Easy Shop checkout only. This script does not touch other
# Compose projects on the host.
repo_dir="${EASY_SHOP_DIR:-/opt/easy-shop}"
branch="${EASY_SHOP_BRANCH:-main}"

cd "$repo_dir"
test -f docker-compose.yml
test -f .env
test -f backend/.env

git fetch origin "$branch"
git pull --ff-only origin "$branch"

docker compose build --pull backend frontend
docker compose run --rm backend npm run preflight:production
docker compose up -d --no-deps backend
docker compose up -d --no-deps frontend

for service in backend frontend; do
  for _ in $(seq 1 12); do
    status="$(docker compose ps --format json "$service" | node -e '
      let data="";
      process.stdin.on("data", (chunk) => (data += chunk));
      process.stdin.on("end", () => {
        try { console.log(JSON.parse(data).Health || ""); } catch { process.exit(1); }
      });
    ' || true)"
    if [ "$status" = "healthy" ]; then
      break
    fi
    sleep 5
  done
  if [ "${status:-}" != "healthy" ]; then
    echo "$service did not become healthy. Previous images remain available; do not route new traffic." >&2
    exit 1
  fi
done

echo "Easy Shop release is healthy. Verify HTTPS storefront and one authenticated smoke journey before declaring success."
