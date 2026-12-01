import { NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import prisma from '@/lib/prisma'
import { encrypt } from '@/lib/auth'

export async function POST(request: Request) {
  try {
    let body: Record<string, unknown>
    try {
      body = await request.json()
    } catch {
      return NextResponse.json(
        { status: 'error', message: 'Payload JSON tidak valid' },
        { status: 400 }
      )
    }

    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
    const password = typeof body.password === 'string' ? body.password : ''

    if (!email || !password) {
      return NextResponse.json(
        { status: 'error', message: 'Email dan kata sandi wajib diisi' },
        { status: 400 }
      )
    }

    const user = await prisma.user.findUnique({
      where: { email },
    })

    if (!user) {
      return NextResponse.json(
        { status: 'error', message: 'Email atau kata sandi salah' },
        { status: 401 }
      )
    }

    const isPasswordValid = await bcrypt.compare(password, user.password)
    if (!isPasswordValid) {
      return NextResponse.json(
        { status: 'error', message: 'Email atau kata sandi salah' },
        { status: 401 }
      )
    }

    if (!user.statusAktif) {
      return NextResponse.json(
        { status: 'error', message: 'Akun Anda berstatus nonaktif' },
        { status: 403 }
      )
    }

    const sessionPayload = {
      id: user.id,
      nama: user.nama,
      email: user.email,
      role: user.role,
    }

    const token = await encrypt(sessionPayload)

    const response = NextResponse.json(
      {
        status: 'success',
        message: 'Login berhasil',
        data: {
          id: user.id,
          nama: user.nama,
          email: user.email,
          role: user.role,
        },
      },
      { status: 200 }
    )

    response.cookies.set({
      name: 'sipetani_session',
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7, // 7 days
    })

    return response
  } catch (error) {
    console.error('Login error:', error)
    return NextResponse.json(
      { status: 'error', message: 'Terjadi kesalahan pada server' },
      { status: 500 }
    )
  }
}
