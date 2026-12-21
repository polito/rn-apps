import React, { useLayoutEffect } from 'react';
import { SharedValue } from 'react-native-reanimated';

import { courseColors } from '@polito/lib/features/courses';
import { NavigationResponse } from '@polito/places-api-client';
import { LineLayer, ShapeSource, SymbolLayer } from '@rnmapbox/maps';

import { useGetCurrentCampus } from '../hooks/useGetCurrentCampus';
import { getCoordinatesBounds } from '../utils/getCoordinatesBounds';
import { getIcon } from '../utils/getIconPath';
import { MapNavigationProp } from './MapNavigator';
import { PlacesStackParamList } from './PlacesNavigator';

type Props = {
  pathFeat: NavigationResponse;
  bottomSheetHeight: SharedValue<number>;
  navigation: MapNavigationProp<PlacesStackParamList, 'Indications', undefined>;
};

export const PreViewPathLayer = ({
  pathFeat,
  bottomSheetHeight,
  navigation,
}: Props) => {
  useLayoutEffect(() => {
    if (!pathFeat?.features?.length) return;

    const coordinates = pathFeat.features.flatMap(
      feat => feat.geometry.coordinates as [number, number][],
    );

    if (!coordinates.length) return;

    const bounds = getCoordinatesBounds(coordinates);

    navigation.setOptions({
      mapOptions: {
        camera: {
          bounds: {
            ne: bounds.ne,
            sw: bounds.sw,
            paddingTop: 90,
            paddingLeft: 90,
            paddingRight: 90,
            paddingBottom: bottomSheetHeight.value,
          },
          animationDuration: 1200,
        },
      },
    });
  }, [pathFeat, navigation, bottomSheetHeight]);

  const campusFloors = useGetCurrentCampus()?.floors;

  return (
    <>
      {pathFeat.features.map((feature, index) => {
        const {
          startPoint: { coordinates: startP },
          endPoint: { coordinates: endP },
          segmentId,
          isPrivate: privateSegment,
        } = feature.properties;

        return (
          <React.Fragment key={`path-fragment-${segmentId}`}>
            <ShapeSource id={`line-source-${segmentId}`} shape={feature}>
              <LineLayer
                id={`line-layer-${segmentId}`}
                style={{
                  lineWidth: 8,
                  lineCap: 'round' as const,
                  lineJoin: 'round' as const,
                  lineOpacity: 1,
                  lineColor:
                    courseColors[segmentId % courseColors.length].color,
                  ...(privateSegment && { lineDasharray: [2, 2] }),
                }}
              />
            </ShapeSource>
            <ShapeSource
              id={`start-point-source-${segmentId}`}
              shape={{
                type: 'FeatureCollection',
                features: [
                  {
                    type: 'Feature',
                    geometry: { type: 'Point', coordinates: startP },
                    properties: {},
                  },
                ],
              }}
            >
              <SymbolLayer
                id={`start-point-layer-${segmentId}`}
                style={{
                  ...styles.startIcon,
                  iconImage:
                    index === 0
                      ? 'start_selection'
                      : !privateSegment
                        ? 'start'
                        : 'private_access',
                }}
              />
            </ShapeSource>

            <ShapeSource
              id={`end-point-source-${segmentId}`}
              shape={{
                type: 'FeatureCollection',
                features: [
                  {
                    type: 'Feature',
                    geometry: { type: 'Point', coordinates: endP },
                    properties: {},
                  },
                ],
              }}
            >
              <SymbolLayer
                id={`end-point-layer-${segmentId}`}
                style={{
                  ...styles.icon,
                  iconImage:
                    index === pathFeat.features.length - 1
                      ? 'destination_selection'
                      : !privateSegment
                        ? getIcon(index, campusFloors, pathFeat.features)
                        : 'start',
                }}
              />
            </ShapeSource>
          </React.Fragment>
        );
      })}
    </>
  );
};

const styles = {
  startIcon: {
    iconSize: 0.35,
    iconAllowOverlap: true,
  },
  icon: {
    iconSize: 0.45,
    iconAllowOverlap: true,
  },
};
