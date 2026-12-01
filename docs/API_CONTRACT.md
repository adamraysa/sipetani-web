

```markdown
# API Contract — SIPETANI v1.0
## Sistem Pemantauan Suhu dan Kelembapan Gudang Pertanian Berbasis IoT

- **Base URL (Lokal):** `http://localhost:3000`
- **Base URL (Produksi):** `https://<domain-proyek>.vercel.app`
- **Format Data:** `application/json` (UTF-8)
- **Zona Waktu Baku:** `Asia/Jakarta` (WIB / UTC+7)

### Konvensi Format Respon Standar
Setiap endpoint mengembalikan struktur JSON konsisten:
- **Sukses:**
  ```json
  {
    "status": "success",
    "message": "Keterangan singkat",
    "data": { }
  }

```

* **Error:**
```json
{
  "status": "error",
  "message": "Pesan kesalahan yang jelas"
}

```



---

## BAGIAN A: API TELEMETRI IOT (ESP32 $\rightarrow$ SERVER)

### 1. `POST /api/telemetry`

Menerima data pembacaan suhu dan kelembapan dari node sensor tunggal `ESP32-GUDANG-01`, mengevaluasi ambang batas (*threshold*), memperbarui status gudang, mencatat log kejadian otomatis, dan memicu notifikasi peringatan dini.

#### Aturan Operasional Terkunci

* **Interval Kirim ESP32:** Setiap **6 menit (360 detik)**.
* **HTTP Timeout ESP32:** **15 detik** (antisipasi *cold start* Vercel).
* **Batas Deteksi Offline:** **> 18 menit (1.080 detik)** sejak `waktuTerakhirAktif`.
* **Jeda Notifikasi (*Cooldown*):** **10 menit** antar-peringatan yang berhasil terkirim.
* **Stempel Waktu:** Dicatat otomatis oleh server (`Asia/Jakarta`); ESP32 tidak mengirim timestamp.

#### Request Headers

```http
POST /api/telemetry HTTP/1.1
Host: <domain-proyek>.vercel.app
Content-Type: application/json
x-device-token: <DEVICE_API_TOKEN>

```

#### Request Body

```json
{
  "device_id": "ESP32-GUDANG-01",
  "suhu": 29.4,
  "kelembapan": 67.5
}

```

| Field | Tipe | Wajib | Aturan Validasi |
| --- | --- | --- | --- |
| `device_id` | `string` | Ya | Harus cocok dengan `NodeSensor.kodePerangkat` (`"ESP32-GUDANG-01"`). |
| `suhu` | `number` | Ya | Tipe angka valid (bukan `NaN`/`null`), rentang fisik DHT22: `-40.0` s.d. `80.0` (°C). |
| `kelembapan` | `number` | Ya | Tipe angka valid (bukan `NaN`/`null`), rentang fisik DHT22: `0.0` s.d. `100.0` (%). |

#### Alur Proses Backend (*Side Effects*)

1. Validasi method `POST`, header `x-device-token`, kecocokan `device_id`, dan rentang angka DHT22.
2. Cek apakah gudang sebelumnya berstatus `OFFLINE` atau selisih `now() - waktuTerakhirAktif > 18 menit`. Jika ya, buat entri otomatis di `CatatanKejadian` (kategori: `"Sensor"`, judul: `"Sensor kembali online"`).
3. Evaluasi nilai terhadap `Threshold` aktif:
* `AMAN` (`statusEvaluasi = "Aman"`, `isAlert = false`): `suhuMinimum <= suhu <= suhuMaksimum` **DAN** `kelembapanMinimum <= kelembapan <= kelembapanMaksimum`.
* `BAHAYA` (`statusEvaluasi = "Lewati Batas Aman"`, `isAlert = true`): Salah satu atau kedua parameter berada di luar batas aman.


4. Simpan baris baru ke `DataTelemetri`, perbarui `NodeSensor.waktuTerakhirAktif = now()`, dan perbarui `Gudang.statusKondisi`.
5. Jika status berubah (`AMAN` $\rightarrow$ `BAHAYA` atau `BAHAYA` $\rightarrow$ `AMAN`), buat entri otomatis di `CatatanKejadian` (kategori: `"Sensor"`).
6. Jika hasil evaluasi `BAHAYA`, cek `Notifikasi` terakhir dengan `statusPengiriman = "Terkirim"`. Jika belum ada atau jedanya $\ge$ `jedaCooldownMenit` (10 menit), kirim pesan peringatan + rekomendasi tindakan ke kontak WhatsApp & Telegram aktif, simpan ke tabel `Notifikasi`, dan catat ke `CatatanKejadian` (kategori: `"Peringatan"`).

#### Response `201 Created`

```json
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

```

