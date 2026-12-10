import { ReactElement, ReactNode } from 'react';

import type { UseQueryResult } from '@tanstack/react-query';

import { ActivityIndicator } from './ActivityIndicator';
import { EmptyState } from './EmptyState';
import { ErrorState, OfflineState } from './ErrorState';

const defaultIsEmpty = (data: unknown) =>
  data == null || (Array.isArray(data) && data.length === 0);

type Props<T> = {
  query: Pick<UseQueryResult<T>, 'data' | 'error' | 'fetchStatus' | 'refetch'>;
  /** When the data counts as empty (default: null or empty array) */
  isEmpty?: (data: T) => boolean;
  emptyStateText: string;
  /** Custom loading placeholder, e.g. a skeleton; null shows nothing */
  loading?: ReactElement | null;
  children: (data: T) => ReactNode;
};

/**
 * The five states of a screen fed by a query, in this order: data (even
 * stale), error, offline without data, loading, empty.
 */
export const QueryView = <T,>({
  query,
  isEmpty = defaultIsEmpty,
  emptyStateText,
  loading,
  children,
}: Props<T>) => {
  if (query.data !== undefined) {
    return isEmpty(query.data) ? (
      <EmptyState message={emptyStateText} />
    ) : (
      <>{children(query.data)}</>
    );
  }
  if (query.error) {
    return <ErrorState error={query.error} onRetry={() => query.refetch()} />;
  }
  if (query.fetchStatus === 'paused') {
    return <OfflineState />;
  }
  if (loading === undefined) return <ActivityIndicator />;
  return loading;
};
