'use client'

import React, { useEffect, useState, useCallback } from 'react'
import StatusCards from '@/components/dashboard/StatusCards'
import TrendChart from '@/components/dashboard/TrendChart'
import RecentEvents from '@/components/dashboard/RecentEvents'

interface DashboardData {
  sensorOnline: boolean
  statusGudang: string
  terakhirDiperbarui: string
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
  grafikTren: Array<{
    waktu: string
    timestamp: string
    suhu: number
    kelembapan: number
  }>
  kejadianTerbaru: Array<{
    id: number
    kategori: string
    judul: string
    deskripsi: string
    waktuKejadian: string
  }>
}

export default function DashboardPage() {
  const [range, setRange] = useState('24h')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<DashboardData | null>(null)

  const fetchDashboardData = useCallback(async () => {
    try {
      const res = await fetch(`/api/dashboard?range=${range}`)
      const json = await res.json()
      if (json.status === 'success') {
        setData(json.data)
        setError(null)
      } else {
        setError(json.message || 'Gagal memuat data dashboard')
      }
    } catch (err) {
      console.error('Error fetching dashboard:', err)
      setError('Terjadi kesalahan jaringan')
    } finally {
      setLoading(false)
    }
  }, [range])

  useEffect(() => {
    fetchDashboardData()

    // Auto-refresh every 45 seconds
    const interval = setInterval(() => {
      fetchDashboardData()
    }, 45000)

    return () => clearInterval(interval)
  }, [fetchDashboardData])

  if (loading && !data) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#0F4C29]"></div>
      </div>
    )
  }

  if (error && !data) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 px-6 py-4 rounded-2xl">
        <p className="font-semibold">Gagal memuat dashboard</p>
        <p className="text-sm">{error}</p>
      </div>
    )
  }

  const defaultData: DashboardData = data || {
    sensorOnline: false,
    statusGudang: 'BELUM_TERPANTAU',
    terakhirDiperbarui: new Date().toISOString(),
    telemetriTerkini: { suhu: 0, kelembapan: 0, suhuAman: true, kelembapanAman: true },
    threshold: { suhuMinimum: 18, suhuMaksimum: 30, kelembapanMinimum: 55, kelembapanMaksimum: 70 },
    grafikTren: [],
    kejadianTerbaru: [],
  }

  return (
    <div className="space-y-6">
      {/* Page Title Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">Dashboard</h1>
        <p className="text-gray-600 text-sm mt-1">Ringkasan kondisi gudang secara real-time.</p>
      </div>

      {/* Baris 1 & 2: Status Cards & Banner */}
      <StatusCards
        telemetriTerkini={defaultData.telemetriTerkini}
        threshold={defaultData.threshold}
        statusGudang={defaultData.statusGudang}
        sensorOnline={defaultData.sensorOnline}
        terakhirDiperbarui={defaultData.terakhirDiperbarui}
      />

      {/* Baris 3 & 4: Grid Desktop lg:grid-cols-3 (TrendChart takes 2 cols, RecentEvents takes 1 col) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        <div className="lg:col-span-2">
          <TrendChart
            grafikTren={defaultData.grafikTren}
            range={range}
            onRangeChange={setRange}
          />
        </div>
        <div className="lg:col-span-1">
          <RecentEvents events={defaultData.kejadianTerbaru} />
        </div>
      </div>
    </div>
  )
}
