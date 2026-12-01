'use client'
import React from 'react'
import { Info } from 'lucide-react'

export default function ThresholdInfoCard() {
  return (
    <div className="bg-white rounded-2xl p-6 border border-[#E5E7EB] shadow-sm space-y-4">
      <div className="flex items-center space-x-2">
        <Info className="w-5 h-5 text-[#0F4C29]" />
        <h2 className="text-lg font-bold text-gray-900">Threshold bekerja?</h2>
      </div>
      <div className="space-y-3 text-sm text-gray-600">
        <div className="p-3 rounded-xl bg-[#F6F8F7] border border-[#E5E7EB]">1. Sistem membandingkan data sensor.</div>
        <div className="p-3 rounded-xl bg-[#F6F8F7] border border-[#E5E7EB]">2. Status berubah jika melewati batas.</div>
        <div className="p-3 rounded-xl bg-[#F6F8F7] border border-[#E5E7EB]">3. Kontak aktif menerima notifikasi.</div>
        <div className="p-3 rounded-xl bg-[#F6F8F7] border border-[#E5E7EB]">4. Kejadian tercatat di logbook.</div>
      </div>
    </div>
  )
}
