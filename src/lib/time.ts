export function getWibCurrentDate(): Date {
  return new Date()
}

export function formatWibIso(date: Date | string | number = new Date()): string {
  const d = new Date(date)
  const options: Intl.DateTimeFormatOptions = {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }
  const formatter = new Intl.DateTimeFormat('en-CA', options)
  const parts = formatter.formatToParts(d)
  const partMap: Record<string, string> = {}
  for (const part of parts) {
    partMap[part.type] = part.value
  }
  const year = partMap['year'] || '1970'
  const month = partMap['month'] || '01'
  const day = partMap['day'] || '01'
  const hour = partMap['hour'] || '00'
  const minute = partMap['minute'] || '00'
  const second = partMap['second'] || '00'
  return `${year}-${month}-${day}T${hour}:${minute}:${second}+07:00`
}

export function formatWibDisplay(date: Date | string | number = new Date()): string {
  const d = new Date(date)
  const monthsIndo = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ]
  const options: Intl.DateTimeFormatOptions = {
    timeZone: 'Asia/Jakarta',
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }
  const formatter = new Intl.DateTimeFormat('en-GB', options)
  const parts = formatter.formatToParts(d)
  const partMap: Record<string, string> = {}
  for (const part of parts) {
    partMap[part.type] = part.value
  }
  const day = partMap['day'] || '01'
  const monthIdx = parseInt(partMap['month'] || '1', 10) - 1
  const year = partMap['year'] || '2026'
  const hour = partMap['hour'] || '00'
  const minute = partMap['minute'] || '00'

  const monthName = monthsIndo[monthIdx] || 'Januari'
  return `${day} ${monthName} ${year}, ${hour}:${minute} WIB`
}

export function getMinuteDifference(date1: Date | string | number, date2: Date | string | number = new Date()): number {
  const d1 = new Date(date1).getTime()
  const d2 = new Date(date2).getTime()
  const diffMs = Math.abs(d2 - d1)
  return diffMs / (1000 * 60)
}

