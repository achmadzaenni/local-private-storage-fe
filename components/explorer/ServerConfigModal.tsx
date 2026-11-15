'use client';

import React, { useState } from 'react';
import {
  FiServer,
  FiX,
  FiCheck,
  FiRefreshCw,
  FiWifi,
  FiWifiOff,
  FiHelpCircle,
  FiKey,
} from 'react-icons/fi';
import { StorageApiService } from '@/services/storageApi';
import { ServerStatus } from '@/types/explorer';

interface ServerConfigModalProps {
  isOpen: boolean;
  currentUrl: string;
  serverStatus: ServerStatus;
  useDemoFallback: boolean;
  onClose: () => void;
  onSaveUrl: (url: string) => void;
  onToggleDemoFallback: (enabled: boolean) => void;
  onTestConnection: () => Promise<ServerStatus>;
}

export const ServerConfigModal: React.FC<ServerConfigModalProps> = ({
  isOpen,
  currentUrl,
  serverStatus,
  useDemoFallback,
  onClose,
  onSaveUrl,
  onToggleDemoFallback,
  onTestConnection,
}) => {
  const [urlInput, setUrlInput] = useState(currentUrl);
  const [otpInput, setOtpInput] = useState('');
  const [isTesting, setIsTesting] = useState(false);
  const [isPairing, setIsPairing] = useState(false);
  const [testResult, setTestResult] = useState<ServerStatus | null>(null);
  const [pairMessage, setPairMessage] = useState<string | null>(null);
  const [showGuide, setShowGuide] = useState(false);

  if (!isOpen) return null;

  const handleTest = async () => {
    StorageApiService.setServerUrl(urlInput);
    setIsTesting(true);
    setTestResult(null);
    try {
      const res = await onTestConnection();
      setTestResult(res);
    } finally {
      setIsTesting(false);
    }
  };

  const handlePairOtp = async () => {
    if (!otpInput.trim()) return;
    StorageApiService.setServerUrl(urlInput);
    setIsPairing(true);
    setPairMessage(null);
    try {
      const res = await StorageApiService.pairWithOtp(otpInput.trim());
      setPairMessage(res.message);
      if (res.success) {
        await onTestConnection();
      }
    } finally {
      setIsPairing(false);
    }
  };

  const handleSave = () => {
    onSaveUrl(urlInput);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4 touch-manipulation animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-neutral-900 border-t sm:border border-neutral-800 rounded-t-3xl sm:rounded-2xl p-5 shadow-2xl animate-in slide-in-from-bottom-8 sm:zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">
              <FiServer className="text-base" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-semibold text-white">
                Pengaturan Server & Sesi Aman
              </h3>
              <p className="text-[11px] text-neutral-400">
                Alamat IP laptop atau URL Cloudflare Tunnel
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-neutral-800 text-neutral-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <FiX />
          </button>
        </div>

        <div className="mt-4 space-y-3.5">
          <div>
            <label className="block text-[11px] font-medium text-neutral-300 mb-1.5">
              URL Server Laptop
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={urlInput}
                onChange={(e) => {
                  setUrlInput(e.target.value);
                  setTestResult(null);
                }}
                placeholder="http://192.168.1.15:5000 atau https://xxx.trycloudflare.com"
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-neutral-950 border border-neutral-700 text-white placeholder-neutral-500 text-xs font-mono focus:outline-none focus:border-blue-500"
              />
              <button
                type="button"
                onClick={handleTest}
                disabled={isTesting || !urlInput.trim()}
                className="px-3.5 py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 active:bg-neutral-650 text-neutral-200 text-xs font-semibold border border-neutral-700 flex items-center gap-1.5 shrink-0 transition-colors disabled:opacity-50 cursor-pointer touch-manipulation"
              >
                <FiRefreshCw className={`text-xs ${isTesting ? 'animate-spin' : ''}`} />
                <span>Tes</span>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-neutral-300 mb-1.5">
              Kode OTP / Pairing Laptop
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-neutral-400">
                  <FiKey className="text-xs" />
                </div>
                <input
                  type="text"
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value.toUpperCase())}
                  placeholder="Kode dari terminal laptop"
                  maxLength={10}
                  className="w-full pl-8 pr-3 py-2.5 rounded-xl bg-neutral-950 border border-neutral-700 text-white placeholder-neutral-500 text-xs font-mono tracking-widest uppercase focus:outline-none focus:border-blue-500"
                />
              </div>
              <button
                type="button"
                onClick={handlePairOtp}
                disabled={isPairing || !otpInput.trim()}
                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer touch-manipulation shadow-sm shadow-emerald-500/20"
              >
                {isPairing ? 'Menghubungkan...' : 'Pasangkan'}
              </button>
            </div>
            {pairMessage && (
              <p className="text-[11px] text-emerald-400 mt-1 font-medium">{pairMessage}</p>
            )}
          </div>

          {(testResult || serverStatus) && (
            <div
              className={`p-3 rounded-xl border flex items-center gap-2.5 text-xs ${
                (testResult || serverStatus) === 'connected'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : (testResult || serverStatus) === 'unauthorized'
                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
              }`}
            >
              {(testResult || serverStatus) === 'connected' ? (
                <>
                  <FiWifi className="text-base text-emerald-400 shrink-0" />
                  <span>Server Laptop <strong>Tersambung & Terotentikasi</strong>!</span>
                </>
              ) : (testResult || serverStatus) === 'unauthorized' ? (
                <>
                  <FiKey className="text-base text-amber-400 shrink-0" />
                  <span>Server terdeteksi, tetapi memerlukan <strong>Kode OTP</strong> di atas.</span>
                </>
              ) : (
                <>
                  <FiWifiOff className="text-base text-rose-400 shrink-0" />
                  <span>Server laptop <strong>Tidak Tersambung</strong>. Cek apakah server menyala.</span>
                </>
              )}
            </div>
          )}

          <div className="p-3 rounded-xl bg-neutral-800/40 border border-neutral-700/50 flex items-center justify-between gap-3">
            <div>
              <span className="block text-xs font-medium text-neutral-200">
                Mode Demo Otomatis
              </span>
              <span className="block text-[11px] text-neutral-400 leading-tight mt-0.5">
                Tampilkan file simulasi jika server laptop belum dinyalakan
              </span>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={useDemoFallback}
                onChange={(e) => onToggleDemoFallback(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-10 h-6 bg-neutral-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>

          <div>
            <button
              type="button"
              onClick={() => setShowGuide(!showGuide)}
              className="flex items-center gap-1.5 text-xs text-blue-400 hover:text-blue-300 font-medium cursor-pointer"
            >
              <FiHelpCircle className="text-xs" />
              <span>{showGuide ? 'Sembunyikan panduan koneksi' : 'Cara akses dari luar via Data Seluler (4G/5G)?'}</span>
            </button>

            {showGuide && (
              <div className="mt-2 p-3 rounded-xl bg-neutral-950 border border-neutral-800 text-[11px] text-neutral-400 space-y-1.5 leading-relaxed">
                <p className="text-neutral-200 font-semibold">Akses dari Mana Saja Tanpa WiFi:</p>
                <p>1. Jalankan Cloudflare Tunnel gratis di laptop:</p>
                <code className="block bg-neutral-900 p-2 rounded text-emerald-400 font-mono text-[10px]">
                  cloudflared tunnel --url http://localhost:5000
                </code>
                <p>2. Salin URL HTTPS yang muncul ke input URL di atas.</p>
                <p>3. Masukkan Kode OTP dari terminal laptop untuk sesi aman.</p>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 mt-5 pt-3 border-t border-neutral-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 active:bg-neutral-650 text-neutral-300 text-xs font-semibold transition-colors cursor-pointer"
          >
            Tutup
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white text-xs font-semibold transition-colors cursor-pointer shadow-md shadow-blue-500/20"
          >
            <FiCheck className="text-xs" />
            <span>Simpan</span>
          </button>
        </div>
      </div>
    </div>
  );
};
