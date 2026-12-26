#!/usr/bin/env bash
# Starts everything on this computer. Run it again any time: it keeps your data and keys.
set -euo pipefail
cd "$(dirname "$0")"

command -v docker >/dev/null || { echo "Install Docker first: https://docs.docker.com/get-docker/"; exit 1; }
docker info >/dev/null 2>&1 || { echo "Docker isn't running. Open it, then try again."; exit 1; }

if [ ! -f .env.local ]; then
  umask 077
  {
    echo "DB_PASSWORD=$(openssl rand -hex 24)"
    echo "SEP10_SIGNING_SECRET=$(openssl rand -base64 32)"
    echo "EMAIL_ENCRYPTION_KEY=$(openssl rand -base64 32)"
    echo "HASH_KEY=$(openssl rand -base64 32)"
    echo "PUSH_KEY=$(openssl rand -base64 32)"
  } > .env.local
  echo "Made new keys in .env.local. They never leave this computer."
fi

# Added later, so an older .env.local may not have it.
grep -q "^PUSH_KEY=" .env.local || echo "PUSH_KEY=$(openssl rand -base64 32)" >> .env.local
./compose.sh up --build --detach --wait
echo
echo "Breakday is running at http://localhost:4173"
echo "Emails aren't sent. Read them with: ./compose.sh logs --follow backend"
echo "Stop it with: ./compose.sh down"
