import { AppError } from '../AppError';
import { errorMiddleware, fetchWithTimeout } from '../http';

const jsonResponse = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const post = errorMiddleware.post!;
const onError = errorMiddleware.onError!;
const context = { fetch, url: 'https://api/tickets/1', init: {} };

describe('errorMiddleware', () => {
  it('lets successful responses through', async () => {
    await expect(
      post({ ...context, response: jsonResponse(200, {}) }),
    ).resolves.toBeUndefined();
  });

  it('turns an error response into an AppError with the parsed body', async () => {
    const error = await post({
      ...context,
      response: jsonResponse(400, { code: -33, message: 'Duplicated' }),
    }).catch(e => e);

    expect(error).toBeInstanceOf(AppError);
    expect(error).toMatchObject({
      kind: 'validation',
      responseCode: 400,
      code: -33,
    });
    expect(error.details.url).toBe(context.url);
  });

  it('survives a non-JSON body, e.g. a proxy 502 page', async () => {
    const error = await post({
      ...context,
      response: new Response('<html>Bad gateway</html>', { status: 502 }),
    }).catch(e => e);

    expect(error).toMatchObject({ kind: 'server', responseCode: 502 });
    expect(error.error).toBeUndefined();
  });

  it('turns a failed request into a network error', async () => {
    const error = await onError({
      ...context,
      error: new TypeError('Network request failed'),
      response: undefined,
    }).catch(e => e);

    expect(error).toMatchObject({ kind: 'network' });
  });

  it('does not wrap a cancellation', async () => {
    const abort = Object.assign(new Error('Aborted'), { name: 'AbortError' });
    await expect(
      onError({ ...context, error: abort, response: undefined }),
    ).rejects.toBe(abort);
  });
});

describe('fetchWithTimeout', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.useRealTimers();
  });

  it('gives up after 15 s with a timeout error', async () => {
    jest.useFakeTimers();
    global.fetch = jest.fn(
      (_input, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) =>
          init?.signal?.addEventListener('abort', () =>
            reject(Object.assign(new Error('Aborted'), { name: 'AbortError' })),
          ),
        ),
    ) as typeof fetch;

    const request = fetchWithTimeout('https://api/slow').catch(e => e);
    jest.advanceTimersByTime(15_000);

    expect(await request).toMatchObject({ kind: 'timeout' });
  });

  it('does not apply the timeout to writes, uploads included', async () => {
    global.fetch = jest.fn(() =>
      Promise.resolve(jsonResponse(200, {})),
    ) as typeof fetch;
    const init = { method: 'POST', body: new FormData() };

    await fetchWithTimeout('https://api/bookings', init);

    expect(global.fetch).toHaveBeenCalledWith('https://api/bookings', init);
  });
});
