import { useMemo } from 'react';

import { useGetBuildings, useGetPlaces } from '../queries/placesHooks';
import { SearchPlace } from '../types';

interface UseSearchPlacesOptions {
  search?: string;
  siteId?: string;
  floorId?: string;
  categoryId?: string;
  subCategoryId?: string;
}

export const useSearchPlaces = ({
  siteId,
  search,
  floorId,
  categoryId,
  subCategoryId,
}: UseSearchPlacesOptions): {
  data: SearchPlace[];
  isLoading: boolean;
  /** Set when a search failed and there is nothing to show */
  error: Error | null;
  refetch: () => void;
} => {
  const buildingsQuery = useGetBuildings({
    siteId,
    search,
    placeCategoryId: categoryId,
    placeSubCategoryId: subCategoryId ? [subCategoryId] : undefined,
  });
  const placesQuery = useGetPlaces({
    search: search || undefined,
    siteId,
    floorId: search ? undefined : floorId,
    placeCategoryId: categoryId,
    placeSubCategoryId: subCategoryId ? [subCategoryId] : undefined,
  });
  const data = useMemo(() => {
    return [
      ...(placesQuery.data?.data ?? []),
      ...(buildingsQuery.data?.data ?? []),
    ];
  }, [buildingsQuery.data?.data, placesQuery.data?.data]);
  return {
    data,
    isLoading: buildingsQuery.isLoading || placesQuery.isLoading,
    error:
      data.length === 0 ? (placesQuery.error ?? buildingsQuery.error) : null,
    refetch: () => {
      if (placesQuery.error) placesQuery.refetch();
      if (buildingsQuery.error) buildingsQuery.refetch();
    },
  };
};
