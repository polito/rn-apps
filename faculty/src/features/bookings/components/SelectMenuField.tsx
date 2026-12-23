import { StyleProp, StyleSheet, ViewStyle } from 'react-native';

import { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { faChevronDown } from '@fortawesome/free-solid-svg-icons';
import {
  Icon,
  ListItem,
  Row,
  StatefulMenuView,
  Text,
  Theme,
  useStylesheet,
  useTheme,
} from '@polito/lib/ui';

type MenuOption = { id: string; title: string };

interface Props {
  icon: IconDefinition;
  title: string;
  value: string;
  options: MenuOption[];
  onSelect: (id: string) => void;
  iconSize?: number;
  inverted?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
  /** Overrides the secondary text (defaults to the selected option title). */
  subtitle?: string;
  /** Prominent value shown before the chevron (e.g. the selected seat count). */
  trailingValue?: string;
}

export const SelectMenuField = ({
  icon,
  title,
  value,
  options,
  onSelect,
  iconSize,
  inverted = false,
  containerStyle,
  subtitle,
  trailingValue,
}: Props) => {
  const { colors, fontSizes } = useTheme();
  const styles = useStylesheet(createStyles);
  const displayValue =
    options.find(option => option.id === value)?.title ?? value;

  const actions = options.map(option => ({
    id: option.id,
    title: option.title,
    state: (value === option.id ? 'on' : 'off') as 'on' | 'off',
  }));

  const primaryText = inverted ? displayValue : title;
  const secondaryText = inverted ? title : (subtitle ?? displayValue);

  return (
    <StatefulMenuView
      style={styles.menuFill}
      title={title}
      actions={actions}
      onPressAction={({ nativeEvent: { event } }) => onSelect(event)}
    >
      <ListItem
        isAction
        accessibilityRole="button"
        accessibilityLabel={`${title}: ${displayValue}`}
        inverted={inverted}
        leadingItem={
          <Icon
            icon={icon}
            size={iconSize ?? fontSizes['2xl']}
            color={colors.secondaryText}
          />
        }
        title={primaryText}
        titleStyle={inverted ? styles.filterValue : styles.listTitle}
        subtitle={secondaryText}
        subtitleStyle={inverted ? styles.filterLabel : styles.listSubtitle}
        subtitleProps={inverted ? { numberOfLines: 1 } : undefined}
        containerStyle={[styles.listItem, containerStyle]}
        trailingItem={
          trailingValue != null ? (
            <Row align="center" gap={1}>
              <Text style={styles.trailingValue} numberOfLines={1}>
                {trailingValue}
              </Text>
              <Icon icon={faChevronDown} color={colors.secondaryText} />
            </Row>
          ) : (
            <Icon icon={faChevronDown} color={colors.secondaryText} />
          )
        }
      />
    </StatefulMenuView>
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
    menuFill: {
      flex: 1,
      width: '100%',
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
    // Android ignores semibold/medium weights on the Regular font family,
    // so the matching families are used.
    filterLabel: {
      overflow: 'hidden',
      fontFamily: fontFamilies.title,
      fontSize: fontSizes.xs,
      fontWeight: fontWeights.medium,
      lineHeight: 16,
      color: colors.prose,
    },
    trailingValue: {
      paddingHorizontal: spacing[3.5],
      fontFamily: fontFamilies.body,
      fontSize: fontSizes['2xl'],
      fontWeight: fontWeights.semibold,
      lineHeight: 30,
      textAlign: 'center',
      color: colors.title,
    },
    filterValue: {
      flex: 0,
      fontFamily: fontFamilies.heading,
      fontSize: fontSizes.sm,
      fontWeight: fontWeights.semibold,
      lineHeight: 20,
      color: colors.title,
    },
  });
