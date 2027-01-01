# Muhirabazram Portfolio — Creative Studio Editorial

Portofolio satu halaman untuk **Muhammad Irfan Abdul Aziz Ramdani**, dirancang sebagai situs statis GitHub Pages yang cepat, bilingual **EN/ID**, terang/gelap, responsif, dan dapat dikelola melalui **Admin Studio Console v2**.

Situs live: <https://muhirabazram.github.io/>

> Catatan pengembangan: redesign v2 dikerjakan di branch `redesign-v2`. Versi lama tersimpan utuh di branch `backup/pre-redesign`. Branch `main`/situs live hanya diperbarui setelah preview disetujui.

---

## ✨ Fitur utama

### Pengunjung

- Desain editorial gelap dengan aksen lime, tipografi Space Grotesk + Plus Jakarta Sans yang di-host sendiri.
- Satu halaman dengan navigasi atas, mobile menu, hero kolase, marquee keahlian, about, bento projects, portfolio grid, layanan, skill, kontak, dan footer.
- Bilingual Inggris–Indonesia:
  - `?lang=en` / `?lang=id`,
  - preferensi tersimpan di `localStorage` (`mira_lang`),
  - fallback mengikuti bahasa browser.
- Tema terang/gelap:
  - mengikuti `prefers-color-scheme` sebelum ada pilihan,
  - preferensi tersimpan di `mira_theme`.
- Filter kategori, pencarian multi-kata, sorting, dan tombol muat lebih.
- Modal proyek dengan:
  - galeri gambar + lightbox,
  - video lokal, YouTube, Google Drive, dan Instagram embed,
  - tautan buka sumber asli untuk embed pihak ketiga,
  - navigasi proyek sebelumnya/berikutnya,
  - deep link `#project/<id>`,
  - salin tautan proyek.
- Animasi ringan berbasis IntersectionObserver, marquee, dan scroll-driven enhancement; aktif penuh sejak halaman dibuka tanpa tombol on/off.
- Tombol tambahan **Play the game / Mainkan game** hanya pada modal CamoHunt menuju demo `https://muhirabazram.github.io/CamoHunt/`.
- Kontak langsung lewat email/LinkedIn, salin email, toast, dan fallback gambar rusak.
- SEO lengkap: canonical, Open Graph, Twitter Card, JSON-LD, `robots.txt`, dan `sitemap.xml`.
- Halaman 404 mandiri yang tetap bergaya situs.

### Admin v2

- Panel admin tanpa build server di `admin.html`.
- Login Firebase Authentication.
- Dashboard statistik, pemeriksaan kualitas data, proyek terbaru, dan riwayat publikasi.
- CRUD proyek dan keahlian.
- Editor dua kolom dengan live preview mode Kartu/Detail.
- Upload gambar otomatis:
  - crop thumbnail 800×600,
  - gambar utama maksimal 1600 px,
  - galeri maksimal 1600 px,
  - konversi WebP melalui Canvas API,
  - penamaan aset otomatis berdasarkan slug.
- Publikasi atomik ke GitHub melalui Git Data API:
  - semua data + aset dikirim dalam satu commit,
  - deteksi konflik remote sebelum menimpa perubahan orang lain.
- Backup JSON, ekspor `portfolio-data.json`/`skills-data.json`, ekspor log kunjungan CSV/Excel, dan impor dengan validasi.
- Generator CV lokal: menyusun CV dari data web + template kosong untuk field umum, dapat diedit serta diunduh sebagai `.md`/`.html` atau dicetak ke PDF; data pribadi tidak pernah dipublikasikan.
- Analitik privasi-safe dengan Chart.js.
- Penyimpanan token GitHub default di `sessionStorage`, dengan opsi “ingat di perangkat ini” (`localStorage`).
- Idle timeout dan peringatan sebelum meninggalkan halaman saat ada draf.

---

## 🧱 Teknologi

