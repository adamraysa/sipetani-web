'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Cpu, Lock, Mail, AlertCircle } from 'lucide-react'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errorMsg, setErrorMsg] = useState('')
  const [loading, setLoading] = useState(false)

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg('')
    setLoading(true)

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })

      const data = await res.json()

      if (!res.ok) {
        setErrorMsg(data.message || 'Gagal masuk. Periksa kembali email dan kata sandi Anda.')
        setLoading(false)
        return
      }

      router.push('/dashboard')
      router.refresh()
    } catch (err) {
      console.error(err)
      setErrorMsg('Terjadi kesalahan jaringan atau server.')
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#F6F8F7] flex flex-col">
      {/* Top Header Section with Dark Green #0F4C29 */}
      <div className="bg-[#0F4C29] pt-12 pb-24 px-6 md:px-12">
        <div className="max-w-md mx-auto flex flex-col items-start space-y-4">
          <div className="bg-white rounded-2xl p-3 shadow-md flex items-center justify-center">
            <Cpu className="w-8 h-8 text-[#0F4C29]" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-white tracking-wide">SIPETANI</h1>
            <p className="text-[#B7F0B1] text-sm font-medium mt-1">IoT Gudang Presisi</p>
          </div>
          <p className="text-gray-300 text-sm mt-1">Monitoring gudang secara real-time</p>
        </div>
      </div>

      {/* Login Card Section */}
      <div className="flex-1 px-4 -mt-16 pb-12">
        <div className="max-w-md mx-auto bg-white rounded-2xl border border-[#E5E7EB] shadow-lg p-6 md:p-8">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Masuk</h2>
            <p className="text-sm text-gray-500 mt-1">Masuk ke akun SIPETANI Anda.</p>
          </div>

          {errorMsg && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl flex items-center space-x-2">
              <AlertCircle className="w-5 h-5 flex-shrink-0 text-red-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-600 mb-1.5">
                Email
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                  <Mail className="w-5 h-5" />
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="w-full pl-10 pr-4 py-3 bg-white border border-[#E5E7EB] rounded-xl text-gray-900 placeholder-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F4C29] focus:border-transparent transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-600 mb-1.5">
                Kata sandi
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                  <Lock className="w-5 h-5" />
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  className="w-full pl-10 pr-4 py-3 bg-white border border-[#E5E7EB] rounded-xl text-gray-900 placeholder-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F4C29] focus:border-transparent transition"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-4 bg-[#0F4C29] hover:bg-[#0c3d21] text-white font-medium rounded-xl shadow-md transition duration-200 flex items-center justify-center space-x-2 disabled:opacity-70"
            >
              {loading ? (
                <span className="inline-block animate-spin rounded-full h-5 w-5 border-b-2 border-white"></span>
              ) : (
                <span>Masuk</span>
              )}
            </button>
          </form>

          <div className="mt-8 pt-4 border-t border-gray-100 text-center">
            <p className="text-xs text-gray-400">Akses Client dan Superadmin</p>
          </div>
        </div>
      </div>
    </div>
  )
}
