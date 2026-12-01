# Product Requirements Document (PRD)
## SIPETANI — Sistem Pemantauan Suhu dan Kelembapan Gudang Pertanian Berbasis IoT

- **Versi Dokumen:** 1.0 (Final Locked)
- **Status:** Siap Implementasi (*Ready for Development*)
- **Project Sponsor:** Ibu Nuryati (Petani & Pengelola Gudang Lokal)
- **Tim Pengembang:** Kelompok 5 — Sistem dan Teknologi Informasi, Universitas Negeri Jakarta
- **Arsitektur Utama:** Next.js 15 (App Router, TypeScript, Tailwind CSS) + Prisma ORM v6 + Supabase PostgreSQL + Vercel

---

## 1. Ringkasan Eksekutif & Cakupan Sistem (Locked Scope)

### 1.1 Latar Belakang & Tujuan
SIPETANI adalah aplikasi web terintegrasi perangkat Internet of Things (IoT) untuk memantau kondisi suhu (°C) dan kelembapan udara (%) pada gudang penyimpanan pascapanen (bawang merah, gabah kering giling, jagung) secara *real-time* 24/7, memberikan peringatan dini (*early warning system*) melalui WhatsApp dan Telegram saat kondisi melewati ambang batas aman, serta menyediakan pencatatan kejadian otomatis dan ekspor laporan riwayat dalam format CSV dan PDF.

### 1.2 Batasan Ruang Lingkup (Terkunci)
1. **Single Warehouse (1 Gudang Tetap):** Sistem hanya mengelola **1 gudang pertanian tunggal**. Tidak ada fitur penambahan, pengeditan profil banyak gudang, maupun penghapusan gudang.
2. **Single IoT Node (1 Set Perangkat Keras):** Gudang dipantau oleh **1 set mikrokontroler ESP32 Dev Kit V1 + 1 sensor DHT22 (AM2302)** dengan identitas perangkat tetap `ESP32-GUDANG-01`.
3. **Dua Peran Pengguna (*Role-Based Access Control*):**
   - `Superadmin`: Memiliki akses penuh ke seluruh fitur pemantauan, konfigurasi, laporan, serta menu eksklusif **Kelola User**.
   - `Pengelola Gudang / Client`: Memiliki akses ke seluruh fitur pemantauan, konfigurasi *threshold* & kontak notifikasi, catatan kejadian, dan unduh laporan, **tanpa** akses ke menu **Kelola User**.
4. **Log Kejadian Otomatis:** Modul **Catatan Kejadian** sepenuhnya dibuat secara otomatis oleh sistem berdasarkan perubahan status sensor/gudang dan perubahan konfigurasi (tidak ada input manual oleh pengguna).

---

## 2. Tumpukan Teknologi & Kendala Infrastruktur (*Tech Stack & Constraints*)

| Lapisan | Teknologi | Konfigurasi & Batasan Operasional |
| :--- | :--- | :--- |
| **Frontend & Backend** | Next.js 15 (App Router) + TypeScript | Menggunakan *Route Handlers* (`src/app/api/...`) untuk REST API dan SSR/Client Components untuk antarmuka. |
| **Styling & Grafik** | Tailwind CSS + Recharts + Lucide React | Mengikuti spesifikasi visual *Hi-Fi Prototype* SIPETANI (tema hijau hutan `#0F4C29` & putih bersih). |
| **ORM & Database** | Prisma ORM v6 + Supabase PostgreSQL | Menggunakan **Supabase Free Plan (Database Only)** tanpa Supabase Auth maupun RLS. |
| **Connection Pooling** | Supabase Supavisor | `DATABASE_URL` wajib memakai **Transaction Pooler (port `6543`, `?pgbouncer=true&connection_limit=1`)** untuk runtime Vercel; `DIRECT_URL` memakai **port `5432`** untuk migrasi. Instansiasi `PrismaClient` wajib memakai pola *global singleton*. |
| **Cloud Hosting** | Vercel (Hobby Plan) | Mendukung *serverless functions* dan **Vercel Cron Jobs** (batas maksimal **1 kali/hari** dengan toleransi eksekusi $\pm 59$ menit). |
| **Ekspor Dokumen** | `jspdf` + `jspdf-autotable` & CSV | Ekspor laporan telemetri langsung dari sisi klien/server dalam format `.pdf` dan `.csv`. |
| **Notifikasi Eksternal** | Telegram Bot API & WhatsApp Gateway | Pengiriman peringatan dini dan ringkasan harian via HTTPS POST. |

