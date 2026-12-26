#!/usr/bin/env bash
# docker compose, with this project's versions and keys.
set -euo pipefail
cd "$(dirname "$0")"
exec docker compose --env-file versions.env --env-file .env.local "$@"
