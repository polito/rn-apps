import { CachesDirectoryPath, exists, unlink } from 'react-native-fs';

import { AuthApi } from '@polito/auth-api-client';
import { useQuery } from '@tanstack/react-query';

import { withNativeDownloader } from '../utils/apiDownload';

const PROFILE_PICTURE_QUERY_KEY = ['profilePicture'];

const getProfilePictureFileName = (username: string) => `${username}.jpg`;

export const useGetProfilePicture = (username?: string) =>
  useQuery({
    queryKey: [...PROFILE_PICTURE_QUERY_KEY, username],
    enabled: !!username,
    queryFn: () =>
      withNativeDownloader(
        AuthApi,
        client => client.getProfilePicture(),
        getProfilePictureFileName(username!),
      ),
    staleTime: Infinity,
    gcTime: Infinity,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

export const deleteProfilePictureFile = async (username: string) => {
  const path = `${CachesDirectoryPath}/${getProfilePictureFileName(username)}`;
  if (await exists(path)) {
    await unlink(path);
  }
};
