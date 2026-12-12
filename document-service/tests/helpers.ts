import https from 'node:https';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import sharp from 'sharp';
import { loadConfig } from '../src/config';
import type { Deps } from '../src/app';
import { buildDeps, createServer } from '../src/server';

const certs = process.env.CERT_DIR ?? path.resolve(__dirname, '../../infra/dev-certs/out');
const read = (f: string) => readFileSync(path.join(certs, f));

export type Identity = 'api' | 'other' | 'rogue' | 'nosan' | 'none';
const IDENTITY: Record<Exclude<Identity, 'none'>, { cert: Buffer; key: Buffer }> = {
  api: { cert: read('api-client.crt'), key: read('api-client.key') },
  other: { cert: read('other-client.crt'), key: read('other-client.key') }, // same CA, not the API
  rogue: { cert: read('rogue.crt'), key: read('rogue.key') }, // CN "fenak-api" from a foreign CA
  nosan: { cert: read('api-nosan.crt'), key: read('api-nosan.key') }, // our CA, CN "fenak-api", no matching SAN (IMP-24)
};

export interface Running {
  port: number;
  deps: Deps;
  close(): Promise<void>;
}

/** Starts the real HTTPS + mTLS server on a random port. */
export async function start(over: Partial<Deps> = {}): Promise<Running> {
  const cfg = loadConfig();
  const deps = { ...buildDeps(cfg), ...over };
  const server = createServer(cfg, deps);
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  return {
    port: (server.address() as AddressInfo).port,
    deps,
    close: () => new Promise((r) => server.close(() => r())),
  };
}

export interface Reply {
  status: number;
  headers: Record<string, string | string[] | undefined>;
  body: Buffer;
  json: () => any; // eslint-disable-line @typescript-eslint/no-explicit-any
}

export function call(
  port: number,
  method: string,
  urlPath: string,
  opts: { identity?: Identity; headers?: Record<string, string>; body?: Buffer } = {},
): Promise<Reply> {
  const id = opts.identity ?? 'api';
  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        host: '127.0.0.1', port, method, path: urlPath, ca: read('ca.crt'), servername: 'localhost',
        ...(id === 'none' ? {} : IDENTITY[id]),
        headers: { ...(opts.body ? { 'content-type': 'application/octet-stream', 'content-length': String(opts.body.length) } : {}), ...opts.headers },
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (c: Buffer) => chunks.push(c));
        res.on('end', () => {
          const body = Buffer.concat(chunks);
          resolve({ status: res.statusCode!, headers: res.headers, body, json: () => JSON.parse(body.toString('utf8')) });
        });
      },
    );
    req.on('error', reject);
    req.end(opts.body);
  });
}

export const actor = (id: string, role: 'mechanic' | 'admin' | 'system', ip = '10.20.0.5') => ({
  'x-actor-id': id, 'x-actor-role': role, 'x-client-ip': ip,
});

/** Synthetic "camera" JPEG (no real document). */
export async function idImage(width = 1280, height = 800, seed = 1): Promise<Buffer> {
  const noise = Buffer.alloc(width * height * 3);
  for (let i = 0; i < noise.length; i++) noise[i] = (i * 31 + seed * 7) & 0xff;
  return sharp(noise, { raw: { width, height, channels: 3 } }).jpeg({ quality: 80 }).toBuffer();
}

/** Minimal valid PDF; `streamText` lets a test embed content in a page stream. */
export function pdf(streamText = 'BT /F1 12 Tf 72 720 Td (Workshop letter - synthetic) Tj ET'): Buffer {
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R >>',
    `<< /Length ${Buffer.byteLength(streamText, 'latin1')} >>\nstream\n${streamText}\nendstream`,
  ];
  let out = '%PDF-1.4\n';
  const offsets: number[] = [];
  objs.forEach((o, i) => {
    offsets.push(Buffer.byteLength(out, 'latin1'));
    out += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = Buffer.byteLength(out, 'latin1');
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`;
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, 'latin1');
}

export const EICAR = 'X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*';
