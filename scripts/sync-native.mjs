#!/usr/bin/env node
/**
 * Reads app.config.json and synchronizes values into:
 * - index.html
 * - android/ native files (if android/ exists)
 * - ios/ native files (if ios/ exists)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

function readConfig() {
  const cfgPath = path.join(ROOT_DIR, 'app.config.json');
  return JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
}

function updateIfExists(filePath, transform) {
  if (!fs.existsSync(filePath)) return false;
  const original = fs.readFileSync(filePath, 'utf8');
  const updated = transform(original);
  if (updated !== original) {
    fs.writeFileSync(filePath, updated, 'utf8');
    return true;
  }
  return false;
}

function syncIndexHtml(config) {
  const htmlPath = path.join(ROOT_DIR, 'index.html');
  const changed = updateIfExists(htmlPath, (html) =>
    html
      .replace(/<title>.*?<\/title>/s, `<title>${config.appName}</title>`)
      .replace(
        /<meta name="theme-color" content="[^"]*"\s*\/?>/,
        `<meta name="theme-color" content="${config.themeColor}" />`
      )
  );
  if (changed) console.log('Synced index.html');
}

function syncAndroid(config) {
  const androidRoot = path.join(ROOT_DIR, 'android');
  if (!fs.existsSync(androidRoot)) {
    console.log('android/ not yet generated (run `npx cap add android` first). Skipping Android native patch.');
    return;
  }

  const gradlePath = path.join(androidRoot, 'app', 'build.gradle');
  if (
    updateIfExists(gradlePath, (content) =>
      content
        .replace(/applicationId\s+"[^"]+"/, `applicationId "${config.packageId}"`)
        .replace(/versionCode\s+\d+/, `versionCode ${config.versionCode || 1}`)
        .replace(/versionName\s+"[^"]+"/, `versionName "${config.versionName || '1.0.0'}"`)
    )
  ) {
    console.log('Synced android/app/build.gradle');
  }

  const stringsPath = path.join(androidRoot, 'app', 'src', 'main', 'res', 'values', 'strings.xml');
  if (
    updateIfExists(stringsPath, (content) =>
      content
        .replace(/<string name="app_name">.*?<\/string>/, `<string name="app_name">${config.appName}</string>`)
        .replace(/<string name="title_activity_main">.*?<\/string>/, `<string name="title_activity_main">${config.appName}</string>`)
        .replace(/<string name="package_name">.*?<\/string>/, `<string name="package_name">${config.packageId}</string>`)
        .replace(/<string name="custom_url_scheme">.*?<\/string>/, `<string name="custom_url_scheme">${config.packageId}</string>`)
    )
  ) {
    console.log('Synced android strings.xml');
  }

  const manifestPath = path.join(androidRoot, 'app', 'src', 'main', 'AndroidManifest.xml');
  const androidOrientation =
    config.orientation === 'landscape'
      ? 'sensorLandscape'
      : config.orientation === 'portrait'
      ? 'portrait'
      : 'unspecified';

  if (
    updateIfExists(manifestPath, (content) => {
      let next = content;
      if (/android:screenOrientation="[^"]+"/.test(next)) {
        next = next.replace(
          /android:screenOrientation="[^"]+"/,
          `android:screenOrientation="${androidOrientation}"`
        );
      } else {
        next = next.replace(
          /<activity\b/,
          `<activity\n            android:screenOrientation="${androidOrientation}"`
        );
      }
      if (config.adConfig?.admobAppIdAndroid) {
        next = next.replace(
          /(com\.google\.android\.gms\.ads\.APPLICATION_ID"\s+android:value=")[^"]+(")/,
          `$1${config.adConfig.admobAppIdAndroid}$2`
        );
      }
      return next;
    })
  ) {
    console.log('Synced android/app/src/main/AndroidManifest.xml');
  }
}

function syncIos(config) {
  const iosRoot = path.join(ROOT_DIR, 'ios');
  if (!fs.existsSync(iosRoot)) {
    console.log('ios/ not yet generated (run `npx cap add ios` first). Skipping iOS native patch.');
    return;
  }

  const pbxprojPath = path.join(iosRoot, 'App', 'App.xcodeproj', 'project.pbxproj');
  if (
    updateIfExists(pbxprojPath, (content) =>
      content.replace(
        /PRODUCT_BUNDLE_IDENTIFIER\s*=\s*[^;]+;/g,
        `PRODUCT_BUNDLE_IDENTIFIER = ${config.packageId};`
      )
    )
  ) {
    console.log('Synced ios project.pbxproj bundleId');
  }

  const infoPlistPath = path.join(iosRoot, 'App', 'App', 'Info.plist');
  const orientationsXml =
    config.orientation === 'landscape'
      ? `\t\t<string>UIInterfaceOrientationLandscapeLeft</string>\n\t\t<string>UIInterfaceOrientationLandscapeRight</string>`
      : config.orientation === 'portrait'
      ? `\t\t<string>UIInterfaceOrientationPortrait</string>`
      : `\t\t<string>UIInterfaceOrientationPortrait</string>\n\t\t<string>UIInterfaceOrientationLandscapeLeft</string>\n\t\t<string>UIInterfaceOrientationLandscapeRight</string>`;

  if (
    updateIfExists(infoPlistPath, (content) => {
      let next = content.replace(
        /(<key>CFBundleDisplayName<\/key>\s*<string>)[^<]*(<\/string>)/,
        `$1${config.appName}$2`
      );
      next = next.replace(
        /(<key>UISupportedInterfaceOrientations<\/key>\s*<array>)[\s\S]*?(<\/array>)/,
        `$1\n${orientationsXml}\n\t$2`
      );
      if (config.adConfig?.admobAppIdiOS) {
        next = next.replace(
          /(<key>GADApplicationIdentifier<\/key>\s*<string>)[^<]*(<\/string>)/,
          `$1${config.adConfig.admobAppIdiOS}$2`
        );
      }
      return next;
    })
  ) {
    console.log('Synced ios Info.plist');
  }
}

function main() {
  const config = readConfig();
  syncIndexHtml(config);
  syncAndroid(config);
  syncIos(config);
  console.log(`Native sync complete for ${config.appName} (${config.packageId}) [${config.storeTarget}]`);
}

main();
