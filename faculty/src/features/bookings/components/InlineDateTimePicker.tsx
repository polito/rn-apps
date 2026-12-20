import { StyleSheet } from 'react-native';

import { APP_TIMEZONE } from '@polito/lib/core';
import DateTimePicker from '@react-native-community/datetimepicker';

import { PickerOptions } from '../hooks/useDateTimePickers';

/** iOS inline spinner in Rome time; Android uses the dialog instead. */
export const InlineDateTimePicker = ({
  mode,
  value,
  onPick,
  minimumDate,
}: PickerOptions) => (
  <DateTimePicker
    mode={mode}
    value={value}
    minimumDate={minimumDate}
    display="spinner"
    is24Hour
    minuteInterval={mode === 'time' ? 30 : undefined}
    timeZoneName={APP_TIMEZONE.name}
    onChange={(event, date) => {
      if (event.type === 'set' && date) onPick(date);
    }}
    style={styles.picker}
  />
);

const styles = StyleSheet.create({
  picker: {
    alignSelf: 'center',
  },
});
