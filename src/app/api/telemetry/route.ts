import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { formatWibIso, formatWibDisplay, getMinuteDifference } from '@/lib/time'
import { sendAlertNotification } from '@/lib/notifier'
import { buildDangerAlertMessage } from '@/lib/alert-template'

export async function POST(request: Request) {
  try {
    if (request.method !== 'POST') {
      return NextResponse.json({ status: 'error', message: 'Method tidak diizinkan' }, { status: 405 })
    }
    const token = request.headers.get('x-device-token')
    if (!token) {
      return NextResponse.json({ status: 'error', message: 'Token perangkat tidak valid' }, { status: 401 })
    }
    let body: { device_id?: unknown; suhu?: unknown; kelembapan?: unknown }
    try {
      body = await request.json()
    } catch {
      return NextResponse.json({ status: 'error', message: 'Payload JSON tidak valid atau field tidak lengkap' }, { status: 400 })
    }
    const device_id = typeof body.device_id === 'string' ? body.device_id : undefined
    const suhu = body.suhu
    const kelembapan = body.kelembapan
    if (!device_id || suhu === undefined || kelembapan === undefined) {
      return NextResponse.json({ status: 'error', message: 'Payload JSON tidak valid atau field tidak lengkap' }, { status: 400 })
    }
    const nodeSensor = await prisma.nodeSensor.findUnique({
      where: { kodePerangkat: device_id },
      include: { gudang: { include: { threshold: true, kontakNotifikasi: { orderBy: { id: 'asc' } } } } },
    })
    if (!nodeSensor || nodeSensor.deviceToken !== token) {
      return NextResponse.json({ status: 'error', message: 'Token perangkat tidak valid' }, { status: 401 })
    }
    const s = Number(suhu)
    const k = Number(kelembapan)
    if (isNaN(s) || isNaN(k) || s < -40 || s > 80 || k < 0 || k > 100) {
      return NextResponse.json({ status: 'error', message: 'Nilai suhu atau kelembapan di luar rentang sensor' }, { status: 422 })
    }
    const gudang = nodeSensor.gudang
    const now = new Date()
    const isoWib = formatWibIso(now)
    const dispWib = formatWibDisplay(now)

    const isOffline = gudang.statusKondisi === 'OFFLINE' || !nodeSensor.waktuTerakhirAktif || getMinuteDifference(nodeSensor.waktuTerakhirAktif, now) > 18
    if (isOffline && nodeSensor.waktuTerakhirAktif !== null) {
      await prisma.catatanKejadian.create({ data: { gudangId: gudang.id, kategori: 'Sensor', judul: 'Sensor sempat terputus', deskripsi: `Perangkat ${device_id} terputus > 18 menit.` } })
      await prisma.catatanKejadian.create({ data: { gudangId: gudang.id, kategori: 'Sensor', judul: 'Sensor kembali online', deskripsi: `Perangkat ${device_id} kembali online.` } })
    } else if (!nodeSensor.waktuTerakhirAktif) {
      await prisma.catatanKejadian.create({ data: { gudangId: gudang.id, kategori: 'Sensor', judul: 'Sensor online', deskripsi: `Perangkat ${device_id} aktif.` } })
    }

    const th = gudang.threshold || { suhuMinimum: 18, suhuMaksimum: 30, kelembapanMinimum: 55, kelembapanMaksimum: 70, jedaCooldownMenit: 10 }
    const suhuAman = s >= th.suhuMinimum && s <= th.suhuMaksimum
    const kebAman = k >= th.kelembapanMinimum && k <= th.kelembapanMaksimum
    const aman = suhuAman && kebAman
    const statusEval = aman ? 'Aman' : 'Lewati Batas Aman'
    const statusGudang = aman ? 'AMAN' : 'BAHAYA'

    if (gudang.statusKondisi !== statusGudang && gudang.statusKondisi !== 'BELUM_TERPANTAU' && gudang.statusKondisi !== 'OFFLINE') {
      await prisma.catatanKejadian.create({
        data: { gudangId: gudang.id, kategori: 'Sensor', judul: aman ? 'Kondisi kembali aman' : 'Peringatan: Lewati Batas Aman', deskripsi: aman ? `Suhu ${s}°C, Kelembapan ${k}% aman.` : `Parameter melewati batas aman.` },
      })
    }

    const telemetri = await prisma.dataTelemetri.create({
      data: { sensorId: nodeSensor.id, suhu: s, kelembapan: k, isAlert: !aman, statusEvaluasi: statusEval, waktuPencatatan: now },
    })

    await prisma.nodeSensor.update({ where: { id: nodeSensor.id }, data: { waktuTerakhirAktif: now } })
    await prisma.gudang.update({ where: { id: gudang.id }, data: { statusKondisi: statusGudang } })

    let alertTerkirim = false
    if (!aman) {
      const lastNotif = await prisma.notifikasi.findFirst({ where: { statusPengiriman: 'Terkirim' }, orderBy: { waktuKirim: 'desc' } })
      const cooldown = th.jedaCooldownMenit ?? 10
      if (!lastNotif || getMinuteDifference(lastNotif.waktuKirim, now) >= cooldown) {
        const pelanggaran: string[] = []
        if (!suhuAman) pelanggaran.push(`Suhu: ${s}°C (Batas: ${th.suhuMinimum}-${th.suhuMaksimum}°C)`)
        if (!kebAman) pelanggaran.push(`Kelembapan: ${k}% (Batas: ${th.kelembapanMinimum}-${th.kelembapanMaksimum}%)`)

        const pesan = buildDangerAlertMessage({
          namaGudang: gudang.namaGudang,
          waktuDisplay: dispWib,
          pelanggaran,
          isTest: false,
        })

        const contact = gudang.kontakNotifikasi[0]
        const notifResult = await sendAlertNotification({
          pesan,
          telemetriId: telemetri.id,
          whatsappNomor: contact?.nomorWhatsApp,
          telegramChatId: contact?.telegramChatId,
          whatsappAktif: contact?.whatsappAktif ?? false,
          telegramAktif: contact?.telegramAktif ?? false,
        })

        if (notifResult.anySent) {
          let judulPeringatan = 'Peringatan: Lewati Batas Aman'
          if (!suhuAman && !kebAman) {
            judulPeringatan = 'Peringatan: Suhu & Kelembapan'
          } else if (!suhuAman) {
            judulPeringatan = 'Peringatan: Suhu'
          } else if (!kebAman) {
            judulPeringatan = 'Peringatan: Kelembapan'
          }

          await prisma.catatanKejadian.create({
            data: {
              gudangId: gudang.id,
              kategori: 'Peringatan',
              judul: judulPeringatan,
              deskripsi: pelanggaran.join(' | '),
            },
          })
          alertTerkirim = true
        }
      }
    }

    return NextResponse.json({
      status: 'success',
      message: 'Data telemetri berhasil disimpan',
      data: { id_data: telemetri.id, status_gudang: aman ? 'Aman' : 'Bahaya', alert_terkirim: alertTerkirim, waktu_pencatatan: isoWib },
    }, { status: 201 })
  } catch (error) {
    console.error('Error in POST /api/telemetry:', error)
    return NextResponse.json({ status: 'error', message: 'Terjadi kesalahan pada server' }, { status: 500 })
  }
}
