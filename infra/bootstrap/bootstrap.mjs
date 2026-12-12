// Local stack bootstrap (IMP-30). Runs on every `npm run up` as the unprivileged node user; idempotent.
// 1. PostgreSQL: least-privileged roles and databases (SEC-14); document-service schema (ITR-DOC-03).
// 2. Garage (photos) and garage-docs (documents, Storage zone): layout, access keys, buckets.
// 3. OpenBao (TD-16): initialise once, unseal on every start with the dev-only share (IMP-28), Transit key,
//    least-privilege policy and a periodic token for the document service.
// LOCAL DEVELOPMENT ONLY. Secrets come from the git-ignored .env; generated ones stay in the secrets volume.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const env = (name) => {
  const v = process.env[name];
  if (!v) throw new Error(`bootstrap: ${name} is not set`);
  return v;
};
const log = (m) => console.log(`bootstrap: ${m}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ident = (s) => {
  if (!/^[a-z_][a-z0-9_]*$/.test(s)) throw new Error(`bad identifier ${s}`);
  return s;
};
const lit = (s) => `'${String(s).replace(/'/g, "''")}'`;

// ---------------------------------------------------------------- PostgreSQL
function psql(db, sql) {
  return execFileSync('psql', ['-v', 'ON_ERROR_STOP=1', '-qtA', '-d', db, '-c', sql], {
    env: { ...process.env, PGOPTIONS: '--client-min-messages=warning' },
    encoding: 'utf8',
  }).trim();
}
function psqlFile(db, file) {
  execFileSync('psql', ['-v', 'ON_ERROR_STOP=1', '-q', '-d', db, '-f', file], {
    env: { ...process.env, PGOPTIONS: '--client-min-messages=warning' },
    stdio: ['ignore', 'ignore', 'inherit'],
  });
}

function postgres() {
  const owner = ident(env('PGUSER'));
  const roles = { fenak_app: env('APP_DB_PASSWORD'), fenak_docs: env('DOCS_DB_PASSWORD') };
  for (const [role, pw] of Object.entries(roles)) {
    const exists = psql('postgres', `SELECT 1 FROM pg_roles WHERE rolname = ${lit(role)}`) === '1';
    psql('postgres', `${exists ? 'ALTER' : 'CREATE'} ROLE ${role} ${exists ? '' : 'LOGIN'} PASSWORD ${lit(pw)}`);
  }
  for (const db of ['fenak', 'fenak_test', 'fenak_docs', 'fenak_docs_test']) {
    if (psql('postgres', `SELECT 1 FROM pg_database WHERE datname = ${lit(db)}`) !== '1') {
      psql('postgres', `CREATE DATABASE ${db} ENCODING 'UTF8' TEMPLATE template0`);
      log(`database ${db} created`);
    }
    // Nobody connects by default; each runtime role reaches only its own databases.
    psql('postgres', `REVOKE ALL ON DATABASE ${db} FROM PUBLIC`);
  }
  // API databases: the app role may read and write rows, never change the schema (SEC-14).
  // Table grants and the append-only revokes are applied after migrations (infra/postgres/app-grants.sql).
  for (const db of ['fenak', 'fenak_test']) {
    psql('postgres', `GRANT CONNECT ON DATABASE ${db} TO fenak_app`);
    psql(db, `REVOKE CREATE ON SCHEMA public FROM PUBLIC; GRANT USAGE ON SCHEMA public TO fenak_app;
      ALTER DEFAULT PRIVILEGES FOR ROLE ${owner} IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO fenak_app;
      ALTER DEFAULT PRIVILEGES FOR ROLE ${owner} IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO fenak_app;`);
  }
  // Document databases: schema with append-only tables and the fenak_docs grants (IMP-26).
  for (const db of ['fenak_docs', 'fenak_docs_test']) {
    psql('postgres', `GRANT CONNECT ON DATABASE ${db} TO fenak_docs`);
    psql(db, 'REVOKE ALL ON SCHEMA public FROM PUBLIC; GRANT USAGE ON SCHEMA public TO fenak_docs;');
    psqlFile(db, '/opt/sql/document-schema.sql');
  }
  log('PostgreSQL roles, databases and document schema ready');
}

