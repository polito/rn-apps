import { Children, PropsWithChildren } from 'react';
import { useTranslation } from 'react-i18next';
import { ViewProps } from 'react-native';

import type { UseQueryResult } from '@tanstack/react-query';

import { useScreenReader } from '../../../src/core/hooks/useScreenReader';
import { useOfflineDisabled } from '../../core/hooks/useOfflineDisabled';
import { useTheme } from '../hooks/useTheme';
import { ActivityIndicator } from './ActivityIndicator';
import { Card } from './Card';
import { EmptyState } from './EmptyState';
import { ErrorState, OfflineState } from './ErrorState';
import { List } from './List';

type Props = PropsWithChildren<
  ViewProps & {
    style?: ViewProps['style'];
    dividers?: boolean;
    loading?: boolean;
    indented?: boolean;
    emptyStateText?: string;
    /**
     * Query feeding the list: when it failed with nothing to show, an error
     * with "Retry" replaces the empty state; when it has nothing to show
     * and the device is offline, an offline message replaces the spinner too
     */
    query?: Pick<UseQueryResult, 'data' | 'error' | 'refetch'> &
      Partial<Pick<UseQueryResult, 'fetchStatus'>>;
    rounded?: boolean;
    translucent?: boolean;
  }
>;

/**
 * Displays a list of items with automatic dividers inside a card.
 * (Only suitable for short non virtual-scrolled lists)
 */
export const OverviewList = ({
  children,
  loading = false,
  indented = false,
  dividers,
  translucent = false,
  emptyStateText,
  query,
  style,
  rounded,
  ...rest
}: Props) => {
  const { spacing } = useTheme();
  const { t } = useTranslation();
  const { isEnabled, announce } = useScreenReader();
  const error = query?.data === undefined ? query?.error : null;
  const offline = useOfflineDisabled();
  const isOffline =
    !!query &&
    query.data === undefined &&
    (query.fetchStatus === 'paused' || offline);
  return (
    <Card
      rounded={rounded}
      translucent={translucent}
      style={[
        {
          marginBottom: spacing[0],
          marginHorizontal: spacing[4],
        },
        style,
      ]}
      {...rest}
      onAccessibilityTap={() => {
        if (loading && isEnabled) {
          announce(t('common.loading'));
        }
      }}
    >
      {isOffline ? (
        <OfflineState />
      ) : loading ? (
        <ActivityIndicator
          style={{
            marginVertical: spacing[8],
          }}
        />
      ) : Children.count(children) > 0 ? (
        <List dividers={dividers} indented={indented}>
          {children}
        </List>
      ) : error ? (
        <ErrorState error={error} onRetry={() => query?.refetch()} />
      ) : (
        emptyStateText && <EmptyState message={emptyStateText} />
      )}
    </Card>
  );
};
