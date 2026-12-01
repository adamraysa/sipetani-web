'use client'
import React, { useState, useEffect } from 'react'
import { Thermometer, Droplets, ShieldCheck } from 'lucide-react'
import ConfirmModal from '@/components/ui/ConfirmModal'

export default function ThresholdForm() {
  const [sav, setSav] = useState(false)
  const [err, setErr] = useState<string|null>(null)
  const [mod, setMod] = useState(false)
  const [f, setF] = useState({ sMin: '18', sMax: '30', kMin: '55', kMax: '70' })

  useEffect(() => {
    fetch('/api/threshold').then(r => r.json()).then(j => {
      if (j.status === 'success') {
        setF({
          sMin: String(j.data.suhuMinimum),
          sMax: String(j.data.suhuMaksimum),
          kMin: String(j.data.kelembapanMinimum),
          kMax: String(j.data.kelembapanMaksimum)
        })
      }
    })
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(null)
    const s1 = parseFloat(f.sMin)||0, s2 = parseFloat(f.sMax)||0
    const k1 = parseFloat(f.kMin)||0, k2 = parseFloat(f.kMax)||0

    if (s1 >= s2 || k1 >= k2) {
      setErr('Minimum harus lebih kecil dari maksimum')
      return
    }

    setSav(true)
    try {
      const res = await fetch('/api/threshold', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ suhuMinimum: s1, suhuMaksimum: s2, kelembapanMinimum: k1, kelembapanMaksimum: k2 }),
      })
      const j = await res.json()
      if (j.status === 'success') setMod(true)
      else setErr(j.message)
    } catch {
      setErr('Gagal menyimpan')
    } finally {
      setSav(false)
    }
  }

  return (
    <div className="bg-white rounded-2xl p-6 border border-[#E5E7EB] shadow-sm">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-2">
          <ShieldCheck className="w-5 h-5 text-[#0F4C29]" />
          <h2 className="text-lg font-bold text-gray-900">Pengaturan threshold</h2>
        </div>
        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">Aman</span>
      </div>

      {err && <div className="mb-4 p-3 bg-red-50 text-red-700 text-sm rounded-xl">{err}</div>}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1 flex items-center">
              <Thermometer className="w-4 h-4 mr-1 text-[#0F4C29]" /> Suhu Min (°C)
            </label>
            <input
              type="number"
              step="0.1"
              value={f.sMin}
              onChange={e => setF({...f, sMin: e.target.value})}
              className="w-full px-4 py-2.5 rounded-xl border border-[#E5E7EB] text-sm bg-white text-gray-900 font-semibold focus:ring-2 focus:ring-[#0F4C29] focus:outline-none"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1 flex items-center">
              <Thermometer className="w-4 h-4 mr-1 text-[#0F4C29]" /> Suhu Maks (°C)
            </label>
            <input
              type="number"
              step="0.1"
              value={f.sMax}
              onChange={e => setF({...f, sMax: e.target.value})}
              className="w-full px-4 py-2.5 rounded-xl border border-[#E5E7EB] text-sm bg-white text-gray-900 font-semibold focus:ring-2 focus:ring-[#0F4C29] focus:outline-none"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1 flex items-center">
              <Droplets className="w-4 h-4 mr-1 text-[#0F4C29]" /> Kelembapan Min (%)
            </label>
            <input
              type="number"
              step="0.1"
              value={f.kMin}
              onChange={e => setF({...f, kMin: e.target.value})}
              className="w-full px-4 py-2.5 rounded-xl border border-[#E5E7EB] text-sm bg-white text-gray-900 font-semibold focus:ring-2 focus:ring-[#0F4C29] focus:outline-none"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1 flex items-center">
              <Droplets className="w-4 h-4 mr-1 text-[#0F4C29]" /> Kelembapan Maks (%)
            </label>
            <input
              type="number"
              step="0.1"
              value={f.kMax}
              onChange={e => setF({...f, kMax: e.target.value})}
              className="w-full px-4 py-2.5 rounded-xl border border-[#E5E7EB] text-sm bg-white text-gray-900 font-semibold focus:ring-2 focus:ring-[#0F4C29] focus:outline-none"
              required
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={sav}
          className="w-full mt-4 py-3 bg-[#0F4C29] text-white font-semibold rounded-xl hover:bg-[#0B3A1F] text-sm disabled:opacity-50"
        >
          {sav ? 'Menyimpan...' : 'Simpan Pengaturan'}
        </button>
      </form>

      <ConfirmModal
        isOpen={mod}
        title="Threshold tersimpan"
        message="Pengaturan ambang batas suhu dan kelembapan gudang berhasil diperbarui."
        confirmText="OK"
        type="success"
        onConfirm={() => setMod(false)}
        onCancel={() => setMod(false)}
      />
    </div>
  )
}
