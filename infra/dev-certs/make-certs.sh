#!/bin/sh
# Dev/test certificates for the API <-> document service mutual TLS (PRO-14). LOCAL USE ONLY:
# the lab and production get certificates from step-ca (TD-19). Output: infra/dev-certs/out (git-ignored).
# Usage (from the repository root):  sh infra/dev-certs/make-certs.sh
set -e
export MSYS_NO_PATHCONV=1   # Git Bash on Windows: keep "/CN=..." as a subject, not a path
D="$(dirname "$0")/out"
[ -f "$D/ca.crt" ] && [ "$1" != "--force" ] && { echo "certificates exist in $D (use --force to recreate)"; exit 0; }
mkdir -p "$D" && cd "$D"
days=825
openssl req -x509 -newkey rsa:2048 -nodes -keyout ca.key -out ca.crt -days $days -subj "/CN=Fenak Dev CA" 2>/dev/null
issue() { # name, CN, extensions
  openssl req -newkey rsa:2048 -nodes -keyout "$1.key" -out "$1.csr" -subj "/CN=$2" 2>/dev/null
  printf '%s\n' "$3" > "$1.ext"
  openssl x509 -req -in "$1.csr" -CA ca.crt -CAkey ca.key -CAcreateserial -out "$1.crt" -days $days -extfile "$1.ext" 2>/dev/null
  rm -f "$1.csr" "$1.ext"
}
issue document-service document-service "subjectAltName=DNS:document-service,DNS:localhost,IP:127.0.0.1
extendedKeyUsage=serverAuth"
issue api-client fenak-api "extendedKeyUsage=clientAuth"
# Negative-test identities: a client of the same CA that is not the API, and one from a foreign CA.
issue other-client fenak-other "extendedKeyUsage=clientAuth"
openssl req -x509 -newkey rsa:2048 -nodes -keyout rogue.key -out rogue.crt -days $days -subj "/CN=fenak-api" 2>/dev/null
chmod 644 *.crt *.key   # readable by the non-root service container (dev only)
echo "dev certificates written to $D"
