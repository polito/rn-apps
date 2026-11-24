import { Sentry } from '../utils/sentry';

/**
 * For failures that are fine to ignore (best-effort cleanup, cache writes):
 * `.catch(ignoreError('downloads.cleanup'))`. Nothing is shown, but the error
 * leaves a trace as a Sentry breadcrumb instead of disappearing.
 */
export const ignoreError =
  (context: string) =>
  (error: unknown): undefined => {
    Sentry.addBreadcrumb({
      category: 'ignored-error',
      level: 'warning',
      message: context,
      data: { error: error instanceof Error ? error.message : String(error) },
    });
    return undefined;
  };
