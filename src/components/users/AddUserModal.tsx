'use client'
import React, { useState } from 'react'
import { X, UserPlus } from 'lucide-react'

interface AddUserModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

export default function AddUserModal({ isOpen, onClose, onSuccess }: AddUserModalProps) {
  const [nama, setNama] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<'CLIENT' | 'SUPERADMIN'>('CLIENT')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nama, email, password, role }),
      })
      const data = await res.json()

      if (data.status === 'success') {
        setNama('')
        setEmail('')
        setPassword('')
        setRole('CLIENT')
        onSuccess()
        onClose()
      } else {
        setError(data.message || 'Gagal menambahkan user')
      }
    } catch {
      setError('Terjadi kesalahan koneksi')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fadeIn">
      <div className="bg-white rounded-2xl shadow-xl border border-[#E5E7EB] max-w-md w-full p-6 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
          aria-label="Tutup"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center space-x-3 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center text-[#0F4C29]">
            <UserPlus className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-900">Tambah User Baru</h3>
            <p className="text-xs text-gray-500">Daftarkan akses Client atau Superadmin SIPETANI.</p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 text-red-700 text-sm rounded-xl border border-red-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Nama lengkap</label>
            <input
              type="text"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Contoh: Andi Pratama"
              required
              className="w-full px-4 py-2.5 rounded-xl border border-[#E5E7EB] text-sm bg-white text-gray-900 focus:ring-2 focus:ring-[#0F4C29] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="andi@badanpangan.go.id"
              required
              className="w-full px-4 py-2.5 rounded-xl border border-[#E5E7EB] text-sm bg-white text-gray-900 focus:ring-2 focus:ring-[#0F4C29] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Kata sandi</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 6 karakter"
              required
              className="w-full px-4 py-2.5 rounded-xl border border-[#E5E7EB] text-sm bg-white text-gray-900 focus:ring-2 focus:ring-[#0F4C29] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Peran</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as 'CLIENT' | 'SUPERADMIN')}
              className="w-full px-4 py-2.5 rounded-xl border border-[#E5E7EB] text-sm bg-white text-gray-900 focus:ring-2 focus:ring-[#0F4C29] focus:outline-none"
            >
              <option value="CLIENT">Client (Pengelola Gudang)</option>
              <option value="SUPERADMIN">Superadmin</option>
            </select>
          </div>

          <div className="flex space-x-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 font-semibold rounded-xl hover:bg-gray-50 text-sm transition"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-2.5 bg-[#0F4C29] hover:bg-[#0B3A1F] text-white font-semibold rounded-xl text-sm transition disabled:opacity-50"
            >
              {loading ? 'Menambahkan...' : 'Tambahkan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
