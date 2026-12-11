/* eslint-disable */
const {
  AndroidConfig,
  withAndroidManifest,
  withAndroidColors,
  withDangerousMod,
  withPlugins,
} = require('expo/config-plugins');

const fs = require('node:fs/promises');
const path = require('node:path');

const RESOURCE_NAME = 'firebase_notification';
const FCM_PREFIX = 'com.google.firebase.messaging';

const withNotificationManifest = config =>
  withAndroidManifest(config, config => {
    const { manifest } = config.modResults;
    const application =
      AndroidConfig.Manifest.getMainApplicationOrThrow(
        config.modResults,
      );

    manifest.$['xmlns:tools'] =
      'http://schemas.android.com/tools';

    for (const [name, resource] of [
      ['icon', `@drawable/${RESOURCE_NAME}`],
      ['color', `@color/${RESOURCE_NAME}`],
    ]) {
      const metadata =
        AndroidConfig.Manifest.addMetaDataItemToMainApplication(
          application,
          `${FCM_PREFIX}.default_notification_${name}`,
          resource,
          'resource',
        );

      const item = application['meta-data'].find(
        item =>
          item.$['android:name'] ===
          `${FCM_PREFIX}.default_notification_${name}`,
      );

      item.$['tools:replace'] = 'android:resource';
    }

    return config;
  });

const withNotificationColor = (config, { color }) =>
  withAndroidColors(config, config => {
    config.modResults = AndroidConfig.Colors.assignColorValue(
      config.modResults,
      {
        name: RESOURCE_NAME,
        value: color,
      },
    );

    return config;
  });

const withNotificationIcon = (config, { icon }) =>
  withDangerousMod(config, [
    'android',
    async config => {
      const { projectRoot, platformProjectRoot } =
        config.modRequest;

      const drawableDir = path.join(
        platformProjectRoot,
        'app/src/main/res/drawable',
      );

      await fs.mkdir(drawableDir, { recursive: true });

      await fs.copyFile(
        path.resolve(projectRoot, icon),
        path.join(drawableDir, `${RESOURCE_NAME}.png`),
      );

      return config;
    },
  ]);

module.exports = config => {
  const options = config.notification;

  if (!options?.icon || !options?.color) {
    throw new Error('Missing notification icon or color');
  }

  return withPlugins(config, [
    withNotificationManifest,
    [withNotificationColor, options],
    [withNotificationIcon, options],
  ]);
};
