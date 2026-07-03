import { getEnv, isMockWhatsApp } from '@/lib/env'
import { normalizePhone } from '@/lib/phone'
import type { ParsedIncomingWhatsAppMessage, WhatsAppWebhookBody } from '@/types/whatsapp'

export function parseIncomingWhatsAppMessages(body: WhatsAppWebhookBody): ParsedIncomingWhatsAppMessage[] {
  const parsed: ParsedIncomingWhatsAppMessage[] = []

  for (const entry of body.entry ?? []) {
    for (const change of entry.changes ?? []) {
      const value = change.value
      const contactName = value?.contacts?.[0]?.profile?.name

      for (const message of value?.messages ?? []) {
        const from = normalizePhone(message.from)
        if (!from) continue

        let text = ''
        if (message.type === 'text') {
          text = String(message.text?.body ?? '').trim()
        } else if (message.type === 'image') {
          text = '[Image received]'
        } else {
          text = `[Unsupported message type: ${message.type}]`
        }

        parsed.push({
          from,
          messageId: message.id,
          text,
          type: message.type,
          raw: message,
          contactName
        })
      }
    }
  }

  return parsed
}

export async function sendWhatsAppText(to: string, body: string) {
  const phoneNumberId = getEnv('WHATSAPP_PHONE_NUMBER_ID')
  const accessToken = getEnv('WHATSAPP_ACCESS_TOKEN')
  const graphVersion = getEnv('WHATSAPP_GRAPH_VERSION', 'v21.0')

  if (isMockWhatsApp()) {
    console.log('[MOCK_WHATSAPP] To:', to)
    console.log('[MOCK_WHATSAPP] Body:', body)
    return { mocked: true, to, body }
  }

  if (!phoneNumberId || !accessToken) {
    throw new Error('Missing WHATSAPP_PHONE_NUMBER_ID or WHATSAPP_ACCESS_TOKEN')
  }

  const response = await fetch(`https://graph.facebook.com/${graphVersion}/${phoneNumberId}/messages`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to,
      type: 'text',
      text: {
        preview_url: true,
        body
      }
    })
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    console.error('WhatsApp send error:', response.status, data)
    throw new Error(`WhatsApp send failed: ${response.status}`)
  }

  return data
}
