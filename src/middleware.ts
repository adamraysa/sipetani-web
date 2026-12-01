import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { jwtVerify } from 'jose'

const SECRET_KEY = process.env.AUTH_SECRET || 'sipetani-secret-key-fallback-change-in-prod'
const encodedKey = new TextEncoder().encode(SECRET_KEY)

interface SessionData {
  id: number
  nama: string
  email: string
  role: 'SUPERADMIN' | 'CLIENT'
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const sessionCookie = request.cookies.get('sipetani_session')?.value

  let session: SessionData | null = null

  if (sessionCookie) {
    try {
      const { payload } = await jwtVerify(sessionCookie, encodedKey, {
        algorithms: ['HS256'],
      })
      session = payload as unknown as SessionData
    } catch {
      session = null
    }
  }

  // 1. Redirect root '/' to '/dashboard'
  if (pathname === '/') {
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  // 2. If already logged in, visiting '/login' redirects to '/dashboard'
  if (pathname === '/login') {
    if (session) {
      return NextResponse.redirect(new URL('/dashboard', request.url))
    }
    return NextResponse.next()
  }

  // 3. Protected routes check
  const protectedPrefixes = [
    '/dashboard',
    '/peringatan',
    '/threshold',
    '/kontak-notifikasi',
    '/unduh-laporan',
    '/catatan-kejadian',
    '/kelola-user',
  ]

  const isProtected = protectedPrefixes.some((prefix) => pathname.startsWith(prefix))

  if (isProtected) {
    if (!session) {
      const loginUrl = new URL('/login', request.url)
      loginUrl.searchParams.set('from', pathname)
      return NextResponse.redirect(loginUrl)
    }

    // RBAC check for /kelola-user (Superadmin only)
    if (pathname.startsWith('/kelola-user') && session.role !== 'SUPERADMIN') {
      return NextResponse.redirect(new URL('/dashboard', request.url))
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/', '/login', '/dashboard/:path*', '/peringatan/:path*', '/threshold/:path*', '/kontak-notifikasi/:path*', '/unduh-laporan/:path*', '/catatan-kejadian/:path*', '/kelola-user/:path*'],
}

