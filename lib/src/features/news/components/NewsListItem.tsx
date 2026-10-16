import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { faChevronRight } from '@fortawesome/free-solid-svg-icons';
import { NewsItemOverview } from '@polito/student-api-client';

import {
  formatDate,
  getHtmlTextContent,
  useAccessibility,
} from '../../../core';
import { hideFromScreenReader } from '../../../core/accessibility/hideFromScreenReader';
import { Icon, ListItem, Theme, useStylesheet, useTheme } from '../../../ui';

interface Props {
  newsItem: NewsItemOverview;
  index: number;
  totalData: number;
  unread?: boolean;
}

export const NewsListItem = ({
  newsItem,
  index,
  totalData,
  unread = false,
}: Props) => {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const styles = useStylesheet(createStyles);

  const { buildCompositeListLabel } = useAccessibility();

  const title = getHtmlTextContent(newsItem?.title);
  const shortDescription = getHtmlTextContent(newsItem?.shortDescription);
  const createdAt = formatDate(newsItem.createdAt);
  const subTitle = `${createdAt} - ${shortDescription}`;

  return (
    <ListItem
      title={title}
      titleStyle={styles.title}
      linkTo={{
        screen: 'NewsItem',
        params: {
          id: newsItem?.id,
        },
      }}
      accessibilityRole="button"
      accessibilityLabel={buildCompositeListLabel(
        [title, unread ? t('common.unread') : '', subTitle],
        index,
        totalData,
      )}
      accessibilityHint={t('common.tapToNavigate')}
      accessibilityLanguage={i18n.language}
      subtitle={subTitle}
      subtitleStyle={styles.subtitle}
      trailingItem={
        <View {...hideFromScreenReader}>
          <Icon
            icon={faChevronRight}
            color={colors.secondaryText}
            style={styles.icon}
          />
        </View>
      }
      unread={unread}
    />
  );
};

const createStyles = ({ spacing, fontSizes, fontWeights, palettes }: Theme) =>
  StyleSheet.create({
    title: {
      fontSize: fontSizes.md,
      fontWeight: fontWeights.medium,
    },
    subtitle: {
      color: palettes.text['500'],
      fontWeight: fontWeights.normal,
      fontSize: fontSizes.sm,
      marginTop: spacing[0.5],
    },
    icon: {
      marginRight: -spacing[1],
    },
  });
