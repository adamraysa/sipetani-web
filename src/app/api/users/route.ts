import { NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import prisma from '@/lib/prisma'
import { getSession } from '@/lib/auth'

export async function GET() {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ status: 'error', message: 'Unauthorized' }, { status: 401 })
    }
    if (session.role !== 'SUPERADMIN') {
      return NextResponse.json({ status: 'error', message: 'Forbidden: Khusus Superadmin' }, { status: 403 })
    }

    const users = await prisma.user.findMany({
      select: {
        id: true,
        nama: true,
        email: true,
        role: true,
        statusAktif: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'asc' },
    })

    return NextResponse.json({
      status: 'success',
      data: users,
    })
  } catch (error) {
    console.error('Error GET /api/users:', error)
    return NextResponse.json({ status: 'error', message: 'Terjadi kesalahan pada server' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ status: 'error', message: 'Unauthorized' }, { status: 401 })
    }
    if (session.role !== 'SUPERADMIN') {
      return NextResponse.json({ status: 'error', message: 'Forbidden: Khusus Superadmin' }, { status: 403 })
    }

    const body = await request.json()
    const { nama, email, password, role } = body

    if (!nama || !email || !password || !role) {
      return NextResponse.json({ status: 'error', message: 'Semua field wajib diisi' }, { status: 400 })
    }

    const trimmedEmail = String(email).trim().toLowerCase()
    const existing = await prisma.user.findUnique({
      where: { email: trimmedEmail },
    })

    if (existing) {
      return NextResponse.json({ status: 'error', message: 'Email sudah terdaftar' }, { status: 409 })
    }

    const hashedPassword = await bcrypt.hash(String(password), 10)

    const newUser = await prisma.user.create({
      data: {
        nama: String(nama).trim(),
        email: trimmedEmail,
        password: hashedPassword,
        role: role === 'SUPERADMIN' ? 'SUPERADMIN' : 'CLIENT',
        statusAktif: true,
      },
      select: {
        id: true,
        nama: true,
        email: true,
        role: true,
        statusAktif: true,
        createdAt: true,
      },
    })

    return NextResponse.json({
      status: 'success',
      message: 'Pengguna berhasil ditambahkan',
      data: newUser,
    }, { status: 201 })
  } catch (error) {
    console.error('Error POST /api/users:', error)
    return NextResponse.json({ status: 'error', message: 'Terjadi kesalahan pada server' }, { status: 500 })
  }
}