---

## 3. Aturan Bisnis & Konstanta Operasional Sistem

1. **Interval Kirim Telemetri IoT:** ESP32 mengirimkan payload JSON setiap **6 menit (360 detik)** (240 paket/hari).
2. **HTTP Timeout Perangkat:** Sisi ESP32 menerapkan *timeout* **15 detik** untuk mengantisipasi *cold start* fungsi *serverless* Vercel.
3. **Deteksi Status Offline (`Sensor Disconnected/Offline`):**
   - Tidak menggunakan *cron job* per menit. Status dihitung secara *on-demand* setiap kali Dashboard atau API status diakses dengan rumus: `waktu_sekarang - waktuTerakhirAktif > 18 menit` (1.080 detik / $3\times$ interval kirim).
   - Ketika data valid pertama kali masuk kembali setelah jeda > 18 menit, backend otomatis mencatat dua peristiwa ke `CatatanKejadian` (kategori `Sensor`): bahwa perangkat sempat terputus dan kini telah kembali online.
4. **Siklus Status Kondisi Gudang (Statechart):**
   - `BELUM_TERPANTAU`: Status awal sebelum perangkat mengirimkan data pertama.
   - `AMAN`: Data masuk dan `suhuMinimum <= suhu <= suhuMaksimum` serta `kelembapanMinimum <= kelembapan <= kelembapanMaksimum`.
   - `BAHAYA` (Label UI: `Lewati Batas Aman`): Data masuk dan minimal satu parameter berada di bawah batas minimum atau di atas batas maksimum.
   - `OFFLINE` (Label UI: `Sensor Offline`): Selisih waktu sejak data terakhir > 18 menit.
5. **Mekanisme Peringatan Dini (*Alerting*) & Jeda *Cooldown*:**
   - Saat hasil evaluasi adalah `BAHAYA`, sistem mengecek riwayat tabel `Notifikasi` dengan status `Terkirim`.
   - Jika belum pernah mengirim peringatan atau selisih waktu sejak peringatan terakhir yang berhasil terkirim sudah **$\ge$ 10 menit** (`jedaCooldownMenit = 10`), sistem mengirim pesan peringatan ke kontak WhatsApp dan/atau Telegram yang aktif.
   - Jika selisih masih < 10 menit, pengiriman notifikasi ditahan (*suppressed*) untuk mencegah spam, namun status gudang tetap `BAHAYA`.
   - Pesan peringatan wajib mencantumkan: parameter pelanggar, nilai terukur, ambang batas aktif, waktu kejadian (WIB), dan **rekomendasi tindakan manual** (contoh: *"Buka ventilasi atau nyalakan exhaust secara manual"*).
   - Kegagalan API WhatsApp/Telegram tidak boleh menggagalkan penyimpanan telemetri (`POST /api/telemetry` tetap mengembalikan `201`), melainkan dicatat di tabel `Notifikasi` dengan `statusPengiriman = "Gagal"`.
6. **Zona Waktu:** Seluruh pencatatan waktu dan tampilan antarmuka menggunakan zona waktu **WIB (`Asia/Jakarta`, UTC+7)**.
7. **Interval Polling Dashboard:** Halaman Dashboard melakukan pembaruan otomatis (*auto-refresh*) setiap **45 detik** (rentang aman 30–60 detik agar efisien terhadap kuota *function invocation* Vercel).

---

## 4. Spesifikasi Kebutuhan Fungsional (ISO/IEC/IEEE 29148)

