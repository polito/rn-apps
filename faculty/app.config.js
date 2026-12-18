const createExpoConfig = require('../tools/scripts/cng/create-expo-config');

module.exports = createExpoConfig({
  name: 'PoliTO Faculty',
  slug: 'faculty',

  android: {
    package: 'it.polito.faculty',

    intentFilters: [
      {
        action: 'VIEW',
        autoVerify: false,
        data: [
          {
            scheme: 'polito',
            host: 'faculty',
          },
        ],
        category: ['DEFAULT', 'BROWSABLE'],
      },
    ],
  },

  ios: {
    bundleIdentifier: 'it.polito.faculty',
    buildNumber: '1',
    infoPlist: {
      NSLocationWhenInUseUsageDescription:
        'Show your position on the campus map and find nearby emergency sites',
      UIViewControllerBasedStatusBarAppearance: false,
    },
  },

  plugins: [
    [
      '@sentry/react-native/expo',
      {
        url: 'https://sentry.k8s.polito.it/',
        project: 'faculty-app',
        organization: 'polito',
      },
    ],
  ],
});
