/**
 * ============================================================================
 * 🚀 NTLUNCHER RELEASE ORCHESTRATOR (modeled on shareMyRide)
 * ============================================================================
 *
 * Targets:
 * - prod / both : Bump version + versionCode, clean, build AAB + APKs
 * - aab         : Bump version + versionCode, clean, build release AAB
 * - apk         : Bump version + versionCode, clean, build release APKs
 * - clean       : Deep-clean Android Gradle/CMake caches
 *
 * Flags:
 * - --dry-run / -d : Preview steps without modifying files or building
 */

const {rl, gradlew, run} = require('./release/utils');
const {
  cleanAndroid,
  revealInFinder,
  getApkOutputPath,
  AAB_PATH,
} = require('./release/android');
const {
  handleVersionName,
  handleAndroidVersionCode,
} = require('./release/versioning');

const main = async () => {
  process.env.NODE_ENV = 'production';
  process.env.BABEL_ENV = 'production';

  const target = process.argv[2];

  if (!target) {
    console.error(
      '❌ Please pass a target: prod, aab, apk, clean, or dry-run',
    );
    process.exit(1);
  }

  try {
    if (target === 'clean') {
      cleanAndroid();
    } else if (
      target === 'prod' ||
      target === 'both' ||
      target === 'all' ||
      target === 'production' ||
      target === 'dry-run'
    ) {
      console.log('\n🌟 --- NTLuncher Production Release (AAB + APK) ---');
      await handleVersionName();
      await handleAndroidVersionCode();
      cleanAndroid();
      run(`cd android && ${gradlew} bundleRelease --no-daemon`);
      run(
        `cd android && ${gradlew} assembleRelease --no-daemon -PreactNativeArchitectures=armeabi-v7a,arm64-v8a`,
      );
      const apkPath = getApkOutputPath();
      console.log('\n🎉 --- Production Builds Ready! ---');
      console.log(`📦 Android AAB: ${AAB_PATH}`);
      console.log(`📱 Android APK: ${apkPath}`);
      revealInFinder(AAB_PATH);
    } else if (target === 'aab') {
      console.log('\n📦 --- Production AAB Build ---');
      await handleVersionName();
      await handleAndroidVersionCode();
      cleanAndroid();
      run(`cd android && ${gradlew} bundleRelease --no-daemon`);
      console.log(`✅ AAB generated at: ${AAB_PATH}`);
      revealInFinder(AAB_PATH);
    } else if (target === 'apk') {
      console.log('\n📱 --- Release APK Build ---');
      await handleVersionName();
      await handleAndroidVersionCode();
      cleanAndroid();
      run(
        `cd android && ${gradlew} assembleRelease --no-daemon -PreactNativeArchitectures=armeabi-v7a,arm64-v8a`,
      );
      const apkPath = getApkOutputPath();
      console.log(`✅ APK generated at: ${apkPath}`);
      revealInFinder(apkPath);
    } else {
      console.error(`❌ Unknown target: ${target}`);
      process.exit(1);
    }
  } catch (error) {
    console.error('\n❌ Release process failed!', error.message);
    process.exit(1);
  } finally {
    rl.close();
  }
};

main();
