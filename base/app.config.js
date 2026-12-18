const createExpoConfig = require('../tools/scripts/cng/create-expo-config');

module.exports = createExpoConfig({
  name: 'PoliTO Base',
  slug: 'base',

  android: {
    package: 'it.polito.base',

    intentFilters: [
      {
        action: 'VIEW',
        autoVerify: false,
        data: [
          {
            scheme: 'polito',
            host: 'base',
          },
        ],
        category: ['DEFAULT', 'BROWSABLE'],
      },
    ],
  },

  ios: {
    bundleIdentifier: 'it.polito.base',
    buildNumber: '1',
  },

  plugins: [
    [
      '@sentry/react-native/expo',
      {
        url: 'https://sentry.k8s.polito.it/',
        project: 'base-app',
        organization: 'polito',
      },
    ],
  ],
});
