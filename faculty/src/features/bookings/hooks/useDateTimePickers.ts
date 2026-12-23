import { useState } from 'react';

import { APP_TIMEZONE, IS_ANDROID } from '@polito/lib/core';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';

/** Bookings start and end on the hour or half hour. */
export const TIME_PICKER_MINUTE_INTERVAL = 30;

export interface PickerOptions {
  mode: 'date' | 'time';
  value: Date;
  onPick: (date: Date) => void;
  minimumDate?: Date;
}

/**
 * Opens date/time pickers in Rome time. On Android it opens the system
 * dialog; on iOS it toggles which inline picker (by key) is shown, so only
 * one is open at a time.
 */
export const useDateTimePickers = <Key extends string>() => {
  const [active, setActive] = useState<Key | null>(null);

  const open = (
    key: Key,
    { mode, value, onPick, minimumDate }: PickerOptions,
  ) => {
    if (IS_ANDROID) {
      DateTimePickerAndroid.open({
        mode,
        value,
        minimumDate,
        is24Hour: true,
        minuteInterval:
          mode === 'time' ? TIME_PICKER_MINUTE_INTERVAL : undefined,
        timeZoneName: APP_TIMEZONE.name,
        onChange: (event, date) => {
          if (event.type === 'set' && date) onPick(date);
        },
      });
      return;
    }
    setActive(prev => (prev === key ? null : key));
  };

  const close = () => setActive(null);

  return { active, open, close };
};
