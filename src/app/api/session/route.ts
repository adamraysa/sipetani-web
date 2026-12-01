import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import prisma from '@/lib/prisma'

export async function GET() {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json(
        { status: 'error', message: 'Unauthorized' },
        { status: 401 }
      )
    }

    const sensor = await prisma.nodeSensor.findFirst({
      where: { kodePerangkat: 'ESP32-GUDANG-01' },
    })

    let sensorOnline = false
    if (sensor && sensor.waktuTerakhirAktif) {
      const now = new Date().getTime()
      const lastActive = new Date(sensor.waktuTerakhirAktif).getTime()
      const diffMinutes = (now - lastActive) / (1000 * 60)
      sensorOnline = diffMinutes <= 18
    }

    return NextResponse.json({
      status: 'success',
      data: {
        user: {
          id: session.id,
          nama: session.nama,
          email: session.email,
          role: session.role,
        },
        sensorOnline,
        waktuTerakhirAktif: sensor?.waktuTerakhirAktif || null,
      },
    })
  } catch (error) {
    console.error('API session error:', error)
    return NextResponse.json(
      { status: 'error', message: 'Terjadi kesalahan pada server' },
      { status: 500 }
    )
  }
}
