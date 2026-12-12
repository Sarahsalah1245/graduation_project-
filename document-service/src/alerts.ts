import { limits } from './config';
import { securityEvent } from './logger';
import type { Repo } from './repo';

/**
 * Document alert rules (ITR-DOC-06, S3A task 8). MVP: emitted as high-priority security events in the
 * structured log; the same conditions become Wazuh rules in the final product.
 *  - bulk access: one actor opens or downloads 50 documents within 5 minutes; raised exactly once, at the
 *    50th view of the window (TC-SIEM-001). Lower steady rates do not fire: a known limitation of a fixed
 *    threshold (TC-SIEM-005, REC-15).
 *  - hourly volume (IMP-29): one admin opens or downloads 150 documents within 1 hour; raised once, at the
 *    150th view of the window.
 *  - unusual time: any view between 00:00 and 06:00 Cairo time (GAP-36, TC-SIEM-003). "Outside an
 *    admin's normal hours" needs a per-admin baseline and comes with REC-15.
 * Storage access not coming from this service is detected from firewall and storage logs in the lab (S1A).
 */
export async function afterView(repo: Repo, actor: { id: string; role: string; ip?: string }, documentId: string, now: Date): Promise<void> {
  const { count, windowSec } = limits.bulkAccess;
  const n = await repo.recentViews(actor.id, windowSec);
  if (n === count) {
    securityEvent('bulk_document_access', { actorId: actor.id, actorRole: actor.role, count: n, windowSec, ip: actor.ip }, 'high');
  }
  const hourly = limits.hourlyAccess;
  if ((await repo.recentViews(actor.id, hourly.windowSec)) === hourly.count) {
    securityEvent('hourly_document_volume', { actorId: actor.id, actorRole: actor.role, count: hourly.count, windowSec: hourly.windowSec, ip: actor.ip }, 'high');
  }
  if (isUnusualHour(now)) {
    securityEvent('unusual_time_document_access', { actorId: actor.id, actorRole: actor.role, documentId, ip: actor.ip, at: now.toISOString() }, 'high');
  }
}

export function isUnusualHour(now: Date): boolean {
  const { fromHour, toHour, timeZone } = limits.unusualHours;
  const h = Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone }).format(now));
  return h >= fromHour && h < toHour;
}
