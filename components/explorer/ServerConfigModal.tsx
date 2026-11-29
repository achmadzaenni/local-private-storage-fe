'use client';

import React, { useState, useEffect } from 'react';
import {
  FiServer,
  FiX,
  FiCheck,
  FiRefreshCw,
  FiWifi,
  FiWifiOff,
  FiHelpCircle,
  FiKey,
  FiZap,
  FiSmartphone,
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
  const [quickInput, setQuickInput] = useState('');
  const [urlInput, setUrlInput] = useState(currentUrl);
  const [otpInput, setOtpInput] = useState('');
  const [isTesting, setIsTesting] = useState(false);
  const [isPairing, setIsPairing] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [testResult, setTestResult] = useState<ServerStatus | null>(null);
  const [pairMessage, setPairMessage] = useState<string | null>(null);
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const activeUrl = currentUrl || StorageApiService.getServerUrl();
      const activeOtp = StorageApiService.getPairedOtp();
      setUrlInput(activeUrl);
      setOtpInput(activeOtp);
      setQuickInput(activeUrl && activeOtp ? `${activeUrl}#${activeOtp}` : '');
      setPairMessage(null);
      setTestResult(null);
    }
  }, [isOpen, currentUrl]);

  if (!isOpen) return null;

  const handleQuickConnect = async () => {
    if (!quickInput.trim()) return;
    const parsed = StorageApiService.parsePairingString(quickInput.trim());
    if (parsed) {
      setUrlInput(parsed.url);
      setOtpInput(parsed.otp);
      StorageApiService.setServerUrl(parsed.url);
      setIsPairing(true);
      setPairMessage(null);
      try {
        const res = await StorageApiService.pairWithOtp(parsed.otp);
        setPairMessage(res.message);
        if (res.success) {
          onSaveUrl(parsed.url);
          await onTestConnection();
        }
      } finally {
        setIsPairing(false);
      }
    } else {
      StorageApiService.setServerUrl(quickInput.trim());
      setUrlInput(quickInput.trim());
      await handleTest();
    }
  };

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
        onSaveUrl(urlInput);
        await onTestConnection();
      }
    } finally {
      setIsPairing(false);
    }
  };

  const handleRegenerateOtp = async () => {
    setIsRegenerating(true);
    setPairMessage(null);
    try {
      const res = await StorageApiService.regenerateOtp();
      if (res.success && res.otp) {
        setOtpInput(res.otp);
        setPairMessage(`OTP Baru: ${res.otp}`);
        setQuickInput(`${urlInput}#${res.otp}`);
        await onTestConnection();
      } else {
        setPairMessage(res.message);
      }
    } finally {
      setIsRegenerating(false);
    }
  };

  const handleDisconnect = async () => {
    StorageApiService.disconnect();
    setOtpInput('');
    setQuickInput('');
    setPairMessage('Sambungan server berhasil diputuskan');
    await onTestConnection();
  };

  const handleSave = () => {
    onSaveUrl(urlInput);
    if (otpInput.trim()) {
      StorageApiService.setPairedOtp(otpInput.trim());
    }
    onClose();
  };

  const isConnected = (testResult || serverStatus) === 'connected';
  const hasToken = Boolean(StorageApiService.getSessionToken());

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4 touch-manipulation animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-neutral-900 border-t sm:border border-neutral-800 rounded-t-3xl sm:rounded-2xl p-5 shadow-2xl animate-in slide-in-from-bottom-8 sm:zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto no-scrollbar pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">
              <FiServer className="text-base" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-semibold text-white">
                Pengaturan Server & Koneksi Laptop
              </h3>
              <p className="text-[11px] text-neutral-400">
                Akses lokal WiFi atau Cloudflare Tunnel untuk Mobile App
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
          <div className="p-3 rounded-2xl bg-gradient-to-r from-blue-950/40 via-neutral-900 to-indigo-950/40 border border-blue-500/30">
            <div className="flex items-center gap-1.5 mb-1.5">
              <FiZap className="text-blue-400 text-xs shrink-0" />
              <label className="text-[11px] font-semibold text-blue-200">
                Quick Connect 1-Klik (URL # OTP)
              </label>
            </div>
            <p className="text-[10px] text-neutral-400 mb-2 leading-relaxed">
              Salin tautan instan dari terminal laptop (contoh: <code className="text-blue-300 font-mono">https://...trycloudflare.com#A1B2C3</code>) lalu klik Sambungkan:
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                value={quickInput}
                onChange={(e) => {
                  setQuickInput(e.target.value);
                  const p = StorageApiService.parsePairingString(e.target.value);
                  if (p) {
                    setUrlInput(p.url);
                    setOtpInput(p.otp);
                  }
                }}
                placeholder="https://xxx.trycloudflare.com#A1B2C3"
                className="flex-1 px-3 py-2 rounded-xl bg-neutral-950 border border-neutral-700 text-white placeholder-neutral-500 text-xs font-mono focus:outline-none focus:border-blue-500"
              />
              <button
                type="button"
                onClick={handleQuickConnect}
                disabled={isPairing || !quickInput.trim()}
                className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white text-xs font-semibold shrink-0 transition-colors disabled:opacity-50 cursor-pointer shadow-md shadow-blue-500/20"
              >
                {isPairing ? 'Menghubungkan...' : 'Sambungkan'}
              </button>
            </div>
          </div>

          {/* <div>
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
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-[11px] font-medium text-neutral-300">
                Kode OTP Sesi Laptop (Berganti Setiap Server Dimulai)
              </label>
              {hasToken && (
                <span className="text-[10px] text-emerald-400 font-semibold flex items-center gap-1">
                  <FiCheck className="text-[10px]" />
                  <span>Sesi Aktif</span>
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-neutral-400">
                  <FiKey className="text-xs" />
                </div>
                <input
                  type="text"
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value.toUpperCase())}
                  placeholder="Kode dari terminal"
                  maxLength={10}
                  className="w-full pl-8 pr-3 py-2.5 rounded-xl bg-neutral-950 border border-neutral-700 text-white placeholder-neutral-500 text-xs font-mono tracking-widest uppercase focus:outline-none focus:border-blue-500"
                />
              </div>
              <button
                type="button"
                onClick={handlePairOtp}
                disabled={isPairing || !otpInput.trim()}
                className="px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer touch-manipulation shadow-sm shadow-emerald-500/20"
              >
                {isPairing ? 'Memasangkan...' : 'Pasangkan'}
              </button>
              {isConnected && (
                <button
                  type="button"
                  onClick={handleRegenerateOtp}
                  disabled={isRegenerating}
                  className="px-3 py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-medium border border-neutral-700 transition-colors cursor-pointer shrink-0"
                  title="Generate kode OTP baru di server"
                >
                  <FiRefreshCw className={`text-xs ${isRegenerating ? 'animate-spin' : ''}`} />
                </button>
              )}
            </div>
            {pairMessage && (
              <p className="text-[11px] text-emerald-400 mt-1.5 font-medium">{pairMessage}</p>
            )}
          </div> */}

          {(testResult || serverStatus) && (
            <div
              className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs ${isConnected
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : (testResult || serverStatus) === 'unauthorized'
                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {isConnected ? (
                  <>
                    <FiWifi className="text-base text-emerald-400 shrink-0" />
                    <span className="truncate">
                      Server Laptop <strong>Tersambung & Terotentikasi</strong>
                      {otpInput ? ` (OTP: ${otpInput})` : ''}
                    </span>
                  </>
                ) : (testResult || serverStatus) === 'unauthorized' ? (
                  <>
                    <FiKey className="text-base text-amber-400 shrink-0" />
                    <span>Server terdeteksi, masukkan <strong>Kode OTP</strong> di atas.</span>
                  </>
                ) : (
                  <>
                    <FiWifiOff className="text-base text-rose-400 shrink-0" />
                    <span>Server laptop <strong>Tidak Tersambung</strong>. Cek apakah server menyala.</span>
                  </>
                )}
              </div>

              {hasToken && (
                <button
                  type="button"
                  onClick={handleDisconnect}
                  className="px-2.5 py-1.5 rounded-lg bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/30 text-[11px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 self-start sm:self-auto"
                >
                  <FiWifiOff className="text-xs" />
                  <span>Putuskan</span>
                </button>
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
              <FiSmartphone className="text-xs" />
              <span>{showGuide ? 'Sembunyikan panduan Capacitor & Cloudflare' : 'Solusi untuk Aplikasi HP (Capacitor JS) & Cloudflare'}</span>
            </button>

            {showGuide && (
              <div className="mt-2.5 p-3 rounded-xl bg-neutral-950 border border-neutral-800 text-[11px] text-neutral-400 space-y-2 leading-relaxed">
                <div>
                  <p className="text-white font-semibold">1. Cara Cepat: Quick Connect (1-Klik)</p>
                  <p className="mt-0.5">
                    Saat Anda menyalakan Python di laptop, terminal menampilkan tautan instan:
                  </p>
                  <code className="block bg-neutral-900 p-2 rounded text-emerald-400 font-mono text-[10px] mt-1 break-all">
                    https://arrange-xxx.trycloudflare.com#B7E209
                  </code>
                  <p className="mt-0.5">
                    Salin seluruh tautan tersebut dan tempel di kotak Quick Connect aplikasi HP.
                  </p>
                </div>

                <div className="pt-1.5 border-t border-neutral-800">
                  <p className="text-white font-semibold">2. Cara Permanen: Cloudflare Named Tunnel (Rekomendasi App)</p>
                  <p className="mt-0.5">
                    Agar tidak perlu mengganti URL di APK, pasang Cloudflare Named Tunnel gratis dengan domain Anda (misal: <code className="text-blue-300 font-mono">https://storage.domainanda.com</code>). URL di aplikasi HP akan tetap selamanya, dan Anda hanya memasukkan OTP baru setiap kali laptop dinyalakan.
                  </p>
                </div>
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
