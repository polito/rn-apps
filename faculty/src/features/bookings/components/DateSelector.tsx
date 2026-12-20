import { forwardRef, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';

import { faCalendar } from '@fortawesome/free-regular-svg-icons';
import {
  IconButton,
  Text,
  Theme,
  useStylesheet,
  useTheme,
} from '@polito/lib/ui';

import { DateTime } from 'luxon';

const DATE_SELECTOR_CHIP_SIZE = 48;
/** Selectable days: Mon–Fri. The sixth slot of each week is the calendar button. */
export const DATE_SELECTOR_WEEKDAY_COUNT = 5;

interface Props {
  days: DateTime[];
  selectedDate: DateTime;
  onSelectDate: (date: DateTime) => void;
  onOpenCalendar?: () => void;
}

const chunkWeeks = (days: DateTime[]) => {
  const weeks: DateTime[][] = [];
  for (let i = 0; i < days.length; i += DATE_SELECTOR_WEEKDAY_COUNT) {
    weeks.push(days.slice(i, i + DATE_SELECTOR_WEEKDAY_COUNT));
  }
  return weeks;
};

export const DateSelector = forwardRef<ScrollView, Props>(
  ({ days, selectedDate, onSelectDate, onOpenCalendar }, ref) => {
    const { t, i18n } = useTranslation();
    const { dark, colors, palettes, fontSizes } = useTheme();
    const styles = useStylesheet(createStyles);
    const { width: windowWidth } = useWindowDimensions();

    const weeks = useMemo(() => chunkWeeks(days), [days]);

    return (
      <ScrollView
        ref={ref}
        horizontal
        scrollEnabled={false}
        showsHorizontalScrollIndicator={false}
        style={styles.scroll}
      >
        {weeks.map(week => (
          <View
            key={week[0]?.toISODate() ?? 'week'}
            style={[styles.weekPage, { width: windowWidth }]}
          >
            {week.map(day => {
              const selected = day.hasSame(selectedDate, 'day');
              const localizedDay = day.setLocale(i18n.language);
              return (
                <Pressable
                  key={day.toISODate()}
                  accessibilityRole="button"
                  accessibilityLabel={localizedDay.toLocaleString(
                    DateTime.DATE_HUGE,
                  )}
                  accessibilityState={{ selected }}
                  onPress={() => onSelectDate(day)}
                  style={[styles.chip, selected && styles.chipSelected]}
                >
                  <Text
                    style={[styles.weekday, selected && styles.weekdaySelected]}
                    numberOfLines={1}
                  >
                    {localizedDay.toFormat('EEE')}
                  </Text>
                  <Text
                    style={[styles.number, selected && styles.numberSelected]}
                    numberOfLines={1}
                  >
                    {day.toFormat('d')}
                  </Text>
                </Pressable>
              );
            })}
            {onOpenCalendar && (
              <IconButton
                accessibilityRole="button"
                accessibilityLabel={t('other.selectDate')}
                icon={faCalendar}
                size={fontSizes['2xl']}
                color={dark ? colors.title : palettes.gray[700]}
                noPadding
                onPress={onOpenCalendar}
                style={styles.chip}
              />
            )}
          </View>
        ))}
      </ScrollView>
    );
  },
);

DateSelector.displayName = 'DateSelector';

const createStyles = ({
  dark,
  colors,
  palettes,
  fontFamilies,
  fontSizes,
  fontWeights,
  shapes,
  spacing,
}: Theme) =>
  StyleSheet.create({
    scroll: {
      flexGrow: 0,
    },
    weekPage: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingTop: spacing[5],
      paddingBottom: spacing[3],
      paddingHorizontal: spacing[5],
    },
    chip: {
      width: DATE_SELECTOR_CHIP_SIZE,
      height: DATE_SELECTOR_CHIP_SIZE,
      paddingVertical: spacing[1.5],
      paddingHorizontal: spacing[2],
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      borderRadius: shapes.lg,
      borderWidth: 1,
      borderColor: dark ? colors.divider : palettes.gray[200],
      backgroundColor: colors.surface,
    },
    chipSelected: {
      backgroundColor: dark ? colors.surface : palettes.lightBlue[100],
      borderColor: palettes.lightBlue[300],
    },
    weekday: {
      fontFamily: fontFamilies.title,
      fontSize: fontSizes['2xs'],
      fontWeight: fontWeights.medium,
      lineHeight: 15,
      letterSpacing: -0.5,
      textAlign: 'center',
      textTransform: 'uppercase',
      color: colors.secondaryText,
      marginTop: spacing[0.5],
    },
    weekdaySelected: {
      fontFamily: fontFamilies.heading,
      fontWeight: fontWeights.semibold,
      color: dark ? colors.title : palettes.navy[500],
    },
    number: {
      fontFamily: fontFamilies.title,
      fontSize: fontSizes.lg,
      fontWeight: fontWeights.medium,
      textAlign: 'center',
      color: colors.title,
    },
    numberSelected: {
      fontFamily: fontFamilies.heading,
      fontWeight: fontWeights.semibold,
      color: dark ? colors.title : palettes.navy[500],
    },
  });
