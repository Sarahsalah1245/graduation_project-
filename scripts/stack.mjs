#!/usr/bin/env node
// Local stack commands (IMP-30), cross-platform (Windows, macOS, Linux; needs Docker and Node 24).
//   npm run up      build and start everything, run migrations and synthetic seed data
//   npm run down    stop (data volumes are kept)
//   npm run reset   stop and DELETE all local data volumes, then start fresh
//   npm test        run every test suite inside the stack (API, document service, AI worker)
//   npm run smoke   end-to-end smoke test of the five demo flows through NGINX
//   npm run logs    follow the logs
//   npm run demo:totp [super]  print the current admin MFA code for the demo
import { spawnSync } from 'node:child_process';
import { createHmac, randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(root);

const hex = (n) => randomBytes(n).toString('hex');
const b64 = (n) => randomBytes(n).toString('base64url');
const base32 = (n) => {
  const a = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  return Array.from(randomBytes(n), (b) => a[b % 32]).join('');
};
const GENERATORS = {
  POSTGRES_PASSWORD: () => b64(24),
  APP_DB_PASSWORD: () => b64(24),
  DOCS_DB_PASSWORD: () => b64(24),
  REDIS_PASSWORD: () => b64(24),
  GARAGE_RPC_SECRET: () => hex(32),
  GARAGE_ADMIN_TOKEN: () => b64(32),
  GARAGE_DOCS_RPC_SECRET: () => hex(32),
  GARAGE_DOCS_ADMIN_TOKEN: () => b64(32),
  S3_ACCESS_KEY: () => `GK${hex(12)}`,
  S3_SECRET_KEY: () => hex(32),
  DOCS_S3_ACCESS_KEY: () => `GK${hex(12)}`,
  DOCS_S3_SECRET_KEY: () => hex(32),
  JWT_ACCESS_SECRET: () => b64(48),
  JWT_REFRESH_SECRET: () => b64(48),
  ADMIN_JWT_SECRET: () => b64(48),
  ID_HMAC_KEY: () => b64(48),
  FILE_LINK_SECRET: () => b64(48),
  AI_WORKER_TOKEN: () => b64(32),
  DEMO_PASSWORD: () => `Demo-${b64(9)}9a`,
  DEMO_ADMIN_TOTP_SECRET: () => base32(32),
  DEMO_SUPER_ADMIN_TOTP_SECRET: () => base32(32),
};

function readEnv() {
  const out = {};
  for (const line of readFileSync('.env', 'utf8').split(/\r?\n/)) {
    const m = /^([A-Z0-9_]+)=(.*)$/.exec(line);
    if (m) out[m[1]] = m[2];
  }
  return out;
}

/** Creates .env from .env.example and fills empty secrets; never overwrites a value already set. */
function ensureEnv() {
  if (!existsSync('.env')) writeFileSync('.env', readFileSync('.env.example', 'utf8'), { mode: 0o600 });
  const lines = readFileSync('.env', 'utf8').split(/\r?\n/);
  let filled = 0;
  const seen = new Set();
  const next = lines.map((line) => {
    const m = /^([A-Z0-9_]+)=(.*)$/.exec(line);
    if (!m) return line;
    seen.add(m[1]);
    if (m[2] === '' && GENERATORS[m[1]]) {
      filled++;
      return `${m[1]}=${GENERATORS[m[1]]()}`;
    }
    return line;
  });
  for (const [k, gen] of Object.entries(GENERATORS)) {
    if (!seen.has(k)) {
      next.push(`${k}=${gen()}`);
      filled++;
    }
  }
  writeFileSync('.env', next.join('\n'), { mode: 0o600 });
  if (filled) console.log(`stack: generated ${filled} local secret(s) in .env (git-ignored)`);
  const env = readEnv();
  if (env.OTP_PROVIDER === 'firebase' && !env.FIREBASE_PROJECT_ID) {
    console.error('stack: OTP_PROVIDER=firebase needs FIREBASE_PROJECT_ID in .env (Firebase owner: Aml)');
    process.exit(2);
  }
}

function compose(args, opts = {}) {
  const r = spawnSync('docker', ['compose', ...args], { stdio: 'inherit', ...opts });
  if (r.error) {
    console.error('stack: Docker is required (IMP-01). Install Docker Desktop / Docker Engine and try again.');
    process.exit(1);
  }
  return r.status ?? 1;
}

function totp(secret) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = '';
  for (const c of secret.replace(/=+$/, '')) bits += alphabet.indexOf(c).toString(2).padStart(5, '0');
  const key = Buffer.from(bits.match(/.{8}/g).map((b) => parseInt(b, 2)));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
  const h = createHmac('sha1', key).update(counter).digest();
  const o = h[h.length - 1] & 0xf;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).padStart(6, '0');
}

const cmd = process.argv[2];
const run = (status) => process.exit(status);

switch (cmd) {
  case 'up': {
    ensureEnv();
    const status = compose(['up', '-d', '--build', '--wait']);
    if (status === 0) {
      const env = readEnv();
      console.log(`\nFenak is running: http://127.0.0.1:${env.FENAK_HTTP_PORT || 8080}  (health: /health)`);
      console.log('Demo steps: docs/DEMO.md   Smoke test: npm run smoke   Stop: npm run down');
    } else {
      console.error('\nstack: start-up failed. See `npm run logs` (first start downloads ClamAV signatures; give it a few minutes).');
    }
    run(status);
    break;
  }
  case 'down':
    run(compose(['--profile', 'test', '--profile', 'smoke', 'down', '--remove-orphans']));
    break;
  case 'reset':
    compose(['--profile', 'test', '--profile', 'smoke', 'down', '--volumes', '--remove-orphans']);
    ensureEnv();
    run(compose(['up', '-d', '--build', '--wait']));
    break;
  case 'test': {
    ensureEnv();
    if (compose(['up', '-d', '--build', '--wait']) !== 0) run(1);
    compose(['build', 'migrate', 'test-document-service']); // test images: API dev image and document-service dev image
    let failed = 0;
    for (const svc of ['test-ai-worker', 'test-document-service', 'test-backend']) {
      console.log(`\n=== ${svc} ===`);
      const s = compose(['--profile', 'test', 'run', '--rm', svc]);
      if (s !== 0) failed++;
    }
    console.log(failed ? `\n${failed} test suite(s) FAILED` : '\nAll test suites passed');
    run(failed ? 1 : 0);
    break;
  }
  case 'smoke':
    ensureEnv();
    compose(['build', 'migrate']); // the smoke test runs in the API's dev image
    // Local rehearsals only: clear the rate-limit counters (keys rl:*) so that repeated smoke runs within an
    // hour are not refused by the SD-06 registration limit. The limiter itself is unchanged.
    compose(['exec', '-T', 'redis', 'sh', '-c',
      'export REDISCLI_AUTH="$REDIS_PASSWORD"; redis-cli --scan --pattern "rl:*" | xargs -r redis-cli del > /dev/null']);
    run(compose(['--profile', 'smoke', 'run', '--rm', 'smoke']));
    break;
  case 'logs':
    run(compose(['logs', '-f', '--tail', '100', ...process.argv.slice(3)]));
    break;
  case 'demo:totp': {
    const env = readEnv();
    const secret = process.argv[3] === 'super' ? env.DEMO_SUPER_ADMIN_TOTP_SECRET : env.DEMO_ADMIN_TOTP_SECRET;
    console.log(totp(secret));
    break;
  }
  default:
    console.log('usage: node scripts/stack.mjs up|down|reset|test|smoke|logs|demo:totp [super]');
    run(2);
}
