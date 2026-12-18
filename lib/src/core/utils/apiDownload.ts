import { Platform } from 'react-native';
import { CachesDirectoryPath, downloadFile } from 'react-native-fs';

import { Configuration, DefaultConfig } from '@polito/student-api-client';

export type ApiClass<T> = new (config: never) => T;

export const withNativeDownloader = async <T>(
  api: ApiClass<T>,
  request: (client: T) => Promise<unknown>,
  fileName: string,
): Promise<string> => {
  const toFile = `${CachesDirectoryPath.replace(/\/+$/, '')}/${fileName}`;
  const client = new api(
    new Configuration({
      basePath: DefaultConfig.basePath,
      accessToken: DefaultConfig.accessToken,
      headers: DefaultConfig.headers,
      fetchApi: async (input: string, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : String(input);
        const headers: Record<string, string> = {};
        new Headers(init?.headers).forEach((value, key) => {
          headers[key] = value;
        });
        const { statusCode } = await downloadFile({
          fromUrl: url,
          toFile,
          headers,
        }).promise;
        if (statusCode !== 200) {
          throw new Error(`Native download failed with status ${statusCode}`);
        }
        return new Response(new Blob(), { status: statusCode });
      },
    }) as never,
  );
  await request(client);
  return Platform.select({ android: 'file://', ios: '' }) + toFile;
};
