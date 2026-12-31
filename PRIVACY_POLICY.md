# Kebijakan Privasi — SmartFill (Input Bidang Terdampak)

**Terakhir diperbarui:** 7 Desember 2026

Ekstensi **SmartFill - Input Bidang Terdampak** dirancang sebagai alat bantu produktivitas untuk pengisian formulir kerja pada `https://aplikasi.atrbpn.go.id/*`. Kebijakan privasi ini menjelaskan data apa yang diakses dan bagaimana data tersebut digunakan.

## 1. Data yang Diproses
Ekstensi ini **tidak** mengumpulkan, menjual, melacak, atau mengirimkan data pribadi, kredensial login, maupun riwayat penjelajahan (*browsing history*) ke pihak ketiga atau server pengembang.

Data berikut disimpan secara lokal di perangkat pengguna menggunakan `chrome.storage.local`:
- Masukan pengguna sementara (kode wilayah, daftar NIB/Nomor Hak, pilihan tab, dan pengaturan pembuatan berkas).
- Riwayat log proses entri lokal (*Riwayat Entri* & *Riwayat Nomor Berkas*) yang dapat dihapus kapan saja oleh pengguna.
- Salinan cache daftar kode desa/kelurahan dan status kontrol layanan jarak jauh.

## 2. Koneksi Eksternal (Read-Only)
Ekstensi hanya terhubung ke layanan database Supabase (`https://*.supabase.co/*`) dan Google Spreadsheets publik (`https://docs.google.com/*`, `https://*.googleusercontent.com/*`) secara *read-only* untuk:
- Mengambil daftar kode wilayah dan nama desa/kelurahan.
- Memeriksa status ketersediaan ekstensi serta menampilkan pengumuman resmi dari pengelola ekstensi.

## 3. Penggunaan Izin (*Permissions*)
- **`storage`**: Menyimpan preferensi pengguna, cache wilayah offline, dan riwayat entri secara lokal.
- **`activeTab` & `scripting`**: Menjalankan skrip pengisian formulir hanya pada tab kerja aktif di `https://aplikasi.atrbpn.go.id/*` saat dipicu pengguna.
- **`alarms` & `notifications`**: Menjalankan pemeriksaan status berkala dan menampilkan notifikasi pengumuman pemeliharaan atau pembaruan ekstensi.

## 4. Kontak Pengembang
Untuk pertanyaan atau dukungan terkait ekstensi ini, hubungi pembuat melalui Instagram `@yasir_v2.7` atau melalui repositori GitHub resmi proyek ini.
