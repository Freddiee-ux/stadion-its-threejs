# Stadion ITS 3D

Stadion ITS 3D adalah aplikasi web grafika komputer untuk menjelajahi rekonstruksi Stadion ITS. Pengguna dapat berjalan di sekitar stadion, melihatnya dari atas, mengikuti tur terpandu, mengubah pencahayaan, serta berinteraksi dengan pintu dan bola. Proyek ini dibuat untuk Final Project Grafika Komputer 2026.

Aplikasi memiliki tiga halaman:

- **Katalog aset** (`index.html`) menampilkan objek dan kategori aset proyek.
- **Asset viewer** (`viewer.html`) menampilkan satu aset 3D untuk diperiksa.
- **Simulasi stadion** (`stadium.html`) menyatukan model, lingkungan, pencahayaan, kamera, dan interaksi.

## Menjalankan proyek

### Persyaratan

- Node.js dan npm.
- Browser modern yang mendukung WebGL dan JavaScript ES modules.
- Koneksi internet untuk instalasi dependensi. Perintah `npm start` memakai `npx http-server`; jika server tersebut belum tersedia, `npx` mungkin perlu mengunduhnya.

### Langkah-langkah

1. Buka terminal di folder proyek yang berisi `package.json`.
2. Pasang dependensi:

   ```bash
   npm install
   ```

3. Jalankan server lokal:

   ```bash
   npm start
   ```

4. Buka **http://127.0.0.1:8000/**. Pilih **Jelajahi Stadion** untuk membuka simulasi atau pilih aset untuk membukanya di viewer.
5. Hentikan server dengan `Ctrl+C` di terminal.

Gunakan server HTTP, bukan membuka file HTML secara langsung, agar modul JavaScript dan aset GLB dapat dimuat. Jika port 8000 sudah digunakan, jalankan server alternatif pada port lain, misalnya `python -m http.server 8017`, lalu buka `http://127.0.0.1:8017/`.

## Cara menggunakan aplikasi

### Katalog dan asset viewer

Katalog menyediakan kategori, detail, dan akses ke viewer. Registry saat ini berisi **13 entri**: enam kelompok GLB dan tujuh aset prosedural.

Di viewer, gunakan mouse untuk mengorbit dan memperbesar objek. Panel menyediakan pilihan aset, **Wireframe**, **Putar otomatis**, **Grid**, dan unduh GLB. Informasi aset menampilkan sumber, ukuran bounding box, jumlah mesh, material, dan segitiga.

### Simulasi stadion

Tunggu hingga model selesai dimuat. Pilih titik awal **Depan tribun**, **Tribun tengah**, **Lapangan**, atau **Pintu belakang**, lalu tekan **Mulai berjalan**. Tombol di bagian atas menyediakan mode **Jalan kaki**, **Tampak atas**, **Tur**, dan **Cahaya**.

| Kontrol | Fungsi |
| --- | --- |
| `W`, `A`, `S`, `D` | Berjalan maju, kiri, mundur, dan kanan |
| Mouse | Mengubah arah pandang pada mode berjalan |
| `Shift` | Berlari sambil bergerak |
| `Q` / `E` atau panah kiri / kanan | Memutar pandangan saat berjalan |
| Panah atas / bawah | Bergerak maju / mundur saat berjalan |
| `F` | Membuka atau menutup pintu terdekat, atau menendang bola ketika berada dalam jangkauan |
| `M` | Membuka tampak atas |
| `T` | Membuka tur terpandu |
| Panah kiri / kanan pada mode tur | Berpindah titik tur |
| `L` | Membuka atau menutup panel cahaya |
| `R` | Kembali ke titik awal yang dipilih |
| `Esc` | Melepas kendali mouse dan menjeda mode berjalan |

Pada perangkat dengan layar sentuh, tombol arah tersedia untuk berjalan dan pemandangan dapat diseret untuk mengubah arah pandang. Pada mode tampak atas, gunakan OrbitControls untuk memutar dan memperbesar tampilan. Denah kecil menunjukkan posisi pemain.

### Tur dan pencahayaan

Tur terpandu memiliki tiga titik: **Tribun Utama**, **Gawang Utama**, dan **Tribun Pemain (Dugout)**. Gunakan panah atau penanda titik untuk berpindah. Opsi **Putar otomatis** melanjutkan tur setelah jeda di setiap titik.

Panel **Cahaya** menyediakan preset Pagi, Siang, Sore, Senja, dan Malam; slider waktu dan intensitas; siklus siang–malam otomatis; pilihan lampu sorot otomatis/selalu nyala/mati; dan sakelar bayangan.

## Fitur dan teknik grafika

