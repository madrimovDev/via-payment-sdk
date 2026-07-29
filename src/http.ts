import {
  type AcceptLanguage,
  type LocalizedMessages,
  ViaApiError,
  ViaNetworkError,
  ViaTimeoutError,
} from './errors';
import type { RequestOptions } from './types';

export interface HttpClientConfig {
  clientId: string;
  clientSecret: string;
  baseUrl: string;
  acceptLanguage?: AcceptLanguage;
  timeoutMs: number;
  retry: false | { attempts: number; baseDelayMs: number };
}

export interface HttpRequest {
  method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  path: string;
  body?: unknown;
  /** false bo'lsa bu so'rov hech qachon retry qilinmaydi (masalan create). Default: true. */
  retryable?: boolean;
}

export class HttpClient {
  constructor(private readonly config: HttpClientConfig) {}

  async request(req: HttpRequest, opts: RequestOptions = {}): Promise<unknown> {
    const retryEnabled = this.config.retry !== false && req.retryable !== false;
    const rawAttempts = retryEnabled && this.config.retry ? this.config.retry.attempts : 0;
    const attempts = Math.max(0, rawAttempts);
    const baseDelayMs = this.config.retry === false ? 0 : this.config.retry.baseDelayMs;
    // JSON.stringify is invariant across retry attempts; stringify once up front so a
    // circular-ref/BigInt TypeError propagates raw instead of being wrapped/retried as
    // a ViaNetworkError inside performOnce.
    const serializedBody = req.body === undefined ? undefined : JSON.stringify(req.body);

    let lastError: unknown;
    for (let attempt = 0; attempt <= attempts; attempt++) {
      if (attempt > 0) {
        await sleep(baseDelayMs * 3 ** (attempt - 1) + Math.random() * 100, opts.signal);
      }
      try {
        return await this.performOnce(req, serializedBody, opts);
      } catch (err) {
        if (attempt === attempts || !isRetryableError(err)) throw err;
        lastError = err;
      }
    }
    throw lastError; // nazariy jihatdan yetib bo'lmaydi
  }

  private async performOnce(
    req: HttpRequest,
    serializedBody: string | undefined,
    opts: RequestOptions,
  ): Promise<unknown> {
    const timeoutMs = opts.timeoutMs ?? this.config.timeoutMs;
    const controller = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);
    const onUserAbort = () => controller.abort(opts.signal?.reason);
    if (opts.signal?.aborted) {
      controller.abort(opts.signal.reason);
    } else {
      opts.signal?.addEventListener('abort', onUserAbort, { once: true });
    }

    try {
      let res: Response;
      try {
        res = await fetch(this.config.baseUrl + req.path, {
          method: req.method,
          headers: this.headers(req),
          body: serializedBody,
          signal: controller.signal,
        });
      } catch (err) {
        if (timedOut) throw new ViaTimeoutError(timeoutMs);
        if (opts.signal?.aborted) throw err;
        throw new ViaNetworkError(`Request to ${req.path} failed`, { cause: err });
      }

      let body: unknown;
      try {
        body = await res.json();
      } catch (err) {
        if (timedOut) throw new ViaTimeoutError(timeoutMs);
        if (opts.signal?.aborted) throw err;
        if (err instanceof SyntaxError) {
          body = undefined;
        } else {
          throw new ViaNetworkError(`Reading response body from ${req.path} failed`, { cause: err });
        }
      }

      return this.parseResponse(res, body);
    } finally {
      clearTimeout(timer);
      opts.signal?.removeEventListener('abort', onUserAbort);
    }
  }

  private headers(req: HttpRequest): Record<string, string> {
    const headers: Record<string, string> = {
      'client-id': this.config.clientId,
      'client-secret': this.config.clientSecret,
    };
    if (req.body !== undefined) headers['Content-Type'] = 'application/json';
    if (this.config.acceptLanguage) headers['accept-language'] = this.config.acceptLanguage;
    return headers;
  }

  private parseResponse(res: Response, body: unknown): unknown {
    const envelope = asErrorEnvelope(body);
    if (envelope) {
      throw new ViaApiError({
        code: envelope.code,
        httpStatus: res.status,
        path: envelope.path,
        messages: envelope.messages,
        language: this.config.acceptLanguage,
      });
    }
    if (!res.ok) {
      const text = `HTTP ${res.status}`;
      throw new ViaApiError({
        code: String(res.status),
        httpStatus: res.status,
        messages: { uz: text, ru: text, en: text },
        language: this.config.acceptLanguage,
      });
    }
    return body;
  }
}

function asErrorEnvelope(
  body: unknown,
): { code: string; path?: string; messages: LocalizedMessages } | null {
  if (typeof body !== 'object' || body === null) return null;
  const b = body as Record<string, unknown>;
  const status = b['status'];
  const error = b['error'];
  if (typeof status !== 'object' || status === null) return null;
  if (typeof error !== 'object' || error === null) return null;
  const code = (status as Record<string, unknown>)['code'];
  if (typeof code !== 'string') return null;

  const fallback = String((status as Record<string, unknown>)['message'] ?? 'Unknown API error');
  const rawMsg = (error as Record<string, unknown>)['message'];
  const msg = typeof rawMsg === 'object' && rawMsg !== null ? (rawMsg as Record<string, unknown>) : {};
  const pick = (lang: string) => (typeof msg[lang] === 'string' ? (msg[lang] as string) : fallback);

  const rawPath = (error as Record<string, unknown>)['path'];
  return {
    code,
    path: typeof rawPath === 'string' ? rawPath : undefined,
    messages: { uz: pick('uz'), ru: pick('ru'), en: pick('en') },
  };
}

function isRetryableError(err: unknown): boolean {
  if (err instanceof ViaNetworkError || err instanceof ViaTimeoutError) return true;
  if (err instanceof ViaApiError) return err.httpStatus >= 500;
  return false;
}

function toAbortError(signal?: AbortSignal): unknown {
  return signal?.reason ?? new DOMException('This operation was aborted', 'AbortError');
}

/** Cancellable sleep: rejects immediately (or as soon as `signal` fires) with the abort reason. */
function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) return Promise.reject(toAbortError(signal));
  return new Promise<void>((resolve, reject) => {
    const onAbort = () => {
      clearTimeout(timer);
      reject(toAbortError(signal));
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}