*(Catatan: `status_gudang` bernilai `"Aman"` atau `"Bahaya"`).*

#### Kode Error HTTP

| Kode | Kondisi | Contoh Respon JSON |
| --- | --- | --- |
| **`400`** | JSON rusak atau field wajib tidak lengkap | `{"status":"error","message":"Payload JSON tidak valid atau field tidak lengkap"}` |
| **`401`** | `x-device-token` kosong/salah atau `device_id` tidak dikenal | `{"status":"error","message":"Token perangkat tidak valid"}` |
| **`405`** | Menggunakan method selain `POST` | `{"status":"error","message":"Method tidak diizinkan"}` |
| **`422`** | Nilai `NaN`, bukan angka, atau di luar rentang fisik DHT22 | `{"status":"error","message":"Nilai suhu atau kelembapan di luar rentang sensor"}` |
| **`500`** | Kegagalan internal server atau database | `{"status":"error","message":"Terjadi kesalahan pada server"}` |

#### Perintah Uji Mandiri (cURL)

```bash
curl -X POST http://localhost:3000/api/telemetry \
  -H "Content-Type: application/json" \
  -H "x-device-token: TOKEN_RAHASIA_PERANGKAT" \
  -d '{"device_id":"ESP32-GUDANG-01","suhu":29.4,"kelembapan":67.5}'

```

---

## BAGIAN B: API AUTENTIKASI & SESI WEB

### 2. `POST /api/auth/login`

Memvalidasi kredensial pengguna (`SUPERADMIN` atau `CLIENT`) dan menyetel HTTP-only session cookie.

* **Request Body:**
```json
{
  "email": "nuryati@sipetani.id",
  "password": "client123"
}

```


* **Response `200 OK`:**
```json
{
  "status": "success",
  "message": "Login berhasil",
  "data": {
    "id": 2,
    "nama": "Ibu Nuryati",
    "email": "nuryati@sipetani.id",
    "role": "CLIENT"
  }
}

```


* **Error Responses:**
* `401 Unauthorized`: Email tidak ditemukan atau kata sandi salah.
* `403 Forbidden`: Akun berstatus nonaktif (`statusAktif = false`).



### 3. `POST /api/auth/logout`

Menghapus session cookie pengguna aktif.

* **Response `200 OK`:** `{"status":"success","message":"Logout berhasil"}`

---

## BAGIAN C: API PEMANTAUAN, PERINGATAN & CATATAN KEJADIAN

*Seluruh endpoint pada Bagian C, D, E, dan F mewajibkan cookie sesi login yang valid (jika tidak ada sesi, kembalikan `401 Unauthorized`).*

### 4. `GET /api/dashboard`

Mengambil ringkasan data *real-time*, mengevaluasi status koneksi *offline* secara *on-demand*, serta mengambil titik grafik historis dan 4 kejadian terbaru.

* **Query Parameters:**
* `range` (opsional, default `"24h"`): `"24h"` | `"7d"` | `"30d"`


* **Logika Evaluasi Koneksi Sensor (On-Demand):**
* Jika `waktuTerakhirAktif == null`: `sensorOnline = false`, `statusGudang = "BELUM_TERPANTAU"`.
* Jika `now() - waktuTerakhirAktif > 18 menit`: `sensorOnline = false`, `statusGudang = "OFFLINE"`.
* Jika `now() - waktuTerakhirAktif <= 18 menit`: `sensorOnline = true`, `statusGudang = Gudang.statusKondisi` (`"AMAN"` atau `"BAHAYA"`).


* **Response `200 OK`:**
```json
{
  "status": "success",
  "data": {
    "sensorOnline": true,
    "statusGudang": "AMAN",
    "terakhirDiperbarui": "2026-12-01T17:30:00+07:00",
    "telemetriTerkini": {
      "suhu": 29.4,
      "kelembapan": 67.5,
      "suhuAman": true,
      "kelembapanAman": true
    },
    "threshold": {
      "suhuMinimum": 18.0,
      "suhuMaksimum": 30.0,
      "kelembapanMinimum": 55.0,
      "kelembapanMaksimum": 70.0
    },
    "grafikTren": [
      { "waktu": "00.00", "timestamp": "2026-12-01T00:00:00+07:00", "suhu": 28.1, "kelembapan": 65.0 },
      { "waktu": "06.00", "timestamp": "2026-12-01T06:00:00+07:00", "suhu": 27.5, "kelembapan": 68.2 }
    ],
    "kejadianTerbaru": [
      {
        "id": 12,
        "kategori": "Sensor",
        "judul": "Kondisi kembali aman",
        "deskripsi": "Suhu turun ke 29,4 °C",
        "waktuKejadian": "2026-12-01T17:30:00+07:00"
      }
    ]
  }
}

```



