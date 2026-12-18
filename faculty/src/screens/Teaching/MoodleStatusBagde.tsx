import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import {
  faChevronRight,
  faGraduationCap,
} from '@fortawesome/free-solid-svg-icons';
import { Icon, Text, Theme, useStylesheet, useTheme } from '@polito/lib/ui';

const MANGO_BACKGROUND = '#FFF2C5';
const MANGO_BORDER = '#FFCF48';
const MANGO_FOREGROUND = '#B94B04';

export const MoodleStatusBadge = () => {
  const { t } = useTranslation();
  const { fontSizes } = useTheme();
  const styles = useStylesheet(createStyles);

  return (
    <View
      style={styles.container}
      accessible
      accessibilityLabel={t('common.moodle')}
    >
      <Icon
        icon={faGraduationCap}
        size={fontSizes.sm}
        color={MANGO_FOREGROUND}
      />
      <Text style={styles.label}>{t('common.moodle')}</Text>
      <View style={styles.chevron}>
        <Icon
          icon={faChevronRight}
          size={fontSizes['2xs']}
          color={MANGO_FOREGROUND}
        />
      </View>
    </View>
  );
};

const createStyles = ({ fontSizes, spacing }: Theme) =>
  StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing[1.5],
      minHeight: 40,
      minWidth: 80,
      paddingHorizontal: spacing[2],
      paddingVertical: spacing[0.5],
      borderRadius: 6,
      borderWidth: 1,
      borderColor: MANGO_BORDER,
      backgroundColor: MANGO_BACKGROUND,
    },
    label: {
      fontFamily: 'Montserrat-SemiBold',
      fontSize: fontSizes.xs,
      lineHeight: 16,
      color: MANGO_FOREGROUND,
    },
    chevron: {
      paddingLeft: spacing[2],
    },
  });
