#!/bin/sh
# One-time (and after-restart) setup for S3A local development. Idempotent. Run from the repository root:
#   sh infra/document-service/init.sh
# 1. PostgreSQL: role fenak_docs, databases fenak_docs and fenak_docs_test, schema + grants
# 2. garage-docs (Storage zone): layout, key, bucket fenak-documents; general Garage: test bucket fenak-docs-test
# 3. OpenBao: initialise (first time), unseal (every start), Transit key, policy, service token
# Dev secrets go to infra/document-service/out/ (git-ignored). The lab uses two custodians' unseal keys.
set -e
export MSYS_NO_PATHCONV=1
C="docker compose -f infra/docker-compose.dev.yml"
OUT=infra/document-service/out
mkdir -p "$OUT"

echo "== PostgreSQL"
PSQL="$C exec -T -e PGOPTIONS=--client-min-messages=warning postgres psql -U fenak -v ON_ERROR_STOP=1 -q"
$PSQL -d postgres -c "DO \$\$ BEGIN IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname='fenak_docs') THEN CREATE ROLE fenak_docs LOGIN PASSWORD 'fenak_docs_dev_only'; END IF; END \$\$;"
for DB in fenak_docs fenak_docs_test; do
  $PSQL -d postgres -tc "SELECT 1 FROM pg_database WHERE datname='$DB'" | grep -q 1 || $PSQL -d postgres -c "CREATE DATABASE $DB ENCODING 'UTF8'"
  $PSQL -d "$DB" -c "REVOKE ALL ON SCHEMA public FROM PUBLIC; GRANT USAGE ON SCHEMA public TO fenak_docs;"
  $PSQL -d "$DB" < document-service/sql/schema.sql
done

echo "== Garage (documents, Storage zone)"
G="$C exec -T garage-docs /garage"
NODE=$($G node id -q 2>/dev/null | cut -d@ -f1)
$G layout assign -z storage -c 1G "$NODE" >/dev/null 2>&1 || true
VER=$($G layout show 2>/dev/null | sed -n 's/.*apply --version \([0-9]*\).*/\1/p' | head -1)
[ -n "$VER" ] && $G layout apply --version "$VER" >/dev/null 2>&1
$G key import --yes -n fenak-docs GK1123456789abcdef01234567 1123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef >/dev/null 2>&1 || true
$G bucket create fenak-documents >/dev/null 2>&1 || true
$G bucket allow --read --write fenak-documents --key fenak-docs >/dev/null 2>&1
# Tests run the service on the host, so they use a test bucket on the general (non-isolated) Garage.
GG="$C exec -T garage /garage"
$GG bucket create fenak-docs-test >/dev/null 2>&1 || true
$GG bucket allow --read --write fenak-docs-test --key fenak-dev >/dev/null 2>&1

echo "== OpenBao"
B="$C exec -T -e BAO_ADDR=http://127.0.0.1:8200 openbao bao"
if ! $B status -format=json 2>/dev/null | grep -q '"initialized": true'; then
  $B operator init -key-shares=1 -key-threshold=1 -format=json > "$OUT/openbao-init.json"
  echo "   initialised (dev unseal key and root token in $OUT/openbao-init.json)"
fi
UNSEAL=$(node -e "console.log(require('./$OUT/openbao-init.json').unseal_keys_b64[0])")
ROOT=$(node -e "console.log(require('./$OUT/openbao-init.json').root_token)")
$B status -format=json 2>/dev/null | grep -q '"sealed": true' && $B operator unseal "$UNSEAL" >/dev/null && echo "   unsealed"
BR="$C exec -T -e BAO_ADDR=http://127.0.0.1:8200 -e BAO_TOKEN=$ROOT openbao bao"
$BR secrets list -format=json | grep -q '"transit/"' || $BR secrets enable transit >/dev/null
$BR read transit/keys/fenak-documents >/dev/null 2>&1 || $BR write -f transit/keys/fenak-documents type=aes256-gcm96 >/dev/null
printf '%s\n' 'path "transit/encrypt/fenak-documents" { capabilities = ["update"] }' \
  'path "transit/decrypt/fenak-documents" { capabilities = ["update"] }' | $BR policy write document-service - >/dev/null
if [ ! -s "$OUT/openbao-token" ]; then
  $BR token create -policy=document-service -period=768h -orphan -field=token > "$OUT/openbao-token"
fi
echo "Document service dependencies ready."
