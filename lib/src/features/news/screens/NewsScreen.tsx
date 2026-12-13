import { useTranslation } from 'react-i18next';
import { SafeAreaView, ScrollView, View } from 'react-native';

import { useAccessibility } from '../../../core';
import {
  BottomBarSpacer,
  OverviewList,
  RefreshControl,
  Section,
} from '../../../ui';
import { NewsListItem } from '../components/NewsListItem';
import { useGetNews } from '../queries/newsHooks';

type Props = {
  isUnread?: (newsItemId: number) => boolean;
};

export const NewsScreen = ({ isUnread }: Props) => {
  const { t } = useTranslation();
  const newsQuery = useGetNews();
  const { getListAccessibilityProps } = useAccessibility();

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      refreshControl={<RefreshControl queries={[newsQuery]} manual />}
    >
      <SafeAreaView>
        <Section>
          <View
            {...getListAccessibilityProps(
              t('newsScreen.title'),
              newsQuery?.data?.length ?? 0,
            )}
          >
            <OverviewList loading={newsQuery.isLoading}>
              {newsQuery?.data?.map((newsItem, index) => (
                <NewsListItem
                  newsItem={newsItem}
                  key={newsItem.id}
                  index={index}
                  totalData={newsQuery?.data?.length || 0}
                  unread={isUnread?.(newsItem.id)}
                />
              ))}
            </OverviewList>
          </View>
        </Section>
        <BottomBarSpacer />
      </SafeAreaView>
    </ScrollView>
  );
};
