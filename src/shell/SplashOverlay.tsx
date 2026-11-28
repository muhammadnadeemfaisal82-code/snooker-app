import React from 'react';
import { Gamepad2, Globe } from 'lucide-react';
import type { AppConfig } from './types';

interface SplashOverlayProps {
  config: AppConfig;
  progress: number;
}

export const SplashOverlay: React.FC<SplashOverlayProps> = ({ config, progress }) => {
  const isGame = config.orientation === 'landscape' || /snooker|ludo|game/i.test(config.appName);

  return (
    <div
      className="absolute inset-0 z-30 flex flex-col items-center justify-center p-6 transition-opacity duration-300"
      style={{ backgroundColor: config.backgroundColor }}
      role="status"
      aria-live="polite"
    >
      <div className="flex flex-col items-center text-center max-w-xs w-full">
        <div
          className="w-16 h-16 rounded-2xl flex items-center justify-center mb-5 shadow-lg border border-white/10"
          style={{ backgroundColor: config.themeColor }}
        >
          {isGame ? (
            <Gamepad2 className="w-8 h-8 text-white" strokeWidth={2} />
          ) : (
            <Globe className="w-8 h-8 text-white" strokeWidth={2} />
          )}
        </div>

        <h2 className="text-xl font-bold tracking-tight text-white mb-1.5 font-display">
          {config.appName}
        </h2>
        <p className="text-xs text-slate-300/90 mb-6 leading-relaxed">
          {config.splash.tagline || 'Preparing application runtime'}
        </p>

        {config.splash.showProgress && (
          <div className="w-44 h-1.5 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-150"
              style={{
                width: `${Math.min(100, Math.max(8, progress))}%`,
                backgroundColor: config.themeColor,
              }}
            />
          </div>
        )}

        <p className="mt-4 text-[11px] font-mono tabular-nums text-slate-400">
          v{config.versionName}
        </p>
      </div>
    </div>
  );
};
