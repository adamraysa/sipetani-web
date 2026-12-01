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

interface UserCardListProps {
  users: UserItem[]
  onRoleChange: (id: number, role: 'SUPERADMIN' | 'CLIENT') => void
  onStatusChange: (id: number, status: boolean) => void
  onDelete: (user: UserItem) => void
}

export default function UserCardList({ users, onRoleChange, onStatusChange, onDelete }: UserCardListProps) {
  return (
    <div className="space-y-4 md:hidden">
      {users.map((u) => (
        <div key={u.id} className="bg-white rounded-2xl p-5 border border-[#E5E7EB] shadow-sm space-y-3">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="font-bold text-gray-900">{u.nama}</h3>
              <p className="text-xs text-gray-500">{u.email}</p>
            </div>
            <button
              onClick={() => onStatusChange(u.id, !u.statusAktif)}
              className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                u.statusAktif ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-600'
              }`}
            >
              {u.statusAktif ? 'Aktif' : 'Nonaktif'}
            </button>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-gray-100">
            <select
              value={u.role}
              onChange={(e) => onRoleChange(u.id, e.target.value as 'SUPERADMIN' | 'CLIENT')}
              className="text-xs font-bold text-[#0F4C29] bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200 focus:outline-none"
            >
              <option value="CLIENT">Client</option>
              <option value="SUPERADMIN">Superadmin</option>
            </select>

            <button
              onClick={() => onDelete(u)}
              className="text-xs font-semibold text-red-600 hover:text-red-700 flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Hapus</span>
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}
