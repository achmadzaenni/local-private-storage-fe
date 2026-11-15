export interface StorageItem {
  id: string;
  name: string;
  path: string;
  totalSpace?: string;
  freeSpace?: string;
  type: 'drive' | 'folder' | 'external';
  description?: string;
}

export interface FileItem {
  id: string;
  name: string;
  path: string;
  isDirectory: boolean;
  size: number;
  formattedSize: string;
  extension: string;
  mimeType: string;
  updatedAt: string;
  url?: string;
  thumbnailUrl?: string;
  width?: number;
  height?: number;
  duration?: number;
}

export type ServerStatus = 'connected' | 'disconnected' | 'checking' | 'unauthorized';

export type ViewMode = 'grid' | 'list';

export type MediaType = 'image' | 'video' | 'audio' | 'other';

export function getMediaType(item: FileItem): MediaType {
  if (item.isDirectory) return 'other';
  const ext = item.extension.toLowerCase();
  const mime = item.mimeType.toLowerCase();

  if (
    mime.startsWith('video/') ||
    ['mp4', 'webm', 'mkv', 'mov', 'avi', 'm4v'].includes(ext)
  ) {
    return 'video';
  }

  if (
    mime.startsWith('audio/') ||
    ['mp3', 'wav', 'm4a', 'aac', 'flac', 'ogg', 'wma'].includes(ext)
  ) {
    return 'audio';
  }

  if (
    mime.startsWith('image/') ||
    ['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg', 'avif', 'heic'].includes(ext)
  ) {
    return 'image';
  }

  return 'other';
}
