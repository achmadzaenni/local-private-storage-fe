'use client';

import React, { useState, useMemo } from 'react';
import {
  FiHardDrive,
  FiFolder,
  FiCheck,
  FiX,
  FiDatabase,
  FiRefreshCw,
  FiServer,
  FiExternalLink,
  FiSearch,
} from 'react-icons/fi';
import { StorageItem } from '@/types/explorer';

interface StorageSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  storages: StorageItem[];
  selectedStorage: StorageItem | null;
  onSelectStorage: (storage: StorageItem) => void;
  onRefreshStorages?: () => void;
  onOpenServerConfig?: () => void;
  serverUrl?: string;
  isConnecting?: boolean;
}

export const StorageSelectorModal: React.FC<StorageSelectorModalProps> = ({
  isOpen,
  onClose,
  storages,
  selectedStorage,
  onSelectStorage,
  onRefreshStorages,
  onOpenServerConfig,
  isConnecting = false,
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredStorages = useMemo(() => {
    if (!searchQuery.trim()) return storages;
    const q = searchQuery.toLowerCase();
    return storages.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.path.toLowerCase().includes(q) ||
        (s.description && s.description.toLowerCase().includes(q))
    );
  }, [storages, searchQuery]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4 touch-manipulation animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-neutral-900 border-t sm:border border-neutral-800 rounded-t-3xl sm:rounded-2xl max-h-[85vh] flex flex-col shadow-2xl animate-in slide-in-from-bottom-6 sm:zoom-in-95 duration-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-4 border-b border-neutral-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">
              <FiDatabase className="text-base" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">
                Pilih Storage / Drive Laptop
              </h3>
              <p className="text-[11px] text-neutral-400">
                Pilih drive, flashdisk USB, atau folder di laptop
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {onRefreshStorages && (
              <button
                type="button"
                onClick={onRefreshStorages}
                disabled={isConnecting}
                className="w-8 h-8 rounded-full bg-neutral-800 text-neutral-300 hover:text-white flex items-center justify-center transition-colors disabled:opacity-50 cursor-pointer"
                title="Pindai ulang storage / USB baru"
              >
                <FiRefreshCw className={`text-xs ${isConnecting ? 'animate-spin' : ''}`} />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-neutral-800 text-neutral-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <FiX className="text-base" />
            </button>
          </div>
        </div>

        {storages.length > 0 && (
          <div className="px-4 pt-3 pb-1 shrink-0">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-neutral-400">
                <FiSearch className="text-xs" />
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari storage, drive C:, USB, atau folder..."
                className="w-full pl-8 pr-8 py-2 rounded-xl bg-neutral-950 border border-neutral-700 text-white placeholder-neutral-500 text-xs focus:outline-none focus:border-blue-500 transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-neutral-400 hover:text-white cursor-pointer"
                >
                  <FiX className="text-xs" />
                </button>
              )}
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {storages.length === 0 ? (
            <div className="py-8 px-2 text-center space-y-3">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center">
                <FiServer className="text-xl" />
              </div>
              <div>
                <p className="text-xs font-semibold text-white">
                  Belum Ada Storage Terhubung
                </p>
                <p className="text-[11px] text-neutral-400 mt-1 max-w-xs mx-auto leading-relaxed">
                  Pastikan server lokal di laptop menyala dan alamat IP laptop sudah sesuai.
                </p>
              </div>

              {onOpenServerConfig && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenServerConfig();
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition-colors shadow-md shadow-blue-500/20 cursor-pointer"
                >
                  <FiServer className="text-xs" />
                  <span>Atur Alamat IP Server Laptop</span>
                </button>
              )}
            </div>
          ) : filteredStorages.length === 0 ? (
            <div className="py-8 text-center text-xs text-neutral-400">
              Tidak ada storage yang cocok dengan &quot;{searchQuery}&quot;
            </div>
          ) : (
            filteredStorages.map((storage) => {
              const isSelected = selectedStorage?.id === storage.id;
              const isExternal = storage.type === 'external';

              return (
                <button
                  key={storage.id}
                  type="button"
                  onClick={() => {
                    onSelectStorage(storage);
                    onClose();
                  }}
                  className={`w-full text-left p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 cursor-pointer touch-manipulation ${
                    isSelected
                      ? 'bg-blue-600/15 border-blue-500 ring-1 ring-blue-500 shadow-md'
                      : 'bg-neutral-800/70 border-neutral-700/60 hover:bg-neutral-800 active:bg-neutral-750'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-blue-500 text-white shadow-md shadow-blue-500/30'
                          : isExternal
                          ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                          : storage.type === 'drive'
                          ? 'bg-neutral-700 text-neutral-200'
                          : 'bg-indigo-500/20 text-indigo-400'
                      }`}
                    >
                      {storage.type === 'drive' ? (
                        <FiHardDrive className="text-xl" />
                      ) : isExternal ? (
                        <FiExternalLink className="text-xl" />
                      ) : (
                        <FiFolder className="text-xl" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs sm:text-sm font-semibold text-white truncate">
                          {storage.name}
                        </span>
                        {isExternal && (
                          <span className="px-1.5 py-0.5 text-[9px] uppercase font-bold bg-amber-500/20 text-amber-300 rounded border border-amber-500/30 shrink-0">
                            USB
                          </span>
                        )}
                        {storage.type === 'drive' && !isExternal && (
                          <span className="px-1.5 py-0.5 text-[9px] uppercase font-bold bg-neutral-700 text-neutral-300 rounded shrink-0">
                            DRIVE
                          </span>
                        )}
                      </div>

                      <p className="text-[11px] text-neutral-400 font-mono truncate mt-0.5">
                        {storage.path}
                      </p>

                      {storage.freeSpace && (
                        <p className="text-[10px] text-neutral-400 mt-0.5 font-medium">
                          Tersedia <span className="text-emerald-400">{storage.freeSpace}</span>{' '}
                          {storage.totalSpace && `dari ${storage.totalSpace}`}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0 pl-1">
                    {isSelected ? (
                      <div className="w-6 h-6 rounded-full bg-blue-500 text-white flex items-center justify-center shadow-sm">
                        <FiCheck className="text-xs stroke-[3]" />
                      </div>
                    ) : (
                      <span className="text-xs text-blue-400 font-medium px-2.5 py-1 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 transition-colors">
                        Pilih
                      </span>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] bg-neutral-950/80 border-t border-neutral-800 text-[11px] text-neutral-400 flex items-center justify-between">
          <span>{filteredStorages.length} storage tersedia</span>
          {onOpenServerConfig && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenServerConfig();
              }}
              className="text-blue-400 hover:text-blue-300 font-medium cursor-pointer"
            >
              Pengaturan IP & OTP &rarr;
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
