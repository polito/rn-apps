import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import {
  AccessibilityInfo,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import DatePicker from 'react-native-date-picker';

import {
  faCalendarDay,
  faEllipsisVertical,
} from '@fortawesome/free-solid-svg-icons';
import {
  APP_TIMEZONE,
  hideFromScreenReader,
  setTimeoutAccessibilityInfoHelper,
  useAnnounceLoading,
  useOfflineDisabled,
  usePreferencesContext,
} from '@polito/lib/core';
import {
  ActivityIndicator,
  Calendar,
  CalendarHeader,
  HOURS,
  HeaderAccessory,
  IconButton,
  StatefulMenuView,
  Tabs,
  Theme,
  WeekNum,
  useStylesheet,
  useTheme,
} from '@polito/lib/ui';
import { MenuComponentRef, NativeActionEvent } from '@react-native-menu/menu';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQueryClient } from '@tanstack/react-query';

import { AppPreferences } from '~/core/types/preferences.ts';

import { DateTime } from 'luxon';

import { AgendaStackParamList } from '../components/AgendaNavigator';
import { AgendaTypeFilter } from '../components/AgendaTypeFilter';
import { BookingCard } from '../components/BookingCard';
import { DeadlineCard } from '../components/DeadlineCard';
import { ExamCard } from '../components/ExamCard';
import { LectureCard } from '../components/LectureCard';
import { WeekFilter } from '../components/WeekFilter';
import { useProcessedLectures } from '../hooks/useProcessedLectures.ts';
import {
  getAgendaWeekQueryKey,
  useGetAgendaWeek,
} from '../queries/agendaHooks';
import { AgendaItem } from '../types/AgendaItem';
import { AgendaOption } from '../types/AgendaOption';

type Props = NativeStackScreenProps<AgendaStackParamList, 'AgendaWeek'>;

const END_REFRESH_ANNOUNCEMENT_DELAY = 700;

