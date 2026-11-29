'use client';

import React from 'react';
import {
  FiHardDrive,
  FiServer,
  FiRefreshCw,
  FiGrid,
  FiList,
  FiWifi,
  FiWifiOff,
  FiChevronDown,
  FiTrash2,
} from 'react-icons/fi';
import { StorageItem, ServerStatus, ViewMode } from '@/types/explorer';

interface HeaderBarProps {
  currentStorage: StorageItem | null;
  serverStatus: ServerStatus;
  isLive: boolean;
  viewMode: ViewMode;
  onOpenStorageSelector: () => void;
  onOpenServerConfig: () => void;
  onOpenTrash: () => void;
  onRefresh: () => void;
  onToggleViewMode: () => void;
  isLoading: boolean;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  currentStorage,
  serverStatus,
  isLive,
  viewMode,
  onOpenStorageSelector,
  onOpenServerConfig,
  onOpenTrash,
  onRefresh,
  onToggleViewMode,
  isLoading,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-neutral-900/95 backdrop-blur-md border-b border-neutral-800 text-white px-3 sm:px-6 py-2 pt-[calc(0.5rem+env(safe-area-inset-top,0px))] transition-all">
      <div className="flex items-center justify-between gap-2 max-w-7xl mx-auto w-full">
        <div className="flex items-center gap-2 min-w-0 flex-1 max-w-md">
          <button
            type="button"
            onClick={onOpenStorageSelector}
            className="w-full flex items-center justify-between gap-2 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl bg-neutral-800/90 hover:bg-neutral-700/80 active:bg-neutral-700 transition-colors text-left border border-neutral-700/60 cursor-pointer touch-manipulation min-w-0"
            title="Pilih atau ganti Storage Laptop"
          >
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">
                <FiHardDrive className="text-xs sm:text-base" />
              </div>
              <div className="min-w-0 flex-1">
                <span className="block text-[8px] sm:text-[9px] uppercase font-bold text-neutral-400 tracking-wider">
                  Storage
                </span>
                <span className="block text-xs sm:text-sm font-semibold text-neutral-100 truncate">
                  {currentStorage ? currentStorage.name : 'Pilih Storage Laptop'}
                </span>
              </div>
            </div>
            <FiChevronDown className="text-neutral-400 text-xs shrink-0 ml-1" />
          </button>
        </div>

        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenServerConfig}
            className={`flex items-center gap-1 px-2 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-medium border transition-colors cursor-pointer touch-manipulation ${
              serverStatus === 'connected'
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20'
                : serverStatus === 'checking'
                ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                : 'bg-rose-500/15 text-rose-400 border-rose-500/40 hover:bg-rose-500/25 animate-pulse'
            }`}
            title="Pengaturan IP Server Laptop"
          >
            {serverStatus === 'connected' ? (
              <>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping shrink-0" />
                <FiWifi className="text-xs shrink-0" />
                <span className="hidden sm:inline">{isLive ? 'Tersambung' : 'Demo Mode'}</span>
                <span className="sm:hidden">{isLive ? 'Online' : 'Demo'}</span>
              </>
            ) : serverStatus === 'checking' ? (
              <>
                <FiRefreshCw className="text-xs animate-spin shrink-0" />
                <span className="hidden sm:inline">Memeriksa...</span>
              </>
            ) : (
              <>
                <FiWifiOff className="text-xs shrink-0" />
                <span className="hidden sm:inline">Tidak Tersambung</span>
                <span className="sm:hidden">Offline</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleViewMode}
            className="w-7 h-7 sm:w-9 sm:h-9 rounded-xl bg-neutral-800 text-neutral-300 hover:text-white hover:bg-neutral-700 active:bg-neutral-650 flex items-center justify-center transition-colors cursor-pointer touch-manipulation"
            title={viewMode === 'grid' ? 'Beralih ke Tampilan List' : 'Beralih ke Tampilan Grid'}
          >
            {viewMode === 'grid' ? <FiList className="text-xs sm:text-sm" /> : <FiGrid className="text-xs sm:text-sm" />}
          </button>

          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            className="w-7 h-7 sm:w-9 sm:h-9 rounded-xl bg-neutral-800 text-neutral-300 hover:text-white hover:bg-neutral-700 active:bg-neutral-650 flex items-center justify-center transition-colors disabled:opacity-40 cursor-pointer touch-manipulation"
            title="Segarkan data dari server laptop"
          >
            <FiRefreshCw className={`text-xs sm:text-sm ${isLoading ? 'animate-spin' : ''}`} />
          </button>

          <button
            type="button"
            onClick={onOpenTrash}
            className="w-7 h-7 sm:w-9 sm:h-9 rounded-xl bg-neutral-800 text-neutral-300 hover:text-amber-400 hover:bg-neutral-700 active:bg-neutral-650 flex items-center justify-center transition-colors cursor-pointer touch-manipulation"
            title="Buka Tempat Sampah (Trash)"
          >
            <FiTrash2 className="text-xs sm:text-sm" />
          </button>

          <button
            type="button"
            onClick={onOpenServerConfig}
            className="hidden sm:flex w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-neutral-800 text-neutral-300 hover:text-white hover:bg-neutral-700 active:bg-neutral-650 items-center justify-center transition-colors cursor-pointer touch-manipulation"
            title="Atur IP Server Laptop"
          >
            <FiServer className="text-sm" />
          </button>
        </div>
      </div>
    </header>
  );
};
