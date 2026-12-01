-- CreateEnum
CREATE TYPE "Role" AS ENUM ('SUPERADMIN', 'CLIENT');

-- CreateEnum
CREATE TYPE "StatusKondisi" AS ENUM ('BELUM_TERPANTAU', 'AMAN', 'BAHAYA', 'OFFLINE');

-- CreateTable
CREATE TABLE "User" (
    "id" SERIAL NOT NULL,
    "nama" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'CLIENT',
    "statusAktif" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Gudang" (
    "id" SERIAL NOT NULL,
    "namaGudang" TEXT NOT NULL,
    "lokasi" TEXT NOT NULL,
    "jenisKomoditas" TEXT NOT NULL,
    "statusKondisi" "StatusKondisi" NOT NULL DEFAULT 'BELUM_TERPANTAU',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Gudang_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NodeSensor" (
    "id" SERIAL NOT NULL,
    "gudangId" INTEGER NOT NULL,
    "kodePerangkat" TEXT NOT NULL DEFAULT 'ESP32-GUDANG-01',
    "tipeSensor" TEXT NOT NULL DEFAULT 'DHT22',
    "deviceToken" TEXT NOT NULL,
    "waktuTerakhirAktif" TIMESTAMP(3),

    CONSTRAINT "NodeSensor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DataTelemetri" (
    "id" SERIAL NOT NULL,
    "sensorId" INTEGER NOT NULL,
    "suhu" DOUBLE PRECISION NOT NULL,
    "kelembapan" DOUBLE PRECISION NOT NULL,
    "isAlert" BOOLEAN NOT NULL DEFAULT false,
    "statusEvaluasi" TEXT NOT NULL DEFAULT 'Aman',
    "waktuPencatatan" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DataTelemetri_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Threshold" (
    "id" SERIAL NOT NULL,
    "gudangId" INTEGER NOT NULL,
    "suhuMinimum" DOUBLE PRECISION NOT NULL DEFAULT 18.0,
    "suhuMaksimum" DOUBLE PRECISION NOT NULL DEFAULT 30.0,
    "kelembapanMinimum" DOUBLE PRECISION NOT NULL DEFAULT 55.0,
    "kelembapanMaksimum" DOUBLE PRECISION NOT NULL DEFAULT 70.0,
    "jedaCooldownMenit" INTEGER NOT NULL DEFAULT 10,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Threshold_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KontakNotifikasi" (
    "id" SERIAL NOT NULL,
    "gudangId" INTEGER NOT NULL,
    "namaKontak" TEXT NOT NULL,
    "nomorWhatsApp" TEXT,
    "whatsappAktif" BOOLEAN NOT NULL DEFAULT true,
    "telegramChatId" TEXT,
    "telegramAktif" BOOLEAN NOT NULL DEFAULT true,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "KontakNotifikasi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notifikasi" (
    "id" SERIAL NOT NULL,
    "telemetriId" INTEGER,
    "pesan" TEXT NOT NULL,
    "kanal" TEXT NOT NULL,
    "waktuKirim" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "statusPengiriman" TEXT NOT NULL,

    CONSTRAINT "Notifikasi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CatatanKejadian" (
    "id" SERIAL NOT NULL,
    "gudangId" INTEGER NOT NULL,
    "kategori" TEXT NOT NULL,
    "judul" TEXT NOT NULL,
    "deskripsi" TEXT NOT NULL,
    "waktuKejadian" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CatatanKejadian_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Laporan" (
    "id" SERIAL NOT NULL,
    "gudangId" INTEGER NOT NULL,
    "tanggalMulai" TIMESTAMP(3) NOT NULL,
    "tanggalAkhir" TIMESTAMP(3) NOT NULL,
    "formatFile" TEXT NOT NULL,
    "tanggalDibuat" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Laporan_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "NodeSensor_gudangId_key" ON "NodeSensor"("gudangId");

-- CreateIndex
CREATE UNIQUE INDEX "NodeSensor_kodePerangkat_key" ON "NodeSensor"("kodePerangkat");

-- CreateIndex
CREATE UNIQUE INDEX "NodeSensor_deviceToken_key" ON "NodeSensor"("deviceToken");

-- CreateIndex
CREATE INDEX "DataTelemetri_waktuPencatatan_idx" ON "DataTelemetri"("waktuPencatatan");

-- CreateIndex
CREATE INDEX "DataTelemetri_sensorId_waktuPencatatan_idx" ON "DataTelemetri"("sensorId", "waktuPencatatan");

-- CreateIndex
CREATE UNIQUE INDEX "Threshold_gudangId_key" ON "Threshold"("gudangId");

-- CreateIndex
CREATE INDEX "Notifikasi_statusPengiriman_waktuKirim_idx" ON "Notifikasi"("statusPengiriman", "waktuKirim");

-- CreateIndex
CREATE INDEX "CatatanKejadian_waktuKejadian_idx" ON "CatatanKejadian"("waktuKejadian");

-- CreateIndex
CREATE INDEX "CatatanKejadian_kategori_idx" ON "CatatanKejadian"("kategori");

-- AddForeignKey
ALTER TABLE "NodeSensor" ADD CONSTRAINT "NodeSensor_gudangId_fkey" FOREIGN KEY ("gudangId") REFERENCES "Gudang"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DataTelemetri" ADD CONSTRAINT "DataTelemetri_sensorId_fkey" FOREIGN KEY ("sensorId") REFERENCES "NodeSensor"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Threshold" ADD CONSTRAINT "Threshold_gudangId_fkey" FOREIGN KEY ("gudangId") REFERENCES "Gudang"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KontakNotifikasi" ADD CONSTRAINT "KontakNotifikasi_gudangId_fkey" FOREIGN KEY ("gudangId") REFERENCES "Gudang"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notifikasi" ADD CONSTRAINT "Notifikasi_telemetriId_fkey" FOREIGN KEY ("telemetriId") REFERENCES "DataTelemetri"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CatatanKejadian" ADD CONSTRAINT "CatatanKejadian_gudangId_fkey" FOREIGN KEY ("gudangId") REFERENCES "Gudang"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Laporan" ADD CONSTRAINT "Laporan_gudangId_fkey" FOREIGN KEY ("gudangId") REFERENCES "Gudang"("id") ON DELETE CASCADE ON UPDATE CASCADE;
