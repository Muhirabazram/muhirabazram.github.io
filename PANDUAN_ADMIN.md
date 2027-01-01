# Panduan Admin Studio Console v2

Panduan ini menjelaskan cara mengelola portofolio **Muhirabazram** melalui `admin.html` tanpa menyentuh kode setiap hari.

> **Prinsip keamanan:** jangan pernah membagikan kata sandi Firebase atau GitHub Personal Access Token kepada siapa pun, termasuk AI/chat. Admin tidak akan pernah meminta kata sandi GitHub di luar halaman pengaturan Anda sendiri.

---

## 1. Membuka admin

### Setelah redesign v2 live

Buka:

```text
https://muhirabazram.github.io/admin.html
```

Halaman ini memiliki `noindex, nofollow`, jadi tidak diindeks mesin pencari.

### Saat preview lokal

Jalankan server statis di root repositori:

```powershell
python -m http.server 8765 --bind 127.0.0.1
```

Lalu buka:

```text
http://127.0.0.1:8765/admin.html
```

Jika login Firebase lokal bermasalah karena domain, gunakan admin live setelah redesign di-merge, atau jalankan lewat `http://localhost:8765/admin.html`.

---

## 2. Login

1. Buka halaman admin.
2. Pada **Username atau email admin**, isi:
   - username admin, misalnya `Muhirabazram`, yang otomatis dipetakan menjadi `muhirabazram@admin.local`, atau
   - email Firebase lengkap yang terdaftar.
3. Isi kata sandi Firebase.
4. Klik **Masuk ke Console**.

Tombol mata di kanan input kata sandi berfungsi menampilkan/menyembunyikan kata sandi.

Jika modul Firebase gagal dimuat karena koneksi/CDN, halaman login tetap tampil dengan peringatan dan tombol masuk dinonaktifkan. Muat ulang setelah koneksi stabil.

### Sesi dan idle

- Token GitHub default disimpan di `sessionStorage` dan hilang saat tab/browser ditutup.
- Jika mencentang **Ingat token di perangkat ini**, token GitHub disimpan di `localStorage`.
- Admin mengunci aktivitas setelah sekitar **1 jam tanpa interaksi**.
- Saat keluar, token sesi dihapus. Token `localStorage` hanya dihapus melalui tombol **Hapus token tersimpan** atau pembersihan data browser.

---

## 3. Peta halaman admin

Admin memiliki enam tab utama:

1. **Dashboard** — ringkasan jumlah proyek, kategori, keahlian, status draf, kesehatan data, proyek terbaru, dan riwayat publikasi.
2. **Proyek** — daftar, pencarian, filter kategori, tambah, edit, duplikat, hapus, dan tandai unggulan.
3. **Keahlian** — kelola kategori skill dan daftar nama alat/kemampuan.
4. **Analitik** — grafik, tabel, dan ekspor CSV kunjungan privasi-safe.
5. **CV** — buat, edit, dan unduh CV otomatis dari data web + isian pribadi lokal.
6. **Pengaturan** — koneksi GitHub, publikasi, sinkronisasi remote, backup, ekspor, dan impor.

Di layar kecil, gunakan tombol menu di kiri atas untuk membuka sidebar.

---

## 4. Persiapan koneksi GitHub

Masuk ke tab **Pengaturan**.

Nilai default yang benar:

| Field | Nilai |
|---|---|
| Pemilik repositori | `Muhirabazram` |
| Nama repositori | `muhirabazram.github.io` |
| Branch target | `main` |

### Membuat token

Gunakan **fine-grained personal access token** GitHub:

1. Buka GitHub → **Settings → Developer settings → Personal access tokens → Fine-grained tokens**.
2. Batasi token hanya ke repositori `Muhirabazram/muhirabazram.github.io`.
3. Berikan izin:
   - **Metadata: Read-only** (biasanya otomatis),
   - **Contents: Read and write**.
4. Buat token, salin `github_pat_...`, dan tempel hanya di field **GitHub Personal Access Token** pada halaman Pengaturan.
5. Klik **Simpan konfigurasi**.
6. Klik **Tes koneksi**.

Jika berhasil, status menampilkan koneksi berhasil dan basis remote/commit yang dipantau.

Token hanya dikirim ke `api.github.com` saat operasi GitHub. Admin tidak mengirim token ke layanan lain.

### Penyimpanan token

