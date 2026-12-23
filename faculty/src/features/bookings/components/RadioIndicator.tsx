import { StyleSheet, View } from 'react-native';

import { Theme, useStylesheet } from '@polito/lib/ui';

interface Props {
  selected: boolean;
}

/**
 * Radio circle for a list row's trailing item. lib's RadioGroup draws its own
 * rows (circle on the left, title only), so it cannot be used here.
 */
export const RadioIndicator = ({ selected }: Props) => {
  const styles = useStylesheet(createStyles);

  return (
    <View style={styles.radio}>
      {selected && <View style={styles.radioSelectedInner} />}
    </View>
  );
};

const createStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    radio: {
      width: 16,
      height: 16,
      borderRadius: 8,
      borderWidth: 1.5,
      borderColor: colors.secondaryText,
      alignItems: 'center',
      justifyContent: 'center',
    },
    radioSelectedInner: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: colors.secondaryText,
    },
  });
