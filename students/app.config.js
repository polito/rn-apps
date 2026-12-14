const montserratVariants = {
  Regular: '400Regular',
  Italic: '400Regular_Italic',
  Medium: '500Medium',
  MediumItalic: '500Medium_Italic',
  SemiBold: '600SemiBold',
  SemiBoldItalic: '600SemiBold_Italic',
  Bold: '700Bold',
  BoldItalic: '700Bold_Italic',
  ExtraBold: '800ExtraBold',
  ExtraBoldItalic: '800ExtraBold_Italic',
};

const montserratFonts = Object.entries(montserratVariants).map(
  ([name, variant]) => ({
    fontFamily: `Montserrat-${name}`,
    weight: parseInt(variant, 10),
    style: variant.endsWith('_Italic') ? 'italic' : 'normal',
    path: require.resolve(
      `@expo-google-fonts/montserrat/${variant}/Montserrat_${variant}.ttf`,
    ),
  }),
);

module.exports = () => {
  const isDev = process.env.NODE_ENV !== 'production';

  const iconPath = isDev
    ? './assets/icons/ic_launcher_dev.png'
    : './assets/icons/ic_launcher.png';

  const androidForegroundIcon = isDev
    ? './assets/icons/ic_launcher_foreground_dev.png'
    : './assets/icons/ic_launcher_foreground.png';

  const appName = isDev ? 'PoliTO Students [DEV]' : 'PoliTO Students';

  return {
    expo: {
      name: appName,
      slug: 'students',
      scheme: 'polito',
      icon: iconPath,
      primaryColor: '#002B49',
      backgroundColor: '#002B49',
      android: {
        package: isDev ? 'it.polito.students.dev' : 'it.polito.students',
        allowBackup: false,
        softwareKeyboardLayoutMode: 'resize',
        adaptiveIcon: {
          foregroundImage: androidForegroundIcon,
          backgroundColor: '#002B49',
        },
        googleServicesFile: './google-services.json',
        permissions: [
          'android.permission.CAMERA',
          'android.permission.ACCESS_COARSE_LOCATION',
          'android.permission.ACCESS_FINE_LOCATION',
          'android.permission.READ_EXTERNAL_STORAGE',
          'android.permission.WRITE_EXTERNAL_STORAGE',
        ],
        intentFilters: [
          {
            action: 'VIEW',
            autoVerify: false,
            data: [
              {
                scheme: 'polito',
                host: 'students',
              },
            ],
            category: ['DEFAULT', 'BROWSABLE'],
          },
        ],
      },
      ios: {
        bundleIdentifier: isDev
          ? 'it.polito.students-dev'
          : 'it.polito.students',
        buildNumber: '1',
        icon: iconPath,
        googleServicesFile: './GoogleService-Info.plist',
        infoPlist: {
          CFBundleName: appName,
          NSCameraUsageDescription: 'Scan documents',
          NSFaceIDUsageDescription:
            'Save PoliTO Authenticator MFA private key in Secure Enclave',
          NSLocationWhenInUseUsageDescription:
            'Access to current position to check-in bookings',
          NSLocationAlwaysAndWhenInUseUsageDescription:
            'Access to current position to check-in bookings',
          NSPhotoLibraryUsageDescription:
            'Scan documents and pick images for assignments and ticket attachments',

          UIFileSharingEnabled: true,
          UISupportsDocumentBrowser: true,
          LSSupportsOpeningDocumentsInPlace: true,
          UIBackgroundModes: ['fetch', 'remote-notification', 'audio'],
          UIViewControllerBasedStatusBarAppearance: false,
        },
      },
      plugins: [
        '@rnrepo/expo-config-plugin',
        'expo-asset',
        [
          'expo-font',
          {
            ios: {
              fonts: montserratFonts.map(({ path }) => path),
            },
            android: {
              fonts: [
                {
                  fontFamily: 'Montserrat',
                  fontDefinitions: montserratFonts.map(
                    ({ path, weight, style }) => ({
                      path,
                      weight,
                      style,
                    }),
                  ),
                },
                ...montserratFonts.map(
                  ({ fontFamily, path, weight, style }) => ({
                    fontFamily,
                    fontDefinitions: [{ path, weight, style }],
                  }),
                ),
              ],
            },
          },
        ],
        [
          'expo-splash-screen',
          {
            image: './assets/splash/logo_blue.png',
            backgroundColor: '#F0F3F5',
            dark: {
              image: './assets/splash/logo_white.png',
              backgroundColor: '#002B49',
            },
            android: {
              imageWidth: 150,
            },
            ios: {
              imageWidth: 200,
            },
          },
        ],
        [
          '@sentry/react-native/expo',
          {
            url: 'https://sentry.k8s.polito.it/',
            project: 'students-app',
            organization: 'polito',
          },
        ],
        'react-native-edge-to-edge',
        '@react-native-firebase/app',
        [
          '@rnmapbox/maps',
          {
            RNMapboxMapsImpl: 'mapbox',
            RNMapboxMapsDownloadToken: process.env.MAPBOX_TOKEN,
          },
        ],
        [
          'expo-build-properties',
          {
            ios: {
              useFrameworks: 'static',
              forceStaticLinking: ['RNFBApp', 'RNFBMessaging'],
            },
          },
        ],
        [
          '../tools/CNGscripts/withFirebaseNotificationConfig.js',
          {
            icon: './assets/icons/notification-icon.png',
            color: '#002B49',
          },
        ],
        '../tools/CNGscripts/withAndroidManifestConfig.js',
        '../tools/CNGscripts/withAndroidGradleHeap.js',
      ],
    },
  };
};
