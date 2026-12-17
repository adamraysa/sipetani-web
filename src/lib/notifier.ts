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
      const data = (await res.json()) as { ok?: boolean }
      const statusPengiriman = res.ok && data.ok ? 'Terkirim' : 'Gagal'

      await prisma.notifikasi.create({
        data: {
          telemetriId: telemetriId ?? null,
          pesan,
          kanal: 'Telegram',
          statusPengiriman,
        },
      })
    } catch (error: unknown) {
      console.error('Telegram notification error:', error instanceof Error ? error.message : String(error))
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
    if (!waUrl || waUrl.trim() === '' || !waToken || waToken.trim() === '') {
      // Simulation mode if either URL or Token is missing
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
        // Normalisasi nomor telepon tujuan
        let target = whatsappNomor.replace(/[\s\-+]/g, '')
        if (target.startsWith('08')) {
          target = '628' + target.slice(2)
        }

        const res = await fetch(waUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': waToken,
          },
          body: JSON.stringify({
            target,
            message: pesan,
          }),
        })

        let data: { status?: boolean; reason?: string } = {}
        try {
          data = (await res.json()) as { status?: boolean; reason?: string }
        } catch {
          // ignore non-json response
        }

        const isSuccess = res.ok && data.status !== false
        if (!isSuccess && data.reason) {
          console.error('WhatsApp notification error reason:', data.reason)
        }

        const statusPengiriman = isSuccess ? 'Terkirim' : 'Gagal'

        await prisma.notifikasi.create({
          data: {
            telemetriId: telemetriId ?? null,
            pesan,
            kanal: 'WhatsApp',
            statusPengiriman,
          },
        })
      } catch (error: unknown) {
        console.error('WhatsApp notification error:', error instanceof Error ? error.message : String(error))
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
