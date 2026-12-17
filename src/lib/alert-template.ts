export function buildDangerAlertMessage({
  namaGudang,
  waktuDisplay,
  pelanggaran,
  isTest = false,
}: {
  namaGudang: string
  waktuDisplay: string
  pelanggaran: string[]
  isTest?: boolean
}): string {
  const header = isTest
    ? '⚠️ <b>[TES] SIPETANI ALERT: KONDISI BAHAYA</b>'
    : '⚠️ <b>SIPETANI ALERT: KONDISI BAHAYA</b>'

  return (
    `${header}\n\nGudang: <b>${namaGudang}</b>\nWaktu: ${waktuDisplay}\n\n<b>Pelanggaran:</b>\n` +
    pelanggaran.map((p) => `• ${p}`).join('\n') +
    `\n\n<b>Rekomendasi Tindakan:</b>\n01. Periksa ventilasi gudang.\n02. Buka ventilasi / nyalakan exhaust.\n03. Periksa kondisi komoditas.`
  )
}
