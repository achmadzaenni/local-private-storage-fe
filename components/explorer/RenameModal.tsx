'use client';

import React, { useState, useEffect, useRef } from 'react';
import { FiEdit2, FiX, FiCheck, FiRefreshCw, FiAlertCircle } from 'react-icons/fi';
import { FileItem } from '@/types/explorer';

interface RenameModalProps {
  isOpen: boolean;
  item: FileItem | null;
  onClose: () => void;
  onRename: (item: FileItem, newName: string) => Promise<boolean>;
}

export const RenameModal: React.FC<RenameModalProps> = ({
  isOpen,
  item,
  onClose,
  onRename,
}) => {
  const [name, setName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen && item) {
      setName(item.name);
      setError(null);
      setIsLoading(false);
      setTimeout(() => {
        if (inputRef.current) {
          inputRef.current.focus();
          const dotIdx = item.isDirectory ? -1 : item.name.lastIndexOf('.');
          if (dotIdx > 0) {
            inputRef.current.setSelectionRange(0, dotIdx);
          } else {
            inputRef.current.select();
          }
        }
      }, 50);
    }
  }, [isOpen, item]);

  if (!isOpen || !item) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      setError('Nama tidak boleh kosong');
      return;
    }

    if (cleanName === item.name) {
      onClose();
      return;
    }

    const forbiddenChars = '<>:"/\\|?*';
    for (const char of forbiddenChars) {
      if (cleanName.includes(char)) {
        setError(`Nama tidak boleh mengandung karakter ${forbiddenChars}`);
        return;
      }
    }

    setIsLoading(true);
    setError(null);
    try {
      const success = await onRename(item, cleanName);
      if (success) {
        onClose();
      } else {
        setError('Gagal mengubah nama');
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
      onClick={() => {
        if (!isLoading) onClose();
      }}
    >
      <div
        className="w-full max-w-sm bg-neutral-900 border border-neutral-800 rounded-2xl p-5 shadow-2xl animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-blue-500/15 text-blue-400 flex items-center justify-center shrink-0">
              <FiEdit2 className="text-base" />
            </div>
            <div className="min-w-0">
              <h3 className="text-xs sm:text-sm font-semibold text-white truncate">
                Ganti Nama {item.isDirectory ? 'Folder' : 'File'}
              </h3>
              <p className="text-[11px] text-neutral-400 truncate font-mono">
                {item.name}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              if (!isLoading) onClose();
            }}
            disabled={isLoading}
            className="w-8 h-8 rounded-full bg-neutral-800 text-neutral-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
          >
            <FiX />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4">
          <label className="block text-[11px] font-medium text-neutral-300 mb-1.5">
            Nama Baru
          </label>
          <input
            ref={inputRef}
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError(null);
            }}
            disabled={isLoading}
            className="w-full px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 focus:border-blue-500 text-white placeholder-neutral-500 text-xs focus:outline-none transition-colors disabled:opacity-50"
          />

          {error && (
            <div className="mt-2.5 p-2 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2">
              <FiAlertCircle className="text-sm shrink-0" />
              <span className="truncate">{error}</span>
            </div>
          )}

          <div className="mt-5 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="px-3.5 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 active:bg-neutral-600 text-neutral-300 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isLoading || !name.trim()}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-md shadow-blue-500/20 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <FiRefreshCw className="animate-spin text-xs" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                <>
                  <FiCheck className="text-xs" />
                  <span>Simpan</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
