import { createFeedbackQueue } from '../../feedback/feedbackQueue';
import { AppError, toAppError } from '../AppError';
import { ErrorPolicyDeps, createErrorPolicy } from '../errorPolicy';
import { markShownInScreen } from '../shownInScreen';

jest.mock('../../utils/sentry', () => ({
  Sentry: { captureException: jest.fn(), addBreadcrumb: jest.fn() },
}));

const { Sentry } = jest.requireMock('../../utils/sentry');

// Like i18next with every key translated except the ones under "missing."
const t = ((keys: string | string[]) =>
  [keys].flat().find(key => !key.startsWith('missing.')) ??
  'missing') as ErrorPolicyDeps['t'];

const setup = (overrides: Partial<ErrorPolicyDeps> = {}) => {
  let logged = true;
  const deps: ErrorPolicyDeps = {
    t,
    queue: createFeedbackQueue(),
    isLogged: () => logged,
    expireSession: jest.fn(async () => {
      logged = false;
    }),
    showAlert: jest.fn(),
    ...overrides,
  };
  return { deps, policy: createErrorPolicy(() => deps) };
};

describe('errorPolicy', () => {
  beforeEach(() => jest.clearAllMocks());
  afterEach(() => jest.useRealTimers());

  it('expires the session once for concurrent 401s', async () => {
    const { deps, policy } = setup();
    const unauthorized = new AppError('unauthorized', { responseCode: 401 });

    policy.handle(unauthorized, { source: 'query' });
    policy.handle(unauthorized, { source: 'query' });
    policy.handle(unauthorized, { source: 'mutation' });
    await Promise.resolve();

    expect(deps.expireSession).toHaveBeenCalledTimes(1);
    expect(deps.queue.current()?.key).toBe('session-expired');
  });

  it('explains a 401 when nobody is logged in, e.g. wrong password', () => {
    const { deps, policy } = setup({ isLogged: () => false });

    policy.handle(new AppError('unauthorized'), { source: 'query' });
    expect(deps.queue.current()).toBeNull();

    policy.handle(new AppError('unauthorized'), {
      source: 'app',
      display: 'alert',
      title: 'loginScreen.authnError',
      messages: { unauthorized: 'loginScreen.authnErrorDescription' },
    });

    expect(deps.expireSession).not.toHaveBeenCalled();
    expect(deps.showAlert).toHaveBeenCalledWith(
      'loginScreen.authnError',
      'loginScreen.authnErrorDescription',
      expect.any(Function),
    );
  });

  it('keeps the data and shows one notice when refetches fail', () => {
    const { deps, policy } = setup();

    policy.handle(new AppError('server'), { source: 'query', hasData: true });
    policy.handle(new AppError('network'), { source: 'query', hasData: true });

    expect(deps.queue.current()).toMatchObject({
      key: 'stale-data',
      text: 'errors.staleData',
      background: true,
    });
    deps.queue.dismiss('stale-data');
    expect(deps.queue.current()).toBeNull();
  });

  it('leaves a failed first load to the screen that shows it', () => {
    jest.useFakeTimers();
    const { deps, policy } = setup();
    const error = new AppError('server');

    policy.handle(error, { source: 'query', observed: true });
    markShownInScreen(error);
    jest.runAllTimers();

    expect(deps.queue.current()).toBeNull();
  });

  it('shows a failed first load that no screen shows', () => {
    jest.useFakeTimers();
    const { deps, policy } = setup();

    policy.handle(new AppError('forbidden'), {
      source: 'query',
      observed: true,
    });
    // Nobody is waiting for this one, e.g. a prefetch
    policy.handle(new AppError('server'), { source: 'query' });
    // A 404 leaves the screen empty, which already says it
    policy.handle(new AppError('notFound'), {
      source: 'query',
      observed: true,
    });
    jest.runAllTimers();

    expect(deps.queue.current()).toMatchObject({
      key: 'load:forbidden',
      text: 'errors.forbidden',
      background: true,
    });
    deps.queue.dismiss('load:forbidden');
    expect(deps.queue.current()).toBeNull();
  });

  it('shows nothing for silent errors but still reports them', () => {
    const { deps, policy } = setup();

    policy.handle(new AppError('server'), { source: 'mutation', silent: true });

    expect(deps.queue.current()).toBeNull();
    expect(Sentry.captureException).toHaveBeenCalledTimes(1);
  });

  it('explains a failed action, with declared texts first', () => {
    const { deps, policy } = setup();

    policy.handle(
      new AppError('validation', {
        responseCode: 400,
        serverResponse: { code: -33 },
      }),
      {
        source: 'mutation',
        scope: 'tickets.create',
        messages: { '-33': 'createTicketScreen.duplicateMessage' },
      },
    );

    expect(deps.queue.current()).toMatchObject({
      key: 'tickets.create:validation',
      text: 'createTicketScreen.duplicateMessage',
      isError: true,
    });
  });

  it('falls back to the text of the kind when a declared key is missing', () => {
    const { deps, policy } = setup();

    policy.handle(new AppError('conflict'), {
      source: 'mutation',
      messages: { conflict: 'missing.key' },
    });

    expect(deps.queue.current()?.text).toBe('errors.conflict');
  });

  it('shows an alert when the action asks for one, never two at once', () => {
    const { deps, policy } = setup();
    const onDismiss = jest.fn();
    const ctx = {
      source: 'app' as const,
      scope: 'mfa',
      display: 'alert' as const,
      onDismiss,
    };

    policy.handle(new AppError('server'), ctx);
    policy.handle(new AppError('server'), ctx);

    expect(deps.queue.current()).toBeNull();
    expect(deps.showAlert).toHaveBeenCalledTimes(1);
    expect(deps.showAlert).toHaveBeenCalledWith(
      'common.error',
      'errors.server',
      expect.any(Function),
    );
    const onClose = (deps.showAlert as jest.Mock).mock.calls[0][2];
    onClose();
    expect(onDismiss).toHaveBeenCalledTimes(1);

    policy.handle(new AppError('server'), ctx);
    expect(deps.showAlert).toHaveBeenCalledTimes(2);
  });

  it('shows and reports an error once, whoever handles it', () => {
    const { deps, policy } = setup();
    const bug = new Error('bug');

    policy.handle(toAppError(bug), { source: 'mutation' });
    deps.queue.dismiss(deps.queue.current()!.key);
    policy.handle(toAppError(bug), { source: 'app' });

    expect(deps.queue.current()).toBeNull();
    expect(Sentry.captureException).toHaveBeenCalledTimes(1);
  });

  it('shows expected conditions without reporting them', () => {
    const { deps, policy } = setup();

    policy.handle(new AppError('unknown'), { source: 'app', expected: true });

    expect(deps.queue.current()?.text).toBe('errors.unknown');
    expect(Sentry.captureException).not.toHaveBeenCalled();
  });

  it('groups network failures of different actions in one message', () => {
    const { deps, policy } = setup();

    policy.handle(new AppError('network'), { source: 'mutation', scope: 'a' });
    policy.handle(new AppError('timeout'), { source: 'mutation', scope: 'b' });
    deps.queue.dismiss('network');

    expect(deps.queue.current()).toBeNull();
  });

  it('reports to Sentry only what someone can act on', () => {
    const { policy } = setup();

    policy.handle(new AppError('network'), { source: 'mutation' });
    policy.handle(new AppError('notFound'), { source: 'mutation' });
    policy.handle(new AppError('unknown'), { source: 'mutation' });

    expect(Sentry.captureException).toHaveBeenCalledTimes(1);
    expect(Sentry.addBreadcrumb).toHaveBeenCalledTimes(1);
  });
});
