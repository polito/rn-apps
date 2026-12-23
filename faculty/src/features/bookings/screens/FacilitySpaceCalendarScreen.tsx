import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { faCity, faMap } from '@fortawesome/free-solid-svg-icons';
import {
  CtaButton,
  ListItem,
  OverviewList,
  RefreshControl,
  Section,
  SectionHeader,
  Theme,
  useHideTabs,
  useStylesheet,
  useTheme,
} from '@polito/lib/ui';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { useGetInterdepartmentalSpaces } from '../../../core/queries/departmentalSpacesHooks';
import { ProfileStackParamList } from '../../../screens/Servizi/ServiceNavigator';
import { RadioIndicator } from '../components/RadioIndicator';
import { SelectMenuField } from '../components/SelectMenuField';

/** The chosen value if it is still an option, otherwise the first option. */
const pickOption = <T,>(options: T[], chosen: T | undefined) =>
  chosen !== undefined && options.includes(chosen) ? chosen : options[0];

export const FacilitySpaceCalendarScreen = () => {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const styles = useStylesheet(createStyles);
  const { bottom } = useSafeAreaInsets();
  const navigation =
    useNavigation<NativeStackNavigationProp<ProfileStackParamList>>();
  const spacesQuery = useGetInterdepartmentalSpaces();
  const { data: filter, isLoading } = spacesQuery;

  useHideTabs(undefined, undefined, { hideOnIos: true });

  const [site, setSite] = useState<string>();
  const [location, setLocation] = useState<string>();
  const [selectedSpaceId, setSelectedSpaceId] = useState<string>();

  // Each choice falls back to the first option, so switching city never
  // leaves a campus (or a space) that does not belong to it.
  const sites = useMemo(() => filter?.sites ?? [], [filter]);
  const currentSite = pickOption(sites, site);

  const locations = useMemo(
    () => [
      ...new Set(
        (filter?.rooms ?? [])
          .filter(room => room.site === currentSite)
          .map(room => room.location),
      ),
    ],
    [filter, currentSite],
  );
  const currentLocation = pickOption(locations, location);

  const filteredRooms = useMemo(
    () =>
      (filter?.rooms ?? []).filter(
        room => room.site === currentSite && room.location === currentLocation,
      ),
    [filter, currentSite, currentLocation],
  );
  const currentSpaceId = pickOption(
    filteredRooms.map(room => room.id),
    selectedSpaceId,
  );

  const siteActions = useMemo(
    () => sites.map(item => ({ id: item, title: item })),
    [sites],
  );

  const locationActions = useMemo(
    () => locations.map(item => ({ id: item, title: item })),
    [locations],
  );

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.scroll}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl queries={[spacesQuery]} manual />}
      >
        {!!currentSite && !!currentLocation && (
          <OverviewList style={styles.filtersList} dividers>
            <SelectMenuField
              inverted
              icon={faMap}
              title={t('common.location')}
              value={currentSite}
              options={siteActions}
              onSelect={setSite}
              iconSize={24}
              containerStyle={styles.listItem}
            />
            <SelectMenuField
              inverted
              icon={faCity}
              title={t('common.campus')}
              value={currentLocation}
              options={locationActions}
              onSelect={setLocation}
              iconSize={24}
              containerStyle={styles.listItem}
            />
          </OverviewList>
        )}

        <Section style={styles.section}>
          <SectionHeader
            title={t('bookingsScreen.chooseASpace')}
            titleStyle={styles.sectionTitle}
            ellipsizeTitle={false}
            separator={false}
          />
          <View accessibilityRole="radiogroup">
            <OverviewList
              style={styles.spacesList}
              loading={isLoading}
              dividers
              emptyStateText={t('common.notFound')}
            >
              {filteredRooms.map(space => (
                <ListItem
                  key={space.id}
                  title={space.name}
                  titleStyle={styles.listTitle}
                  subtitle={t('bookingsScreen.seats', {
                    count: space.numSeats,
                  })}
                  subtitleStyle={styles.listSubtitle}
                  subtitleProps={{ numberOfLines: 1 }}
                  containerStyle={styles.listItem}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: space.id === currentSpaceId }}
                  onPress={() => setSelectedSpaceId(space.id)}
                  trailingItem={
                    <RadioIndicator selected={space.id === currentSpaceId} />
                  }
                />
              ))}
            </OverviewList>
          </View>
        </Section>
      </ScrollView>

      <CtaButton
        title={t('bookingsScreen.showCalendar')}
        action={() =>
          currentSpaceId &&
          navigation.navigate('VistaCalendarioSpazio', {
            spaceId: currentSpaceId,
          })
        }
        disabled={!currentSpaceId}
        absolute={false}
        containerStyle={{ paddingBottom: bottom + spacing[4] }}
      />
    </View>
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
    screen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    scroll: {
      flex: 1,
    },
    scrollContent: {
      flexGrow: 1,
      paddingTop: spacing[3],
      paddingBottom: spacing[4],
      gap: spacing[5],
    },
    filtersList: {
      marginBottom: 0,
      elevation: 0,
    },
    section: {
      marginBottom: 0,
      gap: spacing[1],
    },
    sectionTitle: {
      fontFamily: fontFamilies.heading,
      fontSize: fontSizes.md,
      fontWeight: fontWeights.bold,
      lineHeight: 20,
      color: colors.heading,
    },
    listItem: {
      minHeight: 52,
      paddingVertical: spacing[1],
      paddingHorizontal: spacing[4],
    },
    spacesList: {
      marginBottom: 0,
      elevation: 0,
    },
    // Android ignores semibold/medium weights on the Regular font family,
    // so the matching families are used.
    listTitle: {
      flex: 0,
      overflow: 'hidden',
      fontFamily: fontFamilies.heading,
      fontSize: fontSizes.sm,
      fontWeight: fontWeights.semibold,
      lineHeight: 20,
      color: colors.title,
      marginBottom: 0,
    },
    listSubtitle: {
      overflow: 'hidden',
      fontFamily: fontFamilies.title,
      fontSize: fontSizes.xs,
      fontWeight: fontWeights.medium,
      lineHeight: 16,
      color: colors.prose,
    },
  });
