import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Platform,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { faPlus } from '@fortawesome/free-solid-svg-icons';
import {
  IS_ANDROID,
  IS_IOS,
  useOfflineDisabled,
  useScreenTitle,
} from '@polito/lib/core';
import {
  ActivityIndicator,
  CtaButton,
  ErrorCard,
  OverviewList,
  RefreshControl,
  Text,
  Theme,
  useHideTabs,
  useStylesheet,
  useTheme,
} from '@polito/lib/ui';
import DateTimePicker, {
  DateTimePickerAndroid,
  DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { DateTime } from 'luxon';

import {
  useGetInterdepartmentalSpace,
  useGetInterdepartmentalSpaceTypes,
} from '../../../core/queries/departmentalSpacesHooks';
import { ProfileStackParamList } from '../../../screens/Servizi/ServiceNavigator';
import { CtaFade } from '../components/CtaFade';
import {
  DATE_SELECTOR_WEEKDAY_COUNT,
  DateSelector,
} from '../components/DateSelector';
import { TimelineEventCard } from '../components/TimelineEventCard';
import { useCurrentUserId } from '../hooks/useCurrentUserId';
import {
  isSelectableDay,
  toMonday,
  toSelectableDay,
} from '../utils/selectableDays';
import {
  layoutTimelineEventColumns,
  slotsToTimelineEvents,
} from '../utils/slotTimeline';
import {
  canCreateSpaceEvent,
  canManageSpaceEvent,
} from '../utils/spacePermissions';
import {
  COMPACT_EVENT_HEIGHT,
  EVENT_COLUMN_GAP,
  EVENT_LEFT,
  HOUR_HEIGHT,
  HOUR_MARKERS,
  HOUR_SLOTS,
  MINIMAL_EVENT_HEIGHT,
  TIMELINE_HEIGHT,
  formatTime,
  isStartMarker,
  toMinutes,
  topForMinutes,
} from '../utils/timelineGrid';

const DAYS_BEFORE = 14;
const DAYS_AFTER = 30;

export const FacilitySpaceTimelineScreen = () => {
  const { t } = useTranslation();
  const theme = useTheme();
  const { spacing } = theme;
  const styles = useStylesheet(createStyles);
  const { bottom } = useSafeAreaInsets();
  const [ctaFooterHeight, setCtaFooterHeight] = useState(0);
  const navigation =
    useNavigation<NativeStackNavigationProp<ProfileStackParamList>>();
  const route =
    useRoute<RouteProp<ProfileStackParamList, 'VistaCalendarioSpazio'>>();
  const currentUserId = useCurrentUserId();
  const spaceId = route.params.spaceId;
  const {
    data: space,
    isLoading,
    queries: spaceQueries,
  } = useGetInterdepartmentalSpace(spaceId);
  const { data: spaceTypes } = useGetInterdepartmentalSpaceTypes();
  const isOffline = useOfflineDisabled();
  const daysScrollRef = useRef<ScrollView>(null);
  const { width: windowWidth } = useWindowDimensions();

  useHideTabs(undefined, undefined, { hideOnIos: true });

  const typeLabels = useMemo(
    () =>
      Object.fromEntries((spaceTypes ?? []).map(item => [item.id, item.name])),
    [spaceTypes],
  );

  const today = useMemo(() => DateTime.now().startOf('day'), []);

  const initialDate = useMemo(() => toSelectableDay(today), [today]);

  // Full Mon–Fri weeks so each page is one calendar week.
  const days = useMemo(() => {
    const rangeStart = toMonday(today.minus({ days: DAYS_BEFORE }));
    const rangeEnd = toMonday(today.plus({ days: DAYS_AFTER })).plus({
      days: DATE_SELECTOR_WEEKDAY_COUNT - 1,
    });

    const result: DateTime[] = [];
    for (let day = rangeStart; day <= rangeEnd; day = day.plus({ days: 1 })) {
      if (isSelectableDay(day)) result.push(day);
    }
    return result;
  }, [today]);

  const [selectedDate, setSelectedDate] = useState(initialDate);

  const eventsForDay = useMemo(
    () =>
      slotsToTimelineEvents(space?.slotsOccupied ?? [], selectedDate, theme, {
        canManage: slot => canManageSpaceEvent(space, slot, currentUserId),
        typeLabels,
      }),
    [space, selectedDate, theme, typeLabels, currentUserId],
  );

  /** Opens the request details for an event the user may manage. */
  const openEventDetails = (eventId: string) => {
    navigation.navigate('RequestDetails', { spaceId, eventId });
  };

  const eventColumns = useMemo(
    () => layoutTimelineEventColumns(eventsForDay),
    [eventsForDay],
  );
  const [timelineWidth, setTimelineWidth] = useState(0);

  const scrollToDate = useCallback(
    (day: DateTime) => {
      const selectedIndex = days.findIndex(item => item.hasSame(day, 'day'));
      if (selectedIndex < 0) return;

      const weekIndex = Math.floor(selectedIndex / DATE_SELECTOR_WEEKDAY_COUNT);
      requestAnimationFrame(() => {
        daysScrollRef.current?.scrollTo({
          x: weekIndex * windowWidth,
          animated: false,
        });
      });
    },
    [days, windowWidth],
  );

  useScreenTitle(space?.name, false);

  // Also runs when the width changes, so rotating keeps the selected week.
  useLayoutEffect(() => {
    scrollToDate(selectedDate);
  }, [selectedDate, scrollToDate]);

  const [showDatePicker, setShowDatePicker] = useState(false);
  const firstDay = days[0];
  const lastDay = days[days.length - 1];

  const selectPickedDate = useCallback(
    (date: Date) => {
      let day = toSelectableDay(DateTime.fromJSDate(date).startOf('day'));
      if (day < firstDay) day = firstDay;
      if (day > lastDay) day = lastDay;
      setSelectedDate(day);
    },
    [firstDay, lastDay],
  );

  const openDatePicker = useCallback(() => {
    if (IS_ANDROID) {
      DateTimePickerAndroid.open({
        value: selectedDate.toJSDate(),
        mode: 'date',
        minimumDate: firstDay.toJSDate(),
        maximumDate: lastDay.toJSDate(),
        onChange: (event, date) => {
          if (event.type === 'set' && date) selectPickedDate(date);
        },
      });
      return;
    }
    setShowDatePicker(prev => !prev);
  }, [selectedDate, firstDay, lastDay, selectPickedDate]);

  const handleDateChange = (event: DateTimePickerEvent, date?: Date) => {
    if (event.type === 'set' && date) selectPickedDate(date);
  };

  return (
    <View style={styles.screen}>
      <View style={styles.headerDivider} />
      <View style={styles.daysContainer}>
        <DateSelector
          ref={daysScrollRef}
          days={days}
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
          onOpenCalendar={openDatePicker}
        />
      </View>
      {IS_IOS && showDatePicker && (
        <DateTimePicker
          value={selectedDate.toJSDate()}
          mode="date"
          display="spinner"
          themeVariant={theme.dark ? 'dark' : 'light'}
          minimumDate={firstDay.toJSDate()}
          maximumDate={lastDay.toJSDate()}
          onChange={handleDateChange}
          style={styles.datePicker}
        />
      )}

      {isLoading ? (
        <ActivityIndicator style={styles.loading} />
      ) : (
        <ScrollView
          style={styles.timelineScroll}
          contentContainerStyle={styles.timelineContent}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl queries={spaceQueries} manual />}
        >
          {space ? (
            <View
              style={[styles.timeline, { height: TIMELINE_HEIGHT }]}
              onLayout={event =>
                setTimelineWidth(event.nativeEvent.layout.width)
              }
            >
              {HOUR_SLOTS.map(slot => (
                <View
                  key={slot.key}
                  style={[styles.hourRow, { height: slot.height }]}
                >
                  <View style={styles.hourLabelSpacer} />
                  <View style={styles.hourFrame} />
                </View>
              ))}

              {HOUR_MARKERS.map(marker => {
                if (isStartMarker(marker)) return null;

                const top = topForMinutes(
                  toMinutes(marker.hour, marker.minute),
                );
                return (
                  <View
                    key={formatTime(marker.hour, marker.minute)}
                    style={[styles.hourMarker, { top: top - 8 }]}
                  >
                    <Text style={styles.hourLabel}>
                      {formatTime(marker.hour, marker.minute)}
                    </Text>
                    <View style={styles.hourLine} />
                  </View>
                );
              })}

              {eventsForDay.map(event => {
                const start = toMinutes(event.startHour, event.startMinute);
                const end = toMinutes(event.endHour, event.endMinute);
                const height = ((end - start) / 60) * HOUR_HEIGHT;
                const { column, columns } = eventColumns.get(event.id) ?? {
                  column: 0,
                  columns: 1,
                };
                const eventsWidth = timelineWidth - EVENT_LEFT - spacing[4];
                const columnWidth =
                  (eventsWidth - EVENT_COLUMN_GAP * (columns - 1)) / columns;
                const horizontalPosition =
                  timelineWidth > 0
                    ? {
                        left:
                          EVENT_LEFT +
                          column * (columnWidth + EVENT_COLUMN_GAP),
                        width: columnWidth,
                      }
                    : { left: EVENT_LEFT, right: spacing[4] };

                return (
                  <TimelineEventCard
                    key={event.id}
                    event={event}
                    position={{
                      ...horizontalPosition,
                      top: topForMinutes(start),
                      height,
                    }}
                    compact={height < COMPACT_EVENT_HEIGHT}
                    minimal={height < MINIMAL_EVENT_HEIGHT}
                    narrow={columns > 1}
                    numSeats={space?.numSeats}
                    onPress={
                      event.canManage
                        ? () => openEventDetails(event.id)
                        : undefined
                    }
                  />
                );
              })}
            </View>
          ) : spaceQueries.some(query => query.isError) ? (
            <ErrorCard text={t('common.somethingWentWrong')} />
          ) : (
            <OverviewList
              emptyStateText={t(
                isOffline ? 'common.cacheMiss' : 'common.notFound',
              )}
            />
          )}
        </ScrollView>
      )}

      {canCreateSpaceEvent(space) && (
        <>
          <CtaFade height={ctaFooterHeight + spacing[24]} />

          <View
            onLayout={event =>
              setCtaFooterHeight(event.nativeEvent.layout.height)
            }
          >
            <CtaButton
              title={t('bookingsScreen.newBooking')}
              icon={faPlus}
              action={() =>
                navigation.navigate('NuovaPrenotazioneSpazio', {
                  spaceId,
                  date: selectedDate.toISODate() ?? undefined,
                })
              }
              disabled={selectedDate < today}
              absolute={false}
              containerStyle={{ paddingBottom: bottom + spacing[4] }}
            />
          </View>
        </>
      )}
    </View>
  );
};

