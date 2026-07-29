export interface LocalizedMessages {
  uz: string;
  ru: string;
  en: string;
}

export type AcceptLanguage = 'uz' | 'ru' | 'en';

export class ViaError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = new.target.name;
  }
}

export class ViaApiError extends ViaError {
  readonly code: string;
  readonly httpStatus: number;
  readonly path?: string;
  readonly messages: LocalizedMessages;

  constructor(args: {
    code: string;
    httpStatus: number;
    path?: string;
    messages: LocalizedMessages;
    language?: AcceptLanguage;
  }) {
    super(args.messages[args.language ?? 'ru']);
    this.code = args.code;
    this.httpStatus = args.httpStatus;
    this.path = args.path;
    this.messages = args.messages;
  }
}

export class ViaNetworkError extends ViaError {}

export class ViaTimeoutError extends ViaError {
  readonly timeoutMs: number;

  constructor(timeoutMs: number) {
    super(`Request timed out after ${timeoutMs} ms`);
    this.timeoutMs = timeoutMs;
  }
}

export class ViaValidationError extends ViaError {
  constructor(detail: string) {
    super(`API response did not match the expected schema: ${detail}`);
  }
}
