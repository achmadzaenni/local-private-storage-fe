'use client';

import React from 'react';
import {
  FiFolderPlus,
  FiTrash2,
  FiMove,
  FiCopy,
  FiCheckSquare,
  FiSquare,
  FiX,
  FiSearch,
  FiUpload,
  FiEdit2,
  FiFilter,
  FiFolder,
} from 'react-icons/fi';

export type CategoryFilter = 'all' | 'image' | 'video' | 'audio' | 'folder' | 'other';
export type ExplorerSortOption =
  | 'name_asc'
  | 'name_desc'
  | 'date_desc'
  | 'date_asc'
  | 'size_desc'
  | 'size_asc';

interface ActionBarProps {
  totalItems: number;
  selectedCount: number;
  isAllSelected: boolean;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onToggleSelectAll: () => void;
  onOpenCreateFolder: () => void;
  onOpenUpload: () => void;
  onOpenMoveSelected: () => void;
  onOpenCopySelected: () => void;
  onOpenDeleteSelected: () => void;
  onOpenRenameSelected?: () => void;
  onClearSelection: () => void;
  activeCategory?: CategoryFilter;
  onCategoryChange?: (category: CategoryFilter) => void;
  sortBy?: ExplorerSortOption;
  onSortChange?: (sort: ExplorerSortOption) => void;
  categoryCounts?: {
    all: number;
    image: number;
    video: number;
    audio: number;
    folder: number;
    other: number;
  };
}

