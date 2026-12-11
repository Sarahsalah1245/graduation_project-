import {
  DeleteObjectCommand, GetObjectCommand, NoSuchKey, PutObjectCommand, S3Client,
} from '@aws-sdk/client-s3';
import { env } from '../config/env';

/**
 * Storage adapter (S3 task 1, PRO-02, TD-02) for profile and request photos only. Mechanic documents
 * never pass through it: they go to the document service and its own encrypted store (S3A, INC-20).
 * The database keeps only the object key (TC-FILE-001); the bucket is private and objects are read
 * only through the API's short-lived, user-bound links (SEC-16).
 */
export interface StorageAdapter {
  put(key: string, body: Buffer, contentType: string): Promise<void>;
  /** Returns null when the object does not exist. */
  get(key: string): Promise<Buffer | null>;
  delete(key: string): Promise<void>;
}

export class StorageUnavailableError extends Error {
  constructor(cause?: unknown) {
    super('storage unavailable', { cause });
  }
}

/** Any S3-API store: Oracle Object Storage (cloud demo), Garage (lab, local development). */
export class S3Storage implements StorageAdapter {
  private readonly client: S3Client;

  constructor(
    private readonly bucket: string,
    opts: { endpoint?: string; region: string; accessKeyId: string; secretAccessKey: string },
  ) {
    this.client = new S3Client({
      endpoint: opts.endpoint,
      region: opts.region,
      forcePathStyle: true,
      credentials: { accessKeyId: opts.accessKeyId, secretAccessKey: opts.secretAccessKey },
      maxAttempts: 2,
    });
  }

  async put(key: string, body: Buffer, contentType: string): Promise<void> {
    try {
      await this.client.send(new PutObjectCommand({ Bucket: this.bucket, Key: key, Body: body, ContentType: contentType }));
    } catch (e) {
      throw new StorageUnavailableError(e);
    }
  }

  async get(key: string): Promise<Buffer | null> {
    try {
      const r = await this.client.send(new GetObjectCommand({ Bucket: this.bucket, Key: key }));
      return r.Body ? Buffer.from(await r.Body.transformToByteArray()) : null;
    } catch (e) {
      if (e instanceof NoSuchKey || (e as { name?: string }).name === 'NoSuchKey') return null;
      throw new StorageUnavailableError(e);
    }
  }

  async delete(key: string): Promise<void> {
    try {
      await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
    } catch (e) {
      throw new StorageUnavailableError(e);
    }
  }
}

/** In-process store for development and tests only (refused in production by config/env.ts). */
export class MemoryStorage implements StorageAdapter {
  readonly objects = new Map<string, { body: Buffer; contentType: string }>();
  /** Test fault injection (TC-PRF-004, TC-FILE-002). */
  failNext: 'put' | 'get' | 'delete' | null = null;

  private maybeFail(op: 'put' | 'get' | 'delete') {
    if (this.failNext === op) {
      this.failNext = null;
      throw new StorageUnavailableError(new Error(`injected ${op} failure`));
    }
  }

  async put(key: string, body: Buffer, contentType: string): Promise<void> {
    this.maybeFail('put');
    this.objects.set(key, { body: Buffer.from(body), contentType });
  }

  async get(key: string): Promise<Buffer | null> {
    this.maybeFail('get');
    return this.objects.get(key)?.body ?? null;
  }

  async delete(key: string): Promise<void> {
    this.maybeFail('delete');
    this.objects.delete(key);
  }
}

export function createStorage(): StorageAdapter {
  if (env.STORAGE_DRIVER === 'memory') return new MemoryStorage();
  return new S3Storage(env.S3_BUCKET, {
    endpoint: env.S3_ENDPOINT,
    region: env.S3_REGION,
    accessKeyId: env.S3_ACCESS_KEY!,
    secretAccessKey: env.S3_SECRET_KEY!,
  });
}
