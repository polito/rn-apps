import { Floor, NavigationResponseFeature } from '@polito/places-api-client';

export const getIcon = (
  index: number,
  floors: Floor[] | undefined,
  pathFeatureCollection: NavigationResponseFeature[],
) => {
  if (index >= pathFeatureCollection.length - 1) return 'destination';

  const currentFloor = floors?.find(
    floor => floor.id === pathFeatureCollection[index].properties.fn_fl_id,
  );
  const nextFloor = floors?.find(
    floor => floor.id === pathFeatureCollection[index + 1].properties.fn_fl_id,
  );

  if (currentFloor && nextFloor) {
    return currentFloor.level > nextFloor.level
      ? 'down'
      : pathFeatureCollection[index + 1].properties.isPrivate
        ? 'private_access'
        : 'up';
  }

  return 'start';
};
