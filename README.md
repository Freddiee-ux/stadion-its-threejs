# Stadion ITS

Jalankan npm start dari folder proyek, lalu buka http://127.0.0.1:8000/.
Tombol **Jelajahi Stadion** pada katalog membuka halaman stadium.html.

## Kontrol

- **WASD** berjalan, **Shift** berlari, dan **mouse** melihat sekeliling.
- **Esc** menjeda, **M** membuka tampak atas, dan **R** mengulang dari titik awal.
- Tersedia titik awal depan tribun, lapangan, dan pintu belakang.
- Pada layar sentuh, seret pemandangan dan gunakan tombol arah untuk berjalan.

## Aset

Enam kelompok GLB berasal dari model Blender Stadion ITS: tribun, lapangan
102 × 70 m, lintasan, dua gawang, dua bangku cadangan, dan tanah dasar stadion.
Material dan tekstur sudah tertanam pada masing-masing GLB. Semua kelompok memakai
koordinat yang sama agar bisa langsung disusun tanpa transform tambahan.
Daftar aset di src/registry.js dipakai oleh katalog, viewer aset, dan simulasi.

Pemeriksaan aset: node tools/check-field.mjs dan node tools/check-progress.mjs.
