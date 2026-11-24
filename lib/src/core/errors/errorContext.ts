import { createContext, useContext } from 'react';

import type { ErrorDisplay, ErrorMeta } from './meta';

export type ErrorCtx = {
  source: 'query' | 'mutation' | 'app';
  /** Feature that failed, e.g. 'tickets.create': queue key and Sentry tag */
  scope?: string;
  /** Queries only: was there data to show already? */
  hasData?: boolean;
  /** Queries only: is a mounted component waiting for this data? */
  observed?: boolean;
  silent?: boolean;
  /** Known condition, e.g. no app for this file type: shown, not sent to Sentry */
  expected?: boolean;
  display?: ErrorDisplay;
  /** Alerts only: i18n key of the title, common.error by default */
  title?: string;
  /** Alerts only: runs when the user closes the alert */
  onDismiss?: () => void;
  messages?: ErrorMeta['errorMessages'];
};

export type ReportError = (
  error: unknown,
  ctx?: Omit<ErrorCtx, 'source'>,
) => void;

export const ErrorContext = createContext<ReportError | undefined>(undefined);

/**
 * Entry point for errors that do not go through React Query (uploads,
 * permissions, Linking, file system): same policy, same queue.
 */
export const useReportError = () => {
  const reportError = useContext(ErrorContext);
  if (!reportError) {
    throw new Error(
      'No ErrorContext.Provider found when calling useReportError.',
    );
  }
  return reportError;
};
