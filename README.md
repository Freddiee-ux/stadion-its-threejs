# Stadion ITS: tribun Blender dan lapangan

Halaman `stadium.html` memuat `models/tribun-blender.glb` dari ZIP pengguna dan menambahkan lapangan sepak bola melalui `src/assets/field.js`.

Lapangan berukuran 105 x 68 meter, dengan 14 strip rumput, garis batas dan tengah, lingkaran tengah, kotak penalti, kotak gawang, titik penalti, serta busur penalti dan sudut. Model tribun diletakkan di sisi panjang dengan jarak 10 meter dari garis samping; skala model Blender dipertahankan.

Galeri memiliki delapan pilihan: tujuh aset versi kode sebelumnya dan lapangan baru. Tribun Blender ditampilkan melalui tombol scene utama; kartu tribun versi kode tetap diberi label tersendiri.

Jalankan `npm start`, lalu buka http://localhost:8000/index.html atau http://localhost:8000/stadium.html. Geser mouse untuk memutar kamera dan scroll untuk zoom.

Jika port 8000 masih menyajikan folder backup lama, jalankan `python -m http.server 8001 --bind 127.0.0.1` dari direktori ini dan buka http://127.0.0.1:8001/stadium.html. Preview sesi pengerjaan memakai port 8001.

Pemeriksaan:

```powershell
node tools/check-field.mjs
node tools/check-progress.mjs
```

File utama: `src/stadium-main.js` mengatur pemuatan GLB, posisi, pencahayaan dan kamera; `src/assets/field.js` membangun lapangan; `src/registry.js` mengatur galeri dan viewer. `models/lapangan.glb` dan `thumbs/lapangan.jpg` adalah hasil ekspor lapangan.

Model Blender berasal dari `tribun-stadion-its-threejs.zip`, entri `tribun-stadion-its-threejs/model.glb`. Model disalin tanpa mengubah data geometri atau tekstur; transformasi penempatan diterapkan saat scene dimuat.
