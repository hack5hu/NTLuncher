const fs = require('fs');
const path = require('path');
const {run, gradlew} = require('./utils');

const AAB_PATH = 'android/app/build/outputs/bundle/release/app-release.aab';
const APK_ARM64_PATH =
  'android/app/build/outputs/apk/release/app-arm64-v8a-release.apk';
const APK_FALLBACK_PATH =
  'android/app/build/outputs/apk/release/app-release.apk';

const cleanAndroid = () => {
  console.log('\n🧹 Deep-cleaning Android build caches...');
  run(`cd android && ${gradlew} --stop || true`);
  run(
    [
      'rm -rf android/.gradle android/.cxx android/app/.cxx android/app/build android/build',
      'find node_modules -path "*/android/.cxx" -type d -exec rm -rf {} + 2>/dev/null || true',
      'find node_modules -path "*/android/build" -type d -maxdepth 4 -exec rm -rf {} + 2>/dev/null || true',
    ].join(' && '),
  );
  console.log('✅ Android caches cleaned.');
};

const getApkOutputPath = () => {
  const arm64Abs = path.join(__dirname, '../../', APK_ARM64_PATH);
  return fs.existsSync(arm64Abs) ? APK_ARM64_PATH : APK_FALLBACK_PATH;
};

const revealInFinder = relativeFilePath => {
  const absolutePath = path.join(__dirname, '../../', relativeFilePath);
  if (fs.existsSync(absolutePath)) {
    console.log(`📂 Revealing ${relativeFilePath} in Finder...`);
    const cmd =
      process.platform === 'win32'
        ? `explorer.exe /select,"${absolutePath}"`
        : `open -R "${absolutePath}" || true`;
    run(cmd);
  }
};

module.exports = {
  AAB_PATH,
  APK_ARM64_PATH,
  APK_FALLBACK_PATH,
  getApkOutputPath,
  cleanAndroid,
  revealInFinder,
};
