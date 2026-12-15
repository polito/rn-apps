import { useMemo } from 'react';

import { PeopleApi } from '@polito/student-api-client';
import { useQueries, useQuery } from '@tanstack/react-query';

import { ignoreNotFound, pluckData } from '../../../core/utils/queries';

const PEOPLE_QUERY_PREFIX = 'people';
const PERSON_QUERY_PREFIX = 'person';
const PERSON_PICTURE_QUERY_PREFIX = 'personPicture';

const usePeopleClient = (): PeopleApi => {
  return new PeopleApi();
};

export const useGetPeople = (search: string, enabled: boolean) => {
  const peopleClient = usePeopleClient();

  return useQuery({
    queryKey: [PEOPLE_QUERY_PREFIX, search],
    queryFn: () => peopleClient.getPeople({ search }).then(pluckData),
    enabled: enabled,
  });
};

export const getPersonKey = (personId: number) => [
  PERSON_QUERY_PREFIX,
  personId,
];

export const useGetPerson = (personId: number | undefined) => {
  const peopleClient = usePeopleClient();

  return useQuery({
    queryKey: getPersonKey(personId!),
    queryFn: () =>
      peopleClient
        .getPerson({ personId: personId! })
        .then(pluckData)
        .catch(ignoreNotFound),
    enabled: personId !== undefined,
    staleTime: Infinity,
  });
};

const blobToDataUri = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => resolve(reader.result as string);
    reader.readAsDataURL(blob);
  });

export const useGetPersonPicture = (personId: number | undefined) => {
  const peopleClient = usePeopleClient();

  return useQuery({
    queryKey: [PERSON_PICTURE_QUERY_PREFIX, personId],
    queryFn: () =>
      peopleClient
        .getPersonPicture({ personId: personId! })
        .then(blob => (blob.size ? blobToDataUri(blob) : null))
        .catch(ignoreNotFound),
    enabled: personId !== undefined,
    staleTime: Infinity,
  });
};

export const useGetPersons = (personIds: number[] | undefined) => {
  const peopleClient = usePeopleClient();

  const queries = useQueries({
    queries: (personIds ?? []).map(personId => ({
      queryKey: [PERSON_QUERY_PREFIX, personId],
      queryFn: () =>
        peopleClient
          .getPerson({ personId })
          .then(pluckData)
          .catch(ignoreNotFound),
      staleTime: Infinity,
    })),
  });

  const isLoading = useMemo(() => {
    if (!personIds) return true;
    return queries.some(q => q.isLoading);
  }, [personIds, queries]);

  return { isLoading, queries };
};
