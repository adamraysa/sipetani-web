'use client'
import React, { useEffect, useState } from 'react'
import { AlertTriangle, CheckCircle2, ShieldAlert, Clock } from 'lucide-react'

interface RekomendasiTindakan {
  nomor: string
  judul: string
  deskripsi: string
}

interface RiwayatPeringatanItem {
  id: number
  parameter: string
  nilai: string
  waktuKejadian: string
  status: string
}

interface PeringatanAktif {
  sedangBahaya: boolean
  parameter: string | null
  nilaiTerukur: string | null
  batasAman: string | null
  waktuKejadian: string | null
}

interface PeringatanData {
  peringatanAktif: PeringatanAktif
  rekomendasiTindakan: RekomendasiTindakan[]
  riwayatPeringatan: RiwayatPeringatanItem[]
}

export default function PeringatanPage() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<PeringatanData | null>(null)

  useEffect(() => {
    fetch('/api/peringatan')
      .then(res => res.json())
      .then(json => json.status === 'success' ? setData(json.data) : setError(json.message))
      .catch(() => setError('Kesalahan jaringan'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="flex justify-center min-h-[60vh] items-center"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#0F4C29]"></div></div>
  if (error || !data) return <div className="bg-red-50 p-6 rounded-2xl text-red-700">{error || 'Error'}</div>

  const { peringatanAktif, rekomendasiTindakan, riwayatPeringatan } = data

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">Peringatan</h1>
        <p className="text-gray-600 text-sm mt-1">Pantau kondisi yang melewati batas aman.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          <div className={`rounded-2xl p-6 border ${peringatanAktif.sedangBahaya ? 'bg-[#FEF2F2] border-red-200' : 'bg-white border-[#E5E7EB]'}`}>
            <div className="flex items-center justify-between mb-4">
              <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${peringatanAktif.sedangBahaya ? 'bg-red-100 text-red-800' : 'bg-emerald-100 text-emerald-800'}`}>
                {peringatanAktif.sedangBahaya ? <AlertTriangle className="w-3.5 h-3.5 mr-1 text-red-600 animate-pulse" /> : <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-600" />}
                {peringatanAktif.sedangBahaya ? 'Lewati Batas Aman' : 'Kondisi Aman'}
              </span>
              {peringatanAktif.waktuKejadian && (
                <span className="text-xs text-gray-500 flex items-center">
                  <Clock className="w-3.5 h-3.5 mr-1" />
                  {new Date(peringatanAktif.waktuKejadian).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })} WIB
                </span>
              )}
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">
              {peringatanAktif.sedangBahaya ? `${peringatanAktif.parameter} melebihi threshold` : 'Semua parameter dalam batas aman'}
            </h2>
            {peringatanAktif.sedangBahaya ? (
              <p className="text-2xl lg:text-3xl font-extrabold text-red-600">
                {peringatanAktif.nilaiTerukur} <span className="text-lg font-normal text-gray-600">· Batas: {peringatanAktif.batasAman}</span>
              </p>
            ) : (
              <p className="text-sm text-gray-600">Gudang stabil dan terpantau 24/7.</p>
            )}
          </div>

          <div className="bg-white rounded-2xl p-6 border border-[#E5E7EB] space-y-4">
            <div className="flex items-center space-x-2">
              <ShieldAlert className="w-5 h-5 text-[#0F4C29]" />
              <h2 className="text-lg font-bold text-gray-900">Lakukan pemeriksaan manual</h2>
            </div>
            <div className="space-y-3">
              {rekomendasiTindakan.map((item: RekomendasiTindakan) => (
                <div key={item.nomor} className="p-4 rounded-xl bg-[#F6F8F7] border border-[#E5E7EB] flex items-start space-x-4">
                  <span className="text-base font-bold text-[#0F4C29] bg-emerald-100 px-2.5 py-1 rounded-lg">{item.nomor}</span>
                  <div>
                    <h3 className="font-semibold text-gray-900 text-sm">{item.judul}</h3>
                    <p className="text-xs text-gray-600 mt-0.5">{item.deskripsi}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl p-6 border border-[#E5E7EB] space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-gray-900">Riwayat Peringatan</h2>
            <span className="text-xs text-gray-500">7 Hari Terakhir</span>
          </div>
          <div className="space-y-3">
            {riwayatPeringatan.length === 0 ? (
              <p className="text-sm text-gray-500 text-center py-6">Belum ada riwayat peringatan.</p>
            ) : (
              riwayatPeringatan.map((r: RiwayatPeringatanItem) => {
                const isB = r.status === 'Lewati Batas Aman'
                const dt = new Date(r.waktuKejadian)
                return (
                  <div key={r.id} className="p-4 rounded-xl border border-[#E5E7EB] hover:bg-gray-50">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-gray-900 text-sm">{r.parameter} · {r.nilai}</span>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${isB ? 'bg-red-100 text-red-800' : 'bg-emerald-100 text-emerald-800'}`}>{r.status}</span>
                    </div>
                    <p className="text-xs text-gray-500">{dt.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', timeZone: 'Asia/Jakarta' })}, {dt.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })} WIB</p>
                  </div>
                )
              })
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
