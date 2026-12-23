import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet } from 'react-native';

import { Col, Row, Text, Theme, useStylesheet } from '@polito/lib/ui';

import { DateTime, WeekdayNumbers } from 'luxon';

import { DayOfWeek } from '../types/interdepartmentalSpaces';

/** Mon–Sun, matching Luxon weekday numbers 1–7. */
export const WEEK_DAYS: DayOfWeek[] = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
];

const CHIP_SIZE = 44;

interface Props {
  value: DayOfWeek[];
  onChange: (days: DayOfWeek[]) => void;
}

export const RecurrenceDaysSelector = ({ value, onChange }: Props) => {
  const { t, i18n } = useTranslation();
  const styles = useStylesheet(createStyles);

  const toggle = (day: DayOfWeek) =>
    onChange(
      value.includes(day)
        ? value.filter(item => item !== day)
        : WEEK_DAYS.filter(item => item === day || value.includes(item)),
    );

  return (
    <Col gap={3} ph={4}>
      <Text style={styles.title}>{t('bookingsScreen.recurrenceDays')}</Text>
      <Row align="center" justify="space-between">
        {WEEK_DAYS.map((day, index) => {
          const selected = value.includes(day);
          const weekday = DateTime.fromObject({
            weekday: (index + 1) as WeekdayNumbers,
          }).setLocale(i18n.language);
          return (
            <Pressable
              key={day}
              accessibilityRole="checkbox"
              accessibilityLabel={weekday.toFormat('EEEE')}
              accessibilityState={{ checked: selected }}
              onPress={() => toggle(day)}
              style={[styles.chip, selected && styles.chipSelected]}
            >
              <Text
                style={[styles.label, selected && styles.labelSelected]}
                numberOfLines={1}
              >
                {weekday.toFormat('EEE')}
              </Text>
            </Pressable>
          );
        })}
      </Row>
    </Col>
  );
};

const createStyles = ({
  dark,
  colors,
  palettes,
  fontFamilies,
  fontSizes,
  fontWeights,
  shapes,
}: Theme) =>
  StyleSheet.create({
    title: {
      fontFamily: fontFamilies.body,
      fontSize: fontSizes.md,
      fontWeight: fontWeights.semibold,
      lineHeight: 24,
      color: colors.heading,
    },
    chip: {
      width: CHIP_SIZE,
      height: CHIP_SIZE,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: shapes.lg,
      borderWidth: 1,
      borderColor: dark ? colors.divider : palettes.gray[200],
      backgroundColor: colors.surface,
    },
    chipSelected: {
      backgroundColor: dark ? colors.surface : palettes.lightBlue[100],
      borderColor: palettes.lightBlue[300],
    },
    label: {
      fontFamily: fontFamilies.body,
      fontSize: fontSizes.xs,
      fontWeight: fontWeights.medium,
      lineHeight: 15,
      letterSpacing: -0.5,
      textAlign: 'center',
      textTransform: 'uppercase',
      color: colors.secondaryText,
    },
    labelSelected: {
      fontWeight: fontWeights.bold,
      color: dark ? colors.title : palettes.navy[500],
    },
  });
