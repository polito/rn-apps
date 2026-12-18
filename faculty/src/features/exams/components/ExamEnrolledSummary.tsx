import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { faChevronDown, faChevronUp } from '@fortawesome/free-solid-svg-icons';
import {
  Icon,
  Row,
  Text,
  Theme,
  useStylesheet,
  useTheme,
} from '@polito/lib/ui';

import { ExamStudentsSummary } from '../types/exams';

type Props = {
  summary: ExamStudentsSummary;
  enrolled: number;
  total?: number;
};

export const ExamEnrolledSummary = ({ summary, enrolled, total }: Props) => {
  const { t } = useTranslation();
  const { colors, fontSizes } = useTheme();
  const styles = useStylesheet(createStyles);
  const [expanded, setExpanded] = useState(true);

  const enrolledOfTotal =
    total === undefined ? String(enrolled) : `${enrolled}/${total}`;
  const rows = (
    ['firstAttendance', 'specialNeeds', 'attendanceDebt', 'graduating'] as const
  ).map(key => ({ key, value: summary[key] }));

  return (
    <View style={styles.container}>
      <Pressable
        onPress={() => setExpanded(prev => !prev)}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={`${t('examEnrolledStudentsScreen.total')} ${enrolledOfTotal}`}
        accessibilityHint={t(
          expanded
            ? 'examEnrolledStudentsScreen.collapseHint'
            : 'examEnrolledStudentsScreen.expandHint',
        )}
      >
        <Row align="center" justify="space-between">
          <Text weight="semibold">
            {t('examEnrolledStudentsScreen.total')}{' '}
            <Text weight="bold">{enrolledOfTotal}</Text>
          </Text>
          <Icon
            icon={expanded ? faChevronUp : faChevronDown}
            size={fontSizes.md}
            color={colors.prose}
          />
        </Row>
      </Pressable>
      {expanded &&
        rows.map(row => (
          <Row
            key={row.key}
            justify="space-between"
            style={styles.row}
            accessible
            accessibilityLabel={`${t(`examEnrolledStudentsScreen.summary.${row.key}`)}, ${row.value ?? t('examEnrolledStudentsScreen.notAvailable')}`}
          >
            <Text variant="secondaryText">
              {t(`examEnrolledStudentsScreen.summary.${row.key}`)}
            </Text>
            <Text weight="semibold">{row.value ?? '–'}</Text>
          </Row>
        ))}
    </View>
  );
};

const createStyles = ({ dark, palettes, spacing, shapes }: Theme) =>
  StyleSheet.create({
    container: {
      marginHorizontal: spacing[4],
      padding: spacing[3],
      borderRadius: shapes.lg,
      borderWidth: 1,
      borderColor: dark ? palettes.primary[700] : palettes.primary[200],
      backgroundColor: dark ? palettes.primary[900] : palettes.primary[50],
    },
    row: {
      marginTop: spacing[2],
    },
  });
