'use client'
import React from 'react'
import ThresholdForm from '@/components/threshold/ThresholdForm'
import ThresholdInfoCard from '@/components/threshold/ThresholdInfoCard'

export default function ThresholdPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">Threshold</h1>
        <p className="text-gray-600 text-sm mt-1">Atur batas suhu dan kelembapan gudang.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7">
          <ThresholdForm />
        </div>
        <div className="lg:col-span-5">
          <ThresholdInfoCard />
        </div>
      </div>
    </div>
  )
}

