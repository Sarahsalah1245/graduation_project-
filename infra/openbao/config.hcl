# OpenBao (TD-16) – LOCAL STACK configuration. File storage keeps the master key across restarts (not dev
# mode); the bootstrap service unseals it on every `npm run up` with the dev-only share (IMP-28). Reachable
# only on the internal "management" network; TLS is added with step-ca in the lab (Management zone).
storage "file" {
  path = "/openbao/file"
}
listener "tcp" {
  address     = "0.0.0.0:8200"
  tls_disable = 1
}
api_addr      = "http://openbao:8200"
disable_mlock = true
ui            = false
