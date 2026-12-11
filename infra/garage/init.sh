#!/bin/sh
# One-time setup of the local Garage store: node layout, dev access key, bucket (idempotent).
# Run from the repository root:  sh infra/garage/init.sh
set -e
export MSYS_NO_PATHCONV=1   # Git Bash on Windows: keep /garage as a container path
G="docker compose -f infra/docker-compose.dev.yml exec -T garage /garage"
NODE=$($G node id -q | cut -d@ -f1)
$G layout assign -z dev -c 1G "$NODE" >/dev/null 2>&1 || true
VER=$($G layout show 2>/dev/null | sed -n 's/.*apply --version \([0-9]*\).*/\1/p' | head -1)
[ -n "$VER" ] && $G layout apply --version "$VER" >/dev/null
# Dev-only key; the same values are in backend/.env.example (S3_ACCESS_KEY / S3_SECRET_KEY).
$G key import --yes -n fenak-dev GK0123456789abcdef01234567 0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef >/dev/null 2>&1 || true
for B in fenak-files fenak-files-test; do
  $G bucket create "$B" >/dev/null 2>&1 || true
  $G bucket allow --read --write --owner "$B" --key fenak-dev >/dev/null
done
echo "Garage ready: buckets fenak-files, fenak-files-test"