export const AgendaWeekScreen = ({ navigation, route }: Props) => {
  const styles = useStylesheet(createStyles);

  const queryClient = useQueryClient();

  const { updatePreference, agendaScreen, language, accessibility } =
    usePreferencesContext<AppPreferences>();

  const { t } = useTranslation();
  const { palettes, fontSizes } = useTheme();

  const { colors } = useTheme();

  const { params } = route;
  const date = params?.date
    ? DateTime.fromISO(params.date)
    : DateTime.now().setZone(APP_TIMEZONE);
  const todayDateTime = useMemo(() => DateTime.now().setZone(APP_TIMEZONE), []);

  const [currentWeek, setCurrentWeek] = useState<DateTime>(
    date
      ? date.setZone(APP_TIMEZONE).startOf('week')
      : DateTime.now().setZone(APP_TIMEZONE).startOf('week'),
  );

  const [selectedDate, setSelectedDate] = useState<DateTime>(
    date ?? DateTime.now().setZone(APP_TIMEZONE),
  );

  const [dataPickerIsOpened, setDataPickerIsOpened] = useState<boolean>(false);
  const optionsMenuRef = useRef<MenuComponentRef>(null);

  const {
    data: weekData,
    isFetching /* , fetchPreviousPage, fetchNextPage*/,
    refetch,
  } = useGetAgendaWeek(currentWeek);
  useAnnounceLoading(isFetching);

  const calendarData = useMemo(
    () => weekData?.data?.flatMap(week => week.items) ?? [],
    [weekData?.data],
  );

  useEffect(() => {
    if (!weekData?.data) return;
    if (calendarData.length === 0) {
      setTimeoutAccessibilityInfoHelper(t('agendaScreen.noEvents'), 500);
    } else {
      setTimeoutAccessibilityInfoHelper(
        [t('agendaScreen.totalEvents'), calendarData.length].join(', '),
        500,
      );
    }
  }, [calendarData, t, weekData?.data]);

  const calendarMax = useMemo(() => {
    return (
      calendarData.reduce((max, item) => {
        return item.start.weekday > max.start.weekday ? item : max;
      }, calendarData[0]) ?? null
    );
  }, [calendarData]);

  const filteredCalendarData = useProcessedLectures(calendarData);

  const weekLength = useMemo(() => {
    if (calendarMax && calendarMax.start.weekday > 5) {
      return calendarMax.start.weekday as WeekNum;
    }
    return 5;
  }, [calendarMax]);

  const getNextWeek = useCallback(() => {
    setCurrentWeek(w => {
      const nextWeek = w.plus({ days: 7 });
      if (nextWeek.startOf('week').equals(todayDateTime.startOf('week'))) {
        setSelectedDate(todayDateTime);
      } else {
        setSelectedDate(nextWeek);
      }
      return nextWeek;
    });
  }, [todayDateTime]);

  const getPrevWeek = useCallback(() => {
    setCurrentWeek(w => {
      const prevWeek = w.minus({ days: 7 });
      if (prevWeek.startOf('week').equals(todayDateTime.startOf('week'))) {
        setSelectedDate(todayDateTime);
      } else {
        setSelectedDate(prevWeek);
      }
      return prevWeek;
    });
  }, [todayDateTime]);

  const getSelectedWeek = useCallback((newDateJS: Date) => {
    setDataPickerIsOpened(false);
    const newDate = DateTime.fromJSDate(newDateJS, {
      zone: APP_TIMEZONE,
    });
    const selectedWeek = newDate.startOf('week');
    setCurrentWeek(selectedWeek);
    setSelectedDate(newDate);
  }, []);

  const [calendarHeight, setCalendarHeight] = useState<number | undefined>(
    undefined,
  );

  const screenOptions = useMemo<AgendaOption[]>(
    () => [
      {
        id: 'refresh',
        title: t('agendaScreen.refresh'),
      },
      {
        id: 'daily',
        title: t('agendaScreen.dailyLayout'),
      },
      {
        id: 'hide-event',
        title: t('agendaScreen.hideEvent'),
      },
    ],
    [t],
  );

  useLayoutEffect(() => {
    const switchToDaily = () => {
      updatePreference('agendaScreen', {
        ...agendaScreen,
        layout: 'daily',
      });
      navigation.replace('Agenda', {
        date: selectedDate.toISODate() ?? '',
      });
    };

    const navigateToHideEventScreen = () => {
      navigation.navigate('AgendaPreferences');
    };

    const onPressOption = ({ nativeEvent: { event } }: NativeActionEvent) => {
      switch (event) {
        case 'daily':
          switchToDaily();
          break;
        case 'refresh':
          refetch().then(() => {
            setTimeout(() => {
              AccessibilityInfo.announceForAccessibilityWithOptions(
                t('common.endRefresh'),
                { queue: true },
              );
            }, END_REFRESH_ANNOUNCEMENT_DELAY);
          });
          break;
        case 'hide-event':
          navigateToHideEventScreen();
          break;
      }
    };

    navigation.setOptions({
      headerRight: () => (
        <>
          <IconButton
            icon={faCalendarDay}
            color={palettes.primary[400]}
            size={fontSizes.lg}
            adjustSpacing="left"
            accessibilityLabel={t('agendaScreen.selectDate')}
            onPress={() => setDataPickerIsOpened(true)}
          />
          <StatefulMenuView
            ref={optionsMenuRef}
            actions={screenOptions}
            onPressAction={onPressOption}
            accessible
            accessibilityRole="button"
            accessibilityLabel={t('common.options')}
            accessibilityActions={[{ name: 'activate' }]}
            onAccessibilityAction={() => optionsMenuRef.current?.show()}
          >
            <IconButton
              {...hideFromScreenReader}
              icon={faEllipsisVertical}
              color={palettes.primary[400]}
              size={fontSizes.lg}
              adjustSpacing="right"
            />
          </StatefulMenuView>
        </>
      ),
    });
  }, [
    palettes.primary,
    fontSizes.lg,
    navigation,
    t,
    agendaScreen,
    selectedDate,
    refetch,
    screenOptions,
    updatePreference,
  ]);

  const isPrevMissing = useCallback(
    () =>
      queryClient.getQueryData(
        getAgendaWeekQueryKey(
          agendaScreen.filters,
          currentWeek.minus({ week: 1 }),
        ),
      ) === undefined,
    [agendaScreen.filters, currentWeek, queryClient],
  );

  const isNextMissing = useCallback(
    () =>
      queryClient.getQueryData(
        getAgendaWeekQueryKey(
          agendaScreen.filters,
          currentWeek.plus({ week: 1 }),
        ),
      ) === undefined,
    [agendaScreen.filters, currentWeek, queryClient],
  );

  const isPrevWeekDisabled = useOfflineDisabled(isPrevMissing);
  const isNextWeekDisabled = useOfflineDisabled(isNextMissing);

  return (
    <>
      <HeaderAccessory
        justify="space-between"
        style={[
          styles.headerContainer,
          accessibility?.fontSize && Number(accessibility?.fontSize) > 150
            ? { flexDirection: 'column' }
            : {},
        ]}
      >
        <Tabs contentContainerStyle={styles.tabs}>
          <AgendaTypeFilter />
        </Tabs>
        <WeekFilter
          current={currentWeek}
          getNext={getNextWeek}
          getPrev={getPrevWeek}
          isNextWeekDisabled={isNextWeekDisabled}
          isPrevWeekDisabled={isPrevWeekDisabled}
        />
      </HeaderAccessory>
      <DatePicker
        accessible
        modal
        locale={language}
        date={todayDateTime.toJSDate()}
        mode="date"
        open={dataPickerIsOpened}
        onConfirm={getSelectedWeek}
        onCancel={() => setDataPickerIsOpened(false)}
        title={t('agendaScreen.selectDate')}
        confirmText={t('common.confirm')}
        cancelText={t('common.cancel')}
      />
      <View
        style={styles.calendarContainer}
        onLayout={e => {
          const { height } = e.nativeEvent.layout;
          setCalendarHeight(height);
        }}
      >
        {!calendarHeight ||
          (isFetching && (
            <ActivityIndicator size="large" style={styles.loader} />
          ))}
        {calendarHeight && (
          <Calendar<AgendaItem>
            events={filteredCalendarData}
            headerContentStyle={styles.dayHeader}
            weekDayHeaderHighlightColor={colors.background}
            date={currentWeek}
            mode="custom"
            height={calendarHeight}
            hours={HOURS}
            locale={language}
            startHour={8}
            swipeEnabled={false}
            renderHeader={props => (
              <CalendarHeader {...props} cellHeight={-1} />
            )}
            renderEvent={(item: AgendaItem, touchableOpacityProps, key) => {
              const formattedProps = {
                ...touchableOpacityProps,
                disabled: false,
              };
              const placeName =
                item.type === 'lecture'
                  ? item.place?.name
                  : item.type === 'exam'
                    ? item.places.map(place => place.name).join(', ')
                    : undefined;
              return (
                <TouchableOpacity
                  key={key}
                  {...formattedProps}
                  style={[touchableOpacityProps.style, styles.event]}
                  accessibilityRole="button"
                  accessibilityLabel={[
                    touchableOpacityProps.accessibilityLabel,
                    placeName &&
                      t('agendaScreen.room', { roomName: placeName }),
                  ]
                    .filter(Boolean)
                    .join(', ')}
                >
                  {item.type === 'booking' && (
                    <BookingCard key={item.key} item={item} compact={true} />
                  )}
                  {item.type === 'deadline' && (
                    <DeadlineCard key={item.key} item={item} compact={true} />
                  )}
                  {item.type === 'exam' && (
                    <ExamCard key={item.key} item={item} compact={true} />
                  )}
                  {item.type === 'lecture' && (
                    <LectureCard key={item.key} item={item} compact={true} />
                  )}
                </TouchableOpacity>
              );
            }}
            weekStartsOn={1}
            weekEndsOn={weekLength}
            isEventOrderingEnabled={false}
            overlapOffset={10000}
          />
        )}
      </View>
    </>
  );
};

const createStyles = ({ spacing }: Theme) =>
  StyleSheet.create({
    tabs: {
      alignItems: 'center',
    },
    headerContainer: {
      paddingVertical: spacing[2],
      paddingLeft: spacing[4],
    },
    container: {
      display: 'flex',
      flexDirection: 'row',
      gap: spacing[2],
    },
    calendarContainer: {
      height: '100%',
      width: '100%',
    },
    dayHeader: {
      display: 'flex',
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
    },
    event: {
      backgroundColor: undefined,
      shadowColor: undefined,
      shadowOffset: undefined,
      shadowOpacity: undefined,
      shadowRadius: undefined,
      elevation: undefined,
    },
    loader: {
      position: 'absolute',
      top: 0,
      left: 0,
      bottom: 0,
      right: 0,
    },
  });
