import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { faTriangleExclamation } from '@fortawesome/free-solid-svg-icons';

import { useTheme } from '../hooks/useTheme';
import { EmptyState } from './EmptyState';
import { TextButton } from './TextButton';

type Props = {
  /** Remounts the subtree that crashed */
  resetError: () => void;
};

export const AppErrorFallback = ({ resetError }: Props) => {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.background,
      }}
    >
      <EmptyState
        icon={faTriangleExclamation}
        message={t('common.somethingWentWrong')}
      />
      <TextButton accessibilityRole="button" onPress={resetError}>
        {t('common.retry')}
      </TextButton>
    </View>
  );
};
