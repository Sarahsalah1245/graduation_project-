import { business } from '../../config/business';
import { redis } from '../../shared/redis';
import { securityEvent } from '../../shared/logger';
import { authEvents } from '../../shared/metrics';

/**
 * Login lockout (SD-06, SEC-08, TC-SEC-001, TC-ROLE-031): 5 failures within 15 min lock the
 * identifier for 15 min, doubling on each repeat within 24 h (max 24 h); admins 30 min + alert.
 * Counters are keyed by the identifier, whether or not an account exists, so locked and
 * unknown identifiers behave the same (anti-enumeration, SEC-07).
 */
const cfg = business.auth.lockout;
const k = (scope: string, id: string) => ({
  fails: `lo:f:${scope}:${id}`,
  lock: `lo:l:${scope}:${id}`,
  level: `lo:n:${scope}:${id}`,
});

export async function lockedFor(scope: string, id: string): Promise<number> {
  const ttl = await redis.ttl(k(scope, id).lock);
  return ttl > 0 ? ttl : 0;
}

export async function recordFailure(scope: 'mobile' | 'admin', id: string, ip: string | undefined): Promise<void> {
  const keys = k(scope, id);
  const n = await redis.incr(keys.fails);
  if (n === 1) await redis.expire(keys.fails, cfg.windowSec);
  authEvents.inc({ event: 'login_failure' });
  securityEvent('login_failed', { scope, ip, attempt: n });
  if (n >= cfg.maxFailures) {
    const level = await redis.incr(keys.level);
    await redis.expire(keys.level, cfg.escalationMemorySec);
    const base = scope === 'admin' ? cfg.adminBaseLockSec : cfg.baseLockSec;
    const lockSec = Math.min(base * 2 ** (level - 1), cfg.maxLockSec);
    await redis.set(keys.lock, '1', 'EX', lockSec);
    await redis.del(keys.fails);
    authEvents.inc({ event: 'lockout' });
    securityEvent(scope === 'admin' ? 'admin_lockout_alert' : 'account_locked', { scope, ip, lockSec, level });
  }
}

export async function recordSuccess(scope: string, id: string): Promise<void> {
  await redis.del(k(scope, id).fails);
}

/**
 * After a successful password reset the owner has proven the phone by OTP: the lock is lifted so an
 * attacker cannot keep the real owner out by guessing passwords (lockout denial of service).
 */
export async function clearLockout(scope: string, id: string): Promise<void> {
  const keys = k(scope, id);
  await redis.del(keys.fails, keys.lock);
}
