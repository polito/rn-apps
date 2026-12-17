const os = require('node:os');
const { AndroidConfig, withGradleProperties } = require('expo/config-plugins');

module.exports = config =>
  withGradleProperties(config, cfg => {
    const ncpu = os.availableParallelism();
    const workers = Math.max(1, Math.floor(ncpu * 0.8));

    const properties = {
      'org.gradle.jvmargs': '-Xmx4096m -XX:MaxMetaspaceSize=512m',
      'org.gradle.workers.max': String(workers),
      'org.gradle.priority': 'normal',
      'org.gradle.parallel': 'true',
      'org.gradle.caching': 'true',
    };

    for (const [key, value] of Object.entries(properties)) {
      AndroidConfig.BuildProperties.updateAndroidBuildProperty(
        cfg.modResults,
        key,
        value,
      );
    }

    return cfg;
  });
