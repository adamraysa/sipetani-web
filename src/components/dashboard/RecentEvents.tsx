'use client'

import React from 'react'
import Link from 'next/link'

interface EventItem {
  id: number
  kategori: string
  judul: string
  deskripsi: string
  waktuKejadian: string
}

interface RecentEventsProps {
  events: EventItem[]
}

export default function RecentEvents({ events }: RecentEventsProps) {
  // Helper for category dot color
  const getDotColor = (kategori: string, judul: string) => {
    if (kategori === 'Peringatan' || judul.toLowerCase().includes('lewat') || judul.toLowerCase().includes('bahaya')) {
      return 'bg-red-500'
    }
    if (kategori === 'Sistem') {
      return 'bg-blue-500'
    }
    return 'bg-gray-900'
  }

  return (
    <div className="bg-white rounded-2xl p-6 border border-[#E5E7EB] shadow-sm flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
            AKTIVITAS
          </span>
          <h2 className="text-xl font-bold text-gray-900">Kejadian terbaru</h2>
        </div>
        <Link
          href="/catatan-kejadian"
          className="text-sm font-semibold text-emerald-700 hover:text-emerald-800 transition"
        >
          Lihat semua
        </Link>
      </div>

      {/* Events List */}
      <div className="flex-1 space-y-5">
        {events.length === 0 ? (
          <div className="h-full flex items-center justify-center text-gray-400 text-sm py-8">
            Belum ada catatan kejadian.
          </div>
        ) : (
          events.map((ev) => {
            const dotColor = getDotColor(ev.kategori, ev.judul)
            const isAlert = dotColor === 'bg-red-500'

            return (
              <div key={ev.id} className="flex items-start space-x-3">
                <span className={`w-2.5 h-2.5 rounded-full ${dotColor} mt-1.5 flex-shrink-0`}></span>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-semibold ${isAlert ? 'text-red-600' : 'text-gray-900'} truncate`}>
                    {ev.judul}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">
                    {ev.deskripsi}
                  </p>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
