import client from 'prom-client';

/** Prometheus metrics (S2 task 14, DoD item 12). Scraped only from the Monitoring zone. */
export const registry = new client.Registry();
client.collectDefaultMetrics({ register: registry });

export const httpRequests = new client.Counter({
  name: 'fenak_http_requests_total',
  help: 'HTTP requests by route and status',
  labelNames: ['method', 'route', 'status'] as const,
  registers: [registry],
});

export const httpDuration = new client.Histogram({
  name: 'fenak_http_request_duration_seconds',
  help: 'HTTP request latency',
  labelNames: ['method', 'route', 'status'] as const,
  buckets: [0.05, 0.1, 0.25, 0.5, 1, 2, 5],
  registers: [registry],
});

export const authEvents = new client.Counter({
  name: 'fenak_auth_events_total',
  help: 'Authentication events (login_success, login_failure, lockout, token_rejected, forbidden)',
  labelNames: ['event'] as const,
  registers: [registry],
});
