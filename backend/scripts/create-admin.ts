/**
 * Controlled admin account creation (ASM-02, SEC-11, RC-11): there is no admin self-registration.
 * Run by a team operator from the Management zone (VPN) against the target database:
 *
 *   npx tsx scripts/create-admin.ts --phone 01012345678 --first Sara --last Admin --level SUPER_ADMIN
 *
 * A random initial password, a TOTP secret and 10 one-time recovery codes (IMP-08) are generated and printed ONCE; hand them to the admin
 * over a separate channel. The action is written to the append-only AuditLog.
 */
import crypto from 'node:crypto';
import { authenticator } from 'otplib';
import { prisma } from '../src/shared/prisma';
import { audit } from '../src/shared/audit';
import { hashPassword } from '../src/modules/auth/password';
import { normaliseEgyptianMobile } from '../src/modules/auth/phone';
import { generateRecoveryCodes } from '../src/modules/auth/mfa-recovery';

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

async function main(): Promise<void> {
  const phone = normaliseEgyptianMobile(arg('phone') ?? '');
  const first = arg('first');
  const last = arg('last');
  const level = arg('level') ?? 'VERIFIER';
  if (!phone || !first || !last || !['VERIFIER', 'SUPER_ADMIN'].includes(level)) {
    console.error('usage: --phone <egyptian mobile> --first <name> --last <name> --level VERIFIER|SUPER_ADMIN');
    process.exit(2);
  }
  const password = crypto.randomBytes(12).toString('base64url') + '9a';
  const mfaSecret = authenticator.generateSecret();
  const recovery = generateRecoveryCodes();
  const user = await prisma.user.create({
    data: {
      role: 'ADMIN', adminLevel: level as 'VERIFIER' | 'SUPER_ADMIN', phone, phoneVerifiedAt: new Date(),
      passwordHash: await hashPassword(password), firstName: first, lastName: last, mfaSecret, mfaRecoveryCodes: recovery.hashes, language: 'en',
    },
  });
  await audit({ actorId: null, actorRole: 'SYSTEM', action: 'admin.created', targetType: 'user', targetId: user.id, details: { level, operator: process.env.USERNAME ?? process.env.USER ?? 'unknown' } });
  console.log(`Admin created: ${user.id} (${level})`);
  console.log(`Initial password (shown once): ${password}`);
  console.log(`MFA enrolment URI (shown once): ${authenticator.keyuri(phone, 'Fenak Admin', mfaSecret)}`);
  console.log(`One-time recovery codes (shown once, IMP-08): ${recovery.codes.join('  ')}`);
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
