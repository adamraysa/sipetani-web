import prisma from '@/lib/prisma'

interface NotificationPayload {
  pesan: string
  telemetriId?: number
  whatsappNomor?: string | null
  telegramChatId?: string | null
  whatsappAktif?: boolean
  telegramAktif?: boolean
  isTest?: boolean
}

export interface NotificationResult {
  telegramSent: boolean
  telegramError?: string
  whatsappSent: boolean
  whatsappError?: string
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
  isTest = false,
}: NotificationPayload): Promise<NotificationResult> {
  const tgToken = process.env.TELEGRAM_BOT_TOKEN?.trim()
  const waUrl = process.env.WHATSAPP_GATEWAY_URL?.trim()
  const waToken = process.env.WHATSAPP_GATEWAY_TOKEN?.trim()

  let telegramSent = false
  let telegramError: string | undefined = undefined
  let whatsappSent = false
  let whatsappError: string | undefined = undefined

  // 1. Telegram
  if (telegramAktif && telegramChatId && tgToken) {
    const trimmedChatId = telegramChatId.trim()
    try {
      const url = `https://api.telegram.org/bot${tgToken}/sendMessage`
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: trimmedChatId,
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
        telegramError = data.description ?? `HTTP ${res.status}`
        console.error(`[Telegram] Gagal (http=${res.status}, desc=${telegramError})`)
      }

      if (!isTest) {
        await saveNotificationLog(telemetriId, pesan, 'Telegram', telegramSent ? 'Terkirim' : 'Gagal')
      }
    } catch (error: unknown) {
      telegramError = error instanceof Error ? error.message : String(error)
      console.error('Telegram notification error:', telegramError)
      if (!isTest) {
        await saveNotificationLog(telemetriId, pesan, 'Telegram', 'Gagal')
      }
    }
  } else {
    telegramError = 'Dilewati (tidak aktif, chat ID kosong, atau token bot kosong)'
    console.log(`[Telegram] Dilewati (aktif=${telegramAktif}, chatId=${Boolean(telegramChatId)}, token=${Boolean(tgToken)})`)
  }

  // 2. WhatsApp (Fonnte)
  if (whatsappAktif && whatsappNomor) {
    const waMessage = formatWhatsAppMessage(pesan)
    const target = normalizeWhatsAppTarget(whatsappNomor)

    if (!waUrl || !waToken) {
      whatsappError = 'Simulasi (URL atau Token WhatsApp Gateway kosong)'
      console.log(`[SIMULATION WhatsApp] target=${target} (env URL/Token kosong)`)
      if (!isTest) {
        await saveNotificationLog(telemetriId, waMessage, 'WhatsApp', 'Simulasi')
      }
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
          whatsappError = data.reason ?? `HTTP ${res.status}`
          console.error(`[WhatsApp] Gagal (http=${res.status}, target=${target}, status=${String(data.status)}, reason=${whatsappError})`)
        }

        if (!isTest) {
          await saveNotificationLog(telemetriId, waMessage, 'WhatsApp', whatsappSent ? 'Terkirim' : 'Gagal')
        }
      } catch (error: unknown) {
        whatsappError = error instanceof Error ? error.message : String(error)
        console.error('WhatsApp notification error:', whatsappError)
        if (!isTest) {
          await saveNotificationLog(telemetriId, waMessage, 'WhatsApp', 'Gagal')
        }
      }
    }
  } else {
    whatsappError = 'Dilewati (tidak aktif atau nomor WhatsApp kosong)'
    console.log(`[WhatsApp] Dilewati (aktif=${whatsappAktif}, nomor=${Boolean(whatsappNomor)})`)
  }

  return {
    telegramSent,
    ...(telegramError ? { telegramError } : {}),
    whatsappSent,
    ...(whatsappError ? { whatsappError } : {}),
    anySent: telegramSent || whatsappSent,
  }
}
