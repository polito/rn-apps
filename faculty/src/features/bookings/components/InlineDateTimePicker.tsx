import { StyleSheet } from 'react-native';

import { APP_TIMEZONE } from '@polito/lib/core';
import { useTheme } from '@polito/lib/ui';
import DateTimePicker from '@react-native-community/datetimepicker';

import {
  PickerOptions,
  TIME_PICKER_MINUTE_INTERVAL,
} from '../hooks/useDateTimePickers';

/** iOS inline spinner in Rome time; Android uses the dialog instead. */
export const InlineDateTimePicker = ({
  mode,
  value,
  onPick,
  minimumDate,
}: PickerOptions) => {
  const { dark } = useTheme();

  return (
    <DateTimePicker
      mode={mode}
      value={value}
      minimumDate={minimumDate}
      display="spinner"
      themeVariant={dark ? 'dark' : 'light'}
      is24Hour
      minuteInterval={mode === 'time' ? TIME_PICKER_MINUTE_INTERVAL : undefined}
      timeZoneName={APP_TIMEZONE.name}
      onChange={(event, date) => {
        if (event.type === 'set' && date) onPick(date);
      }}
      style={styles.picker}
    />
  );
};

const styles = StyleSheet.create({
  picker: {
    alignSelf: 'center',
  },
});