### 5. `GET /api/peringatan`

Mengambil informasi pelanggaran batas aman aktif, daftar 3 rekomendasi tindakan manual, dan riwayat peringatan 7 hari terakhir.

* **Response `200 OK`:**
```json
{
  "status": "success",
  "data": {
    "peringatanAktif": {
      "sedangBahaya": false,
      "parameter": null,
      "nilaiTerukur": null,
      "batasAman": null,
      "waktuKejadian": null
    },
    "rekomendasiTindakan": [
      { "nomor": "01", "judul": "Periksa ventilasi gudang", "deskripsi": "Pastikan saluran udara tidak tertutup." },
      { "nomor": "02", "judul": "Buka ventilasi / nyalakan exhaust", "deskripsi": "Lakukan secara manual." },
      { "nomor": "03", "judul": "Periksa kondisi komoditas", "deskripsi": "Periksa tanda kelembaban berlebih." }
    ],
    "riwayatPeringatan": [
      {
        "id": 10,
        "parameter": "Kelembapan",
        "nilai": "72%",
        "waktuKejadian": "2026-12-01T08:14:00+07:00",
        "status": "Ditangani"
      }
    ]
  }
}

```



### 6. `GET /api/catatan-kejadian`

Mengambil seluruh linimasa log sistem yang tercatat otomatis.

* **Query Parameters:**
* `kategori` (opsional, default `"Semua"`): `"Semua"` | `"Sensor"` | `"Sistem"` | `"Peringatan"`


* **Response `200 OK`:**
```json
{
  "status": "success",
  "data": [
    {
      "id": 12,
      "kategori": "Sensor",
      "judul": "Kondisi kembali aman",
      "deskripsi": "Suhu turun ke 29,4 °C",
      "waktuKejadian": "2026-12-01T10:06:00+07:00"
    },
    {
      "id": 11,
      "kategori": "Sistem",
      "judul": "Kontak notifikasi diperbarui",
      "deskripsi": "Kontak notifikasi diperbarui oleh pengelola",
      "waktuKejadian": "2026-12-01T09:42:00+07:00"
    }
  ]
}

```



---

## BAGIAN D: API KONFIGURASI (THRESHOLD & KONTAK NOTIFIKASI)

### 7. `GET /api/threshold` & `PUT /api/threshold`

Membaca dan memperbarui ambang batas aman suhu dan kelembapan gudang.

* **Request Body (`PUT`):**
```json
{
  "suhuMinimum": 18.0,
  "suhuMaksimum": 30.0,
  "kelembapanMinimum": 55.0,
  "kelembapanMaksimum": 70.0
}

```


* **Validasi (`PUT`):**
* Wajib memenuhi `suhuMinimum < suhuMaksimum` dan `kelembapanMinimum < kelembapanMaksimum` (jika melanggar, kembalikan `422 Unprocessable Entity` dengan pesan `"Nilai minimum harus lebih kecil dari nilai maksimum"`).
* Setelah berhasil disimpan, backend otomatis membuat entri di `CatatanKejadian` (kategori: `"Sistem"`, judul: `"Threshold diperbarui"`).


* **Response `200 OK`:**
```json
{
  "status": "success",
  "message": "Batas sensor berhasil diperbarui",
  "data": {
    "id": 1,
    "suhuMinimum": 18.0,
    "suhuMaksimum": 30.0,
    "kelembapanMinimum": 55.0,
    "kelembapanMaksimum": 70.0,
    "jedaCooldownMenit": 10
  }
}

```



### 8. `GET /api/kontak` & `PUT /api/kontak`

Membaca dan memperbarui penerima notifikasi peringatan dini (WhatsApp dan Telegram Chat ID).

* **Request Body (`PUT`):**
```json
{
  "namaKontak": "Pengelola Gudang Utama",
  "nomorWhatsApp": "+6281234567890",
  "whatsappAktif": true,
  "telegramChatId": "123456789",
  "telegramAktif": true
}

```


* **Validasi (`PUT`):**
* Minimal salah satu kanal (`nomorWhatsApp` atau `telegramChatId`) harus terisi.
* Setelah berhasil disimpan, backend otomatis membuat entri di `CatatanKejadian` (kategori: `"Sistem"`, judul: `"Kontak notifikasi diperbarui"`).


* **Response `200 OK`:** Mengembalikan objek `KontakNotifikasi` terbaru.

---

## BAGIAN E: API LAPORAN LOG (PRATINJAU & PENCATATAN EKSPOR)

### 9. `GET /api/laporan`

Mengambil data telemetri terfilter beserta ringkasan statistik untuk ditampilkan pada pratinjau tabel dan diekspor ke CSV/PDF.

