import { useEffect, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  faGrip,
  faPen,
  faRotate,
  faTrash,
} from '@fortawesome/free-solid-svg-icons';
import { APP_TIMEZONE, useFeedbackContext } from '@polito/lib/core';
import {
  Card,
  CtaButton,
  CtaButtonContainer,
  CtaButtonSpacer,
  Icon,
  ListItem,
  OverviewList,
  RefreshControl,
  ScreenDateTime,
  Section,
  SectionHeader,
  Text,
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
  useDeleteSpaceEvent,
  useDeleteSpaceRecurrence,
  useGetInterdepartmentalSpace,
  useGetInterdepartmentalSpaceTypes,
} from '../../../core/queries/departmentalSpacesHooks';
import { ProfileStackParamList } from '../../../screens/Servizi/ServiceNavigator';
import { RequesterInfoSection } from '../components/RequesterSection';
import { useCurrentUserId } from '../hooks/useCurrentUserId';
import { canManageSpaceEvent } from '../utils/spacePermissions';

const getYesNoLabel = (value: boolean, t: (key: string) => string) =>
  value ? t('common.yes') : t('common.no');

export const RequestDetailsScreen = () => {
  const { t } = useTranslation();
  const styles = useStylesheet(createStyles);
  const route = useRoute<RouteProp<ProfileStackParamList, 'RequestDetails'>>();
  const { spaceId, eventId } = route.params;
  const currentUserId = useCurrentUserId();
  const deleteSpaceEvent = useDeleteSpaceEvent(spaceId);
  const deleteSpaceRecurrence = useDeleteSpaceRecurrence(spaceId);
  const {
    data: space,
    isLoading: isSpaceLoading,
    queries: spaceQueries,
  } = useGetInterdepartmentalSpace(spaceId);
  const { data: spaceTypes } = useGetInterdepartmentalSpaceTypes();
  const slot = space?.slotsOccupied.find(item => item.id === eventId);
  const canManage = canManageSpaceEvent(space, slot, currentUserId);
  const { colors, fontSizes } = useTheme();
  const { setFeedback } = useFeedbackContext();
  const { bottom: bottomInset } = useSafeAreaInsets();
  const navigation =
    useNavigation<NativeStackNavigationProp<ProfileStackParamList>>();
  /** Set once this screen navigates away, so the refetch after a delete does not go back twice. */
  const isLeavingRef = useRef(false);

  useHideTabs(undefined, undefined, { hideOnIos: true });

  const leave = () => {
    if (isLeavingRef.current) return;
    isLeavingRef.current = true;
    navigation.goBack();
  };

  useEffect(() => {
    if (isSpaceLoading || isLeavingRef.current) return;
    if (!slot || !canManage) {
      isLeavingRef.current = true;
      navigation.goBack();
    }
  }, [slot, isSpaceLoading, canManage, navigation]);

  const dateTime = useMemo(() => {
    if (!slot) return undefined;
    const start = DateTime.fromISO(slot.startAt, { zone: APP_TIMEZONE });
    const end = DateTime.fromISO(slot.endAt, { zone: APP_TIMEZONE });
    return {
      date: start.toFormat('dd/MM/yyyy'),
      time: `${start.toFormat('HH:mm')} - ${end.toFormat('HH:mm')}`,
    };
  }, [slot]);

  if (!slot || !dateTime) return null;

  const showActions = canManage;
  const recurrenceId = slot.recurrenceId;
  const isRecurring = !!recurrenceId;
  const spaceEventRef = { spaceId, eventId: slot.id };
  const eventTypeLabel =
    spaceTypes?.find(item => item.id === slot.type)?.name ?? slot.typeLabel;
  const capacity = slot.seatsToAllocate ?? space?.numSeats;

  const handleEdit = () => {
    if (!isRecurring) {
      navigation.navigate('NuovaPrenotazioneSpazio', spaceEventRef);
      return;
    }
    Alert.alert(
      t('bookingsScreen.editRecurringEvent'),
      t('bookingsScreen.editRecurringEventMessage'),
      [
        {
          text: t('bookingsScreen.thisEventOnly'),
          onPress: () =>
            navigation.navigate('NuovaPrenotazioneSpazio', {
              ...spaceEventRef,
              editScope: 'event',
            }),
        },
        {
          text: t('bookingsScreen.entireSeries'),
          onPress: () =>
            navigation.navigate('NuovaPrenotazioneSpazio', {
              ...spaceEventRef,
              editScope: 'series',
            }),
        },
      ],
      { cancelable: true },
    );
  };

  const handleDelete = () => {
    const deleteEvent = async (scope: 'event' | 'series') => {
      try {
        if (scope === 'series' && recurrenceId) {
          await deleteSpaceRecurrence.mutateAsync(recurrenceId);
        } else {
          await deleteSpaceEvent.mutateAsync(spaceEventRef.eventId);
        }
      } catch {
        // Stay on the screen: the global API error handler shows the error.
        return;
      }
      leave();
      setFeedback({ text: t('bookingScreen.cancelFeedback') });
    };

    if (isRecurring) {
      Alert.alert(
        t('bookingsScreen.deleteRecurringEvent'),
        t('bookingsScreen.deleteRecurringEventMessage'),
        [
          {
            text: t('bookingsScreen.thisEventOnly'),
            style: 'destructive',
            onPress: () => deleteEvent('event'),
          },
          {
            text: t('bookingsScreen.entireSeries'),
            style: 'destructive',
            onPress: () => deleteEvent('series'),
          },
        ],
        { cancelable: true },
      );
      return;
    }

    Alert.alert(
      t('bookingScreen.cancelBooking'),
      t('bookingScreen.cancelBookingText'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.delete'),
          style: 'destructive',
          onPress: () => deleteEvent('event'),
        },
      ],
    );
  };

  const iconColor = colors.secondaryText;
  const detailsText = slot.description;

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.scroll}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl queries={spaceQueries} manual />}
      >
        <View style={styles.headerBlock}>
          {/* lib's ScreenTitle always draws a line above the title. */}
          <Text variant="title" role="heading" style={styles.screenTitle}>
            {eventTypeLabel}
          </Text>
          <View style={styles.metaRow}>
            <ScreenDateTime date={dateTime.date} time={dateTime.time} />
          </View>
        </View>

        {!!detailsText && (
          <Section style={styles.section}>
            <SectionHeader
              title={t('other.description')}
              titleStyle={styles.sectionTitle}
              ellipsizeTitle={false}
            />
            <Card style={styles.list}>
              <Text style={styles.detailsText}>{detailsText}</Text>
            </Card>
          </Section>
        )}

        <RequesterInfoSection
          separator
          requester={{ name: slot.personName, id: slot.requestedBy?.id }}
        />

        <Section style={styles.section}>
          <SectionHeader
            title={t('other.characteristics')}
            titleStyle={styles.sectionTitle}
            ellipsizeTitle={false}
          />
          <OverviewList indented dividers style={styles.list}>
            {!!eventTypeLabel && (
              <ListItem
                leadingItem={
                  <Icon
                    icon={faGrip}
                    size={fontSizes['2xl']}
                    color={iconColor}
                  />
                }
                title={t('bookingsScreen.typeOfEvent')}
                titleStyle={styles.listTitle}
                subtitle={eventTypeLabel}
                subtitleStyle={styles.listSubtitle}
                containerStyle={styles.listItem}
              />
            )}
            {capacity != null && (
              <ListItem
                leadingItem={<Icon icon={faSeat} size={28} color={iconColor} />}
                title={t('bookingsScreen.specifySeats')}
                titleStyle={styles.listTitle}
                subtitle={t('bookingsScreen.availableSeats', {
                  count: capacity,
                })}
                subtitleStyle={styles.listSubtitle}
                containerStyle={styles.listItem}
              />
            )}
            <ListItem
              leadingItem={
                <Icon
                  icon={faRotate}
                  size={fontSizes['2xl']}
                  color={iconColor}
                />
              }
              title={t('bookingsScreen.recurringEvent')}
              titleStyle={styles.listTitle}
              subtitle={getYesNoLabel(isRecurring, t)}
              subtitleStyle={styles.listSubtitle}
              containerStyle={styles.listItem}
            />
          </OverviewList>
        </Section>

        {!!slot.note && (
          <Section style={styles.section}>
            <SectionHeader
              title={t('bookingsScreen.note')}
              titleStyle={styles.sectionTitle}
              ellipsizeTitle={false}
            />
            <Card style={styles.list}>
              <Text style={styles.detailsText}>{slot.note}</Text>
            </Card>
          </Section>
        )}

        {showActions && <CtaButtonSpacer />}
        <View style={{ height: bottomInset }} />
      </ScrollView>

      {showActions && (
        <CtaButtonContainer
          absolute
          style={[styles.ctaRow, { bottom: bottomInset }]}
        >
          <CtaButton
            title={t('common.delete')}
            icon={faTrash}
            action={handleDelete}
            loading={
              deleteSpaceEvent.isPending || deleteSpaceRecurrence.isPending
            }
            absolute={false}
            variant="outlined"
            destructive
            containerStyle={styles.ctaButtonContainer}
            style={[styles.ctaButton, styles.deleteButton]}
            textStyle={styles.ctaButtonText}
          />
          <CtaButton
            title={t('common.edit')}
            icon={faPen}
            action={handleEdit}
            absolute={false}
            containerStyle={styles.ctaButtonContainer}
            style={styles.ctaButton}
            textStyle={styles.ctaButtonText}
          />
        </CtaButtonContainer>
      )}
    </View>
  );
};

