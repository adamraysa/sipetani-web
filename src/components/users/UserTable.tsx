'use client'
import React from 'react'
import { Trash2 } from 'lucide-react'

interface UserItem {
  id: number
  nama: string
  email: string
  role: 'SUPERADMIN' | 'CLIENT'
  statusAktif: boolean
}

interface UserTableProps {
  users: UserItem[]
  onRoleChange: (id: number, role: 'SUPERADMIN' | 'CLIENT') => void
  onStatusChange: (id: number, status: boolean) => void
  onDelete: (user: UserItem) => void
}

export default function UserTable({ users, onRoleChange, onStatusChange, onDelete }: UserTableProps) {
  return (
    <div className="hidden md:block bg-white rounded-2xl border border-[#E5E7EB] overflow-hidden shadow-sm">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-gray-50 border-b border-[#E5E7EB] text-xs font-bold text-gray-600 uppercase tracking-wider">
            <th className="py-4 px-6">Nama & Email</th>
            <th className="py-4 px-6">Peran</th>
            <th className="py-4 px-6">Status</th>
            <th className="py-4 px-6 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E5E7EB] text-sm">
          {users.map((u) => (
            <tr key={u.id} className="hover:bg-gray-50/50 transition">
              <td className="py-4 px-6">
                <div className="font-bold text-gray-900">{u.nama}</div>
                <div className="text-xs text-gray-500">{u.email}</div>
              </td>
              <td className="py-4 px-6">
                <select
                  value={u.role}
                  onChange={(e) => onRoleChange(u.id, e.target.value as 'SUPERADMIN' | 'CLIENT')}
                  className="text-xs font-bold text-[#0F4C29] bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200 focus:outline-none cursor-pointer"
                >
                  <option value="CLIENT">Client</option>
                  <option value="SUPERADMIN">Superadmin</option>
                </select>
              </td>
              <td className="py-4 px-6">
                <button
                  onClick={() => onStatusChange(u.id, !u.statusAktif)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition ${
                    u.statusAktif ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {u.statusAktif ? 'Aktif' : 'Nonaktif'}
                </button>
              </td>
              <td className="py-4 px-6 text-right">
                <button
                  onClick={() => onDelete(u)}
                  className="px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 font-semibold text-xs inline-flex items-center space-x-1 transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus</span>
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
