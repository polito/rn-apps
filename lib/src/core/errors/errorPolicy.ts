import type { TFunction } from 'i18next';

import type { FeedbackQueue } from '../feedback/feedbackQueue';
import { Sentry } from '../utils/sentry';
import type { AppError } from './AppError';
import type { ErrorCtx } from './errorContext';
import { getErrorMessage } from './messages';
import { isShownInScreen } from './shownInScreen';

export type ErrorPolicyDeps = {
  t: TFunction;
  queue: FeedbackQueue;
  isLogged: () => boolean;
  /** Logs out and clears the cache */
  expireSession: () => Promise<void>;
  /** Alert with an OK button; onClose runs when the user closes it */
  showAlert: (title: string, message: string, onClose: () => void) => void;
};

/** Time a screen has to show a failed first load before a snackbar does */
const FIRST_LOAD_GRACE_MS = 1000;

/** /api/tickets/123/replies -> /api/tickets/:id/replies */
const toEndpoint = (url?: string) =>
  url
    ?.replace(/^https?:\/\/[^/]+/, '')
    .split('?')[0]
    .replace(/\/\d+(?=\/|$)/g, '/:id');

/** Only what someone can act on reaches Sentry */
export const reportToSentry = (error: AppError, ctx: ErrorCtx) => {
  const data = {
    kind: error.kind,
    responseCode: error.responseCode,
    code: error.code,
    source: ctx.source,
    scope: ctx.scope,
  };
  if (error.kind === 'server' || error.kind === 'unknown') {
    const endpoint = toEndpoint(error.details.url);
    Sentry.captureException(error.details.cause ?? error, {
      tags: {
        'error.kind': error.kind,
        'error.responseCode': error.responseCode,
        'error.code': error.code,
        'error.source': ctx.source,
        'error.scope': ctx.scope,
      },
      fingerprint: endpoint
        ? [error.kind, String(error.responseCode ?? ''), endpoint]
        : undefined,
    });
    return;
  }
  if (
    error.kind === 'validation' ||
    error.kind === 'conflict' ||
    error.kind === 'forbidden' ||
    error.kind === 'notFound'
  ) {
    Sentry.addBreadcrumb({
      category: 'app-error',
      level: 'warning',
      message: error.message,
      data,
    });
  }
  // network, timeout, unauthorized: noise, they depend on the connection or the session
};

/**
 * Decides how to react to an error from its kind and its context. The single
 * place where this is decided: screens only show state.
 */
export const createErrorPolicy = (getDeps: () => ErrorPolicyDeps) => {
  let expiring: Promise<void> | null = null;
  // Each error is reported and shown once, whoever handles it first
  const reported = new WeakSet<AppError>();
  const shown = new WeakSet<AppError>();
  const openAlerts = new Set<string>();

  const onSessionExpired = () => {
    const { queue, t, expireSession } = getDeps();
    queue.push({
      key: 'session-expired',
      text: t('errors.unauthorized'),
      isError: true,
      urgent: true,
    });
    expiring = expireSession().finally(() => {
      expiring = null;
    });
  };

  const show = (error: AppError, ctx: ErrorCtx, key: string) => {
    const { queue, t, showAlert } = getDeps();
    const text = getErrorMessage(error, t, ctx.messages);
    shown.add(error);
    if (ctx.display !== 'alert') {
      queue.push({ key, text, isError: true });
      return;
    }
    if (openAlerts.has(key)) return;
    openAlerts.add(key);
    showAlert(t([ctx.title ?? 'common.error', 'common.error']), text, () => {
      openAlerts.delete(key);
      ctx.onDismiss?.();
    });
  };

  const showIfNotInScreen = (error: AppError, ctx: ErrorCtx) =>
    setTimeout(() => {
      if (isShownInScreen(error)) return;
      const { queue, t } = getDeps();
      shown.add(error);
      queue.push({
        key: `load:${error.kind}`,
        text: getErrorMessage(error, t, ctx.messages),
        isError: true,
        background: true,
      });
    }, FIRST_LOAD_GRACE_MS);

  return {
    handle(error: AppError, ctx: ErrorCtx) {
      if (error.kind === 'unauthorized') {
        if (expiring) return;
        if (getDeps().isLogged()) return onSessionExpired();
        // Nobody logged in, e.g. wrong password: only an action explains it
        if (ctx.source === 'query') return;
      }

      if (!ctx.expected && !reported.has(error)) {
        reported.add(error);
        reportToSentry(error, ctx);
      }
      if (ctx.silent || shown.has(error)) return;

      if (ctx.source === 'query') {
        if (ctx.hasData) {
          // Failed refetch: the data stays, one notice for all queries
          if (error.retryable || error.kind === 'unknown') {
            const { queue, t } = getDeps();
            queue.push({
              key: 'stale-data',
              text: t('errors.staleData'),
              background: true,
            });
          }
          return;
        }
        // First load: shown by the screen (ErrorState), else by a snackbar.
        // Not for a 404: there the empty screen already tells the user
        if (ctx.observed && error.kind !== 'notFound') {
          showIfNotInScreen(error, ctx);
        }
        return;
      }

      const key =
        error.kind === 'unauthorized'
          ? 'session-expired'
          : error.kind === 'network' || error.kind === 'timeout'
            ? 'network'
            : `${ctx.scope ?? ctx.source}:${error.kind}`;
      show(error, ctx, key);
    },
  };
};

export type ErrorPolicy = ReturnType<typeof createErrorPolicy>;
