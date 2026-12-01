'use client'

import React from 'react'
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react'

interface ConfirmModalProps {
  isOpen: boolean
  title: string
  message: string
  confirmText?: string
  cancelText?: string
  type?: 'success' | 'danger' | 'info'
  onConfirm: () => void
  onCancel: () => void
}

export default function ConfirmModal({
  isOpen,
  title,
  message,
  confirmText = 'OK',
  cancelText,
  type = 'success',
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  if (!isOpen) return null

  const iconMap = {
    success: <CheckCircle2 className="w-12 h-12 text-emerald-600" />,
    danger: <AlertTriangle className="w-12 h-12 text-red-600" />,
    info: <Info className="w-12 h-12 text-blue-600" />,
  }

  const bgMap = {
    success: 'bg-emerald-50',
    danger: 'bg-red-50',
    info: 'bg-blue-50',
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fadeIn">
      <div className="bg-white rounded-2xl shadow-xl border border-[#E5E7EB] max-w-md w-full p-6 relative overflow-hidden">
        <button
          onClick={onCancel}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
          aria-label="Tutup"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center text-center">
          <div className={`w-20 h-20 rounded-full ${bgMap[type]} flex items-center justify-center mb-4 shadow-inner`}>
            {iconMap[type]}
          </div>

          <h3 className="text-xl font-bold text-gray-900 mb-2">{title}</h3>
          <p className="text-gray-600 text-sm mb-6 leading-relaxed">{message}</p>

          <div className="flex space-x-3 w-full">
            {cancelText && (
              <button
                type="button"
                onClick={onCancel}
                className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 font-semibold rounded-xl hover:bg-gray-50 transition-colors text-sm"
              >
                {cancelText}
              </button>
            )}
            <button
              type="button"
              onClick={onConfirm}
              className={`flex-1 px-4 py-2.5 text-white font-semibold rounded-xl transition-colors text-sm shadow-sm ${
                type === 'danger'
                  ? 'bg-red-600 hover:bg-red-700'
                  : 'bg-[#0F4C29] hover:bg-[#0B3A1F]'
              }`}
            >
              {confirmText}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
