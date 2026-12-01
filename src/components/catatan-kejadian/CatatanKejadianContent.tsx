'use client'

import React, { useState, useEffect } from 'react'
import { FileClock, Filter, ShieldAlert, Cpu, Settings } from 'lucide-react'
import { formatWibDisplay } from '@/lib/time'

interface LogItem {
  id: number
  kategori: string
  judul: string
  deskripsi: string
  waktuKejadian: string
}

export default function CatatanKejadianContent() {
  const [kategoriFilter, setKategoriFilter] = useState('Semua kejadian')
  const [logs, setLogs] = useState<LogItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchLogs(kategoriFilter)
  }, [kategoriFilter])

  const fetchLogs = async (kat: string) => {
    try {
      setLoading(true)
      const res = await fetch(`/api/catatan-kejadian?kategori=${encodeURIComponent(kat)}`)
      const json = await res.json()
      if (json.status === 'success') {
        setLogs(json.data)
      }
    } catch (err) {
      console.error('Failed to fetch logs:', err)
    } finally {
      setLoading(false)
    }
  }

  const getBadgeColor = (kat: string) => {
    switch (kat) {
      case 'Sensor':
        return 'bg-[#DCFCE7] text-[#16A34A] border-[#BBF7D0]'
      case 'Peringatan':
        return 'bg-[#FEE2E2] text-[#DC2626] border-[#FECACA]'
      case 'Sistem':
        return 'bg-blue-50 text-blue-700 border-blue-200'
      default:
        return 'bg-gray-100 text-gray-700 border-gray-200'
    }
  }

  const getCategoryIcon = (kat: string) => {
    switch (kat) {
      case 'Sensor':
        return <Cpu className="w-4 h-4 text-[#16A34A]" />
      case 'Peringatan':
        return <ShieldAlert className="w-4 h-4 text-[#DC2626]" />
      case 'Sistem':
        return <Settings className="w-4 h-4 text-blue-600" />
      default:
        return <FileClock className="w-4 h-4 text-gray-600" />
    }
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header Card */}
      <div className="bg-white rounded-2xl p-6 border border-[#E5E7EB] shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="text-xs font-semibold tracking-wider text-[#0F4C29] uppercase mb-1">
            REKAM JEJAK SISTEM
          </div>
          <h2 className="text-xl font-bold text-gray-900">Catatan kejadian</h2>
          <p className="text-sm text-gray-500 mt-0.5">Riwayat aktivitas dan perubahan kondisi secara otomatis.</p>
        </div>

        {/* Filter Dropdown */}
        <div className="flex items-center space-x-2">
          <Filter className="w-4 h-4 text-gray-400" />
          <select
            value={kategoriFilter}
            onChange={(e) => setKategoriFilter(e.target.value)}
            className="px-4 py-2 bg-gray-50 border border-[#E5E7EB] rounded-xl text-sm font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#0F4C29]"
          >
            <option value="Semua kejadian">Semua kejadian</option>
            <option value="Sensor">Sensor</option>
            <option value="Sistem">Sistem</option>
            <option value="Peringatan">Peringatan</option>
          </select>
        </div>
      </div>

      {/* Timeline List */}
      {loading ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-[#E5E7EB] shadow-sm">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#0F4C29] mx-auto mb-3"></div>
          <p className="text-sm text-gray-500 font-medium">Memuat catatan kejadian...</p>
        </div>
      ) : logs.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-[#E5E7EB] shadow-sm">
          <FileClock className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <p className="text-base font-semibold text-gray-700">Tidak ada catatan kejadian</p>
          <p className="text-xs text-gray-500 mt-1">Belum ada aktivitas yang tercatat untuk kategori ini.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {logs.map((log) => (
            <div
              key={log.id}
              className="bg-white rounded-2xl p-5 border border-[#E5E7EB] shadow-sm hover:shadow-md transition flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="flex items-start space-x-4">
                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100 mt-0.5">
                  {getCategoryIcon(log.kategori)}
                </div>
                <div>
                  <h3 className="text-base font-semibold text-gray-900">{log.judul}</h3>
                  <p className="text-sm text-gray-600 mt-0.5">{log.deskripsi}</p>
                  <p className="text-xs text-gray-400 mt-2 md:hidden">
                    {formatWibDisplay(log.waktuKejadian)}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between md:justify-end space-x-4 border-t md:border-t-0 pt-3 md:pt-0 border-gray-100">
                <span className="text-xs text-gray-500 hidden md:block">
                  {formatWibDisplay(log.waktuKejadian)}
                </span>
                <span
                  className={`text-xs font-semibold px-3 py-1 rounded-full border ${getBadgeColor(
                    log.kategori
                  )}`}
                >
                  {log.kategori}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
