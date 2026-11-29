'use client';

import React, { useState } from 'react';
import { FiTrash2, FiX, FiAlertTriangle, FiClock } from 'react-icons/fi';

interface DeleteConfirmModalProps {
  isOpen: boolean;
  itemCount: number;
  itemNames: string[];
  onClose: () => void;
  onConfirmDelete: (permanent: boolean) => Promise<boolean>;
}

export const DeleteConfirmModal: React.FC<DeleteConfirmModalProps> = ({
  isOpen,
  itemCount,
  itemNames,
  onClose,
  onConfirmDelete,
}) => {
  const [isDeleting, setIsDeleting] = useState(false);
  const [isPermanent, setIsPermanent] = useState(false);

  if (!isOpen) return null;

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      const ok = await onConfirmDelete(isPermanent);
      if (ok) {
        onClose();
      }
    } finally {
      setIsDeleting(false);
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
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                isPermanent
                  ? 'bg-rose-500/20 text-rose-400'
                  : 'bg-amber-500/20 text-amber-400'
              }`}
            >
              {isPermanent ? (
                <FiAlertTriangle className="text-base" />
              ) : (
                <FiTrash2 className="text-base" />
              )}
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-semibold text-white">
                {isPermanent ? 'Hapus Permanen' : 'Pindahkan ke Trash'}
              </h3>
              <p className="text-[11px] text-neutral-400">
                {isPermanent
                  ? 'Tidak dapat dipulihkan kembali'
                  : 'Dapat dipulihkan dari Tempat Sampah'}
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

        <div className="mt-4">
          <p className="text-xs text-neutral-300 leading-relaxed">
            {isPermanent
              ? 'Yakin ingin menghapus secara permanen '
              : 'Pindahkan ke Tempat Sampah '}
            <strong className="text-white font-semibold">
              {itemCount} {itemCount > 1 ? 'file/folder' : 'file'}
            </strong>{' '}
            dari server laptop?
          </p>

          {itemNames.length > 0 && (
            <div className="mt-2.5 p-2 rounded-xl bg-neutral-950 border border-neutral-800 max-h-24 overflow-y-auto space-y-1">
              {itemNames.slice(0, 5).map((name, idx) => (
                <p key={idx} className="text-[11px] text-neutral-400 font-mono truncate">
                  • {name}
                </p>
              ))}
              {itemNames.length > 5 && (
                <p className="text-[10px] text-neutral-500 italic">
                  + {itemNames.length - 5} file lainnya
                </p>
              )}
            </div>
          )}

          <label className="mt-3.5 flex items-center gap-2 text-xs text-neutral-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isPermanent}
              onChange={(e) => setIsPermanent(e.target.checked)}
              className="w-4 h-4 rounded bg-neutral-950 border-neutral-700 text-rose-600 focus:ring-0 cursor-pointer"
            />
            <span className="text-[11px]">Hapus permanen (lewati Trash)</span>
          </label>
        </div>

        <div className="flex items-center justify-end gap-2 mt-5">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="px-3.5 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 active:bg-neutral-650 text-neutral-300 text-xs font-semibold transition-colors cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={isDeleting}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-xs font-semibold transition-colors cursor-pointer shadow-md ${
              isPermanent
                ? 'bg-rose-600 hover:bg-rose-500 active:bg-rose-700 shadow-rose-600/20'
                : 'bg-amber-600 hover:bg-amber-500 active:bg-amber-700 shadow-amber-600/20'
            }`}
          >
            <FiTrash2 className="text-xs" />
            <span>
              {isDeleting
                ? 'Memproses...'
                : isPermanent
                ? 'Hapus Permanen'
                : 'Pindahkan ke Trash'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