const createStyles = ({
  dark,
  colors,
  fontFamilies,
  fontSizes,
  fontWeights,
  spacing,
}: Theme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    datePicker: {
      alignSelf: 'center',
    },
    loading: {
      marginVertical: spacing[8],
    },
    headerDivider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: Platform.select({
        ios: colors.divider,
        android: dark ? colors.translucentSurface : colors.divider,
      }),
    },
    daysContainer: {
      flexGrow: 0,
      flexShrink: 0,
    },
    timelineScroll: {
      flex: 1,
    },
    timelineContent: {
      // Space for hour markers that sit on the hour boundaries,
      // plus extra room so the CTA fade doesn't cover the last slots.
      paddingTop: 8,
      paddingBottom: 8 + spacing[24],
    },
    timeline: {
      marginLeft: 0,
      marginRight: 0,
      position: 'relative',
      overflow: 'visible',
    },
    hourRow: {
      flexShrink: 0,
      alignSelf: 'stretch',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    hourLabelSpacer: {
      width: 36,
    },
    hourMarker: {
      position: 'absolute',
      left: 0,
      right: 0,
      height: 16,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    hourLabel: {
      width: 36,
      fontFamily: fontFamilies.body,
      fontSize: fontSizes['2xs'],
      fontWeight: fontWeights.normal,
      lineHeight: 16,
      textAlign: 'center',
      color: colors.title,
    },
    hourFrame: {
      flexGrow: 1,
      flexShrink: 0,
      flexBasis: 0,
      alignSelf: 'stretch',
      borderLeftWidth: 0.5,
      borderLeftColor: colors.divider,
    },
    hourLine: {
      flexGrow: 1,
      flexShrink: 1,
      flexBasis: 0,
      height: StyleSheet.hairlineWidth,
      backgroundColor: colors.divider,
    },
  });
