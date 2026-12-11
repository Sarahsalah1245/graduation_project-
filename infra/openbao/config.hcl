# OpenBao (TD-16) – LOCAL DEVELOPMENT configuration. File storage persists the master key across restarts;
# the server starts sealed and is unsealed by infra/document-service/init.sh. TLS is off only on this
# loopback-bound dev port; the lab runs OpenBao in the Management zone with TLS from step-ca.
storage "file" {
  path = "/openbao/file"
}
listener "tcp" {
  address     = "0.0.0.0:8200"
  tls_disable = 1
}
api_addr      = "http://127.0.0.1:8200"
disable_mlock = true
ui            = false
