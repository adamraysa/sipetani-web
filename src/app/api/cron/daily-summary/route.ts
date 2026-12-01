import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { sendAlertNotification } from '@/lib/notifier'

export async function GET(request: Request) {
  try {
    const authHeader = request.headers.get('authorization')
    const cronSecret = process.env.CRON_SECRET || 'sipetani-cron-secret'

    if (!authHeader || authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ status: 'error', message: 'Unauthorized: Invalid CRON_SECRET' }, { status: 401 })
    }

    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000)

    const telemetries = await prisma.dataTelemetri.findMany({
      where: {
        waktuPencatatan: { gte: twentyFourHoursAgo },
      },
      orderBy: { waktuPencatatan: 'asc' },
    })

    const totalData = telemetries.length

    if (totalData === 0) {
      return NextResponse.json({
        status: 'success',
        message: 'Tidak ada data telemetri pada periode ini',
        data: { totalData: 0 },
      })
    }

    let sumSuhu = 0
    let sumKelembapan = 0
    let suhuMin = telemetries[0].suhu
    let suhuMaks = telemetries[0].suhu
    let kelembapanMin = telemetries[0].kelembapan
    let kelembapanMaks = telemetries[0].kelembapan
    let jumlahBahaya = 0

    for (const t of telemetries) {
      sumSuhu += t.suhu
      sumKelembapan += t.kelembapan
      if (t.suhu < suhuMin) suhuMin = t.suhu
      if (t.suhu > suhuMaks) suhuMaks = t.suhu
      if (t.kelembapan < kelembapanMin) kelembapanMin = t.kelembapan
      if (t.kelembapan > kelembapanMaks) kelembapanMaks = t.kelembapan
      if (t.isAlert || t.statusEvaluasi === 'Lewati Batas Aman') {
        jumlahBahaya++
      }
    }

    const suhuRataRata = parseFloat((sumSuhu / totalData).toFixed(1))
    const kelembapanRataRata = parseFloat((sumKelembapan / totalData).toFixed(1))

    // Fetch active contact for warehouse id = 1
    const kontak = await prisma.kontakNotifikasi.findFirst({
      where: { gudangId: 1 },
    })

    const pesan = `📊 <b>RINGKASAN HARIAN SIPETANI</b>\n\n` +
      `Periode: 24 Jam Terakhir\n` +
      `• Total Data: ${totalData} pembacaan\n` +
      `• Suhu Rata-rata: ${suhuRataRata}°C (Min: ${suhuMin}°C, Maks: ${suhuMaks}°C)\n` +
      `• Kelembapan Rata-rata: ${kelembapanRataRata}% (Min: ${kelembapanMin}%, Maks: ${kelembapanMaks}%)\n` +
      `• Kejadian Bahaya: ${jumlahBahaya} kali\n\n` +
      `Sistem pemantauan gudang berjalan normal.`

    await sendAlertNotification({
      pesan,
      whatsappNomor: kontak?.nomorWhatsApp,
      telegramChatId: kontak?.telegramChatId,
      whatsappAktif: kontak?.whatsappAktif ?? true,
      telegramAktif: kontak?.telegramAktif ?? true,
    })

    return NextResponse.json({
      status: 'success',
      message: 'Ringkasan laporan harian berhasil diproses',
      data: {
        totalData,
        suhuRataRata,
        kelembapanRataRata,
        suhuMin,
        suhuMaks,
        kelembapanMin,
        kelembapanMaks,
        jumlahBahaya,
      },
    })
  } catch (error) {
    console.error('Error GET /api/cron/daily-summary:', error)
    return NextResponse.json({ status: 'error', message: 'Terjadi kesalahan pada server' }, { status: 500 })
  }
}
