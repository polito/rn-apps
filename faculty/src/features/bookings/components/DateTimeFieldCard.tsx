import { Pressable, StyleSheet } from 'react-native';

import { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { faChevronDown } from '@fortawesome/free-solid-svg-icons';
import {
  Col,
  Icon,
  Row,
  Text,
  Theme,
  useStylesheet,
  useTheme,
} from '@polito/lib/ui';

const ICON_SIZE = 22;
const CHEVRON_SIZE = 14;
const CARD_MIN_HEIGHT = 72;

interface Props {
  icon: IconDefinition;
  label: string;
  value: string;
  onPress: () => void;
}

export const DateTimeFieldCard = ({ icon, label, value, onPress }: Props) => {
  const { dark, colors, palettes } = useTheme();
  const styles = useStylesheet(createStyles);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}`}
      onPress={onPress}
      style={styles.card}
    >
      <Icon
        icon={icon}
        size={ICON_SIZE}
        color={dark ? colors.secondaryText : palettes.gray[400]}
      />
      <Col flex={1} gap={0.5} style={styles.fieldTextBlock}>
        <Text style={styles.fieldLabel} numberOfLines={1}>
          {label}
        </Text>
        <Row align="center" gap={1.5}>
          <Text style={styles.fieldValue} numberOfLines={1}>
            {value}
          </Text>
          <Icon icon={faChevronDown} size={CHEVRON_SIZE} color={colors.prose} />
        </Row>
      </Col>
    </Pressable>
  );
};

const createStyles = ({
  dark,
  colors,
  fontFamilies,
  fontSizes,
  fontWeights,
  shapes,
  spacing,
}: Theme) =>
  StyleSheet.create({
    card: {
      flex: 1,
      minHeight: CARD_MIN_HEIGHT,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing[3],
      backgroundColor: dark ? colors.surfaceDark : colors.surface,
      borderRadius: shapes.lg,
      paddingVertical: spacing[3],
      paddingHorizontal: spacing[4],
      overflow: 'hidden',
    },
    fieldTextBlock: {
      minWidth: 0,
    },
    fieldLabel: {
      fontFamily: fontFamilies.body,
      fontSize: fontSizes.sm,
      fontWeight: fontWeights.normal,
      lineHeight: 20,
      color: colors.secondaryText,
    },
    fieldValue: {
      flexShrink: 1,
      fontFamily: fontFamilies.body,
      fontSize: fontSizes.md,
      fontWeight: fontWeights.semibold,
      lineHeight: 24,
      color: colors.prose,
    },
  });
