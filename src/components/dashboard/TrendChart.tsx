'use client'

import React from 'react'
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts'

interface TrendChartProps {
  grafikTren: Array<{
    waktu: string
    timestamp: string
    suhu: number
    kelembapan: number
  }>
  range: string
  onRangeChange: (range: string) => void
}

export default function TrendChart({ grafikTren, range, onRangeChange }: TrendChartProps) {
  return (
    <div className="bg-white rounded-2xl p-6 border border-[#E5E7EB] shadow-sm flex flex-col h-full">
      {/* Header & Dropdown Filter */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-3">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
            TELEMETRI HARI INI
          </span>
          <h2 className="text-xl font-bold text-gray-900">Tren kondisi gudang</h2>
        </div>
        <div className="flex items-center space-x-2">
          <select
            value={range}
            onChange={(e) => onRangeChange(e.target.value)}
            className="bg-gray-50 border border-gray-300 text-gray-700 text-sm rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#0F4C29]"
          >
            <option value="24h">24 jam terakhir</option>
            <option value="7d">7 hari terakhir</option>
            <option value="30d">30 hari terakhir</option>
          </select>
        </div>
      </div>

      {/* Chart Container */}
      <div className="flex-1 w-full min-h-[300px]">
        {grafikTren.length === 0 ? (
          <div className="h-full flex items-center justify-center text-gray-400 text-sm">
            Belum ada data telemetri pada rentang waktu ini.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={320}>
            <LineChart data={grafikTren} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
              <XAxis
                dataKey="waktu"
                stroke="#9CA3AF"
                fontSize={12}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                stroke="#9CA3AF"
                fontSize={12}
                tickLine={false}
                axisLine={false}
                domain={['auto', 'auto']}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  borderColor: '#E5E7EB',
                  borderRadius: '12px',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                }}
              />
              {/* Suhu: Solid Green #0F4C29 */}
              <Line
                type="monotone"
                dataKey="suhu"
                name="Suhu (°C)"
                stroke="#0F4C29"
                strokeWidth={2.5}
                dot={false}
                activeDot={{ r: 6 }}
              />
              {/* Kelembapan: Dashed Blue #38BDF8 */}
              <Line
                type="monotone"
                dataKey="kelembapan"
                name="Kelembapan (%)"
                stroke="#38BDF8"
                strokeWidth={2.5}
                strokeDasharray="4 4"
                dot={false}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Legend / Info */}
      <div className="flex items-center justify-center space-x-6 mt-4 pt-3 border-t border-gray-100 text-xs font-medium text-gray-600">
        <div className="flex items-center space-x-2">
          <span className="w-3 h-0.5 bg-[#0F4C29] inline-block"></span>
          <span>Suhu (°C)</span>
        </div>
        <div className="flex items-center space-x-2">
          <span className="w-3 h-0.5 bg-[#38BDF8] border-dashed border-b inline-block"></span>
          <span>Kelembapan (%)</span>
        </div>
      </div>
    </div>
  )
}
