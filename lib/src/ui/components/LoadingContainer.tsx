import { PropsWithChildren } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import type { UseQueryResult } from '@tanstack/react-query';

import { useScreenReader } from '../../core/hooks/useScreenReader';
import { useTheme } from '../hooks/useTheme';
import { ActivityIndicator } from './ActivityIndicator';
import { ErrorState } from './ErrorState';

type Props = PropsWithChildren<{
  loading: boolean;
  /** When it failed with no data, an error with "Retry" replaces children */
  query?: Pick<UseQueryResult, 'data' | 'error' | 'refetch'>;
}>;
export const LoadingContainer = ({
  children,
  loading,
  query,
  ...rest
}: Props) => {
  const { spacing } = useTheme();
  const { t } = useTranslation();
  const { isEnabled, announce } = useScreenReader();

  return (
    <View
      accessible={false}
      onAccessibilityTap={() => {
        if (loading && isEnabled) {
          announce(t('common.loading'));
        }
      }}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator
          style={{
            marginVertical: spacing[8],
          }}
        />
      ) : query?.error && query.data === undefined ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      ) : (
        children
      )}
    </View>
  );
};
