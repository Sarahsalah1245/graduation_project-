import pino from 'pino';

/**
 * Structured logs (MVP: pino; Wazuh from the final product). Security events carry `security: true` and a
 * priority so the shipper can route them. Events hold identifiers only: never file content, OCR text,
 * ID numbers or keys (SEC-64, TC-SIEM-007).
 */
export const logger = pino({
  level: process.env.LOG_LEVEL ?? (process.env.NODE_ENV === 'test' ? 'silent' : 'info'),
  base: { service: 'fenak-document-service' },
  timestamp: pino.stdTimeFunctions.isoTime,
  redact: { paths: ['token', '*.token', 'authorization', 'dek', 'wrappedKey', '*.wrappedKey'], censor: '[REDACTED]' },
});

export type Priority = 'high' | 'medium' | 'low';

export function securityEvent(event: string, fields: Record<string, unknown> = {}, priority: Priority = 'medium'): void {
  logger.warn({ security: true, event, priority, ...fields }, `security:${event}`);
}