- HTML5, CSS3, dan JavaScript vanilla (tanpa framework frontend/build step).
- [Firebase Authentication](https://firebase.google.com/docs/auth) compat `11.6.1` untuk login admin.
- [Cloud Firestore](https://firebase.google.com/docs/firestore) compat `11.6.1` untuk analitik.
- [Chart.js](https://www.chartjs.org/) `4.4.7` via CDN untuk grafik admin.
- [Bootstrap Icons](https://icons.getbootstrap.com/) di-host lokal untuk admin.
- GitHub Pages + GitHub Git Data API untuk publikasi admin.
- Font variable self-host:
  - Space Grotesk,
  - Plus Jakarta Sans.

Tidak ada langkah `npm install` atau build untuk menjalankan situs.

---

## 📁 Struktur penting

```text
.
├── index.html                  # Halaman utama EN/ID
├── index-id.html               # Redirect lama / pintasan ?lang=id
├── 404.html                    # Halaman 404
├── admin.html                  # Admin Studio Console v2
├── robots.txt
├── sitemap.xml
├── firestore.rules             # Aturan Firestore untuk analytics
├── data/
│   ├── portfolio-data.json     # 31 proyek, skema v2
│   └── skills-data.json        # 5 kategori keahlian
├── assets/
│   ├── css/
│   │   ├── main.css            # Style situs publik
│   │   └── admin.css           # Style admin
│   ├── js/
│   │   ├── main.js             # Logika situs publik
│   │   ├── i18n.js             # Kamus EN/ID
│   │   ├── analytics.js        # Analitik privasi-safe
│   │   └── admin.js            # Logika Admin v2
│   ├── fonts/                  # Font + lisensi
│   ├── img/
│   │   ├── profile.webp
│   │   ├── og-image.jpg
│   │   ├── favicon2.png
│   │   └── portfolio/          # Thumbnail, large, gallery WebP + MP4
│   └── vendor/bootstrap-icons/ # Ikon admin lokal
└── scripts/
    └── validate-data.mjs       # Validator data/aset tanpa dependensi
```

---

## 🚀 Menjalankan secara lokal

Karena situs memuat JSON dengan `fetch`, jangan membuka `index.html` langsung via `file://`. Jalankan server statis lokal.

### Python

```powershell
cd "D:\Pribadi\web portofolio\muhirabazram2026"
python -m http.server 8765 --bind 127.0.0.1
```

Lalu buka:

- Situs: <http://127.0.0.1:8765/index.html>
- Admin: <http://127.0.0.1:8765/admin.html>

### Node.js

```powershell
npx serve .
```

atau:

```powershell
npx http-server . -p 8765
```

Admin tetap dapat dibuka lokal, tetapi publikasi GitHub dan analitik membutuhkan konfigurasi yang valid.

---

## ✅ Validasi data

Validator tanpa dependensi akan memeriksa skema, enum, tanggal, ID unik, URL, dan keberadaan aset lokal:

```powershell
node scripts/validate-data.mjs
```

Output sukses akan berakhiran `0 error`. Peringatan masih boleh muncul untuk hal yang tidak memblokir.

---

## 🗂️ Skema data proyek v2

`data/portfolio-data.json` adalah array proyek. Contoh:

```json
{
  "id": "jobportal",
  "title_en": "JobPortal: Full-Stack Job Seeker Web Application",
  "title_id": "JobPortal: Aplikasi Web Pencari Kerja Full-Stack",
  "desc_en": "Short English summary.",
  "desc_id": "Ringkasan singkat Bahasa Indonesia.",
  "detailed_desc_en": "Long English description. Separate paragraphs with a blank line.",
  "detailed_desc_id": "Deskripsi panjang Indonesia. Pisahkan paragraf dengan baris kosong.",
  "categories": ["web"],
  "tools": ["Laravel", "MySQL", "Bootstrap"],
  "tags": ["Job Portal", "Full Stack"],
  "date": "2026-05-14",
  "featured": true,
  "thumbnail": "assets/img/portfolio/jobportal-thumb.webp",
  "media_type": "image",
  "media_url": "assets/img/portfolio/jobportal-large.webp",
  "gallery": [
    "assets/img/portfolio/jobportal-gallery-01.webp",
    "assets/img/portfolio/jobportal-gallery-02.webp"
  ],
  "project_url": "https://github.com/Muhirabazram/..."
}
```

Aturan:

- `id`: slug lowercase `a-z`, `0-9`, dan `-`; dipakai untuk URL hash dan nama aset.
- `date`: `YYYY-MM-DD`.
- `categories`: satu atau beberapa dari `design`, `3ddesign`, `web`, `mobile`, `video`, `photo`.
- `media_type`: `image`, `video`, `youtube`, `drive`, `instagram`.
- `thumbnail`: sebaiknya `assets/img/portfolio/<slug>-thumb.webp`.
- `media_url`:
  - `image` → `<slug>-large.webp`,
  - `video` → URL video atau path lokal `assets/...mp4`,
  - `youtube` / `drive` / `instagram` → URL publik.
- `gallery`: array path gambar. Jika kosong, modal memakai `media_url`; jika terisi, galeri menggantikan media utama di modal/lightbox.
- `detailed_desc_*` boleh memakai dua baris baru untuk memisahkan paragraf.

### Skema keahlian

`data/skills-data.json` adalah array kategori:

```json
{
  "id": "web-dev",
  "title_en": "Frontend, Backend, & Web Dev",
  "title_id": "Pengembangan Web, Frontend & Backend",
  "icon": "bi-code-slash",
  "items": [
    { "name": "JavaScript" }
  ]
}
```

Item keahlian hanya menyimpan nama alat/kemampuan; persentase tidak ditampilkan di situs maupun admin.

---

## 🖼️ Konvensi aset gambar

Admin mengompres gambar di browser sebelum diunggah:

| Jenis | Nama | Ukuran | Kualitas |
|---|---|---:|---:|
| Thumbnail | `<slug>-thumb.webp` | crop tengah 800×600 | 0.82 |
| Gambar utama | `<slug>-large.webp` | maksimal 1600 px | 0.84 |
| Galeri | `<slug>-gallery-01.webp`, dst. | maksimal 1600 px | 0.82 |

Batas unggah admin: 30 MB per gambar. Video besar **tidak** diunggah lewat admin; gunakan tautan YouTube, Google Drive, Instagram, atau URL video. Satu video lokal kecil (`Short_Animation_Hu_Tao.mp4`) tetap dipertahankan di `assets/img/portfolio/`.

---

## 🔐 Admin v2 dan publikasi GitHub

Buka `admin.html`, lalu masuk dengan akun admin Firebase.

Untuk publikasi, isi di tab **Pengaturan**:

- Owner: `Muhirabazram`
- Repository: `muhirabazram.github.io`
- Branch: `main`
- GitHub token dengan izin menulis Contents/Git Data.

Token tidak pernah diminta oleh dokumentasi ini. Buat token sendiri di GitHub dan jangan membagikannya.

Alur publikasi:

1. Admin memuat data lokal atau data remote.
2. Perubahan disimpan sebagai draf di memori/browser.
3. Gambar yang diunggah dikompres menjadi WebP dan ditahan sebagai aset tertunda.
4. Klik **Publikasikan** → admin membuat blob, tree, commit, dan memperbarui ref branch melalui Git Data API.
5. Sebelum commit, admin membandingkan SHA remote dengan basis saat data dimuat. Jika remote berubah, publikasi dibatalkan dan muncul peringatan konflik.
6. Setelah sukses, GitHub Pages biasanya memperbarui situs dalam ±1 menit.

Panduan lengkap ada di [`PANDUAN_ADMIN.md`](./PANDUAN_ADMIN.md).

---

## 📈 Analitik dan privasi

`assets/js/analytics.js` hanya aktif jika hostname persis `muhirabazram.github.io`. Analitik:

- tidak memakai `ipapi.co` atau layanan geolokasi IP,
- menghormati Do Not Track (`navigator.doNotTrack`) dan Global Privacy Control (`navigator.globalPrivacyControl`),
- hanya mencatat field agregat/non-identifikasi:
  `page`, `browser`, `os`, `referrer`, `timezone`, `localeRegion`, `language`, `isNew`, `timestamp`,
- memakai `sessionStorage` agar satu sesi hanya tercatat sekali,
- memakai `localStorage` `visitor_uuid` hanya untuk status pengunjung baru,
- gagal secara senyap tanpa mengganggu situs.

Aturan Firestore ada di `firestore.rules`. Terapkan ke Firebase Console:

1. Buka **Firebase Console → Firestore Database → Rules**.
2. Tempel isi `firestore.rules`.
3. Publikasikan aturan.

Aturan mengizinkan pembuatan `visitor_logs` publik dengan field terbatas dan `timestamp == request.time`; read/update/delete hanya untuk `request.auth != null`.

---

## 🌐 SEO dan URL

- Canonical EN: `https://muhirabazram.github.io/`
- Canonical ID: `https://muhirabazram.github.io/?lang=id`
- `index-id.html` mengalihkan ke `index.html?lang=id` sambil mempertahankan hash.
- `sitemap.xml` memuat URL utama dan alternatif bahasa.
- `robots.txt` mengizinkan situs publik tetapi melarang `/admin.html`.

---

## 🧪 QA yang sudah dijalankan

- Validasi data/aset: `node scripts/validate-data.mjs`.
- QA fungsional frontend dengan Playwright + Edge:
  - 31 proyek,
  - bento 4 kartu,
  - grid awal 9 + muat lebih,
  - hitungan filter dan pencarian,
  - modal, galeri/lightbox,
  - ganti bahasa,
  - mobile 390 px tanpa overflow.
- QA Admin v2 dengan Firebase/GitHub/Firestore mock:
  - login sukses/gagal,
  - dashboard,
  - CRUD proyek,
  - upload/kompres/rename WebP,
  - live preview,
  - CRUD keahlian,
  - analytics + Chart.js + filter + error/retry,
  - backup/ekspor/impor,
  - publikasi atomik,
  - deteksi konflik remote,
  - mobile dan logout.

---

## 🛠️ Troubleshooting singkat

- **Data proyek tidak muncul saat dibuka via file:** jalankan server lokal, bukan double-click `index.html`.
- **Gambar tidak tampil:** pastikan path di JSON diawali `assets/...` dan berkasnya ada; jalankan validator.
- **Admin tidak bisa login:** gunakan email Firebase yang terdaftar atau username yang dipetakan ke `<username>@admin.local`; periksa koneksi dan modul Firebase.
- **Publikasi 401/403:** token tidak valid/kedaluwarsa atau belum punya izin Contents/Git Data.
- **Publikasi 404:** owner/repo/branch salah atau token tidak dapat mengakses repositori.
- **Konflik remote:** unduh backup draf, lalu gunakan **Muat data dari GitHub**, gabungkan perubahan, dan publikasi ulang.
- **Grafik admin kosong:** CDN Chart.js gagal dimuat; tabel analitik tetap dapat dipakai.
- **Perubahan tidak muncul di live:** tunggu GitHub Pages build, lalu hard refresh (`Ctrl+F5`).

---

## 📄 Lisensi dan atribusi

Konten portofolio dan karya visual milik Muhammad Irfan Abdul Aziz Ramdani. Font mengikuti lisensi masing-masing yang disertakan di `assets/fonts/`. Ikon Bootstrap Icons mengikuti lisensi MIT dari proyek Bootstrap Icons.
