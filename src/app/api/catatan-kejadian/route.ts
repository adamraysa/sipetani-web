import { NextResponse, NextRequest } from 'next/server'
import prisma from '@/lib/prisma'
import { getSession } from '@/lib/auth'
import { Prisma } from '@prisma/client'

export async function GET(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ status: 'error', message: 'Unauthorized' }, { status: 401 })
    }

    const searchParams = request.nextUrl.searchParams
    const kategori = searchParams.get('kategori') || 'Semua'

    const whereClause: Prisma.CatatanKejadianWhereInput = { gudangId: 1 }
    if (kategori && kategori !== 'Semua' && kategori !== 'Semua kejadian') {
      whereClause.kategori = kategori
    }

    const logs = await prisma.catatanKejadian.findMany({
      where: whereClause,
      orderBy: { waktuKejadian: 'desc' },
      take: 100,
    })

    const formattedData = logs.map((log) => ({
      id: log.id,
      kategori: log.kategori,
      judul: log.judul,
      deskripsi: log.deskripsi,
      waktuKejadian: log.waktuKejadian.toISOString(),
    }))

    return NextResponse.json({
      status: 'success',
      data: formattedData,
    })
  } catch (error) {
    console.error('Error GET /api/catatan-kejadian:', error)
    return NextResponse.json({ status: 'error', message: 'Terjadi kesalahan pada server' }, { status: 500 })
  }
}
