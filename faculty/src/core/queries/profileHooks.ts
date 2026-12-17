import {
  FacultyProfileUpdateRequest,
  GeographyApi,
  ProfileApi,
  RoutesUploadFacultyCurriculumRequest,
} from '@polito/faculty-api-client';
import { pluckData } from '@polito/lib/core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

const PROFILE_QUERY_KEY = ['facultyProfile'];

const useProfileClient = (): ProfileApi => new ProfileApi();

const useGeographyClient = (): GeographyApi => new GeographyApi();

export const useGetFacultyProfile = () => {
  const profileClient = useProfileClient();

  return useQuery({
    queryKey: PROFILE_QUERY_KEY,
    queryFn: () => profileClient.routesGetFacultyProfile().then(pluckData),
  });
};

export const useUpdateFacultyProfile = () => {
  const profileClient = useProfileClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (facultyProfileUpdateRequest: FacultyProfileUpdateRequest) =>
      profileClient
        .routesUpdateFacultyProfile({ facultyProfileUpdateRequest })
        .then(pluckData),
    onSuccess: profile => queryClient.setQueryData(PROFILE_QUERY_KEY, profile),
  });
};

export const useSavePersonalContact = () => {
  const profileClient = useProfileClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      type,
      value,
      isNew,
    }: {
      type: string;
      value: string;
      isNew: boolean;
    }) =>
      isNew
        ? profileClient.routesCreatePersonalContact({
            createPersonalContactRequest: { type, value },
          })
        : profileClient.routesUpdatePersonalContact({
            contactType: type,
            updatePersonalContactRequest: { value },
          }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: PROFILE_QUERY_KEY }),
  });
};

export const useUploadFacultyCurriculum = () => {
  const profileClient = useProfileClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (request: RoutesUploadFacultyCurriculumRequest) =>
      profileClient.routesUploadFacultyCurriculum(request),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: PROFILE_QUERY_KEY }),
  });
};

export const useGetCountries = () => {
  const geographyClient = useGeographyClient();

  return useQuery({
    queryKey: ['countries'],
    queryFn: () => geographyClient.getCountries().then(pluckData),
    staleTime: Infinity,
  });
};

export const useGetItalianMunicipalities = (enabled: boolean) => {
  const geographyClient = useGeographyClient();

  return useQuery({
    queryKey: ['italianMunicipalities'],
    queryFn: () => geographyClient.getItalianMunicipalities().then(pluckData),
    staleTime: Infinity,
    enabled,
  });
};

export const useGetMunicipalityPostalCodes = (municipalityId?: string) => {
  const geographyClient = useGeographyClient();

  return useQuery({
    queryKey: ['municipalityPostalCodes', municipalityId],
    queryFn: () =>
      geographyClient
        .getMunicipalityPostalCodes({ municipalityId: municipalityId! })
        .then(pluckData),
    enabled: !!municipalityId,
    staleTime: Infinity,
  });
};
