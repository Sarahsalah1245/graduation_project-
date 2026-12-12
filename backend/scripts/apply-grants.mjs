// Applies infra/postgres/app-grants.sql (mounted at /opt/sql) as the schema owner after migrations (SEC-14).
import { readFileSync } from 'node:fs';
import { PrismaClient } from '@prisma/client';

const sql = readFileSync(process.env.GRANTS_FILE ?? '/opt/sql/app-grants.sql', 'utf8')
  .split('\n')
  .filter((l) => !l.trim().startsWith('--'))
  .join('\n')
  .split(';')
  .map((s) => s.trim())
  .filter(Boolean);
const prisma = new PrismaClient();
try {
  for (const statement of sql) await prisma.$executeRawUnsafe(statement);
  console.log(`apply-grants: ${sql.length} statements applied (fenak_app least privilege)`);
} finally {
  await prisma.$disconnect();
}
