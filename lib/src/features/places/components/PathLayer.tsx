import React, { useContext } from 'react';

import { lightTheme } from '@polito/lib/ui';
import { NavigationResponseFeature } from '@polito/places-api-client';
import { LineLayer, ShapeSource, SymbolLayer } from '@rnmapbox/maps';

import { PlacesContext } from '../contexts/PlacesContext';
import { useGetCurrentCampus } from '../hooks/useGetCurrentCampus';
import { getIcon } from '../utils/getIconPath';

type Props = {
  pathFeatureCollection: NavigationResponseFeature[];
};

export const PathLayer = ({ pathFeatureCollection }: Props) => {
  const { selectedSegmentId } = useContext(PlacesContext);
  const campusFloors = useGetCurrentCampus()?.floors;

  const handleOpacity = (segmentId: number) =>
    selectedSegmentId === segmentId ? 1 : 0.3;

  return pathFeatureCollection?.length > 0 ? (
    <React.Fragment>
      {pathFeatureCollection.map((feature, index) => {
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
                  ...styles.line,
                  lineOpacity: handleOpacity(segmentId),
                  ...(privateSegment && { lineDasharray: [2, 2] }),
                }}
              />
            </ShapeSource>
            {selectedSegmentId === segmentId && (
              <>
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
                    style={
                      index === 0
                        ? styles.startIcon
                        : privateSegment
                          ? { ...styles.icon, iconImage: 'private_access' }
                          : styles.startIcon
                    }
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
                        !privateSegment ||
                        index === pathFeatureCollection.length - 1
                          ? getIcon(index, campusFloors, pathFeatureCollection)
                          : undefined,
                    }}
                  />
                </ShapeSource>
              </>
            )}
          </React.Fragment>
        );
      })}
    </React.Fragment>
  ) : null;
};

const styles = {
  line: {
    lineColor: lightTheme.palettes.orange[600],
    lineWidth: 8,
    lineCap: 'round' as const,
    lineJoin: 'round' as const,
  },
  startIcon: {
    iconImage: 'start',
    iconSize: 0.35,
    iconAllowOverlap: true,
  },
  icon: {
    iconSize: 0.45,
    iconAllowOverlap: true,
  },
};
