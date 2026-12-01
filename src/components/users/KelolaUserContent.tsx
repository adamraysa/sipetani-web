'use client'
import React, { useState, useEffect } from 'react'
import { ShieldCheck, UserPlus } from 'lucide-react'
import AddUserModal from './AddUserModal'
import UserTable from './UserTable'
import UserCardList from './UserCardList'
import ConfirmModal from '@/components/ui/ConfirmModal'

interface UserItem {
  id: number
  nama: string
  email: string
  role: 'SUPERADMIN' | 'CLIENT'
  statusAktif: boolean
}

export default function KelolaUserContent() {
  const [users, setUsers] = useState<UserItem[]>([])
  const [loading, setLoading] = useState(true)
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<UserItem | null>(null)
  const [successModal, setSuccessModal] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/users')
      const data = await res.json()
      if (data.status === 'success') setUsers(data.data)
    } catch {
      setErrorMsg('Gagal memuat data pengguna')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchUsers() }, [])

  const handleRoleChange = (id: number, role: 'SUPERADMIN' | 'CLIENT') => {
    setUsers(users.map(u => u.id === id ? { ...u, role } : u))
  }

  const handleStatusChange = (id: number, statusAktif: boolean) => {
    setUsers(users.map(u => u.id === id ? { ...u, statusAktif } : u))
  }

  const handleSaveChanges = async () => {
    setSaving(true); setErrorMsg(null)
    try {
      for (const u of users) {
        await fetch(`/api/users/${u.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ role: u.role, statusAktif: u.statusAktif }),
        })
      }
      setSuccessModal('Perubahan berhasil disimpan.')
      fetchUsers()
    } catch {
      setErrorMsg('Gagal menyimpan perubahan')
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteUser = async () => {
    if (!deleteTarget) return
    try {
      const res = await fetch(`/api/users/${deleteTarget.id}`, { method: 'DELETE' })
      const data = await res.json()
      if (data.status === 'success') {
        setSuccessModal('Pengguna berhasil dihapus.')
        setDeleteTarget(null); fetchUsers()
      } else {
        setErrorMsg(data.message); setDeleteTarget(null)
      }
    } catch {
      setErrorMsg('Gagal menghapus pengguna'); setDeleteTarget(null)
    }
  }

  if (loading) return <div className="p-8 text-center text-gray-500 font-medium">Memuat data pengguna...</div>

  return (
    <div className="space-y-6 pb-12">
      <div>
        <div className="flex items-center space-x-2 text-xs font-bold text-[#0F4C29] tracking-wider uppercase mb-1">
          <span>SIPETANI</span><span>·</span><span>IoT Gudang Presisi</span>
        </div>
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Kelola User</h1>
        <p className="text-sm text-gray-600 mt-0.5">Kelola akses Client dan Superadmin.</p>
      </div>

      {errorMsg && (
        <div className="p-4 bg-red-50 text-red-700 rounded-2xl border border-red-200 text-sm flex items-center justify-between">
          <span>{errorMsg}</span>
          <button onClick={() => setErrorMsg(null)} className="font-bold">&times;</button>
        </div>
      )}

      <div className="bg-white rounded-2xl p-6 border border-[#E5E7EB] shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 mb-1">
            <ShieldCheck className="w-5 h-5 text-[#0F4C29]" />
            <h2 className="text-base font-bold text-gray-900">Khusus Superadmin</h2>
          </div>
          <p className="text-sm text-gray-600">Kelola akses pengguna SIPETANI.</p>
        </div>
        <button
          onClick={() => setIsAddModalOpen(true)}
          className="w-full sm:w-auto px-5 py-3 bg-[#0F4C29] hover:bg-[#0B3A1F] text-white font-semibold rounded-xl text-sm flex items-center justify-center space-x-2 transition shadow-sm"
        >
          <UserPlus className="w-4 h-4" /><span>Tambah User</span>
        </button>
      </div>

      <UserCardList users={users} onRoleChange={handleRoleChange} onStatusChange={handleStatusChange} onDelete={setDeleteTarget} />
      <UserTable users={users} onRoleChange={handleRoleChange} onStatusChange={handleStatusChange} onDelete={setDeleteTarget} />

      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
        <p className="text-xs text-gray-500 font-medium">
          {users.length} user terdaftar · {users.filter(u => u.statusAktif).length} aktif
        </p>
        <button
          onClick={handleSaveChanges}
          disabled={saving}
          className="w-full sm:w-auto px-8 py-3.5 bg-[#0F4C29] hover:bg-[#0B3A1F] text-white font-bold rounded-xl text-sm transition shadow-sm disabled:opacity-50"
        >
          {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
        </button>
      </div>

      <AddUserModal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} onSuccess={fetchUsers} />

      {deleteTarget && (
        <ConfirmModal
          isOpen={true}
          title="Hapus pengguna?"
          message={`Apakah Anda yakin ingin menghapus akun ${deleteTarget.nama} (${deleteTarget.email}) secara permanen?`}
          confirmText="Hapus" cancelText="Batal" type="danger"
          onConfirm={handleDeleteUser} onCancel={() => setDeleteTarget(null)}
        />
      )}

      {successModal && (
        <ConfirmModal
          isOpen={true} title="Berhasil" message={successModal} confirmText="OK" type="success"
          onConfirm={() => setSuccessModal(null)} onCancel={() => setSuccessModal(null)}
        />
      )}
    </div>
  )
}
