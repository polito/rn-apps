import { File, Paths } from 'expo-file-system';

export const getProfilePictureFileName = (username: string) =>
  `${username}.jpg`;

export const deleteProfilePictureFile = (username: string) => {
  const file = new File(Paths.cache, getProfilePictureFileName(username));
  if (file.exists) {
    file.delete();
  }
};
