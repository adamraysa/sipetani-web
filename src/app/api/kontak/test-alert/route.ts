import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getSession } from '@/lib/auth'
import { formatWibDisplay } from '@/lib/time'
import { sendAlertNotification } from '@/lib/notifier'
import { buildDangerAlertMessage } from '@/lib/alert-template'

export async function POST() {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ status: 'error', message: 'Unauthorized' }, { status: 401 })
    }

    if (session.role !== 'SUPERADMIN') {
      return NextResponse.json({ status: 'error', message: 'Forbidden: Khusus Superadmin' }, { status: 403 })
    }

    const gudang = await prisma.gudang.findFirst({
      where: { id: 1 },
      include: {
        threshold: true,
        kontakNotifikasi: {
          orderBy: { id: 'asc' },
        },
      },
    })

    if (!gudang) {
      return NextResponse.json({ status: 'error', message: 'Gudang tidak ditemukan' }, { status: 404 })
    }

    const contact = gudang.kontakNotifikasi[0]
    if (!contact) {
      return NextResponse.json({ status: 'error', message: 'Kontak notifikasi belum diatur' }, { status: 400 })
    }

    const th = gudang.threshold || {
      suhuMinimum: 18.0,
      suhuMaksimum: 30.0,
      kelembapanMinimum: 55.0,
      kelembapanMaksimum: 70.0,
    }

    const suhuUji = Number((th.suhuMaksimum + 2).toFixed(1))
    const pelanggaran = [`Suhu: ${suhuUji}°C (Batas: ${th.suhuMinimum}-${th.suhuMaksimum}°C)`]
    const waktuDisplay = formatWibDisplay(new Date())

    const pesan = buildDangerAlertMessage({
      namaGudang: gudang.namaGudang,
      waktuDisplay,
      pelanggaran,
      isTest: true,
    })

    const result = await sendAlertNotification({
      pesan,
      whatsappNomor: contact.nomorWhatsApp,
      telegramChatId: contact.telegramChatId,
      whatsappAktif: contact.whatsappAktif,
      telegramAktif: contact.telegramAktif,
      isTest: true,
    })

    const message = result.anySent
      ? 'Test notifikasi berhasil dikirim'
      : 'Test notifikasi gagal terkirim (periksa konfigurasi bot Telegram / gateway WhatsApp)'

    return NextResponse.json({
      status: result.anySent ? 'success' : 'error',
      message,
      data: {
        telegram_aktif: contact.telegramAktif,
        whatsapp_aktif: contact.whatsappAktif,
        ...result,
      },
    })
  } catch (error) {
    console.error('Error POST /api/kontak/test-alert:', error)
    return NextResponse.json({ status: 'error', message: 'Terjadi kesalahan pada server' }, { status: 500 })
  }
}
