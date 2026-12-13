import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { dateFormatter, formatReadableDate } from '@polito/lib/core';
import { ScreenDateTime } from '@polito/lib/ui';
import { Booking } from '@polito/student-api-client';

interface Props {
  accessible?: boolean;
  booking?: Booking;
  inListItem?: boolean;
}
export const BookingDateTime = ({
  booking,
  accessible = false,
  inListItem = false,
}: Props) => {
  const { t } = useTranslation();
  const formatHHmm = dateFormatter('HH:mm');
  const formatddMMMM = dateFormatter('dd MMMM');

  const date = booking ? formatddMMMM(booking.startsAt) : '';
  const startsAtTime = booking ? formatHHmm(booking.startsAt) : '';
  const endAtTime = booking ? formatHHmm(booking?.endsAt) : '';

  const accessibilityLabel = [
    date,
    t('common.hour'),
    `${startsAtTime} - ${endAtTime}`,
  ].join(', ');

  const dateTime = (
    <ScreenDateTime
      date={booking?.startsAt && formatReadableDate(booking.startsAt)}
      time={
        booking?.startsAt &&
        `${formatHHmm(booking.startsAt)} - ${formatHHmm(booking.endsAt!)}`
      }
      inListItem={inListItem}
    />
  );

  if (!accessible) return dateTime;

  return (
    <View accessible={true} accessibilityLabel={accessibilityLabel}>
      {dateTime}
    </View>
  );
};
