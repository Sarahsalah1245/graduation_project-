/**
 * AI worker client (IMP-32, S4A scope reduced to the PoC). Called after ClamAV and hashing, before
 * encryption (PRO-15), with the bytes only; the AI worker never reaches the Storage zone. Findings are
 * advisory (SEC-55): when the worker is down or slow the upload continues and the review shows
 * "assistant unavailable" (conflict 3, decision 3).
 */
export interface AiFindings {
  status: 'ok' | 'warning' | 'unavailable' | 'not_applicable';
  checks?: { name: string; status: string; value: number; threshold: number; reason_en: string; reason_ar: string }[];
  advisory: true;
}

export interface AiChecker {
  imageQuality(body: Buffer): Promise<AiFindings>;
}

export class HttpAiChecker implements AiChecker {
  constructor(private readonly url: string, private readonly token: string, private readonly timeoutMs = 5000) {}

  async imageQuality(body: Buffer): Promise<AiFindings> {
    try {
      const r = await fetch(`${this.url}/v1/checks/image-quality`, {
        method: 'POST',
        headers: { authorization: `Bearer ${this.token}`, 'content-type': 'image/jpeg' },
        body: new Uint8Array(body),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
      if (!r.ok) return { status: 'unavailable', advisory: true };
      const j = (await r.json()) as { overall: 'ok' | 'warning'; checks: AiFindings['checks'] };
      return { status: j.overall, checks: j.checks, advisory: true };
    } catch {
      return { status: 'unavailable', advisory: true };
    }
  }
}

/** Used when no AI worker is configured (tests, or the worker disabled). */
export const noAi: AiChecker = { imageQuality: async () => ({ status: 'unavailable', advisory: true }) };
