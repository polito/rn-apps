import { BackgroundLayer, RasterLayer, RasterSource } from '@rnmapbox/maps';

import { useTheme } from '../../../ui/hooks/useTheme';
import { INTERIORS_MIN_ZOOM, MAX_ZOOM, RASTER_TILE_SIZE } from '../constants';

export interface IndoorMapLayerProps {
  floorId?: string;
}

export const IndoorMapLayer = ({ floorId }: IndoorMapLayerProps) => {
  const { dark } = useTheme();

  const colorScheme = dark ? 'dark' : 'light';
  const tileFloorId = floorId?.toLowerCase();

  return (
    <>
      {/* Map overlays use this layer for ordering, including when no floor is selected. */}
      <BackgroundLayer
        id="indoor"
        aboveLayerID="outdoor"
        style={{ backgroundOpacity: 0 }}
      />
      {tileFloorId && (
        <RasterSource
          key={`indoorSource:${colorScheme}:${tileFloorId}`}
          id="indoorSource"
          tileUrlTemplates={[
            `https://app.didattica.polito.it/tiles/int-${colorScheme}-${tileFloorId}/{z}/{x}/{y}.png`,
          ]}
          tileSize={RASTER_TILE_SIZE}
          maxZoomLevel={MAX_ZOOM}
          minZoomLevel={INTERIORS_MIN_ZOOM}
        >
          <RasterLayer
            id="indoorTiles"
            belowLayerID="indoor"
            style={{ rasterOpacity: 1 }}
          />
        </RasterSource>
      )}
    </>
  );
};
