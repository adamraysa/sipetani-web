import prisma from '@/lib/prisma'

interface NotificationPayload {
  pesan: string
  telemetriId?: number
  whatsappNomor?: string | null
  telegramChatId?: string | null
  whatsappAktif?: boolean
  telegramAktif?: boolean
}


export async function sendAlertNotification({
  pesan,
  telemetriId,
  whatsappNomor,
  telegramChatId,
  whatsappAktif = true,
  telegramAktif = true,
}: NotificationPayload) {
  const tgToken = process.env.TELEGRAM_BOT_TOKEN
  const waUrl = process.env.WHATSAPP_GATEWAY_URL
  const waToken = process.env.WHATSAPP_GATEWAY_TOKEN

  // 1. Telegram
  if (telegramAktif && telegramChatId && tgToken) {
    try {
      const url = `https://api.telegram.org/bot${tgToken}/sendMessage`
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: telegramChatId,
          text: pesan,
          parse_mode: 'HTML',
        }),
      })
      const data = await res.json()
      const statusPengiriman = res.ok && data.ok ? 'Terkirim' : 'Gagal'

      await prisma.notifikasi.create({
        data: {
          telemetriId: telemetriId ?? null,
          pesan,
          kanal: 'Telegram',
          statusPengiriman,
        },
      })
    } catch (error) {
      console.error('Telegram notification error:', error)
      await prisma.notifikasi.create({
        data: {
          telemetriId: telemetriId ?? null,
          pesan,
          kanal: 'Telegram',
          statusPengiriman: 'Gagal',
        },
      })
    }
  }

  // 2. WhatsApp
  if (whatsappAktif && whatsappNomor) {
    if (!waUrl || waUrl.trim() === '') {
      // Simulation mode
      console.log(`[SIMULATION WhatsApp] Sending to ${whatsappNomor}: ${pesan}`)
      await prisma.notifikasi.create({
        data: {
          telemetriId: telemetriId ?? null,
          pesan,
          kanal: 'WhatsApp',
          statusPengiriman: 'Terkirim',
        },
      })
    } else {
      try {
        const headers: Record<string, string> = { 'Content-Type': 'application/json' }
        if (waToken) {
          headers['Authorization'] = `Bearer ${waToken}`
        }
        const res = await fetch(waUrl, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            phone: whatsappNomor,
            message: pesan,
          }),
        })
        const statusPengiriman = res.ok ? 'Terkirim' : 'Gagal'

        await prisma.notifikasi.create({
          data: {
            telemetriId: telemetriId ?? null,
            pesan,
            kanal: 'WhatsApp',
            statusPengiriman,
          },
        })
      } catch (error) {
        console.error('WhatsApp notification error:', error)
        await prisma.notifikasi.create({
          data: {
            telemetriId: telemetriId ?? null,
            pesan,
            kanal: 'WhatsApp',
            statusPengiriman: 'Gagal',
          },
        })
      }
    }
  }
}