- **FR-01 (Autentikasi & Manajemen Sesi):** Sistem harus menyediakan halaman login berbasis email dan kata sandi (ter-*hash* dengan `bcryptjs`), membuat sesi HTTP-only cookie/JWT yang aman, serta memisahkan hak akses rute antara `SUPERADMIN` dan `CLIENT`.
- **FR-02 (Manajemen Pengguna — Khusus Superadmin):** Ketika pengguna dengan peran `SUPERADMIN` mengakses menu **Kelola User**, sistem harus memungkinkan penambahan akun baru, pengubahan peran (`CLIENT` / `SUPERADMIN`), pengubahan status aktif (`Aktif` / `Nonaktif`), serta penghapusan pengguna dengan dialog konfirmasi. Pengguna `CLIENT` harus ditolak jika mengakses rute ini.
- **FR-03 (Penerimaan Data Telemetri IoT):** Sistem harus menyediakan endpoint `POST /api/telemetry` yang memvalidasi header `x-device-token` dan kecocokan `device_id`, menyaring nilai `NaN`/di luar rentang fisik sensor DHT22 (`suhu`: `-40.0` s.d. `80.0 °C`; `kelembapan`: `0.0` s.d. `100.0 %`), serta menyimpan data dengan stempel waktu server WIB.
- **FR-04 (Pemantauan Dashboard Real-Time):** Ketika pengguna membuka Dashboard, sistem harus menampilkan kartu nilai suhu (°C) dan kelembapan (%) terkini beserta batas aman aktif, banner status kondisi gudang (`Kondisi Aman`, `Lewati Batas Aman`, `Sensor Offline`, atau `Belum Terpantau`), indikator koneksi header (`Sensor Online` / `Sensor Offline`), serta 4 kejadian terbaru.
- **FR-05 (Visualisasi Grafik Tren Historis):** Sistem harus menampilkan grafik garis ganda (*dual-line chart*) suhu (°C) dan kelembapan (%) pada Dashboard dengan filter rentang waktu (**24 jam terakhir**, **7 hari terakhir**, **30 hari terakhir**), serta menampilkan pesan informatif bila data pada rentang tersebut kosong.
- **FR-06 (Pengaturan Ambang Batas / Threshold):** Sistem harus menampilkan nilai batas minimum dan maksimum suhu (°C) serta kelembapan (%) saat ini, memvalidasi bahwa `minimum < maksimum` saat disimpan, memperbarui tabel `Threshold`, dan mencatat aktivitas perubahan ke `CatatanKejadian`.
- **FR-07 (Pengaturan Kontak Notifikasi):** Sistem harus memungkinkan pengguna memperbarui nomor WhatsApp (`+62...`), `Telegram Chat ID` (ID numerik), serta status aktif masing-masing kanal notifikasi, dilengkapi kartu pratinjau tampilan pesan peringatan.
- **FR-08 (Peringatan Dini Otomatis & Halaman Peringatan):** Sistem harus mengirimkan notifikasi peringatan ke WhatsApp/Telegram aktif saat status berubah menjadi `BAHAYA` (dengan *cooldown* 10 menit) serta menyediakan halaman **Peringatan** yang menampilkan detail pelanggaran terkini, daftar 3 langkah rekomendasi tindakan manual, dan riwayat peringatan 7 hari terakhir.
- **FR-09 (Catatan Kejadian Otomatis):** Sistem harus merekam perubahan status kondisi gudang, status koneksi sensor, pengiriman notifikasi, dan pembaruan pengaturan secara otomatis ke tabel `CatatanKejadian`, serta menampilkannya dalam linimasa yang dapat difilter berdasarkan kategori (`Semua kejadian`, `Sensor`, `Sistem`, `Peringatan`).
- **FR-10 (Unduh Laporan Log CSV & PDF):** Sistem harus menyediakan halaman **Unduh Laporan** dengan filter rentang tanggal (`Periode` mulai – akhir) dan filter status (`Semua status`, `Aman`, `Lewati Batas Aman`), menampilkan tabel/kartu pratinjau dengan paginasi, serta mengunduhkan berkas `.csv` dan `.pdf`.
- **FR-11 (Ringkasan Laporan Harian Otomatis):** Sistem harus menyediakan endpoint `GET /api/cron/daily-summary` (dilindungi `CRON_SECRET`) yang dipicu 1x/hari oleh Vercel Cron untuk menghitung ringkasan statistik suhu dan kelembapan harian (rata-rata, minimum, maksimum, jumlah kejadian bahaya) dan mengirimkannya ke kontak bot aktif bila data tersedia.

---

## 5. Spesifikasi Kebutuhan Non-Fungsional (ISO/IEC/IEEE 29148)

- **NFR-01 (Performance):** Pengiriman data ESP32 dikunci pada interval 6 menit; endpoint `/api/telemetry` harus merespons di bawah batas *timeout* 15 detik.
- **NFR-02 (Reliability):** Deteksi *offline* otomatis berjalan pada ambang > 18 menit tanpa bergantung pada *cron job* per menit; *cooldown* peringatan mencegah spam dengan jeda 10 menit.
- **NFR-03 (Security):** Kata sandi di-*hash* menggunakan `bcryptjs`; endpoint IoT dilindungi `x-device-token`; endpoint Cron dilindungi `Authorization: Bearer <CRON_SECRET>`; seluruh variabel rahasia disimpan di `.env`.
- **NFR-04 (Capacity & Pooling):** Menggunakan Supavisor Transaction Pooler (port `6543`) dengan `connection_limit=1` agar tidak terjadi galat `Too many connections` pada lingkungan *serverless* Vercel.
- **NFR-05 (Usability & Responsiveness):** Antarmuka dirancang *mobile-first* sekaligus nyaman pada layar desktop (sidebar tetap pada desktop, drawer layar penuh pada mobile) dengan kode warna status yang kontras untuk pengguna petani.
- **NFR-06 (Maintainability):** Menggunakan TypeScript ketat (*strict mode*), pemisahan komponen UI, layanan logika bisnis (`src/lib/`), dan skema Prisma yang terdokumentasi.

