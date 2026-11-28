import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ExternalLink, Lock, ShieldAlert, X } from 'lucide-react';
import {
  applyOrientationLock,
  checkNetworkConnected,
  classifyNavigationUrl,
  exitNativeApp,
  hideNativeSplash,
  isNativeRuntime,
  openExternalUrl,
  subscribeHardwareBackButton,
  subscribeNetworkChanges,
  syncNativeChrome,
  triggerNativeBannerAd,
  triggerNativeInterstitialAd,
} from './capacitorBridge';
import { DemoContentFrame } from './DemoContentFrame';
import { OfflineScreen } from './OfflineScreen';
import { SplashOverlay } from './SplashOverlay';
import type { AppConfig, NavigationLogEntry } from './types';

interface WebViewShellProps {
  config: AppConfig;
  simulatedOffline?: boolean;
  reloadNonce?: number;
  backTriggerNonce?: number;
  interstitialTriggerNonce?: number;
  onNavigationEvent?: (entry: NavigationLogEntry) => void;
  onHistoryChange?: (stack: string[]) => void;
}

export const WebViewShell: React.FC<WebViewShellProps> = ({
  config,
  simulatedOffline = false,
  reloadNonce = 0,
  backTriggerNonce = 0,
  interstitialTriggerNonce = 0,
  onNavigationEvent,
  onHistoryChange,
}) => {
  const [historyStack, setHistoryStack] = useState<string[]>([config.startUrl]);
  const [isSplashVisible, setIsSplashVisible] = useState(true);
  const [splashProgress, setSplashProgress] = useState(12);
  const [deviceOnline, setDeviceOnline] = useState(true);
  const [retryingNetwork, setRetryingNetwork] = useState(false);
  const [showExitModal, setShowExitModal] = useState(false);
  const [externalPromptUrl, setExternalPromptUrl] = useState<string | null>(null);
  const [interstitialVisible, setInterstitialVisible] = useState(false);
  const [lastInterstitialAt, setLastInterstitialAt] = useState<number>(0);

  const lastBackNonceRef = useRef(backTriggerNonce);
  const lastInterstitialNonceRef = useRef(interstitialTriggerNonce);

  const currentUrl = historyStack[historyStack.length - 1] || config.startUrl;
  const isOffline = simulatedOffline || !deviceOnline;

  const isBuiltinDemoUrl = useMemo(() => {
    try {
      const host = new URL(currentUrl).hostname.toLowerCase();
      return host === 'games.example.com' || host === 'portal.example.com' || host.endsWith('.example.com');
    } catch {
      return currentUrl.startsWith('internal://');
    }
  }, [currentUrl]);

  const logNav = useCallback(
    (url: string, disposition: NavigationLogEntry['disposition'], note: string) => {
      onNavigationEvent?.({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        url,
        disposition,
        note,
      });
    },
    [onNavigationEvent]
  );

  // Sync orientation, status bar, and splash screen whenever config or reloadNonce changes
  useEffect(() => {
    setHistoryStack([config.startUrl]);
    setShowExitModal(false);
    setExternalPromptUrl(null);
    setIsSplashVisible(true);
    setSplashProgress(18);

    void applyOrientationLock(config.orientation);
    void syncNativeChrome(config);
    void triggerNativeBannerAd(config);

    const stepTimer = window.setInterval(() => {
      setSplashProgress((prev) => (prev >= 94 ? 94 : prev + 16));
    }, Math.max(120, Math.round(config.splash.durationMs / 6)));

    const finishTimer = window.setTimeout(() => {
      setSplashProgress(100);
      setIsSplashVisible(false);
      void hideNativeSplash();
    }, config.splash.durationMs);

    return () => {
      window.clearInterval(stepTimer);
      window.clearTimeout(finishTimer);
    };
  }, [config.startUrl, config.orientation, config.themeColor, config.backgroundColor, config.splash.durationMs, reloadNonce]);

  useEffect(() => {
    onHistoryChange?.(historyStack);
  }, [historyStack, onHistoryChange]);

  // Network subscription
  useEffect(() => {
    let mounted = true;
    void checkNetworkConnected().then((connected) => {
      if (mounted) setDeviceOnline(connected);
    });
    const unsubscribe = subscribeNetworkChanges((connected) => {
      setDeviceOnline(connected);
    });
    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  const handleNavigate = useCallback(
    (targetUrl: string) => {
      const check = classifyNavigationUrl(targetUrl, config);
      if (check.disposition === 'blocked') {
        logNav(targetUrl, 'blocked', check.reason);
        return;
      }

      if (check.disposition === 'external') {
        logNav(targetUrl, 'external', check.reason);
        setExternalPromptUrl(targetUrl);
        if (isNativeRuntime()) {
          void openExternalUrl(targetUrl, config.themeColor);
        }
        return;
      }

      logNav(targetUrl, 'internal', check.reason);
      setHistoryStack((prev) => {
        if (prev[prev.length - 1] === targetUrl) return prev;
        return [...prev, targetUrl];
      });
    },
    [config, logNav]
  );

  const handleHardwareBack = useCallback(() => {
    if (interstitialVisible) {
      setInterstitialVisible(false);
      return;
    }
    if (externalPromptUrl) {
      setExternalPromptUrl(null);
      return;
    }
    if (showExitModal) {
      setShowExitModal(false);
      return;
    }
    if (historyStack.length > 1) {
      const nextStack = historyStack.slice(0, -1);
      const target = nextStack[nextStack.length - 1];
      setHistoryStack(nextStack);
      logNav(target, 'back', `Popped WebView stack (depth ${nextStack.length})`);
      return;
    }

    if (config.navigation.confirmExitOnBack) {
      setShowExitModal(true);
      logNav(currentUrl, 'back', 'Root reached — prompted exit confirmation');
    } else {
      void exitNativeApp();
      logNav(currentUrl, 'back', 'Root reached — exited app immediately');
    }
  }, [
    interstitialVisible,
    externalPromptUrl,
    showExitModal,
    historyStack,
    config.navigation.confirmExitOnBack,
    currentUrl,
    logNav,
  ]);

  // Listen for native Android hardware back button
  useEffect(() => {
    return subscribeHardwareBackButton(() => {
      handleHardwareBack();
    });
  }, [handleHardwareBack]);

  // Listen for studio simulator hardware back trigger
  useEffect(() => {
    if (backTriggerNonce !== lastBackNonceRef.current) {
      lastBackNonceRef.current = backTriggerNonce;
      handleHardwareBack();
    }
  }, [backTriggerNonce, handleHardwareBack]);

  const handleRequestInterstitial = useCallback(async () => {
    if (!config.adConfig.enabled || config.adConfig.provider === 'none') return;
    const now = Date.now();
    const cooldownMs = config.adConfig.interstitialCooldownSec * 1000;
    if (lastInterstitialAt > 0 && now - lastInterstitialAt < cooldownMs && isNativeRuntime()) {
      return;
    }

    const handledNatively = await triggerNativeInterstitialAd(config);
    setLastInterstitialAt(now);
    if (!handledNatively) {
      setInterstitialVisible(true);
    }
  }, [config, lastInterstitialAt]);

  useEffect(() => {
    if (interstitialTriggerNonce !== lastInterstitialNonceRef.current) {
      lastInterstitialNonceRef.current = interstitialTriggerNonce;
      void handleRequestInterstitial();
    }
  }, [interstitialTriggerNonce, handleRequestInterstitial]);

  const handleRetryConnection = async () => {
    setRetryingNetwork(true);
    const connected = await checkNetworkConnected();
    window.setTimeout(() => {
      setDeviceOnline(connected);
      setRetryingNetwork(false);
    }, 500);
  };

  const showBanner =
    config.adConfig.enabled &&
    config.adConfig.provider !== 'none' &&
    config.adConfig.showBannerOnLoad &&
    !isOffline &&
    !isSplashVisible;

  const adBannerElement = showBanner ? (
    <div className="shrink-0 h-11 px-3 bg-slate-900 border-y border-slate-700/80 flex items-center justify-between text-xs text-slate-300">
      <div className="flex items-center gap-2 truncate">
        <span className="px-1.5 py-0.5 text-[10px] font-mono bg-amber-500/20 text-amber-300 rounded">
          AD
        </span>
        <span className="truncate font-mono text-[11px]">
          {config.adConfig.provider === 'yandex'
            ? `Yandex Block: ${config.adConfig.yandexBlockId}`
            : `AdMob Banner: ${config.adConfig.admobBannerId}`}
        </span>
      </div>
      <span className="text-[10px] text-slate-400 shrink-0 ml-2 uppercase">
        {config.storeTarget}
      </span>
    </div>
  ) : null;

  return (
    <div
      className="relative w-full h-full flex flex-col overflow-hidden"
      style={{ backgroundColor: config.backgroundColor }}
    >
      {/* Top Banner placement if configured */}
      {config.adConfig.bannerPosition === 'top' && adBannerElement}

      {/* Main WebView Surface */}
      <div className="relative flex-1 min-h-0 w-full">
        {isBuiltinDemoUrl ? (
          <DemoContentFrame
            config={config}
            currentUrl={currentUrl}
            onNavigate={handleNavigate}
            onRequestInterstitial={() => void handleRequestInterstitial()}
          />
        ) : (
          <div className="w-full h-full flex flex-col bg-white">
            <div className="shrink-0 px-3 py-1.5 bg-slate-100 border-b border-slate-200 flex items-center justify-between gap-2 text-[11px] text-slate-600">
              <div className="flex items-center gap-1.5 truncate">
                <Lock className="w-3 h-3 text-emerald-600 shrink-0" />
                <span className="font-mono truncate">{currentUrl}</span>
              </div>
              {historyStack.length > 1 && (
                <button
                  type="button"
                  onClick={handleHardwareBack}
                  className="inline-flex items-center gap-1 text-slate-700 hover:text-slate-950 font-medium shrink-0 cursor-pointer"
                >
                  <ArrowLeft className="w-3 h-3" />
                  <span>Back</span>
                </button>
              )}
            </div>
            <iframe
              key={currentUrl + reloadNonce}
              src={currentUrl}
              title={config.appName}
              className="w-full flex-1 border-0 bg-white"
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
            />
          </div>
        )}

        {/* Friendly Offline Retry Overlay */}
        {isOffline && (
          <OfflineScreen
            config={config}
            retrying={retryingNetwork}
            onRetry={() => void handleRetryConnection()}
          />
        )}

        {/* Smooth Splash Screen Overlay */}
        {isSplashVisible && (
          <SplashOverlay config={config} progress={splashProgress} />
        )}

        {/* External Browser Handoff Sheet (Web Preview Visualization) */}
        {externalPromptUrl && (
          <div className="absolute inset-0 z-40 bg-black/65 flex items-end sm:items-center justify-center p-4">
            <div className="w-full max-w-sm rounded-xl bg-white text-slate-900 p-4 shadow-xl border border-slate-200">
              <div className="flex items-start justify-between gap-2 mb-2">
                <h4 className="text-sm font-semibold font-display">
                  External Link Intercepted
                </h4>
                <button
                  type="button"
                  onClick={() => setExternalPromptUrl(null)}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label="Close external link prompt"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed mb-3">
                Outside <span className="font-mono">{config.allowedInternalHosts[0] || 'internal host'}</span>. On Android & iOS, Capacitor Browser opens this safely in Chrome Custom Tabs / SFSafariViewController without trapping your WebView.
              </p>
              <div className="p-2 rounded bg-slate-100 text-[11px] font-mono text-slate-700 truncate mb-3">
                {externalPromptUrl}
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setExternalPromptUrl(null)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Stay in App
                </button>
                <a
                  href={externalPromptUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setExternalPromptUrl(null)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-white cursor-pointer"
                  style={{ backgroundColor: config.themeColor }}
                >
                  <span>Open Browser</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        )}

        {/* Interstitial Ad Preview Modal */}
        {interstitialVisible && (
          <div className="absolute inset-0 z-40 bg-slate-950/95 text-white flex flex-col items-center justify-center p-6 text-center">
            <div className="max-w-xs w-full rounded-xl border border-white/15 bg-slate-900 p-5">
              <p className="text-[11px] font-mono text-amber-400 mb-2">
                INTERSTITIAL AD PLACEMENT ({config.adConfig.provider.toUpperCase()})
              </p>
              <h4 className="text-base font-semibold font-display mb-1">
                Match Complete Ad Slot
              </h4>
              <p className="text-xs text-slate-400 font-mono mb-4 break-all">
                {config.adConfig.provider === 'yandex'
                  ? config.adConfig.yandexBlockId
                  : config.adConfig.admobInterstitialId}
              </p>
              <button
                type="button"
                onClick={() => setInterstitialVisible(false)}
                className="w-full py-2 rounded-lg text-xs font-semibold text-white cursor-pointer"
                style={{ backgroundColor: config.themeColor }}
              >
                Close Ad & Resume App
              </button>
            </div>
          </div>
        )}

        {/* Android Hardware Back Exit Confirmation Modal */}
        {showExitModal && (
          <div className="absolute inset-0 z-50 bg-black/65 flex items-center justify-center p-4">
            <div className="w-full max-w-xs rounded-xl bg-white text-slate-900 p-5 shadow-xl border border-slate-200">
              <div className="flex items-center gap-2 mb-2">
                <ShieldAlert className="w-4 h-4 text-slate-700" />
                <h4 className="text-sm font-semibold font-display">
                  {config.navigation.exitConfirmTitle}
                </h4>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed mb-4">
                {config.navigation.exitConfirmMessage}
              </p>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowExitModal(false)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowExitModal(false);
                    void exitNativeApp();
                    logNav(currentUrl, 'back', 'Confirmed exit — App.exitApp() invoked');
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer"
                  style={{ backgroundColor: config.themeColor }}
                >
                  Exit App
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Banner placement if configured */}
      {config.adConfig.bannerPosition === 'bottom' && adBannerElement}
    </div>
  );
};