// ---------------------------------------------------------------- Garage (admin API v2)
async function garage(name, base, token, zone, keys, buckets) {
  const h = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
  const call = async (method, path, body, okStatuses = [200]) => {
    const r = await fetch(base + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined });
    const text = await r.text();
    if (!okStatuses.includes(r.status)) throw new Error(`${name} ${method} ${path}: ${r.status} ${text.slice(0, 200)}`);
    return { status: r.status, json: text ? JSON.parse(text) : null };
  };
  for (let i = 0; ; i++) {
    try {
      await call('GET', '/v2/GetClusterStatus');
      break;
    } catch (e) {
      if (i > 30) throw e;
      await sleep(1000);
    }
  }
  const status = (await call('GET', '/v2/GetClusterStatus')).json;
  const node = status.nodes[0];
  if (!node.role) {
    await call('POST', '/v2/UpdateClusterLayout', { roles: [{ id: node.id, zone, capacity: 1_000_000_000, tags: [] }] });
    const layout = (await call('GET', '/v2/GetClusterLayout')).json;
    await call('POST', '/v2/ApplyClusterLayout', { version: layout.version + 1 });
    log(`${name}: layout applied`);
  }
  for (const k of keys) {
    const r = await call('GET', `/v2/GetKeyInfo?id=${encodeURIComponent(k.id)}`, undefined, [200, 400, 404]);
    if (r.status !== 200) await call('POST', '/v2/ImportKey', { accessKeyId: k.id, secretAccessKey: k.secret, name: k.name });
  }
  for (const b of buckets) {
    let r = await call('GET', `/v2/GetBucketInfo?globalAlias=${encodeURIComponent(b.alias)}`, undefined, [200, 400, 404]);
    if (r.status !== 200) r = await call('POST', '/v2/CreateBucket', { globalAlias: b.alias });
    await call('POST', '/v2/AllowBucketKey', {
      bucketId: r.json.id,
      accessKeyId: b.key,
      permissions: { read: true, write: true, owner: true },
    });
  }
  log(`${name}: buckets ${buckets.map((b) => b.alias).join(', ')} ready`);
}

// ---------------------------------------------------------------- OpenBao
async function openbao() {
  const base = env('OPENBAO_ADDR');
  const dir = '/secrets';
  const initFile = `${dir}/openbao-init.json`;
  const tokenFile = `${dir}/openbao-token`;
  const call = async (method, path, body, token, okStatuses = [200, 204]) => {
    const r = await fetch(base + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { 'X-Vault-Token': token } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await r.text();
    if (!okStatuses.includes(r.status)) throw new Error(`openbao ${method} ${path}: ${r.status} ${text.slice(0, 200)}`);
    return { status: r.status, json: text ? JSON.parse(text) : null };
  };
  for (let i = 0; ; i++) {
    try {
      await call('GET', '/v1/sys/init');
      break;
    } catch (e) {
      if (i > 30) throw e;
      await sleep(1000);
    }
  }
  if (!(await call('GET', '/v1/sys/init')).json.initialized) {
    const r = (await call('PUT', '/v1/sys/init', { secret_shares: 1, secret_threshold: 1 })).json;
    writeFileSync(initFile, JSON.stringify({ unseal_keys_b64: r.keys_base64, root_token: r.root_token }), { mode: 0o600 });
    log('openbao: initialised (single dev share, IMP-28)');
  }
  if (!existsSync(initFile)) throw new Error('openbao is initialised but the dev init file is missing: run `npm run reset`');
  const init = JSON.parse(readFileSync(initFile, 'utf8'));
  if ((await call('GET', '/v1/sys/seal-status')).json.sealed) {
    await call('PUT', '/v1/sys/unseal', { key: init.unseal_keys_b64[0] });
    log('openbao: unsealed');
  }
  const root = init.root_token;
  const mounts = (await call('GET', '/v1/sys/mounts', undefined, root)).json;
  if (!mounts['transit/'] && !mounts.data?.['transit/']) await call('POST', '/v1/sys/mounts/transit', { type: 'transit' }, root);
  const key = await call('GET', '/v1/transit/keys/fenak-documents', undefined, root, [200, 404]);
  if (key.status === 404) await call('POST', '/v1/transit/keys/fenak-documents', { type: 'aes256-gcm96' }, root);
  await call('PUT', '/v1/sys/policies/acl/document-service', {
    policy: 'path "transit/encrypt/fenak-documents" { capabilities = ["update"] }\npath "transit/decrypt/fenak-documents" { capabilities = ["update"] }\n',
  }, root);
  let valid = false;
  if (existsSync(tokenFile)) {
    const t = readFileSync(tokenFile, 'utf8').trim();
    valid = (await call('GET', '/v1/auth/token/lookup-self', undefined, t, [200, 403])).status === 200;
  }
  if (!valid) {
    const r = (await call('POST', '/v1/auth/token/create-orphan', { policies: ['document-service'], period: '768h' }, root)).json;
    writeFileSync(tokenFile, r.auth.client_token + '\n', { mode: 0o600 });
    log('openbao: document-service token issued');
  }
  log('openbao: transit key and policy ready');
}

postgres();
await garage('garage', 'http://garage:3903', env('GARAGE_ADMIN_TOKEN'), 'local',
  [{ id: env('S3_ACCESS_KEY'), secret: env('S3_SECRET_KEY'), name: 'fenak-photos' }],
  ['fenak-files', 'fenak-files-test', 'fenak-docs-test'].map((alias) => ({ alias, key: env('S3_ACCESS_KEY') })));
await garage('garage-docs', 'http://garage-docs:3903', env('GARAGE_DOCS_ADMIN_TOKEN'), 'storage',
  [{ id: env('DOCS_S3_ACCESS_KEY'), secret: env('DOCS_S3_SECRET_KEY'), name: 'fenak-documents' }],
  [{ alias: 'fenak-documents', key: env('DOCS_S3_ACCESS_KEY') }]);
await openbao();
log('done');
