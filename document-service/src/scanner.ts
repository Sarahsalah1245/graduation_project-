import net from 'node:net';
import type { Config } from './config';

/**
 * Malware scanning (TD-14, OQ-31, SEC-15): every upload, profile and request photos included, is
 * scanned by ClamAV before anything opens or parses it. If the scanner cannot give a clean/infected
 * answer, the upload is refused (fail closed, PRO-19).
 */
export type ScanResult = { clean: true } | { clean: false; signature: string };

export interface MalwareScanner {
  scan(data: Buffer): Promise<ScanResult>;
}

export class ScannerUnavailableError extends Error {
  constructor(reason: string) {
    super(`malware scanner unavailable: ${reason}`);
  }
}

/** clamd INSTREAM client: length-prefixed chunks, zero-length terminator, one reply line. */
export class ClamdScanner implements MalwareScanner {
  constructor(
    private readonly host: string,
    private readonly port: number,
    private readonly timeoutMs = 15_000,
  ) {}

  scan(data: Buffer): Promise<ScanResult> {
    return new Promise((resolve, reject) => {
      const socket = net.createConnection({ host: this.host, port: this.port });
      let reply = '';
      let settled = false;
      const done = (fn: () => void) => {
        if (settled) return;
        settled = true;
        socket.destroy();
        fn();
      };
      socket.setTimeout(this.timeoutMs, () => done(() => reject(new ScannerUnavailableError('timeout'))));
      socket.on('error', (e) => done(() => reject(new ScannerUnavailableError(e.message))));
      socket.on('connect', () => {
        socket.write('zINSTREAM\0');
        const CHUNK = 64 * 1024;
        for (let i = 0; i < data.length; i += CHUNK) {
          const part = data.subarray(i, i + CHUNK);
          const len = Buffer.alloc(4);
          len.writeUInt32BE(part.length);
          socket.write(len);
          socket.write(part);
        }
        socket.write(Buffer.alloc(4)); // terminator
      });
      socket.on('data', (d) => {
        reply += d.toString('utf8');
      });
      socket.on('end', () =>
        done(() => {
          const line = reply.replace(/\0/g, '').trim(); // e.g. "stream: OK" or "stream: Eicar-Signature FOUND"
          if (/^stream: OK$/.test(line)) resolve({ clean: true });
          else if (/ FOUND$/.test(line)) resolve({ clean: false, signature: line.replace(/^stream: /, '').replace(/ FOUND$/, '') });
          else reject(new ScannerUnavailableError(`unexpected reply: ${line.slice(0, 100)}`));
        }),
      );
    });
  }
}

/**
 * Development/test stand-in (refused in production): flags only the standard EICAR test string,
 * so the rejection path can be exercised without a 2 GB ClamAV container.
 */
export class DevScanner implements MalwareScanner {
  static readonly EICAR = 'X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*';
  down = false;

  async scan(data: Buffer): Promise<ScanResult> {
    if (this.down) throw new ScannerUnavailableError('dev scanner marked down');
    return data.includes(DevScanner.EICAR) ? { clean: false, signature: 'Eicar-Test-Signature' } : { clean: true };
  }
}

export function createScanner(env: Config): MalwareScanner {
  return env.MALWARE_SCANNER === 'dev' ? new DevScanner() : new ClamdScanner(env.CLAMD_HOST, env.CLAMD_PORT);
}
