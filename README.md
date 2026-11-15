# StorageUp - Local Gallery & File Explorer

Aplikasi penjelajah file, galeri foto, dan pemutar multimedia mobile-first yang menghubungkan perangkat mobile (HP Android/tablet) secara langsung ke penyimpanan laptop (Drive C:, D:, USB eksternal, dan folder media) tanpa memerlukan database eksternal.

---

## Fitur Utama

- **Navigasi Storage Dinamis**: Mendeteksi seluruh drive Windows (C:, D:, flashdisk/HDD eksternal, kartu SD) serta folder media pengguna (Pictures, Videos, Music, Downloads, Desktop) secara otomatis tanpa *hardcoding*.
- **Tempat Sampah (Trash / Recycle Bin)**:
  - File yang dihapus masuk ke Tempat Sampah dan tidak langsung hilang permanen.
  - Masa simpan dapat diatur (7 hari, 14 hari, 30 hari, atau 60 hari).
  - Dilengkapi indikator sisa waktu simpan (misal: *Sisa 29 hari*, *Sisa 5 jam*).
  - Mendukung pemulihan (*restore*) kembali ke folder asal atau penghapusan permanen.
- **Salin & Pindahkan Lintas Storage (Cross-Storage Copy & Move)**:
  - Memindahkan atau menyalin file dari satu storage ke storage lain (misal: dari Folder Pictures ke Flashdisk USB atau Drive D).
  - Tampilan modal responsif yang ramah layar sentuh dan tidak melebar di perangkat mobile.
- **Unggah Foto/Media Langsung dari HP**:
  - Tombol **Unggah** untuk mengunggah foto atau video langsung dari kamera/galeri HP ke folder aktif di laptop.
- **Pencarian Cepat Real-Time**:
  - Pencarian file dan folder di menu utama (*Action Bar*).
  - Pencarian pada modal pemilihan storage/drive.
  - Pencarian folder tujuan saat memindahkan atau menyalin data.
- **Pemutar Video (MP4) & Musik (MP3)**:
  - Dilengkapi *timeline scrubber slider* interaktif untuk melompat ke detik yang diinginkan.
  - Tombol lewati 10 detik (`-10s` / `+10s`), pengatur kecepatan putar (`0.75x`, `1x`, `1.25x`, `1.5x`, `2x`), tombol mute, dan mode layar penuh.
  - Mendukung HTTP 206 Partial Content (*streaming chunk*) untuk video berukuran besar.
- **Preview Foto Halus (Anti-Lag)**:
  - Menggunakan *background preloading* (memuat gambar sebelum dan sesudah secara paralel di memori browser).
  - Gestur geser (*swipe*) sentuhan yang mulus dan tombol hapus langsung di mode layar penuh.
- **Sistem Sesi Aman (OTP Pairing)**:
  - Akses publik aman tanpa perlu register/login atau database.
  - Kode OTP 6 digit tercetak di terminal laptop dan tersimpan otomatis (*persistent*), sehingga cukup dipasangkan sekali.

---

## Prasyarat Sistem

1. **Python 3.10** (untuk server backend laptop)
2. **Node.js 18+ & npm** (untuk frontend Next.js)
3. **Cloudflared** *(opsional)* untuk akses jarak jauh di luar jaringan WiFi lokal

---

## Panduan Menjalankan

### Langkah 1: Jalankan Server Backend Laptop (Python)

1. Buka terminal atau Command Prompt di direktori project:
   ```bash
   pip install fastapi uvicorn python-multipart
   ```
2. Jalankan server backend:
   ```bash
   python server_laptop_example.py
   ```
3. Terminal akan menampilkan informasi server dan **Kode OTP Pairing**:
   ```text
   ====================================================================
   🚀 SERVER GALERI & MEDIA LAPTOP LOKAL (SECURE SESSION)
   ====================================================================
   📡 Status Server    : AKTIF
   💻 Alamat IP WiFi   : http://127.0.0.1:5000
   🏠 Akses Lokal      : http://localhost:5000
   ====================================================================
   🔑 KODE OTP / PAIRING : [ XXXXXX ]
   ====================================================================
   ```

