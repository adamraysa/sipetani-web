import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getSession } from '@/lib/auth'
import { formatWibIso } from '@/lib/time'

export async function GET() {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ status: 'error', message: 'Unauthorized' }, { status: 401 })
    }

    const gudang = await prisma.gudang.findFirst({
      where: { id: 1 },
      include: {
        nodeSensor: true,
        threshold: true,
      },
    })

    if (!gudang) {
      return NextResponse.json({ status: 'error', message: 'Gudang tidak ditemukan' }, { status: 404 })
    }

    const sensor = gudang.nodeSensor
    const th = gudang.threshold || {
      suhuMinimum: 18.0,
      suhuMaksimum: 30.0,
      kelembapanMinimum: 55.0,
      kelembapanMaksimum: 70.0,
    }

    // Get latest telemetry
    const latest = sensor
      ? await prisma.dataTelemetri.findFirst({
          where: { sensorId: sensor.id },
          orderBy: { waktuPencatatan: 'desc' },
        })
      : null

    let sedangBahaya = false
    let parameter: string | null = null
    let nilaiTerukur: string | null = null
    let batasAman: string | null = null
    let waktuKejadian: string | null = null

    if (latest && latest.isAlert) {
      sedangBahaya = true
      waktuKejadian = formatWibIso(latest.waktuPencatatan)
      if (latest.suhu < th.suhuMinimum || latest.suhu > th.suhuMaksimum) {
        parameter = 'Suhu'
        nilaiTerukur = `${latest.suhu} °C`
        batasAman = `${th.suhuMinimum} °C - ${th.suhuMaksimum} °C`
      } else if (latest.kelembapan < th.kelembapanMinimum || latest.kelembapan > th.kelembapanMaksimum) {
        parameter = 'Kelembapan'
        nilaiTerukur = `${latest.kelembapan}%`
        batasAman = `${th.kelembapanMinimum}% - ${th.kelembapanMaksimum}%`
      } else {
        parameter = 'Parameter'
        nilaiTerukur = `${latest.suhu} °C / ${latest.kelembapan}%`
        batasAman = 'Batas aman terlampaui'
      }
    }

    const rekomendasiTindakan = [
      { nomor: '01', judul: 'Periksa ventilasi gudang', deskripsi: 'Pastikan saluran udara tidak tertutup.' },
      { nomor: '02', judul: 'Buka ventilasi / nyalakan exhaust', deskripsi: 'Lakukan secara manual.' },
      { nomor: '03', judul: 'Periksa kondisi komoditas', deskripsi: 'Periksa tanda kelembaban berlebih.' },
    ]

    // Fetch alert history (e.g. from CatatanKejadian category Peringatan or alert telemetry past 7 days)
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    const historyLogs = await prisma.catatanKejadian.findMany({
      where: {
        gudangId: gudang.id,
        kategori: 'Peringatan',
        waktuKejadian: { gte: sevenDaysAgo },
      },
      orderBy: { waktuKejadian: 'desc' },
      take: 10,
    })

    // If no specific peringatan logs, get recent alert telemetry
    let riwayatPeringatan = historyLogs.map((log) => {
      let param = 'Suhu'
      if (log.judul.includes('Suhu & Kelembapan')) {
        param = 'Suhu & Kelembapan'
      } else if (log.judul.includes('Suhu')) {
        param = 'Suhu'
      } else if (log.judul.includes('Kelembapan')) {
        param = 'Kelembapan'
      }
      return {
        id: log.id,
        parameter: param,
        nilai: log.deskripsi.match(/\d+(\.\d+)?%?/)?.[0] || '-',
        waktuKejadian: formatWibIso(log.waktuKejadian),
        status: log.judul.includes('aman') || log.judul.includes('Ditangani') ? 'Ditangani' : 'Lewati Batas Aman',
      }
    })

    if (riwayatPeringatan.length === 0 && latest) {
      riwayatPeringatan = [
        {
          id: latest.id,
          parameter: latest.suhu > th.suhuMaksimum ? 'Suhu' : 'Kelembapan',
          nilai: `${latest.kelembapan}%`,
          waktuKejadian: formatWibIso(latest.waktuPencatatan),
          status: latest.isAlert ? 'Lewati Batas Aman' : 'Ditangani',
        },
      ]
    }

    return NextResponse.json({
      status: 'success',
      data: {
        peringatanAktif: {
          sedangBahaya,
          parameter,
          nilaiTerukur,
          batasAman,
          waktuKejadian,
        },
        rekomendasiTindakan,
        riwayatPeringatan,
      },
    })
  } catch (error) {
    console.error('Error GET /api/peringatan:', error)
    return NextResponse.json({ status: 'error', message: 'Terjadi kesalahan pada server' }, { status: 500 })
  }
}