---

## 6. Spesifikasi Skema Database (Prisma / PostgreSQL — 9 Entitas)

Sesuai pemodelan ECB pada dokumen perancangan sistem, skema `prisma/schema.prisma` mencakup 9 model berikut:

1. **`User`**: `id` (Int, PK, autoincrement), `nama` (String), `email` (String, unique), `password` (String, hashed), `role` (Enum: `SUPERADMIN`, `CLIENT`), `statusAktif` (Boolean, default `true`), `createdAt`, `updatedAt`.
2. **`Gudang`**: `id` (Int, PK, autoincrement), `namaGudang` (String), `lokasi` (String), `jenisKomoditas` (String), `statusKondisi` (Enum: `BELUM_TERPANTAU`, `AMAN`, `BAHAYA`, `OFFLINE`, default `BELUM_TERPANTAU`), `updatedAt`. *(Berisi tepat 1 baris data untuk gudang utama).*
3. **`NodeSensor`**: `id` (Int, PK, autoincrement), `gudangId` (Int, FK ke `Gudang`, unique), `kodePerangkat` (String, unique, default `"ESP32-GUDANG-01"`), `tipeSensor` (String, default `"DHT22"`), `deviceToken` (String, unique), `waktuTerakhirAktif` (DateTime, nullable).
4. **`DataTelemetri`**: `id` (Int, PK, autoincrement), `sensorId` (Int, FK ke `NodeSensor`), `suhu` (Float), `kelembapan` (Float), `isAlert` (Boolean), `statusEvaluasi` (String: `"Aman"` / `"Lewati Batas Aman"`), `waktuPencatatan` (DateTime, default `now()`, diindeks untuk kueri rentang waktu).
5. **`Threshold`**: `id` (Int, PK, autoincrement), `gudangId` (Int, FK ke `Gudang`, unique), `suhuMinimum` (Float, default `18.0`), `suhuMaksimum` (Float, default `30.0`), `kelembapanMinimum` (Float, default `55.0`), `kelembapanMaksimum` (Float, default `70.0`), `jedaCooldownMenit` (Int, default `10`), `updatedAt`.
6. **`KontakNotifikasi`**: `id` (Int, PK, autoincrement), `gudangId` (Int, FK ke `Gudang`), `namaKontak` (String), `nomorWhatsApp` (String, nullable), `whatsappAktif` (Boolean, default `true`), `telegramChatId` (String, nullable), `telegramAktif` (Boolean, default `true`), `updatedAt`.
7. **`Notifikasi`**: `id` (Int, PK, autoincrement), `telemetriId` (Int, FK ke `DataTelemetri`, nullable), `pesan` (String), `kanal` (String: `"WhatsApp"` / `"Telegram"`), `waktuKirim` (DateTime, default `now()`), `statusPengiriman` (String: `"Terkirim"` / `"Gagal"`).
8. **`CatatanKejadian`**: `id` (Int, PK, autoincrement), `gudangId` (Int, FK ke `Gudang`), `kategori` (String: `"Sensor"` / `"Sistem"` / `"Peringatan"`), `judul` (String), `deskripsi` (String), `waktuKejadian` (DateTime, default `now()`).
9. **`Laporan`**: `id` (Int, PK, autoincrement), `gudangId` (Int, FK ke `Gudang`), `tanggalMulai` (DateTime), `tanggalAkhir` (DateTime), `formatFile` (String: `"CSV"` / `"PDF"`), `tanggalDibuat` (DateTime, default `now()`).

---

## 7. Kontrak API

### 7.1 Endpoint Telemetri IoT (`POST /api/telemetry`)
- **Headers:**
  - `Content-Type: application/json`
  - `x-device-token: <TOKEN_PERANGKAT>`
