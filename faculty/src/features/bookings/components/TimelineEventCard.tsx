import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View, ViewStyle } from 'react-native';

import {
  Icon,
  Text,
  Theme,
  faSeat,
  useStylesheet,
  useTheme,
} from '@polito/lib/ui';

import { TimelineEvent } from '../utils/slotTimeline';
import { formatTime } from '../utils/timelineGrid';

interface Props {
  event: TimelineEvent;
  /** Position and size on the timeline, computed by the screen. */
  position: Pick<ViewStyle, 'top' | 'height' | 'left' | 'right' | 'width'>;
  /** Short card (under 1h30): smaller text. */
  compact: boolean;
  /** Very short card (under 45 min): only the type and time. */
  minimal: boolean;
  /** Shares its time with other cards: text wraps instead of truncating. */
  narrow: boolean;
  /** Total seats of the space, for the "booked/total" label. */
  numSeats?: number;
  /** Set only when the user may open the event. */
  onPress?: () => void;
}

export const TimelineEventCard = ({
  event,
  position,
  compact,
  minimal,
  narrow,
  numSeats,
  onPress,
}: Props) => {
  const { t } = useTranslation();
  const { palettes } = useTheme();
  const styles = useStylesheet(createStyles);

  const start = formatTime(event.startHour, event.startMinute);
  const end = formatTime(event.endHour, event.endMinute);
  const showSeats = !event.isLesson && !!numSeats;
  const seats = event.seats ?? numSeats;
  const accessibilityLabel = [
    event.category,
    `${t('common.fromTime')} ${start} ${t('common.toTime')} ${end}`,
    event.person,
    showSeats && `${seats}/${t('bookingsScreen.seats', { count: numSeats })}`,
    event.description,
  ]
    .filter(Boolean)
    .join(', ');

  const cardStyle = [
    styles.eventCard,
    compact && styles.eventCardCompact,
    position,
    {
      borderColor: event.borderColor,
      backgroundColor: event.backgroundColor,
    },
  ];
  const wrapText = narrow && !minimal;
  const lines = wrapText ? undefined : 1;

  const heading = (
    <View style={[styles.eventHeading, wrapText && styles.eventHeadingWrap]}>
      <Text
        style={[styles.eventCategory, compact && styles.eventCategoryCompact]}
        numberOfLines={lines}
      >
        {event.category}
      </Text>
      <Text
        style={[styles.eventTime, compact && styles.eventSmallTextCompact]}
        numberOfLines={lines}
      >
        {`${start}-${end}`}
      </Text>
    </View>
  );

  const content = minimal ? (
    heading
  ) : (
    <>
      {heading}
      <Text
        style={[
          styles.eventPerson,
          compact && styles.eventPersonCompact,
          { color: event.personColor },
        ]}
        numberOfLines={lines}
      >
        {event.person}
      </Text>
      {!event.isLesson && (
        <View style={styles.eventIcon}>
          <Icon
            icon={faSeat}
            size={compact ? 12 : 14}
            color={palettes.gray[800]}
          />
          {showSeats && (
            <Text
              style={[
                styles.eventSeats,
                compact && styles.eventSmallTextCompact,
              ]}
              numberOfLines={1}
            >
              {`${seats}/${numSeats}`}
            </Text>
          )}
        </View>
      )}
      {!!event.description && (
        <Text
          style={[
            styles.eventDescription,
            compact && styles.eventSmallTextCompact,
          ]}
          numberOfLines={lines}
        >
          {event.description}
        </Text>
      )}
    </>
  );

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        style={cardStyle}
      >
        {content}
      </Pressable>
    );
  }

  return (
    <View accessible accessibilityLabel={accessibilityLabel} style={cardStyle}>
      {content}
    </View>
  );
};

const createStyles = ({
  palettes,
  fontFamilies,
  fontSizes,
  fontWeights,
  spacing,
}: Theme) =>
  StyleSheet.create({
    eventCard: {
      position: 'absolute',
      borderRadius: 12,
      borderWidth: 1,
      paddingHorizontal: spacing[3],
      paddingTop: spacing[2.5],
      paddingBottom: spacing[1],
      justifyContent: 'flex-start',
      overflow: 'hidden',
    },
    eventCardCompact: {
      paddingTop: spacing[1.5],
    },
    eventHeading: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: spacing[2],
    },
    eventHeadingWrap: {
      flexWrap: 'wrap',
      rowGap: 0,
    },
    eventTime: {
      flexShrink: 0,
      fontFamily: fontFamilies.body,
      fontSize: fontSizes.xs,
      fontWeight: fontWeights.normal,
      lineHeight: 18,
      letterSpacing: 0.12,
      color: palettes.gray[800],
    },
    eventCategory: {
      flexShrink: 1,
      fontFamily: fontFamilies.heading,
      fontSize: fontSizes.sm,
      fontWeight: fontWeights.semibold,
      lineHeight: 18,
      color: palettes.gray[800],
    },
    eventPerson: {
      fontFamily: fontFamilies.heading,
      fontSize: fontSizes.md,
      fontWeight: fontWeights.semibold,
      lineHeight: 20,
      letterSpacing: 0,
      marginTop: spacing[1],
    },
    eventCategoryCompact: {
      fontSize: fontSizes.xs,
      lineHeight: 16,
    },
    eventPersonCompact: {
      fontSize: fontSizes.sm,
      lineHeight: 18,
      marginTop: spacing[0.5],
    },
    eventSmallTextCompact: {
      fontSize: 11,
      lineHeight: 15,
    },
    eventIcon: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing[2],
      marginTop: spacing[0.5],
      marginBottom: spacing[0.5],
    },
    eventSeats: {
      fontFamily: fontFamilies.body,
      fontSize: fontSizes.xs,
      fontWeight: fontWeights.normal,
      lineHeight: 18,
      letterSpacing: 0.12,
      color: palettes.gray[800],
    },
    eventDescription: {
      overflow: 'hidden',
      fontFamily: fontFamilies.body,
      fontSize: fontSizes.xs,
      fontWeight: fontWeights.normal,
      lineHeight: 19,
      letterSpacing: 0.12,
      color: palettes.gray[800],
    },
  });
