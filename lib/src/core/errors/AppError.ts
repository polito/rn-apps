export type AppErrorKind =
  | 'network'
  | 'timeout'
  | 'unauthorized'
  | 'forbidden'
  | 'notFound'
  | 'validation'
  | 'conflict'
  | 'server'
  | 'unknown';

/** Backend error body: ErrorResponse { code, message } and extensions such as EscError { careerId } */
export type ErrorBody = {
  code?: number;
  message?: string;
  error?: string;
} & Record<string, unknown>;

type AppErrorDetails = {
  status?: number;
  body?: ErrorBody;
  url?: string;
  cause?: unknown;
};

/**
 * The only error type the app deals with: every failed request is converted
 * into an AppError by the HTTP middleware, so nobody reads response.status
 * or parses the body by hand.
 */
export class AppError extends Error {
  name = 'AppError';

  constructor(
    readonly kind: AppErrorKind,
    readonly details: AppErrorDetails = {},
  ) {
    super(details.body?.message ?? details.body?.error ?? kind);
  }

  /** HTTP status, undefined when no response was received */
  get status() {
    return this.details.status;
  }

  /** Backend application code, e.g. -33 = duplicated ticket */
  get code() {
    return this.details.body?.code;
  }

  get serverMessage() {
    return this.details.body?.message ?? this.details.body?.error;
  }

  get retryable() {
    return (
      this.kind === 'network' ||
      this.kind === 'timeout' ||
      this.kind === 'server'
    );
  }
}

export const isAppError = (e: unknown): e is AppError => e instanceof AppError;

// The same error always gets the same AppError, so the policy can tell an
// error it has already reported or shown
const wrapped = new WeakMap<object, AppError>();

export const toAppError = (e: unknown): AppError => {
  if (isAppError(e)) return e;
  if (typeof e !== 'object' || e === null) {
    return new AppError('unknown', { cause: e });
  }
  let appError = wrapped.get(e);
  if (!appError) {
    appError = new AppError('unknown', { cause: e });
    wrapped.set(e, appError);
  }
  return appError;
};

export const kindFromStatus = (status: number): AppErrorKind => {
  if (status === 401) return 'unauthorized';
  if (status === 403) return 'forbidden';
  if (status === 404) return 'notFound';
  if (status === 409) return 'conflict';
  if (status === 400 || status === 422) return 'validation';
  if (status === 408) return 'timeout';
  if (status === 429 || status >= 500) return 'server';
  return 'unknown';
};

export const nullIfNotFound = (e: unknown): null => {
  if (isAppError(e) && e.kind === 'notFound') return null;
  throw e;
};
