# SIPETANI — IoT Gudang Presisi

SIPETANI adalah aplikasi web terintegrasi perangkat Internet of Things (IoT) untuk memantau kondisi suhu (°C) dan kelembapan udara (%) pada gudang penyimpanan pascapanen secara *real-time* 24/7, memberikan peringatan dini (*early warning system*) via WhatsApp dan Telegram, serta menyediakan pencatatan kejadian otomatis dan ekspor laporan (CSV & PDF).

## Stack Teknologi
- **Frontend & Backend:** Next.js 15 (App Router, TypeScript strict), Tailwind CSS
- **Database & ORM:** Prisma ORM v6, PostgreSQL (Supabase dengan Supavisor Transaction Pooler)
- **Ekspor & Grafik:** Recharts, jsPDF, jsPDF-AutoTable
- **Hosting & Cron:** Vercel (Serverless & Vercel Cron Jobs)

---

## Panduan Menjalankan Proyek Secara Lokal

1. **Clone repositori dan pasang dependensi:**
   ```bash
   npm install
   ```

2. **Konfigurasi Environment Variables (.env):**
   Buat file `.env` di root direktori dengan parameter berikut:
   ```env
   DATABASE_URL="postgresql://postgres:[PASSWORD]@db.[PROJECT_REF].supabase.co:6543/postgres?pgbouncer=true&connection_limit=1"
   DIRECT_URL="postgresql://postgres:[PASSWORD]@db.[PROJECT_REF].supabase.co:5432/postgres"
   AUTH_SECRET="your-secure-auth-secret-key"
   DEVICE_API_TOKEN="your-device-api-token"
   CRON_SECRET="your-cron-secret-token"
   TELEGRAM_BOT_TOKEN="your-telegram-bot-token"
   WHATSAPP_GATEWAY_URL="https://your-whatsapp-gateway.com/send"
   WHATSAPP_GATEWAY_TOKEN="your-whatsapp-gateway-token"
   ```

3. **Inisialisasi & Migrasi Database Prisma:**
   ```bash
   npx prisma db push
   npx prisma db seed
   ```

4. **Jalankan Server Pengembangan Lokal:**
   ```bash
   npm run dev
   ```
   Buka [http://localhost:3000](http://localhost:3000) di browser.

---

## Daftar Lengkap Environment Variables Vercel

| Variabel | Keterangan | Contoh / Format |
| :--- | :--- | :--- |
| `DATABASE_URL` | Supavisor Transaction Pooler URL (port 6543) | `postgresql://...:6543/postgres?pgbouncer=true&connection_limit=1` |
| `DIRECT_URL` | Direct PostgreSQL URL untuk migrasi (port 5432) | `postgresql://...:5432/postgres` |
| `AUTH_SECRET` | Kunci enkripsi JWT sesi login | *Random secure string* |
| `DEVICE_API_TOKEN` | Token otentikasi sensor ESP32 (`x-device-token`) | *Random secure token* |
| `CRON_SECRET` | Token otorisasi Vercel Cron (`Authorization: Bearer`) | *Random secure token* |
| `TELEGRAM_BOT_TOKEN` | Token Telegram Bot untuk pengiriman notifikasi | *Bot token dari @BotFather* |
| `WHATSAPP_GATEWAY_URL` | URL Endpoint WhatsApp Gateway API | `https://api.fonnte.com/send` |
| `WHATSAPP_GATEWAY_TOKEN` | Token API WhatsApp Gateway | *Bearer token gateway* |

---

## Uji Coba Endpoint Telemetri IoT (`curl`)

```bash
curl -X POST http://localhost:3000/api/telemetry \
  -H "Content-Type: application/json" \
  -H "x-device-token: YOUR_DEVICE_API_TOKEN" \
  -d '{"device_id":"ESP32-GUDANG-01","suhu":29.4,"kelembapan":67.5}'
```

