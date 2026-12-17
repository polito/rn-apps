import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Row, Text, Theme, useStylesheet } from '@polito/lib/ui';

import { ExamAttendanceStatus, ExamStudent } from '../types/exams';

type Props = {
  students: ExamStudent[];
  attendance: Record<string, ExamAttendanceStatus>;
};

export const ExamAttendanceCounters = ({ students, attendance }: Props) => {
  const { t } = useTranslation();
  const styles = useStylesheet(createStyles);
  const countOf = (status?: ExamAttendanceStatus) =>
    students.filter(student => attendance[student.id] === status).length;

  const counters = [
    { key: 'present', value: countOf('present'), style: styles.present },
    { key: 'absent', value: countOf('absent'), style: styles.absent },
    { key: 'withdrawn', value: countOf('withdrawn'), style: styles.withdrawn },
    { key: 'unmarked', value: countOf(undefined), style: styles.unmarked },
  ];

  return (
    <Row
      justify="space-around"
      style={styles.container}
      accessible
      accessibilityLiveRegion="polite"
      accessibilityLabel={counters
        .map(
          counter =>
            `${t(`examAttendanceScreen.counters.${counter.key}`)} ${counter.value}`,
        )
        .join(', ')}
    >
      {counters.map(counter => (
        <View key={counter.key} style={styles.counter}>
          <Text variant="secondaryText">
            {t(`examAttendanceScreen.counters.${counter.key}`)}
          </Text>
          <Text weight="bold" style={[styles.value, counter.style]}>
            {counter.value}
          </Text>
        </View>
      ))}
    </Row>
  );
};

const createStyles = ({
  colors,
  dark,
  fontSizes,
  palettes,
  shapes,
  spacing,
}: Theme) =>
  StyleSheet.create({
    container: {
      marginHorizontal: spacing[4],
      paddingVertical: spacing[2],
      borderRadius: shapes.lg,
      backgroundColor: colors.surface,
    },
    counter: {
      alignItems: 'center',
    },
    value: {
      fontSize: fontSizes.xl,
    },
    present: {
      color: dark ? palettes.success[400] : palettes.success[700],
    },
    absent: {
      color: dark ? palettes.danger[400] : palettes.danger[700],
    },
    withdrawn: {
      color: dark ? palettes.orange[400] : palettes.orange[700],
    },
    unmarked: {
      color: dark ? palettes.primary[300] : palettes.primary[600],
    },
  });
