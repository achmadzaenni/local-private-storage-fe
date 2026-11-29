'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  FiFolder,
  FiFile,
  FiCheck,
  FiDownload,
  FiInfo,
  FiChevronRight,
  FiChevronDown,
  FiPlay,
  FiMusic,
} from 'react-icons/fi';
import { FileItem, getMediaType } from '@/types/explorer';

interface FileListProps {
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

export const FileList: React.FC<FileListProps> = ({
  items,
  selectedPaths,
  onToggleSelect,
  onOpenFolder,
  onOpenFileDetail,
  onOpenMediaPlayer,
  onDownloadFile,
  onRenameItem,
}) => {
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);
  const touchTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [items]);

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
    <div className="p-3 sm:p-6 space-y-2 max-w-7xl mx-auto w-full">
      {displayedItems.map((item) => {
        const selected = isSelected(item.path);
        const mType = getMediaType(item);
        const isMedia = mType === 'image' || mType === 'video' || mType === 'audio';

        return (
          <div
            key={item.id}
            onClick={() => {
              if (item.isDirectory) {
                onOpenFolder(item.path);
              } else if (isMedia) {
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
            className={`flex items-center justify-between p-3 rounded-2xl border transition-all cursor-pointer touch-manipulation select-none content-visibility-auto ${
              selected
                ? 'bg-blue-600/15 border-blue-500 ring-1 ring-blue-500'
                : 'bg-neutral-900 border-neutral-800/80 hover:bg-neutral-850 hover:border-neutral-700'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleSelect(item.path);
                }}
                className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition-colors cursor-pointer touch-manipulation ${
                  selected
                    ? 'bg-blue-500 border-blue-500 text-white'
                    : 'bg-neutral-800 border-neutral-700 text-transparent hover:border-neutral-500'
                }`}
              >
                <FiCheck className="text-xs stroke-[3]" />
              </button>

              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl overflow-hidden bg-neutral-800 flex items-center justify-center shrink-0 border border-neutral-700/50">
                {item.isDirectory ? (
                  <FiFolder className="text-amber-400 text-lg sm:text-xl" />
                ) : mType === 'image' && (item.thumbnailUrl || item.url) ? (
                  <img
                    src={item.thumbnailUrl || item.url}
                    alt={item.name}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                ) : mType === 'video' ? (
                  <div className="w-full h-full bg-rose-500/10 flex items-center justify-center text-rose-400">
                    <FiPlay className="text-lg ml-0.5" />
                  </div>
                ) : mType === 'audio' ? (
                  <div className="w-full h-full bg-emerald-500/10 flex items-center justify-center text-emerald-400">
                    <FiMusic className="text-lg" />
                  </div>
                ) : (
                  <FiFile className="text-neutral-400 text-base sm:text-lg" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm font-semibold text-neutral-100 truncate">
                  {item.name}
                </p>
                <div className="flex items-center gap-2 text-[10px] sm:text-xs text-neutral-400 mt-0.5">
                  <span>{item.formattedSize}</span>
                  <span>•</span>
                  <span>{item.updatedAt}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0 ml-2">
              {!item.isDirectory && (
                <>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDownloadFile(item);
                    }}
                    className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-neutral-800 hover:bg-neutral-700 active:bg-neutral-650 text-neutral-200 hover:text-white flex items-center justify-center transition-colors cursor-pointer touch-manipulation"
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
                    className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-neutral-800 hover:bg-neutral-700 active:bg-neutral-650 text-neutral-200 hover:text-white flex items-center justify-center transition-colors cursor-pointer touch-manipulation"
                    title="Lihat detail file"
                  >
                    <FiInfo className="text-xs sm:text-sm" />
                  </button>
                </>
              )}

              {item.isDirectory && (
                <FiChevronRight className="text-neutral-500 text-sm sm:text-base mr-1" />
              )}
            </div>
          </div>
        );
      })}

      {hasMore && (
        <div className="flex justify-center pt-4">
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