### Langkah 2: Jalankan Frontend (Next.js)

1. Buka terminal baru di folder yang sama:
   ```bash
   npm install
   npm run dev
   ```
2. Frontend berjalan di: `http://localhost:3000`

---

## Akses Jarak Jauh via Data Seluler (Mobile Data / Luar Rumah)

Agar aplikasi dapat diakses dari HP menggunakan paket data (di luar WiFi rumah), gunakan Cloudflare Tunnel gratis:

### Cara Praktis (Cukup 1 URL Cloudflare)

1. Di terminal laptop, jalankan:
   ```bash
   cloudflared tunnel --url http://localhost:3000
   ```
2. Cloudflare akan memberikan URL publik HTTPS gratis (contoh: `https://galeri-laptop.trycloudflare.com`).
3. Buka URL tersebut di browser HP Anda.
4. Pada tampilan web di HP:
   - Klik indikator koneksi atau menu **Pengaturan Server & Sesi Aman**.
   - Masukkan 6 karakter **Kode OTP** yang tampil di terminal laptop.
   - Klik **Pasangkan**.
5. Server otomatis terhubung dan file laptop Anda dapat diakses dari mana saja.

---

## Build ke Aplikasi Android (Capacitor JS)

Aplikasi ini sudah dioptimalkan untuk mobile dan dapat dikonversi menjadi file APK Android:

1. Buat production build Next.js:
   ```bash
   npm run build
   ```
2. Inisialisasi Capacitor (jika belum ada):
   ```bash
   npm install @capacitor/core @capacitor/cli @capacitor/android
   npx cap init
   ```
3. Tambahkan platform Android:
   ```bash
   npx cap add android
   npx cap sync
   ```
4. Buka project di Android Studio untuk menjalankan di HP atau mengekspor file APK:
   ```bash
   npx cap open android
   ```

---

## Struktur Folder Utama

```text
├── app/
│   ├── layout.tsx                # Root layout Next.js
│   └── page.tsx                  # Halaman utama aplikasi
├── components/explorer/
│   ├── ActionBar.tsx             # Menu aksi (Cari, Unggah, Folder, Pindah, Salin, Hapus)
│   ├── BreadcrumbNav.tsx         # Navigasi rekam jejak folder
│   ├── CreateFolderModal.tsx     # Dialog pembuatan folder baru
│   ├── DeleteConfirmModal.tsx    # Dialog konfirmasi hapus ke Tempat Sampah
│   ├── DisconnectedBanner.tsx    # Banner status koneksi server terputus
│   ├── FileDetailModal.tsx       # Modal informasi lengkap file
│   ├── FileGrid.tsx              # Tampilan galeri kisi (grid view)
│   ├── FileList.tsx              # Tampilan daftar (list view)
│   ├── HeaderBar.tsx             # Header atas (storage aktif, trash, status server)
│   ├── MediaPlayerModal.tsx      # Pemutar MP4, MP3 (scrubber bar) & preview foto
│   ├── MoveFilesModal.tsx        # Modal pindah & salin file lintas storage
│   ├── ServerConfigModal.tsx     # Pengaturan URL server & pairing OTP
│   ├── StorageSelectorModal.tsx  # Pemilih drive/storage laptop dengan pencarian
│   └── TrashModal.tsx            # Pengelola Tempat Sampah & masa simpan
├── services/
│   └── storageApi.ts             # Service API klien dengan caching dan token sesi
├── types/
│   └── explorer.ts               # Definisi tipe TypeScript
├── next.config.ts                # Konfigurasi Next.js (allowedDevOrigins & rewrites)
├── server_laptop_example.py      # Server backend FastAPI laptop lokal
└── README.md                     # Panduan penggunaan proyek
```
