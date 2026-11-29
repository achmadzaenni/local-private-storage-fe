'use client';

import React, { useState } from 'react';
import {
  FiX,
  FiDownload,
  FiTrash2,
  FiMove,
  FiCopy,
  FiFileText,
  FiCalendar,
  FiHardDrive,
  FiImage,
  FiMaximize2,
  FiCheck,
  FiEdit2,
} from 'react-icons/fi';
import { FileItem } from '@/types/explorer';

interface FileDetailModalProps {
  isOpen: boolean;
  item: FileItem | null;
  storageName: string;
  onClose: () => void;
  onDownload: (item: FileItem) => void;
  onMove: (item: FileItem) => void;
  onCopy: (item: FileItem) => void;
  onDelete: (item: FileItem) => void;
  onOpenViewer?: (item: FileItem) => void;
  onRename?: (item: FileItem) => void;
}

export const FileDetailModal: React.FC<FileDetailModalProps> = ({
  isOpen,
  item,
  storageName,
  onClose,
  onDownload,
  onMove,
  onCopy,
  onDelete,
  onOpenViewer,
  onRename,
}) => {
  const [copied, setCopied] = useState(false);
  const [isFullPreview, setIsFullPreview] = useState(false);

  if (!isOpen || !item) return null;

  const isImage =
    !item.isDirectory &&
    (item.mimeType.startsWith('image/') ||
      /\.(jpg|jpeg|png|webp|gif|svg|avif|heic)$/i.test(item.name));

  const handleCopyName = () => {
    if (typeof navigator !== 'undefined') {
      navigator.clipboard.writeText(item.name);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4 touch-manipulation animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-3xl bg-neutral-900 border-t sm:border border-neutral-800 rounded-t-3xl sm:rounded-2xl max-h-[92vh] sm:max-h-[85vh] flex flex-col overflow-hidden shadow-2xl animate-in slide-in-from-bottom-8 sm:zoom-in-95 duration-200 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] sm:pb-0"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 sm:px-6 py-3 border-b border-neutral-800 shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-blue-500/15 text-blue-400 flex items-center justify-center">
              <FiImage className="text-sm sm:text-base" />
            </div>
            <h3 className="text-xs sm:text-sm font-semibold text-white">Detail Informasi File</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-neutral-800 text-neutral-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <FiX className="text-base" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto sm:grid sm:grid-cols-12 min-h-0">
          <div className="sm:col-span-7 p-4 bg-neutral-950 flex flex-col items-center justify-center border-b sm:border-b-0 sm:border-r border-neutral-800 relative min-h-[220px]">
            {isImage && item.url ? (
              <div className="relative w-full h-full flex items-center justify-center">
                <img
                  src={item.url}
                  alt={item.name}
                  className={`w-full max-h-[300px] sm:max-h-[420px] object-contain rounded-xl transition-all cursor-pointer ${
                    isFullPreview ? 'max-h-[70vh]' : ''
                  }`}
                  onClick={() => onOpenViewer && onOpenViewer(item)}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (onOpenViewer) {
                      onOpenViewer(item);
                    } else {
                      setIsFullPreview(!isFullPreview);
                    }
                  }}
                  className="absolute top-2 right-2 px-2.5 py-1.5 rounded-lg bg-black/60 backdrop-blur-md text-white/90 hover:text-white flex items-center gap-1 text-xs border border-white/10 cursor-pointer"
                  title="Lihat Galeri Fullscreen"
                >
                  <FiMaximize2 />
                  <span className="text-[10px]">Fullscreen</span>
                </button>
              </div>
            ) : (
              <div className="p-8 flex flex-col items-center justify-center text-center">
                <FiFileText className="text-5xl text-neutral-600 mb-2" />
                <p className="text-sm font-semibold text-neutral-300">File Non-Gambar</p>
                <p className="text-xs text-neutral-500 mt-1">
                  Ekstensi: {item.extension || 'Tidak diketahui'}
                </p>
              </div>
            )}
          </div>

          <div className="sm:col-span-5 p-4 sm:p-5 flex flex-col justify-between overflow-y-auto space-y-4">
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-neutral-800/60 border border-neutral-700/50">
                <span className="text-[10px] uppercase font-bold text-neutral-400 tracking-wider">
                  Nama File
                </span>
                <div className="flex items-center justify-between gap-2 mt-1">
                  <p className="text-xs font-semibold text-white break-all">{item.name}</p>
                  <button
                    type="button"
                    onClick={handleCopyName}
                    className="w-7 h-7 rounded-lg bg-neutral-700 hover:bg-neutral-600 active:bg-neutral-500 text-neutral-300 hover:text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                    title="Salin nama file"
                  >
                    {copied ? (
                      <FiCheck className="text-xs text-emerald-400" />
                    ) : (
                      <FiCopy className="text-xs" />
                    )}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 rounded-xl bg-neutral-800/60 border border-neutral-700/50">
                  <div className="flex items-center gap-1.5 text-neutral-400 text-[10px] mb-0.5">
                    <FiHardDrive className="text-xs text-blue-400" />
                    <span>Ukuran</span>
                  </div>
                  <p className="text-xs font-semibold text-white">{item.formattedSize}</p>
                </div>

                <div className="p-2.5 rounded-xl bg-neutral-800/60 border border-neutral-700/50">
                  <div className="flex items-center gap-1.5 text-neutral-400 text-[10px] mb-0.5">
                    <FiImage className="text-xs text-indigo-400" />
                    <span>Format</span>
                  </div>
                  <p className="text-xs font-semibold text-white uppercase">
                    {item.extension || item.mimeType}
                  </p>
                </div>

                <div className="p-2.5 rounded-xl bg-neutral-800/60 border border-neutral-700/50 col-span-2">
                  <div className="flex items-center gap-1.5 text-neutral-400 text-[10px] mb-0.5">
                    <FiHardDrive className="text-xs text-emerald-400" />
                    <span>Lokasi di Laptop</span>
                  </div>
                  <p className="text-[11px] font-mono text-neutral-300 break-all leading-tight">
                    {storageName} &rarr; {item.path}
                  </p>
                </div>

                <div className="p-2.5 rounded-xl bg-neutral-800/60 border border-neutral-700/50 col-span-2">
                  <div className="flex items-center gap-1.5 text-neutral-400 text-[10px] mb-0.5">
                    <FiCalendar className="text-xs text-amber-400" />
                    <span>Waktu Terakhir Diperbarui</span>
                  </div>
                  <p className="text-[11px] font-medium text-neutral-200">{item.updatedAt}</p>
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-neutral-800/80 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onDownload(item)}
                className="flex-1 min-w-[120px] flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white text-xs font-semibold transition-colors shadow-md shadow-blue-500/20 cursor-pointer touch-manipulation"
              >
                <FiDownload className="text-sm" />
                <span>Download</span>
              </button>

              {onRename && (
                <button
                  type="button"
                  onClick={() => onRename(item)}
                  className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-neutral-800 hover:bg-neutral-700 active:bg-neutral-650 text-neutral-200 text-xs font-semibold border border-neutral-700 transition-colors cursor-pointer touch-manipulation"
                  title="Ganti nama file"
                >
                  <FiEdit2 className="text-xs text-blue-400" />
                  <span>Ganti Nama</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onMove(item)}
                className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-neutral-800 hover:bg-neutral-700 active:bg-neutral-650 text-neutral-200 text-xs font-semibold border border-neutral-700 transition-colors cursor-pointer touch-manipulation"
                title="Pindahkan file ke folder lain"
              >
                <FiMove className="text-xs" />
                <span>Pindah</span>
              </button>

              <button
                type="button"
                onClick={() => onCopy(item)}
                className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-neutral-800 hover:bg-neutral-700 active:bg-neutral-650 text-neutral-200 text-xs font-semibold border border-neutral-700 transition-colors cursor-pointer touch-manipulation"
                title="Salin file ke folder lain"
              >
                <FiCopy className="text-xs" />
                <span>Salin</span>
              </button>

              <button
                type="button"
                onClick={() => onDelete(item)}
                className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 active:bg-rose-600/40 text-rose-300 text-xs font-semibold border border-rose-500/30 transition-colors cursor-pointer touch-manipulation"
                title="Hapus file"
              >
                <FiTrash2 className="text-xs" />
                <span>Hapus</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
