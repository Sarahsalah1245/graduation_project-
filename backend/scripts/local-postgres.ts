/**
 * Fallback for developer machines without Docker: runs PostgreSQL 16 (embedded binaries) on
 * 127.0.0.1:55432 with the same credentials as infra/docker-compose.dev.yml. Development only.
 * Usage: npx tsx scripts/local-postgres.ts   (Ctrl+C to stop)
 */
// eslint-disable-next-line @typescript-eslint/no-require-imports
const EmbeddedPostgres = require('embedded-postgres').default;
import { existsSync } from 'node:fs';
import { join } from 'node:path';

async function main(): Promise<void> {
  const dir = join(__dirname, '..', '.local-pg');
  const pg = new EmbeddedPostgres({
    databaseDir: dir,
    user: 'fenak',
    password: process.env.POSTGRES_PASSWORD ?? 'fenak_dev_only',
    port: 55432,
    persistent: true,
    // UTF-8 is mandatory: Arabic names and messages (NFR-010). Windows initdb defaults to WIN1252.
    initdbFlags: ['--encoding=UTF8', '--locale=C'],
    onLog: () => undefined,
  });
  if (!existsSync(join(dir, 'PG_VERSION'))) await pg.initialise();
  await pg.start();
  for (const db of ['fenak', 'fenak_test']) {
    try {
      await pg.createDatabase(db);
    } catch {
      /* already exists */
    }
  }
  console.log('PostgreSQL ready on 127.0.0.1:55432 (databases fenak, fenak_test)');
  const stop = async () => {
    await pg.stop();
    process.exit(0);
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
