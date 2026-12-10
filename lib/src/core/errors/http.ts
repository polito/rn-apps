import type { Middleware } from '@polito/auth-api-client';

import { AppError, ErrorBody, isAppError, kindFromStatus } from './AppError';

const TIMEOUT_MS = 15_000;

/**
 * fetch with a timeout for GET requests only: React Native does not apply any
 * on the JS side. Writes (POST, PUT, PATCH, DELETE) and uploads are left
 * alone, because aborting a request does not stop the server: the user would
 * retry an action that may have succeeded. The caller's AbortSignal (e.g.
 * React Query cancellation) is still honoured.
 */
export const fetchWithTimeout: typeof fetch = async (input, init = {}) => {
  if ((init.method ?? 'GET').toUpperCase() !== 'GET') return fetch(input, init);

  const controller = new AbortController();
  const onAbort = () => controller.abort();
  init.signal?.addEventListener('abort', onAbort);
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, TIMEOUT_MS);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } catch (e) {
    throw timedOut ? new AppError('timeout', { cause: e }) : e;
  } finally {
    clearTimeout(timer);
    init.signal?.removeEventListener('abort', onAbort);
  }
};

/**
 * Middleware of the generated API clients, registered in the client
 * Configuration: it runs for every request, whatever the HTTP method, and
 * turns every failure into an AppError. The hook names come from the
 * Middleware interface of the generated runtime: `pre` runs before the
 * request (not used here), `post` after a response arrives, `onError` when
 * no response arrives at all.
 */
export const errorMiddleware: Middleware = {
  // `post` is the Middleware hook "after the response", not the HTTP POST
  // method: it runs for GET, POST, PUT and DELETE alike. Non 2xx response:
  // the runtime passes a clone, so reading the body is safe
  async post({ response, url }) {
    if (response.ok) return undefined;
    const body = (await response.json().catch(() => undefined)) as
      | ErrorBody
      | undefined;
    throw new AppError(kindFromStatus(response.status), {
      responseCode: response.status,
      serverResponse: body,
      url,
    });
  },
  // No response at all: network down, request aborted, or timeout
  async onError({ error, url }) {
    // Already an AppError, e.g. the timeout of fetchWithTimeout
    if (isAppError(error)) throw error;
    // Cancellation requested by the caller: not an error to report
    if ((error as Error | undefined)?.name === 'AbortError') throw error;
    throw new AppError('network', { url, cause: error });
  },
};
