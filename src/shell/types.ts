export type OrientationMode = 'landscape' | 'portrait' | 'any';

export type StoreTarget = 'play' | 'amazon' | 'yandex' | 'ios' | 'general';

export type AdProvider = 'admob' | 'yandex' | 'custom' | 'none';

export interface SplashConfig {
  durationMs: number;
  showProgress: boolean;
  tagline: string;
}

export interface NavigationConfig {
  confirmExitOnBack: boolean;
  exitConfirmTitle: string;
  exitConfirmMessage: string;
  pullToRefresh: boolean;
}

export interface AdConfig {
  enabled: boolean;
  provider: AdProvider;
  admobAppIdAndroid: string;
  admobAppIdiOS: string;
  admobBannerId: string;
  admobInterstitialId: string;
  yandexBlockId: string;
  showBannerOnLoad: boolean;
  bannerPosition: 'top' | 'bottom';
  interstitialCooldownSec: number;
  testMode: boolean;
}

export interface AppConfig {
  appName: string;
  shortName: string;
  packageId: string;
  versionName: string;
  versionCode: number;
  startUrl: string;
  allowedInternalHosts: string[];
  externalDomains: string[];
  orientation: OrientationMode;
  fullscreen: boolean;
  themeColor: string;
  backgroundColor: string;
  statusBarStyle: 'light' | 'dark';
  storeTarget: StoreTarget;
  splash: SplashConfig;
  navigation: NavigationConfig;
  adConfig: AdConfig;
}

export interface NavigationLogEntry {
  id: string;
  timestamp: string;
  url: string;
  disposition: 'internal' | 'external' | 'back' | 'blocked';
  note: string;
}
