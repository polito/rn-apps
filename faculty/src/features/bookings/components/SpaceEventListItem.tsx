import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';

import { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { faCalendar, faClock } from '@fortawesome/free-regular-svg-icons';
import { faRotate } from '@fortawesome/free-solid-svg-icons';
import { APP_TIMEZONE, useAccessibility } from '@polito/lib/core';
import {
  Col,
  Icon,
  ListItem,
  Row,
  Text,
  Theme,
  useStylesheet,
  useTheme,
} from '@polito/lib/ui';

import { DateTime } from 'luxon';

import { Slot } from '../types/interdepartmentalSpaces';

interface Props {
  event: Slot & { spaceId: string };
  index: number;
  totalData: number;
}

/** One of the user's reservations: event type, description, date and time. */
export const SpaceEventListItem = ({ event, index, totalData }: Props) => {
  const { t } = useTranslation();
  const { colors, fontSizes } = useTheme();
  const styles = useStylesheet(createStyles);
  const { accessibilityListLabel } = useAccessibility();

  const start = DateTime.fromISO(event.startAt, { zone: APP_TIMEZONE });
  const end = DateTime.fromISO(event.endAt, { zone: APP_TIMEZONE });
  const date = start.toFormat('dd/MM/yyyy');
  const time = `${start.toFormat('HH:mm')}-${end.toFormat('HH:mm')}`;
  const recurringLabel = event.recurrenceId
    ? t('bookingsScreen.recurringEvent')
    : undefined;

  const renderInfo = (
    icon: IconDefinition,
    text: string,
    highlight = false,
  ) => (
    <Row gap={1} align="center">
      <Icon
        icon={icon}
        size={fontSizes.sm}
        color={highlight ? colors.link : colors.prose}
      />
      <Text style={[styles.infoText, highlight && styles.highlight]}>
        {text}
      </Text>
    </Row>
  );

  return (
    <ListItem
      title={event.typeLabel}
      titleStyle={styles.title}
      subtitle={
        <Col gap={0.5} mt={0.5}>
          {!!event.description && (
            <Text
              style={styles.description}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {event.description}
            </Text>
          )}
          {/* Wraps instead of cutting the text on small screens. */}
          <Row align="center" flexWrap="wrap" style={styles.infoRow}>
            {renderInfo(faCalendar, date)}
            {renderInfo(faClock, time)}
            {!!recurringLabel && renderInfo(faRotate, recurringLabel, true)}
          </Row>
        </Col>
      }
      containerStyle={styles.container}
      linkTo={{
        screen: 'RequestDetails',
        params: { spaceId: event.spaceId, eventId: event.id },
      }}
      accessibilityRole="button"
      accessibilityLabel={[
        accessibilityListLabel(index, totalData),
        event.typeLabel,
        event.description,
        date,
        time,
        recurringLabel,
      ]
        .filter(Boolean)
        .join(', ')}
    />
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
    container: {
      minHeight: 44,
      paddingStart: spacing[3],
      paddingVertical: spacing[1.5],
    },
    title: {
      fontFamily: fontFamilies.body,
      fontSize: fontSizes.sm,
      fontWeight: fontWeights.semibold,
      lineHeight: 20,
    },
    description: {
      fontFamily: fontFamilies.body,
      fontSize: fontSizes.xs,
      fontWeight: fontWeights.medium,
      lineHeight: 16,
      color: colors.prose,
    },
    infoRow: {
      columnGap: spacing[3],
      rowGap: spacing[0.5],
    },
    infoText: {
      fontFamily: fontFamilies.body,
      fontSize: fontSizes.xs,
      fontWeight: fontWeights.normal,
      lineHeight: 16,
      color: colors.prose,
    },
    highlight: {
      fontWeight: fontWeights.semibold,
      color: colors.link,
    },
  });
