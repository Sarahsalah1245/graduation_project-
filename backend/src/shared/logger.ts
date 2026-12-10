import pino from 'pino';

/**
 * Structured logger (SEC-19 logging policy, MVP logs to pino – Revision 3 fixes).
 * Redaction removes passwords, tokens, OTP tokens, coordinates, addresses, phone numbers,
 * message bodies and payment fields wherever they appear in logged objects.
 */
const REDACT = [
  'password', 'newPassword', 'currentPassword', 'passwordHash', 'token', 'accessToken', 'refreshToken',
  'otpToken', 'idToken', 'mfaCode', 'mfaSecret', 'authorization', 'cookie',
  'lat', 'lng', 'latitude', 'longitude', 'address', 'location', 'phone', 'body', 'cardNumber', 'pan', 'cvv',
];

const paths = [
  ...REDACT,
  ...REDACT.map((k) => `*.${k}`),
  ...REDACT.map((k) => `*.*.${k}`),
  'req.headers.authorization',
  'req.headers.cookie',
];

export function createLogger(level: string, destination?: pino.DestinationStream): pino.Logger {
  const opts = {
    level,
    redact: { paths, censor: '[REDACTED]' },
    base: { service: 'fenak-api' },
    timestamp: pino.stdTimeFunctions.isoTime,
  };
  return destination ? pino(opts, destination) : pino(opts);
}

export const logger = createLogger(process.env.LOG_LEVEL ?? (process.env.NODE_ENV === 'test' ? 'silent' : 'info'));

/**
 * Security events (failed logins, lockouts, token rejections, authorization denials, admin actions,
 * rejected uploads). Written as structured log lines with `security: true` so the log shipper
 * forwards them to the SIEM (Wazuh from the final product; pino in the MVP – DoD item 11).
 */
export function securityEvent(event: string, fields: Record<string, unknown> = {}): void {
  logger.warn({ security: true, event, ...fields }, `security:${event}`);
}
