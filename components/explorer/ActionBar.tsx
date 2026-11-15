'use client';

import React, { useState } from 'react';
import {
  FiFolderPlus,
  FiTrash2,
  FiMove,
  FiCopy,
  FiCheckSquare,
  FiSquare,
  FiX,
  FiSearch,
} from 'react-icons/fi';

interface ActionBarProps {
  totalItems: number;
  selectedCount: number;
  isAllSelected: boolean;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onToggleSelectAll: () => void;
  onOpenCreateFolder: () => void;
  onOpenMoveSelected: () => void;
  onOpenCopySelected: () => void;
  onOpenDeleteSelected: () => void;
  onClearSelection: () => void;
}

export const ActionBar: React.FC<ActionBarProps> = ({
  totalItems,
  selectedCount,
  isAllSelected,
  searchQuery,
  onSearchChange,
  onToggleSelectAll,
  onOpenCreateFolder,
  onOpenMoveSelected,
  onOpenCopySelected,
  onOpenDeleteSelected,
  onClearSelection,
}) => {
  const isSelectionActive = selectedCount > 0;
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  return (
    <div className="sticky top-[53px] sm:top-[61px] z-20 bg-neutral-900/90 backdrop-blur-md border-b border-neutral-800 px-3 sm:px-6 py-2 transition-all">
      <div className="max-w-7xl mx-auto w-full flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleSelectAll}
            disabled={totalItems === 0}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700/80 active:bg-neutral-700 text-neutral-200 text-xs font-medium transition-colors disabled:opacity-40 cursor-pointer touch-manipulation"
            title={isAllSelected ? 'Batalkan pilihan semua' : 'Pilih semua file'}
          >
            {isAllSelected ? (
              <FiCheckSquare className="text-blue-400 text-sm" />
            ) : (
              <FiSquare className="text-neutral-400 text-sm" />
            )}
            <span>
              {isAllSelected
                ? 'Semua'
                : selectedCount > 0
                  ? `${selectedCount}`
                  : 'Pilih'}
            </span>
          </button>

          {isSelectionActive && (
            <button
              type="button"
              onClick={onClearSelection}
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-neutral-800 text-neutral-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer touch-manipulation"
              title="Batalkan pilihan"
            >
              <FiX className="text-xs" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div className="relative flex items-center">
            <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-neutral-400">
              <FiSearch className="text-xs" />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Cari file / folder..."
              className="w-full pl-7 pr-7 py-1.5 rounded-xl bg-neutral-950/80 border border-neutral-700/80 text-white placeholder-neutral-500 text-xs focus:outline-none focus:border-blue-500 transition-colors"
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
          {isSelectionActive ? (
            <>
              <button
                type="button"
                onClick={onOpenMoveSelected}
                className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white text-xs font-semibold transition-colors shadow-sm shadow-blue-500/20 cursor-pointer touch-manipulation"
                title="Pindahkan file yang dipilih"
              >
                <FiMove className="text-xs sm:text-sm" />
                <span className="hidden sm:inline">Pindahkan</span>
              </button>

              <button
                type="button"
                onClick={onOpenCopySelected}
                className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white text-xs font-semibold transition-colors shadow-sm shadow-emerald-500/20 cursor-pointer touch-manipulation"
                title="Salin (Copy) file yang dipilih"
              >
                <FiCopy className="text-xs sm:text-sm" />
                <span className="hidden sm:inline">Salin</span>
              </button>

              <button
                type="button"
                onClick={onOpenDeleteSelected}
                className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl bg-rose-600/90 hover:bg-rose-600 active:bg-rose-700 text-white text-xs font-semibold transition-colors cursor-pointer touch-manipulation"
                title="Hapus file terpilih"
              >
                <FiTrash2 className="text-xs sm:text-sm" />
                <span className="hidden sm:inline">Hapus</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onOpenCreateFolder}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 active:bg-neutral-650 text-neutral-200 hover:text-white text-xs font-semibold border border-neutral-700/60 transition-colors cursor-pointer touch-manipulation"
              title="Buat Folder Baru di Laptop"
            >
              <FiFolderPlus className="text-blue-400 text-sm" />
              <span className="hidden sm:inline">Buat Folder</span>
              <span className="sm:hidden">Folder</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
