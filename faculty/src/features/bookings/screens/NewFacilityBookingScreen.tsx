import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  faCalendar,
  faCheck,
  faClock,
  faEye,
  faGrip,
  faRotate,
  faTimes,
} from '@fortawesome/free-solid-svg-icons';
import { APP_TIMEZONE, IS_ANDROID, useScreenTitle } from '@polito/lib/core';
import {
  CtaButton,
  Icon,
  IconButton,
  InfoMessage,
  OverviewList,
  Section,
  SectionHeader,
  SwitchListItem,
  Text,
  TextButton,
  Theme,
  faSeat,
  useHideTabs,
  useStylesheet,
  useTheme,
} from '@polito/lib/ui';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { DateTime } from 'luxon';

import {
  toRecurrenceDay,
  useCreateSpaceEvent,
  useCreateSpaceRecurrence,
  useGetInterdepartmentalSpace,
  useGetInterdepartmentalSpaceTypes,
  useUpdateSpaceEvent,
  useUpdateSpaceRecurrence,
} from '../../../core/queries/departmentalSpacesHooks';
import { ProfileStackParamList } from '../../../screens/Servizi/ServiceNavigator';
import { CtaFade } from '../components/CtaFade';
import { DateTimeFieldRow } from '../components/DateTimeFieldRow';
import { InlineDateTimePicker } from '../components/InlineDateTimePicker';
import { LimitedTextArea } from '../components/LimitedTextArea';
import {
  RecurrenceDaysSelector,
  WEEK_DAYS,
} from '../components/RecurrenceDaysSelector';
import { RequesterSection } from '../components/RequesterSection';
import { SelectMenuField } from '../components/SelectMenuField';
import { useCurrentUserId } from '../hooks/useCurrentUserId';
import { useDateTimePickers } from '../hooks/useDateTimePickers';
import { DayOfWeek } from '../types/interdepartmentalSpaces';
import {
  buildTime,
  countWeekdays,
  ensureEndAfterStart,
  formatApiDate,
  formatApiTime,
  formatShortDate,
  formatTime,
  inAppZone,
  toUtcDateTime,
} from '../utils/bookingDates';
import {
  canCreateSpaceEvent,
  canManageSpaceEvent,
} from '../utils/spacePermissions';
import { stripIdPrefix } from '../utils/userId';

const DESCRIPTION_MAX_LENGTH = 30;
const NOTE_MAX_LENGTH = 30;