- **Tidak mencentang “Ingat token”:** token ada di `sessionStorage`.
- **Mencentang “Ingat token”:** token ada di `localStorage` untuk perangkat ini.
- Tombol **Hapus token tersimpan** menghapus token dari browser.

---

## 5. Alur kerja proyek

### 5.1 Menambah proyek

1. Buka tab **Proyek**.
2. Klik **Tambah proyek**.
3. Isi bagian **Informasi dasar**:
   - **ID proyek (slug)**: lowercase, angka, dan tanda hubung. Contoh: `poster-kartini-2026`.
   - Tanggal proyek format `YYYY-MM-DD`.
   - Kategori: bisa lebih dari satu.
   - Tautan proyek opsional.
   - Switch **Tampilkan sebagai unggulan** jika ingin masuk bento.
4. Isi konten bilingual EN dan ID.
5. Isi media dan aset.
6. Isi tools dan tags.
7. Pantau **Live Preview** di kanan.
8. Klik:
   - **Simpan Draf** untuk menyimpan ke data admin tanpa mengirim ke GitHub, atau
   - **Simpan & Publikasikan** untuk menyimpan lalu membuka dialog publikasi.

### 5.2 Mengedit proyek

1. Di tab **Proyek**, cari proyek melalui kotak pencarian atau filter kategori.
2. Klik tombol edit (ikon pensil) pada baris proyek.
3. Ubah field yang diperlukan.
4. Perhatikan pill **Perubahan editor belum disimpan** dan preview yang ikut berubah.
5. Klik **Simpan Draf** atau **Simpan & Publikasikan**.
6. Jika ingin membatalkan perubahan di form, klik **Batalkan perubahan** di editor. Form kembali ke kondisi draf terakhir.

### 5.3 Duplikat dan hapus

- **Duplikat:** membuat salinan proyek dengan ID baru yang perlu diperiksa sebelum disimpan.
- **Hapus:** membuka dialog konfirmasi. Penghapusan baru benar-benar terkirim ke GitHub setelah publikasi.
- Tombol bintang pada baris proyek mengubah status unggulan dengan cepat.

### 5.4 Pencarian dan filter

- Pencarian bersifat multi-kata; pisahkan kata dengan spasi.
- Filter kategori memakai chip/dropdown kategori.
- Hitungan pada kategori membantu memastikan jumlah data.

---

## 6. Field konten

### Judul dan deskripsi

- **Judul EN/ID** wajib.
- **Deskripsi singkat EN/ID** wajib dan idealnya 60–150 karakter karena tampil di kartu, bento, dan ringkasan modal.
- **Deskripsi panjang EN/ID** opsional. Pisahkan paragraf dengan satu baris kosong.

### Tools vs tags

- **Tools** adalah perangkat lunak/teknologi, contoh: `Figma, Laravel, CapCut, Blender`.
- **Tags** adalah kata kunci topik, contoh: `Poster, Campaign, Web App, Aftermovie`.
- Keduanya dipisahkan dengan koma. Nilai duplikat akan dinormalisasi saat disimpan.

### Kategori

Kategori yang didukung:

- `design` — Desain grafis/poster,
- `3ddesign` — 3D dan visual kreatif,
- `web` — Pengembangan web,
- `video` — Video/animasi/aftermovie,
- `photo` — Fotografi.

Kategori pertama yang dicentang dipakai sebagai label utama pada kartu.

---

## 7. Media dan gambar

### Jenis media utama

| Jenis | Kegunaan |
|---|---|
| **Gambar lokal (galeri WebP)** | Karya gambar dengan thumbnail, large, dan galeri. |
| **Video lokal (MP4/WebM)** | Video kecil yang benar-benar disimpan di repositori. |
| **Embed YouTube** | Video YouTube; admin membuat URL embed yang aman. |
| **Google Drive** | Video/file besar yang disimpan di Drive. |
| **Instagram** | Reel/post Instagram. |

### Upload gambar otomatis

Admin memproses gambar di browser dengan Canvas API:

- **Thumbnail:** crop tengah 800×600, kualitas WebP 0.82.
- **Gambar utama:** ukuran dalam maksimal 1600 px, kualitas WebP 0.84.
- **Galeri:** ukuran dalam maksimal 1600 px, kualitas WebP 0.82.
- Batas berkas sumber: **30 MB**.

Nama otomatis mengikuti slug:

