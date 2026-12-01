import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

export interface TelemetryExportItem {
  id: number
  suhu: number
  kelembapan: number
  statusEvaluasi: string
  waktuPencatatan: string
}

export interface SummaryStats {
  totalData: number
  suhuRataRata: number
  suhuMin: number
  suhuMaks: number
  kelembapanRataRata: number
  kelembapanMin: number
  kelembapanMaks: number
  jumlahBahaya: number
}

export function downloadCSV(items: TelemetryExportItem[], period: string) {
  const headers = ['Waktu', 'Suhu (C)', 'Kelembapan (%)', 'Status']
  const rows = items.map((item) => [
    new Date(item.waktuPencatatan).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }),
    item.suhu.toFixed(1),
    item.kelembapan.toFixed(1),
    item.statusEvaluasi,
  ])

  const csvContent =
    '\uFEFF' +
    [headers.join(','), ...rows.map((e) => e.join(','))].join('\n')

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.setAttribute('href', url)
  link.setAttribute('download', `Laporan_SIPETANI_${period.replace(/\s+/g, '_')}.csv`)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

export function downloadPDF(items: TelemetryExportItem[], summary: SummaryStats, period: string) {
  const doc = new jsPDF()

  // Header Title
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(18)
  doc.setTextColor(15, 76, 41) // #0F4C29
  doc.text('SIPETANI — LAPORAN TELEMETRI GUDANG', 14, 20)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.setTextColor(100, 100, 100)
  doc.text(`Periode Laporan: ${period}`, 14, 28)
  doc.text(`Dicetak pada: ${new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB`, 14, 34)

  // Summary Box / Stats
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(12)
  doc.setTextColor(30, 30, 30)
  doc.text('Ringkasan Statistik', 14, 46)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.text(`• Total Data Tercatat: ${summary.totalData} pembacaan`, 14, 54)
  doc.text(`• Suhu Rata-rata / Min / Maks: ${summary.suhuRataRata.toFixed(1)} °C (${summary.suhuMin} °C - ${summary.suhuMaks} °C)`, 14, 60)
  doc.text(`• Kelembapan Rata-rata / Min / Maks: ${summary.kelembapanRataRata.toFixed(1)} % (${summary.kelembapanMin}% - ${summary.kelembapanMaks}%)`, 14, 66)
  doc.text(`• Jumlah Kejadian Lewati Batas Aman: ${summary.jumlahBahaya} kali`, 14, 72)

  // Table
  const tableColumn = ['No', 'Waktu (WIB)', 'Suhu (°C)', 'Kelembapan (%)', 'Status']
  const tableRows = items.map((item, index) => [
    index + 1,
    new Date(item.waktuPencatatan).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }),
    item.suhu.toFixed(1),
    item.kelembapan.toFixed(1),
    item.statusEvaluasi,
  ])

  autoTable(doc, {
    startY: 80,
    head: [tableColumn],
    body: tableRows,
    theme: 'grid',
    headStyles: { fillColor: [15, 76, 41] },
    styles: { fontSize: 9, cellPadding: 3 },
  })

  doc.save(`Laporan_SIPETANI_${period.replace(/\s+/g, '_')}.pdf`)
}
