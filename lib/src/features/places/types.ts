// TODO(map-api): Import this model from @polito/map-client when available.
import { Building, PlaceOverview } from '@polito/api-client';

export type SearchPlace = PlaceOverview | Building;

export const isPlace = (
  placeOrBuilding: SearchPlace,
): placeOrBuilding is PlaceOverview => 'room' in placeOrBuilding;

export type NavigationPlaceType = {
  placeId: string;
  namePlace: string;
};

export type NavField = 'start' | 'destination';