```text
assets/img/portfolio/<slug>-thumb.webp
assets/img/portfolio/<slug>-large.webp
assets/img/portfolio/<slug>-gallery-01.webp
assets/img/portfolio/<slug>-gallery-02.webp
```

### Mengganti slug setelah upload

Jika gambar sudah diunggah lalu ID proyek diubah, admin akan:

- mengganti path thumbnail/media/galeri di form,
- mengganti nama aset tertunda,
- menjaga agar aset yang akan dipublikasikan tetap cocok dengan slug baru.

Jika slug proyek lama sudah pernah dipublikasikan dan Anda mengubah ID, sistem tidak otomatis menghapus file lama di GitHub. Untuk kasus khusus itu, hapus file lama secara manual atau buat proyek baru dan hapus proyek lama.

### Galeri

- Tambahkan beberapa gambar dengan **Tambah gambar galeri**.
- Gunakan **Pakai media utama** jika gambar large juga ingin masuk galeri.
- Tombol panah mengubah urutan; bintang menjadikan gambar tertentu sebagai acuan; tombol X menghapus item dari daftar galeri.
- Jika galeri kosong, modal publik memakai `media_url`.
- Jika galeri terisi, galeri menggantikan media utama di modal dan lightbox.

### Video besar

Jangan mengunggah video besar ke GitHub. Gunakan tautan:

- YouTube,
- Google Drive,
- Instagram,
- atau URL video langsung.

Untuk Google Drive, pastikan izin berbagi file memungkinkan siapa saja dengan tautan melihat. Jika iframe Drive diblokir di beberapa browser, pengunjung dapat memakai tombol **Buka sumber asli** di bawah embed.

---

## 8. Live preview

Panel pratinjau memiliki dua mode:

- **Kartu:** tampilan kartu proyek di grid.
- **Detail:** tampilan judul, deskripsi, media, galeri, tools, dan tag seperti modal publik.

Preview diperbarui saat mengetik, mengubah kategori, media, atau galeri. Preview memakai gaya visual yang sama dengan situs, tetapi tidak menulis data apa pun.

---

## 9. Menyimpan draf vs publikasi

### Simpan Draf

- Menyimpan perubahan ke state admin di browser.
- Menandai data kotor dan mengaktifkan tombol **Publikasikan**.
- Belum mengubah GitHub atau situs live.

### Simpan & Publikasikan

- Menyimpan proyek, lalu membuka dialog publikasi.
- Dialog menampilkan file data dan daftar aset yang akan dikirim.

### Publikasikan dari topbar atau Pengaturan

Tombol **Publikasikan** di topbar atau **Publikasikan perubahan** di Pengaturan membuka ringkasan yang sama.

---

## 10. Publikasi atomik dan konflik

Saat publikasi, admin:

1. Membaca commit branch terbaru.
2. Membandingkan SHA file remote dengan basis saat data dimuat.
3. Membuat blob untuk JSON dan semua aset biner.
4. Membuat tree baru.
5. Membuat satu commit.
6. Memperbarui ref branch tanpa force.

Jika ada perubahan remote yang belum diketahui admin, publikasi dibatalkan dengan dialog **Konflik terdeteksi di remote**. Ini mencegah admin menimpa commit dari perangkat lain atau perubahan manual di GitHub.

### Jika terjadi konflik

1. Klik **Tutup**.
2. Buka **Pengaturan → Unduh backup** untuk menyimpan draf Anda.
3. Klik **Muat data dari GitHub** untuk mengambil versi remote terbaru.
4. Terapkan kembali perubahan dari backup atau editor.
5. Publikasikan ulang.

Jangan memaksa publikasi saat konflik kecuali Anda benar-benar yakin ingin menimpa versi remote.

### Setelah sukses

- Toast **Publikasi berhasil** muncul.
- Pill perubahan kotor hilang.
- Riwayat publikasi di perangkat ini menyimpan SHA commit, waktu, dan tautan commit.
- GitHub Pages biasanya memperbarui situs dalam ±1 menit; lakukan hard refresh jika belum berubah.

---

## 11. Mengelola keahlian

Buka tab **Keahlian**.

Setiap kategori memiliki:

- ID,
- judul EN/ID,
- ikon Bootstrap Icons,
- daftar item berupa nama alat/kemampuan.

Operasi:

- **Tambah kategori:** isi ID, judul EN/ID, dan kelas ikon seperti `bi-code-slash`.
- **Tambah item:** cukup isi nama skill/alat; persentase tidak dipakai.
- **Edit item/kategori:** ubah lalu simpan dialog.
- **Hapus item/kategori:** ada konfirmasi.

