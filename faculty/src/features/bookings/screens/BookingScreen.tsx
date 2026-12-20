import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet } from 'react-native';

import {
  faPlus,
  faTriangleExclamation,
} from '@fortawesome/free-solid-svg-icons';
import {
  BottomBarSpacer,
  CtaButton,
  OverviewList,
  Section,
  SectionHeader,
  Theme,
  useStylesheet,
} from '@polito/lib/ui';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { ProfileStackParamList } from '../../../screens/Servizi/ServiceNavigator';

export const BookingScreen = () => {
  const { t } = useTranslation();
  const styles = useStylesheet(createStyles);
  const navigation =
    useNavigation<NativeStackNavigationProp<ProfileStackParamList>>();

  return (
    <>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.scrollContent}
      >
        <Section style={styles.section}>
          <SectionHeader
            title={t('bookingsScreen.sectionTitle')}
            titleStyle={styles.sectionTitle}
            subtitle={t('bookingsScreen.sectionDescription')}
            subtitleStyle={styles.sectionSubtitle}
            ellipsizeTitle={false}
          />
          <OverviewList
            dividers
            emptyStateText={t('bookingsScreen.emptyState')}
            emptyStateCaption={t('bookingsScreen.emptyStateCaption')}
            emptyStateIcon={faTriangleExclamation}
            emptyStateIconSize={40}
            emptyStateSpacing={8}
            style={styles.list}
          >
            {/* No API endpoint lists the user's departmental space events
                yet: the list stays empty until the backend adds one. */}
          </OverviewList>
        </Section>
        <BottomBarSpacer />
      </ScrollView>
      <CtaButton
        action={() => {
          navigation.navigate('CalendarioSpaziStrutture');
        }}
        title={t('bookingsScreen.newBooking')}
        icon={faPlus}
      />
    </>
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
    scrollContent: {
      flexGrow: 1,
    },
    section: {
      marginTop: spacing[3],
    },
    list: {
      elevation: 0,
    },
    sectionTitle: {
      fontFamily: fontFamilies.heading,
      fontSize: fontSizes.md,
      fontWeight: fontWeights.bold,
      lineHeight: 20,
      color: colors.heading,
    },
    sectionSubtitle: {
      color: colors.prose,
      fontSize: fontSizes.xs,
      marginTop: spacing[1],
    },
  });