export const NewFacilityBookingScreen = () => {
  const { t } = useTranslation();
  const { colors, palettes, spacing } = useTheme();
  const styles = useStylesheet(createStyles);
  const { bottom } = useSafeAreaInsets();
  const navigation =
    useNavigation<NativeStackNavigationProp<ProfileStackParamList>>();
  /** Set once this screen navigates away, so the refetch after a save does not go back twice. */
  const isLeavingRef = useRef(false);
  const leave = () => {
    if (isLeavingRef.current) return;
    isLeavingRef.current = true;
    navigation.goBack();
  };
  const route =
    useRoute<RouteProp<ProfileStackParamList, 'NuovaPrenotazioneSpazio'>>();
  const spaceId = route.params.spaceId;
  const eventId = route.params.eventId;
  const initialDateParam = route.params.date;
  const currentUserId = useCurrentUserId();
  const { data: space } = useGetInterdepartmentalSpace(spaceId);
  const { data: spaceTypes } = useGetInterdepartmentalSpaceTypes();
  const createSpaceEvent = useCreateSpaceEvent(spaceId);
  const updateSpaceEvent = useUpdateSpaceEvent(spaceId);
  const createSpaceRecurrence = useCreateSpaceRecurrence(spaceId);
  const updateSpaceRecurrence = useUpdateSpaceRecurrence(spaceId);
  const editingSlot = space?.slotsOccupied.find(slot => slot.id === eventId);
  const isEditing = !!editingSlot;
  // A series update cannot change dates, times, days, space or seats.
  const isSeriesEdit =
    route.params.editScope === 'series' && !!editingSlot?.recurrenceId;
  const canEdit = !space
    ? true
    : editingSlot
      ? canManageSpaceEvent(space, editingSlot, currentUserId)
      : !eventId && canCreateSpaceEvent(space);
  const availableSeats = space?.numSeats ?? 10;

  useHideTabs();

  const eventTypes = useMemo(
    () =>
      (spaceTypes ?? []).map(item => ({
        id: item.id,
        title: item.name,
      })),
    [spaceTypes],
  );

  useEffect(() => {
    if (isLeavingRef.current) return;
    if (eventId && !canEdit) {
      isLeavingRef.current = true;
      navigation.goBack();
    }
  }, [eventId, canEdit, navigation]);

  const seatOptions = useMemo(
    () =>
      Array.from({ length: availableSeats }, (_, index) => {
        const count = index + 1;
        return {
          id: String(count),
          title: t('bookingsScreen.availableSeats', { count }),
        };
      }),
    [availableSeats, t],
  );

  // The day is chosen on the timeline screen; this screen only picks times.
  const [selectedDate, setSelectedDate] = useState(() => {
    if (editingSlot) return new Date(editingSlot.startAt);
    if (initialDateParam)
      return DateTime.fromISO(initialDateParam, {
        zone: APP_TIMEZONE,
      }).toJSDate();
    return new Date();
  });
  const [startTime, setStartTime] = useState(() =>
    editingSlot ? new Date(editingSlot.startAt) : buildTime(11, 30),
  );
  const [endTime, setEndTime] = useState(() =>
    editingSlot ? new Date(editingSlot.endAt) : buildTime(12, 30),
  );
  const pickers = useDateTimePickers<
    'startTime' | 'endTime' | 'startDate' | 'endDate'
  >();
  const [endDate, setEndDate] = useState(() => selectedDate);
  const [recurrenceDays, setRecurrenceDays] = useState<DayOfWeek[]>(() => [
    WEEK_DAYS[inAppZone(selectedDate).weekday - 1],
  ]);
  // Empty until the space has loaded; filled in by the effect below.
  const [seats, setSeats] = useState(() =>
    space ? String(space.numSeats) : '',
  );
  const [eventTypeId, setEventTypeId] = useState(() => {
    if (!editingSlot?.type) return eventTypes[0]?.id ?? '';
    return (
      eventTypes.find(item => item.id === editingSlot.type)?.id ??
      eventTypes[0]?.id ??
      ''
    );
  });
  const [recurringEvent, setRecurringEvent] = useState(false);
  const [visibleToOthers, setVisibleToOthers] = useState(true);
  const [description, setDescription] = useState(
    () => editingSlot?.description ?? '',
  );
  const [note, setNote] = useState(() => editingSlot?.note ?? '');
  const [ctaFooterHeight, setCtaFooterHeight] = useState(0);
  const [requesterSurname, setRequesterSurname] = useState('');
  const [requesterStudentId, setRequesterStudentId] = useState('');
  const [requesterEmail, setRequesterEmail] = useState('');

  useEffect(() => {
    if (!editingSlot) return;
    setSelectedDate(new Date(editingSlot.startAt));
    setStartTime(new Date(editingSlot.startAt));
    setEndTime(new Date(editingSlot.endAt));
    setDescription(editingSlot.description);
    setNote(editingSlot.note);
    setEventTypeId(
      eventTypes.find(item => item.id === editingSlot.type)?.id ??
        eventTypes[0]?.id ??
        '',
    );
    setVisibleToOthers(editingSlot.isPubliclyVisible);
    if (editingSlot.seatsToAllocate != null) {
      setSeats(String(editingSlot.seatsToAllocate));
    }
  }, [editingSlot, eventTypes]);

  // The space may load after the screen opens: default to all of its seats.
  useEffect(() => {
    if (!space) return;
    setSeats(prev => (prev === '' ? String(space.numSeats) : prev));
  }, [space]);

  // Types load after the screen opens: pick the first one for a new booking.
  useEffect(() => {
    if (!eventTypeId && eventTypes[0]) setEventTypeId(eventTypes[0].id);
  }, [eventTypeId, eventTypes]);

  const iconColor = colors.secondaryText;

  const isDescriptionEmpty = !description.trim();

  const numberOfEvents = useMemo(
    () =>
      countWeekdays(
        selectedDate,
        endDate,
        recurrenceDays.map(day => WEEK_DAYS.indexOf(day) + 1),
      ),
    [selectedDate, endDate, recurrenceDays],
  );

  // A series with no selected day in its range would create nothing.
  // Seats and event type stay empty until the space and types have loaded.
  const isSubmitDisabled =
    isDescriptionEmpty ||
    seats === '' ||
    eventTypeId === '' ||
    (recurringEvent && numberOfEvents === 0);

  const startsInThePast = () => {
    if (isEditing) return false;
    const startDay = WEEK_DAYS[inAppZone(selectedDate).weekday - 1];
    // A series may start today without having an event today.
    if (recurringEvent && !recurrenceDays.includes(startDay)) return false;
    return new Date(toUtcDateTime(selectedDate, startTime)) < new Date();
  };

  const handleConfirmBooking = async () => {
    if (startsInThePast()) {
      Alert.alert(
        t('bookingsScreen.pastStartTitle'),
        t('bookingsScreen.pastStartMessage'),
      );
      return;
    }

    const requestedById = editingSlot
      ? stripIdPrefix(editingSlot.requestedBy?.id ?? '') || currentUserId
      : stripIdPrefix(requesterStudentId) || currentUserId;
    const fields = {
      requestedById,
      typeId: Number(eventTypeId),
      eventDescription: description.trim(),
      notes: note.trim(),
      isPubliclyVisible: visibleToOthers,
    };
    const singleEvent = {
      ...fields,
      spaceId,
      startsAt: toUtcDateTime(selectedDate, startTime),
      endsAt: toUtcDateTime(selectedDate, endTime),
      seatsToAllocate: Number(seats),
    };

    try {
      if (editingSlot && eventId) {
        if (isSeriesEdit && editingSlot.recurrenceId) {
          await updateSpaceRecurrence.mutateAsync({
            recurrenceId: editingSlot.recurrenceId,
            request: fields,
          });
        } else {
          await updateSpaceEvent.mutateAsync({
            eventId,
            request: singleEvent,
          });
        }

        leave();
        return;
      }

      if (recurringEvent) {
        const result = await createSpaceRecurrence.mutateAsync({
          ...fields,
          spaceId,
          fromDate: formatApiDate(selectedDate),
          toDate: formatApiDate(endDate),
          startsAt: formatApiTime(startTime),
          endsAt: formatApiTime(endTime),
          seatsToAllocate: Number(seats),
          recurrenceDays: recurrenceDays.map(day =>
            toRecurrenceDay(WEEK_DAYS.indexOf(day) + 1),
          ),
        });
        if (result.failed_dates.length > 0) {
          Alert.alert(
            t('bookingsScreen.recurrencePartialTitle'),
            t('bookingsScreen.recurrencePartialMessage', {
              dates: result.failed_dates
                .map(date => DateTime.fromISO(date).toFormat('dd/MM/yyyy'))
                .join(', '),
            }),
          );
        }
      } else {
        await createSpaceEvent.mutateAsync(singleEvent);
      }

      leave();
    } catch {
      // Stay on the form: the global API error handler shows the error.
    }
  };

  const pickStartTime = (date: Date) => {
    setStartTime(date);
    setEndTime(prev => ensureEndAfterStart(date, prev));
  };

  const pickEndTime = (date: Date) => {
    setEndTime(ensureEndAfterStart(startTime, date));
  };

  const pickStartDate = (date: Date) => {
    setSelectedDate(date);
    if (endDate < date) setEndDate(date);
  };

  const pickEndDate = (date: Date) => {
    setEndDate(date < selectedDate ? selectedDate : date);
  };

  const startTimePicker = {
    mode: 'time',
    value: startTime,
    onPick: pickStartTime,
  } as const;
  const endTimePicker = {
    mode: 'time',
    value: endTime,
    onPick: pickEndTime,
  } as const;
  const startDatePicker = {
    mode: 'date',
    value: selectedDate,
    onPick: pickStartDate,
    // Only new bookings show this picker: they cannot start in the past.
    minimumDate: buildTime(0, 0),
  } as const;
  const endDatePicker = {
    mode: 'date',
    value: endDate,
    onPick: pickEndDate,
    minimumDate: selectedDate,
  } as const;

  // When editing, the header names the event, e.g. "Meeting 11:30 - 12:30".
  const editHeaderTitle = useMemo(() => {
    if (!editingSlot) return undefined;
    const typeLabel =
      eventTypes.find(item => item.id === editingSlot.type)?.title ??
      editingSlot.type;
    const start = formatTime(new Date(editingSlot.startAt));
    const end = formatTime(new Date(editingSlot.endAt));
    return `${typeLabel} ${start} - ${end}`;
  }, [editingSlot, eventTypes]);

  useScreenTitle(editHeaderTitle, false);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerLeft: () =>
        IS_ANDROID ? (
          <IconButton
            icon={faTimes}
            size={22}
            color={palettes.primary[400]}
            accessibilityLabel={t('common.close')}
            onPress={() => navigation.goBack()}
            adjustSpacing="left"
          />
        ) : (
          <TextButton
            accessibilityRole="button"
            accessibilityLabel={t('common.close')}
            onPress={() => navigation.goBack()}
            style={styles.closeButton}
          >
            {t('common.close')}
          </TextButton>
        ),
    });
  }, [navigation, t, palettes.primary, styles.closeButton]);

  if (eventId && !canEdit) {
    return null;
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.scroll}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {!isSeriesEdit && (
          <>
            <DateTimeFieldRow
              fields={[
                {
                  icon: faClock,
                  label: t('bookingsScreen.timeStart'),
                  value: formatTime(startTime),
                  onPress: () => pickers.open('startTime', startTimePicker),
                },
                {
                  icon: faClock,
                  label: t('bookingsScreen.timeEnd'),
                  value: formatTime(endTime),
                  onPress: () => pickers.open('endTime', endTimePicker),
                },
              ]}
            />

            {pickers.active === 'startTime' && (
              <InlineDateTimePicker {...startTimePicker} />
            )}

            {pickers.active === 'endTime' && (
              <InlineDateTimePicker {...endTimePicker} />
            )}
          </>
        )}

        <LimitedTextArea
          label={t('other.description')}
          value={description}
          onChange={setDescription}
          maxLength={DESCRIPTION_MAX_LENGTH}
          placeholder={t('other.writeSomething')}
        />

        <RequesterSection
          requester={
            editingSlot
              ? {
                  name: editingSlot.personName,
                  id: editingSlot.requestedBy?.id,
                }
              : undefined
          }
          surname={requesterSurname}
          onSurnameChange={setRequesterSurname}
          username={requesterStudentId}
          onUsernameChange={setRequesterStudentId}
          email={requesterEmail}
          onEmailChange={setRequesterEmail}
        />

        <Section style={styles.section}>
          <SectionHeader
            title={t('other.characteristics')}
            titleStyle={styles.sectionTitle}
            ellipsizeTitle={false}
            separator={false}
          />
          <OverviewList indented dividers style={styles.list}>
            <SelectMenuField
              icon={faGrip}
              title={t('bookingsScreen.typeOfEvent')}
              value={eventTypeId}
              options={eventTypes}
              onSelect={setEventTypeId}
              iconSize={28}
            />
            {!isSeriesEdit && (
              <SelectMenuField
                icon={faSeat}
                title={t('bookingsScreen.specifySeats')}
                value={seats}
                options={seatOptions}
                onSelect={setSeats}
                iconSize={28}
                subtitle={t('bookingsScreen.availableSeatsOf', {
                  selected: seats,
                  total: availableSeats,
                })}
                trailingValue={seats}
              />
            )}
            {[
              <SwitchListItem
                key="visibleToOthers"
                leadingItem={<Icon icon={faEye} size={24} color={iconColor} />}
                title={t('bookingsScreen.visibleToOthers')}
                subtitle={t('bookingsScreen.visibleToOthersSubtitle')}
                subtitleStyle={styles.listSubtitle}
                titleStyle={styles.listTitle}
                containerStyle={styles.listItem}
                value={visibleToOthers}
                onChange={setVisibleToOthers}
              />,
              ...(isEditing
                ? []
                : [
                    <SwitchListItem
                      key="recurringEvent"
                      leadingItem={
                        <Icon icon={faRotate} size={24} color={iconColor} />
                      }
                      title={t('bookingsScreen.recurringEvent')}
                      titleStyle={styles.listTitle}
                      containerStyle={styles.listItem}
                      value={recurringEvent}
                      onChange={value => {
                        setRecurringEvent(value);
                        if (!value) pickers.close();
                      }}
                    />,
                  ]),
            ]}
          </OverviewList>
        </Section>

        {!isEditing && recurringEvent && (
          <>
            <DateTimeFieldRow
              fields={[
                {
                  icon: faCalendar,
                  label: t('other.startDate'),
                  value: formatShortDate(selectedDate),
                  onPress: () => pickers.open('startDate', startDatePicker),
                },
                {
                  icon: faCalendar,
                  label: t('other.endDate'),
                  value: formatShortDate(endDate),
                  onPress: () => pickers.open('endDate', endDatePicker),
                },
              ]}
            />

            {pickers.active === 'startDate' && (
              <InlineDateTimePicker {...startDatePicker} />
            )}

            {pickers.active === 'endDate' && (
              <InlineDateTimePicker {...endDatePicker} />
            )}

            <RecurrenceDaysSelector
              value={recurrenceDays}
              onChange={setRecurrenceDays}
            />
          </>
        )}

        <View style={styles.noteSection}>
          <LimitedTextArea
            label={t('bookingsScreen.note')}
            value={note}
            onChange={setNote}
            maxLength={NOTE_MAX_LENGTH}
            placeholder={t('other.writeSomething')}
            helperText={t('bookingsScreen.notePrivateHint')}
          />
        </View>
      </ScrollView>

      <CtaFade height={ctaFooterHeight + spacing[24]} />

      <View
        onLayout={event => setCtaFooterHeight(event.nativeEvent.layout.height)}
      >
        {!isEditing && (
          <InfoMessage
            style={styles.infoMessage}
            iconColor={colors.infoMessageText}
          >
            <Text style={styles.infoMessageText}>
              {t('bookingsScreen.numberOfEvents')}{' '}
              <Text style={styles.infoMessageValue}>{numberOfEvents}</Text>
            </Text>
          </InfoMessage>
        )}

        <CtaButton
          title={
            isEditing ? t('bookingsScreen.saveAndExit') : t('common.confirm')
          }
          icon={isEditing ? faCheck : undefined}
          action={handleConfirmBooking}
          disabled={isSubmitDisabled}
          absolute={false}
          containerStyle={{ paddingBottom: bottom + spacing[4] }}
        />
      </View>
    </View>
  );
};

