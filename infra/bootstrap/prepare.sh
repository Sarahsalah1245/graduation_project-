#!/bin/sh
# Runs as root inside the "prepare" one-shot container (no network). Idempotent.
# 1. Dev CA and certificates (PRO-14 mTLS API <-> document service; SEC-48 TLS to PostgreSQL).
# 2. Ownership: each long-running service runs non-root and owns only what it needs.
#    uid 70 = postgres (alpine image), uid 1000 = node (API, worker, document service), uid 1001 = garage,
#    uid 10001 = AI worker. Private keys are 0600 and owned by the one user that uses them.
set -eu
C=/certs
days=825
mkdir -p "$C"
cd "$C"

if [ ! -f ca.crt ]; then
  openssl req -x509 -newkey rsa:2048 -nodes -keyout ca.key -out ca.crt -days $days -subj "/CN=Fenak Local Dev CA" 2>/dev/null
  echo "prepare: dev CA created"
fi
issue() { # file, CN, extensions
  [ -f "$1.crt" ] && return 0
  openssl req -newkey rsa:2048 -nodes -keyout "$1.key" -out "$1.csr" -subj "/CN=$2" 2>/dev/null
  printf '%s\n' "$3" > "$1.ext"
  openssl x509 -req -in "$1.csr" -CA ca.crt -CAkey ca.key -CAcreateserial -out "$1.crt" -days $days -extfile "$1.ext" 2>/dev/null
  rm -f "$1.csr" "$1.ext"
  echo "prepare: certificate $1 issued"
}
issue postgres postgres "subjectAltName=DNS:postgres
extendedKeyUsage=serverAuth"
issue document-service document-service "subjectAltName=DNS:document-service,DNS:localhost,IP:127.0.0.1
extendedKeyUsage=serverAuth"
# The API's client identity: CN and SAN are both pinned by the document service (IMP-24).
issue api-client fenak-api "subjectAltName=DNS:fenak-api
extendedKeyUsage=clientAuth"
# Negative-test identities (tests only): same CA but not the API; foreign CA with the API's name.
issue other-client fenak-other "subjectAltName=DNS:fenak-other
extendedKeyUsage=clientAuth"
issue api-nosan fenak-api "extendedKeyUsage=clientAuth"
if [ ! -f rogue.crt ]; then
  openssl req -x509 -newkey rsa:2048 -nodes -keyout rogue.key -out rogue.crt -days $days -subj "/CN=fenak-api" \
    -addext "subjectAltName=DNS:fenak-api" 2>/dev/null
fi

rm -f ca.srl
chmod 644 ./*.crt
chown 70:70 postgres.key && chmod 600 postgres.key
# The CA key signs nothing at run time; keep it readable only by root.
chown 0:0 ca.key && chmod 600 ca.key
for k in document-service api-client other-client api-nosan rogue; do chown 1000:1000 "$k.key" && chmod 600 "$k.key"; done

# Volume ownership for non-root services.
chown -R 1001:1001 /vol/garage /vol/garage-docs
chown -R 1000:1000 /vol/secrets && chmod 700 /vol/secrets
echo "prepare: done"
