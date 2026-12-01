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
    const startDateStr = searchParams.get('startDate')
    const endDateStr = searchParams.get('endDate')
    const status = searchParams.get('status') || 'Semua'
    const page = parseInt(searchParams.get('page') || '1', 10)
    const limit = parseInt(searchParams.get('limit') || '10', 10)
    const all = searchParams.get('all') === 'true' || limit === 0

    const sensor = await prisma.nodeSensor.findFirst({
      where: { gudangId: 1 },
    })

    if (!sensor) {
      return NextResponse.json({
        status: 'success',
        data: {
          items: [],
          ringkasan: {
            totalData: 0,
            suhuRataRata: 0,
            suhuMin: 0,
            suhuMaks: 0,
            kelembapanRataRata: 0,
            kelembapanMin: 0,
            kelembapanMaks: 0,
            jumlahBahaya: 0,
          },
          pagination: { page: 1, limit: 10, totalItems: 0, totalPages: 0 },
        },
      })
    }

    const whereClause: Prisma.DataTelemetriWhereInput = { sensorId: sensor.id }

    if (startDateStr && endDateStr) {
      const start = new Date(`${startDateStr}T00:00:00+07:00`)
      const end = new Date(`${endDateStr}T23:59:59+07:00`)
      whereClause.waktuPencatatan = { gte: start, lte: end }
    }

    if (status && status !== 'Semua' && status !== 'Semua status') {
      whereClause.statusEvaluasi = status
    }

    // Fetch all matching for summary & full export if requested
    const allMatching = await prisma.dataTelemetri.findMany({
      where: whereClause,
      orderBy: { waktuPencatatan: 'desc' },
    })

    const totalItems = allMatching.length
    let suhuRataRata = 0, suhuMin = 0, suhuMaks = 0
    let kelembapanRataRata = 0, kelembapanMin = 0, kelembapanMaks = 0
    let jumlahBahaya = 0

    if (totalItems > 0) {
      const suhus = allMatching.map((d) => d.suhu)
      const kelembapans = allMatching.map((d) => d.kelembapan)
      suhuMin = Math.min(...suhus)
      suhuMaks = Math.max(...suhus)
      suhuRataRata = suhus.reduce((a, b) => a + b, 0) / totalItems

      kelembapanMin = Math.min(...kelembapans)
      kelembapanMaks = Math.max(...kelembapans)
      kelembapanRataRata = kelembapans.reduce((a, b) => a + b, 0) / totalItems

      jumlahBahaya = allMatching.filter((d) => d.isAlert || d.statusEvaluasi !== 'Aman').length
    }

    const totalPages = limit === 0 ? 1 : Math.ceil(totalItems / limit)
    const paginatedItems = all
      ? allMatching
      : allMatching.slice((page - 1) * limit, page * limit)

    const formattedItems = paginatedItems.map((item) => ({
      id: item.id,
      suhu: item.suhu,
      kelembapan: item.kelembapan,
      statusEvaluasi: item.statusEvaluasi,
      waktuPencatatan: item.waktuPencatatan.toISOString(),
    }))

    // If all=true, return all matching items for export
    const itemsToReturn = all ? allMatching.map((item) => ({
      id: item.id,
      suhu: item.suhu,
      kelembapan: item.kelembapan,
      statusEvaluasi: item.statusEvaluasi,
      waktuPencatatan: item.waktuPencatatan.toISOString(),
    })) : formattedItems

    return NextResponse.json({
      status: 'success',
      data: {
        items: itemsToReturn,
        ringkasan: {
          totalData: totalItems,
          suhuRataRata: Number(suhuRataRata.toFixed(1)),
          suhuMin,
          suhuMaks,
          kelembapanRataRata: Number(kelembapanRataRata.toFixed(1)),
          kelembapanMin,
          kelembapanMaks,
          jumlahBahaya,
        },
        pagination: {
          page,
          limit: limit === 0 ? totalItems || 10 : limit,
          totalItems,
          totalPages: totalPages || 1,
        },
      },
    })
  } catch (error) {
    console.error('Error GET /api/laporan:', error)
    return NextResponse.json({ status: 'error', message: 'Terjadi kesalahan pada server' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ status: 'error', message: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { tanggalMulai, tanggalAkhir, formatFile } = body

    if (!tanggalMulai || !tanggalAkhir || !formatFile) {
      return NextResponse.json({ status: 'error', message: 'Field tidak lengkap' }, { status: 400 })
    }

    const laporan = await prisma.laporan.create({
      data: {
        gudangId: 1,
        tanggalMulai: new Date(tanggalMulai),
        tanggalAkhir: new Date(tanggalAkhir),
        formatFile,
      },
    })

    return NextResponse.json({
      status: 'success',
      message: 'Riwayat ekspor laporan berhasil dicatat',
      data: laporan,
    }, { status: 201 })
  } catch (error) {
    console.error('Error POST /api/laporan:', error)
    return NextResponse.json({ status: 'error', message: 'Terjadi kesalahan pada server' }, { status: 500 })
  }
}
