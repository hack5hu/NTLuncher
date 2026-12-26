const fs = require('fs');
const path = require('path');
const {ask, isDryRun} = require('./utils');

const ROOT = path.join(__dirname, '../../');
const PACKAGE_JSON_PATH = path.join(ROOT, 'package.json');
const BUILD_GRADLE_PATH = path.join(ROOT, 'android/app/build.gradle');
const UPDATE_HELPER_PATH = path.join(ROOT, 'src/helper/updateHelper.ts');

const bumpSemver = (version, kind) => {
  const parts = version
    .trim()
    .replace(/^v/i, '')
    .split('.')
    .map(n => parseInt(n, 10) || 0);
  while (parts.length < 3) parts.push(0);
  if (kind === 'major') return `${parts[0] + 1}.0.0`;
  if (kind === 'minor') return `${parts[0]}.${parts[1] + 1}.0`;
  return `${parts[0]}.${parts[1]}.${parts[2] + 1}`;
};

const handleVersionName = async () => {
  if (!fs.existsSync(BUILD_GRADLE_PATH)) return;
  const gradleContent = fs.readFileSync(BUILD_GRADLE_PATH, 'utf8');
  const match = gradleContent.match(/versionName\s+"([^"]+)"/);
  const currentVersion = match ? match[1] : '1.0.0';
  const nextPatch = bumpSemver(currentVersion, 'patch');
  const nextMinor = bumpSemver(currentVersion, 'minor');
  const nextMajor = bumpSemver(currentVersion, 'major');

  console.log(`\n🏷️ Current versionName: ${currentVersion}`);
  const answer = await ask(
    `Update version? [patch=${nextPatch}, minor=${nextMinor}, major=${nextMajor}, custom, or Enter/n to keep ${currentVersion}]: `,
  );

  const trimmed = answer.trim().toLowerCase();
  if (!trimmed || trimmed === 'n' || trimmed === 'no') {
    console.log(`⏭️ Keeping versionName at ${currentVersion}.`);
    return;
  }

  let targetVersion = currentVersion;
  if (trimmed === 'patch' || trimmed === 'p') targetVersion = nextPatch;
  else if (trimmed === 'minor' || trimmed === 'm') targetVersion = nextMinor;
  else if (trimmed === 'major') targetVersion = nextMajor;
  else if (/^\d+\.\d+(\.\d+)?(-[a-z0-9.]+)?$/i.test(trimmed)) {
    targetVersion = trimmed;
  } else {
    console.log(`⚠️ Invalid version input. Keeping ${currentVersion}.`);
    return;
  }

  if (isDryRun) {
    console.log(
      `✅ [DRY-RUN] Would sync versionName/APP_VERSION/package.json to: ${targetVersion}`,
    );
    return;
  }

  // 1. android/app/build.gradle
  fs.writeFileSync(
    BUILD_GRADLE_PATH,
    gradleContent.replace(
      /(versionName\s+")[^"]+(")/,
      `$1${targetVersion}$2`,
    ),
    'utf8',
  );

  // 2. package.json
  if (fs.existsSync(PACKAGE_JSON_PATH)) {
    const pkg = JSON.parse(fs.readFileSync(PACKAGE_JSON_PATH, 'utf8'));
    pkg.version = targetVersion;
    fs.writeFileSync(
      PACKAGE_JSON_PATH,
      `${JSON.stringify(pkg, null, 2)}\n`,
      'utf8',
    );
  }

  // 3. src/helper/updateHelper.ts (APP_VERSION)
  if (fs.existsSync(UPDATE_HELPER_PATH)) {
    const helperContent = fs.readFileSync(UPDATE_HELPER_PATH, 'utf8');
    fs.writeFileSync(
      UPDATE_HELPER_PATH,
      helperContent.replace(
        /(export const APP_VERSION = ')[^']+(';)/,
        `$1${targetVersion}$2`,
      ),
      'utf8',
    );
  }

  console.log(
    `✅ Synced version to ${targetVersion} (build.gradle, package.json, updateHelper.ts).`,
  );
};

const handleAndroidVersionCode = async () => {
  if (!fs.existsSync(BUILD_GRADLE_PATH)) return;

  let content = fs.readFileSync(BUILD_GRADLE_PATH, 'utf8');
  const match = content.match(/versionCode\s+(\d+)/);
  if (!match) return;

  const currentCode = parseInt(match[1], 10);
  const nextCode = currentCode + 1;

  console.log(`\n📱 Current Android versionCode: ${currentCode}`);
  const answer = await ask(
    `Update versionCode? [Press Enter for ${nextCode}, enter custom number, or 'n' to keep ${currentCode}]: `,
  );

  const trimmed = answer.trim().toLowerCase();
  let targetCode = currentCode;

  if (trimmed === '' || trimmed === 'y' || trimmed === 'yes') {
    targetCode = nextCode;
  } else if (trimmed === 'n' || trimmed === 'no') {
    console.log(`⏭️ Keeping versionCode at ${currentCode}.`);
    return;
  } else {
    const parsed = parseInt(trimmed, 10);
    if (!Number.isNaN(parsed) && parsed > 0) {
      targetCode = parsed;
    } else {
      console.log(`⚠️ Invalid input. Keeping versionCode at ${currentCode}.`);
      return;
    }
  }

  if (isDryRun) {
    console.log(
      `✅ [DRY-RUN] Would update Android versionCode in build.gradle to: ${targetCode}`,
    );
    return;
  }

  content = content.replace(/(versionCode\s+)\d+/, `$1${targetCode}`);
  fs.writeFileSync(BUILD_GRADLE_PATH, content, 'utf8');
  console.log(`✅ Android versionCode updated to: ${targetCode}`);
};

module.exports = {
  handleVersionName,
  handleAndroidVersionCode,
};
