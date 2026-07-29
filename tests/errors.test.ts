import { describe, expect, it } from 'vitest';
import {
  ViaApiError,
  ViaError,
  ViaNetworkError,
  ViaTimeoutError,
  ViaValidationError,
} from '../src/errors';

const messages = { uz: 'Xato', ru: 'Ошибка', en: 'Error' };

describe('errors', () => {
  it('ViaApiError carries API fields and picks ru message by default', () => {
    const err = new ViaApiError({ code: '1234', httpStatus: 400, path: '/x', messages });
    expect(err).toBeInstanceOf(Error);
    expect(err).toBeInstanceOf(ViaError);
    expect(err.name).toBe('ViaApiError');
    expect(err.code).toBe('1234');
    expect(err.httpStatus).toBe(400);
    expect(err.path).toBe('/x');
    expect(err.messages).toEqual(messages);
    expect(err.message).toBe('Ошибка');
  });

  it('ViaApiError picks message by configured language', () => {
    const err = new ViaApiError({ code: '1', httpStatus: 400, messages, language: 'uz' });
    expect(err.message).toBe('Xato');
    expect(err.path).toBeUndefined();
  });

  it('ViaNetworkError keeps cause', () => {
    const cause = new Error('ECONNREFUSED');
    const err = new ViaNetworkError('Request to /x failed', { cause });
    expect(err).toBeInstanceOf(ViaError);
    expect(err.name).toBe('ViaNetworkError');
    expect(err.cause).toBe(cause);
  });

  it('ViaTimeoutError carries timeoutMs', () => {
    const err = new ViaTimeoutError(5000);
    expect(err).toBeInstanceOf(ViaError);
    expect(err.timeoutMs).toBe(5000);
    expect(err.message).toContain('5000');
  });

  it('ViaValidationError contains schema detail', () => {
    const err = new ViaValidationError('expected number, received string');
    expect(err).toBeInstanceOf(ViaError);
    expect(err.message).toContain('expected number, received string');
  });
});
