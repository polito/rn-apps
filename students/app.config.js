const createExpoConfig = require('../tools/scripts/cng/create-expo-config');

module.exports = createExpoConfig({
  name: 'PoliTO Students',
  slug: 'students',

  android: {
    package: 'it.polito.students',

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
    bundleIdentifier: 'it.polito.students',
    googleServicesFile: './GoogleService-Info.plist',
    buildNumber: '1',
    entitlements: {
      'aps-environment':
        process.env.NODE_ENV === 'production' ? 'production' : 'development',
    },
    infoPlist: {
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
    '@react-native-firebase/app',

    [
      '@sentry/react-native/expo',
      {
        url: 'https://sentry.k8s.polito.it/',
        project: 'students-app',
        organization: 'polito',
      },
    ],

    [
      require('../tools/scripts/cng/withFirebaseNotificationConfig'),
      {
        icon: './assets/icons/notification-icon.png',
        color: '#002B49',
      },
    ],
  ],
});
