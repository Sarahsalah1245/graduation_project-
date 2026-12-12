import https from 'node:https';
import { readFileSync } from 'node:fs';
import { Pool } from 'pg';
import { createApp, type Deps } from './app';
import { loadConfig, type Config } from './config';
import { LocalKeyWrapper, OpenBaoTransit } from './keys';
import { logger } from './logger';
import { Repo } from './repo';
import { HttpAiChecker, noAi } from './ai';
import { createScanner } from './scanner';
import { createStorage } from './storage';

export function buildDeps(cfg: Config): Deps {
  return {
    repo: new Repo(new Pool({ connectionString: cfg.DOCS_DATABASE_URL, max: 10 })),
    storage: createStorage(cfg),
    scanner: createScanner(cfg),
    keys:
      cfg.KEY_PROVIDER === 'openbao'
        ? new OpenBaoTransit(cfg.OPENBAO_ADDR!, cfg.openbaoToken!, cfg.OPENBAO_KEY)
        : new LocalKeyWrapper(Buffer.from(cfg.LOCAL_MASTER_KEY!, 'base64')),
    allowedClients: cfg.allowedClients,
    ai: cfg.AI_WORKER_URL && cfg.AI_WORKER_TOKEN ? new HttpAiChecker(cfg.AI_WORKER_URL, cfg.AI_WORKER_TOKEN) : noAi,
  };
}

/** HTTPS server that requires a client certificate from the configured CA (mutual TLS, PRO-14). */
export function createServer(cfg: Config, deps: Deps = buildDeps(cfg)): https.Server {
  return https.createServer(
    {
      cert: readFileSync(cfg.TLS_CERT_FILE),
      key: readFileSync(cfg.TLS_KEY_FILE),
      ca: readFileSync(cfg.TLS_CA_FILE),
      requestCert: true,
      rejectUnauthorized: true,
      minVersion: 'TLSv1.2',
    },
    createApp(deps),
  );
}

if (require.main === module) {
  const cfg = loadConfig();
  createServer(cfg).listen(cfg.PORT, () => logger.info({ port: cfg.PORT }, 'document service listening (mTLS)'));
}