const createStyles = ({
  dark,
  palettes,
  colors,
  fontFamilies,
  fontSizes,
  fontWeights,
  spacing,
}: Theme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
    },
    scroll: {
      flex: 1,
    },
    scrollContent: {
      flexGrow: 1,
      paddingTop: spacing[4],
      paddingBottom: spacing[4],
      gap: spacing[5],
    },
    ctaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: spacing[4],
      paddingTop: spacing[4],
      paddingBottom: spacing[4],
      gap: spacing[3],
    },
    ctaButtonContainer: {
      flex: 1,
      padding: 0,
    },
    // Design overrides on top of lib's CtaButton: fixed height, wider
    // padding, heading font and a light red fill for Delete in light mode.
    ctaButton: {
      height: 45,
      paddingHorizontal: 20,
      elevation: 0,
    },
    ctaButtonText: {
      fontFamily: fontFamilies.heading,
      lineHeight: 20,
    },
    deleteButton: {
      backgroundColor: dark ? colors.background : palettes.danger[50],
    },
    headerBlock: {
      paddingHorizontal: spacing[4],
      gap: spacing[2],
    },
    screenTitle: {
      fontFamily: fontFamilies.heading,
    },
    metaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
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
    detailsText: {
      fontFamily: fontFamilies.body,
      fontSize: fontSizes.sm,
      fontWeight: fontWeights.normal,
      lineHeight: 20,
      color: colors.title,
      padding: spacing[3],
    },
  });
