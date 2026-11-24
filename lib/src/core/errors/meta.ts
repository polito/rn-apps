import type { AppErrorKind } from './AppError';

export type ErrorDisplay = 'snackbar' | 'alert';

export type ErrorMeta = {
  /** No global feedback: the caller handles the error, or it is a system action */
  silent?: boolean;
  /** Actions only: how the error is shown, snackbar by default */
  display?: ErrorDisplay;
  /** i18n keys by kind or backend code, e.g. { '-33': 'createTicketScreen.duplicateMessage' } */
  errorMessages?: Partial<Record<AppErrorKind | `${number}`, string>>;
  /** Feature name, e.g. 'tickets.create'. Defaults to the first key entry */
  scope?: string;
};

declare module '@tanstack/react-query' {
  interface Register {
    queryMeta: ErrorMeta;
    mutationMeta: ErrorMeta;
  }
}
