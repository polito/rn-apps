const { AndroidConfig, withGradleProperties } = require('expo/config-plugins');

module.exports = config =>
  withGradleProperties(config, config => {
    AndroidConfig.BuildProperties.updateAndroidBuildProperty(
      config.modResults,
      'org.gradle.jvmargs',
      '-Xmx4096m -XX:MaxMetaspaceSize=512m',
    );
    return config;
  });
