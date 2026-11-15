'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { StorageItem, FileItem, ServerStatus, ViewMode, getMediaType } from '@/types/explorer';
import { StorageApiService } from '@/services/storageApi';
import { HeaderBar } from './HeaderBar';
import { DisconnectedBanner } from './DisconnectedBanner';
import { StorageSelectorModal } from './StorageSelectorModal';
import { BreadcrumbNav } from './BreadcrumbNav';
import { ActionBar } from './ActionBar';
import { FileGrid } from './FileGrid';
import { FileList } from './FileList';
import { FileDetailModal } from './FileDetailModal';
import { CreateFolderModal } from './CreateFolderModal';
import { MoveFilesModal } from './MoveFilesModal';
import { DeleteConfirmModal } from './DeleteConfirmModal';
import { ServerConfigModal } from './ServerConfigModal';
import { MediaPlayerModal } from './MediaPlayerModal';
import { FiRefreshCw, FiHardDrive } from 'react-icons/fi';

export const GalleryExplorer: React.FC = () => {
  const [serverUrl, setServerUrl] = useState<string>('http://127.0.0.1:5000');
  const [serverStatus, setServerStatus] = useState<ServerStatus>('checking');
  const [isLive, setIsLive] = useState<boolean>(false);
  const [useDemoFallback, setUseDemoFallback] = useState<boolean>(false);

  const [storages, setStorages] = useState<StorageItem[]>([]);
  const [currentStorage, setCurrentStorage] = useState<StorageItem | null>(null);
  const [currentPath, setCurrentPath] = useState<string>('/');
  const [items, setItems] = useState<FileItem[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [viewMode, setViewMode] = useState<ViewMode>('grid');

  const [selectedPaths, setSelectedPaths] = useState<string[]>([]);

  const [isStorageModalOpen, setIsStorageModalOpen] = useState<boolean>(false);
  const [isServerConfigOpen, setIsServerConfigOpen] = useState<boolean>(false);
  const [isCreateFolderOpen, setIsCreateFolderOpen] = useState<boolean>(false);
  const [isMoveModalOpen, setIsMoveModalOpen] = useState<boolean>(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState<boolean>(false);
  const [detailItem, setDetailItem] = useState<FileItem | null>(null);

  const [mediaPlayerIndex, setMediaPlayerIndex] = useState<number | null>(null);

  const [toast, setToast] = useState<string | null>(null);

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => {
      setToast(null);
    }, 3000);
  };

  const filteredItems = useMemo(() => {
    if (!searchQuery.trim()) return items;
    const q = searchQuery.toLowerCase().trim();
    return items.filter((item) => item.name.toLowerCase().includes(q));
  }, [items, searchQuery]);

  const mediaItems = useMemo(() => {
    return filteredItems.filter((item) => {
      const type = getMediaType(item);
      return type === 'image' || type === 'video' || type === 'audio';
    });
  }, [filteredItems]);

  const checkServer = useCallback(async (): Promise<ServerStatus> => {
    setServerStatus('checking');
    const status = await StorageApiService.checkConnection();
    setServerStatus(status);
    return status;
  }, []);

  const loadDirectoryContents = useCallback(
    async (storageId: string, path: string, forceRefresh: boolean = false) => {
      setIsLoading(true);
      try {
        const res = await StorageApiService.getDirectoryContents(storageId, path, forceRefresh);
        setItems(res.data);
        setIsLive(res.isLive);
        if (res.isLive) {
          setServerStatus('connected');
        } else if (!useDemoFallback) {
          setServerStatus('disconnected');
        }
      } catch {
        setItems([]);
        if (!useDemoFallback) {
          setServerStatus('disconnected');
        }
      } finally {
        setIsLoading(false);
      }
    },
    [useDemoFallback]
  );

  const loadStorages = useCallback(
    async (preferredStorageId?: string, forceRefresh: boolean = false) => {
      setIsLoading(true);
      try {
        const res = await StorageApiService.getStorages(forceRefresh);
        setStorages(res.data);
        setIsLive(res.isLive);

        if (res.isLive) {
          setServerStatus('connected');
        } else if (!useDemoFallback) {
          setServerStatus('disconnected');
        }

        if (res.data.length > 0) {
          const selected =
            res.data.find((s) => s.id === preferredStorageId) ||
            res.data.find((s) => s.id === currentStorage?.id) ||
            res.data[0];
          setCurrentStorage(selected);
          await loadDirectoryContents(selected.id, '/', forceRefresh);
        } else {
          setCurrentStorage(null);
          setItems([]);
        }
      } catch {
        setStorages([]);
        setCurrentStorage(null);
        setItems([]);
        if (!useDemoFallback) {
          setServerStatus('disconnected');
        }
      } finally {
        setIsLoading(false);
      }
    },
    [currentStorage?.id, loadDirectoryContents, useDemoFallback]
  );

  useEffect(() => {
    StorageApiService.init();
    setServerUrl(StorageApiService.getServerUrl());
    setUseDemoFallback(StorageApiService.isDemoFallbackEnabled());

    const initConnectionAndData = async () => {
      const status = await StorageApiService.checkConnection();
      setServerStatus(status);
      await loadStorages();
    };

    initConnectionAndData();
  }, [loadStorages]);

  const handleSelectStorage = (storage: StorageItem) => {
    setCurrentStorage(storage);
    setCurrentPath('/');
    setSelectedPaths([]);
    setSearchQuery('');
    loadDirectoryContents(storage.id, '/', false);
  };

  const handleOpenFolder = (folderPath: string) => {
    if (!currentStorage) return;
    setCurrentPath(folderPath);
    setSelectedPaths([]);
    setSearchQuery('');
    loadDirectoryContents(currentStorage.id, folderPath, false);
  };

  const handleNavigateUp = () => {
    if (!currentStorage || currentPath === '/' || currentPath === '') return;
    const parts = currentPath.split('/').filter(Boolean);
    parts.pop();
    const parentPath = parts.length === 0 ? '/' : '/' + parts.join('/');
    setCurrentPath(parentPath);
    setSelectedPaths([]);
    setSearchQuery('');
    loadDirectoryContents(currentStorage.id, parentPath, false);
  };

  const handleNavigatePath = (path: string) => {
    if (!currentStorage) return;
    setCurrentPath(path);
    setSelectedPaths([]);
    setSearchQuery('');
    loadDirectoryContents(currentStorage.id, path, false);
  };

  const handleRefresh = async () => {
    const status = await checkServer();
    if (status === 'connected') {
      showToast('Data diperbarui dari server laptop');
    }
    await loadStorages(currentStorage?.id, true);
  };

  const handleToggleSelect = (path: string) => {
    setSelectedPaths((prev) =>
      prev.includes(path) ? prev.filter((p) => p !== path) : [...prev, path]
    );
  };

  const isAllSelected =
    filteredItems.length > 0 &&
    filteredItems.every((item) => selectedPaths.includes(item.path));

  const handleToggleSelectAll = () => {
    if (isAllSelected) {
      const visiblePaths = new Set(filteredItems.map((item) => item.path));
      setSelectedPaths((prev) => prev.filter((p) => !visiblePaths.has(p)));
    } else {
      const newPaths = Array.from(
        new Set([...selectedPaths, ...filteredItems.map((item) => item.path)])
      );
      setSelectedPaths(newPaths);
    }
  };

  const handleClearSelection = () => {
    setSelectedPaths([]);
  };

  const handleCreateFolder = async (folderName: string): Promise<boolean> => {
    if (!currentStorage) return false;
    const res = await StorageApiService.createFolder(
      currentStorage.id,
      currentPath,
      folderName
    );
    if (res.success) {
      showToast(res.message);
      await loadDirectoryContents(currentStorage.id, currentPath, true);
      return true;
    }
    showToast(res.message);
    return false;
  };

  const handleMoveConfirm = async (targetFolderPath: string): Promise<boolean> => {
    if (!currentStorage || selectedPaths.length === 0) return false;
    const res = await StorageApiService.moveItems(
      currentStorage.id,
      selectedPaths,
      targetFolderPath
    );
    if (res.success) {
      showToast(res.message);
      setSelectedPaths([]);
      await loadDirectoryContents(currentStorage.id, currentPath, true);
      return true;
    }
    showToast(res.message);
    return false;
  };

  const handleCopyConfirm = async (targetFolderPath: string): Promise<boolean> => {
    if (!currentStorage || selectedPaths.length === 0) return false;
    const res = await StorageApiService.copyItems(
      currentStorage.id,
      selectedPaths,
      targetFolderPath
    );
    if (res.success) {
      showToast(res.message);
      setSelectedPaths([]);
      await loadDirectoryContents(currentStorage.id, currentPath, true);
      return true;
    }
    showToast(res.message);
    return false;
  };

  const handleDeleteConfirm = async (): Promise<boolean> => {
    if (!currentStorage || selectedPaths.length === 0) return false;
    const res = await StorageApiService.deleteItems(
      currentStorage.id,
      selectedPaths
    );
    if (res.success) {
      showToast(res.message);
      setSelectedPaths([]);
      if (detailItem && selectedPaths.includes(detailItem.path)) {
        setDetailItem(null);
      }
      await loadDirectoryContents(currentStorage.id, currentPath, true);
      return true;
    }
    showToast(res.message);
    return false;
  };

  const handleDownload = (item: FileItem) => {
    if (!currentStorage) return;
    StorageApiService.downloadFile(currentStorage.id, item);
    showToast(`Mengunduh ${item.name}...`);
  };

  const handleOpenMediaPlayer = (item: FileItem) => {
    const idx = mediaItems.findIndex((m) => m.path === item.path);
    if (idx !== -1) {
      setMediaPlayerIndex(idx);
    }
  };

  const handleDeleteSingleMedia = async (item: FileItem): Promise<boolean> => {
    if (!currentStorage) return false;
    const res = await StorageApiService.deleteItems(currentStorage.id, [item.path]);
    if (res.success) {
      showToast(res.message);
      setSelectedPaths((prev) => prev.filter((p) => p !== item.path));
      if (detailItem?.path === item.path) {
        setDetailItem(null);
      }
      await loadDirectoryContents(currentStorage.id, currentPath, true);
      return true;
    }
    showToast(res.message);
    return false;
  };

  const handleSaveServerUrl = (url: string) => {
    StorageApiService.setServerUrl(url);
    setServerUrl(url);
    checkServer();
    loadStorages(undefined, true);
    showToast('Alamat server diperbarui');
  };

  const handleToggleDemo = (enabled: boolean) => {
    StorageApiService.setDemoFallback(enabled);
    setUseDemoFallback(enabled);
    loadStorages(currentStorage?.id, true);
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-white flex flex-col w-full relative font-sans">
      <HeaderBar
        currentStorage={currentStorage}
        serverStatus={serverStatus}
        isLive={isLive}
        viewMode={viewMode}
        onOpenStorageSelector={() => setIsStorageModalOpen(true)}
        onOpenServerConfig={() => setIsServerConfigOpen(true)}
        onRefresh={handleRefresh}
        onToggleViewMode={() =>
          setViewMode((prev) => (prev === 'grid' ? 'list' : 'grid'))
        }
        isLoading={isLoading}
      />

      {serverStatus === 'disconnected' && (
        <DisconnectedBanner
          serverUrl={serverUrl}
          onRetry={handleRefresh}
          onOpenConfig={() => setIsServerConfigOpen(true)}
          onEnableDemo={() => handleToggleDemo(true)}
          isRetrying={isLoading}
        />
      )}

      {!currentStorage && !isLoading ? (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center max-w-md mx-auto">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-3xl bg-neutral-900 border border-neutral-800 flex items-center justify-center text-blue-400 mb-4 shadow-inner">
            <FiHardDrive className="text-3xl sm:text-4xl" />
          </div>
          <h2 className="text-base sm:text-lg font-bold text-white">
            Belum Ada Storage Dipilih
          </h2>
          <p className="text-xs sm:text-sm text-neutral-400 mt-1.5 leading-relaxed">
            Pilih drive laptop (C:, D:, USB eksternal, atau folder Pictures) untuk mulai melihat foto dan file Anda.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 mt-5">
            <button
              type="button"
              onClick={() => setIsStorageModalOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white text-xs sm:text-sm font-semibold shadow-lg shadow-blue-500/25 transition-colors cursor-pointer touch-manipulation"
            >
              Pilih Storage Laptop
            </button>
            <button
              type="button"
              onClick={() => setIsServerConfigOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 active:bg-neutral-650 text-neutral-200 text-xs sm:text-sm font-semibold border border-neutral-700 transition-colors cursor-pointer touch-manipulation"
            >
              Atur IP Laptop
            </button>
          </div>
        </div>
      ) : (
        <>
          {currentStorage && (
            <BreadcrumbNav
              currentPath={currentPath}
              storageName={currentStorage.name}
              itemCount={filteredItems.length}
              onNavigatePath={handleNavigatePath}
              onNavigateUp={handleNavigateUp}
            />
          )}

          <ActionBar
            totalItems={filteredItems.length}
            selectedCount={selectedPaths.length}
            isAllSelected={isAllSelected}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onToggleSelectAll={handleToggleSelectAll}
            onOpenCreateFolder={() => setIsCreateFolderOpen(true)}
            onOpenMoveSelected={() => setIsMoveModalOpen(true)}
            onOpenCopySelected={() => setIsMoveModalOpen(true)}
            onOpenDeleteSelected={() => setIsDeleteModalOpen(true)}
            onClearSelection={handleClearSelection}
          />

          <main className="flex-1 pb-16 w-full">
            {isLoading && items.length === 0 ? (
              <div className="py-32 flex flex-col items-center justify-center text-neutral-400 gap-3">
                <FiRefreshCw className="animate-spin text-3xl text-blue-500" />
                <span className="text-xs sm:text-sm font-semibold text-neutral-300">
                  Memuat file dari server laptop...
                </span>
              </div>
            ) : viewMode === 'grid' ? (
              <FileGrid
                items={filteredItems}
                selectedPaths={selectedPaths}
                onToggleSelect={handleToggleSelect}
                onOpenFolder={handleOpenFolder}
                onOpenFileDetail={(item) => setDetailItem(item)}
                onOpenMediaPlayer={handleOpenMediaPlayer}
                onDownloadFile={handleDownload}
              />
            ) : (
              <FileList
                items={filteredItems}
                selectedPaths={selectedPaths}
                onToggleSelect={handleToggleSelect}
                onOpenFolder={handleOpenFolder}
                onOpenFileDetail={(item) => setDetailItem(item)}
                onOpenMediaPlayer={handleOpenMediaPlayer}
                onDownloadFile={handleDownload}
              />
            )}
          </main>
        </>
      )}

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl bg-neutral-800/95 border border-neutral-700/80 text-white text-xs font-semibold shadow-2xl backdrop-blur-md animate-in fade-in slide-in-from-bottom-2 duration-150">
          {toast}
        </div>
      )}

      <StorageSelectorModal
        isOpen={isStorageModalOpen}
        onClose={() => setIsStorageModalOpen(false)}
        storages={storages}
        selectedStorage={currentStorage}
        onSelectStorage={handleSelectStorage}
        onRefreshStorages={handleRefresh}
        onOpenServerConfig={() => setIsServerConfigOpen(true)}
        serverUrl={serverUrl}
        isConnecting={isLoading}
      />

      <FileDetailModal
        isOpen={detailItem !== null}
        item={detailItem}
        storageName={currentStorage?.name || 'Storage'}
        onClose={() => setDetailItem(null)}
        onDownload={handleDownload}
        onMove={(item) => {
          setSelectedPaths([item.path]);
          setDetailItem(null);
          setIsMoveModalOpen(true);
        }}
        onCopy={(item) => {
          setSelectedPaths([item.path]);
          setDetailItem(null);
          setIsMoveModalOpen(true);
        }}
        onDelete={(item) => {
          setSelectedPaths([item.path]);
          setDetailItem(null);
          setIsDeleteModalOpen(true);
        }}
        onOpenViewer={(item) => {
          setDetailItem(null);
          handleOpenMediaPlayer(item);
        }}
      />

      <CreateFolderModal
        isOpen={isCreateFolderOpen}
        currentPath={currentPath}
        onClose={() => setIsCreateFolderOpen(false)}
        onCreateFolder={handleCreateFolder}
      />

      <MoveFilesModal
        isOpen={isMoveModalOpen}
        storageId={currentStorage?.id || ''}
        sourcePaths={selectedPaths}
        currentPath={currentPath}
        onClose={() => setIsMoveModalOpen(false)}
        onConfirmMove={handleMoveConfirm}
        onConfirmCopy={handleCopyConfirm}
      />

      <DeleteConfirmModal
        isOpen={isDeleteModalOpen}
        itemCount={selectedPaths.length}
        itemNames={selectedPaths.map((p) => p.split('/').pop() || p)}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirmDelete={handleDeleteConfirm}
      />

      <ServerConfigModal
        isOpen={isServerConfigOpen}
        currentUrl={serverUrl}
        serverStatus={serverStatus}
        useDemoFallback={useDemoFallback}
        onClose={() => setIsServerConfigOpen(false)}
        onSaveUrl={handleSaveServerUrl}
        onToggleDemoFallback={handleToggleDemo}
        onTestConnection={checkServer}
      />

      <MediaPlayerModal
        isOpen={mediaPlayerIndex !== null}
        currentIndex={mediaPlayerIndex ?? 0}
        mediaItems={mediaItems}
        storageName={currentStorage?.name || 'Storage'}
        onClose={() => setMediaPlayerIndex(null)}
        onSelectIndex={(idx) => setMediaPlayerIndex(idx)}
        onDownload={handleDownload}
        onDeleteMedia={handleDeleteSingleMedia}
      />
    </div>
  );
};
