// -----------------------------------------------------------------------------
// Shared fonts
// -----------------------------------------------------------------------------

const montserratFonts = [
  ['Regular', '400Regular'],
  ['Italic', '400Regular_Italic'],
  ['Medium', '500Medium'],
  ['MediumItalic', '500Medium_Italic'],
  ['SemiBold', '600SemiBold'],
  ['SemiBoldItalic', '600SemiBold_Italic'],
  ['Bold', '700Bold'],
  ['BoldItalic', '700Bold_Italic'],
  ['ExtraBold', '800ExtraBold'],
  ['ExtraBoldItalic', '800ExtraBold_Italic'],
].map(([face, variant]) => ({
  family: `Montserrat-${face}`,
  definition: {
    path: require.resolve(
      `@expo-google-fonts/montserrat/${variant}/Montserrat_${variant}.ttf`,
    ),
    weight: parseInt(variant, 10),
    style: variant.endsWith('_Italic') ? 'italic' : 'normal',
  },
}));

const montserratDefinitions = montserratFonts.map(
  ({ definition }) => definition,
);

const fontPlugin = [
  'expo-font',
  {
    ios: {
      fonts: montserratDefinitions.map(({ path }) => path),
    },
    android: {
      fonts: [
        {
          fontFamily: 'Montserrat',
          fontDefinitions: montserratDefinitions,
        },
        ...montserratFonts.map(({ family, definition }) => ({
          fontFamily: family,
          fontDefinitions:
            family === 'Montserrat-Regular'
              ? montserratDefinitions
              : [definition],
        })),
      ],
    },
  },
];

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

function deepMerge(target = {}, source = {}) {
  const result = { ...target };

  for (const [key, value] of Object.entries(source)) {
    if (
      value !== null &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      result[key] !== null &&
      typeof result[key] === 'object' &&
      !Array.isArray(result[key])
    ) {
      result[key] = deepMerge(result[key], value);
    } else {
      result[key] = value;
    }
  }

  return result;
}

// -----------------------------------------------------------------------------
// Expo config factory
// -----------------------------------------------------------------------------

module.exports = function createExpoConfig(appOverrides) {
  return ({ config }) => {
    const isProd = process.env.NODE_ENV === 'production';

    const {
      name,
      slug,
      android = {},
      ios = {},
      plugins = [],
      ...otherOverrides
    } = appOverrides;

    const appName = isProd ? name : `${name} [DEV]`;

    // -------------------------------------------------------------------------
    // App icons
    // -------------------------------------------------------------------------

    const appIcon = isProd
      ? './assets/icons/ic_launcher.png'
      : './assets/icons/ic_launcher_dev.png';

    const adaptiveIconForeground = isProd
      ? './assets/icons/ic_launcher_foreground.png'
      : './assets/icons/ic_launcher_foreground_dev.png';

    const androidPackage = isProd ? android.package : `${android.package}.dev`;

    const iosBundleIdentifier = isProd
      ? ios.bundleIdentifier
      : `${ios.bundleIdentifier}-dev`;

    // -------------------------------------------------------------------------
    // Shared plugins
    // -------------------------------------------------------------------------

    const commonPlugins = [
      '@rnrepo/expo-config-plugin',
      'expo-asset',
      fontPlugin,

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

      'react-native-edge-to-edge',

      [
        '@rnmapbox/maps',
        {
          RNMapboxMapsImpl: 'mapbox',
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

      '../tools/scripts/cng/withAndroidManifestConfig.js',
      '../tools/scripts/cng/withAndroidGradleHeap.js',
    ];

    // -------------------------------------------------------------------------
    // Android
    // -------------------------------------------------------------------------

    const androidConfig = deepMerge(config.android ?? {}, {
      ...android,
      package: androidPackage,
      allowBackup: false,
      softwareKeyboardLayoutMode: 'resize',
      adaptiveIcon: {
        ...android.adaptiveIcon,
        foregroundImage: adaptiveIconForeground,
        backgroundColor: '#002B49',
      },
    });

    // -------------------------------------------------------------------------
    // iOS
    // -------------------------------------------------------------------------

    const iosConfig = deepMerge(config.ios ?? {}, {
      ...ios,

      bundleIdentifier: iosBundleIdentifier,

      supportsTablet: true,
      icon: appIcon,

      infoPlist: {
        CFBundleName: appName,
        ...ios.infoPlist,
      },
    });

    // -------------------------------------------------------------------------
    // Final config
    // -------------------------------------------------------------------------

    return {
      ...config,
      ...otherOverrides,

      name: appName,
      slug,
      scheme: 'polito',
      icon: appIcon,

      primaryColor: '#002B49',
      backgroundColor: '#002B49',
      jsEngine: 'hermes',

      android: androidConfig,
      ios: iosConfig,

      plugins: [...commonPlugins, ...plugins],
    };
  };
};
