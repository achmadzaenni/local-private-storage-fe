'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  FiTrash2,
  FiX,
  FiRotateCcw,
  FiClock,
  FiSquare,
  FiCheckSquare,
  FiRefreshCw,
  FiAlertTriangle,
  FiFolder,
  FiFile,
  FiSliders,
  FiEye,
  FiSearch,
  FiFilter,
  FiEdit2,
  FiPlay,
  FiMusic,
  FiImage,
  FiCheck,
  FiAlertCircle,
} from 'react-icons/fi';
import { StorageApiService } from '@/services/storageApi';
import { TrashItem, getTrashMediaType } from '@/types/explorer';

interface TrashModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRestored: () => void;
}

type FilterCategory = 'all' | 'image' | 'video' | 'audio' | 'folder' | 'other';
type SortOption =
  | 'deleted_desc'
  | 'deleted_asc'
  | 'expires_asc'
  | 'expires_desc'
  | 'name_asc'
  | 'name_desc'
  | 'size_desc'
  | 'size_asc';

export const TrashModal: React.FC<TrashModalProps> = ({
  isOpen,
  onClose,
  onRestored,
}) => {
  const [items, setItems] = useState<TrashItem[]>([]);
  const [retentionDays, setRetentionDays] = useState<number>(30);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [processingMessage, setProcessingMessage] = useState<string>('');
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [confirmEmpty, setConfirmEmpty] = useState<boolean>(false);
  const [previewItem, setPreviewItem] = useState<TrashItem | null>(null);
  const [imgLoadError, setImgLoadError] = useState<boolean>(false);
  const [previewFallback, setPreviewFallback] = useState<boolean>(false);

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeFilter, setActiveFilter] = useState<FilterCategory>('all');
  const [sortBy, setSortBy] = useState<SortOption>('deleted_desc');

  const [renameTarget, setRenameTarget] = useState<TrashItem | null>(null);
  const [renameInput, setRenameInput] = useState<string>('');
  const [renameError, setRenameError] = useState<string | null>(null);
  const [isRenaming, setIsRenaming] = useState<boolean>(false);
  const renameInputRef = useRef<HTMLInputElement>(null);
  const touchTimerRef = useRef<NodeJS.Timeout | null>(null);

  const handleTouchStart = (item: TrashItem) => {
    if (isProcessing) return;
    touchTimerRef.current = setTimeout(() => {
      setRenameTarget(item);
    }, 600);
  };

  const handleTouchEnd = () => {
    if (touchTimerRef.current) {
      clearTimeout(touchTimerRef.current);
      touchTimerRef.current = null;
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadTrash();
      setSelectedIds([]);
      setShowSettings(false);
      setConfirmEmpty(false);
      setPreviewItem(null);
      setRenameTarget(null);
      setSearchQuery('');
      setActiveFilter('all');
      setSortBy('deleted_desc');
    }
  }, [isOpen]);

  useEffect(() => {
    if (previewItem) {
      setImgLoadError(false);
      setPreviewFallback(false);
    }
  }, [previewItem]);

  useEffect(() => {
    if (renameTarget) {
      setRenameInput(renameTarget.name);
      setRenameError(null);
      setTimeout(() => {
        if (renameInputRef.current) {
          renameInputRef.current.focus();
          const dotIdx = renameTarget.isDirectory ? -1 : renameTarget.name.lastIndexOf('.');
          if (dotIdx > 0) {
            renameInputRef.current.setSelectionRange(0, dotIdx);
          } else {
            renameInputRef.current.select();
          }
        }
      }, 50);
    }
  }, [renameTarget]);

  const loadTrash = async () => {
    setIsLoading(true);
    try {
      const res = await StorageApiService.getTrash();
      setItems(res.data);
      setRetentionDays(res.retentionDays);
    } finally {
      setIsLoading(false);
    }
  };

  const counts = useMemo(() => {
    let images = 0;
    let videos = 0;
    let audios = 0;
    let folders = 0;
    let others = 0;

    items.forEach((item) => {
      if (item.isDirectory) {
        folders++;
      } else {
        const m = getTrashMediaType(item);
        if (m === 'image') images++;
        else if (m === 'video') videos++;
        else if (m === 'audio') audios++;
        else others++;
      }
    });

    return {
      all: items.length,
      image: images,
      video: videos,
      audio: audios,
      folder: folders,
      other: others,
    };
  }, [items]);

  const filteredAndSortedItems = useMemo(() => {
    let res = items.filter((item) => {
      if (activeFilter === 'folder') {
        if (!item.isDirectory) return false;
      } else if (activeFilter !== 'all') {
        if (item.isDirectory) return false;
        const m = getTrashMediaType(item);
        if (activeFilter === 'other') {
          if (m === 'image' || m === 'video' || m === 'audio') return false;
        } else if (m !== activeFilter) {
          return false;
        }
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchName = item.name.toLowerCase().includes(q);
        const matchPath = (item.originalPath || '').toLowerCase().includes(q);
        if (!matchName && !matchPath) return false;
      }

      return true;
    });

    res.sort((a, b) => {
      switch (sortBy) {
        case 'deleted_asc':
          return (a.deletedAt || '').localeCompare(b.deletedAt || '');
        case 'deleted_desc':
          return (b.deletedAt || '').localeCompare(a.deletedAt || '');
        case 'expires_asc':
          return (a.remainingDays ?? 999) - (b.remainingDays ?? 999);
        case 'expires_desc':
          return (b.remainingDays ?? 999) - (a.remainingDays ?? 999);
        case 'name_asc':
          return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
        case 'name_desc':
          return b.name.localeCompare(a.name, undefined, { numeric: true, sensitivity: 'base' });
        case 'size_desc':
          return (b.size || 0) - (a.size || 0);
        case 'size_asc':
          return (a.size || 0) - (b.size || 0);
        default:
          return 0;
      }
    });

    return res;
  }, [items, activeFilter, searchQuery, sortBy]);

  if (!isOpen) return null;

  const toggleSelect = (id: string) => {
    if (isProcessing) return;
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const isAllSelected =
    filteredAndSortedItems.length > 0 &&
    filteredAndSortedItems.every((i) => selectedIds.includes(i.id));

  const toggleSelectAll = () => {
    if (isProcessing) return;
    if (isAllSelected) {
      const currentIds = new Set(filteredAndSortedItems.map((i) => i.id));
      setSelectedIds((prev) => prev.filter((id) => !currentIds.has(id)));
    } else {
      const toAdd = filteredAndSortedItems.map((i) => i.id);
      setSelectedIds((prev) => Array.from(new Set([...prev, ...toAdd])));
    }
  };

  const handleRestore = async (ids: string[]) => {
    if (ids.length === 0 || isProcessing) return;
    setIsProcessing(true);
    setProcessingMessage(`Memulihkan ${ids.length} item...`);
    try {
      const res = await StorageApiService.restoreTrash(ids);
      if (res.success) {
        setSelectedIds((prev) => prev.filter((id) => !ids.includes(id)));
        await loadTrash();
        onRestored();
      }
    } finally {
      setIsProcessing(false);
      setProcessingMessage('');
    }
  };

  const handleDeletePermanent = async (ids: string[]) => {
    if (ids.length === 0 || isProcessing) return;
    setIsProcessing(true);
    setProcessingMessage(`Menghapus permanen ${ids.length} item...`);
    try {
      const res = await StorageApiService.deleteTrashPermanent(ids);
      if (res.success) {
        setSelectedIds((prev) => prev.filter((id) => !ids.includes(id)));
        await loadTrash();
      }
    } finally {
      setIsProcessing(false);
      setProcessingMessage('');
    }
  };

  const handleEmptyTrash = async () => {
    if (isProcessing) return;
    setIsProcessing(true);
    setProcessingMessage('Mengosongkan semua item di Tempat Sampah...');
    try {
      const res = await StorageApiService.emptyTrash();
      if (res.success) {
        setSelectedIds([]);
        setConfirmEmpty(false);
        await loadTrash();
      }
    } finally {
      setIsProcessing(false);
      setProcessingMessage('');
    }
  };

  const handleUpdateRetention = async (days: number) => {
    if (isProcessing) return;
    setIsProcessing(true);
    setProcessingMessage('Memperbarui masa simpan Tempat Sampah...');
    try {
      const res = await StorageApiService.updateTrashRetention(days);
      if (res.success) {
        setRetentionDays(res.retentionDays);
        setShowSettings(false);
        await loadTrash();
      }
    } finally {
      setIsProcessing(false);
      setProcessingMessage('');
    }
  };

  const handleRenameTrashSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameTarget) return;

    const clean = renameInput.trim();
    if (!clean) {
      setRenameError('Nama tidak boleh kosong');
      return;
    }

    if (clean === renameTarget.name) {
      setRenameTarget(null);
      return;
    }

    const forbidden = '<>:"/\\|?*';
    for (const c of forbidden) {
      if (clean.includes(c)) {
        setRenameError(`Nama tidak boleh mengandung karakter ${forbidden}`);
        return;
      }
    }

    setIsRenaming(true);
    setRenameError(null);
    try {
      const res = await StorageApiService.renameTrashItem(renameTarget.id, clean);
      if (res.success) {
        if (previewItem && previewItem.id === renameTarget.id) {
          setPreviewItem((prev) => (prev ? { ...prev, name: clean } : null));
        }
        setRenameTarget(null);
        await loadTrash();
      } else {
        setRenameError(res.message);
      }
    } catch (err: unknown) {
      setRenameError(err instanceof Error ? err.message : 'Gagal mengubah nama');
    } finally {
      setIsRenaming(false);
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4 touch-manipulation animate-in fade-in duration-150"
        onClick={() => {
          if (!isProcessing) onClose();
        }}
      >
        <div
          className="w-full max-w-sm sm:max-w-2xl max-h-[92vh] flex flex-col bg-neutral-900 border-t sm:border border-neutral-800 rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden animate-in slide-in-from-bottom-8 sm:zoom-in-95 duration-200"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="p-4 sm:p-5 pb-3 border-b border-neutral-800 shrink-0 min-w-0">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
                  <FiTrash2 className="text-base" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-xs sm:text-sm font-semibold text-white truncate">
                    Tempat Sampah (Trash)
                  </h3>
                  <p className="text-[11px] text-neutral-400 truncate">
                    Disimpan otomatis selama {retentionDays} hari sebelum terhapus
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0 ml-2">
                <button
                  type="button"
                  onClick={() => setShowSettings((prev) => !prev)}
                  disabled={isProcessing}
                  className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                    isProcessing
                      ? 'bg-neutral-800 text-neutral-600 cursor-not-allowed opacity-40'
                      : showSettings
                      ? 'bg-blue-600 text-white cursor-pointer'
                      : 'bg-neutral-800 text-neutral-400 hover:text-white cursor-pointer'
                  }`}
                  title="Atur Masa Simpan"
                >
                  <FiSliders className="text-xs" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!isProcessing) onClose();
                  }}
                  disabled={isProcessing}
                  className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                    isProcessing
                      ? 'bg-neutral-800 text-neutral-600 cursor-not-allowed opacity-40'
                      : 'bg-neutral-800 text-neutral-400 hover:text-white cursor-pointer'
                  }`}
                  title={isProcessing ? 'Sedang memproses, jendela dikunci' : 'Tutup'}
                >
                  <FiX />
                </button>
              </div>
            </div>

            {isProcessing && (
              <div className="mt-3 p-2.5 rounded-xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center gap-2 text-blue-300 text-xs font-semibold animate-pulse">
                <FiRefreshCw className="animate-spin text-sm shrink-0" />
                <span className="truncate">
                  {processingMessage || 'Sedang memproses Tempat Sampah... Harap tunggu.'}
                </span>
              </div>
            )}

            {showSettings && (
              <div className="mt-3 p-3 rounded-xl bg-neutral-950 border border-neutral-800 animate-in fade-in duration-150">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-neutral-200">
                    Atur Masa Simpan Otomatis:
                  </span>
                  <span className="text-xs font-bold text-blue-400">
                    {retentionDays} Hari
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[7, 14, 30, 60].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => handleUpdateRetention(d)}
                      disabled={isProcessing}
                      className={`py-1.5 rounded-lg text-xs font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer ${
                        retentionDays === d
                          ? 'bg-blue-600 text-white'
                          : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                      }`}
                    >
                      {d} Hari
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <div className="relative flex-1">
                <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-neutral-500">
                  <FiSearch className="text-xs" />
                </div>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  disabled={isProcessing}
                  placeholder="Cari file di tempat sampah..."
                  className="w-full pl-7 pr-7 py-1.5 rounded-xl bg-neutral-950 border border-neutral-800 text-white placeholder-neutral-500 text-xs focus:outline-none focus:border-blue-500 transition-colors disabled:opacity-50"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    disabled={isProcessing}
                    className="absolute inset-y-0 right-0 pr-2 flex items-center text-neutral-400 hover:text-white cursor-pointer disabled:opacity-40"
                  >
                    <FiX className="text-xs" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-neutral-950 border border-neutral-800 text-neutral-400 text-xs shrink-0">
                  <FiFilter className="text-xs text-blue-400 shrink-0" />
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    disabled={isProcessing}
                    className="bg-transparent text-white text-xs focus:outline-none cursor-pointer pr-1"
                  >
                    <option value="deleted_desc" className="bg-neutral-900 text-white">
                      Terbaru Dihapus
                    </option>
                    <option value="deleted_asc" className="bg-neutral-900 text-white">
                      Terlama Dihapus
                    </option>
                    <option value="expires_asc" className="bg-neutral-900 text-white">
                      Sisa Waktu Tercepat
                    </option>
                    <option value="expires_desc" className="bg-neutral-900 text-white">
                      Sisa Waktu Terlama
                    </option>
                    <option value="name_asc" className="bg-neutral-900 text-white">
                      Nama (A - Z)
                    </option>
                    <option value="name_desc" className="bg-neutral-900 text-white">
                      Nama (Z - A)
                    </option>
                    <option value="size_desc" className="bg-neutral-900 text-white">
                      Ukuran Terbesar
                    </option>
                    <option value="size_asc" className="bg-neutral-900 text-white">
                      Ukuran Terkecil
                    </option>
                  </select>
                </div>
              </div>
            </div>

            <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 text-[11px]">
              {(
                [
                  { id: 'all', label: 'Semua', count: counts.all },
                  { id: 'image', label: 'Foto', count: counts.image },
                  { id: 'video', label: 'Video', count: counts.video },
                  { id: 'audio', label: 'Audio', count: counts.audio },
                  { id: 'folder', label: 'Folder', count: counts.folder },
                  { id: 'other', label: 'Lainnya', count: counts.other },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveFilter(tab.id)}
                  disabled={isProcessing}
                  className={`px-2.5 py-1 rounded-lg font-medium whitespace-nowrap transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                    activeFilter === tab.id
                      ? 'bg-blue-600 text-white'
                      : 'bg-neutral-950 text-neutral-400 hover:text-neutral-200 border border-neutral-800'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-semibold ${
                      activeFilter === tab.id
                        ? 'bg-white/20 text-white'
                        : 'bg-neutral-800 text-neutral-400'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>

            {items.length > 0 && (
              <div className="mt-2.5 flex items-center justify-between gap-2 pt-2 border-t border-neutral-800/60">
                <button
                  type="button"
                  onClick={toggleSelectAll}
                  disabled={isProcessing || filteredAndSortedItems.length === 0}
                  className="flex items-center gap-1.5 text-xs text-neutral-300 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer font-medium"
                >
                  {isAllSelected ? (
                    <FiCheckSquare className="text-blue-400 text-sm" />
                  ) : (
                    <FiSquare className="text-neutral-500 text-sm" />
                  )}
                  <span>
                    {isAllSelected
                      ? 'Batal Pilih Semua'
                      : selectedIds.length > 0
                      ? `${selectedIds.length} Dipilih`
                      : 'Pilih Semua'}
                  </span>
                </button>

                <div className="flex items-center gap-2">
                  {selectedIds.length > 0 ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleRestore(selectedIds)}
                        disabled={isProcessing}
                        className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-semibold flex items-center gap-1 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shadow-sm"
                      >
                        <FiRotateCcw className="text-[10px]" />
                        <span>Pulihkan ({selectedIds.length})</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePermanent(selectedIds)}
                        disabled={isProcessing}
                        className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-semibold flex items-center gap-1 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shadow-sm"
                      >
                        <FiTrash2 className="text-[10px]" />
                        <span>Hapus Permanen</span>
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmEmpty(true)}
                      disabled={isProcessing}
                      className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-rose-600/20 hover:text-rose-400 text-neutral-400 text-[11px] font-semibold flex items-center gap-1 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <FiTrash2 className="text-[10px]" />
                      <span>Kosongkan Trash</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {confirmEmpty && (
              <div className="mt-2.5 p-3 rounded-xl bg-rose-950/40 border border-rose-800/60 flex items-center justify-between gap-2 animate-in fade-in duration-150">
                <div className="flex items-center gap-2 text-rose-300 text-xs">
                  <FiAlertTriangle className="text-base shrink-0" />
                  <span>Hapus permanen semua {items.length} item?</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setConfirmEmpty(false)}
                    disabled={isProcessing}
                    className="px-2 py-1 rounded-lg bg-neutral-800 text-neutral-300 text-[11px] font-medium disabled:opacity-40 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={handleEmptyTrash}
                    disabled={isProcessing}
                    className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-semibold disabled:opacity-40 cursor-pointer"
                  >
                    Ya, Kosongkan
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="p-4 sm:p-5 pt-3 overflow-y-auto flex-1 min-w-0">
            {isLoading ? (
              <div className="py-16 flex flex-col items-center justify-center gap-2 text-neutral-400 text-xs">
                <FiRefreshCw className="animate-spin text-xl text-blue-500" />
                <span>Memuat Tempat Sampah...</span>
              </div>
            ) : items.length === 0 ? (
              <div className="py-16 flex flex-col items-center justify-center text-center text-neutral-400 max-w-xs mx-auto">
                <div className="w-12 h-12 rounded-2xl bg-neutral-800 flex items-center justify-center text-neutral-500 mb-3">
                  <FiTrash2 className="text-2xl" />
                </div>
                <h4 className="text-xs sm:text-sm font-semibold text-neutral-200">
                  Tempat Sampah Kosong
                </h4>
                <p className="text-[11px] text-neutral-500 mt-1">
                  File yang Anda hapus akan masuk ke sini dan tersimpan otomatis sebelum dihapus permanen.
                </p>
              </div>
            ) : filteredAndSortedItems.length === 0 ? (
              <div className="py-12 flex flex-col items-center justify-center text-center text-neutral-400 max-w-xs mx-auto">
                <FiSearch className="text-2xl text-neutral-600 mb-2" />
                <h4 className="text-xs font-semibold text-neutral-300">
                  Tidak Ada Item Yang Cocok
                </h4>
                <p className="text-[11px] text-neutral-500 mt-1">
                  Coba ubah kata kunci pencarian atau kategori filter Anda.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {filteredAndSortedItems.map((item) => {
                  const isSelected = selectedIds.includes(item.id);
                  const isUrgent = item.remainingDays <= 2;
                  const mType = getTrashMediaType(item);
                  const hasThumb = Boolean(item.thumbnailUrl);

                  return (
                    <div
                      key={item.id}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        if (!isProcessing) setRenameTarget(item);
                      }}
                      onTouchStart={() => handleTouchStart(item)}
                      onTouchEnd={handleTouchEnd}
                      onTouchMove={handleTouchEnd}
                      onContextMenu={(e) => {
                        if (!isProcessing) {
                          e.preventDefault();
                          setRenameTarget(item);
                        }
                      }}
                      title="Klik 2x atau tahan untuk ganti nama"
                      className={`p-2.5 rounded-xl border flex items-center justify-between gap-2.5 transition-colors select-none touch-manipulation ${
                        isSelected
                          ? 'bg-blue-600/10 border-blue-500/60'
                          : 'bg-neutral-950/60 border-neutral-800 hover:border-neutral-700'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleSelect(item.id)}
                        disabled={isProcessing}
                        className="p-1 text-neutral-400 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shrink-0"
                      >
                        {isSelected ? (
                          <FiCheckSquare className="text-blue-400 text-base" />
                        ) : (
                          <FiSquare className="text-neutral-600 text-base" />
                        )}
                      </button>

                      <div
                        className="relative w-11 h-11 rounded-lg overflow-hidden bg-neutral-900 border border-neutral-800 shrink-0 group cursor-pointer flex items-center justify-center"
                        onClick={() => setPreviewItem(item)}
                        title="Klik untuk melihat preview"
                      >
                        {mType === 'image' && hasThumb ? (
                          <>
                            <img
                              src={item.thumbnailUrl}
                              alt={item.name}
                              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-200"
                            />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                              <FiEye className="text-white text-xs" />
                            </div>
                          </>
                        ) : mType === 'video' ? (
                          <div className="w-full h-full bg-blue-950/40 text-blue-400 flex flex-col items-center justify-center group-hover:scale-105 transition-transform">
                            <FiPlay className="text-sm fill-current ml-0.5" />
                          </div>
                        ) : mType === 'audio' ? (
                          <div className="w-full h-full bg-purple-950/40 text-purple-400 flex items-center justify-center">
                            <FiMusic className="text-base" />
                          </div>
                        ) : item.isDirectory ? (
                          <div className="w-full h-full bg-amber-950/40 text-amber-400 flex items-center justify-center">
                            <FiFolder className="text-base" />
                          </div>
                        ) : (
                          <div className="w-full h-full bg-neutral-800 text-neutral-400 flex items-center justify-center">
                            <FiFile className="text-base" />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className="text-xs font-semibold text-white truncate cursor-pointer hover:text-blue-400 transition-colors"
                            onClick={() => setPreviewItem(item)}
                            title={item.name}
                          >
                            {item.name}
                          </span>
                          <span
                            className={`text-[10px] font-semibold px-1.5 py-0.2 rounded shrink-0 flex items-center gap-1 ${
                              isUrgent
                                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                                : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                            }`}
                          >
                            <FiClock className="text-[9px]" />
                            <span>{item.remainingText}</span>
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-[10px] text-neutral-400 font-mono truncate mt-0.5">
                          <span>{item.formattedSize}</span>
                          <span>•</span>
                          <span className="truncate">{item.originalPath}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => setPreviewItem(item)}
                          disabled={isProcessing}
                          className="w-7 h-7 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                          title="Lihat preview"
                        >
                          <FiEye className="text-xs" />
                        </button>

                        <button
                          type="button"
                          onClick={() => setRenameTarget(item)}
                          disabled={isProcessing}
                          className="w-7 h-7 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                          title="Ganti nama"
                        >
                          <FiEdit2 className="text-xs" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleRestore([item.id])}
                          disabled={isProcessing}
                          className="w-7 h-7 rounded-lg bg-neutral-800 hover:bg-blue-600 active:bg-blue-700 text-neutral-300 hover:text-white flex items-center justify-center transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                          title="Pulihkan ke lokasi awal"
                        >
                          <FiRotateCcw className="text-xs" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeletePermanent([item.id])}
                          disabled={isProcessing}
                          className="w-7 h-7 rounded-lg bg-neutral-800 hover:bg-rose-600 active:bg-rose-700 text-neutral-400 hover:text-white flex items-center justify-center transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                          title="Hapus permanen"
                        >
                          <FiTrash2 className="text-xs" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="p-4 sm:p-5 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] border-t border-neutral-800 shrink-0 flex items-center justify-between text-xs text-neutral-400">
            <span>
              Menampilkan {filteredAndSortedItems.length} dari {items.length} item
            </span>
            <button
              type="button"
              onClick={() => {
                if (!isProcessing) onClose();
              }}
              disabled={isProcessing}
              className={`px-4 py-1.5 rounded-xl font-medium text-xs transition-colors ${
                isProcessing
                  ? 'bg-neutral-800 text-neutral-600 cursor-not-allowed opacity-40'
                  : 'bg-neutral-800 hover:bg-neutral-700 text-white cursor-pointer'
              }`}
            >
              Tutup
            </button>
          </div>
        </div>
      </div>

      {previewItem && (
        <div
          className="fixed inset-0 z-60 bg-black/95 backdrop-blur-md flex flex-col items-center justify-between p-3 sm:p-4 animate-in fade-in duration-150"
          onClick={() => {
            if (!isProcessing) setPreviewItem(null);
          }}
        >
          <div
            className="w-full max-w-2xl flex items-center justify-between py-2 text-white border-b border-neutral-800"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="min-w-0 flex-1 mr-3">
              <h4 className="text-xs sm:text-sm font-semibold truncate text-white">
                {previewItem.name}
              </h4>
              <p className="text-[10px] text-neutral-400 font-mono truncate">
                {previewItem.originalPath} • {previewItem.formattedSize}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (!isProcessing) setPreviewItem(null);
              }}
              disabled={isProcessing}
              className="w-8 h-8 rounded-full bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <FiX />
            </button>
          </div>

          <div
            className="flex-1 w-full max-w-3xl flex items-center justify-center p-2 min-h-0 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {(() => {
              const m = getTrashMediaType(previewItem);
              let previewSrc = previewItem.url || previewItem.thumbnailUrl || '';
              if (previewFallback && previewSrc.includes('/api/trash/view?id=')) {
                previewSrc = previewSrc.replace('/api/trash/view?id=', '/api/view?storageId=__trash__&path=');
              }
              const fallbackSrc = previewSrc.includes('/api/trash/view?id=')
                ? previewSrc.replace('/api/trash/view?id=', '/api/view?storageId=__trash__&path=')
                : previewSrc;

              if (m === 'video') {
                return (
                  <video
                    controls
                    autoPlay
                    playsInline
                    className="max-w-full max-h-[70vh] rounded-2xl shadow-2xl border border-neutral-800 bg-black"
                  >
                    <source src={previewSrc} />
                    {fallbackSrc !== previewSrc && <source src={fallbackSrc} />}
                  </video>
                );
              }

              if (m === 'audio') {
                return (
                  <div className="w-full max-w-md p-6 sm:p-8 bg-neutral-900 border border-neutral-800 rounded-2xl flex flex-col items-center gap-4 text-center shadow-2xl">
                    <div className="w-16 h-16 rounded-2xl bg-purple-500/20 text-purple-400 flex items-center justify-center">
                      <FiMusic className="text-3xl" />
                    </div>
                    <div className="min-w-0 w-full">
                      <h5 className="text-sm font-semibold text-white truncate">
                        {previewItem.name}
                      </h5>
                      <p className="text-xs text-neutral-400 mt-1 font-mono">
                        {previewItem.formattedSize}
                      </p>
                    </div>
                    <audio
                      src={previewSrc}
                      controls
                      autoPlay
                      className="w-full mt-2"
                    />
                  </div>
                );
              }

              if (m === 'image' && !imgLoadError) {
                return (
                  <img
                    src={previewSrc}
                    alt={previewItem.name}
                    onError={() => {
                      if (!previewFallback && previewSrc.includes('/api/trash/view?id=')) {
                        setPreviewFallback(true);
                      } else {
                        setImgLoadError(true);
                      }
                    }}
                    className="max-w-full max-h-[70vh] object-contain rounded-2xl shadow-2xl border border-neutral-800 bg-neutral-950"
                  />
                );
              }

              return (
                <div className="w-full max-w-sm p-6 sm:p-8 bg-neutral-900 border border-neutral-800 rounded-2xl flex flex-col items-center gap-3 text-center shadow-2xl">
                  <div className="w-16 h-16 rounded-2xl bg-neutral-800 text-neutral-400 flex items-center justify-center">
                    {previewItem.isDirectory ? (
                      <FiFolder className="text-3xl text-amber-400" />
                    ) : m === 'image' ? (
                      <FiImage className="text-3xl text-blue-400" />
                    ) : (
                      <FiFile className="text-3xl text-neutral-400" />
                    )}
                  </div>
                  <h5 className="text-sm font-semibold text-white truncate max-w-full">
                    {previewItem.name}
                  </h5>
                  <p className="text-xs text-neutral-400 font-mono break-all">
                    {previewItem.originalPath} • {previewItem.formattedSize}
                  </p>
                  {imgLoadError && (
                    <p className="text-xs text-amber-400 mt-1">
                      Gambar tidak dapat dimuat langsung dari server. Pastikan server laptop aktif.
                    </p>
                  )}
                </div>
              );
            })()}
          </div>

          <div
            className="w-full max-w-2xl flex flex-wrap items-center justify-between gap-2 py-3 border-t border-neutral-800"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-1.5 text-xs text-amber-300 font-semibold">
              <FiClock className="text-xs" />
              <span>{previewItem.remainingText} tersisa</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setRenameTarget(previewItem)}
                className="px-3 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <FiEdit2 className="text-xs" />
                <span>Ganti Nama</span>
              </button>

              <button
                type="button"
                disabled={isProcessing}
                onClick={async () => {
                  await handleRestore([previewItem.id]);
                  setPreviewItem(null);
                }}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shadow-md"
              >
                {isProcessing ? (
                  <>
                    <FiRefreshCw className="animate-spin text-xs" />
                    <span>Memproses...</span>
                  </>
                ) : (
                  <>
                    <FiRotateCcw className="text-xs" />
                    <span>Pulihkan</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={isProcessing}
                onClick={async () => {
                  await handleDeletePermanent([previewItem.id]);
                  setPreviewItem(null);
                }}
                className="px-3.5 py-2 rounded-xl bg-rose-600/90 hover:bg-rose-600 active:bg-rose-700 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <FiTrash2 className="text-xs" />
                <span>Hapus</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {renameTarget && (
        <div
          className="fixed inset-0 z-70 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 touch-manipulation animate-in fade-in duration-150"
          onClick={() => {
            if (!isRenaming) setRenameTarget(null);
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
                    Ganti Nama di Trash
                  </h3>
                  <p className="text-[11px] text-neutral-400 truncate font-mono">
                    {renameTarget.name}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!isRenaming) setRenameTarget(null);
                }}
                disabled={isRenaming}
                className="w-8 h-8 rounded-full bg-neutral-800 text-neutral-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
              >
                <FiX />
              </button>
            </div>

            <form onSubmit={handleRenameTrashSubmit} className="mt-4">
              <label className="block text-[11px] font-medium text-neutral-300 mb-1.5">
                Nama Baru
              </label>
              <input
                ref={renameInputRef}
                type="text"
                value={renameInput}
                onChange={(e) => {
                  setRenameInput(e.target.value);
                  if (renameError) setRenameError(null);
                }}
                disabled={isRenaming}
                className="w-full px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-800 focus:border-blue-500 text-white placeholder-neutral-500 text-xs focus:outline-none transition-colors disabled:opacity-50"
              />

              {renameError && (
                <div className="mt-2.5 p-2 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2">
                  <FiAlertCircle className="text-sm shrink-0" />
                  <span className="truncate">{renameError}</span>
                </div>
              )}

              <div className="mt-5 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRenameTarget(null)}
                  disabled={isRenaming}
                  className="px-3.5 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 active:bg-neutral-600 text-neutral-300 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isRenaming || !renameInput.trim()}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-md shadow-blue-500/20 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {isRenaming ? (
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
      )}
    </>
  );
};