Perubahan keahlian juga menjadi draf dan ikut dikirim saat publikasi. Jika semua perubahan dikembalikan ke kondisi awal, indikator kotor otomatis hilang.

---

## 12. Analitik

Tab **Analitik** menampilkan:

- total kunjungan pada rentang terpilih,
- persentase pengunjung baru,
- browser teratas,
- sumber referrer teratas,
- grafik tren harian,
- doughnut browser/bahasa/OS,
- bar referrer,
- tabel 30 log terbaru.

Filter:

- Rentang: **7 hari**, **30 hari**, **90 hari**, atau **Semua**.
- Bahasa: semua, Indonesia, atau English.
- **Muat ulang** mengambil ulang data Firestore.
- **Ekspor CSV** mengunduh seluruh log pada rentang dan bahasa yang sedang aktif (bukan hanya 30 baris tabel), dengan BOM UTF-8 agar rapi dibuka di Excel.

Jika Firestore menolak akses, panel menampilkan pesan Indonesia dan tombol **Coba lagi**. Tabel dan grafik tidak akan membuat halaman admin blank.

### Privasi

Analitik tidak menyimpan IP, kota, atau identitas. Field yang dicatat hanya:

```text
page, browser, os, referrer, timezone, localeRegion,
language, isNew, timestamp
```

Analitik publik hanya aktif di hostname `muhirabazram.github.io`, menghormati DNT/GPC, dan hanya mencatat sekali per sesi.

### Menerapkan aturan Firestore

Buka Firebase Console → **Firestore Database → Rules**, lalu tempel isi berkas [`firestore.rules`](./firestore.rules) dari repositori ini.

Aturan mengizinkan pembuatan `visitor_logs` oleh pengunjung dengan field terbatas; hanya admin terautentikasi yang boleh membaca/mengubah/menghapus.

---

## 13. Generator CV (lokal & pribadi)

Tab **CV** menyusun CV otomatis dari data publik di situs (nama, email, kontak sosial, proyek unggulan, dan daftar keahlian), lalu menambahkan **template kosong** untuk informasi CV umum yang belum ada di web: pendidikan SD/SMP/SMA‑SMK/Perguruan Tinggi, pengalaman/organisasi, telepon, dan sertifikat.

Cara pakai:

1. Pilih **Bahasa CV** (Indonesia / English) dan isi kolom tambahan yang Anda ketahui. Kolom yang dikosongkan tetap muncul sebagai placeholder kosong di draf.
2. Klik **Terapkan kolom ke draf CV** atau **Isi ulang dari data web** untuk men-generate draf Markdown.
3. Edit teks CV langsung di kotak **Draf CV (Markdown)**; perubahan tersimpan otomatis di browser dan pratinjau ikut berubah.
4. Pilih keluaran:
   - **Unduh .md** — berkas Markdown siap dipakai di aplikasi lain.
   - **Unduh .html** — berkas HTML mandiri tanpa skrip/link eksternal, siap dibuka atau dicetak.
   - **Cetak / Simpan PDF** — membuka jendela cetak browser, lalu pilih *Save as PDF*.
   - **Hapus draf lokal** — menghapus draf & isian tambahan di perangkat ini, lalu membuat ulang CV dari data web.

**Keamanan:** seluruh isian tambahan dan draf CV hanya disimpan di `localStorage` perangkat ini (`mira_cv_profile`, `mira_cv_markdown`). Tidak pernah diunggah ke GitHub, tidak masuk `portfolio-data.json`, dan tidak memengaruhi status draf/publikasi. Jangan memasukkan NIK, kata sandi, token, atau data sensitif lain.

---

## 14. Backup, ekspor, impor, dan reset

### Backup lengkap

**Pengaturan → Unduh backup** menghasilkan:

```text
muhirabazram-backup-YYYYMMDD-HHMM.json
```

Berisi `schemaVersion: 2`, `exportedAt`, `projects`, dan `skills`.

### Ekspor terpisah

- **portfolio-data.json** — hanya array proyek.
- **skills-data.json** — hanya array kategori keahlian.

### Impor

1. Klik **Pilih berkas…** pada kartu Impor data.
2. Pilih backup lengkap, array proyek, atau array keahlian.
3. Admin memvalidasi struktur.
4. Jika valid, muncul ringkasan jumlah proyek/keahlian.
5. Konfirmasi untuk mengganti draf aktif.

