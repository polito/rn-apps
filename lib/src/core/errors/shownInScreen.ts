import type { AppError, AppErrorKind } from './AppError';

const shown = new WeakSet<AppError>();
let last: { kind: AppErrorKind; at: number } | undefined;

/** Called by ErrorState: the screen shows this error, no snackbar needed */
export const markShownInScreen = (error: AppError) => {
  shown.add(error);
  last = { kind: error.kind, at: Date.now() };
};

/**
 * An error of the same kind shown a moment ago counts too: screens fed by
 * several queries (agenda, places) show only the first failure
 */
export const isShownInScreen = (error: AppError, withinMs = 2000) =>
  shown.has(error) ||
  (last?.kind === error.kind && Date.now() - last.at < withinMs);
