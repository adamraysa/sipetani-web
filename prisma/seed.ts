import { PrismaClient, Role, StatusKondisi } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding database...')

  // 1. Hash passwords
  const adminPassword = await bcrypt.hash('admin123', 10)
  const clientPassword = await bcrypt.hash('client123', 10)

  // 2. User Superadmin
  await prisma.user.upsert({
    where: { email: 'admin@sipetani.id' },
    update: {
      nama: 'Administrator SIPETANI',
      password: adminPassword,
      role: Role.SUPERADMIN,
      statusAktif: true,
    },
    create: {
      email: 'admin@sipetani.id',
      nama: 'Administrator SIPETANI',
      password: adminPassword,
      role: Role.SUPERADMIN,
      statusAktif: true,
    },
  })

  // 3. User Client
  await prisma.user.upsert({
    where: { email: 'nuryati@sipetani.id' },
    update: {
      nama: 'Ibu Nuryati',
      password: clientPassword,
      role: Role.CLIENT,
      statusAktif: true,
    },
    create: {
      email: 'nuryati@sipetani.id',
      nama: 'Ibu Nuryati',
      password: clientPassword,
      role: Role.CLIENT,
      statusAktif: true,
    },
  })

  // 4. Gudang Utama (id = 1)
  await prisma.gudang.upsert({
    where: { id: 1 },
    update: {
      namaGudang: 'Gudang Pertanian Utama',
      lokasi: 'Gudang Lokal Ibu Nuryati',
      jenisKomoditas: 'Bawang Merah & Gabah Kering Giling',
      statusKondisi: StatusKondisi.BELUM_TERPANTAU,
    },
    create: {
      id: 1,
      namaGudang: 'Gudang Pertanian Utama',
      lokasi: 'Gudang Lokal Ibu Nuryati',
      jenisKomoditas: 'Bawang Merah & Gabah Kering Giling',
      statusKondisi: StatusKondisi.BELUM_TERPANTAU,
    },
  })

  // 5. NodeSensor (gudangId = 1)
  const deviceToken = process.env.DEVICE_API_TOKEN || 'TOKEN_RAHASIA_PERANGKAT'
  await prisma.nodeSensor.upsert({
    where: { gudangId: 1 },
    update: {
      kodePerangkat: 'ESP32-GUDANG-01',
      tipeSensor: 'DHT22',
      deviceToken: deviceToken,
    },
    create: {
      gudangId: 1,
      kodePerangkat: 'ESP32-GUDANG-01',
      tipeSensor: 'DHT22',
      deviceToken: deviceToken,
    },
  })

  // 6. Threshold (gudangId = 1)
  await prisma.threshold.upsert({
    where: { gudangId: 1 },
    update: {
      suhuMinimum: 18.0,
      suhuMaksimum: 30.0,
      kelembapanMinimum: 55.0,
      kelembapanMaksimum: 70.0,
      jedaCooldownMenit: 10,
    },
    create: {
      gudangId: 1,
      suhuMinimum: 18.0,
      suhuMaksimum: 30.0,
      kelembapanMinimum: 55.0,
      kelembapanMaksimum: 70.0,
      jedaCooldownMenit: 10,
    },
  })

  // 7. KontakNotifikasi (id = 1)
  await prisma.kontakNotifikasi.upsert({
    where: { id: 1 },
    update: {
      gudangId: 1,
      namaKontak: 'Ibu Nuryati',
      nomorWhatsApp: '+6281234567890',
      whatsappAktif: true,
      telegramChatId: '',
      telegramAktif: true,
    },
    create: {
      id: 1,
      gudangId: 1,
      namaKontak: 'Ibu Nuryati',
      nomorWhatsApp: '+6281234567890',
      whatsappAktif: true,
      telegramChatId: '',
      telegramAktif: true,
    },
  })

  console.log('Seeding finished successfully.')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
