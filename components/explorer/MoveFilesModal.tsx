'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  FiMove,
  FiCopy,
  FiFolder,
  FiX,
  FiCheck,
  FiRefreshCw,
  FiSearch,
} from 'react-icons/fi';
import { StorageApiService } from '@/services/storageApi';

interface MoveFilesModalProps {
  isOpen: boolean;
  storageId: string;
  sourcePaths: string[];
  currentPath: string;
  onClose: () => void;
  onConfirmMove: (targetFolderPath: string) => Promise<boolean>;
  onConfirmCopy: (targetFolderPath: string) => Promise<boolean>;
}

export const MoveFilesModal: React.FC<MoveFilesModalProps> = ({
  isOpen,
  storageId,
  sourcePaths,
  currentPath,
  onClose,
  onConfirmMove,
  onConfirmCopy,
}) => {
  const [folders, setFolders] = useState<{ path: string; name: string }[]>([]);
  const [selectedFolder, setSelectedFolder] = useState<string>('/');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [actionType, setActionType] = useState<'move' | 'copy'>('move');
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen && storageId) {
      loadFolders();
      setSelectedFolder('/');
      setSearchQuery('');
      setActionType('move');
    }
  }, [isOpen, storageId]);

  const loadFolders = async () => {
    setIsLoading(true);
    try {
      const list = await StorageApiService.getFolderTree(storageId);
      setFolders(list);
    } catch {
      setFolders([{ path: '/', name: '📁 Root (Folder Utama)' }]);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredFolders = useMemo(() => {
    if (!searchQuery.trim()) return folders;
    const q = searchQuery.toLowerCase();
    return folders.filter(
      (f) => f.name.toLowerCase().includes(q) || f.path.toLowerCase().includes(q)
    );
  }, [folders, searchQuery]);

  if (!isOpen) return null;

  const handleAction = async () => {
    if (selectedFolder === currentPath && actionType === 'move') {
      alert('Folder tujuan sama dengan folder saat ini untuk memindahkan file.');
      return;
    }

    setIsSubmitting(true);
    try {
      const ok =
        actionType === 'move'
          ? await onConfirmMove(selectedFolder)
          : await onConfirmCopy(selectedFolder);
      if (ok) {
        onClose();
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4 touch-manipulation animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-neutral-900 border-t sm:border border-neutral-800 rounded-t-3xl sm:rounded-2xl p-5 shadow-2xl animate-in slide-in-from-bottom-8 sm:zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                actionType === 'move'
                  ? 'bg-blue-500/20 text-blue-400'
                  : 'bg-emerald-500/20 text-emerald-400'
              }`}
            >
              {actionType === 'move' ? <FiMove className="text-base" /> : <FiCopy className="text-base" />}
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-semibold text-white">
                {actionType === 'move' ? 'Pindahkan' : 'Salin (Copy)'} {sourcePaths.length} File
              </h3>
              <p className="text-[11px] text-neutral-400">
                Pilih folder tujuan di server laptop
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-neutral-800 text-neutral-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <FiX />
          </button>
        </div>

        <div className="mt-3.5 flex rounded-xl bg-neutral-950 p-1 border border-neutral-800">
          <button
            type="button"
            onClick={() => setActionType('move')}
            className={`flex-1 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              actionType === 'move'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <FiMove className="text-xs" />
            <span>Pindahkan</span>
          </button>
          <button
            type="button"
            onClick={() => setActionType('copy')}
            className={`flex-1 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              actionType === 'copy'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <FiCopy className="text-xs" />
            <span>Salin (Copy)</span>
          </button>
        </div>

        <div className="mt-3 relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-neutral-400">
            <FiSearch className="text-xs" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama folder..."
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

        <div className="mt-3">
          <div className="flex items-center justify-between text-[11px] font-semibold text-neutral-400 uppercase tracking-wider mb-2">
            <span>Folder Tujuan</span>
            <span>{filteredFolders.length} ditemukan</span>
          </div>

          {isLoading ? (
            <div className="py-8 flex items-center justify-center gap-2 text-xs text-neutral-400">
              <FiRefreshCw className="animate-spin text-sm" />
              <span>Memuat daftar folder...</span>
            </div>
          ) : filteredFolders.length === 0 ? (
            <div className="py-8 text-center text-xs text-neutral-400">
              Tidak ada folder yang cocok dengan &quot;{searchQuery}&quot;
            </div>
          ) : (
            <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
              {filteredFolders.map((f) => {
                const isCurrent = f.path === currentPath;
                const isSelected = selectedFolder === f.path;

                return (
                  <button
                    key={f.path}
                    type="button"
                    onClick={() => setSelectedFolder(f.path)}
                    className={`w-full text-left p-2.5 rounded-xl border flex items-center justify-between transition-colors cursor-pointer touch-manipulation ${
                      isSelected
                        ? actionType === 'move'
                          ? 'bg-blue-600/15 border-blue-500 text-white shadow-sm'
                          : 'bg-emerald-600/15 border-emerald-500 text-white shadow-sm'
                        : isCurrent && actionType === 'move'
                        ? 'bg-neutral-800/40 border-neutral-800 text-neutral-500'
                        : 'bg-neutral-800/80 border-neutral-700/60 text-neutral-200 hover:bg-neutral-800 active:bg-neutral-750'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <FiFolder
                        className={`text-base shrink-0 ${
                          isSelected
                            ? actionType === 'move'
                              ? 'text-blue-400'
                              : 'text-emerald-400'
                            : 'text-amber-400'
                        }`}
                      />
                      <div className="min-w-0">
                        <span className="block text-xs font-semibold truncate">
                          {f.name}
                        </span>
                        <span className="block text-[10px] text-neutral-400 font-mono truncate">
                          {f.path}
                        </span>
                      </div>
                    </div>

                    {isCurrent && (
                      <span className="text-[10px] text-neutral-500 font-medium px-2 py-0.5 rounded bg-neutral-800 shrink-0">
                        Folder ini
                      </span>
                    )}

                    {isSelected && (!isCurrent || actionType === 'copy') && (
                      <div
                        className={`w-5 h-5 rounded-full text-white flex items-center justify-center shrink-0 ${
                          actionType === 'move' ? 'bg-blue-500' : 'bg-emerald-500'
                        }`}
                      >
                        <FiCheck className="text-xs" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 mt-4 pt-3 border-t border-neutral-800">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 active:bg-neutral-650 text-neutral-300 text-xs font-semibold transition-colors cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleAction}
            disabled={isSubmitting || (selectedFolder === currentPath && actionType === 'move')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer shadow-md ${
              actionType === 'move'
                ? 'bg-blue-600 hover:bg-blue-500 active:bg-blue-700 shadow-blue-500/20'
                : 'bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 shadow-emerald-500/20'
            }`}
          >
            <FiCheck className="text-xs" />
            <span>
              {isSubmitting
                ? actionType === 'move'
                  ? 'Memindahkan...'
                  : 'Menyalin...'
                : actionType === 'move'
                ? 'Pindahkan ke Sini'
                : 'Salin ke Sini'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
