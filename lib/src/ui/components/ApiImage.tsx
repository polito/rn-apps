import { ReactElement } from 'react';

import { useQuery } from '@tanstack/react-query';

import { Image, type ImageProps } from 'expo-image';

import {
  type ApiClass,
  withNativeDownloader,
} from '../../core/utils/apiDownload';

type Props<T, P> = Omit<ImageProps, 'source'> & {
  api: ApiClass<T>;
  request: (client: T, params: P) => Promise<unknown>;
  params: P;
  fileName: string;
  fallback?: ReactElement | null;
};

export const ApiImage = <T, P>({
  api,
  request,
  params,
  fileName,
  fallback = null,
  ...imageProps
}: Props<T, P>) => {
  const { data: uri } = useQuery({
    queryKey: ['apiImage', fileName],
    queryFn: () =>
      withNativeDownloader(api, client => request(client, params), fileName),
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
  });

  if (!uri) return fallback;

  return <Image {...imageProps} source={{ uri }} />;
};
