'use client'
import React, { useEffect, useState } from 'react'
import { MessageSquare, Send, Bell, ShieldAlert } from 'lucide-react'
import ConfirmModal from '@/components/ui/ConfirmModal'
import NotificationTutorial from '@/components/kontak-notifikasi/NotificationTutorial'

export default function KontakPage() {
  const [load, setLoad] = useState(true), [sav, setSav] = useState(false)
  const [err, setErr] = useState<string|null>(null), [mod, setMod] = useState(false)
  const [f, setF] = useState({ wa: '', waAct: true, tg: '', tgAct: true })

  useEffect(() => {
    fetch('/api/kontak').then(r => r.json()).then(j => {
      if (j.status === 'success') setF({ wa: j.data.nomorWhatsApp||'', waAct: j.data.whatsappAktif, tg: j.data.telegramChatId||'', tgAct: j.data.telegramAktif })
      else setErr(j.message)
    }).catch(() => setErr('Error')).finally(() => setLoad(false))
  }, [])

  const handleSub = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(null)
    if (!f.wa && !f.tg) { setErr('Minimal isi salah satu'); return }
    setSav(true)
    try {
      const res = await fetch('/api/kontak', {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nomorWhatsApp: f.wa, whatsappAktif: f.waAct, telegramChatId: f.tg, telegramAktif: f.tgAct }),
      })
      const j = await res.json()
      if (j.status === 'success') setMod(true)
      else setErr(j.message)
    } catch { setErr('Gagal') } finally { setSav(false) }
  }

  if (load) return <div className="flex justify-center min-h-[60vh] items-center"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#0F4C29]"></div></div>

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">Kontak Notifikasi</h1>
        <p className="text-gray-600 text-sm mt-1">Kelola penerima pesan peringatan.</p>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white rounded-2xl p-6 border border-[#E5E7EB] shadow-sm space-y-6">
          <h2 className="text-xl font-bold text-gray-900">Kontak notifikasi</h2>
          {err && <div className="p-3 bg-red-50 text-red-700 text-sm rounded-xl">{err}</div>}
          <form onSubmit={handleSub} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase mb-1">WhatsApp</label>
              <input type="text" value={f.wa} onChange={e => setF({...f, wa: e.target.value})} placeholder="+62..." className="w-full px-4 py-2.5 rounded-xl border border-[#E5E7EB] text-sm bg-white text-gray-900 font-semibold focus:ring-2 focus:ring-[#0F4C29] focus:outline-none" />
            </div>
            <div className="p-3 rounded-xl bg-[#F6F8F7] border border-[#E5E7EB] flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <MessageSquare className="w-5 h-5 text-emerald-600" />
                <span className="text-sm font-semibold text-gray-900">WhatsApp Bot</span>
              </div>
              <input type="checkbox" checked={f.waAct} onChange={e => setF({...f, waAct: e.target.checked})} className="w-4 h-4 accent-[#0F4C29]" />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Telegram Chat ID</label>
              <input type="text" value={f.tg} onChange={e => setF({...f, tg: e.target.value})} placeholder="ID..." className="w-full px-4 py-2.5 rounded-xl border border-[#E5E7EB] text-sm bg-white text-gray-900 font-semibold focus:ring-2 focus:ring-[#0F4C29] focus:outline-none" />
            </div>
            <div className="p-3 rounded-xl bg-[#F6F8F7] border border-[#E5E7EB] flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Send className="w-5 h-5 text-blue-600" />
                <span className="text-sm font-semibold text-gray-900">Telegram Bot</span>
              </div>
              <input type="checkbox" checked={f.tgAct} onChange={e => setF({...f, tgAct: e.target.checked})} className="w-4 h-4 accent-[#0F4C29]" />
            </div>
            <button type="submit" disabled={sav} className="w-full py-3 bg-[#0F4C29] text-white font-semibold rounded-xl hover:bg-[#0B3A1F] text-sm disabled:opacity-50">
              {sav ? 'Menyimpan...' : 'Simpan Kontak'}
            </button>
          </form>
        </div>
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-[#EBF5EE] rounded-2xl p-6 border border-emerald-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between"><div className="flex items-center space-x-2"><Bell className="w-5 h-5 text-[#0F4C29]" /><h2 className="text-lg font-bold text-[#0F4C29]">SIPETANI Alert</h2></div><span className="text-xs text-gray-500">Sekarang</span></div>
            <div className="space-y-3 bg-white rounded-xl p-4 border border-emerald-100 shadow-inner">
              <div className="text-red-600 font-bold text-base flex items-center"><ShieldAlert className="w-4 h-4 mr-1" /> Lewati Batas Aman</div>
              <p className="text-sm text-gray-800">Kelembapan gudang 72%.</p>
              <div className="text-xs text-gray-600 space-y-0.5 pt-2 border-t border-gray-100"><p>Waktu: 08:14 WIB</p><p>Suhu: 30,8 °C</p></div>
              <p className="text-xs text-gray-500 italic pt-1">Buka ventilasi atau exhaust.</p>
            </div>
          </div>
          <NotificationTutorial />
        </div>
      </div>
      <ConfirmModal isOpen={mod} title="Kontak tersimpan" message="Kontak notifikasi berhasil diperbarui." confirmText="OK" type="success" onConfirm={() => setMod(false)} onCancel={() => setMod(false)} />
    </div>
  )
}


