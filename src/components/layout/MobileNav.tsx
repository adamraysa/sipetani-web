'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Cpu, Menu as MenuIcon, X, LogOut, ChevronDown, ShieldCheck, User } from 'lucide-react'
import { NAVIGATION_ITEMS } from '@/lib/navigation'

interface MobileNavProps {
  user: {
    nama: string
    email: string
    role: 'SUPERADMIN' | 'CLIENT'
  }
}

export default function MobileNav({ user }: MobileNavProps) {
  const [isOpen, setIsOpen] = useState(false)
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
    <>
      {/* Mobile Top Header */}
      <header className="lg:hidden bg-[#0F4C29] text-white px-4 py-3.5 flex items-center justify-between sticky top-0 z-45 shadow-md">
        <div className="flex items-center space-x-3">
          <div className="bg-white rounded-xl p-2 flex items-center justify-center">
            <Cpu className="w-5 h-5 text-[#0F4C29]" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-wide leading-tight">SIPETANI</h1>
            <p className="text-[#B7F0B1] text-[11px] font-medium">IoT Gudang Presisi</p>
          </div>
        </div>

        <button
          onClick={() => setIsOpen(true)}
          className="bg-[#145D33] hover:bg-[#1a7542] text-white px-4 py-2 rounded-xl font-medium text-sm flex items-center space-x-1.5 shadow transition"
        >
          <span>Menu</span>
          <MenuIcon className="w-4 h-4" />
        </button>
      </header>

      {/* Full-Screen Drawer Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-50 bg-[#0F4C29] text-white flex flex-col overflow-y-auto animate-in fade-in duration-200">
          {/* Drawer Top Header */}
          <div className="px-4 py-3.5 flex items-center justify-between border-b border-[#145D33]">
            <div className="flex items-center space-x-3">
              <div className="bg-white rounded-xl p-2 flex items-center justify-center">
                <Cpu className="w-5 h-5 text-[#0F4C29]" />
              </div>
              <div>
                <h1 className="text-lg font-bold tracking-wide leading-tight">SIPETANI</h1>
                <p className="text-[#B7F0B1] text-[11px] font-medium">IoT Gudang Presisi</p>
              </div>
            </div>

            <button
              onClick={() => setIsOpen(false)}
              className="bg-[#145D33] hover:bg-[#1a7542] text-white px-4 py-2 rounded-xl font-medium text-sm flex items-center space-x-1.5 shadow transition"
            >
              <span>Menu</span>
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Drawer Body */}
          <div className="flex-1 px-4 py-6 space-y-6 max-w-lg mx-auto w-full">
            <div>
              <p className="text-[11px] font-semibold tracking-wider text-[#B7F0B1] uppercase mb-3 px-1">
                Menu Utama
              </p>
              <div className="space-y-2">
                {filteredItems.map((item) => {
                  const isActive = pathname === item.path || pathname.startsWith(`${item.path}/`)

                  return (
                    <Link
                      key={item.path}
                      href={item.path}
                      onClick={() => setIsOpen(false)}
                      className={`block w-full px-4 py-3.5 rounded-xl font-medium text-base transition-colors ${
                        isActive
                          ? 'bg-[#B7F0B1] text-[#0F4C29] font-semibold shadow'
                          : 'bg-[#145D33]/60 hover:bg-[#145D33] text-white'
                      }`}
                    >
                      {item.label}
                    </Link>
                  )
                })}
              </div>
            </div>

            {/* Mode Tampilan Section */}
            <div>
              <p className="text-[11px] font-semibold tracking-wider text-[#B7F0B1] uppercase mb-2 px-1">
                Mode tampilan
              </p>
              <div className="w-full px-4 py-3.5 bg-[#145D33]/60 border border-[#1f7c46] rounded-xl flex items-center justify-between text-white font-medium text-base">
                <span className="capitalize">
                  {user.role === 'SUPERADMIN' ? 'Superadmin' : 'Pengelola Gudang'}
                </span>
                <ChevronDown className="w-5 h-5 text-[#B7F0B1]" />
              </div>
            </div>

            {/* Administrator Sistem Section */}
            <div>
              <p className="text-[11px] font-semibold tracking-wider text-[#B7F0B1] uppercase mb-2 px-1">
                Administrator Sistem
              </p>
              <button
                onClick={() => {
                  setIsOpen(false)
                  handleLogout()
                }}
                className="w-full px-4 py-3.5 bg-[#145D33]/60 hover:bg-red-600/30 text-white rounded-xl font-medium text-base flex items-center justify-center space-x-2 transition"
              >
                <span>Keluar</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
