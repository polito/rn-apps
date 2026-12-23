import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import {
  Col,
  Row,
  Text,
  TextField,
  TextFieldProps,
  Theme,
  useStylesheet,
  useTheme,
} from '@polito/lib/ui';

const TRANSPARENT = 'transparent';

interface Props {
  label: string;
  value: string;
  onChange: (text: string) => void;
  maxLength: number;
  placeholder: string;
  /** Optional hint shown below the field, e.g. who can see the text. */
  helperText?: string;
  /** Multi-line input (default) or a single line, e.g. for name or email. */
  multiline?: boolean;
  keyboardType?: TextFieldProps['keyboardType'];
  autoCapitalize?: TextFieldProps['autoCapitalize'];
  autoComplete?: TextFieldProps['autoComplete'];
}

export const LimitedTextArea = ({
  label,
  value,
  onChange,
  maxLength,
  placeholder,
  helperText,
  multiline = true,
  keyboardType,
  autoCapitalize = multiline ? 'sentences' : 'none',
  autoComplete,
}: Props) => {
  const { t } = useTranslation();
  const { dark, colors, palettes } = useTheme();
  const styles = useStylesheet(createStyles);
  const [isFocused, setIsFocused] = useState(false);
  const remainingChars = maxLength - value.length;

  return (
    <Col gap={1} mh={4}>
      <View style={[styles.card, isFocused && styles.cardFocused]}>
        <Row justify="space-between" align="center">
          <Text style={styles.label}>{label}</Text>
          <Text
            style={styles.counter}
            accessibilityLabel={t('common.remaining', {
              value: remainingChars,
            })}
          >
            {remainingChars}
          </Text>
        </Row>
        <TextField
          label={placeholder}
          value={value}
          onChangeText={onChange}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          multiline={multiline}
          numberOfLines={multiline ? 3 : 1}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoComplete={autoComplete}
          maxLength={maxLength}
          accessibilityLabel={label}
          style={styles.field}
          inputStyle={styles.input}
          placeholderTextColor={
            dark ? colors.secondaryText : palettes.gray[400]
          }
          selectionColor={palettes.orange[500]}
        />
      </View>
      {!!helperText && <Text style={styles.helperText}>{helperText}</Text>}
    </Col>
  );
};

const createStyles = ({
  dark,
  colors,
  palettes,
  fontFamilies,
  fontSizes,
  fontWeights,
  shapes,
  spacing,
}: Theme) =>
  StyleSheet.create({
    helperText: {
      paddingHorizontal: spacing[3],
      fontFamily: fontFamilies.body,
      fontSize: fontSizes.xs,
      fontWeight: fontWeights.normal,
      lineHeight: 16,
      color: colors.prose,
    },
    card: {
      backgroundColor: dark ? colors.surfaceDark : colors.surface,
      borderRadius: shapes.lg,
      paddingHorizontal: spacing[3],
      paddingVertical: spacing[2],
      borderWidth: 1,
      borderColor: TRANSPARENT,
    },
    cardFocused: {
      borderColor: palettes.navy[300],
    },
    label: {
      fontFamily: fontFamilies.body,
      fontSize: fontSizes.md,
      fontWeight: fontWeights.medium,
      lineHeight: 24,
      color: colors.heading,
    },
    counter: {
      fontFamily: fontFamilies.body,
      fontSize: fontSizes.xs,
      fontWeight: fontWeights.medium,
      lineHeight: 16,
      color: colors.heading,
    },
    field: {
      paddingVertical: 0,
    },
    input: {
      fontFamily: fontFamilies.body,
      fontSize: fontSizes.sm,
      fontWeight: fontWeights.normal,
      lineHeight: 20,
      color: colors.prose,
      overflow: 'hidden',
      paddingHorizontal: 0,
      paddingVertical: 0,
      marginTop: spacing[0.5],
      minHeight: 20,
      borderBottomWidth: 0,
    },
  });
