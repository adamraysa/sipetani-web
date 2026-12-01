import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getSession } from '@/lib/auth'

export async function GET() {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ status: 'error', message: 'Unauthorized' }, { status: 401 })
    }

    let threshold = await prisma.threshold.findFirst({
      where: { gudangId: 1 },
    })

    if (!threshold) {
      threshold = await prisma.threshold.create({
        data: {
          gudangId: 1,
          suhuMinimum: 18.0,
          suhuMaksimum: 30.0,
          kelembapanMinimum: 55.0,
          kelembapanMaksimum: 70.0,
          jedaCooldownMenit: 10,
        },
      })
    }

    return NextResponse.json({
      status: 'success',
      data: {
        id: threshold.id,
        suhuMinimum: threshold.suhuMinimum,
        suhuMaksimum: threshold.suhuMaksimum,
        kelembapanMinimum: threshold.kelembapanMinimum,
        kelembapanMaksimum: threshold.kelembapanMaksimum,
        jedaCooldownMenit: threshold.jedaCooldownMenit,
      },
    })
  } catch (error) {
    console.error('Error GET /api/threshold:', error)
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
    const { suhuMinimum, suhuMaksimum, kelembapanMinimum, kelembapanMaksimum } = body

    if (
      typeof suhuMinimum !== 'number' ||
      typeof suhuMaksimum !== 'number' ||
      typeof kelembapanMinimum !== 'number' ||
      typeof kelembapanMaksimum !== 'number'
    ) {
      return NextResponse.json({ status: 'error', message: 'Field tidak lengkap atau format tidak valid' }, { status: 400 })
    }

    if (suhuMinimum >= suhuMaksimum || kelembapanMinimum >= kelembapanMaksimum) {
      return NextResponse.json({
        status: 'error',
        message: 'Nilai minimum harus lebih kecil dari nilai maksimum',
      }, { status: 422 })
    }

    const updated = await prisma.threshold.upsert({
      where: { gudangId: 1 },
      update: {
        suhuMinimum,
        suhuMaksimum,
        kelembapanMinimum,
        kelembapanMaksimum,
      },
      create: {
        gudangId: 1,
        suhuMinimum,
        suhuMaksimum,
        kelembapanMinimum,
        kelembapanMaksimum,
      },
    })

    // Record to CatatanKejadian
    await prisma.catatanKejadian.create({
      data: {
        gudangId: 1,
        kategori: 'Sistem',
        judul: 'Threshold diperbarui',
        deskripsi: `Batas sensor diperbarui oleh ${session.nama}`,
      },
    })

    return NextResponse.json({
      status: 'success',
      message: 'Batas sensor berhasil diperbarui',
      data: {
        id: updated.id,
        suhuMinimum: updated.suhuMinimum,
        suhuMaksimum: updated.suhuMaksimum,
        kelembapanMinimum: updated.kelembapanMinimum,
        kelembapanMaksimum: updated.kelembapanMaksimum,
        jedaCooldownMenit: updated.jedaCooldownMenit,
      },
    })
  } catch (error) {
    console.error('Error PUT /api/threshold:', error)
    return NextResponse.json({ status: 'error', message: 'Terjadi kesalahan pada server' }, { status: 500 })
  }
}
