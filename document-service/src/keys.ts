import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

/**
 * Envelope encryption (TD-16, ITR-DOC-04): every document gets its own random AES-256-GCM key (DEK).
 * The DEK is wrapped by the master key, which never leaves OpenBao (Transit engine, another machine
 * than the Storage zone); only the wrapped DEK is stored, in the document database, never next to
 * the file. Rotating the master key rewraps DEKs; hashes are unaffected.
 */
export interface KeyWrapper {
  wrap(dek: Buffer): Promise<string>;
  unwrap(wrapped: string): Promise<Buffer>;
}

export class KeysUnavailableError extends Error {}

export interface Sealed {
  ciphertext: Buffer;
  iv: string;
  tag: string;
  dek: Buffer;
}

export function seal(plain: Buffer): Sealed {
  const dek = randomBytes(32);
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', dek, iv);
  const ciphertext = Buffer.concat([c.update(plain), c.final()]);
  return { ciphertext, iv: iv.toString('base64'), tag: c.getAuthTag().toString('base64'), dek };
}

/** Throws if the ciphertext, IV or tag were altered (GCM authentication). */
export function open(ciphertext: Buffer, dek: Buffer, iv: string, tag: string): Buffer {
  const d = createDecipheriv('aes-256-gcm', dek, Buffer.from(iv, 'base64'));
  d.setAuthTag(Buffer.from(tag, 'base64'));
  return Buffer.concat([d.update(ciphertext), d.final()]);
}

/** OpenBao Transit: POST transit/encrypt|decrypt/<key>; the service token may do nothing else. */
export class OpenBaoTransit implements KeyWrapper {
  constructor(
    private readonly addr: string,
    private readonly token: string,
    private readonly key: string,
    private readonly timeoutMs = 5000,
  ) {}

  private async call(op: 'encrypt' | 'decrypt', body: Record<string, string>): Promise<Record<string, string>> {
    let res: Response;
    try {
      res = await fetch(`${this.addr}/v1/transit/${op}/${this.key}`, {
        method: 'POST',
        headers: { 'X-Vault-Token': this.token, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (e) {
      throw new KeysUnavailableError(`openbao unreachable: ${(e as Error).message}`);
    }
    if (!res.ok) throw new KeysUnavailableError(`openbao ${op} failed: HTTP ${res.status}`);
    return ((await res.json()) as { data: Record<string, string> }).data;
  }

  async wrap(dek: Buffer): Promise<string> {
    return (await this.call('encrypt', { plaintext: dek.toString('base64') })).ciphertext!;
  }

  async unwrap(wrapped: string): Promise<Buffer> {
    return Buffer.from((await this.call('decrypt', { ciphertext: wrapped })).plaintext!, 'base64');
  }
}

/** Unit tests only (refused in production by config.ts). */
export class LocalKeyWrapper implements KeyWrapper {
  constructor(private readonly master: Buffer) {}

  async wrap(dek: Buffer): Promise<string> {
    const s = sealWith(this.master, dek);
    return `local:v1:${s.iv}:${s.tag}:${s.ct}`;
  }

  async unwrap(wrapped: string): Promise<Buffer> {
    const [p, v, iv, tag, ct] = wrapped.split(':');
    if (p !== 'local' || v !== 'v1' || !iv || !tag || !ct) throw new KeysUnavailableError('not a local wrapped key');
    try {
      return open(Buffer.from(ct, 'base64'), this.master, iv, tag);
    } catch {
      throw new KeysUnavailableError('local unwrap failed');
    }
  }
}

function sealWith(key: Buffer, plain: Buffer) {
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', key, iv);
  const ct = Buffer.concat([c.update(plain), c.final()]);
  return { iv: iv.toString('base64'), tag: c.getAuthTag().toString('base64'), ct: ct.toString('base64') };
}
