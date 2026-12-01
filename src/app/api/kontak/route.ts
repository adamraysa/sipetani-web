import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getSession } from '@/lib/auth'

export async function GET() {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ status: 'error', message: 'Unauthorized' }, { status: 401 })
    }

    let kontak = await prisma.kontakNotifikasi.findFirst({
      where: { gudangId: 1 },
    })

    if (!kontak) {
      kontak = await prisma.kontakNotifikasi.create({
        data: {
          gudangId: 1,
          namaKontak: 'Pengelola Gudang Utama',
          nomorWhatsApp: '+6281234567890',
          whatsappAktif: true,
          telegramChatId: '123456789',
          telegramAktif: true,
        },
      })
    }

    return NextResponse.json({
      status: 'success',
      data: {
        id: kontak.id,
        namaKontak: kontak.namaKontak,
        nomorWhatsApp: kontak.nomorWhatsApp || '',
        whatsappAktif: kontak.whatsappAktif,
        telegramChatId: kontak.telegramChatId || '',
        telegramAktif: kontak.telegramAktif,
      },
    })
  } catch (error) {
    console.error('Error GET /api/kontak:', error)
    return NextResponse.json({ status: 'error', message: 'Terjadi kesalahan pada server' }, { status: 500 })
  }
}

export async function PUT(request: Request) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ status: 'error', message: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { namaKontak, nomorWhatsApp, whatsappAktif, telegramChatId, telegramAktif } = body

    if (!nomorWhatsApp && !telegramChatId) {
      return NextResponse.json({
        status: 'error',
        message: 'Minimal salah satu kanal (WhatsApp atau Telegram) harus terisi',
      }, { status: 422 })
    }

    const updated = await prisma.kontakNotifikasi.upsert({
      where: { id: 1 }, // or findFirst/update
      update: {
        namaKontak: namaKontak || 'Pengelola Gudang Utama',
        nomorWhatsApp: nomorWhatsApp || null,
        whatsappAktif: Boolean(whatsappAktif),
        telegramChatId: telegramChatId || null,
        telegramAktif: Boolean(telegramAktif),
      },
      create: {
        gudangId: 1,
        namaKontak: namaKontak || 'Pengelola Gudang Utama',
        nomorWhatsApp: nomorWhatsApp || null,
        whatsappAktif: Boolean(whatsappAktif),
        telegramChatId: telegramChatId || null,
        telegramAktif: Boolean(telegramAktif),
      },
    })

    // Record to CatatanKejadian
    await prisma.catatanKejadian.create({
      data: {
        gudangId: 1,
        kategori: 'Sistem',
        judul: 'Kontak notifikasi diperbarui',
        deskripsi: `Kontak notifikasi diperbarui oleh ${session.nama}`,
      },
    })

    return NextResponse.json({
      status: 'success',
      message: 'Kontak notifikasi berhasil diperbarui',
      data: {
        id: updated.id,
        namaKontak: updated.namaKontak,
        nomorWhatsApp: updated.nomorWhatsApp || '',
        whatsappAktif: updated.whatsappAktif,
        telegramChatId: updated.telegramChatId || '',
        telegramAktif: updated.telegramAktif,
      },
    })
  } catch (error) {
    console.error('Error PUT /api/kontak:', error)
    return NextResponse.json({ status: 'error', message: 'Terjadi kesalahan pada server' }, { status: 500 })
  }
}
