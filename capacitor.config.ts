import type { CapacitorConfig } from '@capacitor/cli';
import appConfig from './app.config.json';

const isLandscape = appConfig.orientation === 'landscape';
const isPortrait = appConfig.orientation === 'portrait';

const allowedHosts = Array.from(
  new Set([
    ...appConfig.allowedInternalHosts,
    (() => {
      try {
        return new URL(appConfig.startUrl).hostname;
      } catch {
        return '';
      }
    })(),
  ])
).filter(Boolean);

const config: CapacitorConfig = {
  appId: appConfig.packageId,
  appName: appConfig.appName,
  webDir: 'dist',
  backgroundColor: appConfig.backgroundColor,
  server: {
    androidScheme: 'https',
    iosScheme: 'capacitor',
    cleartext: false,
    allowNavigation: allowedHosts,
  },
  android: {
    backgroundColor: appConfig.backgroundColor,
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
    appendUserAgent: `CapShell/${appConfig.versionName} Store/${appConfig.storeTarget}`,
  },
  ios: {
    backgroundColor: appConfig.backgroundColor,
    contentInset: 'automatic',
    allowsLinkPreview: false,
    scrollEnabled: !appConfig.fullscreen,
    appendUserAgent: `CapShell/${appConfig.versionName} Store/${appConfig.storeTarget}`,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: appConfig.splash?.durationMs ?? 1200,
      launchAutoHide: false,
      backgroundColor: appConfig.backgroundColor,
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: true,
    },
    StatusBar: {
      style: appConfig.statusBarStyle === 'light' ? 'LIGHT' : 'DARK',
      backgroundColor: appConfig.backgroundColor,
      overlaysWebView: Boolean(appConfig.fullscreen),
    },
    Keyboard: {
      resize: 'body',
      resizeOnFullScreen: true,
    },
    ScreenOrientation: {
      defaultOrientation: isLandscape ? 'landscape' : isPortrait ? 'portrait' : 'any',
    },
  },
};

export default config;
