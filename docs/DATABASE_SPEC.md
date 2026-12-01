```markdown
# Database Specification — SIPETANI v1.0
## Sistem Pemantauan Suhu dan Kelembapan Gudang Pertanian Berbasis IoT

- **DBMS:** PostgreSQL 15+ (Supabase Free Plan — *Database Only*, kapasitas 500 MB)
- **ORM & Versi:** Prisma ORM v6 (`prisma@6` & `@prisma/client@6`)
- **Connection Pooling:** Supabase Supavisor Transaction Mode (`port 6543`) + Direct Connection (`port 5432`)
- **Cakupan Data:** 1 Gudang Tetap (`Gudang`), 1 Set Node Sensor (`ESP32-GUDANG-01` + `DHT22`), dan 2 Peran Pengguna (`SUPERADMIN`, `CLIENT`)

---

## 1. Arsitektur Koneksi & Konfigurasi Prisma

1. **Isolasi Fitur Supabase:** Fitur *Supabase Data API* dan *Row Level Security (RLS)* dinonaktifkan sepenuhnya. Seluruh akses baca/tulis database dilakukan melalui Prisma ORM pada lapisan backend Next.js.
2. **Manajemen Koneksi Serverless (Vercel):**
   - `DATABASE_URL` menggunakan **Supavisor Transaction Pooler (port `6543`)** dengan parameter `?pgbouncer=true&connection_limit=1` untuk mencegah galat `Too many connections` saat fungsi serverless berjalan bersamaan.
   - `DIRECT_URL` menggunakan **Direct Connection (port `5432`)** khusus untuk perintah `prisma migrate` dan `prisma db seed`.
3. **Global Singleton:** Instansiasi `PrismaClient` di `src/lib/prisma.ts` wajib disimpan pada objek `globalThis` saat mode *development* agar *Hot Module Replacement* (HMR) Next.js tidak membuka koneksi berulang.

---

## 2. Diagram Relasi Entitas (ERD Ringkas)

- `Gudang (1)` $\leftrightarrow$ `(1) NodeSensor`: Satu gudang dipantau oleh tepat satu set perangkat ESP32 + DHT22.
- `Gudang (1)` $\leftrightarrow$ `(1) Threshold`: Satu gudang memiliki satu konfigurasi ambang batas aktif (4 parameter batas + cooldown).
- `Gudang (1)` $\rightarrow$ `(0..*) KontakNotifikasi`: Satu gudang dapat memiliki satu atau lebih kontak penerima peringatan.
- `Gudang (1)` $\rightarrow$ `(0..*) CatatanKejadian`: Satu gudang merekam linimasa kejadian otomatis sistem dan sensor.
- `Gudang (1)` $\rightarrow$ `(0..*) Laporan`: Satu gudang memiliki riwayat pengunduhan berkas laporan CSV/PDF.
- `NodeSensor (1)` $\rightarrow$ `(0..*) DataTelemetri`: Satu perangkat sensor mencatat seluruh rangkaian pembacaan suhu & kelembapan.
- `DataTelemetri (1)` $\rightarrow$ `(0..*) Notifikasi`: Satu data telemetri yang melanggar batas aman dapat memicu pengiriman pesan ke kanal WhatsApp dan Telegram (`telemetriId` bersifat *nullable* karena ringkasan harian dari Cron Job tidak terikat pada satu baris telemetri tunggal).
- `User`: Entitas independen untuk autentikasi dan otorisasi peran (`SUPERADMIN` / `CLIENT`) dalam mengelola operasional gudang.

---

## 3. Kamus Data (*Data Dictionary* — 9 Tabel & 2 Enum)

### Enumerasi (*Enums*)
| Nama Enum | Nilai Valid | Keterangan |
| :--- | :--- | :--- |
| **`Role`** | `SUPERADMIN`, `CLIENT` | `SUPERADMIN` memiliki akses penuh termasuk menu Kelola User; `CLIENT` adalah Pengelola Gudang. |
| **`StatusKondisi`** | `BELUM_TERPANTAU`, `AMAN`, `BAHAYA`, `OFFLINE` | Siklus status gudang sesuai Statechart Diagram. |

### 3.1 Tabel `User`
Menyimpan akun pengguna aplikasi web beserta peran dan status keaktifannya.
| Kolom | Tipe Data | Constraint | Default | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `Int` | PK, Auto Increment | - | Identitas unik pengguna |
| `nama` | `String` | Not Null | - | Nama lengkap pengguna |
| `email` | `String` | Unique, Not Null | - | Alamat email untuk login |
| `password` | `String` | Not Null | - | Kata sandi ter-*hash* (`bcryptjs`) |
| `role` | `Role` | Not Null | `CLIENT` | Peran akses pengguna |
| `statusAktif` | `Boolean` | Not Null | `true` | Status akun (`true` = Aktif, `false` = Nonaktif) |
| `createdAt` | `DateTime` | Not Null | `now()` | Waktu pembuatan akun |
| `updatedAt` | `DateTime` | Not Null | `@updatedAt` | Waktu pembaruan terakhir |

### 3.2 Tabel `Gudang`
Menyimpan profil gudang pertanian utama (dibatasi **1 baris data**).
| Kolom | Tipe Data | Constraint | Default | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `Int` | PK, Auto Increment | - | Identitas unik gudang |
| `namaGudang` | `String` | Not Null | - | Nama gudang (mis. `"Gudang Pertanian Utama"`) |
| `lokasi` | `String` | Not Null | - | Lokasi fisik gudang |
| `jenisKomoditas` | `String` | Not Null | - | Komoditas yang disimpan (mis. `"Bawang Merah & Gabah"`) |
| `statusKondisi` | `StatusKondisi` | Not Null | `BELUM_TERPANTAU` | Status evaluasi terkini gudang |
| `updatedAt` | `DateTime` | Not Null | `@updatedAt` | Waktu perubahan status terakhir |

### 3.3 Tabel `NodeSensor`
Menyimpan identitas dan kredensial autentikasi perangkat keras IoT (dibatasi **1 baris data**).
| Kolom | Tipe Data | Constraint | Default | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `Int` | PK, Auto Increment | - | Identitas unik node sensor |
| `gudangId` | `Int` | FK (`Gudang.id`), Unique | - | Relasi 1:1 ke gudang utama |
| `kodePerangkat` | `String` | Unique, Not Null | `"ESP32-GUDANG-01"` | ID perangkat yang dikirim pada field `device_id` |
| `tipeSensor` | `String` | Not Null | `"DHT22"` | Spesifikasi modul sensor lingkungan |
| `deviceToken` | `String` | Unique, Not Null | - | Token statis untuk validasi header `x-device-token` |
| `waktuTerakhirAktif` | `DateTime` | Nullable | `null` | Stempel waktu server saat paket terakhir diterima (acuan deteksi *Offline* > 18 menit) |

### 3.4 Tabel `DataTelemetri`
Menyimpan seluruh riwayat pembacaan suhu dan kelembapan dari ESP32.
| Kolom | Tipe Data | Constraint | Default | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `Int` | PK, Auto Increment | - | Identitas unik rekaman telemetri |
| `sensorId` | `Int` | FK (`NodeSensor.id`), Not Null | - | Referensi ke perangkat pengirim |
| `suhu` | `Float` | Not Null | - | Nilai suhu udara dalam °C (`-40.0` s.d. `80.0`) |
| `kelembapan` | `Float` | Not Null | - | Nilai kelembapan relatif dalam % (`0.0` s.d. `100.0`) |
| `isAlert` | `Boolean` | Not Null | `false` | Penanda apakah data melampaui batas aman |
| `statusEvaluasi` | `String` | Not Null | `"Aman"` | Label status (`"Aman"` atau `"Lewati Batas Aman"`) |
| `waktuPencatatan` | `DateTime` | Not Null, Indexed | `now()` | Waktu pencatatan sisi server (`Asia/Jakarta`) |

### 3.5 Tabel `Threshold`
Menyimpan konfigurasi batas minimum dan maksimum suhu serta kelembapan aman.
| Kolom | Tipe Data | Constraint | Default | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `Int` | PK, Auto Increment | - | Identitas unik konfigurasi threshold |
| `gudangId` | `Int` | FK (`Gudang.id`), Unique | - | Relasi 1:1 ke gudang utama |
| `suhuMinimum` | `Float` | Not Null | `18.0` | Batas bawah suhu aman (°C) |
| `suhuMaksimum` | `Float` | Not Null | `30.0` | Batas atas suhu aman (°C) |
| `kelembapanMinimum` | `Float` | Not Null | `55.0` | Batas bawah kelembapan aman (%) |
| `kelembapanMaksimum` | `Float` | Not Null | `70.0` | Batas atas kelembapan aman (%) |
| `jedaCooldownMenit` | `Int` | Not Null | `10` | Jeda minimal antar-notifikasi peringatan (menit) |
| `updatedAt` | `DateTime` | Not Null | `@updatedAt` | Waktu perubahan konfigurasi terakhir |

### 3.6 Tabel `KontakNotifikasi`
Menyimpan nomor WhatsApp dan Telegram Chat ID penerima peringatan dini.
| Kolom | Tipe Data | Constraint | Default | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `Int` | PK, Auto Increment | - | Identitas unik kontak |
| `gudangId` | `Int` | FK (`Gudang.id`), Not Null | - | Relasi ke gudang utama |
| `namaKontak` | `String` | Not Null | - | Nama penerima kontak |
| `nomorWhatsApp` | `String` | Nullable | `null` | Nomor WhatsApp format internasional (`+62...`) |
| `whatsappAktif` | `Boolean` | Not Null | `true` | Status aktif kanal WhatsApp |
| `telegramChatId` | `String` | Nullable | `null` | ID numerik chat Telegram penerima bot |
| `telegramAktif` | `Boolean` | Not Null | `true` | Status aktif kanal Telegram |
| `updatedAt` | `DateTime` | Not Null | `@updatedAt` | Waktu pembaruan kontak terakhir |

### 3.7 Tabel `Notifikasi`
Mencatat riwayat pengiriman pesan peringatan dini maupun ringkasan laporan harian ke bot eksternal.
| Kolom | Tipe Data | Constraint | Default | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `Int` | PK, Auto Increment | - | Identitas unik log notifikasi |
| `telemetriId` | `Int` | FK (`DataTelemetri.id`), Nullable | `null` | Referensi data pemicu (null jika ringkasan harian) |
| `pesan` | `String` | Not Null (`@db.Text`) | - | Isi pesan peringatan atau ringkasan yang dikirim |
| `kanal` | `String` | Not Null | - | Kanal pengiriman (`"WhatsApp"` atau `"Telegram"`) |
| `waktuKirim` | `DateTime` | Not Null, Indexed | `now()` | Waktu eksekusi pengiriman (acuan hitung cooldown 10 menit) |
| `statusPengiriman` | `String` | Not Null | - | Status hasil kirim (`"Terkirim"` atau `"Gagal"`) |

### 3.8 Tabel `CatatanKejadian`
Menyimpan rekam jejak peristiwa sistem secara otomatis (tanpa input manual pengguna).
| Kolom | Tipe Data | Constraint | Default | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `Int` | PK, Auto Increment | - | Identitas unik catatan kejadian |
| `gudangId` | `Int` | FK (`Gudang.id`), Not Null | - | Relasi ke gudang utama |
| `kategori` | `String` | Not Null, Indexed | - | Kategori filter (`"Sensor"`, `"Sistem"`, `"Peringatan"`) |
| `judul` | `String` | Not Null | - | Judul ringkas kejadian |
| `deskripsi` | `String` | Not Null | - | Detail nilai atau perubahan yang terjadi |
| `waktuKejadian` | `DateTime` | Not Null, Indexed | `now()` | Waktu kejadian tercatat |

### 3.9 Tabel `Laporan`
Menyimpan riwayat ekspor dokumen rekapitulasi CSV dan PDF yang diunduh pengguna.
| Kolom | Tipe Data | Constraint | Default | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `Int` | PK, Auto Increment | - | Identitas unik riwayat ekspor |
| `gudangId` | `Int` | FK (`Gudang.id`), Not Null | - | Relasi ke gudang utama |
| `tanggalMulai` | `DateTime` | Not Null | - | Batas awal periode data yang diekspor |
| `tanggalAkhir` | `DateTime` | Not Null | - | Batas akhir periode data yang diekspor |
| `formatFile` | `String` | Not Null | - | Format berkas (`"CSV"` atau `"PDF"`) |
| `tanggalDibuat` | `DateTime` | Not Null | `now()` | Waktu pengunduhan laporan |

---

## 4. Referensi Skema Prisma Lengkap (`prisma/schema.prisma`)

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DIRECT_URL")
}

enum Role {
  SUPERADMIN
  CLIENT
}

enum StatusKondisi {
  BELUM_TERPANTAU
  AMAN
  BAHAYA
  OFFLINE
}

model User {
  id          Int      @id @default(autoincrement())
  nama        String
  email       String   @unique
  password    String
  role        Role     @default(CLIENT)
  statusAktif Boolean  @default(true)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}

model Gudang {
  id               Int                @id @default(autoincrement())
  namaGudang       String
  lokasi           String
  jenisKomoditas   String
  statusKondisi    StatusKondisi      @default(BELUM_TERPANTAU)
  updatedAt        DateTime           @updatedAt
  nodeSensor       NodeSensor?
  threshold        Threshold?
  kontakNotifikasi KontakNotifikasi[]
  catatanKejadian  CatatanKejadian[]
  laporan          Laporan[]
}

model NodeSensor {
  id                 Int             @id @default(autoincrement())
  gudangId           Int             @unique
  kodePerangkat      String          @unique @default("ESP32-GUDANG-01")
  tipeSensor         String          @default("DHT22")
  deviceToken        String          @unique
  waktuTerakhirAktif DateTime?
  gudang             Gudang          @relation(fields: [gudangId], references: [id], onDelete: Cascade)
  dataTelemetri      DataTelemetri[]
}

model DataTelemetri {
  id              Int          @id @default(autoincrement())
  sensorId        Int
  suhu            Float
  kelembapan      Float
  isAlert         Boolean      @default(false)
  statusEvaluasi  String       @default("Aman")
  waktuPencatatan DateTime     @default(now())
  sensor          NodeSensor   @relation(fields: [sensorId], references: [id], onDelete: Cascade)
  notifikasi      Notifikasi[]

  @@index([waktuPencatatan])
  @@index([sensorId, waktuPencatatan])
}

model Threshold {
  id                 Int      @id @default(autoincrement())
  gudangId           Int      @unique
  suhuMinimum        Float    @default(18.0)
  suhuMaksimum       Float    @default(30.0)
  kelembapanMinimum  Float    @default(55.0)
  kelembapanMaksimum Float    @default(70.0)
  jedaCooldownMenit  Int      @default(10)
  updatedAt          DateTime @updatedAt
  gudang             Gudang   @relation(fields: [gudangId], references: [id], onDelete: Cascade)
}

model KontakNotifikasi {
  id             Int      @id @default(autoincrement())
  gudangId       Int
  namaKontak     String
  nomorWhatsApp  String?
  whatsappAktif  Boolean  @default(true)
  telegramChatId String?
  telegramAktif  Boolean  @default(true)
  updatedAt      DateTime @updatedAt
  gudang         Gudang   @relation(fields: [gudangId], references: [id], onDelete: Cascade)
}

model Notifikasi {
  id               Int            @id @default(autoincrement())
  telemetriId      Int?
  pesan            String         @db.Text
  kanal            String
  waktuKirim       DateTime       @default(now())
  statusPengiriman String
  telemetri        DataTelemetri? @relation(fields: [telemetriId], references: [id], onDelete: SetNull)

  @@index([statusPengiriman, waktuKirim])
}

model CatatanKejadian {
  id            Int      @id @default(autoincrement())
  gudangId      Int
  kategori      String
  judul         String
  deskripsi     String
  waktuKejadian DateTime @default(now())
  gudang        Gudang   @relation(fields: [gudangId], references: [id], onDelete: Cascade)

  @@index([waktuKejadian])
  @@index([kategori])
}

model Laporan {
  id            Int      @id @default(autoincrement())
  gudangId      Int
  tanggalMulai  DateTime
  tanggalAkhir  DateTime
  formatFile    String
  tanggalDibuat DateTime @default(now())
  gudang        Gudang   @relation(fields: [gudangId], references: [id], onDelete: Cascade)
}

```

