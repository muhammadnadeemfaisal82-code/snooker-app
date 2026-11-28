#!/usr/bin/env node
/**
 * Master Capacitor Template Cloner
 * Usage:
 *   node scripts/clone-app.mjs --name "Snooker Pro" --id com.studio.snooker --url https://games.example.com/snooker --orientation landscape --store play --out ../snooker-pro
 *   node scripts/clone-app.mjs --preset ludo --out ../ludo-club
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const PRESETS = {
  snooker: {
    appName: 'Pro Snooker Arena',
    shortName: 'Snooker Arena',
    packageId: 'com.studio.prosnooker',
    startUrl: 'https://games.example.com/snooker',
    orientation: 'landscape',
    themeColor: '#059669',
    backgroundColor: '#0B131E',
    storeTarget: 'play',
  },
  ludo: {
    appName: 'Ludo Royale Club',
    shortName: 'Ludo Royale',
    packageId: 'com.studio.ludoroyale',
    startUrl: 'https://games.example.com/ludo',
    orientation: 'portrait',
    themeColor: '#4F46E5',
    backgroundColor: '#14192D',
    storeTarget: 'play',
  },
  portal: {
    appName: 'GameHub Portal',
    shortName: 'GameHub',
    packageId: 'com.studio.gamehub',
    startUrl: 'https://portal.example.com',
    orientation: 'any',
    themeColor: '#0F172A',
    backgroundColor: '#0F172A',
    storeTarget: 'general',
  },
};

const EXCLUDE_DIRS = new Set([
  'node_modules',
  'dist',
  '.git',
  '.gradle',
  'build',
  'DerivedData',
  '.idea',
]);

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token.startsWith('--')) {
      const key = token.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) {
        args[key] = 'true';
      } else {
        args[key] = next;
        i++;
      }
    }
  }
  return args;
}

function copyDirFiltered(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (EXCLUDE_DIRS.has(entry.name)) continue;
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirFiltered(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const preset = args.preset ? PRESETS[args.preset] : undefined;

  if (args.help) {
    console.log(`
CapShell Master Clone Utility
Usage:
  node scripts/clone-app.mjs --out ../my-new-game [options]

Options:
  --preset        snooker | ludo | portal
  --name          Display app name (e.g. "Ludo Master")
  --id            Package / Bundle ID (e.g. "com.studio.ludomaster")
  --url           Start URL (e.g. "https://mygame.com")
  --orientation   landscape | portrait | any
  --store         play | amazon | yandex | ios | general
  --theme         Hex color (e.g. "#059669")
  --bg            Hex background color (e.g. "#0B131E")
  --out           Target folder path (default: ../cloned-app)
`);
    process.exit(0);
  }

  const baseConfigPath = path.join(ROOT_DIR, 'app.config.json');
  const config = JSON.parse(fs.readFileSync(baseConfigPath, 'utf8'));

  if (preset) {
    Object.assign(config, preset);
  }

  if (args.name) {
    config.appName = args.name;
    config.shortName = args.name.slice(0, 14);
  }
  if (args.id) config.packageId = args.id;
  if (args.url) {
    config.startUrl = args.url;
    try {
      const host = new URL(args.url).hostname;
      if (host && !config.allowedInternalHosts.includes(host)) {
        config.allowedInternalHosts = [host, ...config.allowedInternalHosts];
      }
    } catch {
      // Keep existing allowed hosts if URL is relative
    }
  }
  if (args.orientation) config.orientation = args.orientation;
  if (args.store) config.storeTarget = args.store;
  if (args.theme) config.themeColor = args.theme;
  if (args.bg) config.backgroundColor = args.bg;

  const slug = config.appName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'cap-app';

  const targetDir = path.resolve(ROOT_DIR, args.out || `../${slug}`);

  if (fs.existsSync(targetDir) && fs.readdirSync(targetDir).length > 0) {
    console.error(`Error: Target directory already exists and is not empty: ${targetDir}`);
    process.exit(1);
  }

  console.log(`Cloning master template to: ${targetDir}`);
  copyDirFiltered(ROOT_DIR, targetDir);

  fs.writeFileSync(
    path.join(targetDir, 'app.config.json'),
    JSON.stringify(config, null, 2) + '\n',
    'utf8'
  );

  const pkgPath = path.join(targetDir, 'package.json');
  if (fs.existsSync(pkgPath)) {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
    pkg.name = slug;
    pkg.version = config.versionName || '1.0.0';
    fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n', 'utf8');
  }

  console.log(`
Cloned successfully!
  App Name    : ${config.appName}
  Package ID  : ${config.packageId}
  Start URL   : ${config.startUrl}
  Orientation : ${config.orientation}
  Store Target: ${config.storeTarget}

Next steps:
  cd ${path.relative(process.cwd(), targetDir) || targetDir}
  npm install
  node scripts/sync-native.mjs
  npm run build
  npx cap add android   # and/or npx cap add ios
  npx cap sync
`);
}

main();
