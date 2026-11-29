'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  FiX,
  FiChevronLeft,
  FiChevronRight,
  FiDownload,
  FiInfo,
  FiHardDrive,
  FiCalendar,
  FiPlay,
  FiPause,
  FiVolume2,
  FiVolumeX,
  FiMaximize,
  FiRotateCcw,
  FiRotateCw,
  FiMusic,
  FiVideo,
  FiImage,
  FiTrash2,
  FiRefreshCw,
} from 'react-icons/fi';
import { FileItem, getMediaType } from '@/types/explorer';

interface MediaPlayerModalProps {
  isOpen: boolean;
  currentIndex: number;
  mediaItems: FileItem[];
  storageName: string;
  onClose: () => void;
  onSelectIndex: (index: number) => void;
  onDownload: (item: FileItem) => void;
  onDeleteMedia: (item: FileItem) => Promise<boolean>;
}

export const MediaPlayerModal: React.FC<MediaPlayerModalProps> = ({
  isOpen,
  currentIndex,
  mediaItems,
  storageName,
  onClose,
  onSelectIndex,
  onDownload,
  onDeleteMedia,
}) => {
  const [showInfo, setShowInfo] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [swipeOffset, setSwipeOffset] = useState(0);
  const [isSwiping, setIsSwiping] = useState(false);
  const [isImgLoading, setIsImgLoading] = useState(true);

  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const thumbnailsContainerRef = useRef<HTMLDivElement>(null);

  const currentItem = mediaItems[currentIndex] || null;
  const mediaType = currentItem ? getMediaType(currentItem) : 'other';

  const formatTime = (secs: number) => {
    if (isNaN(secs) || secs < 0) return '00:00';
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = Math.floor(secs % 60);

    const mm = m < 10 ? `0${m}` : `${m}`;
    const ss = s < 10 ? `0${s}` : `${s}`;

    if (h > 0) {
      const hh = h < 10 ? `0${h}` : `${h}`;
      return `${hh}:${mm}:${ss}`;
    }
    return `${mm}:${ss}`;
  };

  const getMediaElement = useCallback((): HTMLMediaElement | null => {
    if (mediaType === 'video') return videoRef.current;
    if (mediaType === 'audio') return audioRef.current;
    return null;
  }, [mediaType]);

  const togglePlay = () => {
    const el = getMediaElement();
    if (!el) return;
    if (el.paused) {
      el.play();
      setIsPlaying(true);
    } else {
      el.pause();
      setIsPlaying(false);
    }
  };

  const handleSeek = (newTime: number) => {
    const el = getMediaElement();
    if (!el) return;
    el.currentTime = newTime;
    setCurrentTime(newTime);
  };

  const skipSeconds = (seconds: number) => {
    const el = getMediaElement();
    if (!el) return;
    const target = Math.max(0, Math.min(el.currentTime + seconds, duration));
    el.currentTime = target;
    setCurrentTime(target);
  };

  const cycleSpeed = () => {
    const speeds = [0.75, 1, 1.25, 1.5, 2];
    const nextIdx = (speeds.indexOf(playbackSpeed) + 1) % speeds.length;
    const newSpeed = speeds[nextIdx];
    setPlaybackSpeed(newSpeed);

    const el = getMediaElement();
    if (el) {
      el.playbackRate = newSpeed;
    }
  };

  const toggleMute = () => {
    const el = getMediaElement();
    if (!el) return;
    el.muted = !el.muted;
    setIsMuted(el.muted);
  };

  const toggleFullscreen = () => {
    if (videoRef.current) {
      if (!document.fullscreenElement) {
        videoRef.current.requestFullscreen?.();
      } else {
        document.exitFullscreen?.();
      }
    }
  };

  const goToPrev = useCallback(() => {
    if (currentIndex > 0) {
      onSelectIndex(currentIndex - 1);
    }
  }, [currentIndex, onSelectIndex]);

  const goToNext = useCallback(() => {
    if (currentIndex < mediaItems.length - 1) {
      onSelectIndex(currentIndex + 1);
    }
  }, [currentIndex, mediaItems.length, onSelectIndex]);

  const handleDelete = async () => {
    if (!currentItem) return;
    setIsDeleting(true);
    try {
      const ok = await onDeleteMedia(currentItem);
      if (ok) {
        setShowDeleteConfirm(false);
        if (mediaItems.length <= 1) {
          onClose();
        } else if (currentIndex >= mediaItems.length - 1) {
          onSelectIndex(Math.max(0, currentIndex - 1));
        }
      }
    } finally {
      setIsDeleting(false);
    }
  };

  useEffect(() => {
    const toPreload = [currentIndex - 1, currentIndex + 1, currentIndex + 2];
    toPreload.forEach((idx) => {
      if (idx >= 0 && idx < mediaItems.length) {
        const item = mediaItems[idx];
        if (getMediaType(item) === 'image') {
          if (item.thumbnailUrl) {
            const thumbImg = new Image();
            thumbImg.src = item.thumbnailUrl;
          }
          if (item.url) {
            const img = new Image();
            img.src = item.url;
          }
        }
      }
    });
  }, [currentIndex, mediaItems]);

  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setPlaybackSpeed(1);
    setSwipeOffset(0);
    setIsSwiping(false);
    setShowDeleteConfirm(false);
    setIsImgLoading(true);

    const el = getMediaElement();
    if (el) {
      el.playbackRate = 1;
      el.currentTime = 0;
    }
  }, [currentIndex, getMediaElement]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.key === 'ArrowLeft') {
        goToPrev();
      } else if (e.key === 'ArrowRight') {
        goToNext();
      } else if (e.key === 'Escape') {
        onClose();
      } else if (e.key === ' ' && (mediaType === 'video' || mediaType === 'audio')) {
        e.preventDefault();
        togglePlay();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, goToPrev, goToNext, onClose, mediaType]);

  useEffect(() => {
    if (thumbnailsContainerRef.current) {
      const activeEl = thumbnailsContainerRef.current.children[currentIndex] as HTMLElement;
      if (activeEl) {
        activeEl.scrollIntoView({
          behavior: 'smooth',
          inline: 'center',
          block: 'nearest',
        });
      }
    }
  }, [currentIndex]);

  if (!isOpen || !currentItem) return null;

  const handleTouchStart = (e: React.TouchEvent) => {
    if ((e.target as HTMLElement).tagName === 'INPUT') return;
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
    setIsSwiping(true);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartX.current === null || touchStartY.current === null) return;
    const diffX = e.touches[0].clientX - touchStartX.current;
    const diffY = e.touches[0].clientY - touchStartY.current;

    if (Math.abs(diffX) > Math.abs(diffY)) {
      setSwipeOffset(diffX);
    }
  };

  const handleTouchEnd = () => {
    if (Math.abs(swipeOffset) > 60) {
      if (swipeOffset < 0) {
        goToNext();
      } else {
        goToPrev();
      }
    }
    setSwipeOffset(0);
    setIsSwiping(false);
    touchStartX.current = null;
    touchStartY.current = null;
  };

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-black/95 backdrop-blur-md select-none touch-manipulation animate-in fade-in duration-150"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <header className="flex items-center justify-between px-3 sm:px-6 py-2.5 pt-[calc(0.625rem+env(safe-area-inset-top,0px))] bg-neutral-900/90 border-b border-neutral-800 z-30 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-neutral-800 text-neutral-300 shrink-0">
            {currentIndex + 1} / {mediaItems.length}
          </span>
          <div className="flex items-center gap-1.5 min-w-0">
            {mediaType === 'video' ? (
              <FiVideo className="text-xs text-rose-400 shrink-0" />
            ) : mediaType === 'audio' ? (
              <FiMusic className="text-xs text-emerald-400 shrink-0" />
            ) : (
              <FiImage className="text-xs text-blue-400 shrink-0" />
            )}
            <p className="text-xs sm:text-sm font-semibold text-white truncate max-w-[130px] sm:max-w-md">
              {currentItem.name}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => onDownload(currentItem)}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white text-xs font-semibold transition-colors cursor-pointer"
            title="Download ke HP"
          >
            <FiDownload className="text-xs sm:text-sm" />
            <span className="hidden sm:inline">Download</span>
          </button>

          <button
            type="button"
            onClick={() => setShowDeleteConfirm(true)}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 active:bg-rose-600/40 text-rose-400 border border-rose-500/30 flex items-center justify-center transition-colors cursor-pointer"
            title="Hapus file ini"
          >
            <FiTrash2 className="text-sm" />
          </button>

          <button
            type="button"
            onClick={() => setShowInfo(!showInfo)}
            className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
              showInfo
                ? 'bg-blue-600 text-white'
                : 'bg-neutral-800 text-neutral-300 hover:text-white hover:bg-neutral-700'
            }`}
            title="Informasi Detail File"
          >
            <FiInfo className="text-sm" />
          </button>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-neutral-800 text-neutral-400 hover:text-white hover:bg-neutral-700 flex items-center justify-center transition-colors cursor-pointer"
            title="Tutup"
          >
            <FiX className="text-base" />
          </button>
        </div>
      </header>

      <div className="flex-1 relative flex items-center justify-center min-h-0 overflow-hidden p-2 sm:p-4">
        {currentIndex > 0 && (
          <button
            type="button"
            onClick={goToPrev}
            className="absolute left-2 sm:left-6 z-20 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-black/60 hover:bg-black/90 active:bg-neutral-800 text-white border border-white/15 flex items-center justify-center transition-colors shadow-lg cursor-pointer"
            title="Sebelumnya"
          >
            <FiChevronLeft className="text-xl sm:text-2xl" />
          </button>
        )}

        <div
          className="w-full h-full flex flex-col items-center justify-center relative transition-transform ease-out"
          style={{
            transform: isSwiping ? `translate3d(${swipeOffset}px, 0, 0)` : 'translate3d(0, 0, 0)',
            transitionDuration: isSwiping ? '0ms' : '200ms',
          }}
        >
          {mediaType === 'video' ? (
            <div className="relative w-full h-full flex flex-col items-center justify-center max-w-4xl max-h-[75vh]">
              <video
                ref={videoRef}
                src={currentItem.url}
                playsInline
                className="max-w-full max-h-full rounded-2xl shadow-2xl bg-black object-contain"
                onTimeUpdate={() => {
                  if (!isScrubbing && videoRef.current) {
                    setCurrentTime(videoRef.current.currentTime);
                  }
                }}
                onLoadedMetadata={() => {
                  if (videoRef.current) {
                    setDuration(videoRef.current.duration);
                  }
                }}
                onEnded={() => setIsPlaying(false)}
                onClick={togglePlay}
              />
            </div>
          ) : mediaType === 'audio' ? (
            <div className="w-full max-w-md p-6 sm:p-8 rounded-3xl bg-neutral-900/90 border border-neutral-800 flex flex-col items-center justify-center shadow-2xl text-center">
              <audio
                ref={audioRef}
                src={currentItem.url}
                onTimeUpdate={() => {
                  if (!isScrubbing && audioRef.current) {
                    setCurrentTime(audioRef.current.currentTime);
                  }
                }}
                onLoadedMetadata={() => {
                  if (audioRef.current) {
                    setDuration(audioRef.current.duration);
                  }
                }}
                onEnded={() => setIsPlaying(false)}
              />

              <div
                className={`w-28 h-28 sm:w-36 sm:h-36 rounded-full bg-gradient-to-tr from-emerald-600 via-teal-500 to-cyan-400 p-1 flex items-center justify-center shadow-2xl ${
                  isPlaying ? 'animate-spin' : ''
                }`}
                style={{ animationDuration: '6s' }}
              >
                <div className="w-full h-full rounded-full bg-neutral-950 flex flex-col items-center justify-center border-4 border-neutral-900">
                  <FiMusic className="text-3xl sm:text-4xl text-emerald-400" />
                  <div className="w-3 h-3 rounded-full bg-neutral-800 mt-2" />
                </div>
              </div>

              <h3 className="text-sm sm:text-base font-bold text-white mt-5 truncate max-w-xs">
                {currentItem.name}
              </h3>
              <p className="text-xs text-neutral-400 mt-1">
                Audio Player • {currentItem.formattedSize}
              </p>
            </div>
          ) : (
            <div className="w-full h-full flex items-center justify-center relative">
              {isImgLoading && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-neutral-400">
                  <FiRefreshCw className="animate-spin text-2xl text-blue-400" />
                  <span className="text-xs text-neutral-400 font-medium">Memuat foto asli...</span>
                </div>
              )}
              <img
                src={currentItem.url}
                alt={currentItem.name}
                decoding="async"
                onLoad={() => setIsImgLoading(false)}
                onError={() => setIsImgLoading(false)}
                className={`max-w-full max-h-full object-contain rounded-lg shadow-2xl transition-opacity duration-150 relative z-10 will-change-transform ${
                  isImgLoading ? 'opacity-0' : 'opacity-100'
                }`}
              />
            </div>
          )}
        </div>

        {currentIndex < mediaItems.length - 1 && (
          <button
            type="button"
            onClick={goToNext}
            className="absolute right-2 sm:right-6 z-20 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-black/60 hover:bg-black/90 active:bg-neutral-800 text-white border border-white/15 flex items-center justify-center transition-colors shadow-lg cursor-pointer"
            title="Selanjutnya"
          >
            <FiChevronRight className="text-xl sm:text-2xl" />
          </button>
        )}

        {showDeleteConfirm && (
          <div className="absolute inset-0 z-40 bg-black/80 flex items-center justify-center p-4">
            <div className="w-full max-w-sm rounded-2xl bg-neutral-900 border border-neutral-800 p-5 shadow-2xl">
              <h4 className="text-sm font-semibold text-white">Hapus File Ini?</h4>
              <p className="text-xs text-neutral-400 mt-1.5 break-all">
                Apakah Anda yakin ingin menghapus <strong className="text-white">{currentItem.name}</strong> dari laptop?
              </p>
              <div className="flex items-center justify-end gap-2 mt-4">
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(false)}
                  disabled={isDeleting}
                  className="px-3.5 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-xs font-semibold text-neutral-300 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={isDeleting}
                  className="px-4 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white shadow-md shadow-rose-600/20 cursor-pointer"
                >
                  {isDeleting ? 'Menghapus...' : 'Hapus'}
                </button>
              </div>
            </div>
          </div>
        )}

        {showInfo && (
          <div className="absolute top-3 right-3 sm:right-6 z-30 w-72 bg-neutral-900/95 border border-neutral-800 rounded-2xl p-4 shadow-2xl backdrop-blur-md animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-2 border-b border-neutral-800">
              <span className="text-xs font-semibold text-white">Detail File</span>
              <button
                type="button"
                onClick={() => setShowInfo(false)}
                className="text-neutral-400 hover:text-white cursor-pointer"
              >
                <FiX className="text-xs" />
              </button>
            </div>
            <div className="mt-3 space-y-2 text-xs">
              <div>
                <span className="text-[10px] text-neutral-400 uppercase tracking-wider block">Nama File</span>
                <p className="font-semibold text-white break-all">{currentItem.name}</p>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-neutral-400 flex items-center gap-1">
                  <FiHardDrive className="text-xs text-blue-400" />
                  <span>Ukuran</span>
                </span>
                <span className="font-semibold text-white">{currentItem.formattedSize}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-neutral-400">Format / Tipe</span>
                <span className="font-semibold text-white uppercase">{currentItem.extension || currentItem.mimeType}</span>
              </div>
              <div>
                <span className="text-neutral-400 flex items-center gap-1 mb-0.5">
                  <FiCalendar className="text-xs text-amber-400" />
                  <span>Terakhir Diubah</span>
                </span>
                <span className="text-neutral-300 font-medium">{currentItem.updatedAt}</span>
              </div>
              <div className="pt-1 text-[11px] text-neutral-400 font-mono break-all">
                {storageName} &rarr; {currentItem.path}
              </div>
            </div>
          </div>
        )}
      </div>

      {(mediaType === 'video' || mediaType === 'audio') && (
        <div className="px-4 py-2 sm:py-3 bg-neutral-900/95 border-t border-neutral-800 shrink-0 z-30 max-w-4xl mx-auto w-full">
          <div className="flex items-center gap-2.5">
            <span className="text-[11px] font-mono text-neutral-300 w-11 text-right">
              {formatTime(currentTime)}
            </span>

            <div className="flex-1 relative flex items-center">
              <input
                type="range"
                min={0}
                max={duration || 100}
                step={0.1}
                value={currentTime}
                onMouseDown={() => setIsScrubbing(true)}
                onTouchStart={() => setIsScrubbing(true)}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  setCurrentTime(val);
                }}
                onMouseUp={(e) => {
                  setIsScrubbing(false);
                  handleSeek(parseFloat((e.target as HTMLInputElement).value));
                }}
                onTouchEnd={(e) => {
                  setIsScrubbing(false);
                  handleSeek(parseFloat((e.target as HTMLInputElement).value));
                }}
                className="w-full h-1.5 sm:h-2 bg-neutral-700 rounded-lg appearance-none cursor-pointer accent-blue-500 hover:h-2.5 transition-all"
                style={{
                  background: `linear-gradient(to right, #3b82f6 ${progressPercent}%, #404040 ${progressPercent}%)`,
                }}
              />
            </div>

            <span className="text-[11px] font-mono text-neutral-400 w-11">
              {formatTime(duration)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 mt-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={cycleSpeed}
                className="px-2 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 active:bg-neutral-650 text-neutral-200 text-xs font-mono font-semibold transition-colors cursor-pointer"
                title="Kecepatan Pemutaran"
              >
                {playbackSpeed}x
              </button>

              <button
                type="button"
                onClick={toggleMute}
                className="w-8 h-8 rounded-lg bg-neutral-800 hover:bg-neutral-700 active:bg-neutral-650 text-neutral-200 flex items-center justify-center transition-colors cursor-pointer"
                title={isMuted ? 'Nyalakan Suara' : 'Bisukan'}
              >
                {isMuted ? <FiVolumeX /> : <FiVolume2 />}
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => skipSeconds(-10)}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-neutral-800 hover:bg-neutral-700 active:bg-neutral-650 text-neutral-200 flex items-center justify-center transition-colors cursor-pointer"
                title="Mundur 10 detik"
              >
                <FiRotateCcw className="text-sm" />
              </button>

              <button
                type="button"
                onClick={togglePlay}
                className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white flex items-center justify-center transition-colors shadow-lg shadow-blue-500/25 cursor-pointer"
                title={isPlaying ? 'Jeda' : 'Putar'}
              >
                {isPlaying ? <FiPause className="text-lg" /> : <FiPlay className="text-lg ml-0.5" />}
              </button>

              <button
                type="button"
                onClick={() => skipSeconds(10)}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-neutral-800 hover:bg-neutral-700 active:bg-neutral-650 text-neutral-200 flex items-center justify-center transition-colors cursor-pointer"
                title="Maju 10 detik"
              >
                <FiRotateCw className="text-sm" />
              </button>
            </div>

            <div>
              {mediaType === 'video' ? (
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  className="w-8 h-8 rounded-lg bg-neutral-800 hover:bg-neutral-700 active:bg-neutral-650 text-neutral-200 flex items-center justify-center transition-colors cursor-pointer"
                  title="Fullscreen"
                >
                  <FiMaximize />
                </button>
              ) : (
                <div className="w-8" />
              )}
            </div>
          </div>
        </div>
      )}

      <footer className="p-2 sm:p-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom,0px))] bg-neutral-950 border-t border-neutral-800/80 shrink-0 z-20">
        <div
          ref={thumbnailsContainerRef}
          className="flex items-center gap-2 overflow-x-auto no-scrollbar max-w-7xl mx-auto px-2 py-0.5"
        >
          {mediaItems.map((item, idx) => {
            const isActive = idx === currentIndex;
            const t = getMediaType(item);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectIndex(idx)}
                className={`relative w-12 h-12 sm:w-14 sm:h-14 rounded-xl overflow-hidden shrink-0 border-2 transition-all cursor-pointer bg-neutral-900 flex items-center justify-center ${
                  isActive
                    ? 'border-blue-500 ring-2 ring-blue-500/50 scale-105 shadow-md'
                    : 'border-transparent opacity-50 hover:opacity-90'
                }`}
                title={item.name}
              >
                {t === 'image' && (item.thumbnailUrl || item.url) ? (
                  <img
                    src={item.thumbnailUrl || item.url}
                    alt={item.name}
                    className="w-full h-full object-cover"
                    loading="lazy"
                    decoding="async"
                  />
                ) : t === 'video' ? (
                  <div className="flex flex-col items-center justify-center">
                    <FiVideo className="text-rose-400 text-sm" />
                    <span className="text-[8px] font-bold text-neutral-300 uppercase mt-0.5">MP4</span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center">
                    <FiMusic className="text-emerald-400 text-sm" />
                    <span className="text-[8px] font-bold text-neutral-300 uppercase mt-0.5">MP3</span>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </footer>
    </div>
  );
};
