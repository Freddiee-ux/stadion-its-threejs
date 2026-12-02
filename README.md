# Stadion ITS: tribun Blender dan aset aktif

Preview direktori ini: http://127.0.0.1:8001/index.html dan http://127.0.0.1:8001/stadium.html.

```powershell
python -m http.server 8001 --bind 127.0.0.1
```

Port 8000 dapat masih menyajikan salinan proyek lama. Jalankan server dari folder proyek ini.

## Aset yang ditampilkan

Hanya delapan jenis aset yang benar-benar dipasang di scene: tribun Blender, lapangan, lintasan, gawang, dugout, bola, pepohonan, dan tanah sekitar. Gawang dan dugout masing-masing dipasang dua kali, sehingga scene memiliki 10 grup aset.

`src/registry.js` menjadi satu sumber daftar untuk galeri, viewer, serta posisi dan jumlah instance di scene. `src/assets/stadium.js` menyusun scene langsung dari daftar tersebut. Komponen tribun versi kode sebelumnya tidak lagi dipakai atau ditampilkan.

## Sumber

- `models/tribun-blender.glb`: salinan asli model dari `tribun-stadion-its-threejs.zip`, tanpa mengganti geometri atau tekstur Blender.
- Kode lintasan, gawang, dugout, bola, pepohonan, dan tanah dipulihkan dari `stadion-its-threejs.zip` di Downloads. Hanya utilitas dan tekstur yang diperlukan ikut dipulihkan.
- `src/assets/field.js`: lapangan 105 x 68 meter dari kode Three.js.

Bagian depan tribun ditempatkan di Z=-49, dengan jarak 6 meter dari tepi luar lintasan Z=-43. Kedua dugout berada di antara tepi luar lintasan dan tribun, menghadap lapangan. Posisi dan ukuran lingkungan merupakan pendekatan visual, bukan hasil survei lokasi.

## Pemeriksaan dan ekspor

```powershell
node tools/check-field.mjs
node tools/check-progress.mjs
python tools/export_assets.py
```

Ekspor membutuhkan Python Playwright dan Chrome. Thumbnail setiap aset diambil dari viewer aktual. GLB tribun Blender asli dipertahankan; aset kode lainnya diekspor ulang. Viewer mendukung model Blender yang dimuat secara asinkron, pergantian aset, wireframe, putar otomatis, grid, serta unduh GLB.
