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
- **Sistem Sesi Aman Dinamis (OTP Pairing)**:
  - Akses publik aman tanpa perlu register/login atau database.
  - Setiap kali server Python dinyalakan kembali, sistem secara otomatis menghasilkan kode OTP baru yang acak dan segar demi keamanan maksimal.
  - Tersedia tombol **Quick Connect 1-Klik**: Cukup salin tautan instan dari terminal (format `URL#OTP`) dan tempel di aplikasi untuk otomatis menghubungkan dan memvalidasi dalam 1 kali klik.
  - Tombol regenerasi OTP langsung dari UI tanpa perlu membuka ulang terminal laptop.
- **Rendering Cepat & Thumbnail Terkompresi (Pillow WebP)**:
  - Pembuatan thumbnail otomatis berbasis Pillow yang di-cache di folder `.thumb_cache`.
  - Mengurangi ukuran beban foto kamera dari 10-25 MB menjadi ~15 KB WebP saat tampil di grid, memangkas penggunaan bandwidth hingga 99.9% dan melipatgandakan kecepatan muat.
  - Optimasi CSS `content-visibility: auto`, pemuatan bertahap (*chunked pagination*), dan `decoding="async"` untuk pengalaman *scrolling* dan *swiping* yang halus di HP.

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

## Akses Jarak Jauh via Data Seluler & Solusi Aplikasi HP (Capacitor JS)

Ketika aplikasi dikonversi menjadi aplikasi Android (.apk) via Capacitor JS, frontend web sudah terinstal langsung di dalam HP Anda. Untuk menyambungkan ke laptop dari data seluler tanpa WiFi lokal, ada 2 opsi:

### Solusi 1: Quick Connect 1-Klik (Menggunakan Quick Tunnel Sementara)
1. Di terminal laptop, jalankan:
   ```bash
   cloudflared tunnel --url http://localhost:5000
   ```
2. Terminal laptop akan menampilkan format Quick Connect instan:
   ```text
   https://arrange-outcomes-howto-sides.trycloudflare.com#B7E209
   ```
3. Di aplikasi HP, buka menu pengaturan server, tempelkan tautan tersebut pada kolom **Quick Connect 1-Klik**, lalu klik **Sambungkan**. URL dan OTP otomatis terisi dan terhubung seketika.

### Solusi 2: Cloudflare Named Tunnel (Rekomendasi Terbaik: Domain Permanen)
Jika Anda tidak ingin mengganti URL setiap kali di aplikasi HP:
1. Hubungkan domain pribadi gratis (atau subdomain Cloudflare Zero Trust) menggunakan Cloudflare Named Tunnel:
   ```bash
   cloudflared tunnel create storage-laptop
   cloudflared tunnel route dns storage-laptop storage.domainanda.com
   cloudflared tunnel run --url http://localhost:5000 storage-laptop
   ```
2. Di aplikasi HP / Capacitor APK, simpan URL permanen tersebut sekali saja (misal: `https://storage.domainanda.com`).
3. Anda tidak perlu pernah mengubah URL lagi di APK! Setiap kali menyalakan laptop, Anda hanya perlu memasukkan 6 karakter kode OTP baru yang tertera di terminal laptop.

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
