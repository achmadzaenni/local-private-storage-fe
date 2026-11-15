import { FileItem, StorageItem, ServerStatus } from '@/types/explorer';

const STORAGE_KEY_SERVER_URL = 'gallery_local_server_url';
const STORAGE_KEY_USE_DEMO = 'gallery_local_use_demo';
const STORAGE_KEY_SESSION_TOKEN = 'gallery_local_session_token';

const MOCK_STORAGES: StorageItem[] = [
  {
    id: 'folder-pictures',
    name: 'Folder Pictures',
    path: 'C:/Users/Pictures',
    totalSpace: '512 GB',
    freeSpace: '142 GB',
    type: 'folder',
    description: 'Folder foto utama di laptop',
  },
  {
    id: 'drive-c',
    name: 'Windows (C:)',
    path: 'C:\\',
    totalSpace: '256 GB',
    freeSpace: '80 GB',
    type: 'drive',
    description: 'Local Disk System C:',
  },
  {
    id: 'drive-d',
    name: 'Data (D:)',
    path: 'D:\\',
    totalSpace: '1 TB',
    freeSpace: '480 GB',
    type: 'drive',
    description: 'Penyimpanan arsip foto & video',
  },
  {
    id: 'drive-e',
    name: 'USB Eksternal (E:)',
    path: 'E:\\',
    totalSpace: '64 GB',
    freeSpace: '42 GB',
    type: 'external',
    description: 'Penyimpanan USB Flashdisk Eksternal',
  },
];

let mockFilesDatabase: Record<string, FileItem[]> = {
  'folder-pictures:/': [
    {
      id: 'f-1',
      name: 'Liburan Bali 2026',
      path: '/Liburan Bali 2026',
      isDirectory: true,
      size: 0,
      formattedSize: '12 item',
      extension: '',
      mimeType: 'directory',
      updatedAt: '12 Nov 2026, 14:20',
    },
    {
      id: 'v-1',
      name: 'cinematic_pantai_bali.mp4',
      path: '/cinematic_pantai_bali.mp4',
      isDirectory: false,
      size: 14500000,
      formattedSize: '14.5 MB',
      extension: 'mp4',
      mimeType: 'video/mp4',
      updatedAt: '15 Nov 2026, 09:10',
      url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
      thumbnailUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=400&auto=format&fit=crop&q=70',
      width: 1920,
      height: 1080,
    },
    {
      id: 'a-1',
      name: 'chill_acoustic_guitar.mp3',
      path: '/chill_acoustic_guitar.mp3',
      isDirectory: false,
      size: 4200000,
      formattedSize: '4.2 MB',
      extension: 'mp3',
      mimeType: 'audio/mpeg',
      updatedAt: '14 Nov 2026, 21:30',
      url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
    },
    {
      id: 'img-1',
      name: 'sunset_pantai_kuta.jpg',
      path: '/sunset_pantai_kuta.jpg',
      isDirectory: false,
      size: 3450000,
      formattedSize: '3.4 MB',
      extension: 'jpg',
      mimeType: 'image/jpeg',
      updatedAt: '14 Nov 2026, 18:32',
      url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&auto=format&fit=crop&q=80',
      thumbnailUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=400&auto=format&fit=crop&q=70',
      width: 3840,
      height: 2160,
    },
    {
      id: 'img-2',
      name: 'gunung_bromo_sunrise.png',
      path: '/gunung_bromo_sunrise.png',
      isDirectory: false,
      size: 5120000,
      formattedSize: '5.1 MB',
      extension: 'png',
      mimeType: 'image/png',
      updatedAt: '13 Nov 2026, 05:45',
      url: 'https://images.unsplash.com/photo-1588668214407-6ea9a6d8c272?w=800&auto=format&fit=crop&q=80',
      thumbnailUrl: 'https://images.unsplash.com/photo-1588668214407-6ea9a6d8c272?w=400&auto=format&fit=crop&q=70',
      width: 4000,
      height: 3000,
    },
    {
      id: 'img-3',
      name: 'kopi_pagi_estetik.jpg',
      path: '/kopi_pagi_estetik.jpg',
      isDirectory: false,
      size: 2150000,
      formattedSize: '2.1 MB',
      extension: 'jpg',
      mimeType: 'image/jpeg',
      updatedAt: '11 Nov 2026, 08:12',
      url: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=800&auto=format&fit=crop&q=80',
      thumbnailUrl: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=400&auto=format&fit=crop&q=70',
      width: 3024,
      height: 4032,
    },
  ],
  'folder-pictures:/Liburan Bali 2026': [
    {
      id: 'bali-1',
      name: 'pantai_pandawa.jpg',
      path: '/Liburan Bali 2026/pantai_pandawa.jpg',
      isDirectory: false,
      size: 4200000,
      formattedSize: '4.2 MB',
      extension: 'jpg',
      mimeType: 'image/jpeg',
      updatedAt: '12 Nov 2026, 11:30',
      url: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=800&auto=format&fit=crop&q=80',
      thumbnailUrl: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=400&auto=format&fit=crop&q=70',
      width: 4000,
      height: 2250,
    },
  ],
};

