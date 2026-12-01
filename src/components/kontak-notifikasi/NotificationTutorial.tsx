'use client'
import React, { useState } from 'react'
import { HelpCircle, Send, MessageSquare, ExternalLink, Copy, Check } from 'lucide-react'

export default function NotificationTutorial() {
  const [tab, setTab] = useState<'tg' | 'wa'>('tg')
  const [copied, setCopied] = useState(false)

  const copyText = (t: string) => {
    navigator.clipboard.writeText(t)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="bg-white rounded-2xl p-6 border border-[#E5E7EB] shadow-sm space-y-4">
      <div className="flex items-center space-x-2 pb-3 border-b border-gray-100">
        <HelpCircle className="w-5 h-5 text-[#0F4C29]" />
        <h2 className="text-lg font-bold text-gray-900">Panduan Pengaktifan Bot</h2>
      </div>

      <div className="grid grid-cols-2 gap-2 p-1 bg-[#F6F8F7] rounded-xl border border-[#E5E7EB]">
        <button
          onClick={() => setTab('tg')}
          className={`flex items-center justify-center space-x-1.5 py-2 px-3 rounded-lg text-xs font-bold transition-all ${
            tab === 'tg' ? 'bg-[#0F4C29] text-white shadow-sm' : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <Send className="w-3.5 h-3.5" />
          <span>Telegram Bot</span>
        </button>
        <button
          onClick={() => setTab('wa')}
          className={`flex items-center justify-center space-x-1.5 py-2 px-3 rounded-lg text-xs font-bold transition-all ${
            tab === 'wa' ? 'bg-[#0F4C29] text-white shadow-sm' : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>WhatsApp Bot</span>
        </button>
      </div>

      {tab === 'tg' ? (
        <div className="space-y-3 text-sm text-gray-700">
          <div className="p-3 bg-blue-50 border border-blue-100 rounded-xl space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-blue-900 text-xs uppercase">Bot Telegram</span>
              <a
                href="https://t.me/Sipetani_bot"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center space-x-1 text-xs font-semibold text-blue-700 hover:underline bg-white px-2.5 py-1 rounded-lg border border-blue-200 shadow-sm"
              >
                <span>Buka Bot</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <div className="flex items-center justify-between bg-white px-3 py-2 rounded-lg border border-blue-200">
              <code className="text-xs font-mono font-bold text-blue-900">@Sipetani_bot</code>
              <button
                onClick={() => copyText('Sipetani_bot')}
                className="text-xs text-blue-700 hover:text-blue-900 flex items-center space-x-1 font-semibold"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Tersalin' : 'Salin'}</span>
              </button>
            </div>
          </div>
          <div className="space-y-1.5 text-xs text-gray-600">
           <p className="font-semibold text-gray-800">Langkah-langkah:</p>
  <ol className="list-decimal list-inside space-y-1 pl-1">
    <li>
      Cari bot <strong>@userinfobot</strong> di Telegram, lalu kirim perintah{" "}
      <code className="bg-gray-100 px-1 py-0.5 rounded text-gray-800 font-mono">/start</code>{" "}
      untuk mendapatkan angka <strong>Id</strong> (Telegram Chat ID) Anda.
    </li>
    <li>
      Buka bot <strong>@Sipetani_bot</strong> (atau klik tombol <em>Buka Bot</em> di atas) dan klik{" "}
      <strong>Start</strong> agar bot diizinkan mengirim notifikasi ke akun Anda.
    </li>
    <li>
      Salin angka <strong>Chat ID</strong> dari <strong>@userinfobot</strong> ke kolom{" "}
      <em>Telegram Chat ID</em> di samping, aktifkan toggle, lalu klik <strong>Simpan</strong>.
    </li>
  </ol>
          </div>
        </div>
      ) : (
        <div className="space-y-3 text-sm text-gray-700">
          <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl space-y-2">
            <span className="font-bold text-emerald-900 text-xs uppercase">WhatsApp Gateway (Fonnte)</span>
            <div className="flex items-center justify-between bg-white px-3 py-2 rounded-lg border border-emerald-200">
              <div>
                <p className="text-[10px] text-gray-500 font-semibold uppercase">Nomor Pengirim (Gateway):</p>
                <code className="text-xs font-mono font-bold text-emerald-900">089676547983</code>
              </div>
              <button
                onClick={() => copyText('089676547983')}
                className="text-xs text-emerald-700 hover:text-emerald-900 flex items-center space-x-1 font-semibold"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Tersalin' : 'Salin'}</span>
              </button>
            </div>
          </div>
          <div className="space-y-1.5 text-xs text-gray-600">
            <p className="font-semibold text-gray-800">Langkah-langkah:</p>
            <ol className="list-decimal list-inside space-y-1 pl-1">
              <li>Masukkan nomor WhatsApp pribadi Anda (format internasional <code className="bg-gray-100 px-1 py-0.5 rounded text-gray-800 font-mono">+62...</code>).</li>
              <li>Pastikan nomor Anda aktif dan terhubung ke WhatsApp.</li>
              <li>Pesan peringatan akan dikirim melalui Fonnte dengan nomor pengirim pusat <strong>089676547983</strong>.</li>
              <li>Aktifkan toggle <em>WhatsApp Bot</em> lalu klik <strong>Simpan Kontak</strong>.</li>
            </ol>
          </div>
        </div>
      )}
    </div>
  )
}
