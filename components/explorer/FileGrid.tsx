'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  FiFolder,
  FiFile,
  FiCheck,
  FiDownload,
  FiInfo,
  FiPlay,
  FiMusic,
  FiChevronDown,
} from 'react-icons/fi';
import { FileItem, getMediaType } from '@/types/explorer';

interface FileGridProps {
  items: FileItem[];
  selectedPaths: string[];
  onToggleSelect: (path: string) => void;
  onOpenFolder: (path: string) => void;
  onOpenFileDetail: (item: FileItem) => void;
  onOpenMediaPlayer: (item: FileItem) => void;
  onDownloadFile: (item: FileItem) => void;
  onRenameItem?: (item: FileItem) => void;
}

const PAGE_SIZE = 60;

export const FileGrid: React.FC<FileGridProps> = ({
  items,
  selectedPaths,
  onToggleSelect,
  onOpenFolder,
  onOpenFileDetail,
  onOpenMediaPlayer,
  onDownloadFile,
  onRenameItem,
}) => {
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);
  const touchTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [items]);

  const handleImageError = (id: string) => {
    setImageErrors((prev) => ({ ...prev, [id]: true }));
  };

  const isSelected = (path: string) => selectedPaths.includes(path);

  const handleTouchStart = (item: FileItem) => {
    if (!onRenameItem) return;
    touchTimerRef.current = setTimeout(() => {
      onRenameItem(item);
    }, 600);
  };

  const handleTouchEnd = () => {
    if (touchTimerRef.current) {
      clearTimeout(touchTimerRef.current);
      touchTimerRef.current = null;
    }
  };

  if (items.length === 0) {
    return (
      <div className="py-24 text-center px-4 max-w-md mx-auto">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-neutral-900 border border-neutral-800 flex items-center justify-center text-neutral-500 mb-3 shadow-inner">
          <FiFolder className="text-2xl" />
        </div>
        <p className="text-sm font-semibold text-neutral-200">Folder ini kosong</p>
        <p className="text-xs text-neutral-400 mt-1 leading-relaxed">
          Belum ada file gambar, video, musik, atau folder di direktori ini
        </p>
      </div>
    );
  }

  const displayedItems = items.slice(0, visibleCount);
  const hasMore = items.length > visibleCount;

  return (
    <div className="p-3 sm:p-6 max-w-7xl mx-auto w-full">
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2.5 sm:gap-4">
        {displayedItems.map((item) => {
          const selected = isSelected(item.path);
          const hasImgError = imageErrors[item.id];
          const mType = getMediaType(item);

          if (item.isDirectory) {
            return (
              <div
                key={item.id}
                className={`relative rounded-2xl p-3 sm:p-4 border transition-all cursor-pointer flex flex-col justify-between aspect-square touch-manipulation select-none content-visibility-auto ${
                  selected
                    ? 'bg-blue-600/15 border-blue-500 shadow-md ring-1 ring-blue-500'
                    : 'bg-neutral-900 border-neutral-800 hover:border-neutral-700 hover:bg-neutral-850 active:bg-neutral-800'
                }`}
                onClick={() => onOpenFolder(item.path)}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  onRenameItem?.(item);
                }}
                onTouchStart={() => handleTouchStart(item)}
                onTouchEnd={handleTouchEnd}
                onTouchMove={handleTouchEnd}
                onContextMenu={(e) => {
                  if (onRenameItem) {
                    e.preventDefault();
                    onRenameItem(item);
                  }
                }}
                title="Klik untuk membuka, klik 2x atau tahan untuk ganti nama"
              >
                <div className="flex items-start justify-between">
                  <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
                    <FiFolder className="text-xl sm:text-2xl" />
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleSelect(item.path);
                    }}
                    className={`w-6 h-6 rounded-lg border flex items-center justify-center transition-colors cursor-pointer touch-manipulation ${
                      selected
                        ? 'bg-blue-500 border-blue-500 text-white'
                        : 'bg-neutral-800/90 border-neutral-700 text-transparent hover:border-neutral-500'
                    }`}
                    title="Pilih folder"
                  >
                    <FiCheck className="text-xs stroke-[3]" />
                  </button>
                </div>

                <div className="min-w-0 mt-2">
                  <h4 className="text-xs sm:text-sm font-semibold text-neutral-100 truncate leading-snug">
                    {item.name}
                  </h4>
                  <p className="text-[10px] sm:text-[11px] text-neutral-400 mt-0.5">
                    {item.formattedSize || 'Folder'}
                  </p>
                </div>
              </div>
            );
          }

          const isMedia = mType === 'image' || mType === 'video' || mType === 'audio';

          return (
            <div
              key={item.id}
              className={`relative group rounded-2xl overflow-hidden border aspect-square cursor-pointer flex flex-col transition-all bg-neutral-900 touch-manipulation select-none content-visibility-auto ${
                selected
                  ? 'border-blue-500 ring-2 ring-blue-500 shadow-lg'
                  : 'border-neutral-800 hover:border-neutral-700'
              }`}
              onClick={() => {
                if (isMedia) {
                  onOpenMediaPlayer(item);
                } else {
                  onOpenFileDetail(item);
                }
              }}
              onDoubleClick={(e) => {
                e.stopPropagation();
                onRenameItem?.(item);
              }}
              onTouchStart={() => handleTouchStart(item)}
              onTouchEnd={handleTouchEnd}
              onTouchMove={handleTouchEnd}
              onContextMenu={(e) => {
                if (onRenameItem) {
                  e.preventDefault();
                  onRenameItem(item);
                }
              }}
              title="Klik untuk membuka, klik 2x atau tahan untuk ganti nama"
            >
              <div className="relative w-full h-full bg-neutral-950 flex items-center justify-center overflow-hidden">
                {mType === 'image' && item.url && !hasImgError ? (
                  <img
                    src={item.thumbnailUrl || item.url}
                    alt={item.name}
                    loading="lazy"
                    decoding="async"
                    onError={() => handleImageError(item.id)}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : mType === 'video' ? (
                  <div className="relative w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-rose-950/40 via-neutral-950 to-neutral-900">
                    {item.thumbnailUrl && !hasImgError ? (
                      <img
                        src={item.thumbnailUrl}
                        alt={item.name}
                        loading="lazy"
                        decoding="async"
                        onError={() => handleImageError(item.id)}
                        className="w-full h-full object-cover opacity-60"
                      />
                    ) : null}
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-12 h-12 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                        <FiPlay className="text-xl ml-0.5 text-rose-400" />
                      </div>
                    </div>
                  </div>
                ) : mType === 'audio' ? (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-emerald-950/40 via-neutral-950 to-neutral-900 p-3">
                    <div className="w-12 h-12 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform mb-1">
                      <FiMusic className="text-xl" />
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center p-3 text-neutral-500">
                    <FiFile className="text-3xl text-neutral-600 mb-1" />
                    <span className="text-[10px] uppercase font-bold tracking-wider text-neutral-400">
                      {item.extension || 'FILE'}
                    </span>
                  </div>
                )}

                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/30 pointer-events-none" />

                <div className="absolute top-2 left-2 right-2 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleSelect(item.path);
                    }}
                    className={`w-6 h-6 rounded-lg border flex items-center justify-center transition-colors cursor-pointer touch-manipulation ${
                      selected
                        ? 'bg-blue-500 border-blue-500 text-white'
                        : 'bg-black/50 backdrop-blur-md border-white/25 text-transparent hover:border-white/60'
                    }`}
                    title="Pilih file"
                  >
                    <FiCheck className="text-xs stroke-[3]" />
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDownloadFile(item);
                      }}
                      className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-black/50 backdrop-blur-md text-white/80 hover:text-white flex items-center justify-center border border-white/10 transition-colors cursor-pointer touch-manipulation"
                      title="Download langsung ke HP"
                    >
                      <FiDownload className="text-xs sm:text-sm" />
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenFileDetail(item);
                      }}
                      className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-black/50 backdrop-blur-md text-white/80 hover:text-white flex items-center justify-center border border-white/10 transition-colors cursor-pointer touch-manipulation"
                      title="Detail file"
                    >
                      <FiInfo className="text-xs sm:text-sm" />
                    </button>
                  </div>
                </div>

                <div className="absolute bottom-2 left-2 right-2 pointer-events-none">
                  <p className="text-[11px] sm:text-xs font-semibold text-white truncate drop-shadow">
                    {item.name}
                  </p>
                  <div className="flex items-center justify-between text-[10px] text-neutral-300 mt-0.5">
                    <span>{item.formattedSize}</span>
                    <span
                      className={`uppercase text-[9px] px-1 rounded font-bold ${
                        mType === 'video'
                          ? 'bg-rose-500/30 text-rose-300'
                          : mType === 'audio'
                          ? 'bg-emerald-500/30 text-emerald-300'
                          : 'bg-white/20 text-white'
                      }`}
                    >
                      {item.extension || 'FILE'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {hasMore && (
        <div className="flex justify-center mt-6">
          <button
            type="button"
            onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-neutral-850 hover:bg-neutral-800 active:bg-neutral-750 text-neutral-200 text-xs font-semibold border border-neutral-700/80 transition-colors cursor-pointer shadow-md"
          >
            <FiChevronDown className="text-sm" />
            <span>Tampilkan Lebih Banyak ({displayedItems.length} dari {items.length} file)</span>
          </button>
        </div>
      )}
    </div>
  );
};