Impor tidak langsung mengubah GitHub. Hasil impor menjadi draf yang harus dipublikasikan.

### Batalkan semua perubahan

Tombol **Batalkan semua perubahan** di Pengaturan mengembalikan draf ke basis terakhir yang dimuat. Ada dialog konfirmasi.

### Muat ulang berkas lokal

Mengambil ulang `data/portfolio-data.json` dan `data/skills-data.json` dari server/repositori lokal yang sedang disajikan.

### Muat data dari GitHub

Mengambil dua file JSON langsung dari branch target GitHub dan menjadikannya basis draf baru. Gunakan ini setelah terjadi konflik atau jika data di GitHub diperbarui dari perangkat lain.

---

## 15. Pemeriksaan sebelum publikasi

Sebelum klik **Publikasikan**, periksa:

- [ ] ID proyek unik dan memakai slug lowercase.
- [ ] Judul serta deskripsi EN/ID tidak kosong.
- [ ] Tanggal valid `YYYY-MM-DD`.
- [ ] Minimal satu kategori dipilih.
- [ ] Thumbnail ada dan preview tidak rusak.
- [ ] Media URL sesuai jenisnya.
- [ ] Gambar galeri sudah benar urutannya.
- [ ] Jumlah unggulan idealnya 4 untuk bento.
- [ ] Tools dan tags tidak memiliki duplikat yang tidak perlu.
- [ ] Backup terakhir sudah diunduh untuk perubahan besar.
- [ ] Dashboard tidak menampilkan peringatan kesehatan data yang belum ditangani.

Anda juga dapat menjalankan validator:

```powershell
node scripts/validate-data.mjs
```

---

## 16. Pemecahan masalah

### Tombol publikasi nonaktif

Tidak ada perubahan yang terdeteksi. Ubah salah satu field, tambah proyek/skill, atau impor data.

### Token hilang setelah browser ditutup

Itu perilaku default `sessionStorage`. Centang **Ingat token di perangkat ini** jika memang perangkat pribadi.

### Error 401/403 saat tes koneksi

- Token salah/kedaluwarsa.
- Token belum punya izin Contents read/write.
- Token fine-grained tidak diberi akses ke repositori yang benar.

### Error 404

Periksa owner, nama repo, dan branch. Untuk repositori ini: `Muhirabazram/muhirabazram.github.io`, branch `main`.

### Error 409/422 atau dialog konflik

Remote berubah sejak basis dimuat. Backup draf, muat data GitHub, gabungkan, lalu publikasi ulang.

### Gambar tidak muncul setelah publikasi

- Tunggu GitHub Pages selesai build.
- Pastikan path case-sensitive sama persis.
- Jalankan `node scripts/validate-data.mjs`.
- Hard refresh browser.

### Grafik analitik tidak muncul

Chart.js dimuat dari CDN. Jika jaringan memblokir CDN, grafik menampilkan fallback tetapi tabel data tetap ada. Periksa koneksi atau izinkan `cdn.jsdelivr.net`.

### Login Firebase gagal

- Pastikan username/email dan kata sandi benar.
- Username non-email dipetakan ke `<username-lowercase>@admin.local`; jika akun tersebut tidak ada, gunakan email Firebase penuh.
- Jika muncul peringatan modul Firebase, muat ulang dengan koneksi internet aktif.

### Admin terasa lama setelah banyak upload

Gambar dikompres di perangkat sebelum dikirim. File besar dan banyak galeri memang membutuhkan waktu proses; tunggu toast sukses sebelum publikasi.

---

## 16. Catatan untuk pengembangan lanjutan

- Jangan menambahkan framework/build step kecuali benar-benar diperlukan; situs ini dirancang statis dan mudah di-host di GitHub Pages.
- Pertahankan skema data v2 dan jalankan validator setelah mengubah data manual.
- Jika menambah field proyek, perbarui empat tempat: `data/portfolio-data.json`, normalisasi `assets/js/main.js`, editor `assets/js/admin.js`, dan dokumen ini.
- Jangan menghapus `assets/vendor/bootstrap-icons`; admin memakai ikon lokal tersebut.
- Aset lama sudah dibersihkan dari working tree redesign-v2, tetapi versi asli tetap ada di branch `backup/pre-redesign`.
