import { useContext } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, StyleSheet, View } from 'react-native';

import {
  faChevronLeft,
  faChevronRight,
} from '@fortawesome/free-solid-svg-icons';
import { IconButton } from '@polito/lib/ui';
import { Text } from '@polito/lib/ui';
import { useTheme } from '@polito/lib/ui';
import { TranslucentView } from '@polito/lib/ui';
import { useStylesheet } from '@polito/lib/ui';
import { NavigationResponseFeature } from '@polito/places-api-client';

import { PlacesContext } from '../contexts/PlacesContext';
import { useGetCurrentCampus } from '../hooks/useGetCurrentCampus';

type Props = {
  pathFeatureCollection: NavigationResponseFeature[];
};

export const SubPathSelector = ({ pathFeatureCollection }: Props) => {
  const styles = useStylesheet(createStyles);
  const { selectedSegmentId, setSelectedSegmentId } = useContext(PlacesContext);
  const campusFloors = useGetCurrentCampus()?.floors;
  const { colors, palettes, spacing, dark } = useTheme();
  const { t } = useTranslation();
  const selectedIndex = pathFeatureCollection.findIndex(
    feature => feature.properties.segmentId === selectedSegmentId,
  );
  if (selectedIndex === -1) return null;

  const previous = pathFeatureCollection[selectedIndex - 1]?.properties;
  const current = pathFeatureCollection[selectedIndex].properties;
  const next = pathFeatureCollection[selectedIndex + 1]?.properties;
  const currentFloorName =
    campusFloors?.find(floor => floor.id === current.fn_fl_id)?.name ??
    current.fn_fl_id;
  const nextFloorName =
    campusFloors?.find(floor => floor.id === next?.fn_fl_id)?.name ??
    next?.fn_fl_id;

  return (
    <>
      <TranslucentView
        fallbackOpacity={1}
        style={[
          styles.subPathTransView,
          { backgroundColor: Platform.select({ android: colors.background }) },
        ]}
      />
      <View style={styles.subPathSelector}>
        <IconButton
          icon={faChevronLeft}
          size={spacing[6]}
          style={[styles.icon, { backgroundColor: colors.background }]}
          disabled={!previous}
          onPress={() => setSelectedSegmentId(previous?.segmentId)}
        />
        <View style={styles.container}>
          <Text
            style={[
              styles.floorIndicator,
              { color: dark ? palettes.text[200] : palettes.text[900] },
            ]}
            numberOfLines={2}
            ellipsizeMode="tail"
          >
            {currentFloorName}
          </Text>
          {current.isPrivate && (
            <Text
              style={[
                styles.privateIndicator,
                { color: dark ? palettes.text[200] : palettes.text[900] },
              ]}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {t('itineraryScreen.privateSection')}
            </Text>
          )}
          <Text
            style={[
              styles.instruction,
              { color: dark ? palettes.text[400] : palettes.text[700] },
            ]}
            numberOfLines={2}
            ellipsizeMode="tail"
          >
            {next
              ? nextFloorName && t('itineraryScreen.continueTo') + nextFloorName
              : t('itineraryScreen.continuteToDestination')}
            {next?.isPrivate &&
              (nextFloorName ? ' ' : '') + t('itineraryScreen.toPrivate')}
          </Text>
        </View>
        <IconButton
          icon={faChevronRight}
          size={spacing[6]}
          style={[styles.icon, { backgroundColor: colors.background }]}
          disabled={!next}
          onPress={() => setSelectedSegmentId(next?.segmentId)}
        />
      </View>
    </>
  );
};

const createStyles = () =>
  StyleSheet.create({
    subPathTransView: {
      position: 'absolute',
      borderRadius: 12,
      top: '35%',
    },
    subPathSelector: {
      display: 'flex',
      flexDirection: 'row',
      paddingHorizontal: '5%',
      paddingVertical: '3%',
      justifyContent: 'space-between',
      alignItems: 'center',
      alignSelf: 'stretch',
      borderRadius: 12,
      height: 'auto',
    },
    container: {
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      maxWidth: '60%',
    },
    floorIndicator: {
      textAlign: 'center',
      fontFamily: 'Montserrat',
      fontSize: 16,
      fontStyle: 'normal',
      fontWeight: 600,
    },
    privateIndicator: {
      textAlign: 'center',
      fontFamily: 'Montserrat',
      fontSize: 13,
      fontStyle: 'normal',
      fontWeight: 600,
    },
    instruction: {
      alignSelf: 'stretch',
      textAlign: 'center',
      fontFamily: 'Montserrat',
      fontSize: 16,
      fontStyle: 'normal',
      fontWeight: 400,
    },
    icon: {
      display: 'flex',
      padding: '5%',
      justifyContent: 'center',
      alignItems: 'center',
      borderRadius: 6,
    },
  });
