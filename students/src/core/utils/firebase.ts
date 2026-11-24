import { getMessaging, getToken } from '@react-native-firebase/messaging';

/** Rejects on devices without push support, e.g. without Google services */
export const getFcmToken = () => getToken(getMessaging());