export class StorageApiService {
  private static serverUrl: string = 'http://127.0.0.1:5000';
  private static sessionToken: string = '';
  private static useDemoFallback: boolean = false;
  private static directoryCache: Map<string, { data: FileItem[]; isLive: boolean; timestamp: number }> = new Map();
  private static storagesCache: { data: StorageItem[]; isLive: boolean; timestamp: number } | null = null;

  public static init() {
    if (typeof window !== 'undefined') {
      const savedUrl = localStorage.getItem(STORAGE_KEY_SERVER_URL);
      if (savedUrl) {
        this.serverUrl = savedUrl;
      } else {
        const isHttps = window.location.protocol === 'https:';
        const host = window.location.hostname;
        if (isHttps) {
          this.serverUrl = '';
        } else if (host && host !== 'localhost' && host !== '127.0.0.1') {
          this.serverUrl = `http://${host}:5000`;
        } else {
          this.serverUrl = 'http://127.0.0.1:5000';
        }
      }

      const savedToken = localStorage.getItem(STORAGE_KEY_SESSION_TOKEN);
      if (savedToken) {
        this.sessionToken = savedToken;
      }

      const savedDemo = localStorage.getItem(STORAGE_KEY_USE_DEMO);
      if (savedDemo !== null) {
        this.useDemoFallback = savedDemo === 'true';
      }
    }
  }

  public static getServerUrl(): string {
    return this.serverUrl;
  }

