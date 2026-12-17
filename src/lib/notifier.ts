import prisma from '@/lib/prisma'

interface NotificationPayload {
  pesan: string
  telemetriId?: number
  whatsappNomor?: string | null
  telegramChatId?: string | null
  whatsappAktif?: boolean
  telegramAktif?: boolean
}

export interface NotificationResult {
  telegramSent: boolean
  whatsappSent: boolean
  anySent: boolean
}

interface TelegramResponse {
  ok?: boolean
  description?: string
}

interface FonnteResponse {
  status?: boolean
  reason?: string
}

function normalizeWhatsAppTarget(raw: string): string {
  const digits = raw.replace(/\D/g, '')
  return digits.startsWith('0') ? '62' + digits.slice(1) : digits
}

function formatWhatsAppMessage(html: string): string {
  return html
    .replace(/<\/?(?:b|strong)>/gi, '*')
    .replace(/<\/?(?:i|em)>/gi, '_')
}

async function saveNotificationLog(
  telemetriId: number | undefined,
  pesan: string,
  kanal: 'Telegram' | 'WhatsApp',
  statusPengiriman: 'Terkirim' | 'Gagal' | 'Simulasi',
) {
  try {
    await prisma.notifikasi.create({
      data: {
        telemetriId: telemetriId ?? null,
        pesan,
        kanal,
        statusPengiriman,
      },
    })
  } catch (error: unknown) {
    console.error(
      `Failed saving ${kanal} notification log:`,
      error instanceof Error ? error.message : String(error),
    )
  }
}

export async function sendAlertNotification({
  pesan,
  telemetriId,
  whatsappNomor,
  telegramChatId,
  whatsappAktif = true,
  telegramAktif = true,
}: NotificationPayload): Promise<NotificationResult> {
  const tgToken = process.env.TELEGRAM_BOT_TOKEN?.trim()
  const waUrl = process.env.WHATSAPP_GATEWAY_URL?.trim()
  const waToken = process.env.WHATSAPP_GATEWAY_TOKEN?.trim()

  let telegramSent = false
  let whatsappSent = false

  // 1. Telegram
  if (telegramAktif && telegramChatId && tgToken) {
    try {
      const url = `https://api.telegram.org/bot${tgToken}/sendMessage`
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: telegramChatId.trim(),
          text: pesan,
          parse_mode: 'HTML',
        }),
        signal: AbortSignal.timeout(10000),
      })

      let data: TelegramResponse = {}
      try {
        data = (await res.json()) as TelegramResponse
      } catch {
        // biarkan kosong jika respons bukan JSON
      }

      telegramSent = res.ok && data.ok === true
      if (telegramSent) {
        console.log(`[Telegram] Terkirim (http=${res.status}, telemetriId=${telemetriId ?? '-'})`)
      } else {
        console.error(`[Telegram] Gagal (http=${res.status}, desc=${data.description ?? '-'})`)
      }

      await saveNotificationLog(telemetriId, pesan, 'Telegram', telegramSent ? 'Terkirim' : 'Gagal')
    } catch (error: unknown) {
      console.error('Telegram notification error:', error instanceof Error ? error.message : String(error))
      await saveNotificationLog(telemetriId, pesan, 'Telegram', 'Gagal')
    }
  } else {
    console.log(`[Telegram] Dilewati (aktif=${telegramAktif}, chatId=${Boolean(telegramChatId)}, token=${Boolean(tgToken)})`)
  }

  // 2. WhatsApp (Fonnte)
  if (whatsappAktif && whatsappNomor) {
    const waMessage = formatWhatsAppMessage(pesan)
    const target = normalizeWhatsAppTarget(whatsappNomor)

    if (!waUrl || !waToken) {
      console.log(`[SIMULATION WhatsApp] target=${target} (env URL/Token kosong)`)
      await saveNotificationLog(telemetriId, waMessage, 'WhatsApp', 'Simulasi')
    } else {
      try {
        const res = await fetch(waUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: waToken,
          },
          body: JSON.stringify({
            target,
            message: waMessage,
          }),
          signal: AbortSignal.timeout(10000),
        })

        let data: FonnteResponse = {}
        try {
          data = (await res.json()) as FonnteResponse
        } catch {
          // biarkan kosong jika respons bukan JSON
        }

        whatsappSent = res.ok && data.status !== false
        if (whatsappSent) {
          console.log(`[WhatsApp] Terkirim (http=${res.status}, target=${target}, telemetriId=${telemetriId ?? '-'})`)
        } else {
          console.error(`[WhatsApp] Gagal (http=${res.status}, target=${target}, status=${String(data.status)}, reason=${data.reason ?? '-'})`)
        }

        await saveNotificationLog(telemetriId, waMessage, 'WhatsApp', whatsappSent ? 'Terkirim' : 'Gagal')
      } catch (error: unknown) {
        console.error('WhatsApp notification error:', error instanceof Error ? error.message : String(error))
        await saveNotificationLog(telemetriId, waMessage, 'WhatsApp', 'Gagal')
      }
    }
  } else {
    console.log(`[WhatsApp] Dilewati (aktif=${whatsappAktif}, nomor=${Boolean(whatsappNomor)})`)
  }

  return {
    telegramSent,
    whatsappSent,
    anySent: telegramSent || whatsappSent,
  }
}