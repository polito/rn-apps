export {
  Configuration as PlacesApiConfiguration,
  DefaultConfig as PlacesApiConfig,
} from '@polito/places-api-client';

export {
  PlacesNavigator,
  type PlacesStackParamList,
} from './components/PlacesNavigator';
export { PlacesListItem } from './components/PlacesListItem';
export { useGetCurrentCampus } from './hooks/useGetCurrentCampus';
export { resolvePlaceId } from './utils/resolvePlaceId';
export { useGetSites, useGetPlace } from './queries/placesHooks';
