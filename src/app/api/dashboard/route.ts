import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getSession } from '@/lib/auth'
import { formatWibIso, formatWibDisplay, getMinuteDifference } from '@/lib/time'

export async function GET(request: Request) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ status: 'error', message: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const range = searchParams.get('range') || '24h'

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
    const now = new Date()
    let sensorOnline = false
    let statusGudang = gudang.statusKondisi

    if (!sensor || !sensor.waktuTerakhirAktif) {
      sensorOnline = false
      statusGudang = 'BELUM_TERPANTAU'
    } else {
      const diffMins = getMinuteDifference(sensor.waktuTerakhirAktif, now)
      if (diffMins > 18) {
        sensorOnline = false
        statusGudang = 'OFFLINE'
      } else {
        sensorOnline = true
        statusGudang = gudang.statusKondisi
      }
    }

    // Fetch latest telemetry for current metrics
    const latestTelemetri = sensor
      ? await prisma.dataTelemetri.findFirst({
          where: { sensorId: sensor.id },
          orderBy: { waktuPencatatan: 'desc' },
        })
      : null

    const th = gudang.threshold || {
      suhuMinimum: 18.0,
      suhuMaksimum: 30.0,
      kelembapanMinimum: 55.0,
      kelembapanMaksimum: 70.0,
    }

    const currentSuhu = latestTelemetri ? latestTelemetri.suhu : 0.0
    const currentKelembapan = latestTelemetri ? latestTelemetri.kelembapan : 0.0
    const suhuAman = currentSuhu >= th.suhuMinimum && currentSuhu <= th.suhuMaksimum
    const kelembapanAman = currentKelembapan >= th.kelembapanMinimum && currentKelembapan <= th.kelembapanMaksimum

    // Determine time filter for trend chart
    const hoursBack = range === '30d' ? 24 * 30 : range === '7d' ? 24 * 7 : 24
    const cutoffDate = new Date(now.getTime() - hoursBack * 60 * 60 * 1000)

    const telemetryHistory = sensor
      ? await prisma.dataTelemetri.findMany({
          where: {
            sensorId: sensor.id,
            waktuPencatatan: { gte: cutoffDate },
          },
          orderBy: { waktuPencatatan: 'asc' },
        })
      : []

    const grafikTren = telemetryHistory.map((item) => {
      const dt = new Date(item.waktuPencatatan)
      // Format time string for chart e.g. "00.00" or "DD/MM HH:mm" depending on range
      const hours = String(dt.getHours()).padStart(2, '0')
      const minutes = String(dt.getMinutes()).padStart(2, '0')
      const timeLabel = range === '24h' ? `${hours}.${minutes}` : `${dt.getDate()}/${dt.getMonth() + 1} ${hours}.${minutes}`
      return {
        waktu: timeLabel,
        timestamp: formatWibIso(dt),
        suhu: item.suhu,
        kelembapan: item.kelembapan,
      }
    })

    // Fetch 4 latest events
    const recentEventsRaw = await prisma.catatanKejadian.findMany({
      where: { gudangId: gudang.id },
      orderBy: { waktuKejadian: 'desc' },
      take: 4,
    })

    const kejadianTerbaru = recentEventsRaw.map((ev) => ({
      id: ev.id,
      kategori: ev.kategori,
      judul: ev.judul,
      deskripsi: ev.deskripsi,
      waktuKejadian: formatWibIso(ev.waktuKejadian),
    }))

    return NextResponse.json({
      status: 'success',
      data: {
        sensorOnline,
        statusGudang,
        terakhirDiperbarui: latestTelemetri ? formatWibIso(latestTelemetri.waktuPencatatan) : formatWibIso(now),
        telemetriTerkini: {
          suhu: currentSuhu,
          kelembapan: currentKelembapan,
          suhuAman,
          kelembapanAman,
        },
        threshold: {
          suhuMinimum: th.suhuMinimum,
          suhuMaksimum: th.suhuMaksimum,
          kelembapanMinimum: th.kelembapanMinimum,
          kelembapanMaksimum: th.kelembapanMaksimum,
        },
        grafikTren,
        kejadianTerbaru,
      },
    })
  } catch (error) {
    console.error('Error GET /api/dashboard:', error)
    return NextResponse.json({ status: 'error', message: 'Terjadi kesalahan pada server' }, { status: 500 })
  }
}
