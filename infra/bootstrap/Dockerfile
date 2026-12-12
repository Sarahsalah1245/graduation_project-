# One-shot setup image for the local stack (IMP-30). Two services use it:
#   prepare   – runs as root ONCE per start, only to create the dev CA/certificates and give each
#               non-root service ownership of its own files and volumes; then it exits.
#   bootstrap – runs as the unprivileged "node" user: database roles and grants, Garage layouts, keys
#               and buckets, OpenBao initialise/unseal/Transit key/policy/token; then it exits.
# LOCAL DEVELOPMENT ONLY: the lab uses step-ca certificates and two-custodian OpenBao unsealing (TD-16, TD-19).
FROM node:24.24.0-alpine
RUN apk add --no-cache openssl postgresql17-client
WORKDIR /opt/bootstrap
COPY prepare.sh bootstrap.mjs ./
