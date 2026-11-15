'use client';

import React, { useState } from 'react';
import { FiFolderPlus, FiX, FiCheck } from 'react-icons/fi';

interface CreateFolderModalProps {
  isOpen: boolean;
  currentPath: string;
  onClose: () => void;
  onCreateFolder: (name: string) => Promise<boolean>;
}

export const CreateFolderModal: React.FC<CreateFolderModalProps> = ({
  isOpen,
  currentPath,
  onClose,
  onCreateFolder,
}) => {
  const [folderName, setFolderName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = folderName.trim();
    if (!cleanName) {
      setError('Masukkan nama folder');
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const ok = await onCreateFolder(cleanName);
      if (ok) {
        setFolderName('');
        onClose();
      } else {
        setError('Gagal membuat folder');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 touch-manipulation animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-neutral-900 border border-neutral-800 rounded-2xl p-5 shadow-2xl animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
              <FiFolderPlus className="text-base" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-semibold text-white">Buat Folder Baru</h3>
              <p className="text-[11px] text-neutral-400">
                Di: <span className="font-mono text-neutral-300">{currentPath || '/'}</span>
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

        <form onSubmit={handleSubmit} className="mt-4">
          <label className="block text-[11px] font-medium text-neutral-300 mb-1.5">
            Nama Folder
          </label>
          <input
            type="text"
            value={folderName}
            onChange={(e) => {
              setFolderName(e.target.value);
              if (error) setError(null);
            }}
            placeholder="Contoh: Foto Liburan, Arsip 2026..."
            autoFocus
            className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-950 border border-neutral-700 text-white placeholder-neutral-500 text-xs focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
          />

          {error && (
            <p className="text-[11px] text-rose-400 mt-2 font-medium">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 mt-5">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="px-3.5 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 active:bg-neutral-650 text-neutral-300 text-xs font-semibold transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isLoading || !folderName.trim()}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer shadow-md shadow-blue-500/20"
            >
              <FiCheck className="text-xs" />
              <span>{isLoading ? 'Membuat...' : 'Buat Folder'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
