import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

function run(cmd) {
  console.log('> ' + cmd);
  execSync(cmd, { stdio: 'inherit' });
}

function copyDirRecursive(src, dest) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(s, d);
    } else if (entry.isFile()) {
      fs.copyFileSync(s, d);
    }
  }
}

if (!fs.existsSync('dist')) {
  run('npm run build');
}

if (fs.existsSync('android') && !fs.existsSync('android/gradlew')) {
  console.log('Removing incomplete android folder missing gradlew...');
  fs.rmSync('android', { recursive: true, force: true });
}

if (!fs.existsSync('android')) {
  run('npx cap add android');
}

// Overlay custom AndroidManifest (mic, notifications, alarms), MainActivity (runtime permissions), strings, styles, and icons
copyDirRecursive('android-custom/main', 'android/app/src/main');

// Enforce arm64-v8a ABI filter & APK split inside android/app/build.gradle
const appGradlePath = path.join('android', 'app', 'build.gradle');
let gradle = fs.readFileSync(appGradlePath, 'utf8');

gradle = gradle.replace(/versionCode\s+\d+/, 'versionCode 2');
gradle = gradle.replace(/versionName\s+"[^"]*"/, 'versionName "2.0.0-arm64"');

if (!gradle.includes('abiFilters')) {
  gradle = gradle.replace(
    /defaultConfig\s*\{/,
    'defaultConfig {\n        ndk {\n            abiFilters "arm64-v8a"\n        }'
  );
}

if (!gradle.includes('splits {')) {
  gradle = gradle.replace(
    /buildTypes\s*\{/,
    'splits {\n        abi {\n            enable true\n            reset()\n            include "arm64-v8a"\n            universalApk false\n        }\n    }\n    buildTypes {'
  );
}

fs.writeFileSync(appGradlePath, gradle, 'utf8');
run('npx cap sync android');
console.log('Android ARM64 project prepared successfully!');
