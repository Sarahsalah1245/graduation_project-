import http from 'node:http';
import { env } from './config/env';
import { createApp } from './app';
import { logger } from './shared/logger';
import { registry } from './shared/metrics';

const app = createApp();
const server = http.createServer(app);
server.requestTimeout = 30_000;
server.headersTimeout = 15_000;
server.listen(env.PORT, () => logger.info({ port: env.PORT }, 'fenak api listening'));

// Metrics on a separate port, never routed by the public edge; scraped from the Monitoring zone only.
const metricsPort = Number(process.env.METRICS_PORT ?? 9464);
http
  .createServer(async (req, res) => {
    if (req.url !== '/metrics') {
      res.statusCode = 404;
      res.end();
      return;
    }
    res.setHeader('content-type', registry.contentType);
    res.end(await registry.metrics());
  })
  .listen(metricsPort);

for (const sig of ['SIGINT', 'SIGTERM'] as const) {
  process.on(sig, () => server.close(() => process.exit(0)));
}
