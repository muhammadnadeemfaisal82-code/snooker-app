# CapShell Master Cross-Platform Template Guide

A single modular Capacitor codebase built for reusing across HTML5 games (Snooker, Ludo, Chess, Arcade) and web portals on **Android** (Google Play `.aab`, Amazon Appstore, Yandex Store) and **iOS** (Apple App Store).

---

## 1. Project Folder Structure

```text
master-capshell-template/
├── app.config.json                     # Central config (appName, packageId, startUrl, ads, storeTarget)
├── capacitor.config.ts                 # Dynamic Capacitor config reading app.config.json
├── package.json
├── index.html
├── scripts/
│   ├── clone-app.mjs                   # Clones master folder into a new game/site workspace
│   └── sync-native.mjs                 # Syncs app.config.json -> AndroidManifest, build.gradle, Info.plist
├── native-templates/
│   ├── android/app/build.gradle        # Multi-store flavors (play, amazon, yandex)
│   ├── android/app/src/main/AndroidManifest.xml
│   ├── android/app/src/main/res/values/strings.xml
│   └── ios/App/App/Info.plist          # iOS orientations, ATS, AdMob GADApplicationIdentifier
└── src/
    ├── App.tsx                         # Studio preview & configurator (replace with WebViewShell in standalone build)
    └── shell/
        ├── types.ts                    # Strongly typed AppConfig schema
        ├── capacitorBridge.ts          # Native App, Network, Browser, ScreenOrientation, AdMob wrappers
        ├── SplashOverlay.tsx           # Branded launch loading state
        ├── OfflineScreen.tsx           # Friendly no-internet retry screen
        └── WebViewShell.tsx            # Core full-screen Capacitor shell + hardware back navigation
```

---

## 2. Cloning for a New Game or Website

From the master repository root:

```bash
# Example 1: Landscape Snooker Game for Google Play
node scripts/clone-app.mjs \
  --name "Pro Snooker Arena" \
  --id "com.yourstudio.snookerarena" \
  --url "https://games.yourdomain.com/snooker" \
  --orientation landscape \
  --store play \
  --theme "#059669" \
  --out ../pro-snooker-arena

# Example 2: Portrait Ludo Game for Amazon / Yandex
node scripts/clone-app.mjs \
  --preset ludo \
  --id "com.yourstudio.ludoroyale" \
  --url "https://games.yourdomain.com/ludo" \
  --store amazon \
  --out ../ludo-royale
```

---

## 3. Initial Setup & Capacitor Native Plugins

Inside the cloned directory, install dependencies and Capacitor native plugins:

```bash
npm install
npm install @capacitor/android @capacitor/ios
npm install @capacitor/app @capacitor/browser @capacitor/network @capacitor/screen-orientation @capacitor/splash-screen @capacitor/status-bar
# Optional AdMob plugin:
npm install @capacitor-community/admob
```

Build the web shell and generate native platforms:

```bash
npm run build
npx cap add android
npx cap add ios     # macOS only for Xcode builds
node scripts/sync-native.mjs
npx cap sync
```

Copy the multi-store Android templates if you want product flavors (`play`, `amazon`, `yandex`) pre-configured:

```bash
cp native-templates/android/app/build.gradle android/app/build.gradle
cp native-templates/android/app/src/main/AndroidManifest.xml android/app/src/main/AndroidManifest.xml
node scripts/sync-native.mjs
```

Replace icons & splash assets using `@capacitor/assets`:

```bash
# Place a 1024x1024 icon.png and 2732x2732 splash.png in assets/
npx @capacitor/assets generate --iconBackgroundColor '#0B131E' --splashBackgroundColor '#0B131E'
```

---

## 4. Termux / Linux / Android CLI Workflow

You can clone, configure, and build web assets directly inside **Termux**:

```bash
pkg update && pkg install nodejs-lts openjdk-17 git
git clone <your-master-repo> master-template
cd master-template
node scripts/clone-app.mjs --preset snooker --out ../snooker-app
cd ../snooker-app
npm install
npm run build
node scripts/sync-native.mjs
npx cap sync android
```

To compile Android `.aab` or `.apk` via Gradle CLI (Linux / macOS / CI):

```bash
cd android
# Google Play Store (.aab)
./gradlew bundlePlayRelease

# Amazon Appstore (.apk)
./gradlew assembleAmazonRelease

# Yandex Store (.apk)
./gradlew assembleYandexRelease
```

---

## 5. iOS App Store Build (macOS + Xcode)

```bash
npx cap sync ios
npx cap open ios
```

In Xcode:
1. Select the **App** target -> **Signing & Capabilities** -> choose your Apple Developer Team.
2. Verify **Bundle Identifier** matches `packageId` in `app.config.json`.
3. Select **Any iOS Device (arm64)** -> **Product -> Archive** -> **Distribute App -> App Store Connect**.

---

## 6. Store Rejection Prevention Checklist (WebView & HTML5 Games)

- **Minimum Functionality (Apple 4.2 / Google Play)**: Never submit a bare bookmark wrapper. Ensure offline fallback UI, native hardware back handling, orientation lock, status bar integration, and responsive touch gameplay are active.
- **External Links & Store Policies**: Route social, WhatsApp/Telegram, and external payment/store links through `@capacitor/browser` (`externalDomains` in `app.config.json`) so users are not trapped inside a locked WebView.
- **No Broken Error Pages**: Keep `OfflineScreen.tsx` active so users never see raw `net::ERR_INTERNET_DISCONNECTED` pages.
- **AdMob & Kids / Store Rules**: Update `admobAppIdAndroid` and `admobAppIdiOS` with real production IDs before release (`testMode: false`). Set `storeTarget: "amazon"` or `"yandex"` when distributing outside Play Services so Google-only IAP/Play Services calls are not invoked.
- **Privacy & Data Safety**: Include a working Privacy Policy URL inside your app menu and App Store Connect / Play Console declarations matching any ad/analytics SDKs included.
