import { Capacitor } from '@capacitor/core';
import type { AppConfig, OrientationMode } from './types';

type PluginHandle = Record<string, (...args: any[]) => Promise<any> | any>;

function getPlugin(name: string): PluginHandle | undefined {
  if (typeof window === 'undefined') return undefined;
  const cap = (window as unknown as { Capacitor?: { Plugins?: Record<string, PluginHandle> } }).Capacitor;
  return cap?.Plugins?.[name];
}

export function isNativeRuntime(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export function getNativePlatform(): 'android' | 'ios' | 'web' {
  try {
    const platform = Capacitor.getPlatform();
    if (platform === 'android' || platform === 'ios') return platform;
    return 'web';
  } catch {
    return 'web';
  }
}

/**
 * Classifies whether a target URL should remain inside the Capacitor WebView
 * or be handed off to the OS browser / Chrome Custom Tabs / SFSafariViewController.
 */
export function classifyNavigationUrl(
  rawUrl: string,
  config: AppConfig
): { disposition: 'internal' | 'external' | 'blocked'; hostname: string; reason: string } {
  if (!rawUrl || rawUrl.startsWith('internal://') || rawUrl.startsWith('/')) {
    return { disposition: 'internal', hostname: 'internal', reason: 'Relative or internal shell route' };
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { disposition: 'blocked', hostname: 'invalid', reason: 'Malformed URL' };
  }

  if (parsed.protocol === 'mailto:' || parsed.protocol === 'tel:' || parsed.protocol === 'sms:') {
    return { disposition: 'external', hostname: parsed.protocol, reason: 'System protocol scheme' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { disposition: 'blocked', hostname: parsed.protocol, reason: 'Unsupported URL scheme' };
  }

  const host = parsed.hostname.toLowerCase();

  let startHost = '';
  try {
    startHost = new URL(config.startUrl).hostname.toLowerCase();
  } catch {
    startHost = '';
  }

  const internalHosts = new Set(
    [startHost, ...config.allowedInternalHosts.map((h) => h.toLowerCase())].filter(Boolean)
  );

  const isExplicitExternal = config.externalDomains.some(
    (domain) => host === domain.toLowerCase() || host.endsWith(`.${domain.toLowerCase()}`)
  );

  if (isExplicitExternal) {
    return {
      disposition: 'external',
      hostname: host,
      reason: 'Matched externalDomains list (store / social / outbound)',
    };
  }

  for (const allowed of internalHosts) {
    if (host === allowed || host.endsWith(`.${allowed}`)) {
      return {
        disposition: 'internal',
        hostname: host,
        reason: `Matched allowed internal host (${allowed})`,
      };
    }
  }

  return {
    disposition: 'external',
    hostname: host,
    reason: 'Third-party origin outside allowedInternalHosts',
  };
}

export async function openExternalUrl(url: string, toolbarColor?: string): Promise<void> {
  const browserPlugin = getPlugin('Browser');
  if (browserPlugin && typeof browserPlugin.open === 'function') {
    await browserPlugin.open({
      url,
      toolbarColor: toolbarColor || '#0F172A',
      presentationStyle: 'popover',
    });
    return;
  }

  if (typeof window !== 'undefined') {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}

export async function applyOrientationLock(mode: OrientationMode): Promise<void> {
  const orientationPlugin = getPlugin('ScreenOrientation');
  if (orientationPlugin && typeof orientationPlugin.lock === 'function') {
    if (mode === 'any') {
      if (typeof orientationPlugin.unlock === 'function') {
        await orientationPlugin.unlock();
      }
      return;
    }
    await orientationPlugin.lock({ orientation: mode });
    return;
  }

  try {
    const webOrientation = window.screen?.orientation as unknown as {
      lock?: (orientation: string) => Promise<void>;
      unlock?: () => void;
    };
    if (mode === 'any') {
      webOrientation?.unlock?.();
    } else if (webOrientation?.lock) {
      await webOrientation.lock(mode);
    }
  } catch {
    // Desktop browsers ignore orientation.lock unless in fullscreen mode.
  }
}

export async function syncNativeChrome(config: AppConfig): Promise<void> {
  const statusBar = getPlugin('StatusBar');
  if (statusBar) {
    try {
      if (typeof statusBar.setBackgroundColor === 'function') {
        await statusBar.setBackgroundColor({ color: config.backgroundColor });
      }
      if (typeof statusBar.setStyle === 'function') {
        await statusBar.setStyle({ style: config.statusBarStyle === 'light' ? 'LIGHT' : 'DARK' });
      }
      if (config.fullscreen && typeof statusBar.hide === 'function') {
        await statusBar.hide();
      }
    } catch {
      // Safe no-op on web preview
    }
  }
}

export async function hideNativeSplash(): Promise<void> {
  const splashPlugin = getPlugin('SplashScreen');
  if (splashPlugin && typeof splashPlugin.hide === 'function') {
    try {
      await splashPlugin.hide({ fadeOutDuration: 280 });
    } catch {
      // Ignore if already hidden
    }
  }
}

export function subscribeHardwareBackButton(
  handler: (event: { canGoBack: boolean }) => void
): () => void {
  const appPlugin = getPlugin('App');
  if (!appPlugin || typeof appPlugin.addListener !== 'function') {
    return () => {};
  }

  let listenerHandle: { remove?: () => Promise<void> | void } | undefined;
  Promise.resolve(appPlugin.addListener('backButton', handler)).then((handle) => {
    listenerHandle = handle;
  });

  return () => {
    listenerHandle?.remove?.();
  };
}

export async function exitNativeApp(): Promise<void> {
  const appPlugin = getPlugin('App');
  if (appPlugin && typeof appPlugin.exitApp === 'function') {
    await appPlugin.exitApp();
  }
}

export async function checkNetworkConnected(): Promise<boolean> {
  const networkPlugin = getPlugin('Network');
  if (networkPlugin && typeof networkPlugin.getStatus === 'function') {
    try {
      const status = await networkPlugin.getStatus();
      return Boolean(status?.connected);
    } catch {
      // Fallback to navigator.onLine
    }
  }
  return typeof navigator !== 'undefined' ? navigator.onLine : true;
}

export function subscribeNetworkChanges(onChange: (connected: boolean) => void): () => void {
  const networkPlugin = getPlugin('Network');
  let nativeHandle: { remove?: () => Promise<void> | void } | undefined;

  if (networkPlugin && typeof networkPlugin.addListener === 'function') {
    Promise.resolve(
      networkPlugin.addListener('networkStatusChange', (status: { connected: boolean }) => {
        onChange(Boolean(status?.connected));
      })
    ).then((handle) => {
      nativeHandle = handle;
    });
  }

  const handleOnline = () => onChange(true);
  const handleOffline = () => onChange(false);

  window.addEventListener('online', handleOnline);
  window.addEventListener('offline', handleOffline);

  return () => {
    nativeHandle?.remove?.();
    window.removeEventListener('online', handleOnline);
    window.removeEventListener('offline', handleOffline);
  };
}

export async function triggerNativeBannerAd(config: AppConfig): Promise<void> {
  if (!config.adConfig.enabled || config.adConfig.provider === 'none') return;
  const admob = getPlugin('AdMob');
  if (config.adConfig.provider === 'admob' && admob && typeof admob.showBanner === 'function') {
    await admob.initialize?.({ initializeForTesting: config.adConfig.testMode });
    await admob.showBanner({
      adId: config.adConfig.admobBannerId,
      position: config.adConfig.bannerPosition === 'top' ? 'TOP_CENTER' : 'BOTTOM_CENTER',
      isTesting: config.adConfig.testMode,
    });
  }
}

export async function triggerNativeInterstitialAd(config: AppConfig): Promise<boolean> {
  if (!config.adConfig.enabled || config.adConfig.provider === 'none') return false;
  const admob = getPlugin('AdMob');
  if (config.adConfig.provider === 'admob' && admob && typeof admob.prepareInterstitial === 'function') {
    await admob.prepareInterstitial({
      adId: config.adConfig.admobInterstitialId,
      isTesting: config.adConfig.testMode,
    });
    await admob.showInterstitial?.();
    return true;
  }
  return false;
}
