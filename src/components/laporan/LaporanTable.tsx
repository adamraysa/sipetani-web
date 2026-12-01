'use client'

import React from 'react'
import { formatWibDisplay } from '@/lib/time'

interface TelemetryItem {
  id: number
  suhu: number
  kelembapan: number
  statusEvaluasi: string
  waktuPencatatan: string
}

interface LaporanTableProps {
  items: TelemetryItem[]
  loading: boolean
}

export default function LaporanTable({ items, loading }: LaporanTableProps) {
  if (loading) {
    return (
      <div className="bg-white rounded-2xl p-12 text-center border border-[#E5E7EB] shadow-sm">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#0F4C29] mx-auto mb-3"></div>
        <p className="text-sm text-gray-500 font-medium">Memuat data telemetri...</p>
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="bg-white rounded-2xl p-12 text-center border border-[#E5E7EB] shadow-sm">
        <p className="text-base font-semibold text-gray-700">Tidak ada data telemetri</p>
        <p className="text-xs text-gray-500 mt-1">Silakan sesuaikan filter tanggal atau status.</p>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-2xl border border-[#E5E7EB] shadow-sm overflow-hidden">
      {/* Mobile Card View (md:hidden) */}
      <div className="block md:hidden divide-y divide-gray-100">
        {items.map((item) => {
          const isAman = item.statusEvaluasi === 'Aman'
          return (
            <div key={item.id} className="p-4 space-y-2 hover:bg-gray-50 transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-500">
                  {formatWibDisplay(item.waktuPencatatan)}
                </span>
                <span
                  className={`px-2.5 py-0.5 text-xs font-semibold rounded-full border ${
                    isAman
                      ? 'bg-[#DCFCE7] text-[#16A34A] border-[#BBF7D0]'
                      : 'bg-[#FEE2E2] text-[#DC2626] border-[#FECACA]'
                  }`}
                >
                  {item.statusEvaluasi}
                </span>
              </div>
              <div className="flex items-center space-x-6 pt-1">
                <div>
                  <span className="text-xs text-gray-400 block">Suhu</span>
                  <span className="text-sm font-bold text-gray-900">{item.suhu.toFixed(1)} °C</span>
                </div>
                <div>
                  <span className="text-xs text-gray-400 block">Kelembapan</span>
                  <span className="text-sm font-bold text-gray-900">{item.kelembapan.toFixed(1)} %</span>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Desktop Table View (hidden md:table) */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 border-b border-[#E5E7EB] text-xs font-semibold text-gray-600 uppercase tracking-wider">
              <th className="py-3.5 px-6">Waktu (WIB)</th>
              <th className="py-3.5 px-6">Suhu (°C)</th>
              <th className="py-3.5 px-6">Kelembapan (%)</th>
              <th className="py-3.5 px-6">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB] text-sm">
            {items.map((item) => {
              const isAman = item.statusEvaluasi === 'Aman'
              return (
                <tr key={item.id} className="hover:bg-gray-50/80 transition">
                  <td className="py-4 px-6 text-gray-700 font-medium">
                    {formatWibDisplay(item.waktuPencatatan)}
                  </td>
                  <td className="py-4 px-6 text-gray-900 font-semibold">{item.suhu.toFixed(1)} °C</td>
                  <td className="py-4 px-6 text-gray-900 font-semibold">{item.kelembapan.toFixed(1)} %</td>
                  <td className="py-4 px-6">
                    <span
                      className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full border ${
                        isAman
                          ? 'bg-[#DCFCE7] text-[#16A34A] border-[#BBF7D0]'
                          : 'bg-[#FEE2E2] text-[#DC2626] border-[#FECACA]'
                      }`}
                    >
                      {item.statusEvaluasi}
                    </span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
