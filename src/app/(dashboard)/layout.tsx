import React from 'react'
import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth'
import prisma from '@/lib/prisma'
import SidebarDesktop from '@/components/layout/SidebarDesktop'
import MobileNav from '@/components/layout/MobileNav'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getSession()
  if (!session) {
    redirect('/login')
  }

  // Fetch node sensor status for top right status pill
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

  const userData = {
    nama: session.nama,
    email: session.email,
    role: session.role,
  }

  return (
    <div className="min-h-screen bg-[#F6F8F7] flex flex-col lg:flex-row">
      {/* Sidebar Desktop */}
      <SidebarDesktop user={userData} />

      {/* Main Wrapper */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Navigation Header & Drawer */}
        <MobileNav user={userData} />

        {/* Top Header Status Pill Bar (Desktop & Tablet/Mobile convenience) */}
        <header className="hidden lg:flex items-center justify-end px-8 py-4 bg-white border-b border-[#E5E7EB] sticky top-0 z-30">
          <div className="flex items-center space-x-2">
            {sensorOnline ? (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                <span className="w-2 h-2 mr-1.5 bg-emerald-600 rounded-full animate-pulse"></span>
                Sensor Online
              </span>
            ) : (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-800">
                <span className="w-2 h-2 mr-1.5 bg-red-600 rounded-full"></span>
                Sensor Offline
              </span>
            )}
          </div>
        </header>

        {/* Mobile Sensor Status Banner */}
        <div className="lg:hidden px-4 py-2 bg-white border-b border-[#E5E7EB] flex items-center justify-between text-xs font-semibold">
          <span className="text-gray-600">Status Perangkat:</span>
          {sensorOnline ? (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
              <span className="w-1.5 h-1.5 mr-1 bg-emerald-600 rounded-full animate-pulse"></span>
              Sensor Online
            </span>
          ) : (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-red-100 text-red-800">
              <span className="w-1.5 h-1.5 mr-1 bg-red-600 rounded-full"></span>
              Sensor Offline
            </span>
          )}
        </div>

        {/* Main Content Container */}
        <main className="flex-1 p-4 md:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  )
}
