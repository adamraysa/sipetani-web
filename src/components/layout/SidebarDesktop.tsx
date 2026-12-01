'use client'

import React from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Cpu, LogOut, ShieldCheck, User } from 'lucide-react'
import { NAVIGATION_ITEMS } from '@/lib/navigation'

interface SidebarDesktopProps {
  user: {
    nama: string
    email: string
    role: 'SUPERADMIN' | 'CLIENT'
  }
}

export default function SidebarDesktop({ user }: SidebarDesktopProps) {
  const pathname = usePathname()
  const router = useRouter()

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
      router.push('/login')
      router.refresh()
    } catch (err) {
      console.error('Logout error:', err)
    }
  }

  const filteredItems = NAVIGATION_ITEMS.filter((item) => {
    if (item.adminOnly && user.role !== 'SUPERADMIN') {
      return false
    }
    return true
  })

  return (
    <aside className="hidden lg:flex flex-col w-64 bg-[#0F4C29] text-white min-h-screen sticky top-0 border-r border-[#0c3d21]">
      {/* Brand Header */}
      <div className="p-6 border-b border-[#145D33] flex items-center space-x-3">
        <div className="bg-white rounded-2xl p-2.5 flex items-center justify-center shadow">
          <Cpu className="w-6 h-6 text-[#0F4C29]" />
        </div>
        <div>
          <h1 className="text-xl font-bold tracking-wide">SIPETANI</h1>
          <p className="text-[#B7F0B1] text-xs font-medium">IoT Gudang Presisi</p>
        </div>
      </div>

      {/* Navigation Menu */}
      <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
        <div className="text-[10px] font-semibold tracking-wider text-[#B7F0B1] uppercase px-3 mb-3">
          Menu Utama
        </div>
        {filteredItems.map((item) => {
          const Icon = item.icon
          const isActive = pathname === item.path || pathname.startsWith(`${item.path}/`)

          return (
            <Link
              key={item.path}
              href={item.path}
              className={`flex items-center space-x-3 px-4 py-3 rounded-xl font-medium text-sm transition-colors ${
                isActive
                  ? 'bg-[#B7F0B1] text-[#0F4C29] shadow-sm font-semibold'
                  : 'text-white hover:bg-[#145D33]'
              }`}
            >
              <Icon className={`w-5 h-5 ${isActive ? 'text-[#0F4C29]' : 'text-white'}`} />
              <span className="flex-1">{item.label}</span>
              {item.adminOnly && (
                <span className="text-[10px] bg-white/20 text-white px-1.5 py-0.5 rounded font-bold">
                  Admin
                </span>
              )}
            </Link>
          )
        })}
      </nav>

      {/* User Profile & Logout */}
      <div className="p-4 border-t border-[#145D33] bg-[#0c3d21]/50">
        <div className="flex items-center space-x-3 mb-3 px-2">
          <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center text-[#B7F0B1] font-bold">
            {user.role === 'SUPERADMIN' ? <ShieldCheck className="w-5 h-5" /> : <User className="w-5 h-5" />}
          </div>
          <div className="overflow-hidden flex-1">
            <p className="text-sm font-semibold text-white truncate">{user.nama}</p>
            <p className="text-xs text-[#B7F0B1] capitalize lowercase">
              {user.role === 'SUPERADMIN' ? 'Superadmin' : 'Pengelola Gudang'}
            </p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center space-x-2 px-4 py-2.5 bg-red-600/20 hover:bg-red-600/30 text-red-200 rounded-xl font-medium text-sm transition"
        >
          <LogOut className="w-4 h-4" />
          <span>Keluar</span>
        </button>
      </div>
    </aside>
  )
}
