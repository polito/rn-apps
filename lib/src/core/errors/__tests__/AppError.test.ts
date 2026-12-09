import { ignoreNotFound } from '../../utils/queries';
import { AppError, kindFromStatus, toAppError } from '../AppError';

describe('AppError', () => {
  it.each([
    [401, 'unauthorized'],
    [403, 'forbidden'],
    [404, 'notFound'],
    [408, 'timeout'],
    [409, 'conflict'],
    [400, 'validation'],
    [422, 'validation'],
    [429, 'server'],
    [500, 'server'],
    [503, 'server'],
    [418, 'unknown'],
  ] as const)('maps status %i to %s', (status, kind) => {
    expect(kindFromStatus(status)).toBe(kind);
  });

  it('reads code and message from the backend body', () => {
    const error = new AppError('validation', {
      responseCode: 400,
      serverResponse: { code: -33, message: 'Duplicated ticket' },
    });
    expect(error.code).toBe(-33);
    expect(error.error).toBe('Duplicated ticket');
    expect(error.message).toBe('Duplicated ticket');
  });

  it('retries only errors that can go away by themselves', () => {
    expect(new AppError('network').retryable).toBe(true);
    expect(new AppError('timeout').retryable).toBe(true);
    expect(new AppError('server').retryable).toBe(true);
    expect(new AppError('notFound').retryable).toBe(false);
    expect(new AppError('unauthorized').retryable).toBe(false);
  });

  it('wraps anything else as unknown', () => {
    const bug = new TypeError('x is undefined');
    const error = toAppError(bug);
    expect(error.kind).toBe('unknown');
    expect(error.details.cause).toBe(bug);
    expect(toAppError(error)).toBe(error);
    expect(toAppError(bug)).toBe(error);
  });

  it('turns only notFound into null', () => {
    expect(ignoreNotFound(new AppError('notFound'))).toBeNull();
    expect(() => ignoreNotFound(new AppError('server'))).toThrow(AppError);
  });
});
