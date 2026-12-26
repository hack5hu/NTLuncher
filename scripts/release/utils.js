const {execSync} = require('child_process');
const fs = require('fs');
const readline = require('readline');

const isDryRun =
  process.argv.includes('--dry-run') ||
  process.argv.includes('-d') ||
  process.argv[2] === 'dry-run';

const rl = {
  close: () => {},
};

const ask = question =>
  new Promise(resolve => {
    if (process.stdin.isPaused()) {
      process.stdin.resume();
    }
    const promptRl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    promptRl.question(question, answer => {
      promptRl.close();
      resolve(answer);
    });
  });

const isWin = process.platform === 'win32';
const gradlew = isWin ? 'gradlew.bat' : './gradlew';

const getBuildEnv = () => {
  const env = {...process.env};
  if (!env.JAVA_HOME && process.platform === 'darwin') {
    const studioJbr = '/Applications/Android Studio.app/Contents/jbr/Contents/Home';
    if (fs.existsSync(studioJbr)) {
      env.JAVA_HOME = studioJbr;
    }
  }
  return env;
};

const run = (cmd, force = false) => {
  if (isDryRun && !force) {
    console.log(`\n\x1b[33m[DRY-RUN] > Would run:\x1b[0m ${cmd}`);
    return;
  }
  console.log(`\n> Running: ${cmd}`);
  execSync(cmd, {stdio: 'inherit', env: getBuildEnv()});
};

module.exports = {
  isDryRun,
  rl,
  ask,
  isWin,
  gradlew,
  run,
};
