'use client';

import React from 'react';
import { FiWifiOff, FiRefreshCw, FiSettings, FiPlay } from 'react-icons/fi';

interface DisconnectedBannerProps {
  serverUrl: string;
  onRetry: () => void;
  onOpenConfig: () => void;
  onEnableDemo?: () => void;
  isRetrying: boolean;
}

export const DisconnectedBanner: React.FC<DisconnectedBannerProps> = ({
  serverUrl,
  onRetry,
  onOpenConfig,
  onEnableDemo,
  isRetrying,
}) => {
  return (
    <div className="px-3 sm:px-6 my-3 w-full max-w-7xl mx-auto">
      <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-b from-rose-950/40 to-neutral-900 border border-rose-500/30 text-white shadow-xl">
        <div className="flex items-start gap-3 sm:gap-4">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0 border border-rose-500/30">
            <FiWifiOff className="text-xl sm:text-2xl" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-xs sm:text-sm font-semibold text-rose-300">
                Tidak Tersambung ke Server Laptop
              </h3>
              <span className="inline-block w-2 h-2 rounded-full bg-rose-500 animate-ping" />
            </div>
            <p className="text-[11px] sm:text-xs text-neutral-400 mt-1 leading-relaxed">
              Target server:{' '}
              <span className="font-mono text-neutral-200 bg-neutral-800 px-1.5 py-0.5 rounded text-[11px] font-semibold">
                {serverUrl}
              </span>
              . Pastikan <code className="text-blue-400">python server_laptop_example.py</code> sudah
              berjalan di laptop dan HP berada di jaringan WiFi yang sama.
            </p>

            <div className="flex flex-wrap items-center gap-2 mt-3.5">
              <button
                type="button"
                onClick={onRetry}
                disabled={isRetrying}
                className="flex items-center gap-1.5 px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl bg-rose-600 hover:bg-rose-500 active:bg-rose-700 text-white text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer touch-manipulation"
              >
                <FiRefreshCw className={`text-xs ${isRetrying ? 'animate-spin' : ''}`} />
                <span>{isRetrying ? 'Mencoba Sambung...' : 'Sambung Ulang'}</span>
              </button>

              <button
                type="button"
                onClick={onOpenConfig}
                className="flex items-center gap-1.5 px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 active:bg-neutral-650 text-neutral-200 text-xs font-semibold border border-neutral-700 transition-colors cursor-pointer touch-manipulation"
              >
                <FiSettings className="text-xs" />
                <span>Atur IP Laptop</span>
              </button>

              {onEnableDemo && (
                <button
                  type="button"
                  onClick={onEnableDemo}
                  className="flex items-center gap-1.5 px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 text-xs font-semibold border border-blue-500/30 transition-colors cursor-pointer touch-manipulation ml-auto"
                >
                  <FiPlay className="text-xs" />
                  <span>Mode Demo UI</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
