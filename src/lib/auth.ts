import { SignJWT, jwtVerify } from 'jose'
import { cookies } from 'next/headers'

const SECRET_KEY = process.env.AUTH_SECRET || 'sipetani-secret-key-fallback-change-in-prod'
const encodedKey = new TextEncoder().encode(SECRET_KEY)

export interface SessionPayload {
  id: number
  nama: string
  email: string
  role: 'SUPERADMIN' | 'CLIENT'
}

export async function encrypt(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(encodedKey)
}

export async function decrypt(sessionStr: string | undefined = ''): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(sessionStr, encodedKey, {
      algorithms: ['HS256'],
    })
    return payload as unknown as SessionPayload
  } catch {
    return null
  }
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies()
  const sessionCookie = cookieStore.get('sipetani_session')?.value
  return decrypt(sessionCookie)
}