  public static setServerUrl(url: string) {
    this.serverUrl = url.trim().replace(/\/+$/, '');
    this.clearAllCache();
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY_SERVER_URL, this.serverUrl);
    }
  }

  public static getSessionToken(): string {
    return this.sessionToken;
  }

  public static setSessionToken(token: string) {
    this.sessionToken = token.trim();
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY_SESSION_TOKEN, this.sessionToken);
    }
  }

  public static isDemoFallbackEnabled(): boolean {
    return this.useDemoFallback;
  }

  public static setDemoFallback(enabled: boolean) {
    this.useDemoFallback = enabled;
    this.clearAllCache();
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY_USE_DEMO, enabled ? 'true' : 'false');
    }
  }

  public static clearAllCache() {
    this.directoryCache.clear();
    this.storagesCache = null;
  }

  public static invalidateDirectoryCache(storageId?: string) {
    if (!storageId) {
      this.directoryCache.clear();
    } else {
      Array.from(this.directoryCache.keys()).forEach((key) => {
        if (key.startsWith(`${storageId}:`)) {
          this.directoryCache.delete(key);
        }
      });
    }
  }

  private static getHeaders(extraHeaders: Record<string, string> = {}): Record<string, string> {
    const headers: Record<string, string> = { ...extraHeaders };
    if (this.sessionToken) {
      headers['X-Session-Token'] = this.sessionToken;
    }
    return headers;
  }

  public static async pairWithOtp(otp: string): Promise<{ success: boolean; message: string }> {
    try {
      const res = await fetch(`${this.serverUrl}/api/pair`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ otp }),
      });

      if (res.ok) {
        const json = await res.json();
        this.setSessionToken(json.token);
        this.clearAllCache();
        return { success: true, message: json.message || 'Berhasil dipasangkan' };
      }
      const err = await res.json().catch(() => ({}));
      return { success: false, message: err.detail || 'Kode OTP tidak cocok' };
    } catch {
      return { success: false, message: 'Tidak dapat menghubungi server' };
    }
  }

  public static async checkConnection(): Promise<ServerStatus> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3500);

      const response = await fetch(`${this.serverUrl}/api/health`, {
        signal: controller.signal,
        method: 'GET',
        headers: this.getHeaders(),
      });
      clearTimeout(timeoutId);

      if (response.ok) {
        const json = await response.json().catch(() => ({}));
        if (json.requiresAuth && !json.authenticated && !this.sessionToken) {
          return 'unauthorized';
        }
        return 'connected';
      }
      if (response.status === 401) {
        return 'unauthorized';
      }
      return 'disconnected';
    } catch {
      return 'disconnected';
    }
  }

  public static async getStorages(forceRefresh: boolean = false): Promise<{ success: boolean; data: StorageItem[]; isLive: boolean }> {
    if (!forceRefresh && this.storagesCache) {
      return {
        success: true,
        data: this.storagesCache.data,
        isLive: this.storagesCache.isLive,
      };
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);

      const res = await fetch(`${this.serverUrl}/api/storages`, {
        signal: controller.signal,
        headers: this.getHeaders(),
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        const json = await res.json();
        const list: StorageItem[] = Array.isArray(json.data)
          ? json.data
          : Array.isArray(json)
          ? json
          : [];

        this.storagesCache = {
          data: list,
          isLive: true,
          timestamp: Date.now(),
        };

        return { success: true, data: list, isLive: true };
      }
      throw new Error('Gagal mengambil storage dari server');
    } catch {
      if (this.useDemoFallback) {
        this.storagesCache = {
          data: MOCK_STORAGES,
          isLive: false,
          timestamp: Date.now(),
        };
        return { success: true, data: MOCK_STORAGES, isLive: false };
      }
      return { success: false, data: [], isLive: false };
    }
  }

  public static async getDirectoryContents(
    storageId: string,
    currentPath: string = '/',
    forceRefresh: boolean = false
  ): Promise<{ success: boolean; data: FileItem[]; isLive: boolean }> {
    const normalizedPath = currentPath.startsWith('/') ? currentPath : `/${currentPath}`;
    const cacheKey = `${storageId}:${normalizedPath}`;

    if (!forceRefresh && this.directoryCache.has(cacheKey)) {
      const cached = this.directoryCache.get(cacheKey)!;
      return {
        success: true,
        data: cached.data,
        isLive: cached.isLive,
      };
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);

      const query = new URLSearchParams({
        storageId,
        path: normalizedPath,
      });

      const res = await fetch(`${this.serverUrl}/api/files?${query.toString()}`, {
        signal: controller.signal,
        headers: this.getHeaders(),
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        const json = await res.json();
        const rawItems = Array.isArray(json.data) ? json.data : Array.isArray(json) ? json : [];
        const tokenQuery = this.sessionToken ? `&token=${encodeURIComponent(this.sessionToken)}` : '';

        const items: FileItem[] = rawItems.map((item: FileItem) => ({
          ...item,
          url:
            item.url ||
            `${this.serverUrl}/api/view?storageId=${encodeURIComponent(storageId)}&path=${encodeURIComponent(item.path)}${tokenQuery}`,
          thumbnailUrl:
            item.thumbnailUrl ||
            `${this.serverUrl}/api/view?storageId=${encodeURIComponent(storageId)}&path=${encodeURIComponent(item.path)}&thumb=true${tokenQuery}`,
        }));

        this.directoryCache.set(cacheKey, {
          data: items,
          isLive: true,
          timestamp: Date.now(),
        });

        return { success: true, data: items, isLive: true };
      }
      throw new Error('Gagal mengambil file');
    } catch {
      if (this.useDemoFallback) {
        const key = `${storageId}:${normalizedPath}`;
        const items = mockFilesDatabase[key] || mockFilesDatabase['folder-pictures:/'] || [];
        this.directoryCache.set(cacheKey, {
          data: items,
          isLive: false,
          timestamp: Date.now(),
        });
        return { success: true, data: items, isLive: false };
      }
      return { success: false, data: [], isLive: false };
    }
  }

  public static async createFolder(
    storageId: string,
    parentPath: string,
    folderName: string
  ): Promise<{ success: boolean; message: string; isLive: boolean }> {
    const cleanName = folderName.trim();
    if (!cleanName) return { success: false, message: 'Nama folder tidak boleh kosong', isLive: false };

    try {
      const res = await fetch(`${this.serverUrl}/api/folders`, {
        method: 'POST',
        headers: this.getHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          storageId,
          parentPath,
          folderName: cleanName,
        }),
      });

      if (res.ok) {
        this.invalidateDirectoryCache(storageId);
        const json = await res.json().catch(() => ({}));
        return { success: true, message: json.message || 'Folder berhasil dibuat', isLive: true };
      }
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || err.message || 'Gagal membuat folder');
    } catch (err: unknown) {
      if (this.useDemoFallback) {
        const normalizedParent = parentPath.startsWith('/') ? parentPath : `/${parentPath}`;
        const key = `${storageId}:${normalizedParent}`;
        const newPath = normalizedParent === '/' ? `/${cleanName}` : `${normalizedParent}/${cleanName}`;

        const newFolder: FileItem = {
          id: `f-${Date.now()}`,
          name: cleanName,
          path: newPath,
          isDirectory: true,
          size: 0,
          formattedSize: '0 item',
          extension: '',
          mimeType: 'directory',
          updatedAt: 'Baru saja',
        };

        if (!mockFilesDatabase[key]) {
          mockFilesDatabase[key] = [];
        }
        mockFilesDatabase[key].unshift(newFolder);
        mockFilesDatabase[`${storageId}:${newPath}`] = [];
        this.invalidateDirectoryCache(storageId);

        return { success: true, message: 'Folder berhasil dibuat (Demo Mode)', isLive: false };
      }
      return {
        success: false,
        message: err instanceof Error ? err.message : 'Server tidak tersambung',
        isLive: false,
      };
    }
  }

  public static async deleteItems(
    storageId: string,
    paths: string[]
  ): Promise<{ success: boolean; message: string; isLive: boolean }> {
    try {
      const res = await fetch(`${this.serverUrl}/api/files`, {
        method: 'DELETE',
        headers: this.getHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          storageId,
          paths,
        }),
      });

      if (res.ok) {
        this.invalidateDirectoryCache(storageId);
        const json = await res.json().catch(() => ({}));
        return { success: true, message: json.message || `${paths.length} file berhasil dihapus`, isLive: true };
      }
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || err.message || 'Gagal menghapus file dari server');
    } catch (err: unknown) {
      if (this.useDemoFallback) {
        Object.keys(mockFilesDatabase).forEach((key) => {
          if (key.startsWith(`${storageId}:`)) {
            mockFilesDatabase[key] = mockFilesDatabase[key].filter(
              (item) => !paths.includes(item.path)
            );
          }
        });
        this.invalidateDirectoryCache(storageId);
        return { success: true, message: `${paths.length} file berhasil dihapus (Demo Mode)`, isLive: false };
      }
      return {
        success: false,
        message: err instanceof Error ? err.message : 'Server tidak tersambung',
        isLive: false,
      };
    }
  }

  public static async moveItems(
    storageId: string,
    sourcePaths: string[],
    targetFolderPath: string
  ): Promise<{ success: boolean; message: string; isLive: boolean }> {
    try {
      const res = await fetch(`${this.serverUrl}/api/move`, {
        method: 'POST',
        headers: this.getHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          storageId,
          sourcePaths,
          targetFolderPath,
        }),
      });

      if (res.ok) {
        this.invalidateDirectoryCache(storageId);
        const json = await res.json().catch(() => ({}));
        return { success: true, message: json.message || `${sourcePaths.length} file berhasil dipindahkan`, isLive: true };
      }
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || err.message || 'Gagal memindahkan file di server');
    } catch (err: unknown) {
      if (this.useDemoFallback) {
        const normalizedTarget = targetFolderPath.startsWith('/') ? targetFolderPath : `/${targetFolderPath}`;
        const targetKey = `${storageId}:${normalizedTarget}`;

        if (!mockFilesDatabase[targetKey]) {
          mockFilesDatabase[targetKey] = [];
        }

        const movedItems: FileItem[] = [];
        Object.keys(mockFilesDatabase).forEach((key) => {
          if (key.startsWith(`${storageId}:`)) {
            const remaining: FileItem[] = [];
            mockFilesDatabase[key].forEach((item) => {
              if (sourcePaths.includes(item.path)) {
                const newPath = normalizedTarget === '/' ? `/${item.name}` : `${normalizedTarget}/${item.name}`;
                movedItems.push({
                  ...item,
                  path: newPath,
                  updatedAt: 'Baru saja dipindahkan',
                });
              } else {
                remaining.push(item);
              }
            });
            mockFilesDatabase[key] = remaining;
          }
        });

        mockFilesDatabase[targetKey].push(...movedItems);
        this.invalidateDirectoryCache(storageId);

        return {
          success: true,
          message: `${sourcePaths.length} file berhasil dipindahkan ke folder tujuan (Demo Mode)`,
          isLive: false,
        };
      }
      return {
        success: false,
        message: err instanceof Error ? err.message : 'Server tidak tersambung',
        isLive: false,
      };
    }
  }

  public static async copyItems(
    storageId: string,
    sourcePaths: string[],
    targetFolderPath: string
  ): Promise<{ success: boolean; message: string; isLive: boolean }> {
    try {
      const res = await fetch(`${this.serverUrl}/api/copy`, {
        method: 'POST',
        headers: this.getHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          storageId,
          sourcePaths,
          targetFolderPath,
        }),
      });

      if (res.ok) {
        this.invalidateDirectoryCache(storageId);
        const json = await res.json().catch(() => ({}));
        return { success: true, message: json.message || `${sourcePaths.length} file berhasil disalin`, isLive: true };
      }
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || err.message || 'Gagal menyalin file di server');
    } catch (err: unknown) {
      if (this.useDemoFallback) {
        const normalizedTarget = targetFolderPath.startsWith('/') ? targetFolderPath : `/${targetFolderPath}`;
        const targetKey = `${storageId}:${normalizedTarget}`;

        if (!mockFilesDatabase[targetKey]) {
          mockFilesDatabase[targetKey] = [];
        }

        const copiedItems: FileItem[] = [];
        Object.keys(mockFilesDatabase).forEach((key) => {
          if (key.startsWith(`${storageId}:`)) {
            mockFilesDatabase[key].forEach((item) => {
              if (sourcePaths.includes(item.path)) {
                const newName = `copy_${item.name}`;
                const newPath = normalizedTarget === '/' ? `/${newName}` : `${normalizedTarget}/${newName}`;
                copiedItems.push({
                  ...item,
                  id: `copy-${Date.now()}-${Math.random()}`,
                  name: newName,
                  path: newPath,
                  updatedAt: 'Baru saja disalin',
                });
              }
            });
          }
        });

        mockFilesDatabase[targetKey].push(...copiedItems);
        this.invalidateDirectoryCache(storageId);

        return {
          success: true,
          message: `${sourcePaths.length} file berhasil disalin (Demo Mode)`,
          isLive: false,
        };
      }
      return {
        success: false,
        message: err instanceof Error ? err.message : 'Server tidak tersambung',
        isLive: false,
      };
    }
  }

  public static getDownloadUrl(storageId: string, filePath: string): string {
    const tokenQuery = this.sessionToken ? `&token=${encodeURIComponent(this.sessionToken)}` : '';
    return `${this.serverUrl}/api/download?storageId=${encodeURIComponent(storageId)}&path=${encodeURIComponent(filePath)}${tokenQuery}`;
  }

  public static async downloadFile(storageId: string, item: FileItem) {
    if (item.isDirectory) return;

    const directUrl = item.url && item.url.startsWith('http')
      ? item.url
      : this.getDownloadUrl(storageId, item.path);

    try {
      const response = await fetch(directUrl, {
        headers: this.getHeaders(),
      });
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = item.name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch {
      const link = document.createElement('a');
      link.href = directUrl;
      link.download = item.name;
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  }

  public static async getFolderTree(
    storageId: string
  ): Promise<{ path: string; name: string }[]> {
    const defaultFolders = [{ path: '/', name: '📁 Root (Folder Utama)' }];

    try {
      const res = await fetch(
        `${this.serverUrl}/api/folders/tree?storageId=${encodeURIComponent(storageId)}`,
        { headers: this.getHeaders() }
      );
      if (res.ok) {
        const json = await res.json();
        return Array.isArray(json.data) ? json.data : defaultFolders;
      }
    } catch {}

    if (this.useDemoFallback) {
      Object.keys(mockFilesDatabase).forEach((key) => {
        if (key.startsWith(`${storageId}:`)) {
          mockFilesDatabase[key].forEach((item) => {
            if (item.isDirectory) {
              defaultFolders.push({
                path: item.path,
                name: `📁 ${item.name}`,
              });
            }
          });
        }
      });
    }

    return defaultFolders;
  }
}