- **Request Body (JSON):**
  ```json
  {
    "device_id": "ESP32-GUDANG-01",
    "suhu": 29.4,
    "kelembapan": 67.5
  }


Validasi & Kode Respon:

405 Method Not Allowed: Jika bukan POST.

401 Unauthorized: Jika x-device-token kosong/salah atau device_id tidak cocok dengan NodeSensor.

400 Bad Request: Jika JSON tidak valid atau field wajib (device_id, suhu, kelembapan) hilang.

422 Unprocessable Entity: Jika suhu atau kelembapan bukan angka (NaN/null) atau berada di luar batas fisik DHT22 (suhu < -40 || suhu > 80 || kelembapan < 0 || kelembapan > 100).

201 Created: Data tersimpan, waktuTerakhirAktif diperbarui, status gudang dievaluasi, log kejadian & peringatan diproses.

JSON
{
  "status": "success",
  "message": "Data telemetri berhasil disimpan",
  "data": {
    "id_data": 1024,
    "status_gudang": "Aman",
    "alert_terkirim": false,
    "waktu_pencatatan": "2026-12-01T17:30:00+07:00"
  }
}
7.2 Endpoint Internal Web & Cron
POST /api/auth/login & POST /api/auth/logout: Autentikasi dan penghapusan sesi.

GET /api/dashboard?range=24h|7d|30d: Mengambil pembacaan terbaru, evaluasi status offline (> 18 menit), titik grafik tren, dan 4 kejadian terbaru.

GET / PUT /api/threshold: Membaca dan memperbarui konfigurasi Threshold.

GET / PUT /api/kontak: Membaca dan memperbarui KontakNotifikasi.

GET /api/peringatan: Mengambil peringatan aktif, 3 rekomendasi tindakan manual, dan riwayat peringatan 7 hari terakhir.

GET /api/catatan-kejadian?kategori=Semua|Sensor|Sistem|Peringatan: Mengambil linimasa log otomatis.

GET / POST /api/laporan: Mengambil data terfilter untuk pratinjau tabel serta mencatat riwayat ekspor saat unduh CSV/PDF dilakukan.

GET / POST / PATCH / DELETE /api/users: Manajemen pengguna khusus SUPERADMIN.

GET /api/cron/daily-summary: Endpoint terjadwal harian Vercel Cron untuk mengirim ringkasan laporan ke bot aktif.

8. Spesifikasi Desain UI/UX (Acuan Hi-Fi Prototype)
8.1 Identitas Visual & Sistem Warna
Branding: Logo ikon daun/sensor dalam kotak putih membulat, judul utama SIPETANI, subjudul IoT Gudang Presisi.

Palet Warna Utama:

Primary Brand Green: #0F4C29 (Hijau hutan gelap — digunakan untuk Sidebar Desktop, Header Mobile, dan Tombol Aksi Utama).

Active Navigation Highlight: #B7F0B1 (Hijau mint lembut dengan teks #0F4C29 tebal).

Background Canvas: #F6F8F7 (Abu-abu kehijauan sangat terang).

Card Surface: #FFFFFF dengan border #E5E7EB (1px) dan sudut membulat besar (rounded-2xl).

Semantic Status Colors:

Aman / Sensor Online: Hijau (#16A34A, badge #DCFCE7).

Bahaya / Lewati Batas Aman: Merah (#DC2626, badge #FEE2E2, banner peringatan #FEF2F2).

Ditangani / Sensor Offline: Kuning/Amber (#D97706, badge #FEF3C7) atau abu-abu netral.

8.2 Tata Letak & Navigasi Responsif
Desktop (>= 1024px):

Sidebar kiri tetap lebar 260px berlatar #0F4C29.

Daftar menu utama (berurutan):

Dashboard

Peringatan

Threshold

Kontak Notifikasi

Unduh Laporan

Catatan Kejadian

Kelola User (dengan badge kecil Admin, hanya dirender jika role === SUPERADMIN)

Bagian bawah sidebar menampilkan informasi akun aktif (Superadmin / Pengelola Gudang) dan tombol Keluar.

Pojok kanan atas area konten menampilkan pill status ● Sensor Online (hijau) atau ● Sensor Offline (merah/abu).

Mobile (< 1024px):

Header atas hijau gelap #0F4C29 menampilkan logo SIPETANI di kiri dan tombol Menu di kanan atas.

Menekan Menu membuka panel navigasi layar penuh berlatar #0F4C29 dengan seluruh daftar menu dan tombol Keluar.

8.3 Rincian Layar & Modal Konfirmasi
Login (/login): Bagian atas hijau gelap #0F4C29 dengan logo dan judul SIPETANI — IoT Gudang Presisi, diikuti kartu putih membulat Masuk berisi input Email, Kata sandi, tombol penuh Masuk, dan keterangan "Akses Client dan Superadmin".

Dashboard (/dashboard):

Baris 1: 2 kartu metrik berdampingan — Suhu saat ini (angka besar XX.X °C, badge status, subteks Batas aman min–maks °C) dan Kelembapan (angka besar XX%, badge status, subteks Batas aman min–maks%).

Baris 2: Banner penuh Status gudang (Hijau #0F4C29 dengan ikon centang "Kondisi Aman" dan waktu pembaruan WIB; berubah Merah "Lewati Batas Aman" saat bahaya; berubah Kuning/Abu "Sensor Offline" jika terputus > 18 menit).

Baris 3: Kartu Tren kondisi gudang (TELEMETRI HARI INI) dengan dropdown filter (24 jam terakhir, 7 hari terakhir, 30 hari terakhir) dan grafik garis ganda (dual-line chart: garis hijau solid untuk Suhu, garis biru putus-putus untuk Kelembapan).

Baris 4: Kartu Kejadian terbaru (AKTIVITAS) dengan tautan Lihat semua > ke /catatan-kejadian dan 4 item log terkini bertitik warna.

Peringatan (/peringatan):

Kartu sorotan peringatan aktif (berlatar merah muda #FEF2F2 jika kondisi sedang bahaya, atau kartu hijau kondisi normal jika aman) menampilkan badge Lewati Batas Aman, parameter & nilai besar (mis. 72% · Batas: 70%), dan waktu kejadian.

Kartu Rekomendasi Tindakan ("Lakukan pemeriksaan manual") berisi 3 kartu/baris bernomor: 01 Periksa ventilasi gudang, 02 Buka ventilasi / nyalakan exhaust, 03 Periksa kondisi komoditas.

Kartu Riwayat Peringatan menampilkan daftar riwayat pelanggaran beserta parameter, nilai, waktu, dan badge status (Lewati Batas Aman / Ditangani).

Threshold (/threshold):

Kartu Pengaturan threshold berisi 4 input angka berikon: Suhu Minimum (°C), Suhu Maksimum (°C), Kelembapan Minimum (%), Kelembapan Maksimum (%), serta tombol hijau penuh Simpan Pengaturan.

Kartu panduan "Bagaimana threshold bekerja?" berisi 4 poin penjelasan ringkas.

Modal konfirmasi pop-up "Threshold tersimpan" setelah berhasil diperbarui.

Kontak Notifikasi (/kontak-notifikasi):

Kartu Kontak notifikasi berisi input Nomor WhatsApp (+62...), Telegram Chat ID (ID numerik penerima bot), indikator status kanal (WhatsApp · Notifikasi utama, Telegram · Notifikasi cadangan), dan tombol Simpan Kontak.

Kartu Pratinjau Pesan (SIPETANI Alert) menampilkan simulasi isi pesan peringatan beserta kotak rekomendasi tindakan.

Modal konfirmasi pop-up "Kontak tersimpan".

Unduh Laporan (/unduh-laporan):

Tombol Unduh CSV dan Unduh PDF, filter input Periode (tanggal mulai – tanggal akhir), filter dropdown Status (Semua status, Aman, Lewati Batas Aman), daftar/tabel riwayat pembacaan (Waktu, Suhu, Kelembapan, Status), serta navigasi paginasi (Menampilkan X dari Y data).

Modal konfirmasi "Ekspor CSV selesai" / "Ekspor PDF selesai".

Catatan Kejadian (/catatan-kejadian):

Header REKAM JEJAK SISTEM, dropdown filter kategori (Semua kejadian, Sensor, Sistem, Peringatan), dan daftar kartu linimasa otomatis yang menampilkan judul kejadian, deskripsi, tanggal & jam WIB, serta label kategori berwarna (Sensor, Sistem, Peringatan).

Kelola User (/kelola-user — Superadmin Only):

Badge Khusus Superadmin, tombol + Tambah User (membuka form input Nama lengkap, Email, Kata sandi, Peran [Client / Superadmin] dengan tombol Batal & Tambahkan), daftar pengguna (nama, email, dropdown peran, badge Aktif/Nonaktif, tombol merah Hapus), dan tombol Simpan Perubahan.

Modal konfirmasi "User ditambahkan", "Perubahan tersimpan", serta modal merah "Hapus pengguna?" (Batal / Hapus).