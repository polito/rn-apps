/* eslint-disable */
const { withAndroidManifest } = require('expo/config-plugins');

module.exports = config =>
  withAndroidManifest(config, config => {
    const { manifest } = config.modResults;

    const features = (manifest['uses-feature'] ??= []);
    const camera = features.find(
      feature =>
        feature.$['android:name'] === 'android.hardware.camera',
    );

    if (camera) {
      camera.$['android:required'] = 'false';
    } else {
      features.push({
        $: {
          'android:name': 'android.hardware.camera',
          'android:required': 'false',
        },
      });
    }

    const queries = (manifest.queries ??= []);
    const hasViewIntent = queries.some(query =>
      query.intent?.some(
        intent =>
          intent.action?.some(
            action =>
              action.$['android:name'] ===
              'android.intent.action.VIEW',
          ) &&
          intent.data?.some(
            data => data.$['android:mimeType'] === '*/*',
          ),
      ),
    );

    if (!hasViewIntent) {
      queries.push({
        intent: [
          {
            action: [
              { $: { 'android:name': 'android.intent.action.VIEW' } },
            ],
            data: [
              { $: { 'android:mimeType': '*/*' } },
            ],
          },
        ],
      });
    }

    return config;
  });
