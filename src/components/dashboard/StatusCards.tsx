'use client'

import React from 'react'
import { CheckCircle2, AlertTriangle, WifiOff, Clock } from 'lucide-react'

interface StatusCardsProps {
  telemetriTerkini: {
    suhu: number
    kelembapan: number
    suhuAman: boolean
    kelembapanAman: boolean
  }
  threshold: {
    suhuMinimum: number
    suhuMaksimum: number
    kelembapanMinimum: number
    kelembapanMaksimum: number
  }
  statusGudang: string
  sensorOnline: boolean
  terakhirDiperbarui: string
}

export default function StatusCards({
  telemetriTerkini,
  threshold,
  statusGudang,
  sensorOnline,
  terakhirDiperbarui,
}: StatusCardsProps) {
  // Format WIB display for last updated time
  const formatTimeStr = (isoStr: string) => {
    try {
      const d = new Date(isoStr)
      return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false }) + ' WIB'
    } catch {
      return '10:06 WIB'
    }
  }

  // Determine warehouse status banner style & text
  let bannerBg = 'bg-[#0F4C29]'
  let bannerText = 'Kondisi Aman'
  let BannerIcon = CheckCircle2

  if (!sensorOnline || statusGudang === 'OFFLINE') {
    bannerBg = 'bg-amber-700'
    bannerText = 'Sensor Offline'
    BannerIcon = WifiOff
  } else if (statusGudang === 'BAHAYA' || !telemetriTerkini.suhuAman || !telemetriTerkini.kelembapanAman) {
    bannerBg = 'bg-[#DC2626]'
    bannerText = 'Lewati Batas Aman'
    BannerIcon = AlertTriangle
  } else if (statusGudang === 'BELUM_TERPANTAU') {
    bannerBg = 'bg-gray-600'
    bannerText = 'Belum Terpantau'
    BannerIcon = Clock
  }

  return (
    <div className="space-y-6">
      {/* Baris 1: Dua Kartu Metrik Berdampingan (Suhu & Kelembapan) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Suhu Card */}
        <div className="bg-white rounded-2xl p-6 border border-[#E5E7EB] shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600 font-medium text-sm">Suhu saat ini</span>
            <span
              className={`px-3 py-1 rounded-full text-xs font-semibold ${
                telemetriTerkini.suhuAman
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-red-100 text-red-800'
              }`}
            >
              {telemetriTerkini.suhuAman ? 'Aman' : 'Bahaya'}
            </span>
          </div>
          <div className="my-2">
            <span className="text-4xl lg:text-5xl font-bold tracking-tight text-gray-900">
              {telemetriTerkini.suhu.toFixed(1)} °C
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            Batas aman {threshold.suhuMinimum} °C – {threshold.suhuMaksimum} °C
          </p>
        </div>

        {/* Kelembapan Card */}
        <div className="bg-white rounded-2xl p-6 border border-[#E5E7EB] shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600 font-medium text-sm">Kelembapan</span>
            <span
              className={`px-3 py-1 rounded-full text-xs font-semibold ${
                telemetriTerkini.kelembapanAman
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-red-100 text-red-800'
              }`}
            >
              {telemetriTerkini.kelembapanAman ? 'Aman' : 'Bahaya'}
            </span>
          </div>
          <div className="my-2">
            <span className="text-4xl lg:text-5xl font-bold tracking-tight text-gray-900">
              {Math.round(telemetriTerkini.kelembapan)}%
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            Batas aman {threshold.kelembapanMinimum}% – {threshold.kelembapanMaksimum}%
          </p>
        </div>
      </div>

      {/* Baris 2: Banner Penuh Status Gudang */}
      <div className={`${bannerBg} text-white rounded-2xl p-6 shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between transition-colors`}>
        <div className="space-y-1">
          <span className="text-xs uppercase tracking-wider font-semibold opacity-90">Status gudang</span>
          <div className="flex items-center space-x-3">
            <BannerIcon className="w-8 h-8 text-white flex-shrink-0" />
            <h2 className="text-2xl lg:text-3xl font-bold tracking-wide">
              {bannerText === 'Kondisi Aman' ? '✓ Kondisi Aman' : bannerText}
            </h2>
          </div>
        </div>
        <div className="mt-4 sm:mt-0 text-sm opacity-90 font-medium">
          Terakhir diperbarui {formatTimeStr(terakhirDiperbarui)}
        </div>
      </div>
    </div>
  )
}