- **Model 3D:** enam kelompok aset Blender dimuat sebagai GLB dengan koordinat bersama: tribun, lapangan, lintasan, gawang, dugout, dan tanah. Ukuran lapangan pada model adalah **102 × 70 m** sebagai acuan pemodelan.
- **Lingkungan prosedural:** pohon, semak, paving, pagar, gerbang belakang, podium, bendera, tempat sampah, gawang latihan, dan bola dibuat melalui kode. Pohon menggunakan `InstancedMesh` untuk memakai ulang geometri dan material.
- **Kamera dan tabrakan:** mode berjalan memakai kamera perspektif, `Capsule`, dan `Octree`. Sistem *step-climbing* mencoba membantu pemain melewati anak tangga hingga 0,30 m. Mode tampak atas dan tur memakai kamera perspektif dengan `OrbitControls`.
- **Interaksi:** tombol `F` mengubah keadaan pintu terdekat atau menendang bola. Bola dapat terdorong saat didekati, melambat, berputar, dan memantul di batas lapangan. Ini adalah fisika sederhana untuk interaksi proyek.
- **Pencahayaan:** `DirectionalLight`, `HemisphereLight`, lampu sorot, dan lampu titik dipadukan dengan shadow map dan `PCFSoftShadowMap`. Waktu virtual mengubah arah cahaya, langit, kabut, dan intensitas lampu.
- **Material dan tekstur:** GLB membawa material dan tekstur; beberapa tekstur dibuat secara prosedural dengan Canvas 2D. Material menggunakan pengaturan seperti roughness dan metalness, didukung environment map dan ACES Filmic tone mapping.
- **Shader:** shader kustom digunakan untuk awan billboard dan animasi kain bendera Indonesia.

## Teknologi

- **Three.js** (`^0.170.0`) adalah dependensi utama untuk scene, geometri, material, cahaya, kamera, dan rendering WebGL.
- Add-on Three.js meliputi `GLTFLoader`, `GLTFExporter`, `OrbitControls`, `Octree`, `Capsule`, `Sky`, dan `RoomEnvironment`.
- **lil-gui**, yang disertakan dalam add-on Three.js, digunakan untuk panel asset viewer.
- **Blender** digunakan untuk membuat model; **GLSL** digunakan untuk shader kustom.

## Struktur proyek

```text
├── index.html                 # Katalog aset
├── viewer.html                # Halaman inspeksi aset 3D
├── stadium.html               # Halaman simulasi stadion
├── models/                    # Enam kelompok aset GLB dan laporan ekspor
├── thumbs/                    # Gambar pratinjau katalog
├── src/
│   ├── registry.js            # Definisi aset katalog dan pemuat GLB
│   ├── viewer.js              # Viewer, informasi geometri, ekspor GLB
│   ├── stadium-main.js        # Scene utama, kamera, input, tabrakan
│   ├── assets/                # Integrasi stadion dan aset katalog
│   ├── features/              # Tur dan interaksi pintu/bola
│   ├── scene/                 # Pencahayaan dan lingkungan prosedural
│   └── lib/                   # Utilitas dan tekstur
└── tools/                     # Skrip pemeriksaan dan alat bantu aset
```

## Pemecahan masalah

- **Model tidak muncul:** pastikan `npm install` selesai, server berjalan dari folder proyek, serta direktori `models/` dan `node_modules/three/` tersedia. Periksa konsol browser untuk pesan kesalahan.
- **Port 8000 sudah digunakan:** gunakan port lain dengan server HTTP lokal seperti contoh di atas.
- **Mouse tidak mengendalikan kamera:** tekan **Mulai berjalan** atau pilih **Jalan kaki**, lalu klik area simulasi. Tekan `Esc` untuk melepaskan kendali.
- **Aplikasi terasa lambat:** coba matikan bayangan melalui panel Cahaya dan tutup aplikasi lain. Performa bergantung pada perangkat dan browser.
- **Skrip pemeriksaan aset gagal:** `tools/check-progress.mjs` dan `tools/check-field.mjs` masih mengharapkan registry enam aset lama, sedangkan registry sekarang berisi 13 entri. Kegagalan pemeriksaan ini tidak dengan sendirinya membuktikan simulasi gagal; skrip perlu diperbarui sebelum digunakan sebagai pemeriksaan akhir.

## Kontributor dan sumber

- Ferdian Ardra Hafizhan — katalog, thumbnail, pencahayaan, dan shading.
- Ahmad Loka Arziki — pemodelan Blender dan integrasi awal aset.
- Lucky Himawan Prasetya — transformasi, kamera, interaksi, titik awal, dan navigasi tur.
- Mochamad Ramadhan Aditya Rachman — tekstur, material, kontrol tur, bendera, dan lingkungan.

Model stadion dibuat dari dokumentasi kelompok. Implementasi awan billboard terinspirasi oleh **mrdoob Clouds** dan **Cloud dari @react-three/drei**. Font katalog dan viewer dimuat melalui Google Fonts: Plus Jakarta Sans, Space Grotesk, dan JetBrains Mono.
