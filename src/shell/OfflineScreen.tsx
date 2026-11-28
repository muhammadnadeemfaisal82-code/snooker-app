import React from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';
import type { AppConfig } from './types';

interface OfflineScreenProps {
  config: AppConfig;
  retrying: boolean;
  onRetry: () => void;
}

export const OfflineScreen: React.FC<OfflineScreenProps> = ({
  config,
  retrying,
  onRetry,
}) => {
  return (
    <div
      className="absolute inset-0 z-20 flex flex-col items-center justify-center p-6 text-center"
      style={{ backgroundColor: config.backgroundColor }}
      role="alert"
    >
      <div className="max-w-sm w-full rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm">
        <div
          className="w-12 h-12 rounded-xl mx-auto mb-4 flex items-center justify-center border border-white/10"
          style={{ backgroundColor: `${config.themeColor}24` }}
        >
          <WifiOff className="w-6 h-6 text-white" strokeWidth={1.8} />
        </div>

        <h2 className="text-lg font-semibold text-white mb-2 font-display">
          Connection Unavailable
        </h2>
        <p className="text-sm text-slate-300 leading-relaxed mb-5">
          {config.shortName || config.appName} could not reach the server. Check your Wi-Fi or mobile data connection and try again.
        </p>

        <button
          type="button"
          onClick={onRetry}
          disabled={retrying}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium text-white transition-opacity hover:opacity-95 disabled:opacity-60 cursor-pointer"
          style={{ backgroundColor: config.themeColor }}
        >
          <RefreshCw className={`w-4 h-4 ${retrying ? 'animate-spin' : ''}`} />
          <span>{retrying ? 'Checking Connection...' : 'Retry Connection'}</span>
        </button>

        <p className="mt-4 text-[11px] text-slate-400 font-mono truncate">
          {config.startUrl}
        </p>
      </div>
    </div>
  );
};