---

## 5. Spesifikasi Data Awal (*Seeding* — `prisma/seed.ts`)

Skrip *seeding* wajib bersifat *idempotent* (`upsert`) agar aman dijalankan ulang tanpa menduplikasi data:

1. **User Superadmin:** `email = "admin@sipetani.id"`, `nama = "Administrator SIPETANI"`, `password = hash("admin123")`, `role = SUPERADMIN`.
2. **User Client:** `email = "nuryati@sipetani.id"`, `nama = "Ibu Nuryati"`, `password = hash("client123")`, `role = CLIENT`.
3. **Gudang Utama (`id = 1`):** `namaGudang = "Gudang Pertanian Utama"`, `lokasi = "Gudang Lokal Ibu Nuryati"`, `jenisKomoditas = "Bawang Merah & Gabah Kering Giling"`, `statusKondisi = BELUM_TERPANTAU`.
4. **NodeSensor (`gudangId = 1`):** `kodePerangkat = "ESP32-GUDANG-01"`, `tipeSensor = "DHT22"`, `deviceToken = process.env.DEVICE_API_TOKEN || "TOKEN_RAHASIA_PERANGKAT"`.
5. **Threshold (`gudangId = 1`):** `suhuMinimum = 18.0`, `suhuMaksimum = 30.0`, `kelembapanMinimum = 55.0`, `kelembapanMaksimum = 70.0`, `jedaCooldownMenit = 10`.
6. **KontakNotifikasi (`gudangId = 1`):** `namaKontak = "Ibu Nuryati"`, `nomorWhatsApp = "+6281234567890"`, `whatsappAktif = true`, `telegramChatId = ""`, `telegramAktif = true`.

---

## 6. Proyeksi Kapasitas Penyimpanan (Capacity Planning)

* **Laju Pertumbuhan Data:** Dengan interval pengiriman ESP32 setiap 6 menit ($240\text{ baris/hari}$ atau $87.600\text{ baris/tahun}$), total pertumbuhan seluruh tabel (termasuk indeks dan skenario terburuk notifikasi) adalah **$\pm 29\text{ MB/tahun}$**.
* **Utilisasi Supabase Free Plan (500 MB):**
* *Overhead* sistem database awal: $\pm 100\text{ MB}$.
* Tahun ke-1: **$\pm 129\text{ MB}$** ($26\%$ dari batas 500 MB).
* Tahun ke-5: **$\pm 245\text{ MB}$** ($49\%$ dari batas 500 MB).



```



```