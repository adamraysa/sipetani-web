'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { Download, Calendar, Filter } from 'lucide-react'
import LaporanTable from './LaporanTable'
import ConfirmModal from '@/components/ui/ConfirmModal'
import { downloadCSV, downloadPDF, TelemetryExportItem, SummaryStats } from '@/lib/exportReport'

export default function UnduhLaporanContent() {
  const todayStr = new Date().toISOString().split('T')[0]
  const [startDate, setStartDate] = useState(todayStr)
  const [endDate, setEndDate] = useState(todayStr)
  const [status, setStatus] = useState('Semua status')
  const [page, setPage] = useState(1)
  const [limit] = useState(10)

  const [items, setItems] = useState<TelemetryExportItem[]>([])
  const [ringkasan, setRingkasan] = useState<SummaryStats>({
    totalData: 0, suhuRataRata: 0, suhuMin: 0, suhuMaks: 0,
    kelembapanRataRata: 0, kelembapanMin: 0, kelembapanMaks: 0, jumlahBahaya: 0,
  })
  const [totalPages, setTotalPages] = useState(1)
  const [totalItems, setTotalItems] = useState(0)
  const [loading, setLoading] = useState(false)
  const [modalState, setModalState] = useState({ isOpen: false, title: '', message: '' })

  const fetchReportData = useCallback(async () => {
    try {
      setLoading(true)
      const q = new URLSearchParams({ startDate, endDate, status, page: page.toString(), limit: limit.toString() })
      const res = await fetch(`/api/laporan?${q.toString()}`)
      const json = await res.json()
      if (json.status === 'success') {
        setItems(json.data.items)
        setRingkasan(json.data.ringkasan)
        setTotalPages(json.data.pagination.totalPages)
        setTotalItems(json.data.pagination.totalItems)
      }
    } catch (err) {
      console.error('Fetch report error:', err)
    } finally {
      setLoading(false)
    }
  }, [startDate, endDate, status, page, limit])

  useEffect(() => {
    fetchReportData()
  }, [fetchReportData])

  const handleExport = async (format: 'CSV' | 'PDF') => {
    try {
      const q = new URLSearchParams({ startDate, endDate, status, all: 'true' })
      const res = await fetch(`/api/laporan?${q.toString()}`)
      const json = await res.json()
      if (json.status !== 'success') return

      const exportItems: TelemetryExportItem[] = json.data.items
      const periodText = `${startDate} s.d. ${endDate}`

      if (format === 'CSV') downloadCSV(exportItems, periodText)
      else downloadPDF(exportItems, ringkasan, periodText)

      await fetch('/api/laporan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tanggalMulai: startDate, tanggalAkhir: endDate, formatFile: format }),
      })

      setModalState({
        isOpen: true,
        title: `Ekspor ${format} Selesai`,
        message: `Laporan telemetri periode ${periodText} berhasil diunduh dalam format ${format}.`,
      })
    } catch (err) {
      console.error('Export error:', err)
    }
  }
  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="bg-white rounded-2xl p-6 border border-[#E5E7EB] shadow-sm space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="text-xs font-semibold tracking-wider text-[#0F4C29] uppercase mb-1">DATA TELEMETRI</div>
            <h2 className="text-xl font-bold text-gray-900">Unduh laporan</h2>
            <p className="text-sm text-gray-500 mt-0.5">Ekspor dan tinjau data telemetri historis gudang.</p>
          </div>
          <div className="flex items-center space-x-3">
            <button onClick={() => handleExport('CSV')} className="flex-1 md:flex-none flex items-center justify-center space-x-2 px-5 py-3 bg-[#0F4C29] hover:bg-[#0B3A1F] text-white font-semibold rounded-xl text-sm shadow-sm transition">
              <Download className="w-4 h-4" /><span>Unduh CSV</span>
            </button>
            <button onClick={() => handleExport('PDF')} className="flex-1 md:flex-none flex items-center justify-center space-x-2 px-5 py-3 bg-[#DCFCE7] hover:bg-[#BBF7D0] text-[#0F4C29] font-semibold rounded-xl text-sm transition border border-[#BBF7D0]">
              <Download className="w-4 h-4" /><span>Unduh PDF</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-gray-100">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5 flex items-center space-x-1">
              <Calendar className="w-3.5 h-3.5 text-gray-400" /><span>Tanggal Mulai</span>
            </label>
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full px-4 py-2.5 bg-gray-50 border border-[#E5E7EB] rounded-xl text-sm font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#0F4C29]" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5 flex items-center space-x-1">
              <Calendar className="w-3.5 h-3.5 text-gray-400" /><span>Tanggal Akhir</span>
            </label>
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full px-4 py-2.5 bg-gray-50 border border-[#E5E7EB] rounded-xl text-sm font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#0F4C29]" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5 flex items-center space-x-1">
              <Filter className="w-3.5 h-3.5 text-gray-400" /><span>Status Kondisi</span>
            </label>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full px-4 py-2.5 bg-gray-50 border border-[#E5E7EB] rounded-xl text-sm font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#0F4C29]">
              <option value="Semua status">Semua status</option>
              <option value="Aman">Aman</option>
              <option value="Lewati Batas Aman">Lewati Batas Aman</option>
            </select>
          </div>
        </div>
      </div>

      <LaporanTable items={items} loading={loading} />

      <div className="flex flex-col md:flex-row items-center justify-between bg-white rounded-2xl p-4 border border-[#E5E7EB] shadow-sm gap-4 text-sm text-gray-600">
        <div>Menampilkan <span className="font-semibold text-gray-900">{items.length}</span> dari <span className="font-semibold text-gray-900">{totalItems}</span> data · Halaman <span className="font-semibold text-gray-900">{page}</span> dari <span className="font-semibold text-gray-900">{totalPages || 1}</span></div>
        <div className="flex items-center space-x-2">
          <button onClick={() => setPage((p) => Math.max(p - 1, 1))} disabled={page === 1} className="px-4 py-2 bg-gray-50 border border-[#E5E7EB] rounded-xl font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-50 transition">Sebelumnya</button>
          <button onClick={() => setPage((p) => Math.min(p + 1, totalPages))} disabled={page >= totalPages} className="px-4 py-2 bg-gray-50 border border-[#E5E7EB] rounded-xl font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-50 transition">Berikutnya</button>
        </div>
      </div>

      <ConfirmModal isOpen={modalState.isOpen} title={modalState.title} message={modalState.message} confirmText="Tutup" type="success" onConfirm={() => setModalState({ ...modalState, isOpen: false })} onCancel={() => setModalState({ ...modalState, isOpen: false })} />
    </div>
  )
}

