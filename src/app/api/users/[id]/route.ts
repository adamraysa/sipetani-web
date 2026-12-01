import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getSession } from '@/lib/auth'

interface RouteParams {
  params: Promise<{ id: string }>
}

export async function PATCH(request: Request, { params }: RouteParams) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ status: 'error', message: 'Unauthorized' }, { status: 401 })
    }
    if (session.role !== 'SUPERADMIN') {
      return NextResponse.json({ status: 'error', message: 'Forbidden: Khusus Superadmin' }, { status: 403 })
    }

    const { id } = await params
    const userId = parseInt(id, 10)
    if (isNaN(userId)) {
      return NextResponse.json({ status: 'error', message: 'ID tidak valid' }, { status: 400 })
    }

    const body = await request.json()
    const { role, statusAktif } = body

    const updateData: Record<string, unknown> = {}
    if (role !== undefined) {
      updateData.role = role === 'SUPERADMIN' ? 'SUPERADMIN' : 'CLIENT'
    }
    if (statusAktif !== undefined) {
      updateData.statusAktif = Boolean(statusAktif)
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: updateData,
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
      message: 'Pengguna berhasil diperbarui',
      data: updatedUser,
    })
  } catch (error) {
    console.error('Error PATCH /api/users/[id]:', error)
    return NextResponse.json({ status: 'error', message: 'Terjadi kesalahan pada server' }, { status: 500 })
  }
}

export async function DELETE(request: Request, { params }: RouteParams) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ status: 'error', message: 'Unauthorized' }, { status: 401 })
    }
    if (session.role !== 'SUPERADMIN') {
      return NextResponse.json({ status: 'error', message: 'Forbidden: Khusus Superadmin' }, { status: 403 })
    }

    const { id } = await params
    const userId = parseInt(id, 10)
    if (isNaN(userId)) {
      return NextResponse.json({ status: 'error', message: 'ID tidak valid' }, { status: 400 })
    }

    if (userId === session.id) {
      return NextResponse.json({
        status: 'error',
        message: 'Dilarang menghapus akun yang sedang dipakai login',
      }, { status: 400 })
    }

    await prisma.user.delete({
      where: { id: userId },
    })

    return NextResponse.json({
      status: 'success',
      message: 'Pengguna berhasil dihapus',
    })
  } catch (error) {
    console.error('Error DELETE /api/users/[id]:', error)
    return NextResponse.json({ status: 'error', message: 'Terjadi kesalahan pada server' }, { status: 500 })
  }
}
