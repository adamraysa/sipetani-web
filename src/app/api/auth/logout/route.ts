import { NextResponse } from 'next/server'

export async function POST() {
  try {
    const response = NextResponse.json(
      { status: 'success', message: 'Logout berhasil' },
      { status: 200 }
    )

    response.cookies.set({
      name: 'sipetani_session',
      value: '',
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 0,
    })

    return response
  } catch (error) {
    console.error('Logout error:', error)
    return NextResponse.json(
      { status: 'error', message: 'Terjadi kesalahan pada server' },
      { status: 500 }
    )
  }
}

export async function GET() {
  return POST()
}