* **Query Parameters:**
* `startDate` (`YYYY-MM-DD`, wajib)
* `endDate` (`YYYY-MM-DD`, wajib)
* `status` (`"Semua"` | `"Aman"` | `"Lewati Batas Aman"`, default `"Semua"`)
* `page` (number, default `1`)
* `limit` (number, default `10`; gunakan `limit=0` atau `all=true` saat mengambil seluruh baris untuk pembuatan berkas CSV/PDF)


* **Response `200 OK`:**
```json
{
  "status": "success",
  "data": {
    "items": [
      {
        "id": 1024,
        "suhu": 29.4,
        "kelembapan": 67.5,
        "statusEvaluasi": "Aman",
        "waktuPencatatan": "2026-12-01T10:00:00+07:00"
      }
    ],
    "ringkasan": {
      "totalData": 24,
      "suhuRataRata": 29.1,
      "suhuMin": 26.8,
      "suhuMaks": 31.2,
      "kelembapanRataRata": 68.4,
      "kelembapanMin": 60.0,
      "kelembapanMaks": 74.0,
      "jumlahBahaya": 2
    },
    "pagination": {
      "page": 1,
      "limit": 10,
      "totalItems": 24,
      "totalPages": 3
    }
  }
}

```



### 10. `POST /api/laporan`

Mencatat riwayat aktivitas pengunduhan laporan ke tabel `Laporan` setiap kali pengguna mengklik tombol **Unduh CSV** atau **Unduh PDF**.

* **Request Body:**
```json
{
  "tanggalMulai": "2026-12-01",
  "tanggalAkhir": "2026-12-01",
  "formatFile": "PDF"
}

```


* **Response `201 Created`:** Mengembalikan objek `Laporan` yang baru tersimpan.

---

## BAGIAN F: API MANAJEMEN PENGGUNA (KHUSUS `SUPERADMIN`)

*Jika pengguna yang memanggil endpoint di bawah ini memiliki `role !== "SUPERADMIN"`, server wajib mengembalikan **`403 Forbidden`**.*

### 11. `GET /api/users`

Mengambil daftar seluruh akun pengguna beserta statistik total akun dan jumlah akun aktif.

### 12. `POST /api/users`

Menambahkan akun pengguna baru.

* **Request Body:**
```json
{
  "nama": "Andi Pratama",
  "email": "andi@sipetani.id",
  "password": "password123",
  "role": "CLIENT"
}

```


* **Validasi:** Email harus unik (`409 Conflict` jika sudah terdaftar); password di-hash dengan `bcryptjs`.
* **Response `201 Created`:** Mengembalikan data user baru (tanpa field `password`).

### 13. `PATCH /api/users/[id]`

Memperbarui `role` (`"CLIENT"` / `"SUPERADMIN"`) atau `statusAktif` (`boolean`) pengguna.

* **Request Body:** `{"role": "SUPERADMIN", "statusAktif": true}`
* **Response `200 OK`:** Mengembalikan data user yang diperbarui.

### 14. `DELETE /api/users/[id]`

Menghapus akun pengguna secara permanen.

* **Validasi:** Dilarang menghapus akun milik diri sendiri yang sedang login (`400 Bad Request`).
* **Response `200 OK`:** `{"status":"success","message":"Pengguna berhasil dihapus"}`

---

## BAGIAN G: API PENJADWAL HARIAN (VERCEL CRON JOB)

### 15. `GET /api/cron/daily-summary`

Dipicu otomatis 1 kali per hari oleh Vercel Cron (`"0 0 * * *"` UTC = `07:00 WIB`) untuk mengirim rekapitulasi kondisi gudang 24 jam terakhir ke kontak WhatsApp dan Telegram yang aktif.

* **Request Header:**
```http
Authorization: Bearer <CRON_SECRET>

```


* **Logika Eksekusi:**
1. Verifikasi kecocokan `Authorization` dengan `process.env.CRON_SECRET` (`401 Unauthorized` jika tidak cocok).
2. Agregasi seluruh `DataTelemetri` dalam 24 jam terakhir (`suhu` & `kelembapan` rata-rata, minimum, maksimum, serta jumlah kejadian `Lewati Batas Aman`).
3. Jika `totalData === 0`, jangan kirim pesan ke bot dan kembalikan `200 OK` dengan keterangan `"Tidak ada data telemetri pada periode ini"`.
4. Jika `totalData > 0`, kirim ringkasan ke kontak aktif via `notifier.ts` dan catat ke tabel `Notifikasi`.


* **Response `200 OK`:**
```json
{
  "status": "success",
  "message": "Ringkasan laporan harian berhasil diproses",
  "data": {
    "totalData": 240,
    "suhuRataRata": 28.9,
    "kelembapanRataRata": 66.4,
    "jumlahBahaya": 1
  }
}

```



```

```