const createStyles = ({
  colors,
  fontFamilies,
  fontSizes,
  fontWeights,
  spacing,
}: Theme) =>
  StyleSheet.create({
    closeButton: {
      marginLeft: -spacing[2],
      paddingVertical: spacing[1],
    },
    screen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    scroll: {
      flex: 1,
    },
    infoMessage: {
      marginHorizontal: spacing[4],
      marginTop: spacing[2],
      marginBottom: spacing[2],
      borderRadius: 12,
      borderColor: colors.infoMessageBorder,
      backgroundColor: colors.infoMessageBackground,
    },
    infoMessageText: {
      fontFamily: fontFamilies.body,
      fontSize: fontSizes.sm,
      fontWeight: fontWeights.medium,
      lineHeight: fontSizes.sm * 1.5,
      color: colors.infoMessageText,
    },
    infoMessageValue: {
      fontWeight: fontWeights.semibold,
    },
    noteSection: {
      marginTop: spacing[4],
    },
    scrollContent: {
      paddingTop: spacing[3],
      // Extra room so the CTA fade doesn't cover the last field.
      paddingBottom: spacing[6] + spacing[24],
      gap: spacing[3],
    },
    section: {
      marginBottom: 0,
    },
    list: {
      elevation: 0,
    },
    sectionTitle: {
      fontFamily: fontFamilies.heading,
      fontSize: fontSizes.md,
      fontWeight: fontWeights.bold,
      lineHeight: 20,
      color: colors.heading,
    },
    listItem: {
      minHeight: 52,
      paddingVertical: spacing[1],
    },
    listTitle: {
      fontFamily: fontFamilies.body,
      fontSize: fontSizes.sm,
      fontWeight: fontWeights.semibold,
      lineHeight: 20,
      color: colors.title,
    },
    listSubtitle: {
      fontFamily: fontFamilies.body,
      fontSize: fontSizes.xs,
      fontWeight: fontWeights.normal,
      lineHeight: 16,
      color: colors.prose,
    },
  });