export const ActionBar: React.FC<ActionBarProps> = ({
  totalItems,
  selectedCount,
  isAllSelected,
  searchQuery,
  onSearchChange,
  onToggleSelectAll,
  onOpenCreateFolder,
  onOpenUpload,
  onOpenMoveSelected,
  onOpenCopySelected,
  onOpenDeleteSelected,
  onOpenRenameSelected,
  onClearSelection,
  activeCategory = 'all',
  onCategoryChange,
  sortBy = 'name_asc',
  onSortChange,
  categoryCounts,
}) => {
  const isSelectionActive = selectedCount > 0;

  return (
    <>
      <div className="sticky top-[calc(3.25rem+env(safe-area-inset-top,0px))] sm:top-[61px] z-20 bg-neutral-900/95 backdrop-blur-md border-b border-neutral-800 px-3 sm:px-6 py-2 transition-all space-y-2">
        <div className="max-w-7xl mx-auto w-full flex items-center justify-between gap-2 min-w-0">
          {isSelectionActive ? (
            <div className="flex items-center justify-between w-full gap-2 min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={onClearSelection}
                  className="w-8 h-8 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer touch-manipulation shrink-0"
                  title="Batalkan pilihan"
                >
                  <FiX className="text-sm" />
                </button>
                <span className="text-xs sm:text-sm font-semibold text-white truncate">
                  {selectedCount} dipilih
                </span>
              </div>

              <div className="hidden sm:flex items-center gap-1.5 shrink-0">
                {selectedCount === 1 && onOpenRenameSelected && (
                  <button
                    type="button"
                    onClick={onOpenRenameSelected}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 active:bg-neutral-650 text-neutral-200 hover:text-white text-xs font-semibold border border-neutral-700 transition-colors cursor-pointer touch-manipulation"
                    title="Ganti nama file atau folder"
                  >
                    <FiEdit2 className="text-xs text-blue-400" />
                    <span>Ganti Nama</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onOpenMoveSelected}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white text-xs font-semibold transition-colors shadow-sm shadow-blue-500/20 cursor-pointer touch-manipulation"
                  title="Pindahkan file yang dipilih"
                >
                  <FiMove className="text-xs" />
                  <span>Pindahkan</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenCopySelected}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white text-xs font-semibold transition-colors shadow-sm shadow-emerald-500/20 cursor-pointer touch-manipulation"
                  title="Salin (Copy) file yang dipilih"
                >
                  <FiCopy className="text-xs" />
                  <span>Salin</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenDeleteSelected}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600/90 hover:bg-rose-600 active:bg-rose-700 text-white text-xs font-semibold transition-colors cursor-pointer touch-manipulation"
                  title="Hapus file terpilih"
                >
                  <FiTrash2 className="text-xs" />
                  <span>Hapus</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleSelectAll}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-medium border border-neutral-700 transition-colors cursor-pointer touch-manipulation"
                >
                  {isAllSelected ? (
                    <FiCheckSquare className="text-blue-400 text-sm" />
                  ) : (
                    <FiSquare className="text-neutral-400 text-sm" />
                  )}
                  <span>{isAllSelected ? 'Batalkan Semua' : 'Pilih Semua'}</span>
                </button>
              </div>

              <div className="sm:hidden flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={onToggleSelectAll}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-medium border border-neutral-700 transition-colors cursor-pointer touch-manipulation"
                >
                  {isAllSelected ? (
                    <FiCheckSquare className="text-blue-400 text-xs" />
                  ) : (
                    <FiSquare className="text-neutral-400 text-xs" />
                  )}
                  <span>{isAllSelected ? 'Batal Semua' : 'Semua'}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between w-full gap-2 min-w-0">
              <button
                type="button"
                onClick={onToggleSelectAll}
                disabled={totalItems === 0}
                className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700/80 active:bg-neutral-700 text-neutral-200 text-xs font-medium transition-colors disabled:opacity-40 cursor-pointer touch-manipulation shrink-0"
                title="Pilih file"
              >
                <FiSquare className="text-neutral-400 text-xs sm:text-sm" />
                <span className="text-[11px] sm:text-xs">Pilih</span>
              </button>

              <div className="relative flex-1 min-w-0">
                <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-neutral-400">
                  <FiSearch className="text-xs" />
                </div>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Cari file / folder..."
                  className="w-full pl-7 pr-7 py-1.5 rounded-xl bg-neutral-950/90 border border-neutral-700/80 text-white placeholder-neutral-500 text-xs focus:outline-none focus:border-blue-500 transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    className="absolute inset-y-0 right-0 pr-2 flex items-center text-neutral-400 hover:text-white cursor-pointer"
                  >
                    <FiX className="text-xs" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={onOpenUpload}
                  className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white text-xs font-semibold transition-colors shadow-sm shadow-blue-500/20 cursor-pointer touch-manipulation"
                  title="Unggah File / Foto ke Folder Ini"
                >
                  <FiUpload className="text-xs sm:text-sm" />
                  <span className="hidden sm:inline">Unggah</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenCreateFolder}
                  className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 active:bg-neutral-650 text-neutral-200 hover:text-white text-xs font-semibold border border-neutral-700/60 transition-colors cursor-pointer touch-manipulation"
                  title="Buat Folder Baru di Laptop"
                >
                  <FiFolderPlus className="text-blue-400 text-xs sm:text-sm" />
                  <span className="hidden sm:inline">Folder Baru</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {!isSelectionActive && (
          <div className="max-w-7xl mx-auto w-full pt-1.5 border-t border-neutral-800/60">
            <div className="hidden sm:flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 text-[11px]">
                {(
                  [
                    { id: 'all', label: 'Semua', count: categoryCounts?.all ?? totalItems },
                    { id: 'image', label: 'Foto', count: categoryCounts?.image ?? 0 },
                    { id: 'video', label: 'Video', count: categoryCounts?.video ?? 0 },
                    { id: 'audio', label: 'Audio', count: categoryCounts?.audio ?? 0 },
                    { id: 'folder', label: 'Folder', count: categoryCounts?.folder ?? 0 },
                    { id: 'other', label: 'Lainnya', count: categoryCounts?.other ?? 0 },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onCategoryChange && onCategoryChange(tab.id)}
                    className={`px-2.5 py-1 rounded-lg font-medium whitespace-nowrap transition-colors flex items-center gap-1.5 cursor-pointer ${
                      activeCategory === tab.id
                        ? 'bg-blue-600 text-white'
                        : 'bg-neutral-950 text-neutral-400 hover:text-neutral-200 border border-neutral-800'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[10px] font-semibold ${
                        activeCategory === tab.id
                          ? 'bg-white/20 text-white'
                          : 'bg-neutral-800 text-neutral-400'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-neutral-950 border border-neutral-800 text-neutral-400 text-xs shrink-0">
                <FiFilter className="text-xs text-blue-400 shrink-0" />
                <select
                  value={sortBy}
                  onChange={(e) => onSortChange && onSortChange(e.target.value as ExplorerSortOption)}
                  className="bg-transparent text-white text-xs focus:outline-none cursor-pointer pr-1"
                >
                  <option value="name_asc" className="bg-neutral-900 text-white">Nama (A - Z)</option>
                  <option value="name_desc" className="bg-neutral-900 text-white">Nama (Z - A)</option>
                  <option value="date_desc" className="bg-neutral-900 text-white">Terbaru</option>
                  <option value="date_asc" className="bg-neutral-900 text-white">Terlama</option>
                  <option value="size_desc" className="bg-neutral-900 text-white">Ukuran Terbesar</option>
                  <option value="size_asc" className="bg-neutral-900 text-white">Ukuran Terkecil</option>
                </select>
              </div>
            </div>

            <div className="sm:hidden flex items-center gap-2 w-full">
              <div className="flex-1 min-w-0 flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-neutral-950 border border-neutral-800 text-neutral-400">
                <FiFolder className="text-xs text-blue-400 shrink-0" />
                <select
                  value={activeCategory}
                  onChange={(e) => onCategoryChange && onCategoryChange(e.target.value as CategoryFilter)}
                  className="w-full bg-transparent text-white text-xs font-medium focus:outline-none cursor-pointer truncate"
                >
                  <option value="all" className="bg-neutral-900 text-white">Semua ({categoryCounts?.all ?? totalItems})</option>
                  <option value="image" className="bg-neutral-900 text-white">Foto ({categoryCounts?.image ?? 0})</option>
                  <option value="video" className="bg-neutral-900 text-white">Video ({categoryCounts?.video ?? 0})</option>
                  <option value="audio" className="bg-neutral-900 text-white">Audio ({categoryCounts?.audio ?? 0})</option>
                  <option value="folder" className="bg-neutral-900 text-white">Folder ({categoryCounts?.folder ?? 0})</option>
                  <option value="other" className="bg-neutral-900 text-white">Lainnya ({categoryCounts?.other ?? 0})</option>
                </select>
              </div>

              <div className="flex-1 min-w-0 flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-neutral-950 border border-neutral-800 text-neutral-400">
                <FiFilter className="text-xs text-blue-400 shrink-0" />
                <select
                  value={sortBy}
                  onChange={(e) => onSortChange && onSortChange(e.target.value as ExplorerSortOption)}
                  className="w-full bg-transparent text-white text-xs font-medium focus:outline-none cursor-pointer truncate"
                >
                  <option value="name_asc" className="bg-neutral-900 text-white">Nama (A - Z)</option>
                  <option value="name_desc" className="bg-neutral-900 text-white">Nama (Z - A)</option>
                  <option value="date_desc" className="bg-neutral-900 text-white">Terbaru</option>
                  <option value="date_asc" className="bg-neutral-900 text-white">Terlama</option>
                  <option value="size_desc" className="bg-neutral-900 text-white">Ukuran Besar</option>
                  <option value="size_asc" className="bg-neutral-900 text-white">Ukuran Kecil</option>
                </select>
              </div>
            </div>
          </div>
        )}
      </div>

      {isSelectionActive && (
        <div className="sm:hidden fixed bottom-3 left-3 right-3 z-40 bg-neutral-900/95 backdrop-blur-xl border border-neutral-700/80 rounded-2xl shadow-2xl p-2 px-3 flex items-center justify-around gap-1 pb-[calc(0.5rem+env(safe-area-inset-bottom,0px))] animate-in slide-in-from-bottom-4 duration-150">
          {selectedCount === 1 && onOpenRenameSelected && (
            <button
              type="button"
              onClick={onOpenRenameSelected}
              className="flex flex-col items-center gap-1 p-1.5 px-2 rounded-xl text-neutral-300 hover:text-white active:bg-neutral-800 transition-colors cursor-pointer"
            >
              <FiEdit2 className="text-base text-blue-400" />
              <span className="text-[10px] font-medium">Ganti Nama</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenCopySelected}
            className="flex flex-col items-center gap-1 p-1.5 px-2 rounded-xl text-neutral-300 hover:text-white active:bg-neutral-800 transition-colors cursor-pointer"
          >
            <FiCopy className="text-base text-emerald-400" />
            <span className="text-[10px] font-medium">Salin</span>
          </button>

          <button
            type="button"
            onClick={onOpenMoveSelected}
            className="flex flex-col items-center gap-1 p-1.5 px-2 rounded-xl text-neutral-300 hover:text-white active:bg-neutral-800 transition-colors cursor-pointer"
          >
            <FiMove className="text-base text-blue-400" />
            <span className="text-[10px] font-medium">Pindahkan</span>
          </button>

          <button
            type="button"
            onClick={onOpenDeleteSelected}
            className="flex flex-col items-center gap-1 p-1.5 px-2 rounded-xl text-rose-400 hover:text-rose-300 active:bg-rose-950/40 transition-colors cursor-pointer"
          >
            <FiTrash2 className="text-base" />
            <span className="text-[10px] font-medium">Hapus</span>
          </button>
        </div>
      )}
    </>
  );
};
